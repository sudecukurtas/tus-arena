import React, { useState, useMemo, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SPOT_NOTES_DATA } from '../data/notesData';
import { useApp } from '../context/AppContext';
import { COLORS, glow } from '../constants/theme';
import { GRADE_META, ReviewGrade, scheduleCard, formatInterval, MASTERED_INTERVAL } from '../utils/srs';

const NEW_PER_SESSION = 10;
import { Ionicons } from '@expo/vector-icons';

type SubView = 'flashcards' | 'spot_notes';

const SUBJECT_LIST = [
  'Tümü',
  'Farmakoloji',
  'Patoloji',
  'Anatomi',
  'Fizyoloji',
  'Biyokimya',
  'Mikrobiyoloji',
  'Dahiliye',
  'Pediatri',
  'Genel Cerrahi',
  'Kadın Hastalıkları ve Doğum',
  'Küçük Stajlar'
];

export const NotesScreen: React.FC = () => {
  const { reviewCard, userStats, dueCardIds, newCardIds, theme, availableCards, questionCardTotal } = useApp();
  const [deck, setDeck] = useState<'all' | 'ready' | 'questions'>('all');

  const [subView, setSubView] = useState<SubView>('flashcards');
  const [selectedSubject, setSelectedSubject] = useState<string>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  // ---- Aralıklı tekrar oturumu ----
  const [isFlipped, setIsFlipped] = useState(false);
  const [queue, setQueue] = useState<string[]>([]);
  const [sessionDone, setSessionDone] = useState(0);
  const [extraMode, setExtraMode] = useState(false);

  const cardById = useMemo(() => Object.fromEntries(availableCards.map(c => [c.id, c])), [availableCards]);
  const inSubject = (id: string) => {
    const c = cardById[id];
    if (!c) return false;
    if (deck === 'ready' && c.sourceQuestionId) return false;
    if (deck === 'questions' && !c.sourceQuestionId) return false;
    return selectedSubject === 'Tümü' || c.subjectName === selectedSubject;
  };

  const buildQueue = (extra: boolean) => {
    if (extra) {
      // Vadesi gelmemiş kartlar: en yakın vadeden başlayarak ekstra çalışma
      return availableCards.filter(c => inSubject(c.id) && userStats.cardSrs[c.id])
        .sort((a, b) => userStats.cardSrs[a.id].due.localeCompare(userStats.cardSrs[b.id].due))
        .map(c => c.id);
    }
    return [...dueCardIds.filter(inSubject), ...newCardIds.filter(inSubject).slice(0, NEW_PER_SESSION)];
  };

  // Branş veya mod değişince oturumu yeniden kur.
  useEffect(() => {
    setQueue(buildQueue(extraMode));
    setSessionDone(0);
    setIsFlipped(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSubject, extraMode, deck]);

  const activeCard = queue.length > 0 ? cardById[queue[0]] : undefined;
  const activeState = activeCard ? userStats.cardSrs[activeCard.id] : undefined;
  const dueInSubject = dueCardIds.filter(inSubject).length;
  const newInSubject = newCardIds.filter(inSubject).length;

  const handleGrade = (grade: ReviewGrade) => {
    if (!activeCard) return;
    reviewCard(activeCard.id, grade);
    setIsFlipped(false);
    setSessionDone(n => n + 1);
    setQueue(q => {
      const [head, ...rest] = q;
      // "Tekrar" denen kart oturumun sonuna (en az 3 kart sonra) geri döner.
      if (grade === 0) {
        const pos = Math.min(rest.length, 3);
        return [...rest.slice(0, pos), head, ...rest.slice(pos)];
      }
      return rest;
    });
  };


  // Filtered Spot Notes
  const filteredSpotNotes = useMemo(() => {
    return SPOT_NOTES_DATA.filter(note => {
      if (selectedSubject !== 'Tümü' && note.subjectName !== selectedSubject) {
        return false;
      }
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const inTitle = note.title.toLowerCase().includes(query);
        const inSummary = note.summary.toLowerCase().includes(query);
        const inPoints = note.points.some(p => p.toLowerCase().includes(query));
        const inMnemonic = note.mnemonic?.toLowerCase().includes(query) || false;
        if (!inTitle && !inSummary && !inPoints && !inMnemonic) return false;
      }
      return true;
    });
  }, [selectedSubject, searchQuery]);

  // Memorization rate calculations
  const totalCards = availableCards.length;
  const memorizedCount = userStats.memorizedCardIds.length;
  const memorizedRate = totalCards > 0 ? Math.round((memorizedCount / totalCards) * 100) : 0;

  return (
    <View style={styles.container}>
      {/* Top Mode Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.segBtn, subView === 'flashcards' && styles.segBtnActive]}
          onPress={() => {
            setSubView('flashcards');
            setIsFlipped(false);
          }}
        >
          <Ionicons
            name="albums-outline"
            size={16}
            color={subView === 'flashcards' ? '#FFF' : COLORS.textSecondary}
          />
          <Text style={[styles.segBtnText, subView === 'flashcards' && styles.segBtnTextActive]}>
            Akıllı Kartlar ({availableCards.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segBtn, subView === 'spot_notes' && styles.segBtnActive]}
          onPress={() => setSubView('spot_notes')}
        >
          <Ionicons
            name="bulb-outline"
            size={16}
            color={subView === 'spot_notes' ? '#FFF' : COLORS.textSecondary}
          />
          <Text style={[styles.segBtnText, subView === 'spot_notes' && styles.segBtnTextActive]}>
            Altın Spotlar ({SPOT_NOTES_DATA.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Horizontal Subject Filter Bar */}
      <View style={styles.subjectScrollContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subjectScroll}>
          {SUBJECT_LIST.map(subj => {
            const isSelected = selectedSubject === subj;
            return (
              <TouchableOpacity
                key={subj}
                style={[styles.subjPill, isSelected && styles.subjPillActive]}
                onPress={() => {
                  setSelectedSubject(subj);
                  setIsFlipped(false);
                }}
              >
                <Text style={[styles.subjPillText, isSelected && styles.subjPillTextActive]}>
                  {subj}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* FLASHCARD MODE — Aralıklı Tekrar */}
      {subView === 'flashcards' && (
        <ScrollView contentContainerStyle={styles.flashcardView} showsVerticalScrollIndicator={false}>
          {/* Oturum özeti */}
          <View style={styles.memorizeProgressCard}>
            <View style={styles.srsStatsRow}>
              <View style={styles.srsStat}>
                <Text style={[styles.srsStatNum, { color: theme.primary }]}>{dueInSubject}</Text>
                <Text style={styles.srsStatLabel}>Vadeli</Text>
              </View>
              <View style={styles.srsStat}>
                <Text style={[styles.srsStatNum, { color: theme.cyan }]}>{newInSubject}</Text>
                <Text style={styles.srsStatLabel}>Yeni</Text>
              </View>
              <View style={styles.srsStat}>
                <Text style={[styles.srsStatNum, { color: theme.accent }]}>{memorizedCount}</Text>
                <Text style={styles.srsStatLabel}>Kalıcı</Text>
              </View>
              <View style={styles.srsStat}>
                <Text style={[styles.srsStatNum, { color: theme.textPrimary }]}>{sessionDone}</Text>
                <Text style={styles.srsStatLabel}>Bu oturum</Text>
              </View>
            </View>
            <View style={styles.deckRow}>
              {([
                ['all', `Tümü (${availableCards.length})`],
                ['ready', `Hazır (${availableCards.filter(c => !c.sourceQuestionId).length})`],
                ['questions', `Sorularımdan (${availableCards.filter(c => c.sourceQuestionId).length})`],
              ] as const).map(([k, label]) => (
                <TouchableOpacity
                  key={k}
                  onPress={() => setDeck(k)}
                  style={[styles.deckPill, { borderColor: deck === k ? theme.primary : theme.border, backgroundColor: deck === k ? 'rgba(79,140,255,0.15)' : 'transparent' }]}
                >
                  <Text style={[styles.deckPillText, { color: deck === k ? theme.primaryLight : theme.textSecondary }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.progressBarTrack}>
              <View style={[styles.progressBarFill, { width: `${memorizedRate}%` }]} />
            </View>
            <Text style={styles.srsHint}>
              🔓 Çözdüğün her sorunun altın spotu karta dönüşür: {availableCards.filter(c => c.sourceQuestionId).length}/{questionCardTotal} açıldı.{'\n'}
              %{memorizedRate} kalıcı hafızada ({MASTERED_INTERVAL}+ gün aralık). {extraMode ? 'Ekstra çalışma modu.' : `Oturum başına en fazla ${NEW_PER_SESSION} yeni kart.`}
            </Text>
          </View>

          {!activeCard ? (
            <View style={styles.emptyBox}>
              <Text style={{ fontSize: 48 }}>🧠</Text>
              <Text style={styles.emptyTitle}>{sessionDone > 0 ? 'Oturum tamam!' : 'Bugünlük tekrar yok'}</Text>
              <Text style={styles.emptySub}>
                {sessionDone > 0
                  ? `${sessionDone} kart tekrarlandı. Algoritma her kartı unutmak üzereyken tekrar getirecek.`
                  : 'Vadesi gelen kart kalmadı. Yarın tekrar gel ya da ekstra çalış.'}
              </Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                <TouchableOpacity
                  style={[styles.sessionBtn, { borderColor: theme.border }]}
                  onPress={() => {
                    setExtraMode(false);
                    setQueue(buildQueue(false));
                  }}
                >
                  <Ionicons name="refresh" size={16} color={theme.textPrimary} />
                  <Text style={[styles.sessionBtnText, { color: theme.textPrimary }]}>Yenile</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.sessionBtn, { backgroundColor: theme.primary, borderColor: theme.primary }]}
                  onPress={() => {
                    if (extraMode) setQueue(buildQueue(true));
                    else setExtraMode(true);
                  }}
                >
                  <Ionicons name="barbell" size={16} color="#FFF" />
                  <Text style={[styles.sessionBtnText, { color: '#FFF' }]}>Ekstra Çalış</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={{ width: '100%', alignItems: 'center' }}>
              <View style={styles.fcTopRow}>
                <View style={styles.subjectTag}>
                  <Text style={styles.subjectTagText}>{activeCard.subjectName}</Text>
                </View>
                <Text style={styles.fcCounter}>
                  {!activeState ? 'YENİ KART' : activeState.interval === 0 ? 'ÖĞRENİLİYOR' : `${formatInterval(activeState.interval)} ARALIK`} • {queue.length} kaldı
                </Text>
                <View style={styles.freqBadge}>
                  <Text style={styles.freqBadgeText}>🔥 {activeCard.frequency.replace('Cok', 'Çok').replace('Yuksek', 'Yüksek')}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.flashCard, isFlipped ? styles.flashCardBack : styles.flashCardFront, isFlipped && glow(theme.primary, 18, 0.25)]}
                onPress={() => setIsFlipped(!isFlipped)}
                activeOpacity={0.9}
              >
                <View style={styles.flipHint}>
                  <Ionicons name="sync" size={14} color={isFlipped ? COLORS.primary : COLORS.textMuted} />
                  <Text style={styles.flipHintText}>{isFlipped ? 'Ne kadar iyi hatırladın?' : 'Önce cevabı kafanda kur, sonra dokun'}</Text>
                </View>
                <View style={styles.cardCenterContent}>
                  {!isFlipped ? (
                    <View>
                      <Text style={styles.cardQuestionLabel}>KLİNİK BULGU & VAKA:</Text>
                      <Text style={styles.cardQuestionText}>{activeCard.front}</Text>
                    </View>
                  ) : (
                    <View>
                      <Text style={styles.cardAnswerLabel}>TANI & MEKANİZMA:</Text>
                      <Text style={styles.cardAnswerText}>{activeCard.back}</Text>
                      <View style={styles.keyConceptCallout}>
                        <Text style={styles.keyConceptTitle}>⚡ Altın İpucu:</Text>
                        <Text style={styles.keyConceptContent}>{activeCard.keyConcept}</Text>
                      </View>
                    </View>
                  )}
                </View>
              </TouchableOpacity>

              {!isFlipped ? (
                <TouchableOpacity
                  style={[styles.revealBtn, { backgroundColor: theme.primary }, glow(theme.primary, 12, 0.5)]}
                  onPress={() => setIsFlipped(true)}
                >
                  <Text style={styles.revealBtnText}>Cevabı Göster</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.gradeRow}>
                  {GRADE_META.map(g => {
                    const preview = scheduleCard(activeState, g.grade);
                    return (
                      <TouchableOpacity
                        key={g.grade}
                        style={[styles.gradeBtn, { borderColor: g.color + '88', backgroundColor: g.color + '1F' }]}
                        onPress={() => handleGrade(g.grade)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.gradeInterval, { color: theme.textSecondary }]}>{formatInterval(preview.interval)}</Text>
                        <Text style={[styles.gradeLabel, { color: g.color }]}>{g.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}

      {/* SPOT NOTES MODE */}
      {subView === 'spot_notes' && (
        <ScrollView style={styles.spotNotesScroll} showsVerticalScrollIndicator={false}>
          {/* Search Box */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={16} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Spot notlarda ara (Örn: Antidot, Aschoff, Cisimcik, Triad...)"
              placeholderTextColor={COLORS.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {filteredSpotNotes.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="bulb-outline" size={44} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Uygun spot not bulunamadı</Text>
            </View>
          ) : (
            filteredSpotNotes.map((note) => (
              <View key={note.id} style={styles.spotNoteCard}>
                <View style={styles.noteTop}>
                  <View style={styles.noteSubjectBadge}>
                    <Text style={styles.noteSubjectText}>{note.subjectName}</Text>
                  </View>
                  <View style={styles.noteBadgePill}>
                    <Text style={styles.noteBadgePillText}>{note.badge}</Text>
                  </View>
                </View>

                <Text style={styles.noteTitle}>{note.title}</Text>
                <Text style={styles.noteSummary}>{note.summary}</Text>

                {/* Points */}
                <View style={styles.pointsContainer}>
                  {note.points.map((pt, idx) => (
                    <View key={idx} style={styles.bulletRow}>
                      <Text style={styles.bulletDot}>✓</Text>
                      <Text style={styles.bulletText}>{pt}</Text>
                    </View>
                  ))}
                </View>

                {note.mnemonic && (
                  <View style={styles.mnemonicBox}>
                    <Text style={styles.mnemonicLabel}>🧠 Akılda Tutma Tekniği:</Text>
                    <Text style={styles.mnemonicContent}>{note.mnemonic}</Text>
                  </View>
                )}
              </View>
            ))
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#0F1629',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  segBtnActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  segBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segBtnTextActive: {
    color: '#FFFFFF',
  },
  subjectScrollContainer: {
    backgroundColor: '#0F1629',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  subjectScroll: {
    paddingHorizontal: 16,
    gap: 6,
  },
  subjPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  subjPillActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  subjPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  subjPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  flashcardView: {
    padding: 16,
    alignItems: 'center',
    paddingBottom: 40,
  },
  memorizeProgressCard: {
    width: '100%',
    backgroundColor: '#0F1629',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  progressPercentText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.accent,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(66,153,240,0.14)',
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 4,
  },
  unmemorizedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  unmemorizedToggleActive: {},
  unmemorizedToggleText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  unmemorizedToggleTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  fcTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
  },
  subjectTag: {
    backgroundColor: 'rgba(66,142,240,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  subjectTagText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryLight,
  },
  fcCounter: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  freqBadge: {
    backgroundColor: 'rgba(240,205,66,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  freqBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F8AE81',
  },
  flashCard: {
    width: '100%',
    minHeight: 280,
    borderRadius: 20,
    padding: 20,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1.5,
  },
  flashCardFront: {
    backgroundColor: '#0F1629',
    borderColor: 'rgba(66,141,240,0.35)',
  },
  flashCardBack: {
    backgroundColor: 'rgba(66,240,120,0.14)',
    borderColor: 'rgba(66,240,129,0.35)',
  },
  flipHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  flipHintText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  cardCenterContent: {
    flex: 1,
    justifyContent: 'center',
  },
  cardQuestionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryLight,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  cardQuestionText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primaryDark,
    lineHeight: 24,
  },
  cardAnswerLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#81F8D3',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  cardAnswerText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#81F8D9',
    lineHeight: 22,
    marginBottom: 14,
  },
  keyConceptCallout: {
    backgroundColor: '#0F1629',
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  keyConceptTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F8AE81',
    marginBottom: 2,
  },
  keyConceptContent: {
    fontSize: 12,
    color: '#F8AC81',
    lineHeight: 16,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
    width: '100%',
    justifyContent: 'center',
  },
  navCardBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0F1629',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  memorizeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#0F1629',
    borderWidth: 1.5,
    borderColor: COLORS.accent,
  },
  memorizeBtnActive: {
    backgroundColor: COLORS.accent,
  },
  memorizeText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.accent,
  },
  memorizeTextActive: {
    color: '#FFFFFF',
  },
  quickNextBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deckRow: { flexDirection: 'row', gap: 6, marginBottom: 10, flexWrap: 'wrap' },
  deckPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  deckPillText: { fontSize: 11, fontWeight: '800' },
  srsStatsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  srsStat: { alignItems: 'center', flex: 1 },
  srsStatNum: { fontSize: 22, fontWeight: '900', fontVariant: ['tabular-nums'] },
  srsStatLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, marginTop: 2 },
  srsHint: { fontSize: 10, color: COLORS.textMuted, marginTop: 8 },
  sessionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  sessionBtnText: { fontSize: 13, fontWeight: '800' },
  revealBtn: { width: '100%', paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginTop: 14 },
  revealBtnText: { color: '#FFF', fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
  gradeRow: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 14 },
  gradeBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, borderWidth: 1 },
  gradeInterval: { fontSize: 10, fontWeight: '700', fontVariant: ['tabular-nums'] },
  gradeLabel: { fontSize: 14, fontWeight: '900', marginTop: 2 },
  spotNotesScroll: {
    flex: 1,
    padding: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F1629',
    paddingHorizontal: 12,
    borderRadius: 12,
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  spotNoteCard: {
    backgroundColor: '#0F1629',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noteTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  noteSubjectBadge: {
    backgroundColor: 'rgba(66,142,240,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  noteSubjectText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryLight,
  },
  noteBadgePill: {
    backgroundColor: 'rgba(240,205,66,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  noteBadgePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F8AE81',
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  noteSummary: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 10,
    lineHeight: 16,
  },
  pointsContainer: {
    gap: 6,
    marginBottom: 12,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  bulletDot: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 18,
  },
  bulletText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  mnemonicBox: {
    backgroundColor: 'rgba(149,66,240,0.14)',
    borderRadius: 10,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#8B5CF6',
  },
  mnemonicLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#C281F8',
    marginBottom: 2,
  },
  mnemonicContent: {
    fontSize: 12,
    color: '#C481F8',
    fontWeight: '600',
  },
  emptyBox: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F1629',
    borderRadius: 16,
    marginTop: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
});

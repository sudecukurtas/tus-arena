import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, StyleProp, ViewStyle, TextStyle, TextInput } from 'react-native';
import { Question } from '../types';
import { useApp } from '../context/AppContext';
import { speakQuestionAudio, stopQuestionAudio } from '../utils/speech';
import { QuestionCommunity } from './QuestionCommunity';
import { Ionicons } from '@expo/vector-icons';

interface QuestionCardProps {
  question: Question;
  mode?: 'study' | 'quiz' | 'duel';
  /** seconds: soru açıldığından (ya da sıfırlandığından) ilk cevaba kadar geçen süre */
  onAnswer?: (optionId: string, isCorrect: boolean, seconds?: number) => void;
  selectedOptionId?: string;
  showExplanationDirectly?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  mode = 'study',
  onAnswer,
  selectedOptionId: externalSelected,
  showExplanationDirectly = false,
}) => {
  const { toggleStarQuestion, isQuestionStarred, theme, isDarkMode, userStats, setQuestionNote } = useApp();
  const [localSelected, setLocalSelected] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState<boolean>(showExplanationDirectly);
  const [eliminatedOptions, setEliminatedOptions] = useState<string[]>([]);
  const [isReadingAudio, setIsReadingAudio] = useState<boolean>(false);
  const savedNote = userStats.questionNotes[question.id] || '';
  const [noteEditing, setNoteEditing] = useState(false);
  const [noteDraft, setNoteDraft] = useState(savedNote);
  const notesEnabled = mode !== 'duel';
  // Süre ölçümü: kart göründüğü an başlar, ilk cevapta durur.
  const startedAtRef = useRef(Date.now());
  const timedRef = useRef(false);

  const selectedOption = externalSelected || localSelected;
  const isAnswered = selectedOption !== null && selectedOption !== undefined;
  const starred = isQuestionStarred(question.id);

  useEffect(() => {
    return () => {
      stopQuestionAudio();
    };
  }, []);

  const handleSelectOption = (optionId: string) => {
    if (isAnswered && mode !== 'study') return;
    setLocalSelected(optionId);
    setShowExplanation(true);
    const isCorrect = optionId === question.correctOptionId;
    let seconds: number | undefined;
    if (!timedRef.current) {
      timedRef.current = true;
      seconds = Math.round((Date.now() - startedAtRef.current) / 1000);
    }
    if (onAnswer) {
      onAnswer(optionId, isCorrect, seconds);
    }
  };

  const openNoteEditor = () => {
    setNoteDraft(savedNote);
    setNoteEditing(true);
  };

  const saveNote = () => {
    setQuestionNote(question.id, noteDraft);
    setNoteEditing(false);
  };

  const toggleEliminate = (optionId: string, e: any) => {
    e.stopPropagation();
    setEliminatedOptions((prev) =>
      prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId]
    );
  };

  const handleReset = () => {
    setLocalSelected(null);
    setShowExplanation(false);
    setEliminatedOptions([]);
    stopQuestionAudio();
    setIsReadingAudio(false);
    startedAtRef.current = Date.now();
    timedRef.current = false;
  };

  const handleToggleAudio = () => {
    if (isReadingAudio) {
      stopQuestionAudio();
      setIsReadingAudio(false);
    } else {
      const textParts = [
        question.clinicalVignette ? `Klinik Vaka: ${question.clinicalVignette}` : '',
        `Soru: ${question.questionText}`,
        'Seçenekler:',
        ...question.options.map((o) => `${o.id}: ${o.text}`),
      ];
      if (isAnswered && (showExplanation || showExplanationDirectly)) {
        textParts.push(`Doğru cevap: ${question.correctOptionId}. Açıklama: ${question.explanation}`);
        if (question.highYieldTip) {
          textParts.push(`Altın spot: ${question.highYieldTip}`);
        }
      }
      const fullText = textParts.filter(Boolean).join('. ');
      const started = speakQuestionAudio(
        fullText,
        () => setIsReadingAudio(true),
        () => setIsReadingAudio(false)
      );
      if (!started) {
        setIsReadingAudio(false);
      }
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
      {/* Header Info */}
      <View style={styles.headerRow}>
        <View style={styles.tagGroup}>
          <View style={[styles.sourceBadge, question.source === 'osym_cikmis' ? styles.osymBadge : styles.vakaBadge]}>
            <Text style={styles.sourceBadgeText}>
              {question.source === 'osym_cikmis' ? `🏛️ ÖSYM ${question.year || ''}` : '🧪 Örnek Vaka'}
            </Text>
          </View>
          <View style={[styles.subjectBadge, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}>
            <Text style={[styles.subjectBadgeText, { color: theme.textSecondary }]}>{question.subjectName}</Text>
          </View>
          {question.difficulty && (
            <View
              style={[
                styles.diffBadge,
                question.difficulty === 'kolay'
                  ? styles.diffKolay
                  : question.difficulty === 'zor'
                  ? styles.diffZor
                  : styles.diffOrta,
              ]}
            >
              <Text style={styles.diffText}>{question.difficulty.toUpperCase()}</Text>
            </View>
          )}
        </View>

        {/* Action icons */}
        <View style={styles.actionsRow}>
          {/* Audio TTS Button */}
          <TouchableOpacity
            onPress={handleToggleAudio}
            style={[styles.audioBtn, isReadingAudio && styles.audioBtnActive]}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isReadingAudio ? 'volume-high' : 'volume-medium-outline'}
              size={18}
              color={isReadingAudio ? theme.primary : theme.textMuted}
            />
          </TouchableOpacity>

          {isAnswered && mode === 'study' && (
            <TouchableOpacity onPress={handleReset} style={[styles.resetBtn, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}>
              <Ionicons name="refresh" size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          )}

          {notesEnabled && (
            <TouchableOpacity
              onPress={() => (noteEditing ? setNoteEditing(false) : openNoteEditor())}
              style={[styles.audioBtn, (noteEditing || !!savedNote) && styles.noteBtnActive]}
              activeOpacity={0.7}
            >
              <Ionicons
                name={savedNote ? 'document-text' : 'create-outline'}
                size={18}
                color={savedNote || noteEditing ? theme.accentGold : theme.textMuted}
              />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => toggleStarQuestion(question.id)}
            style={styles.starBtn}
            activeOpacity={0.7}
          >
            <Ionicons
              name={starred ? 'star' : 'star-outline'}
              size={20}
              color={starred ? theme.accentGold : theme.textMuted}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Clinical Vignette (Vaka Sorusu kutusu) */}
      {question.clinicalVignette && (
        <View style={[styles.vignetteContainer, { backgroundColor: isDarkMode ? '#1E293B' : '#F8FAFC', borderColor: theme.border }]}>
          <View style={styles.vignetteHeader}>
            <Ionicons name="medkit-outline" size={14} color={theme.primary} />
            <Text style={[styles.vignetteLabel, { color: theme.primary }]}>Klinik Vaka</Text>
          </View>
          <Text style={[styles.vignetteText, { color: theme.textPrimary }]}>{question.clinicalVignette}</Text>
        </View>
      )}

      {/* Main Question Text */}
      <Text style={[styles.questionText, { color: theme.textPrimary }]}>{question.questionText}</Text>

      {/* Options List */}
      <View style={styles.optionsList}>
        {question.options.map((option) => {
          const isSelected = selectedOption === option.id;
          const isCorrect = option.id === question.correctOptionId;
          const isEliminated = eliminatedOptions.includes(option.id);

          let optionStyle: StyleProp<ViewStyle> = [styles.optionNormal, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF', borderColor: theme.border }];
          let circleStyle: StyleProp<ViewStyle> = [styles.circleNormal, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }];
          let circleTextStyle: StyleProp<TextStyle> = [styles.circleTextNormal, { color: theme.textSecondary }];

          if (isAnswered) {
            if (isCorrect) {
              optionStyle = styles.optionCorrect;
              circleStyle = styles.circleCorrect;
              circleTextStyle = styles.circleTextHighlighted;
            } else if (isSelected) {
              optionStyle = styles.optionWrong;
              circleStyle = styles.circleWrong;
              circleTextStyle = styles.circleTextHighlighted;
            }
          } else if (isEliminated) {
            optionStyle = [styles.optionEliminated, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC', borderColor: theme.border }];
          }

          return (
            <View key={option.id} style={styles.optionRowContainer}>
              <TouchableOpacity
                style={[styles.optionItem, optionStyle]}
                onPress={() => handleSelectOption(option.id)}
                disabled={isAnswered && mode === 'duel'}
                activeOpacity={0.8}
              >
                <View style={[styles.circle, circleStyle]}>
                  <Text style={circleTextStyle}>{option.id}</Text>
                </View>
                <Text
                  style={[
                    styles.optionText,
                    { color: theme.textPrimary },
                    isAnswered && isCorrect && styles.correctText,
                    isEliminated && !isAnswered && styles.eliminatedText,
                  ]}
                >
                  {option.text}
                </Text>
              </TouchableOpacity>

              {/* Eliminate Button (only before answering) */}
              {!isAnswered && (
                <TouchableOpacity
                  style={styles.eliminateBtn}
                  onPress={(e) => toggleEliminate(option.id, e)}
                >
                  <Ionicons
                    name={isEliminated ? 'close-circle' : 'remove-circle-outline'}
                    size={18}
                    color={isEliminated ? theme.danger : '#94A3B8'}
                  />
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>

      {/* Explanation & Reference (Çözüm ve Açıklama) */}
      {isAnswered && (showExplanation || showExplanationDirectly) && (
        <View style={[styles.explanationBox, { backgroundColor: isDarkMode ? '#1E293B' : '#F8FAFC', borderColor: theme.border }]}>
          <View style={styles.explanationTitleRow}>
            <Ionicons
              name={selectedOption === question.correctOptionId ? 'checkmark-circle' : 'alert-circle'}
              size={18}
              color={selectedOption === question.correctOptionId ? theme.accent : theme.danger}
            />
            <Text style={[styles.explanationHeading, { color: theme.textPrimary }]}>
              {selectedOption === question.correctOptionId ? 'Tebrikler! Doğru Cevap' : 'Doğru Cevap: ' + question.correctOptionId}
            </Text>
          </View>

          <Text style={[styles.explanationBody, { color: theme.textSecondary }]}>{question.explanation}</Text>

          {question.highYieldTip && (
            <View style={styles.highYieldTipBox}>
              <Text style={styles.highYieldTipTitle}>⚡ Altın Spot Bilgi:</Text>
              <Text style={styles.highYieldTipContent}>{question.highYieldTip}</Text>
            </View>
          )}

          {question.referenceBook && (
            <View style={styles.refRow}>
              <Ionicons name="book-outline" size={12} color={theme.textMuted} />
              <Text style={[styles.refText, { color: theme.textMuted }]}>Kaynak: {question.referenceBook}</Text>
            </View>
          )}

          {mode !== 'duel' && <QuestionCommunity question={question} userAnswer={selectedOption || undefined} />}
        </View>
      )}

      {/* Kişisel not */}
      {notesEnabled && noteEditing && (
        <View style={[styles.noteBox, { borderColor: theme.accentGold + '66' }]}>
          <Text style={styles.noteTitle}>📝 Notum</Text>
          <TextInput
            style={[styles.noteInput, { color: theme.textPrimary, borderColor: theme.border }]}
            value={noteDraft}
            onChangeText={setNoteDraft}
            placeholder="Bu soruyla ilgili kendi notun, kodlaman, takıldığın nokta..."
            placeholderTextColor={theme.textMuted}
            multiline
            autoFocus
          />
          <View style={styles.noteActions}>
            <TouchableOpacity onPress={() => setNoteEditing(false)} style={styles.noteGhostBtn}>
              <Text style={[styles.noteGhostText, { color: theme.textSecondary }]}>Vazgeç</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={saveNote} style={[styles.noteSaveBtn, { backgroundColor: theme.accentGold }]}>
              <Text style={styles.noteSaveText}>{noteDraft.trim() ? 'Kaydet' : savedNote ? 'Notu sil' : 'Kapat'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      {notesEnabled && !noteEditing && !!savedNote && (
        <TouchableOpacity activeOpacity={0.8} onPress={openNoteEditor} style={[styles.noteBox, { borderColor: theme.accentGold + '44' }]}>
          <Text style={styles.noteTitle}>📝 Notum</Text>
          <Text style={[styles.noteText, { color: theme.textPrimary }]}>{savedNote}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tagGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  sourceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  osymBadge: {
    backgroundColor: 'rgba(66,142,240,0.14)',
  },
  vakaBadge: {
    backgroundColor: 'rgba(149,66,240,0.14)',
  },
  sourceBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  subjectBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  subjectBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  diffBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  diffKolay: {
    backgroundColor: 'rgba(66,240,158,0.14)',
  },
  diffOrta: {
    backgroundColor: 'rgba(240,205,66,0.14)',
  },
  diffZor: {
    backgroundColor: 'rgba(240,66,66,0.14)',
  },
  diffText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3C4',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  audioBtn: {
    padding: 5,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  audioBtnActive: {
    backgroundColor: 'rgba(66,142,240,0.14)',
  },
  resetBtn: {
    padding: 4,
    borderRadius: 8,
  },
  starBtn: {
    padding: 2,
  },
  vignetteContainer: {
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3.5,
    borderLeftColor: '#3B82F6',
    marginBottom: 12,
    borderWidth: 1,
  },
  vignetteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  vignetteLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  vignetteText: {
    fontSize: 13,
    lineHeight: 18,
  },
  questionText: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    marginBottom: 14,
  },
  optionsList: {
    gap: 8,
    marginBottom: 12,
  },
  optionRowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optionItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  optionNormal: {},
  optionCorrect: {
    backgroundColor: 'rgba(66,240,158,0.14)',
    borderColor: '#10B981',
  },
  optionWrong: {
    backgroundColor: 'rgba(240,66,66,0.14)',
    borderColor: '#EF4444',
  },
  optionEliminated: {
    opacity: 0.45,
  },
  eliminateBtn: {
    padding: 6,
  },
  circle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  circleNormal: {},
  circleCorrect: {
    backgroundColor: '#10B981',
  },
  circleWrong: {
    backgroundColor: '#EF4444',
  },
  circleTextNormal: {
    fontSize: 12,
    fontWeight: '800',
  },
  circleTextHighlighted: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  optionText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  correctText: {
    fontWeight: '700',
    color: '#81F8D7',
  },
  eliminatedText: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  explanationBox: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  explanationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  explanationHeading: {
    fontSize: 13,
    fontWeight: '800',
  },
  explanationBody: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  highYieldTipBox: {
    backgroundColor: 'rgba(240,205,66,0.14)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  highYieldTipTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F8AE81',
    marginBottom: 2,
  },
  highYieldTipContent: {
    fontSize: 12,
    color: '#F8AC81',
    lineHeight: 16,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  noteBtnActive: {
    backgroundColor: 'rgba(255,197,61,0.14)',
  },
  noteBox: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    backgroundColor: 'rgba(255,197,61,0.06)',
  },
  noteTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFC53D',
    marginBottom: 6,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 18,
  },
  noteInput: {
    minHeight: 70,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  noteActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 8,
  },
  noteGhostBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  noteGhostText: {
    fontSize: 12,
    fontWeight: '700',
  },
  noteSaveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  noteSaveText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#06101F',
  },
});

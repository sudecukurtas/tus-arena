import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { StudyPlanModal } from '../components/StudyPlanModal';
import { buildStudyPlan, PHASE_META } from '../utils/plan';
import { LEAGUE_COLORS, LEAGUE_THRESHOLDS, glow } from '../constants/theme';
import { QUESTIONS_DATA } from '../data/questionsData';
import { SPOT_NOTES_DATA } from '../data/notesData';
import { QuestionCard } from '../components/QuestionCard';
import { MockExamModal } from '../components/MockExamModal';
import { TusCalculatorModal } from '../components/TusCalculatorModal';
import { PomodoroModal } from '../components/PomodoroModal';
import { SmartPracticeModal } from '../components/SmartPracticeModal';
import { TabKey } from '../components/TabBar';
import { subjectPerformance, rankWeakest } from '../utils/analytics';
import { formatDue } from '../utils/srs';

interface HomeScreenProps {
  onNavigateTab: (tab: TabKey) => void;
  onOpenLeaderboard: () => void;
}

const dayIndex = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigateTab, onOpenLeaderboard }) => {
  const { userStats, recordQuestionAnswer, theme, today, dueCardIds, newCardIds, currentStreak, dueQuestionIds } = useApp();

  const [reviewVisible, setReviewVisible] = useState(false);
  const nextReview = useMemo(() => {
    const dues = userStats.errorNotebookIds.map(id => userStats.questionSrs[id]?.due).filter(Boolean) as string[];
    return dues.length ? dues.sort()[0] : undefined;
  }, [userStats.errorNotebookIds, userStats.questionSrs]);
  const [examModalVisible, setExamModalVisible] = useState(false);
  const [calcModalVisible, setCalcModalVisible] = useState(false);
  const [pomodoroModalVisible, setPomodoroModalVisible] = useState(false);
  const [practiceVisible, setPracticeVisible] = useState(false);
  const [planVisible, setPlanVisible] = useState(false);
  const DAILY_GOALS = userStats.dailyGoals;
  const plan = useMemo(() => buildStudyPlan(userStats), [userStats]);

  const d = dayIndex();
  const dailyQuestion = QUESTIONS_DATA[d % QUESTIONS_DATA.length];
  const dailySpot = SPOT_NOTES_DATA[d % SPOT_NOTES_DATA.length];

  // Lig ilerlemesi
  const league = LEAGUE_COLORS[userStats.league] || LEAGUE_COLORS['Bronz İntörn'];
  const li = LEAGUE_THRESHOLDS.findIndex(t => t.league === userStats.league);
  const next = LEAGUE_THRESHOLDS[li + 1];
  const curMin = li > 0 ? LEAGUE_THRESHOLDS[li].min : 1200;
  const leagueProgress = next ? Math.min(1, Math.max(0, (userStats.ratingPoints - curMin) / (next.min - curMin))) : 1;

  // Günlük görevler
  const cardGoal = Math.min(DAILY_GOALS.cards, Math.max(1, today.cards + dueCardIds.length + newCardIds.length));
  const missions = [
    {
      key: 'q',
      icon: 'help-circle',
      color: theme.primary,
      title: `${DAILY_GOALS.questions} soru çöz`,
      value: today.questions,
      goal: DAILY_GOALS.questions,
      onPress: () => setPracticeVisible(true),
    },
    {
      key: 'c',
      icon: 'albums',
      color: theme.cyan,
      title: `${cardGoal} kart tekrarla` + (dueCardIds.length > 0 ? ` (${dueCardIds.length} vadeli)` : ''),
      value: today.cards,
      goal: cardGoal,
      onPress: () => onNavigateTab('notes'),
    },
    {
      key: 'm',
      icon: 'timer',
      color: theme.accentGold,
      title: `${DAILY_GOALS.minutes} dk odaklan`,
      value: today.minutes,
      goal: DAILY_GOALS.minutes,
      onPress: () => setPomodoroModalVisible(true),
    },
  ];
  const doneCount = missions.filter(m => m.value >= m.goal).length;

  const weakest = useMemo(
    () => rankWeakest(subjectPerformance(userStats)).find(p => p.status === 'zayif' || p.status === 'gelisiyor'),
    [userStats.subjectStats]
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }} showsVerticalScrollIndicator={false}>
      {/* Karşılama + rütbe */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onOpenLeaderboard}
        style={[styles.rankCard, { backgroundColor: theme.cardBackground, borderColor: league.glow + '55' }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.hello, { color: theme.textSecondary }]}>Tekrar hoş geldin,</Text>
          <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={1}>
            {userStats.name}
          </Text>
          <Text style={[styles.target, { color: theme.textMuted }]}>
            🎯 {userStats.targetBranch} • {userStats.targetScore} puan
          </Text>
        </View>
        <View style={styles.rankRight}>
          <View style={[styles.rankBadge, { backgroundColor: league.bg, borderColor: league.glow }, glow(league.glow, 16, 0.55)]}>
            <Text style={styles.rankIcon}>{league.icon}</Text>
          </View>
          <Text style={[styles.rankName, { color: league.text }]}>{userStats.league}</Text>
        </View>
      </TouchableOpacity>
      <View style={styles.rankBarRow}>
        <View style={[styles.rankTrack, { backgroundColor: theme.surface2 }]}>
          <View style={[styles.rankFill, { width: `${leagueProgress * 100}%`, backgroundColor: league.glow }]} />
        </View>
        <Text style={[styles.rankBarText, { color: theme.textMuted }]}>
          {next ? `${next.min - userStats.ratingPoints} RP → ${next.league}` : 'Zirvedesin 👑'}
        </Text>
      </View>

      {/* Çalışma planı (sınav tarihine göre) */}
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={() => setPlanVisible(true)}
        style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: plan ? 'rgba(79,140,255,0.45)' : theme.border }]}
      >
        {!plan ? (
          <View style={styles.planEmpty}>
            <View style={[styles.smartIcon, { backgroundColor: 'rgba(79,140,255,0.14)' }]}>
              <Ionicons name="calendar" size={22} color={theme.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.smartTitle, { color: theme.textPrimary }]}>Çalışma planını oluştur</Text>
              <Text style={[styles.smartSub, { color: theme.textSecondary }]}>
                Sınav tarihini gir; geri sayım, günlük hedef ve odak branşlar otomatik çıksın.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.primary} />
          </View>
        ) : (
          <>
            <View style={styles.cardHead}>
              <View>
                <Text style={[styles.reviewKicker, { color: theme.primaryLight }]}>ÇALIŞMA PLANI • {PHASE_META[plan.phase].title.toUpperCase()}</Text>
                <Text style={[styles.planCount, { color: theme.textPrimary }]}>
                  {plan.phase === 'bitti' ? 'Sınav tarihi geçti' : plan.daysLeft === 0 ? 'Sınav bugün! 🍀' : `TUS'a ${plan.daysLeft} gün`}
                </Text>
              </View>
              <Ionicons name="settings-outline" size={18} color={theme.textMuted} />
            </View>
            <Text style={[styles.smartSub, { color: theme.textSecondary, marginBottom: 8 }]}>{PHASE_META[plan.phase].advice}</Text>
            {plan.phase !== 'bitti' && (
              <>
                <View style={styles.planLine}>
                  <Ionicons name="today-outline" size={14} color={theme.accent} />
                  <Text style={[styles.planLineText, { color: theme.textPrimary }]}>
                    Bugün: {DAILY_GOALS.questions} soru
                    {plan.neededPerDay > DAILY_GOALS.questions ? ` (bankayı yetiştirmek için ${plan.neededPerDay} önerilir)` : ''}
                    {dueQuestionIds.length > 0 ? ` + ${dueQuestionIds.length} hata tekrarı` : ''}
                    {dueCardIds.length > 0 ? ` + ${dueCardIds.length} vadeli kart` : ''}
                  </Text>
                </View>
                {plan.focus.length > 0 && (
                  <View style={styles.planLine}>
                    <Ionicons name="locate-outline" size={14} color={theme.danger} />
                    <Text style={[styles.planLineText, { color: theme.textPrimary }]}>
                      Odak: {plan.focus.map(f => f.name).join(', ')}
                    </Text>
                  </View>
                )}
                {plan.mockDue && (
                  <TouchableOpacity style={styles.planLine} onPress={() => setExamModalVisible(true)}>
                    <Ionicons name="document-text-outline" size={14} color={theme.accentGold} />
                    <Text style={[styles.planLineText, { color: theme.accentGold }]}>
                      Deneme zamanı{plan.daysSinceMock !== null ? ` (son deneme ${plan.daysSinceMock} gün önce)` : ''} →
                    </Text>
                  </TouchableOpacity>
                )}
                <View style={[styles.planWeek, { borderTopColor: theme.border }]}>
                  <Text style={[styles.missionVal, { color: theme.textSecondary }]}>
                    Bu hafta {plan.weekQuestions}/{plan.weekGoal} soru • {plan.weekMinutes} dk
                  </Text>
                  <View style={[styles.missionTrack, { backgroundColor: theme.surface2, marginTop: 6 }]}>
                    <View
                      style={[
                        styles.missionFill,
                        { width: `${Math.min(1, plan.weekQuestions / Math.max(1, plan.weekGoal)) * 100}%`, backgroundColor: theme.primary },
                      ]}
                    />
                  </View>
                </View>
              </>
            )}
          </>
        )}
      </TouchableOpacity>

      {/* Günlük görevler */}
      <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        <View style={styles.cardHead}>
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Günlük Görevler</Text>
          <View style={[styles.counterPill, { backgroundColor: doneCount === 3 ? 'rgba(34,227,160,0.15)' : theme.surface2 }]}>
            <Ionicons name="flame" size={12} color={currentStreak > 0 ? '#FF7A1A' : theme.textMuted} />
            <Text style={[styles.counterText, { color: doneCount === 3 ? theme.accent : theme.textSecondary }]}>
              {doneCount}/3 • {currentStreak} gün seri
            </Text>
          </View>
        </View>
        {missions.map(m => {
          const pct = Math.min(1, m.value / m.goal);
          const done = pct >= 1;
          return (
            <TouchableOpacity key={m.key} style={styles.mission} onPress={m.onPress} activeOpacity={0.75}>
              <View style={[styles.missionIcon, { backgroundColor: done ? m.color : m.color + '22' }]}>
                <Ionicons name={(done ? 'checkmark' : m.icon) as any} size={16} color={done ? '#06101F' : m.color} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.missionTop}>
                  <Text
                    style={[styles.missionTitle, { color: done ? theme.textMuted : theme.textPrimary }, done && styles.strike]}
                  >
                    {m.title}
                  </Text>
                  <Text style={[styles.missionVal, { color: theme.textSecondary }]}>
                    {Math.min(m.value, m.goal)}/{m.goal}
                  </Text>
                </View>
                <View style={[styles.missionTrack, { backgroundColor: theme.surface2 }]}>
                  <View style={[styles.missionFill, { width: `${pct * 100}%`, backgroundColor: m.color }]} />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Hata tekrarı (aralıklı tekrar) */}
      {userStats.errorNotebookIds.length > 0 && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => (dueQuestionIds.length > 0 ? setReviewVisible(true) : onNavigateTab('profile'))}
          style={[
            styles.review,
            dueQuestionIds.length > 0
              ? [{ borderColor: 'rgba(255,77,109,0.55)', backgroundColor: 'rgba(255,77,109,0.10)' }, glow(theme.danger, 14, 0.25)]
              : { borderColor: theme.border, backgroundColor: theme.cardBackground },
          ]}
        >
          <View style={[styles.reviewIcon, { backgroundColor: dueQuestionIds.length > 0 ? theme.danger : theme.surface2 }]}>
            <Ionicons name={dueQuestionIds.length > 0 ? 'repeat' : 'checkmark-done'} size={20} color={dueQuestionIds.length > 0 ? '#FFF' : theme.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.reviewKicker, { color: dueQuestionIds.length > 0 ? '#FF8FA3' : theme.textMuted }]}>HATA TEKRARI</Text>
            <Text style={[styles.reviewTitle, { color: theme.textPrimary }]}>
              {dueQuestionIds.length > 0 ? `${dueQuestionIds.length} yanlış soru tekrar bekliyor` : 'Bugünkü tekrarlar tamam'}
            </Text>
            <Text style={[styles.reviewSub, { color: theme.textSecondary }]}>
              {dueQuestionIds.length > 0
                ? '3 kez arayla doğru çöz → hata defterinden çıksın'
                : `${userStats.errorNotebookIds.length} soru sırada${nextReview ? ` • sıradaki ${formatDue(nextReview)}` : ''}`}
            </Text>
          </View>
          {dueQuestionIds.length > 0 && <Ionicons name="play" size={18} color={theme.danger} />}
        </TouchableOpacity>
      )}

      {/* Düello banner */}
      <TouchableOpacity activeOpacity={0.92} onPress={() => onNavigateTab('duel')} style={[{ borderRadius: 22, marginBottom: 14 }, glow('#F472B6', 22, 0.35)]}>
        <LinearGradient
          colors={['#3B0A6B', '#7A1EA8', '#E0367F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.duel}
        >
          <View style={styles.duelLeft}>
            <Text style={styles.duelKicker}>⚔️ ARENA • 1v1</Text>
            <Text style={styles.duelTitle}>DÜELLOYA GİR</Text>
            <Text style={styles.duelSub}>Yapay rakibe karşı 5 soru • 20 sn. Kazan, lig atla.</Text>
          </View>
          <View style={styles.duelBolt}>
            <Ionicons name="flash" size={34} color="#FFF" />
          </View>
        </LinearGradient>
      </TouchableOpacity>

      {/* Akıllı antrenman */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setPracticeVisible(true)}
        style={[styles.smart, { backgroundColor: theme.cardBackground, borderColor: 'rgba(34,227,160,0.4)' }]}
      >
        <View style={[styles.smartIcon, { backgroundColor: 'rgba(34,227,160,0.14)' }]}>
          <Ionicons name="pulse" size={22} color={theme.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.smartTitle, { color: theme.textPrimary }]}>Akıllı Antrenman</Text>
          <Text style={[styles.smartSub, { color: theme.textSecondary }]}>
            {weakest
              ? `Odak: ${weakest.name} (%${Math.round((weakest.accuracy || 0) * 100)}) + hata defteri`
              : 'Hata defteri ve çözülmemişlerden 10 soruluk set'}
          </Text>
        </View>
        <Ionicons name="play" size={18} color={theme.accent} />
      </TouchableOpacity>

      {/* Araçlar */}
      <View style={styles.toolRow}>
        {[
          { icon: 'document-text', label: 'Deneme', sub: 'TUS formatı', color: theme.primary, onPress: () => setExamModalVisible(true) },
          { icon: 'calculator', label: 'Puan Hesapla', sub: 'Yaklaşık tahmin', color: theme.purple, onPress: () => setCalcModalVisible(true) },
          { icon: 'timer', label: 'Pomodoro', sub: `${userStats.totalStudyMinutes || 0} dk toplam`, color: theme.accentGold, onPress: () => setPomodoroModalVisible(true) },
        ].map(t => (
          <TouchableOpacity
            key={t.label}
            style={[styles.tool, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={t.onPress}
            activeOpacity={0.85}
          >
            <View style={[styles.toolIcon, { backgroundColor: t.color + '22' }]}>
              <Ionicons name={t.icon as any} size={19} color={t.color} />
            </View>
            <Text style={[styles.toolLabel, { color: theme.textPrimary }]}>{t.label}</Text>
            <Text style={[styles.toolSub, { color: theme.textMuted }]}>{t.sub}</Text>
          </TouchableOpacity>
        ))}
      </View>


      {/* Günün sorusu */}
      <View style={styles.sectionHead}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Günün Sorusu</Text>
        <Text style={[styles.sectionTag, { color: theme.primaryLight, backgroundColor: 'rgba(79,140,255,0.14)' }]}>
          {dailyQuestion.subjectName}
        </Text>
      </View>
      <QuestionCard
        key={dailyQuestion.id}
        question={dailyQuestion}
        mode="study"
        onAnswer={(_, isCorrect, sec) => recordQuestionAnswer(dailyQuestion.id, isCorrect, sec)}
      />

      {/* Günün spotu */}
      <View style={[styles.spot, { backgroundColor: theme.cardBackground, borderColor: 'rgba(255,197,61,0.35)' }]}>
        <View style={styles.spotHead}>
          <Ionicons name="bulb" size={16} color={theme.accentGold} />
          <Text style={[styles.spotKicker, { color: theme.accentGold }]}>GÜNÜN ALTIN SPOTU • {dailySpot.subjectName.toUpperCase()}</Text>
        </View>
        <Text style={[styles.spotTitle, { color: theme.textPrimary }]}>{dailySpot.title}</Text>
        <Text style={[styles.spotSummary, { color: theme.textSecondary }]}>{dailySpot.summary}</Text>
        {dailySpot.points.slice(0, 3).map((pt, i) => (
          <View key={i} style={styles.spotPoint}>
            <Text style={{ color: theme.accentGold }}>▸</Text>
            <Text style={[styles.spotPointText, { color: theme.textPrimary }]}>{pt}</Text>
          </View>
        ))}
        <TouchableOpacity style={[styles.spotMore, { borderTopColor: theme.border }]} onPress={() => onNavigateTab('notes')}>
          <Text style={[styles.spotMoreText, { color: theme.primaryLight }]}>Tüm spotlar ve kartlar →</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 30 }} />

      <MockExamModal visible={examModalVisible} onClose={() => setExamModalVisible(false)} />
      <TusCalculatorModal visible={calcModalVisible} onClose={() => setCalcModalVisible(false)} />
      <PomodoroModal visible={pomodoroModalVisible} onClose={() => setPomodoroModalVisible(false)} />
      <SmartPracticeModal visible={practiceVisible} onClose={() => setPracticeVisible(false)} />
      <SmartPracticeModal visible={reviewVisible} onClose={() => setReviewVisible(false)} mode="review" />
      <StudyPlanModal visible={planVisible} onClose={() => setPlanVisible(false)} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  rankCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, borderWidth: 1, padding: 16 },
  hello: { fontSize: 12, fontWeight: '600' },
  name: { fontSize: 22, fontWeight: '900', marginTop: 1 },
  target: { fontSize: 11, marginTop: 4, fontWeight: '600' },
  rankRight: { alignItems: 'center', gap: 8, marginLeft: 10 },
  rankBadge: { width: 50, height: 50, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  rankIcon: { fontSize: 22, transform: [{ rotate: '-45deg' }] },
  rankName: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  rankBarRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, marginBottom: 14, paddingHorizontal: 4 },
  rankTrack: { flex: 1, height: 5, borderRadius: 3, overflow: 'hidden' },
  rankFill: { height: '100%', borderRadius: 3 },
  rankBarText: { fontSize: 10, fontWeight: '700' },
  card: { borderRadius: 20, borderWidth: 1, padding: 14, marginBottom: 14 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTitle: { fontSize: 16, fontWeight: '900' },
  counterPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  counterText: { fontSize: 10, fontWeight: '800' },
  mission: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  missionIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  missionTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  missionTitle: { fontSize: 13, fontWeight: '800' },
  strike: { textDecorationLine: 'line-through' },
  missionVal: { fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] },
  missionTrack: { height: 5, borderRadius: 3, overflow: 'hidden' },
  missionFill: { height: '100%', borderRadius: 3 },
  duel: { borderRadius: 22, padding: 20, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  duelLeft: { flex: 1 },
  duelKicker: { color: '#FBCFE8', fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  duelTitle: { color: '#FFF', fontSize: 26, fontWeight: '900', fontStyle: 'italic', letterSpacing: 0.5, marginTop: 4 },
  duelSub: { color: '#FCE7F3', fontSize: 12, marginTop: 4, opacity: 0.9 },
  duelBolt: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smart: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 14 },
  smartIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  smartTitle: { fontSize: 15, fontWeight: '900' },
  smartSub: { fontSize: 11, marginTop: 2 },
  toolRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  tool: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 12, alignItems: 'flex-start' },
  toolIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  toolLabel: { fontSize: 12, fontWeight: '900' },
  toolSub: { fontSize: 10, marginTop: 2 },
  review: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 14 },
  reviewIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  reviewKicker: { fontSize: 9, fontWeight: '900', letterSpacing: 1.6 },
  reviewTitle: { fontSize: 15, fontWeight: '900', marginTop: 2 },
  reviewSub: { fontSize: 11, marginTop: 2 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 14 },
  errorText: { flex: 1, fontSize: 13, fontWeight: '700' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '900' },
  sectionTag: { fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  spot: { borderRadius: 18, borderWidth: 1, padding: 16, marginTop: 14 },
  spotHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  spotKicker: { fontSize: 10, fontWeight: '900', letterSpacing: 1.2, flexShrink: 1 },
  spotTitle: { fontSize: 15, fontWeight: '900', marginBottom: 4 },
  spotSummary: { fontSize: 12, marginBottom: 10, lineHeight: 17 },
  spotPoint: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  spotPointText: { flex: 1, fontSize: 12, lineHeight: 18 },
  spotMore: { borderTopWidth: 1, paddingTop: 10, marginTop: 4, alignItems: 'center' },
  spotMoreText: { fontSize: 12, fontWeight: '800' },
  planEmpty: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  planCount: { fontSize: 22, fontWeight: '900', marginTop: 2 },
  planLine: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  planLineText: { flex: 1, fontSize: 12, fontWeight: '700' },
  planWeek: { borderTopWidth: 1, marginTop: 8, paddingTop: 8 },
});

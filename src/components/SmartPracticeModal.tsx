import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { glow } from '../constants/theme';
import { Question, SubjectType } from '../types';
import { buildSmartSet } from '../utils/analytics';
import { QUESTIONS_DATA } from '../data/questionsData';
import { QUESTION_GRADUATE_AFTER } from '../utils/srs';

const REVIEW_LIMIT = 20;
const Q_BY_ID: Record<string, Question> = Object.fromEntries(QUESTIONS_DATA.map(q => [q.id, q]));
import { QuestionCard } from './QuestionCard';

interface Props {
  visible: boolean;
  onClose: () => void;
  focusSubject?: SubjectType;
  focusName?: string;
  /** review: yalnızca hata defterinde tekrar zamanı gelmiş sorular */
  mode?: 'smart' | 'review';
}

export const SmartPracticeModal: React.FC<Props> = ({ visible, onClose, focusSubject, focusName, mode = 'smart' }) => {
  const { theme, userStats, recordQuestionAnswer, dueQuestionIds } = useApp();
  const isReview = mode === 'review';
  const [masteredAtStart, setMasteredAtStart] = useState(0);
  // Oturum başındaki tekrar adımları (cevaplandıkça context değiştiği için sabitlenir)
  const [stageAtStart, setStageAtStart] = useState<Record<string, number>>({});

  const buildSet = () =>
    isReview
      ? dueQuestionIds.slice(0, REVIEW_LIMIT).map(id => Q_BY_ID[id]).filter(Boolean)
      : buildSmartSet(userStats, 10, focusSubject);

  const startSession = () => {
    setSet(buildSet());
    setIdx(0);
    setResults({});
    setMasteredAtStart(userStats.questionsMastered || 0);
    setStageAtStart(Object.fromEntries(Object.entries(userStats.questionSrs).map(([k, v]) => [k, v.reps])));
  };
  const [set, setSet] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (visible) startSession();
    // Set yalnızca modal açılırken kurulur; cevaplar setin değişmesine yol açmasın.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, focusSubject, mode]);

  const done = set.length > 0 && idx >= set.length;
  const q = set[idx];
  const answered = q ? results[q.id] !== undefined : false;
  const correct = Object.values(results).filter(Boolean).length;
  const total = Object.keys(results).length;
  const graduated = (userStats.questionsMastered || 0) - masteredAtStart;

  const handleAnswer = (isCorrect: boolean, seconds?: number) => {
    if (!q || answered) return;
    setResults(r => ({ ...r, [q.id]: isCorrect }));
    recordQuestionAnswer(q.id, isCorrect, seconds);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.background }]}>
        <View style={[styles.top, { borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={onClose} style={[styles.iconBtn, { backgroundColor: theme.surface2 }]}>
            <Ionicons name="close" size={20} color={theme.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[styles.kicker, { color: isReview ? theme.danger : theme.accent }]}>{isReview ? 'HATA TEKRARI' : 'AKILLI ANTRENMAN'}</Text>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {isReview ? 'Yanlışlarını Kalıcı Olarak Kapat' : focusName || 'Zayıf Noktalarına Saldır'}
            </Text>
          </View>
          <View style={[styles.score, { borderColor: theme.border }]}>
            <Text style={[styles.scoreText, { color: theme.accent }]}>{correct}</Text>
            <Text style={[styles.scoreSep, { color: theme.textMuted }]}>/{total}</Text>
          </View>
        </View>

        {/* İlerleme segmentleri */}
        <View style={styles.segments}>
          {set.map((s, i) => {
            const r = results[s.id];
            const bg = r === true ? theme.accent : r === false ? theme.danger : i === idx ? theme.primary : theme.surface2;
            return <View key={s.id} style={[styles.seg, { backgroundColor: bg }]} />;
          })}
        </View>

        {done ? (
          <View style={styles.doneBox}>
            <Text style={styles.doneEmoji}>{correct / Math.max(1, total) >= 0.7 ? '🔥' : '💪'}</Text>
            <Text style={[styles.doneTitle, { color: theme.textPrimary }]}>
              {correct} / {total} doğru
            </Text>
            {isReview ? (
              <Text style={[styles.doneSub, { color: theme.textSecondary }]}>
                {graduated > 0
                  ? `🎓 ${graduated} soru 3 tekrarı tamamlayıp hata defterinden çıktı. `
                  : ''}
                Doğrular bir sonraki aralığa geçti, yanlışlar yarın tekrar gelecek.
                {dueQuestionIds.length > 0 ? ` Bugün ${dueQuestionIds.length} tekrar daha var.` : ' Bugünlük tekrar bitti.'}
              </Text>
            ) : (
              <Text style={[styles.doneSub, { color: theme.textSecondary }]}>
                Sonuçlar branş analizine işlendi. Yanlışlar hata defterine girdi ve yarından itibaren tekrar sırasına alındı.
              </Text>
            )}
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.primary }, glow(theme.primary)]}
              onPress={isReview && dueQuestionIds.length === 0 ? onClose : startSession}
            >
              <Ionicons name="refresh" size={18} color="#FFF" />
              <Text style={styles.primaryBtnText}>{isReview ? (dueQuestionIds.length ? 'Devam Et' : 'Tamam') : 'Yeni Set'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={{ marginTop: 14 }}>
              <Text style={{ color: theme.textSecondary, fontWeight: '700' }}>Kapat</Text>
            </TouchableOpacity>
          </View>
        ) : q ? (
          <>
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 110 }}>
              <Text style={[styles.counter, { color: theme.textMuted }]}>
                SORU {idx + 1} / {set.length}
                {isReview
                  ? `  •  TEKRAR ${(stageAtStart[q.id] ?? 0) + 1}/${QUESTION_GRADUATE_AFTER}`
                  : userStats.errorNotebookIds.includes(q.id) ? '  •  HATA DEFTERİNDEN' : ''}
              </Text>
              <QuestionCard key={q.id} question={q} mode="quiz" onAnswer={(_, ok, sec) => handleAnswer(ok, sec)} />
            </ScrollView>
            <View style={[styles.footer, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}>
              <TouchableOpacity
                disabled={!answered}
                style={[
                  styles.primaryBtn,
                  { backgroundColor: answered ? theme.primary : theme.surface2, flex: 1 },
                  answered && glow(theme.primary, 12, 0.4),
                ]}
                onPress={() => setIdx(i => i + 1)}
              >
                <Text style={[styles.primaryBtnText, !answered && { color: theme.textMuted }]}>
                  {idx + 1 === set.length ? 'Bitir' : 'Sonraki Soru'}
                </Text>
                <Ionicons name="arrow-forward" size={18} color={answered ? '#FFF' : theme.textMuted} />
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.doneBox}>
            <Text style={[styles.doneSub, { color: theme.textSecondary }]}>
              {isReview ? 'Şu an tekrar zamanı gelmiş soru yok. 🎉' : 'Bu filtre için soru bulunamadı.'}
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, gap: 10 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  title: { fontSize: 15, fontWeight: '900', marginTop: 2 },
  score: { flexDirection: 'row', alignItems: 'baseline', borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  scoreText: { fontSize: 16, fontWeight: '900' },
  scoreSep: { fontSize: 12, fontWeight: '700' },
  segments: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, paddingTop: 12 },
  seg: { flex: 1, height: 5, borderRadius: 3 },
  counter: { fontSize: 11, fontWeight: '900', letterSpacing: 1.5, marginBottom: 10 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14, borderTopWidth: 1, flexDirection: 'row' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 14,
  },
  primaryBtnText: { color: '#FFF', fontWeight: '900', fontSize: 15 },
  doneBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  doneEmoji: { fontSize: 56, marginBottom: 10 },
  doneTitle: { fontSize: 26, fontWeight: '900' },
  doneSub: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginTop: 8, marginBottom: 22 },
});

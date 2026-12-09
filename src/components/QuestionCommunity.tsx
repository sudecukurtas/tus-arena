// Cevaplanmış bir sorunun altında: çözenlerin doğru oranı, yapay zekâ anlatımı ve tartışma.
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Question } from '../types';
import { useApp } from '../context/AppContext';
import { useCloud } from '../context/CloudContext';
import { fetchQuestionStat, fetchCommentCount, explainQuestion, QuestionStat } from '../lib/cloud';
import { CommentsModal } from './CommentsModal';

const MIN_ATTEMPTS = 5; // daha az veride yüzde yanıltıcı olur

/**
 * Yapay zekâ asistanı ücretli (Anthropic API) olduğu için kapalı.
 * Açmak için: .env.local'a EXPO_PUBLIC_AI_ENABLED=1 ekle ve sunucuya ANTHROPIC_API_KEY yükle
 * (bkz. docs/bulut-kurulumu.md, adım 5).
 */
const AI_ENABLED = process.env.EXPO_PUBLIC_AI_ENABLED === '1';

interface Props {
  question: Question;
  userAnswer?: string;
}

export const QuestionCommunity: React.FC<Props> = ({ question, userAnswer }) => {
  const { theme } = useApp();
  const cloud = useCloud();
  const signedIn = !!cloud.session;
  const [stat, setStat] = useState<QuestionStat | null>(null);
  const [commentCount, setCommentCount] = useState<number | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!cloud.enabled) return;
    let alive = true;
    // Kendi cevabın da sayılsın diye kısa bir gecikmeyle çek
    const t = setTimeout(() => {
      fetchQuestionStat(question.id).then(s => alive && setStat(s));
      if (signedIn) fetchCommentCount(question.id).then(n => alive && setCommentCount(n));
    }, 800);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [question.id, signedIn, cloud.enabled]);

  if (!cloud.enabled) return null;

  const askAi = async () => {
    setAiBusy(true);
    setAiError(null);
    try {
      setAiText(await explainQuestion(question, userAnswer));
    } catch (e: any) {
      setAiError(e.message);
    } finally {
      setAiBusy(false);
    }
  };

  const pct = stat && stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : null;

  return (
    <View style={[styles.wrap, { borderTopColor: theme.border }]}>
      {stat && (
        <View style={styles.statRow}>
          <Ionicons name="people" size={14} color={theme.cyan} />
          {stat.attempts >= MIN_ATTEMPTS && pct !== null ? (
            <>
              <Text style={[styles.statText, { color: theme.textPrimary }]}>
                Çözenlerin <Text style={{ fontWeight: '900', color: pct < 40 ? theme.danger : pct < 70 ? theme.accentGold : theme.accent }}>%{pct}</Text>'i doğru yaptı
              </Text>
              <Text style={[styles.statSub, { color: theme.textMuted }]}>{stat.attempts} kişi</Text>
            </>
          ) : (
            <Text style={[styles.statText, { color: theme.textMuted }]}>
              Doğru oranı için henüz yeterli çözüm yok ({stat.attempts} kişi)
            </Text>
          )}
        </View>
      )}

      {!signedIn ? (
        <Text style={[styles.hint, { color: theme.textMuted }]}>
          {AI_ENABLED ? '🤖 Yapay zekâ anlatımı ve 💬 tartışma' : '💬 Tartışma'} için Profil → Hesap & Senkron'dan giriş yap.
        </Text>
      ) : (
        <View style={styles.btnRow}>
          {AI_ENABLED && (
          <TouchableOpacity
            style={[styles.btn, { borderColor: theme.purple + '66', backgroundColor: 'rgba(167,139,250,0.10)' }]}
            onPress={askAi}
            disabled={aiBusy}
            activeOpacity={0.8}
          >
            {aiBusy ? <ActivityIndicator size="small" color={theme.purple} /> : <Ionicons name="sparkles" size={15} color={theme.purple} />}
            <Text style={[styles.btnText, { color: theme.purple }]}>{aiText ? 'Tekrar anlat' : 'Bana basitçe anlat'}</Text>
          </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.btn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}
            onPress={() => setCommentsOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="chatbubbles-outline" size={15} color={theme.textPrimary} />
            <Text style={[styles.btnText, { color: theme.textPrimary }]}>
              Tartışma{commentCount ? ` (${commentCount})` : ''}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {aiError && <Text style={[styles.error, { color: theme.danger }]}>{aiError}</Text>}
      {aiText && (
        <View style={[styles.aiBox, { borderColor: theme.purple + '55' }]}>
          <Text style={[styles.aiTitle, { color: theme.purple }]}>🤖 Yapay zekâ anlatımı</Text>
          <Text style={[styles.aiText, { color: theme.textPrimary }]}>{aiText}</Text>
          <Text style={[styles.aiNote, { color: theme.textMuted }]}>
            Yapay zekâ hata yapabilir; kitaptaki açıklama ve kaynakla karşılaştır.
          </Text>
        </View>
      )}

      {signedIn && (
        <CommentsModal
          visible={commentsOpen}
          questionId={question.id}
          title={question.questionText}
          onClose={() => setCommentsOpen(false)}
          onCountChange={setCommentCount}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { borderTopWidth: 1, marginTop: 10, paddingTop: 10, gap: 8 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statText: { flex: 1, fontSize: 12 },
  statSub: { fontSize: 11 },
  hint: { fontSize: 11, lineHeight: 16 },
  btnRow: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: 12, paddingVertical: 9 },
  btnText: { fontSize: 12, fontWeight: '800' },
  error: { fontSize: 12, fontWeight: '700' },
  aiBox: { borderWidth: 1, borderRadius: 12, padding: 12, backgroundColor: 'rgba(167,139,250,0.06)' },
  aiTitle: { fontSize: 11, fontWeight: '900', marginBottom: 6 },
  aiText: { fontSize: 13, lineHeight: 19 },
  aiNote: { fontSize: 10, marginTop: 8, fontStyle: 'italic' },
});

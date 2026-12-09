// Supabase üzerindeki ortak özellikler: soru istatistiği, sıralama, yorumlar, yapay zekâ anlatımı.
// Hepsi giriş yapılmamışsa ya da bulut yapılandırılmamışsa sessizce devre dışı kalır.
import { supabase } from './supabase';
import { Question } from '../types';

async function currentUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

// ---------------------------------------------------------------------------
// "Bu soruyu doğru yapanların oranı"
// ---------------------------------------------------------------------------

/** Kullanıcının bu soruya ilk cevabını ortak istatistiğe işler (fire-and-forget). */
export function recordAnswerRemote(questionId: string, correct: boolean) {
  if (!supabase) return;
  currentUserId().then(uid => {
    if (uid) supabase!.rpc('record_answer', { p_question_id: questionId, p_correct: correct }).then(() => {}, () => {});
  });
}

export function recordAnswersRemote(items: { q: string; c: boolean }[]) {
  if (!supabase || items.length === 0) return;
  currentUserId().then(uid => {
    if (uid) supabase!.rpc('record_answers', { p_items: items.slice(0, 200) }).then(() => {}, () => {});
  });
}

export interface QuestionStat {
  attempts: number;
  correct: number;
}

export async function fetchQuestionStat(questionId: string): Promise<QuestionStat | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('question_stats')
    .select('attempts, correct')
    .eq('question_id', questionId)
    .maybeSingle();
  if (error) return null;
  return data ?? { attempts: 0, correct: 0 };
}

// ---------------------------------------------------------------------------
// Deneme sıralaması
// ---------------------------------------------------------------------------

export interface ExamRank {
  rank: number;
  total: number;
}

export async function submitExamResult(scope: 'full' | 'temel' | 'klinik', net: number, totalQuestions: number): Promise<ExamRank | null> {
  if (!supabase) return null;
  const uid = await currentUserId();
  if (!uid) return null;
  const { error } = await supabase.from('exam_results').insert({ user_id: uid, scope, net, total_questions: totalQuestions });
  if (error) return null;
  const { data, error: rankErr } = await supabase.rpc('exam_rank', { p_scope: scope, p_net: net });
  if (rankErr || !data?.[0]) return null;
  return { rank: Number(data[0].rank), total: Number(data[0].total) };
}

// ---------------------------------------------------------------------------
// Yorumlar
// ---------------------------------------------------------------------------

export interface CommentItem {
  id: number;
  body: string;
  created_at: string;
  user_id: string;
  author: string;
  mine: boolean;
}

export async function fetchCommentCount(questionId: string): Promise<number | null> {
  if (!supabase || !(await currentUserId())) return null;
  const { data, error } = await supabase.rpc('comment_count', { p_question_id: questionId });
  return error ? null : Number(data);
}

export async function listComments(questionId: string): Promise<CommentItem[]> {
  if (!supabase) return [];
  const uid = await currentUserId();
  const { data, error } = await supabase
    .from('comments')
    .select('id, body, created_at, user_id, profiles(display_name)')
    .eq('question_id', questionId)
    .order('created_at', { ascending: true })
    .limit(200);
  if (error || !data) throw new Error('Yorumlar yüklenemedi.');
  return data.map((r: any) => ({
    id: r.id,
    body: r.body,
    created_at: r.created_at,
    user_id: r.user_id,
    author: (Array.isArray(r.profiles) ? r.profiles[0]?.display_name : r.profiles?.display_name) || 'Dr. Aday',
    mine: r.user_id === uid,
  }));
}

export async function addComment(questionId: string, body: string): Promise<void> {
  if (!supabase) throw new Error('Bulut kapalı.');
  const uid = await currentUserId();
  if (!uid) throw new Error('Yorum yazmak için giriş yap.');
  const { error } = await supabase.from('comments').insert({ question_id: questionId, body: body.trim(), user_id: uid });
  if (error) throw new Error(error.message.includes('hızlı') ? 'Çok hızlı yorum gönderiyorsun, biraz bekle.' : 'Yorum gönderilemedi.');
}

export async function deleteComment(id: number): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('comments').delete().eq('id', id);
  if (error) throw new Error('Yorum silinemedi.');
}

export async function reportComment(id: number): Promise<void> {
  if (!supabase) return;
  const uid = await currentUserId();
  if (!uid) throw new Error('Giriş yapmalısın.');
  const { error } = await supabase.from('comment_reports').insert({ comment_id: id, user_id: uid });
  // Aynı yorumu ikinci kez şikâyet etmek hata değil.
  if (error && error.code !== '23505') throw new Error('Şikâyet gönderilemedi.');
}

// ---------------------------------------------------------------------------
// Yapay zekâ: "Bu soruyu bana basitçe anlat"
// ---------------------------------------------------------------------------

export async function explainQuestion(q: Question, userAnswer?: string): Promise<string> {
  if (!supabase) throw new Error('Bulut kapalı.');
  if (!(await currentUserId())) throw new Error('Asistanı kullanmak için giriş yap.');
  const { data, error } = await supabase.functions.invoke('explain', {
    body: {
      subjectName: q.subjectName,
      clinicalVignette: q.clinicalVignette,
      questionText: q.questionText,
      options: q.options.map(o => o.text),
      correctOptionId: q.correctOptionId,
      explanation: q.explanation,
      userAnswer,
    },
  });
  if (error) {
    // Fonksiyonun döndürdüğü Türkçe hata mesajını göster
    let message = 'Asistana ulaşılamadı.';
    try {
      const ctx = (error as any).context;
      const payload = ctx && typeof ctx.json === 'function' ? await ctx.json() : null;
      if (typeof payload?.error === 'string') message = payload.error;
    } catch {
      // gövde okunamadı → genel mesaj
    }
    throw new Error(message);
  }
  if (!data?.text) throw new Error(data?.error || 'Asistan yanıt vermedi.');
  return data.text as string;
}

import { Question, SubjectType, UserStats, CategoryType } from '../types';
import { QUESTIONS_DATA } from '../data/questionsData';

export interface SubjectInfo {
  key: SubjectType;
  name: string;
  category: CategoryType;
}

export const SUBJECTS: SubjectInfo[] = (() => {
  const seen = new Map<SubjectType, SubjectInfo>();
  for (const q of QUESTIONS_DATA) {
    if (!seen.has(q.subject)) seen.set(q.subject, { key: q.subject, name: q.subjectName, category: q.category });
  }
  return Array.from(seen.values());
})();

export interface SubjectPerformance extends SubjectInfo {
  attempted: number;
  correct: number;
  accuracy: number | null; // null = hiç çözülmedi
  /** Laplace düzeltmeli doğruluk: az veride aşırı uç değerleri yumuşatır. */
  smoothed: number;
  status: 'zayif' | 'gelisiyor' | 'guclu' | 'yok';
}

export function subjectPerformance(stats: UserStats): SubjectPerformance[] {
  return SUBJECTS.map(s => {
    const st = stats.subjectStats[s.key] || { attempted: 0, correct: 0 };
    const accuracy = st.attempted > 0 ? st.correct / st.attempted : null;
    const smoothed = (st.correct + 1) / (st.attempted + 2);
    let status: SubjectPerformance['status'] = 'yok';
    if (st.attempted > 0) status = smoothed < 0.55 ? 'zayif' : smoothed < 0.75 ? 'gelisiyor' : 'guclu';
    return { ...s, attempted: st.attempted, correct: st.correct, accuracy, smoothed, status };
  });
}

/** Zayıftan güçlüye; hiç çözülmeyenler en sonda ama "keşfedilmeli" olarak. */
export function rankWeakest(perf: SubjectPerformance[]): SubjectPerformance[] {
  return [...perf].sort((a, b) => {
    if (a.attempted === 0 && b.attempted > 0) return 1;
    if (b.attempted === 0 && a.attempted > 0) return -1;
    return a.smoothed - b.smoothed;
  });
}

/** TUS formatında 100 soruluk testte beklenen net (yanlış = -0.25). */
export function expectedNet(accuracy: number): number {
  return Math.round((accuracy * 100 - ((1 - accuracy) * 100) / 4) * 10) / 10;
}

/**
 * Akıllı antrenman seti: hata defteri → zayıf branş → çözülmemiş → kalan.
 * Her kovadan sonra karıştırılır, böylece set her seferinde değişir.
 */
export function buildSmartSet(stats: UserStats, size = 10, focus?: SubjectType): Question[] {
  const shuffle = <T,>(arr: T[]) => arr.map(v => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const pool = focus ? QUESTIONS_DATA.filter(q => q.subject === focus) : QUESTIONS_DATA;
  const errors = new Set(stats.errorNotebookIds);
  const solved = new Set(stats.solvedQuestionIds);
  const weakOrder = rankWeakest(subjectPerformance(stats))
    .filter(p => p.status === 'zayif' || p.status === 'gelisiyor')
    .map(p => p.key);

  const picked: Question[] = [];
  const take = (qs: Question[]) => {
    for (const q of qs) {
      if (picked.length >= size) return;
      if (!picked.includes(q)) picked.push(q);
    }
  };

  take(shuffle(pool.filter(q => errors.has(q.id))));
  for (const subj of weakOrder) take(shuffle(pool.filter(q => q.subject === subj && !solved.has(q.id))));
  take(shuffle(pool.filter(q => !solved.has(q.id))));
  for (const subj of weakOrder) take(shuffle(pool.filter(q => q.subject === subj)));
  take(shuffle(pool));
  return picked;
}

// ---------------------------------------------------------------------------
// TUS formatında deneme
// Not: Branş dağılımı son yılların sınavlarına yakın bir yaklaşımdır; ÖSYM her
// dönem küçük farklılıklar yapabilir.
// ---------------------------------------------------------------------------

export const TUS_DISTRIBUTION: { subject: SubjectType; count: number }[] = [
  { subject: 'anatomi', count: 12 },
  { subject: 'fizyoloji', count: 16 },
  { subject: 'biyokimya', count: 16 },
  { subject: 'mikrobiyoloji', count: 20 },
  { subject: 'patoloji', count: 20 },
  { subject: 'farmakoloji', count: 16 },
  { subject: 'dahiliye', count: 30 },
  { subject: 'pediatri', count: 25 },
  { subject: 'genel_cerrahi', count: 20 },
  { subject: 'kadin_dogum', count: 15 },
  { subject: 'kucuk_stajlar', count: 10 },
];

export type TusScope = 'full' | 'temel' | 'klinik';

export const TUS_SCOPE_META: Record<TusScope, { title: string; questions: number; minutes: number }> = {
  full: { title: 'Tam TUS Denemesi', questions: 200, minutes: 300 },
  temel: { title: 'Temel Tıp Bilimleri Testi', questions: 100, minutes: 150 },
  klinik: { title: 'Klinik Tıp Bilimleri Testi', questions: 100, minutes: 150 },
};

/**
 * Branş dağılımına göre deneme kitapçığı oluşturur. Her branşta önce
 * çözülmemiş sorular seçilir; sorular kitapçıktaki gibi branş sırasıyla dizilir.
 */
export function buildTusExam(scope: TusScope, solvedIds: string[]): Question[] {
  const solved = new Set(solvedIds);
  const shuffle = <T,>(arr: T[]) => arr.map(v => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const subjectCategory = Object.fromEntries(SUBJECTS.map(s => [s.key, s.category]));
  const out: Question[] = [];
  for (const { subject, count } of TUS_DISTRIBUTION) {
    const cat = subjectCategory[subject];
    if (scope !== 'full' && cat !== scope) continue;
    const pool = QUESTIONS_DATA.filter(q => q.subject === subject);
    const fresh = shuffle(pool.filter(q => !solved.has(q.id)));
    const seen = shuffle(pool.filter(q => solved.has(q.id)));
    out.push(...[...fresh, ...seen].slice(0, count));
  }
  return out;
}

export interface SubjectScore {
  subject: SubjectType;
  name: string;
  category: CategoryType;
  total: number;
  correct: number;
  wrong: number;
  empty: number;
  net: number;
}

/** Deneme sonucu için branş bazlı karne (sıra: TUS kitapçık sırası). */
export function scoreBySubject(questions: Question[], answers: Record<string, string>): SubjectScore[] {
  const map = new Map<SubjectType, SubjectScore>();
  for (const q of questions) {
    let s = map.get(q.subject);
    if (!s) {
      s = { subject: q.subject, name: q.subjectName, category: q.category, total: 0, correct: 0, wrong: 0, empty: 0, net: 0 };
      map.set(q.subject, s);
    }
    s.total++;
    const a = answers[q.id];
    if (!a) s.empty++;
    else if (a === q.correctOptionId) s.correct++;
    else s.wrong++;
  }
  const order = TUS_DISTRIBUTION.map(d => d.subject);
  return Array.from(map.values())
    .map(s => ({ ...s, net: Math.round((s.correct - s.wrong / 4) * 100) / 100 }))
    .sort((a, b) => order.indexOf(a.subject) - order.indexOf(b.subject));
}

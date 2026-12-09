// SM-2 tabanlı aralıklı tekrar (Anki benzeri) + tarih yardımcıları.

export type ReviewGrade = 0 | 1 | 2 | 3; // 0 Tekrar, 1 Zor, 2 İyi, 3 Kolay

export interface CardSrsState {
  ease: number;      // kolaylık katsayısı (min 1.3)
  interval: number;  // gün
  reps: number;      // art arda başarılı tekrar
  lapses: number;    // unutma sayısı
  due: string;       // YYYY-MM-DD
  lastReviewed: string;
}

export const MASTERED_INTERVAL = 21;

export const GRADE_META: { grade: ReviewGrade; label: string; color: string }[] = [
  { grade: 0, label: 'Tekrar', color: '#FF4D6D' },
  { grade: 1, label: 'Zor', color: '#FFC53D' },
  { grade: 2, label: 'İyi', color: '#22E3A0' },
  { grade: 3, label: 'Kolay', color: '#4F8CFF' },
];

export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return dateKey(dt);
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function scheduleCard(prev: CardSrsState | undefined, grade: ReviewGrade, today = dateKey()): CardSrsState {
  const s: CardSrsState = prev
    ? { ...prev }
    : { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: today, lastReviewed: today };

  if (grade === 0) {
    s.reps = 0;
    s.interval = 0; // bugün tekrar
    s.lapses += 1;
    s.ease = Math.max(1.3, s.ease - 0.2);
  } else if (grade === 1) {
    s.interval = s.reps === 0 ? 1 : Math.max(s.interval + 1, Math.round(s.interval * 1.2));
    s.ease = Math.max(1.3, s.ease - 0.15);
    s.reps += 1;
  } else if (grade === 2) {
    s.interval = s.reps === 0 ? 1 : s.reps === 1 ? 3 : Math.max(s.interval + 1, Math.round(s.interval * s.ease));
    s.reps += 1;
  } else {
    s.interval = s.reps === 0 ? 4 : Math.max(s.interval + 2, Math.round(s.interval * s.ease * 1.3));
    s.ease = s.ease + 0.15;
    s.reps += 1;
  }
  s.due = addDays(today, s.interval);
  s.lastReviewed = today;
  return s;
}

export function formatInterval(days: number): string {
  if (days <= 0) return '<1g';
  if (days < 30) return `${days}g`;
  if (days < 365) return `${Math.round(days / 30)}ay`;
  return `${(days / 365).toFixed(1)}y`;
}

export function isDue(state: CardSrsState | undefined, today = dateKey()): boolean {
  return !!state && state.due <= today;
}

// ---------------------------------------------------------------------------
// Yanlış sorular için aralıklı tekrar (hata defteri)
// Yanlış → 1 gün sonra. Vadesi gelmiş soruyu doğru çözmek → 3 gün → 7 gün → çıkar.
// ---------------------------------------------------------------------------

export const QUESTION_STEPS = [1, 3, 7]; // gün; son adım da doğru çözülürse soru "öğrenildi" sayılır
export const QUESTION_GRADUATE_AFTER = QUESTION_STEPS.length;

export type QuestionReviewResult =
  | { kind: 'scheduled'; state: CardSrsState }
  | { kind: 'graduated' }
  | { kind: 'unchanged' };

/**
 * @param prev   sorunun mevcut tekrar durumu (hata defterinde değilse undefined)
 * @param correct cevap doğru mu
 * @param inNotebook soru hata defterinde mi (eski verilerde durum kaydı olmayabilir)
 */
export function scheduleQuestion(
  prev: CardSrsState | undefined,
  correct: boolean,
  inNotebook: boolean,
  today = dateKey()
): QuestionReviewResult {
  if (!correct) {
    return {
      kind: 'scheduled',
      state: {
        ease: 2.5,
        interval: QUESTION_STEPS[0],
        reps: 0,
        lapses: (prev?.lapses || 0) + (prev ? 1 : 0),
        due: addDays(today, QUESTION_STEPS[0]),
        lastReviewed: today,
      },
    };
  }
  if (!inNotebook && !prev) return { kind: 'unchanged' };
  // Vadesi gelmeden doğru çözmek tekrar adımını ilerletmez.
  if (prev && prev.due > today) return { kind: 'unchanged' };

  const reps = (prev?.reps || 0) + 1;
  if (reps >= QUESTION_GRADUATE_AFTER) return { kind: 'graduated' };
  const interval = QUESTION_STEPS[reps];
  return {
    kind: 'scheduled',
    state: {
      ease: 2.5,
      interval,
      reps,
      lapses: prev?.lapses || 0,
      due: addDays(today, interval),
      lastReviewed: today,
    },
  };
}

export function formatDue(due: string, today = dateKey()): string {
  const d = daysBetween(today, due);
  if (d <= 0) return 'bugün';
  if (d === 1) return 'yarın';
  return `${d} gün sonra`;
}

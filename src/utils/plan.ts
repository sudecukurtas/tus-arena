// Sınav tarihine göre çalışma planı hesapları.
import { UserStats } from '../types';
import { QUESTIONS_DATA } from '../data/questionsData';
import { dateKey, addDays, daysBetween } from './srs';
import { subjectPerformance, rankWeakest, SubjectPerformance } from './analytics';

export type PlanPhase = 'temel' | 'pekistirme' | 'son_duzluk' | 'bitti';

export const PHASE_META: Record<PlanPhase, { title: string; advice: string; mockEveryDays: number }> = {
  temel: {
    title: 'Konu + soru dönemi',
    advice: 'Her gün yeni konu çalış, aynı gün o konudan soru çöz. Ayda 2 deneme yeter.',
    mockEveryDays: 14,
  },
  pekistirme: {
    title: 'Pekiştirme dönemi',
    advice: 'Soru ağırlıklı çalış, zayıf branşlara yüklen. Haftada 1 tam deneme çöz.',
    mockEveryDays: 7,
  },
  son_duzluk: {
    title: 'Son düzlük',
    advice: 'Yeni konu açma. Hata defteri, kartlar ve haftada 2 deneme.',
    mockEveryDays: 3,
  },
  bitti: {
    title: 'Sınav günü geçti',
    advice: 'Yeni sınav tarihini girerek planı güncelle.',
    mockEveryDays: 0,
  },
};

export interface StudyPlan {
  daysLeft: number;
  phase: PlanPhase;
  unsolved: number;
  /** Çözülmemiş soruları sınavdan 2 hafta önce bitirmek için gereken günlük yeni soru */
  neededPerDay: number;
  focus: SubjectPerformance[];
  weekQuestions: number;
  weekGoal: number;
  weekMinutes: number;
  daysSinceMock: number | null;
  mockDue: boolean;
}

/** "GG.AA.YYYY" → "YYYY-MM-DD" (geçersizse null) */
export function parseTrDate(input: string): string | null {
  const m = input.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return dateKey(dt);
}

export function formatTrDate(key: string): string {
  const [y, m, d] = key.split('-');
  return `${d}.${m}.${y}`;
}

/** Deneme kayıtlarındaki tarih tr-TR biçiminde (GG.AA.YYYY) tutuluyor. */
function mockDateKey(trDate: string): string | null {
  return parseTrDate(trDate);
}

export function buildStudyPlan(stats: UserStats, today = dateKey()): StudyPlan | null {
  if (!stats.examDate) return null;
  const daysLeft = daysBetween(today, stats.examDate);
  const phase: PlanPhase = daysLeft < 0 ? 'bitti' : daysLeft <= 30 ? 'son_duzluk' : daysLeft <= 90 ? 'pekistirme' : 'temel';

  const solved = new Set(stats.solvedQuestionIds);
  const unsolved = QUESTIONS_DATA.filter(q => !solved.has(q.id)).length;
  const workDays = Math.max(1, daysLeft - 14);
  const neededPerDay = unsolved === 0 ? 0 : Math.ceil(unsolved / workDays);

  const focus = rankWeakest(subjectPerformance(stats))
    .filter(p => p.status === 'zayif' || p.status === 'gelisiyor' || p.status === 'yok')
    .slice(0, 3);

  let weekQuestions = 0;
  let weekMinutes = 0;
  for (let i = 0; i < 7; i++) {
    const day = stats.dailyActivity[addDays(today, -i)];
    if (day) {
      weekQuestions += day.questions;
      weekMinutes += day.minutes;
    }
  }

  const lastMock = stats.mockExamsHistory[0];
  const lastKey = lastMock ? mockDateKey(lastMock.date) : null;
  const daysSinceMock = lastKey ? daysBetween(lastKey, today) : null;
  const every = PHASE_META[phase].mockEveryDays;
  const mockDue = every > 0 && (daysSinceMock === null || daysSinceMock >= every);

  return {
    daysLeft,
    phase,
    unsolved,
    neededPerDay,
    focus,
    weekQuestions,
    weekGoal: stats.dailyGoals.questions * 7,
    weekMinutes,
    daysSinceMock,
    mockDue,
  };
}

import type { CardSrsState } from '../utils/srs';
export type CategoryType = 'temel' | 'klinik';

export type SubjectType =
  | 'anatomi'
  | 'fizyoloji'
  | 'biyokimya'
  | 'mikrobiyoloji'
  | 'patoloji'
  | 'farmakoloji'
  | 'dahiliye'
  | 'pediatri'
  | 'genel_cerrahi'
  | 'kadin_dogum'
  | 'kucuk_stajlar';

export type QuestionSource = 'osym_cikmis' | 'ornek_vaka' | 'deneme';

export type Difficulty = 'kolay' | 'orta' | 'zor';

export interface QuestionOption {
  id: string; // 'A' | 'B' | 'C' | 'D' | 'E'
  text: string;
}

export interface Question {
  id: string;
  category: CategoryType;
  subject: SubjectType;
  subjectName: string;
  source: QuestionSource;
  year?: number;
  term?: 'İlkbahar' | 'Sonbahar';
  clinicalVignette?: string; // Vaka ön bilgisi (Örn: "45 yaşında erkek hasta...")
  questionText: string;
  options: QuestionOption[];
  correctOptionId: string;
  explanation: string;
  referenceBook?: string; // Guyton, Robbins, Harrison, Katzung vb.
  difficulty: Difficulty;
  highYieldTip?: string; // Soruyla ilgili kilit spot bilgi
}

export interface Flashcard {
  id: string;
  category: CategoryType;
  subject: SubjectType;
  subjectName: string;
  front: string; // Ön yüz: Klinik bulgu, sendrom veya patoloji sorusu
  back: string;  // Arka yüz: Tanı, etken, ilk tercih tedavi
  keyConcept: string; // Kilit ipucu
  frequency: 'Cok Yuksek' | 'Yuksek' | 'Orta'; // Sınavda çıkma sıklığı
  sourceQuestionId?: string; // Sorudan üretilen kartlarda kaynak soru
}

export interface SpotNote {
  id: string;
  category: CategoryType;
  subject: SubjectType;
  subjectName: string;
  title: string;
  summary: string;
  points: string[];
  mnemonic?: string; // Akılda kalıcı hafıza tekniği
  badge: string;
}

export interface Friend {
  id: string;
  name: string;
  university: string;
  title: string;
  rating: number;
  avatar: string;
  targetBranch?: string;
  status: 'online' | 'offline' | 'in_duel';
  isCustomAdded?: boolean;
}

export interface DuelOpponent {
  id: string;
  name: string;
  title: string;
  university: string;
  avatar: string;
  rating: number;
  winRate: number; // örn %68
  reactionSpeed: number; // 3 - 10 saniye arası
  accuracyRate: number; // 0.60 - 0.90
}

export interface DuelRoundResult {
  question: Question;
  userAnswer?: string;
  opponentAnswer?: string;
  userIsCorrect: boolean;
  opponentIsCorrect: boolean;
  userTimeSeconds: number;
  opponentTimeSeconds: number;
  userPointsEarned: number;
  opponentPointsEarned: number;
}

export type DuelStatus = 'idle' | 'searching' | 'matched' | 'playing' | 'round_review' | 'finished';

export interface MockExamResult {
  id: string;
  title: string;
  date: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  emptyCount: number;
  net: number;
  estimatedScore: number;
  durationSeconds: number;
  categoryFilter: 'all' | 'temel' | 'klinik';
  questionIds: string[];
  userAnswers: Record<string, string>; // questionId -> optionId
  examType?: 'mini' | 'tus'; // eski kayıtlarda yok → mini
  temelNet?: number;
  klinikNet?: number;
}

export interface UserStats {
  name: string;
  title: string;
  targetScore: number;
  targetBranch: string;
  ratingPoints: number; // TUS RP (1200 ile başlar)
  league: 'Bronz İntörn' | 'Gümüş Asistan' | 'Altın Başasistan' | 'Platin Uzman' | 'Elmas Profesör';
  totalQuestionsSolved: number;
  correctAnswersCount: number;
  duelsPlayed: number;
  duelsWon: number;
  streakDays: number;
  errorNotebookIds: string[]; // Yanlış çözülen soru id'leri
  starredQuestionIds: string[]; // Favori / yıldızlı sorular
  memorizedCardIds: string[]; // Ezberlenen bilgi kartları
  solvedQuestionIds: string[]; // Çözülmüş sorular
  mockExamsHistory: MockExamResult[]; // Çözülen denemeler
  totalStudyMinutes: number; // Pomodoro ile odaklanılan dakika
  cardSrs: Record<string, CardSrsState>; // Aralıklı tekrar durumu (kart id -> SM-2)
  subjectStats: Partial<Record<SubjectType, SubjectStat>>; // Branş bazlı performans
  dailyActivity: Record<string, DayActivity>; // YYYY-MM-DD -> günlük aktivite
  lastActiveDate?: string; // Seri hesaplaması için
  questionSrs: Record<string, CardSrsState>; // Hata defteri tekrar planı (soru id -> durum)
  questionsMastered: number; // Tekrarla hata defterinden çıkan soru sayısı
  examDate?: string; // YYYY-MM-DD — hedef TUS tarihi (çalışma planı için)
  dailyGoals: DailyGoals; // Kullanıcının belirlediği günlük hedefler
  questionNotes: Record<string, string>; // soru id -> kişisel not
  updatedAt?: number; // son değişiklik (ms) — bulut senkronunda hangisi yeni karşılaştırması
}

export interface DailyGoals {
  questions: number;
  cards: number;
  minutes: number;
}

export interface SubjectStat {
  attempted: number;
  correct: number;
  timedCount?: number; // süresi ölçülen cevap sayısı
  timeSeconds?: number; // bu cevaplarda harcanan toplam süre
}

export interface DayActivity {
  questions: number;
  correct: number;
  cards: number;
  minutes: number;
}

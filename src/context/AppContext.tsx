import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserStats, Friend, MockExamResult, DayActivity, SubjectType, Flashcard, DailyGoals } from '../types';
import { ThemeColors, ARENA_COLORS } from '../constants/theme';
import { QUESTIONS_DATA } from '../data/questionsData';
import { FLASHCARDS_DATA } from '../data/notesData';
import { QUESTION_CARDS } from '../data/questionCards';
import { recordAnswerRemote, recordAnswersRemote } from '../lib/cloud';
import { ReviewGrade, scheduleCard, scheduleQuestion, dateKey, addDays, MASTERED_INTERVAL, isDue } from '../utils/srs';

export const DAILY_GOALS: DailyGoals = { questions: 10, cards: 10, minutes: 25 };

/** Bu süreden uzun cevaplar (soru açık bırakılıp unutulmuş) süre istatistiğine katılmaz. */
const MAX_TIMED_SECONDS = 600;

interface AppContextType {
  userStats: UserStats;
  friends: Friend[];
  isDarkMode: boolean;
  theme: ThemeColors;
  toggleDarkMode: () => void;
  /** @param seconds soruyu cevaplamak için harcanan süre (ölçülebildiyse) */
  recordQuestionAnswer: (questionId: string, isCorrect: boolean, seconds?: number) => void;
  setQuestionNote: (questionId: string, note: string) => void;
  setExamDate: (date: string | undefined) => void;
  setDailyGoals: (goals: DailyGoals) => void;
  /** Tüm ilerlemeyi JSON metni olarak verir (yedek / cihaz taşıma). */
  exportData: () => string;
  /** Yedeği geri yükler. Başarılıysa null, değilse hata mesajı döner. */
  importData: (json: string) => string | null;
  /** Buluttan çekilen ilerlemeyi yükler (senkron). */
  replaceUserStats: (data: unknown) => void;
  /** Cihazdaki kayıt okundu mu (senkron bundan önce başlamamalı). */
  loaded: boolean;
  toggleStarQuestion: (questionId: string) => void;
  toggleMemorizedCard: (cardId: string) => void;
  reviewCard: (cardId: string, grade: ReviewGrade) => void;
  removeFromErrorNotebook: (questionId: string) => void;
  clearErrorNotebook: () => void;
  batchAddToErrorNotebook: (questionIds: string[]) => void;
  recordDuelResult: (won: boolean, pointsDelta: number) => void;
  recordMockExamResult: (result: MockExamResult) => void;
  addStudyMinutes: (minutes: number) => void;
  updateUserProfile: (name: string, targetScore: number, targetBranch: string) => void;
  isQuestionStarred: (questionId: string) => boolean;
  isCardMemorized: (cardId: string) => boolean;
  isQuestionSolved: (questionId: string) => boolean;
  addFriend: (friend: Omit<Friend, 'id'>) => void;
  removeFriend: (friendId: string) => void;
  /** Bugün veya dün aktivite yoksa 0 gösterilir. */
  currentStreak: number;
  today: DayActivity;
  dueCardIds: string[];
  newCardIds: string[];
  /** Hata defterinde tekrar zamanı gelmiş sorular */
  dueQuestionIds: string[];
  /** Hazır kartlar + çözülmüş sorulardan açılan kartlar */
  availableCards: Flashcard[];
  /** Sorulardan üretilebilecek toplam kart sayısı */
  questionCardTotal: number;
}

const EMPTY_DAY: DayActivity = { questions: 0, correct: 0, cards: 0, minutes: 0 };

const DEFAULT_USER_STATS: UserStats = {
  name: 'Dr. Aday',
  title: 'İntörn Doktor',
  targetScore: 72.5,
  targetBranch: 'Radyoloji',
  ratingPoints: 1250,
  league: 'Bronz İntörn',
  totalQuestionsSolved: 0,
  correctAnswersCount: 0,
  duelsPlayed: 0,
  duelsWon: 0,
  streakDays: 0,
  errorNotebookIds: [],
  starredQuestionIds: [],
  memorizedCardIds: [],
  solvedQuestionIds: [],
  mockExamsHistory: [],
  totalStudyMinutes: 0,
  cardSrs: {},
  subjectStats: {},
  dailyActivity: {},
  lastActiveDate: undefined,
  questionSrs: {},
  questionsMastered: 0,
  examDate: undefined,
  dailyGoals: DAILY_GOALS,
  questionNotes: {},
};

/** Kayıtlı (eski sürüm olabilir) veriyi güncel şemaya tamamlar. */
function normalizeStats(parsed: any): UserStats {
  return {
    ...DEFAULT_USER_STATS,
    ...parsed,
    solvedQuestionIds: parsed.solvedQuestionIds || [],
    mockExamsHistory: parsed.mockExamsHistory || [],
    totalStudyMinutes: parsed.totalStudyMinutes || 0,
    cardSrs: parsed.cardSrs || {},
    subjectStats: parsed.subjectStats || {},
    dailyActivity: parsed.dailyActivity || {},
    questionSrs: parsed.questionSrs || {},
    questionsMastered: parsed.questionsMastered || 0,
    dailyGoals: { ...DAILY_GOALS, ...(parsed.dailyGoals || {}) },
    questionNotes: parsed.questionNotes || {},
  };
}

const DEFAULT_FRIENDS: Friend[] = [
  {
    id: 'f-1',
    name: 'Dr. Selin Kaya',
    university: 'Hacettepe Tıp Fakültesi',
    title: 'İntörn Doktor',
    rating: 1380,
    avatar: '👩‍⚕️',
    targetBranch: 'Dermatoloji',
    status: 'online',
    isCustomAdded: false,
  },
  {
    id: 'f-2',
    name: 'Dr. Can Karaca',
    university: 'Cerrahpaşa Tıp Fakültesi',
    title: 'Pratisyen Hekim',
    rating: 1450,
    avatar: '👨‍⚕️',
    targetBranch: 'Kardiyoloji',
    status: 'online',
    isCustomAdded: false,
  },
  {
    id: 'f-3',
    name: 'Dr. Zeynep Aydın',
    university: 'Ege Tıp Fakültesi',
    title: 'İntörn Doktor',
    rating: 1290,
    avatar: '🩺',
    targetBranch: 'Göz Hastalıkları',
    status: 'offline',
    isCustomAdded: false,
  },
];

const STORAGE_KEY = '@tus_arena_user_stats_v1';
const FRIENDS_STORAGE_KEY = '@tus_arena_friends_v1';

const QUESTION_SUBJECT: Record<string, SubjectType> = Object.fromEntries(
  QUESTIONS_DATA.map(q => [q.id, q.subject])
);
const QUESTION_ANSWER: Record<string, string> = Object.fromEntries(
  QUESTIONS_DATA.map(q => [q.id, q.correctOptionId])
);

const AppContext = createContext<AppContextType | undefined>(undefined);

function calculateLeague(rp: number): UserStats['league'] {
  if (rp >= 1800) return 'Elmas Profesör';
  if (rp >= 1600) return 'Platin Uzman';
  if (rp >= 1450) return 'Altın Başasistan';
  if (rp >= 1300) return 'Gümüş Asistan';
  return 'Bronz İntörn';
}

/** Günlük aktiviteyi ve seriyi günceller (son 120 gün tutulur). */
function touchDay(s: UserStats, delta: Partial<DayActivity>): UserStats {
  const key = dateKey();
  const prevDay = s.dailyActivity[key] || EMPTY_DAY;
  const day: DayActivity = {
    questions: prevDay.questions + (delta.questions || 0),
    correct: prevDay.correct + (delta.correct || 0),
    cards: prevDay.cards + (delta.cards || 0),
    minutes: prevDay.minutes + (delta.minutes || 0),
  };
  const activity = { ...s.dailyActivity, [key]: day };
  const cutoff = addDays(key, -120);
  for (const k of Object.keys(activity)) if (k < cutoff) delete activity[k];

  let streak = s.streakDays;
  if (s.lastActiveDate !== key) {
    streak = s.lastActiveDate === addDays(key, -1) ? s.streakDays + 1 : 1;
  }
  return { ...s, dailyActivity: activity, streakDays: streak, lastActiveDate: key };
}

function bumpSubject(
  s: UserStats,
  subject: SubjectType | undefined,
  attempted: number,
  correct: number,
  seconds?: number
): UserStats {
  if (!subject) return s;
  const prev = s.subjectStats[subject] || { attempted: 0, correct: 0 };
  const timed = seconds !== undefined && seconds > 0 && seconds <= MAX_TIMED_SECONDS;
  return {
    ...s,
    subjectStats: {
      ...s.subjectStats,
      [subject]: {
        attempted: prev.attempted + attempted,
        correct: prev.correct + correct,
        timedCount: (prev.timedCount || 0) + (timed ? 1 : 0),
        timeSeconds: (prev.timeSeconds || 0) + (timed ? seconds! : 0),
      },
    },
  };
}

/**
 * Bir soru cevabını hata defteri tekrar planına işler.
 * @param addOnWrong yanlışsa soru hata defterine eklensin mi (deneme sınavında kullanıcı kendisi ekler)
 */
function applyQuestionReview(s: UserStats, qid: string, correct: boolean, addOnWrong: boolean): UserStats {
  const inNotebook = s.errorNotebookIds.includes(qid);
  if (!correct && !inNotebook && !addOnWrong) return s;
  const res = scheduleQuestion(s.questionSrs[qid], correct, inNotebook);
  if (res.kind === 'unchanged') return s;
  if (res.kind === 'graduated') {
    const { [qid]: _removed, ...rest } = s.questionSrs;
    return {
      ...s,
      questionSrs: rest,
      errorNotebookIds: s.errorNotebookIds.filter(id => id !== qid),
      questionsMastered: (s.questionsMastered || 0) + 1,
    };
  }
  return {
    ...s,
    questionSrs: { ...s.questionSrs, [qid]: res.state },
    errorNotebookIds: inNotebook ? s.errorNotebookIds : [...s.errorNotebookIds, qid],
  };
}

function withoutKeys<T>(obj: Record<string, T>, keys: string[]): Record<string, T> {
  const out = { ...obj };
  for (const k of keys) delete out[k];
  return out;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userStats, setUserStats] = useState<UserStats>(DEFAULT_USER_STATS);
  const [friends, setFriends] = useState<Friend[]>(DEFAULT_FRIENDS);
  const [loaded, setLoaded] = useState(false);

  const theme = ARENA_COLORS;

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setUserStats(normalizeStats(JSON.parse(stored)));
        const storedFriends = await AsyncStorage.getItem(FRIENDS_STORAGE_KEY);
        if (storedFriends) setFriends(JSON.parse(storedFriends));
      } catch (e) {
        console.warn('Failed to load data from storage', e);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // Her değişiklikte kalıcı kaydet (yükleme bittikten sonra).
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(userStats)).catch(e =>
      console.warn('Failed to save user stats', e)
    );
  }, [userStats, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(friends)).catch(() => {});
  }, [friends, loaded]);

  const update = useCallback(
    (fn: (s: UserStats) => UserStats) => setUserStats(prev => ({ ...fn(prev), updatedAt: Date.now() })),
    []
  );

  /** Buluttan gelen ilerlemeyi olduğu gibi yükler (updatedAt korunur → geri gönderilmez). */
  const replaceUserStats = useCallback((data: unknown) => setUserStats(normalizeStats(data)), []);

  const addFriend = (newFriendData: Omit<Friend, 'id'>) => {
    const newFriend: Friend = { ...newFriendData, id: 'friend-' + Date.now(), isCustomAdded: true, status: 'online' };
    setFriends(prev => [newFriend, ...prev]);
  };

  const removeFriend = (friendId: string) => setFriends(prev => prev.filter(f => f.id !== friendId));

  const recordQuestionAnswer = (questionId: string, isCorrect: boolean, seconds?: number) => {
    recordAnswerRemote(questionId, isCorrect);
    update(s => {
      let next: UserStats = {
        ...s,
        totalQuestionsSolved: s.totalQuestionsSolved + 1,
        correctAnswersCount: s.correctAnswersCount + (isCorrect ? 1 : 0),
        solvedQuestionIds: s.solvedQuestionIds.includes(questionId) ? s.solvedQuestionIds : [...s.solvedQuestionIds, questionId],
      };
      next = applyQuestionReview(next, questionId, isCorrect, true);
      next = bumpSubject(next, QUESTION_SUBJECT[questionId], 1, isCorrect ? 1 : 0, seconds);
      return touchDay(next, { questions: 1, correct: isCorrect ? 1 : 0 });
    });
  };

  const setQuestionNote = (questionId: string, note: string) =>
    update(s => {
      const trimmed = note.trim();
      const notes = { ...s.questionNotes };
      if (trimmed) notes[questionId] = trimmed;
      else delete notes[questionId];
      return { ...s, questionNotes: notes };
    });

  const setExamDate = (date: string | undefined) => update(s => ({ ...s, examDate: date }));

  const setDailyGoals = (goals: DailyGoals) => update(s => ({ ...s, dailyGoals: goals }));

  const exportData = () =>
    JSON.stringify({ app: 'tus-arena', version: 1, exportedAt: new Date().toISOString(), userStats, friends });

  const importData = (json: string): string | null => {
    let parsed: any;
    try {
      parsed = JSON.parse(json.trim());
    } catch {
      return 'Metin okunamadı. Yedeği eksiksiz kopyaladığından emin ol.';
    }
    if (!parsed || parsed.app !== 'tus-arena' || typeof parsed.userStats !== 'object') {
      return 'Bu bir TUS Arena yedeği değil.';
    }
    setUserStats({ ...normalizeStats(parsed.userStats), updatedAt: Date.now() });
    if (Array.isArray(parsed.friends)) setFriends(parsed.friends);
    return null;
  };

  const toggleStarQuestion = (questionId: string) =>
    update(s => ({
      ...s,
      starredQuestionIds: s.starredQuestionIds.includes(questionId)
        ? s.starredQuestionIds.filter(id => id !== questionId)
        : [...s.starredQuestionIds, questionId],
    }));

  const toggleMemorizedCard = (cardId: string) =>
    update(s => ({
      ...s,
      memorizedCardIds: s.memorizedCardIds.includes(cardId)
        ? s.memorizedCardIds.filter(id => id !== cardId)
        : [...s.memorizedCardIds, cardId],
    }));

  const reviewCard = (cardId: string, grade: ReviewGrade) =>
    update(s => {
      const nextState = scheduleCard(s.cardSrs[cardId], grade);
      const mastered = nextState.interval >= MASTERED_INTERVAL;
      const memorized = new Set(s.memorizedCardIds);
      if (mastered) memorized.add(cardId);
      else memorized.delete(cardId);
      return touchDay(
        { ...s, cardSrs: { ...s.cardSrs, [cardId]: nextState }, memorizedCardIds: Array.from(memorized) },
        { cards: 1 }
      );
    });

  const removeFromErrorNotebook = (questionId: string) =>
    update(s => ({
      ...s,
      errorNotebookIds: s.errorNotebookIds.filter(id => id !== questionId),
      questionSrs: withoutKeys(s.questionSrs, [questionId]),
    }));

  const clearErrorNotebook = () => update(s => ({ ...s, errorNotebookIds: [], questionSrs: {} }));

  const batchAddToErrorNotebook = (questionIds: string[]) =>
    update(s => {
      let next = s;
      // Yanlış cevap gibi işlenir: yarın tekrar sırasına girer.
      for (const id of questionIds) next = applyQuestionReview(next, id, false, true);
      return next;
    });

  const recordDuelResult = (won: boolean, pointsDelta: number) =>
    update(s => {
      const newRp = Math.max(800, s.ratingPoints + pointsDelta);
      return {
        ...s,
        duelsPlayed: s.duelsPlayed + 1,
        duelsWon: won ? s.duelsWon + 1 : s.duelsWon,
        ratingPoints: newRp,
        league: calculateLeague(newRp),
      };
    });

  const recordMockExamResult = (result: MockExamResult) => {
    recordAnswersRemote(
      result.questionIds
        .filter(qid => result.userAnswers[qid])
        .map(qid => ({ q: qid, c: result.userAnswers[qid] === QUESTION_ANSWER[qid] }))
    );
    update(s => {
      let next: UserStats = {
        ...s,
        totalQuestionsSolved: s.totalQuestionsSolved + result.correctCount + result.wrongCount,
        correctAnswersCount: s.correctAnswersCount + result.correctCount,
        solvedQuestionIds: Array.from(new Set([...s.solvedQuestionIds, ...result.questionIds])),
        mockExamsHistory: [result, ...(s.mockExamsHistory || [])].slice(0, 30),
      };
      for (const qid of result.questionIds) {
        const ans = result.userAnswers[qid];
        if (!ans) continue; // boş bırakılan
        const ok = ans === QUESTION_ANSWER[qid];
        next = bumpSubject(next, QUESTION_SUBJECT[qid], 1, ok ? 1 : 0);
        // Hata defterindeki sorular tekrar planında ilerler/sıfırlanır; yenileri kullanıcı ekler.
        next = applyQuestionReview(next, qid, ok, false);
      }
      return touchDay(next, {
        questions: result.correctCount + result.wrongCount,
        correct: result.correctCount,
      });
    });
  };

  const addStudyMinutes = (minutes: number) =>
    update(s => touchDay({ ...s, totalStudyMinutes: (s.totalStudyMinutes || 0) + minutes }, { minutes }));

  const updateUserProfile = (name: string, targetScore: number, targetBranch: string) =>
    update(s => ({ ...s, name, targetScore, targetBranch }));

  const isQuestionStarred = (questionId: string) => userStats.starredQuestionIds.includes(questionId);
  const isCardMemorized = (cardId: string) => userStats.memorizedCardIds.includes(cardId);
  const isQuestionSolved = (questionId: string) => (userStats.solvedQuestionIds || []).includes(questionId);

  const todayKey = dateKey();
  const currentStreak =
    userStats.lastActiveDate === todayKey || userStats.lastActiveDate === addDays(todayKey, -1)
      ? userStats.streakDays
      : 0;
  const today = userStats.dailyActivity[todayKey] || EMPTY_DAY;

  const availableCards = useMemo(() => {
    const solved = new Set(userStats.solvedQuestionIds);
    return [...FLASHCARDS_DATA, ...QUESTION_CARDS.filter(c => c.sourceQuestionId && solved.has(c.sourceQuestionId))];
  }, [userStats.solvedQuestionIds]);

  const { dueCardIds, newCardIds } = useMemo(() => {
    const due: string[] = [];
    const fresh: string[] = [];
    for (const c of availableCards) {
      const st = userStats.cardSrs[c.id];
      if (!st) fresh.push(c.id);
      else if (isDue(st, todayKey)) due.push(c.id);
    }
    return { dueCardIds: due, newCardIds: fresh };
  }, [userStats.cardSrs, todayKey, availableCards]);

  const dueQuestionIds = useMemo(
    () =>
      userStats.errorNotebookIds.filter(id => {
        const st = userStats.questionSrs[id];
        return !st || st.due <= todayKey; // eski kayıtlarda plan yoksa hemen vadeli say
      }),
    [userStats.errorNotebookIds, userStats.questionSrs, todayKey]
  );

  return (
    <AppContext.Provider
      value={{
        userStats,
        friends,
        isDarkMode: true,
        theme,
        toggleDarkMode: () => {},
        recordQuestionAnswer,
        setQuestionNote,
        setExamDate,
        setDailyGoals,
        exportData,
        importData,
        replaceUserStats,
        loaded,
        toggleStarQuestion,
        toggleMemorizedCard,
        reviewCard,
        removeFromErrorNotebook,
        clearErrorNotebook,
        batchAddToErrorNotebook,
        recordDuelResult,
        recordMockExamResult,
        addStudyMinutes,
        updateUserProfile,
        isQuestionStarred,
        isCardMemorized,
        isQuestionSolved,
        addFriend,
        removeFriend,
        currentStreak,
        today,
        dueCardIds,
        newCardIds,
        dueQuestionIds,
        availableCards,
        questionCardTotal: QUESTION_CARDS.length,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

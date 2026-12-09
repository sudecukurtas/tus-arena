import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { COLORS } from '../constants/theme';
import { QUESTIONS_DATA } from '../data/questionsData';
import { Question, MockExamResult } from '../types';
import { useApp } from '../context/AppContext';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildTusExam, scoreBySubject, TUS_SCOPE_META, TusScope } from '../utils/analytics';
import { useCloud } from '../context/CloudContext';
import { submitExamResult, ExamRank } from '../lib/cloud';

const ACTIVE_EXAM_KEY = '@tus_arena_active_exam_v1';
const Q_BY_ID: Record<string, Question> = Object.fromEntries(QUESTIONS_DATA.map(q => [q.id, q]));

interface SavedExam {
  examType: ExamType;
  tusScope: TusScope;
  scope: ScopeOption;
  questionIds: string[];
  currentIndex: number;
  userAnswers: Record<string, string>;
  eliminatedOptions: Record<string, string[]>;
  secondsLeft: number;
  totalDurationSeconds: number;
  savedAt: string;
}

interface MockExamModalProps {
  visible: boolean;
  onClose: () => void;
}

type ExamPhase = 'config' | 'in_progress' | 'results';
type ScopeOption = 'all' | 'temel' | 'klinik';
type CountOption = 10 | 20;
type ExamType = 'mini' | 'tus';

export const MockExamModal: React.FC<MockExamModalProps> = ({ visible, onClose }) => {
  const { recordMockExamResult, batchAddToErrorNotebook, userStats } = useApp();
  const [examType, setExamType] = useState<ExamType>('tus');
  const [tusScope, setTusScope] = useState<TusScope>('full');
  const [savedExam, setSavedExam] = useState<SavedExam | null>(null);

  // Configuration
  const [scope, setScope] = useState<ScopeOption>('all');
  const [questionCount, setQuestionCount] = useState<CountOption>(10);

  // Exam runtime
  const [phase, setPhase] = useState<ExamPhase>('config');
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({}); // qId -> optionId
  const [eliminatedOptions, setEliminatedOptions] = useState<Record<string, string[]>>({}); // qId -> [optId]
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [totalDurationSeconds, setTotalDurationSeconds] = useState<number>(15 * 60);

  // Results review
  const [reviewMode, setReviewMode] = useState<boolean>(false);
  const [errorsAdded, setErrorsAdded] = useState<boolean>(false);
  const cloud = useCloud();
  const [rankState, setRankState] = useState<ExamRank | 'loading' | 'error' | null>(null);

  const timerRef = useRef<any>(null);

  // Yarım kalmış sınavı yükle
  useEffect(() => {
    if (!visible) return;
    AsyncStorage.getItem(ACTIVE_EXAM_KEY)
      .then(raw => setSavedExam(raw ? JSON.parse(raw) : null))
      .catch(() => setSavedExam(null));
  }, [visible]);

  const persistExam = () => {
    const data: SavedExam = {
      examType,
      tusScope,
      scope,
      questionIds: examQuestions.map(q => q.id),
      currentIndex,
      userAnswers,
      eliminatedOptions,
      secondsLeft,
      totalDurationSeconds,
      savedAt: new Date().toISOString(),
    };
    AsyncStorage.setItem(ACTIVE_EXAM_KEY, JSON.stringify(data)).catch(() => {});
  };

  const clearSavedExam = () => {
    setSavedExam(null);
    AsyncStorage.removeItem(ACTIVE_EXAM_KEY).catch(() => {});
  };

  // Cevap/gezinme değiştikçe ve her 15 saniyede bir kaydet
  const saveTick = Math.floor(secondsLeft / 15);
  useEffect(() => {
    if (phase === 'in_progress' && examQuestions.length > 0) persistExam();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, userAnswers, eliminatedOptions, currentIndex, saveTick, visible]);

  const resumeExam = (saved: SavedExam) => {
    const qs = saved.questionIds.map(id => Q_BY_ID[id]).filter(Boolean);
    if (qs.length === 0) {
      clearSavedExam();
      return;
    }
    setExamType(saved.examType);
    setTusScope(saved.tusScope);
    setScope(saved.scope);
    setExamQuestions(qs);
    setCurrentIndex(Math.min(saved.currentIndex, qs.length - 1));
    setUserAnswers(saved.userAnswers);
    setEliminatedOptions(saved.eliminatedOptions || {});
    setSecondsLeft(saved.secondsLeft);
    setTotalDurationSeconds(saved.totalDurationSeconds);
    setReviewMode(false);
    setErrorsAdded(false);
    setPhase('in_progress');
  };

  useEffect(() => {
    // Sınav sürerken kapatılırsa ilerleme korunur (süre durur); diğer durumlarda sıfırlanır.
    if (!visible && phase !== 'in_progress') {
      setPhase('config');
      setUserAnswers({});
      setEliminatedOptions({});
      setReviewMode(false);
      setErrorsAdded(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [visible]);

  useEffect(() => {
    if (phase === 'in_progress' && visible) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            handleTimeUp();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, visible]);

  const handleStartExam = () => {
    if (examType === 'tus') {
      const qs = buildTusExam(tusScope, userStats.solvedQuestionIds);
      const meta = TUS_SCOPE_META[tusScope];
      const secs = Math.round(meta.minutes * 60 * (qs.length / meta.questions));
      setExamQuestions(qs);
      setCurrentIndex(0);
      setUserAnswers({});
      setEliminatedOptions({});
      setSecondsLeft(secs);
      setTotalDurationSeconds(secs);
      setReviewMode(false);
      setErrorsAdded(false);
      setPhase('in_progress');
      return;
    }
    // Filter questions by scope
    let pool = [...QUESTIONS_DATA];
    if (scope !== 'all') {
      pool = pool.filter((q) => q.category === scope);
    }

    // Shuffle and pick
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(questionCount, shuffled.length));

    const totalSeconds = questionCount === 10 ? 15 * 60 : 30 * 60;
    setExamQuestions(selected);
    setCurrentIndex(0);
    setUserAnswers({});
    setEliminatedOptions({});
    setSecondsLeft(totalSeconds);
    setTotalDurationSeconds(totalSeconds);
    setReviewMode(false);
    setErrorsAdded(false);
    setPhase('in_progress');
  };

  const handleTimeUp = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    finishExam();
  };

  const confirmFinishExam = () => {
    const answeredCount = Object.keys(userAnswers).length;
    const emptyCount = examQuestions.length - answeredCount;

    if (emptyCount > 0) {
      const confirmMessage = `Henüz yanıtlamadığınız ${emptyCount} soru var. Sınavı tamamlamak istediğinize emin misiniz?`;
      if (typeof window !== 'undefined' && window.confirm) {
        if (window.confirm(confirmMessage)) finishExam();
      } else {
        Alert.alert(
          'Sınavı Bitir',
          confirmMessage,
          [
            { text: 'Devam Et', style: 'cancel' },
            { text: 'Bitir', style: 'destructive', onPress: finishExam },
          ]
        );
      }
    } else {
      finishExam();
    }
  };

  const finishExam = () => {
    if (timerRef.current) clearInterval(timerRef.current);

    // Calculate score
    let correct = 0;
    let wrong = 0;
    let empty = 0;
    const wrongIds: string[] = [];

    examQuestions.forEach((q) => {
      const ans = userAnswers[q.id];
      if (!ans) {
        empty++;
      } else if (ans === q.correctOptionId) {
        correct++;
      } else {
        wrong++;
        wrongIds.push(q.id);
      }
    });

    const net = Math.max(0, Number((correct - wrong / 4).toFixed(2)));
    const estimatedScore = Number((40 + net * (60 / examQuestions.length)).toFixed(2));
    const spentDuration = totalDurationSeconds - secondsLeft;
    const bySubject = scoreBySubject(examQuestions, userAnswers);
    const sumNet = (cat: 'temel' | 'klinik') =>
      Math.round(bySubject.filter(b => b.category === cat).reduce((a, b) => a + b.net, 0) * 100) / 100;

    const result: MockExamResult = {
      id: 'exam-' + Date.now(),
      examType,
      temelNet: sumNet('temel'),
      klinikNet: sumNet('klinik'),
      title:
        examType === 'tus'
          ? TUS_SCOPE_META[tusScope].title
          : scope === 'all' ? 'Karma Mini Deneme' : scope === 'temel' ? 'Temel Tıp Mini Deneme' : 'Klinik Tıp Mini Deneme',
      date: new Date().toLocaleDateString('tr-TR'),
      totalQuestions: examQuestions.length,
      correctCount: correct,
      wrongCount: wrong,
      emptyCount: empty,
      net,
      estimatedScore,
      durationSeconds: spentDuration,
      categoryFilter: examType === 'tus' ? (tusScope === 'full' ? 'all' : tusScope) : scope,
      questionIds: examQuestions.map((q) => q.id),
      userAnswers,
    };

    recordMockExamResult(result);

    // Yanlışlar ve boşlar otomatik olarak hata defterine (aralıklı tekrar) düşer.
    // Sınav yarıda bırakıldıysa (yarısından azı cevaplı) boşlar eklenmez; isterse sonuç ekranından ekler.
    const emptyIds = examQuestions.filter(q => !userAnswers[q.id]).map(q => q.id);
    const mostlyAnswered = correct + wrong >= examQuestions.length / 2;
    const autoIds = mostlyAnswered ? [...wrongIds, ...emptyIds] : wrongIds;
    if (autoIds.length > 0) batchAddToErrorNotebook(autoIds);
    setErrorsAdded(mostlyAnswered || emptyIds.length === 0);

    // Türkiye geneli sıralama: yalnızca TUS formatında, giriş yapılmışsa ve sınav ciddi şekilde çözüldüyse
    setRankState(null);
    if (examType === 'tus' && mostlyAnswered && cloud.session) {
      setRankState('loading');
      submitExamResult(tusScope, net, examQuestions.length).then(r => setRankState(r ?? 'error'));
    }

    clearSavedExam();
    setPhase('results');
  };

  const handleSelectOption = (qId: string, optionId: string) => {
    setUserAnswers((prev) => ({
      ...prev,
      [qId]: optionId,
    }));
  };

  const handleClearAnswer = (qId: string) => {
    setUserAnswers((prev) => {
      const copy = { ...prev };
      delete copy[qId];
      return copy;
    });
  };

  const toggleEliminate = (qId: string, optionId: string) => {
    setEliminatedOptions((prev) => {
      const currentList = prev[qId] || [];
      const isEliminated = currentList.includes(optionId);
      const updated = isEliminated
        ? currentList.filter((id) => id !== optionId)
        : [...currentList, optionId];
      return { ...prev, [qId]: updated };
    });
  };

  /** Yarıda bırakılan sınavda otomatik eklenmeyen boş soruları ekler. */
  const handleAddWrongsToNotebook = () => {
    const emptyIds = examQuestions.filter(q => !userAnswers[q.id]).map(q => q.id);
    if (emptyIds.length > 0) batchAddToErrorNotebook(emptyIds);
    setErrorsAdded(true);
  };

  // Exam stats calculations
  const stats = useMemo(() => {
    if (phase !== 'results')
      return { correct: 0, wrong: 0, empty: 0, net: 0, estimatedScore: 0, wrongQuestions: [] as Question[], bySubject: [] as ReturnType<typeof scoreBySubject> };
    let correct = 0;
    let wrong = 0;
    let empty = 0;
    const wrongQuestions: Question[] = [];

    examQuestions.forEach((q) => {
      const ans = userAnswers[q.id];
      if (!ans) {
        empty++;
      } else if (ans === q.correctOptionId) {
        correct++;
      } else {
        wrong++;
        wrongQuestions.push(q);
      }
    });

    const net = Math.max(0, Number((correct - wrong / 4).toFixed(2)));
    const estimatedScore = Number((40 + net * (60 / examQuestions.length)).toFixed(2));
    return { correct, wrong, empty, net, estimatedScore, wrongQuestions, bySubject: scoreBySubject(examQuestions, userAnswers) };
  }, [phase, examQuestions, userAnswers]);

  const currentQ = examQuestions[currentIndex];
  const answeredCount = Object.keys(userAnswers).length;

  const minutesLeft = Math.floor(secondsLeft / 60);
  const secsLeft = secondsLeft % 60;
  const timeFormatted = `${minutesLeft.toString().padStart(2, '0')}:${secsLeft.toString().padStart(2, '0')}`;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* ================= 1. CONFIGURATION PHASE ================= */}
          {phase === 'config' && (
            <View style={styles.configContainer}>
              {/* Header */}
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>📝 TUS Deneme Sınavı</Text>
                  <Text style={styles.modalSubtitle}>Süreli sınav ortamında gerçek TUS provası</Text>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.configScroll}>
                {/* Yarım kalan sınav */}
                {savedExam && (
                  <View style={styles.resumeCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.resumeKicker}>YARIM KALAN SINAV</Text>
                      <Text style={styles.resumeTitle}>
                        {savedExam.examType === 'tus' ? TUS_SCOPE_META[savedExam.tusScope].title : 'Mini Deneme'}
                      </Text>
                      <Text style={styles.resumeSub}>
                        {Object.keys(savedExam.userAnswers).length}/{savedExam.questionIds.length} yanıtlandı •{' '}
                        {Math.floor(savedExam.secondsLeft / 60)} dk kaldı
                      </Text>
                    </View>
                    <View style={{ gap: 6 }}>
                      <TouchableOpacity style={styles.resumeBtn} onPress={() => resumeExam(savedExam)}>
                        <Ionicons name="play" size={14} color="#FFF" />
                        <Text style={styles.resumeBtnText}>Devam Et</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={clearSavedExam}>
                        <Text style={styles.resumeDiscard}>Sil</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Format */}
                <View style={styles.formatToggle}>
                  {(['tus', 'mini'] as ExamType[]).map(t => (
                    <TouchableOpacity
                      key={t}
                      style={[styles.formatBtn, examType === t && styles.formatBtnActive]}
                      onPress={() => setExamType(t)}
                    >
                      <Text style={[styles.formatBtnText, examType === t && styles.formatBtnTextActive]}>
                        {t === 'tus' ? 'TUS Formatı' : 'Mini Deneme'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {examType === 'tus' && (
                  <>
                    <Text style={styles.fieldLabel}>Kitapçık Seçin</Text>
                    <View style={styles.scopeOptions}>
                      {(['full', 'temel', 'klinik'] as TusScope[]).map(ts => {
                        const m = TUS_SCOPE_META[ts];
                        const active = tusScope === ts;
                        return (
                          <TouchableOpacity
                            key={ts}
                            style={[styles.scopeBtn, active && styles.scopeBtnActive]}
                            onPress={() => setTusScope(ts)}
                          >
                            <Ionicons name={ts === 'full' ? 'trophy' : ts === 'temel' ? 'flask' : 'medkit'} size={20} color={active ? '#FFF' : COLORS.primary} />
                            <Text style={[styles.scopeBtnTitle, active && styles.scopeBtnTitleActive]}>{m.title}</Text>
                            <Text style={[styles.scopeBtnSub, active && styles.scopeBtnSubActive]}>
                              {m.questions} soru • {m.minutes} dakika
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    <View style={styles.rulesBox}>
                      <Text style={styles.rulesTitle}>📌 TUS Formatı:</Text>
                      <Text style={styles.rulesText}>• Branşlar gerçek sınava yakın oranlarla ve kitapçık sırasıyla gelir (ör. Dahiliye 30, Pediatri 25, Mikrobiyoloji 20).</Text>
                      <Text style={styles.rulesText}>• Önce daha önce çözmediğin sorular seçilir.</Text>
                      <Text style={styles.rulesText}>• Soru başına 1.5 dakika. Pencereyi kapatırsan süre durur, kaldığın yerden devam edersin.</Text>
                      <Text style={styles.rulesText}>• 4 yanlış 1 doğruyu götürür. Sonuçta Temel/Klinik net ve branş karnesi çıkar.</Text>
                    </View>
                  </>
                )}

                {examType === 'mini' && (<>
                {/* Scope Selection */}
                <Text style={styles.fieldLabel}>Sınav Kapsamı Seçin</Text>
                <View style={styles.scopeOptions}>
                  <TouchableOpacity
                    style={[styles.scopeBtn, scope === 'all' && styles.scopeBtnActive]}
                    onPress={() => setScope('all')}
                  >
                    <Ionicons name="apps" size={20} color={scope === 'all' ? '#FFF' : COLORS.primary} />
                    <Text style={[styles.scopeBtnTitle, scope === 'all' && styles.scopeBtnTitleActive]}>
                      Karma TUS Sınavı
                    </Text>
                    <Text style={[styles.scopeBtnSub, scope === 'all' && styles.scopeBtnSubActive]}>
                      Temel + Klinik Bilimler
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.scopeBtn, scope === 'temel' && styles.scopeBtnActive]}
                    onPress={() => setScope('temel')}
                  >
                    <Ionicons name="flask" size={20} color={scope === 'temel' ? '#FFF' : COLORS.primary} />
                    <Text style={[styles.scopeBtnTitle, scope === 'temel' && styles.scopeBtnTitleActive]}>
                      Temel Tıp Denemesi
                    </Text>
                    <Text style={[styles.scopeBtnSub, scope === 'temel' && styles.scopeBtnSubActive]}>
                      Anatomi, Fzy, Far, Pat, Biy, Mik
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.scopeBtn, scope === 'klinik' && styles.scopeBtnActive]}
                    onPress={() => setScope('klinik')}
                  >
                    <Ionicons name="medkit" size={20} color={scope === 'klinik' ? '#FFF' : COLORS.primary} />
                    <Text style={[styles.scopeBtnTitle, scope === 'klinik' && styles.scopeBtnTitleActive]}>
                      Klinik Tıp Denemesi
                    </Text>
                    <Text style={[styles.scopeBtnSub, scope === 'klinik' && styles.scopeBtnSubActive]}>
                      Dahiliye, Pediatri, Cerrahi, Kadın D.
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Question Count Selection */}
                <Text style={styles.fieldLabel}>Soru Sayısı & Süre</Text>
                <View style={styles.countRow}>
                  <TouchableOpacity
                    style={[styles.countCard, questionCount === 10 && styles.countCardActive]}
                    onPress={() => setQuestionCount(10)}
                  >
                    <Text style={[styles.countNumber, questionCount === 10 && styles.countNumberActive]}>10</Text>
                    <Text style={[styles.countLabel, questionCount === 10 && styles.countLabelActive]}>Soru</Text>
                    <View style={styles.durationPill}>
                      <Ionicons name="time-outline" size={12} color={questionCount === 10 ? '#FFF' : COLORS.textSecondary} />
                      <Text style={[styles.durationText, questionCount === 10 && { color: '#FFF' }]}>15 Dakika</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.countCard, questionCount === 20 && styles.countCardActive]}
                    onPress={() => setQuestionCount(20)}
                  >
                    <Text style={[styles.countNumber, questionCount === 20 && styles.countNumberActive]}>20</Text>
                    <Text style={[styles.countLabel, questionCount === 20 && styles.countLabelActive]}>Soru</Text>
                    <View style={styles.durationPill}>
                      <Ionicons name="time-outline" size={12} color={questionCount === 20 ? '#FFF' : COLORS.textSecondary} />
                      <Text style={[styles.durationText, questionCount === 20 && { color: '#FFF' }]}>30 Dakika</Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Exam Rules Pill */}
                <View style={styles.rulesBox}>
                  <Text style={styles.rulesTitle}>📌 Sınav Kuralları:</Text>
                  <Text style={styles.rulesText}>• Sorular arası serbestçe ileri/geri geçiş yapabilirsiniz.</Text>
                  <Text style={styles.rulesText}>• Şıkları elemek için makas/çarpı ikonuna dokunabilirsiniz.</Text>
                  <Text style={styles.rulesText}>• 4 yanlış 1 doğruyu götürür. Boş sorular netinizi etkilemez.</Text>
                  <Text style={styles.rulesText}>• Sınav sonunda ayrıntılı çözüm analizlerini inceleyebilirsiniz.</Text>
                </View>
                </>)}
              </ScrollView>

              {/* Start Button */}
              <TouchableOpacity style={styles.startExamBtn} onPress={handleStartExam} activeOpacity={0.85}>
                <Ionicons name="play" size={20} color="#FFFFFF" />
                <Text style={styles.startExamBtnText}>{savedExam ? 'YENİ SINAV BAŞLAT' : 'SINAVI BAŞLAT'}</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ================= 2. ACTIVE EXAM PHASE ================= */}
          {phase === 'in_progress' && currentQ && (
            <View style={styles.examContainer}>
              {/* Exam Top Bar */}
              <View style={styles.examHeader}>
                <View style={styles.examProgressBadge}>
                  <Text style={styles.examProgressText}>
                    Soru {currentIndex + 1} / {examQuestions.length}
                  </Text>
                </View>

                <View style={[styles.examTimerBadge, secondsLeft < 180 && styles.examTimerUrgent]}>
                  <Ionicons name="time" size={16} color={secondsLeft < 180 ? COLORS.danger : COLORS.primaryLight} />
                  <Text style={[styles.examTimerText, secondsLeft < 180 && styles.examTimerTextUrgent]}>
                    {timeFormatted}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.pauseBtn}
                  onPress={() => {
                    persistExam();
                    onClose();
                  }}
                >
                  <Ionicons name="pause" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.pauseBtnText}>Ara ver</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.finishExamTopBtn} onPress={confirmFinishExam}>
                  <Text style={styles.finishExamTopBtnText}>Bitir</Text>
                </TouchableOpacity>
              </View>

              {/* Question Navigation Ribbon */}
              <View style={styles.navRibbon}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.navRibbonContent}>
                  {examQuestions.map((q, idx) => {
                    const isAnswered = Boolean(userAnswers[q.id]);
                    const isCurrent = idx === currentIndex;
                    return (
                      <TouchableOpacity
                        key={q.id}
                        style={[
                          styles.qNavPill,
                          isAnswered && styles.qNavPillAnswered,
                          isCurrent && styles.qNavPillCurrent,
                        ]}
                        onPress={() => setCurrentIndex(idx)}
                      >
                        <Text
                          style={[
                            styles.qNavPillText,
                            isAnswered && styles.qNavPillTextAnswered,
                            isCurrent && styles.qNavPillTextCurrent,
                          ]}
                        >
                          {idx + 1}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Question Scroll Area */}
              <ScrollView style={styles.examQuestionScroll} showsVerticalScrollIndicator={false}>
                {/* Subject & Source Tag */}
                <View style={styles.examTagRow}>
                  <View style={styles.examSubjectTag}>
                    <Text style={styles.examSubjectText}>
                      {examType === 'tus' ? (currentQ.category === 'temel' ? 'TEMEL • ' : 'KLİNİK • ') : ''}
                      {currentQ.subjectName}
                    </Text>
                  </View>
                  <Text style={styles.examSourceText}>
                    {currentQ.source === 'osym_cikmis' ? `ÖSYM ${currentQ.year || ''}` : 'Örnek Vaka'}
                  </Text>
                </View>

                {/* Clinical Vignette */}
                {currentQ.clinicalVignette && (
                  <View style={styles.examVignette}>
                    <Text style={styles.examVignetteLabel}>Vaka:</Text>
                    <Text style={styles.examVignetteText}>{currentQ.clinicalVignette}</Text>
                  </View>
                )}

                {/* Question Text */}
                <Text style={styles.examQuestionText}>{currentQ.questionText}</Text>

                {/* Options List */}
                <View style={styles.examOptionsList}>
                  {currentQ.options.map((opt) => {
                    const isSelected = userAnswers[currentQ.id] === opt.id;
                    const isEliminated = (eliminatedOptions[currentQ.id] || []).includes(opt.id);

                    return (
                      <View key={opt.id} style={styles.optionWrapper}>
                        <TouchableOpacity
                          style={[
                            styles.examOptionItem,
                            isSelected && styles.examOptionSelected,
                            isEliminated && styles.examOptionEliminated,
                          ]}
                          onPress={() => handleSelectOption(currentQ.id, opt.id)}
                          activeOpacity={0.8}
                        >
                          <View
                            style={[
                              styles.examOptCircle,
                              isSelected && styles.examOptCircleSelected,
                              isEliminated && styles.examOptCircleEliminated,
                            ]}
                          >
                            <Text
                              style={[
                                styles.examOptLetter,
                                isSelected && styles.examOptLetterSelected,
                                isEliminated && styles.examOptLetterEliminated,
                              ]}
                            >
                              {opt.id}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.examOptText,
                              isSelected && styles.examOptTextSelected,
                              isEliminated && styles.examOptTextEliminated,
                            ]}
                          >
                            {opt.text}
                          </Text>
                        </TouchableOpacity>

                        {/* Strikethrough / Eliminate Toggle Button */}
                        <TouchableOpacity
                          style={[styles.strikeBtn, isEliminated && styles.strikeBtnActive]}
                          onPress={() => toggleEliminate(currentQ.id, opt.id)}
                        >
                          <Ionicons
                            name={isEliminated ? 'close-circle' : 'remove-circle-outline'}
                            size={18}
                            color={isEliminated ? COLORS.danger : COLORS.textMuted}
                          />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>

                {/* Clear Answer Button */}
                {userAnswers[currentQ.id] && (
                  <TouchableOpacity
                    style={styles.clearAnswerBtn}
                    onPress={() => handleClearAnswer(currentQ.id)}
                  >
                    <Ionicons name="trash-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.clearAnswerText}>Cevabı Kaldır / Boş Bırak</Text>
                  </TouchableOpacity>
                )}

                <View style={{ height: 40 }} />
              </ScrollView>

              {/* Bottom Nav Controls */}
              <View style={styles.examBottomNav}>
                <TouchableOpacity
                  style={[styles.navArrowBtn, currentIndex === 0 && styles.navArrowBtnDisabled]}
                  onPress={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                >
                  <Ionicons name="arrow-back" size={18} color={currentIndex === 0 ? COLORS.textMuted : COLORS.primaryDark} />
                  <Text style={[styles.navArrowText, currentIndex === 0 && styles.navArrowTextDisabled]}>Önceki</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={answeredCount === examQuestions.length}
                  onPress={() => {
                    const n = examQuestions.length;
                    for (let k = 1; k <= n; k++) {
                      const i = (currentIndex + k) % n;
                      if (!userAnswers[examQuestions[i].id]) {
                        setCurrentIndex(i);
                        break;
                      }
                    }
                  }}
                  style={{ alignItems: 'center' }}
                >
                  <Text style={styles.answeredStatusText}>
                    {answeredCount} / {examQuestions.length} Yanıtlandı
                  </Text>
                  {answeredCount < examQuestions.length && <Text style={styles.nextEmptyText}>Sıradaki boşa git →</Text>}
                </TouchableOpacity>

                {currentIndex < examQuestions.length - 1 ? (
                  <TouchableOpacity
                    style={styles.navArrowBtnNext}
                    onPress={() => setCurrentIndex((prev) => Math.min(examQuestions.length - 1, prev + 1))}
                  >
                    <Text style={styles.navArrowTextNext}>Sonraki</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.finishExamBtnLarge} onPress={confirmFinishExam}>
                    <Ionicons name="checkmark-done" size={18} color="#FFFFFF" />
                    <Text style={styles.finishExamBtnLargeText}>Sınavı Bitir</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* ================= 3. RESULTS / KARNE PHASE ================= */}
          {phase === 'results' && (
            <View style={styles.resultsContainer}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>🎉 Sınav Sonuç Karnesi</Text>
                  <Text style={styles.modalSubtitle}>Detaylı net ve TUS puanı analizi</Text>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.resultsScroll}>
                {/* Large Score Banner */}
                <View style={styles.scoreBanner}>
                  <View style={styles.scoreColMain}>
                    <Text style={styles.scoreBannerLabel}>TAHMİNİ TUS PUANI</Text>
                    <Text style={styles.scoreBannerValue}>{stats.estimatedScore}</Text>
                    <Text style={styles.scoreBannerSub}>Yaklaşık değer</Text>
                  </View>
                  <View style={styles.scoreBannerDiv} />
                  <View style={styles.scoreColMain}>
                    <Text style={styles.scoreBannerLabel}>TUS NETİNİZ</Text>
                    <Text style={[styles.scoreBannerValue, { color: '#FCD34D' }]}>{stats.net}</Text>
                    <Text style={styles.scoreBannerSub}>/ {examQuestions.length} Soru</Text>
                  </View>
                </View>

                {/* Türkiye geneli sıralama (giriş yapılmışsa, TUS formatı) */}
                {rankState && (
                  <View style={styles.rankBox}>
                    <Ionicons name="podium" size={18} color="#FCD34D" />
                    <Text style={styles.rankText}>
                      {rankState === 'loading'
                        ? 'Türkiye geneli sıralaman hesaplanıyor…'
                        : rankState === 'error'
                        ? 'Sıralama alınamadı (internet bağlantısını kontrol et).'
                        : `Türkiye geneli: ${rankState.rank}. / ${rankState.total} kişi • ilk %${Math.max(1, Math.round((rankState.rank / rankState.total) * 100))}`}
                    </Text>
                  </View>
                )}
                {rankState && typeof rankState === 'object' && (
                  <Text style={styles.rankNote}>
                    Sıralama, uygulamada bu denemeyi çözen kullanıcıların en iyi netlerine göredir; gerçek ÖSYM sıralaması değildir.
                  </Text>
                )}

                {/* Counters Grid */}
                <View style={styles.countersGrid}>
                  <View style={[styles.counterBox, { borderColor: 'rgba(66,240,160,0.35)' }]}>
                    <Text style={[styles.counterVal, { color: COLORS.accent }]}>{stats.correct}</Text>
                    <Text style={styles.counterLabel}>Doğru</Text>
                  </View>
                  <View style={[styles.counterBox, { borderColor: 'rgba(240,66,66,0.35)' }]}>
                    <Text style={[styles.counterVal, { color: COLORS.danger }]}>{stats.wrong}</Text>
                    <Text style={styles.counterLabel}>Yanlış</Text>
                  </View>
                  <View style={[styles.counterBox, { borderColor: 'rgba(66,141,240,0.35)' }]}>
                    <Text style={[styles.counterVal, { color: COLORS.textMuted }]}>{stats.empty}</Text>
                    <Text style={styles.counterLabel}>Boş</Text>
                  </View>
                  <View style={[styles.counterBox, { borderColor: 'rgba(66,143,240,0.35)' }]}>
                    <Text style={[styles.counterVal, { color: COLORS.primaryLight }]}>
                      %{examQuestions.length > 0 ? Math.round((stats.correct / examQuestions.length) * 100) : 0}
                    </Text>
                    <Text style={styles.counterLabel}>Başarı</Text>
                  </View>
                </View>

                {/* Branş karnesi */}
                {stats.bySubject.length > 0 && (
                  <View style={styles.karneBox}>
                    <Text style={styles.karneTitle}>Branş Karnesi</Text>
                    {examType === 'tus' && tusScope === 'full' && (
                      <View style={styles.karneNets}>
                        {(['temel', 'klinik'] as const).map(cat => {
                          const rows = stats.bySubject.filter(b => b.category === cat);
                          const n = rows.reduce((a, b) => a + b.net, 0);
                          const t = rows.reduce((a, b) => a + b.total, 0);
                          return (
                            <View key={cat} style={styles.karneNetCell}>
                              <Text style={styles.karneNetLabel}>{cat === 'temel' ? 'TEMEL NET' : 'KLİNİK NET'}</Text>
                              <Text style={styles.karneNetVal}>{n.toFixed(2)}</Text>
                              <Text style={styles.karneNetSub}>/ {t}</Text>
                            </View>
                          );
                        })}
                      </View>
                    )}
                    <View style={[styles.karneRow, styles.karneHead]}>
                      <Text style={[styles.karneCellName, styles.karneHeadText]}>Branş</Text>
                      <Text style={[styles.karneCell, styles.karneHeadText]}>D</Text>
                      <Text style={[styles.karneCell, styles.karneHeadText]}>Y</Text>
                      <Text style={[styles.karneCell, styles.karneHeadText]}>B</Text>
                      <Text style={[styles.karneCellNet, styles.karneHeadText]}>Net</Text>
                    </View>
                    {stats.bySubject.map(b => {
                      const pct = b.total ? b.net / b.total : 0;
                      const barColor = pct >= 0.6 ? COLORS.accent : pct >= 0.35 ? COLORS.accentGold : COLORS.danger;
                      return (
                        <View key={b.subject} style={styles.karneRow}>
                          <View style={styles.karneCellName}>
                            <Text style={styles.karneName} numberOfLines={1}>{b.name}</Text>
                            <View style={styles.karneTrack}>
                              <View style={[styles.karneFill, { width: `${Math.max(0, pct) * 100}%`, backgroundColor: barColor }]} />
                            </View>
                          </View>
                          <Text style={[styles.karneCell, { color: COLORS.accent }]}>{b.correct}</Text>
                          <Text style={[styles.karneCell, { color: COLORS.danger }]}>{b.wrong}</Text>
                          <Text style={[styles.karneCell, { color: COLORS.textMuted }]}>{b.empty}</Text>
                          <Text style={styles.karneCellNet}>{b.net.toFixed(2)}</Text>
                        </View>
                      );
                    })}
                    <Text style={styles.karneNote}>Çubuk: branştaki net oranı (yeşil ≥ %60, sarı ≥ %35, kırmızı altı).</Text>
                  </View>
                )}

                {/* Batch Add to Error Notebook Action */}
                {stats.wrong + stats.empty > 0 && (
                  <TouchableOpacity
                    style={[styles.addErrorsBtn, errorsAdded && styles.addErrorsBtnDone]}
                    onPress={handleAddWrongsToNotebook}
                    disabled={errorsAdded}
                  >
                    <Ionicons
                      name={errorsAdded ? 'checkmark-circle' : 'alert-circle'}
                      size={20}
                      color={errorsAdded ? '#059669' : '#991B1B'}
                    />
                    <Text style={[styles.addErrorsText, errorsAdded && styles.addErrorsTextDone]}>
                      {errorsAdded
                        ? `✅ ${stats.wrong} yanlış + ${stats.empty} boş hata defterine eklendi (yarın tekrar)`
                        : `${stats.wrong} yanlış eklendi • ${stats.empty} boş soruyu da ekle`}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Review Mode Toggle */}
                <TouchableOpacity
                  style={styles.reviewToggleBtn}
                  onPress={() => setReviewMode(!reviewMode)}
                >
                  <Ionicons name={reviewMode ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.primary} />
                  <Text style={styles.reviewToggleText}>
                    {reviewMode ? 'Çözümleri Gizle' : 'Soruları ve Ayrıntılı Çözümleri İncele'}
                  </Text>
                </TouchableOpacity>

                {/* Question Review List */}
                {reviewMode && (
                  <View style={styles.reviewList}>
                    {examQuestions.map((q, idx) => {
                      const userAns = userAnswers[q.id];
                      const isCorrect = userAns === q.correctOptionId;
                      const isBoş = !userAns;

                      return (
                        <View key={q.id} style={styles.reviewCard}>
                          <View style={styles.reviewCardHeader}>
                            <View style={styles.reviewBadgeRow}>
                              <Text style={styles.reviewQIndex}>Soru {idx + 1}</Text>
                              <Text style={styles.reviewQSubject}>• {q.subjectName}</Text>
                            </View>
                            <View
                              style={[
                                styles.reviewStatusPill,
                                isBoş ? styles.pillBoş : isCorrect ? styles.pillCorrect : styles.pillWrong,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.reviewStatusText,
                                  isBoş ? styles.textBoş : isCorrect ? styles.textCorrect : styles.textWrong,
                                ]}
                              >
                                {isBoş ? 'BOŞ' : isCorrect ? 'DOĞRU' : 'YANLIŞ'}
                              </Text>
                            </View>
                          </View>

                          {q.clinicalVignette && (
                            <Text style={styles.reviewVignette}>{q.clinicalVignette}</Text>
                          )}
                          <Text style={styles.reviewQText}>{q.questionText}</Text>

                          {/* Options breakdown */}
                          <View style={styles.reviewOptions}>
                            {q.options.map((opt) => {
                              const wasSelected = userAns === opt.id;
                              const isActualCorrect = q.correctOptionId === opt.id;

                              return (
                                <View
                                  key={opt.id}
                                  style={[
                                    styles.reviewOptRow,
                                    isActualCorrect && styles.reviewOptCorrect,
                                    wasSelected && !isActualCorrect && styles.reviewOptUserWrong,
                                  ]}
                                >
                                  <Text style={styles.reviewOptId}>{opt.id})</Text>
                                  <Text style={styles.reviewOptContent}>{opt.text}</Text>
                                  {isActualCorrect && (
                                    <Ionicons name="checkmark-circle" size={16} color={COLORS.accent} />
                                  )}
                                  {wasSelected && !isActualCorrect && (
                                    <Ionicons name="close-circle" size={16} color={COLORS.danger} />
                                  )}
                                </View>
                              );
                            })}
                          </View>

                          {/* Explanation */}
                          <View style={styles.reviewExplBox}>
                            <Text style={styles.reviewExplHeading}>💡 Çözüm & Açıklama:</Text>
                            <Text style={styles.reviewExplText}>{q.explanation}</Text>
                            {q.highYieldTip && (
                              <Text style={styles.reviewTipText}>⚡ Altın Spot: {q.highYieldTip}</Text>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </ScrollView>

              {/* Action Buttons */}
              <View style={styles.resultsActions}>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => {
                    setPhase('config');
                    setReviewMode(false);
                  }}
                >
                  <Ionicons name="reload" size={18} color={COLORS.primary} />
                  <Text style={styles.retryBtnText}>Yeni Deneme Çöz</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.doneResultBtn} onPress={onClose}>
                  <Text style={styles.doneResultBtnText}>Bitir & Kapat</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  resumeCard: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: 'rgba(255,197,61,0.45)', backgroundColor: 'rgba(255,197,61,0.08)', borderRadius: 14, padding: 12, marginBottom: 14 },
  resumeKicker: { fontSize: 9, fontWeight: '900', letterSpacing: 1.5, color: COLORS.accentGold },
  resumeTitle: { fontSize: 14, fontWeight: '900', color: COLORS.textPrimary, marginTop: 2 },
  resumeSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  resumeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  resumeBtnText: { color: '#FFF', fontWeight: '900', fontSize: 12 },
  resumeDiscard: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  formatToggle: { flexDirection: 'row', backgroundColor: COLORS.surface2, borderRadius: 12, padding: 4, marginBottom: 14 },
  formatBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  formatBtnActive: { backgroundColor: COLORS.primary },
  formatBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.textSecondary },
  formatBtnTextActive: { color: '#FFF' },
  pauseBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border },
  pauseBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.textSecondary },
  nextEmptyText: { fontSize: 10, fontWeight: '800', color: COLORS.primaryLight, marginTop: 2 },
  karneBox: { backgroundColor: COLORS.cardBackground, borderWidth: 1, borderColor: COLORS.border, borderRadius: 16, padding: 14, marginBottom: 14 },
  karneTitle: { fontSize: 15, fontWeight: '900', color: COLORS.textPrimary, marginBottom: 10 },
  karneNets: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  karneNetCell: { flex: 1, backgroundColor: COLORS.surface2, borderRadius: 12, padding: 10, alignItems: 'center' },
  karneNetLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 1.2, color: COLORS.textMuted },
  karneNetVal: { fontSize: 22, fontWeight: '900', color: COLORS.textPrimary, fontVariant: ['tabular-nums'] },
  karneNetSub: { fontSize: 10, color: COLORS.textMuted },
  karneRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  karneHead: { paddingVertical: 4 },
  karneHeadText: { fontSize: 10, fontWeight: '900', color: COLORS.textMuted },
  karneCellName: { flex: 1, paddingRight: 8 },
  karneName: { fontSize: 12, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 4 },
  karneTrack: { height: 4, borderRadius: 2, backgroundColor: COLORS.surface2, overflow: 'hidden' },
  karneFill: { height: '100%', borderRadius: 2 },
  karneCell: { width: 28, textAlign: 'center', fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  karneCellNet: { width: 48, textAlign: 'right', fontSize: 12, fontWeight: '900', color: COLORS.textPrimary, fontVariant: ['tabular-nums'] },
  karneNote: { fontSize: 10, color: COLORS.textMuted, marginTop: 8 },
  rankBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(252,211,77,0.4)',
    backgroundColor: 'rgba(252,211,77,0.08)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 6,
  },
  rankText: { flex: 1, fontSize: 13, fontWeight: '800', color: '#FDE68A' },
  rankNote: { fontSize: 10, color: COLORS.textMuted, marginBottom: 12 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#0F1629',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '92%',
    padding: 16,
  },
  configContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  modalSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 20,
  },
  configScroll: {
    paddingBottom: 20,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginBottom: 10,
    marginTop: 6,
  },
  scopeOptions: {
    gap: 10,
    marginBottom: 20,
  },
  scopeBtn: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  scopeBtnActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  scopeBtnTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginTop: 4,
  },
  scopeBtnTitleActive: {
    color: '#FFFFFF',
  },
  scopeBtnSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  scopeBtnSubActive: {
    color: '#BFDBFE',
  },
  countRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  countCard: {
    flex: 1,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  countCardActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  countNumber: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  countNumberActive: {
    color: '#FFFFFF',
  },
  countLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  countLabelActive: {
    color: '#BFDBFE',
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  durationText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  rulesBox: {
    backgroundColor: 'rgba(66,142,240,0.14)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(66,143,240,0.35)',
    gap: 4,
  },
  rulesTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 2,
  },
  rulesText: {
    fontSize: 11,
    color: COLORS.textPrimary,
    lineHeight: 16,
  },
  startExamBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  startExamBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // Exam runtime styles
  examContainer: {
    flex: 1,
  },
  examHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  examProgressBadge: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  examProgressText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  examTimerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(66,142,240,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(66,143,240,0.35)',
  },
  examTimerUrgent: {
    backgroundColor: 'rgba(240,66,66,0.14)',
    borderColor: 'rgba(240,66,66,0.35)',
  },
  examTimerText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.primary,
  },
  examTimerTextUrgent: {
    color: COLORS.danger,
  },
  finishExamTopBtn: {
    backgroundColor: 'rgba(240,66,66,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(240,66,66,0.35)',
  },
  finishExamTopBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.danger,
  },
  navRibbon: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(66,153,240,0.35)',
    paddingBottom: 8,
    marginBottom: 12,
  },
  navRibbonContent: {
    gap: 8,
    paddingHorizontal: 2,
  },
  qNavPill: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(66,153,240,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(66,145,240,0.35)',
  },
  qNavPillAnswered: {
    backgroundColor: 'rgba(66,240,158,0.14)',
    borderColor: COLORS.accent,
  },
  qNavPillCurrent: {
    borderColor: COLORS.primaryLight,
    borderWidth: 2.5,
  },
  qNavPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  qNavPillTextAnswered: {
    color: '#81F8D3',
    fontWeight: '800',
  },
  qNavPillTextCurrent: {
    color: COLORS.primaryDark,
    fontWeight: '900',
  },
  examQuestionScroll: {
    flex: 1,
  },
  examTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  examSubjectTag: {
    backgroundColor: 'rgba(66,142,240,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  examSubjectText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  examSourceText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  examVignette: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 10,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primaryLight,
    marginBottom: 10,
  },
  examVignetteLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  examVignetteText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  examQuestionText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primaryDark,
    lineHeight: 22,
    marginBottom: 16,
  },
  examOptionsList: {
    gap: 10,
  },
  optionWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  examOptionItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F1629',
    borderWidth: 1.5,
    borderColor: 'rgba(66,141,240,0.35)',
    borderRadius: 12,
    padding: 12,
  },
  examOptionSelected: {
    backgroundColor: 'rgba(66,142,240,0.14)',
    borderColor: '#3B82F6',
  },
  examOptionEliminated: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderColor: 'rgba(66,145,240,0.35)',
    opacity: 0.45,
  },
  examOptCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(66,153,240,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  examOptCircleSelected: {
    backgroundColor: '#3B82F6',
  },
  examOptCircleEliminated: {
    backgroundColor: 'rgba(66,141,240,0.14)',
  },
  examOptLetter: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  examOptLetterSelected: {
    color: '#FFFFFF',
  },
  examOptLetterEliminated: {
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  examOptText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  examOptTextSelected: {
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  examOptTextEliminated: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  strikeBtn: {
    padding: 8,
  },
  strikeBtnActive: {
    opacity: 0.8,
  },
  clearAnswerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    marginTop: 14,
  },
  clearAnswerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  examBottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(66,153,240,0.35)',
  },
  navArrowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 10,
  },
  navArrowBtnDisabled: {
    opacity: 0.4,
  },
  navArrowText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  navArrowTextDisabled: {
    color: COLORS.textMuted,
  },
  answeredStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  navArrowBtnNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  navArrowTextNext: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  finishExamBtnLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#059669',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  finishExamBtnLargeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // Results Styles
  resultsContainer: {
    flex: 1,
  },
  resultsScroll: {
    paddingBottom: 20,
  },
  scoreBanner: {
    flexDirection: 'row',
    backgroundColor: '#1E3A8A',
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  scoreColMain: {
    flex: 1,
    alignItems: 'center',
  },
  scoreBannerDiv: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  scoreBannerLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#93C5FD',
    marginBottom: 4,
  },
  scoreBannerValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  scoreBannerSub: {
    fontSize: 10,
    color: '#BFDBFE',
    marginTop: 2,
  },
  countersGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  counterBox: {
    flex: 1,
    backgroundColor: '#0F1629',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  counterVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  counterLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  addErrorsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(240,66,66,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(240,66,66,0.35)',
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 14,
  },
  addErrorsBtnDone: {
    backgroundColor: 'rgba(66,240,158,0.14)',
    borderColor: 'rgba(66,240,160,0.35)',
  },
  addErrorsText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F88181',
  },
  addErrorsTextDone: {
    color: '#81F8D3',
  },
  reviewToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    backgroundColor: 'rgba(66,142,240,0.14)',
    borderRadius: 12,
    marginBottom: 16,
  },
  reviewToggleText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  reviewList: {
    gap: 14,
  },
  reviewCard: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  reviewCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reviewBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reviewQIndex: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  reviewQSubject: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  reviewStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pillCorrect: {
    backgroundColor: 'rgba(66,240,158,0.14)',
  },
  pillWrong: {
    backgroundColor: 'rgba(240,66,66,0.14)',
  },
  pillBoş: {
    backgroundColor: 'rgba(66,153,240,0.14)',
  },
  reviewStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  textCorrect: {
    color: COLORS.accent,
  },
  textWrong: {
    color: COLORS.danger,
  },
  textBoş: {
    color: COLORS.textMuted,
  },
  reviewVignette: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginBottom: 6,
  },
  reviewQText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginBottom: 10,
  },
  reviewOptions: {
    gap: 6,
    marginBottom: 10,
  },
  reviewOptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F1629',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(66,141,240,0.35)',
    gap: 6,
  },
  reviewOptCorrect: {
    backgroundColor: 'rgba(66,240,158,0.14)',
    borderColor: COLORS.accent,
  },
  reviewOptUserWrong: {
    backgroundColor: 'rgba(240,66,66,0.14)',
    borderColor: COLORS.danger,
  },
  reviewOptId: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  reviewOptContent: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  reviewExplBox: {
    backgroundColor: '#0F1629',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  reviewExplHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  reviewExplText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  reviewTipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#F8C181',
    marginTop: 6,
  },
  resultsActions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(66,153,240,0.35)',
  },
  retryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(66,142,240,0.14)',
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  doneResultBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 12,
    borderRadius: 12,
  },
  doneResultBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

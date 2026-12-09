import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Platform,
  Share,
} from 'react-native';
import { subjectPerformance as computeSubjectPerformance } from '../utils/analytics';
import { useCloud } from '../context/CloudContext';
import { AccountModal } from '../components/AccountModal';
import { SubjectType } from '../types';
import { useApp } from '../context/AppContext';
import { LEAGUE_COLORS } from '../constants/theme';
import { QUESTIONS_DATA } from '../data/questionsData';
import { QuestionCard } from '../components/QuestionCard';
import { TusCalculatorModal } from '../components/TusCalculatorModal';
import { SmartPracticeModal } from '../components/SmartPracticeModal';
import { formatDue, QUESTION_GRADUATE_AFTER, dateKey } from '../utils/srs';
import { Ionicons } from '@expo/vector-icons';

type ProfileSubTab = 'errors' | 'starred' | 'exams' | 'analytics';

const SUBJECT_ICONS: Partial<Record<SubjectType, string>> = {
  farmakoloji: '💊',
  dahiliye: '🩺',
  pediatri: '👶',
  genel_cerrahi: '✂️',
  anatomi: '🦴',
  biyokimya: '🧬',
  fizyoloji: '⚡',
  kucuk_stajlar: '🔬',
  mikrobiyoloji: '🧫',
  kadin_dogum: '🌸',
  patoloji: '🔎',
};

export const ProfileScreen: React.FC = () => {
  const {
    userStats,
    removeFromErrorNotebook,
    clearErrorNotebook,
    updateUserProfile,
    theme,
    isDarkMode,
    dueQuestionIds,
    exportData,
    importData,
  } = useApp();
  const [reviewVisible, setReviewVisible] = useState(false);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [calcModalVisible, setCalcModalVisible] = useState(false);
  const [editName, setEditName] = useState(userStats.name);
  const [editTargetScore, setEditTargetScore] = useState(userStats.targetScore.toString());
  const [editTargetBranch, setEditTargetBranch] = useState(userStats.targetBranch);

  const [activeTab, setActiveTab] = useState<ProfileSubTab>('errors');

  const leagueConfig = LEAGUE_COLORS[userStats.league] || { bg: '#E2E8F0', text: '#334155', icon: '🩺' };

  // Questions
  // Tekrar zamanı en yakın olan önce
  const errorQuestions = QUESTIONS_DATA.filter(q => userStats.errorNotebookIds.includes(q.id)).sort((a, b) =>
    (userStats.questionSrs[a.id]?.due || '').localeCompare(userStats.questionSrs[b.id]?.due || '')
  );
  const starredQuestions = QUESTIONS_DATA.filter(q => userStats.starredQuestionIds.includes(q.id));
  const mockExams = userStats.mockExamsHistory || [];

  const handleSaveProfile = () => {
    const score = parseFloat(editTargetScore) || 70.0;
    updateUserProfile(editName, score, editTargetBranch);
    setEditModalVisible(false);
  };

  const handleClearAllErrors = () => {
    const confirmMsg = 'Hata defterindeki tüm soruları temizlemek istediğinize emin misiniz?';
    if (typeof window !== 'undefined' && window.confirm) {
      if (window.confirm(confirmMsg)) clearErrorNotebook();
    } else {
      Alert.alert(
        'Hata Defterini Temizle',
        confirmMsg,
        [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Temizle', style: 'destructive', onPress: clearErrorNotebook },
        ]
      );
    }
  };

  const successRate = userStats.totalQuestionsSolved > 0
    ? Math.round((userStats.correctAnswersCount / userStats.totalQuestionsSolved) * 100)
    : 0;

  // Branş performansı: gerçek çözüm verisinden (çözülmeyen branşlar en sonda, oran yok)
  const subjectPerformance = useMemo(() => {
    return computeSubjectPerformance(userStats)
      .map(p => ({
        name: p.name,
        icon: SUBJECT_ICONS[p.key] || '📘',
        attempted: p.attempted,
        successRate: p.accuracy === null ? null : Math.round(p.accuracy * 100),
      }))
      .sort((a, b) => (b.successRate ?? -1) - (a.successRate ?? -1));
  }, [userStats.subjectStats]);

  const withData = subjectPerformance.filter(s => s.successRate !== null);
  const strongestSubject = withData[0];
  const weakestSubject = withData.length > 1 ? withData[withData.length - 1] : undefined;

  const cloud = useCloud();
  const [accountVisible, setAccountVisible] = useState(false);

  // Yedek / cihaz taşıma
  const [backupVisible, setBackupVisible] = useState(false);
  const [backupText, setBackupText] = useState('');
  const [backupMsg, setBackupMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleExport = async () => {
    const json = exportData();
    setBackupMsg(null);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tus-arena-yedek-${dateKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupMsg({ ok: true, text: 'Yedek dosyası indirildi.' });
    } else {
      try {
        await Share.share({ message: json, title: 'TUS Arena yedeği' });
      } catch {
        setBackupMsg({ ok: false, text: 'Paylaşım açılamadı.' });
      }
    }
  };

  const handleImport = () => {
    const err = importData(backupText);
    if (err) setBackupMsg({ ok: false, text: err });
    else {
      setBackupMsg({ ok: true, text: 'Yedek yüklendi. Tüm ilerlemen geri geldi.' });
      setBackupText('');
    }
  };

  const handlePickFile = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (file) setBackupText(await file.text());
    };
    input.click();
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.background }]} showsVerticalScrollIndicator={false}>
      {/* Profile Card */}
      <View style={[styles.profileCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        <View style={styles.avatarRow}>
          <View style={[styles.avatarCircle, { backgroundColor: isDarkMode ? '#1E3A8A' : '#EFF6FF', borderColor: isDarkMode ? '#3B82F6' : '#93C5FD' }]}>
            <Text style={styles.avatarEmoji}>👨‍⚕️</Text>
          </View>

          <View style={{ flex: 1, marginLeft: 14 }}>
            <View style={styles.nameRow}>
              <Text style={[styles.doctorName, { color: theme.textPrimary }]}>{userStats.name}</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(true)} style={styles.editBtn}>
                <Ionicons name="create-outline" size={18} color={theme.primaryLight} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.doctorTitle, { color: theme.textSecondary }]}>{userStats.title}</Text>

            <View style={[styles.leaguePill, { backgroundColor: leagueConfig.bg }]}>
              <Text style={styles.leagueEmoji}>{leagueConfig.icon}</Text>
              <Text style={[styles.leaguePillText, { color: leagueConfig.text }]}>
                {userStats.league} • {userStats.ratingPoints} RP
              </Text>
            </View>
          </View>
        </View>

        {/* Target Goal Banner */}
        <View style={[styles.targetBanner, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC', borderColor: theme.border }]}>
          <View style={styles.targetCol}>
            <Text style={styles.targetLabel}>HEDEF PUAN</Text>
            <Text style={[styles.targetValue, { color: theme.textPrimary }]}>{userStats.targetScore} Puan</Text>
          </View>
          <View style={[styles.targetDivider, { backgroundColor: theme.border }]} />
          <View style={styles.targetCol}>
            <Text style={styles.targetLabel}>HEDEF BRANŞ</Text>
            <Text style={[styles.targetValue, { color: theme.textPrimary }]}>{userStats.targetBranch}</Text>
          </View>
        </View>
      </View>

      {/* Stats Summary Grid */}
      <View style={styles.statsSummary}>
        <View style={[styles.statBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Text style={[styles.statBoxVal, { color: theme.textPrimary }]}>{userStats.totalQuestionsSolved}</Text>
          <Text style={[styles.statBoxSub, { color: theme.textSecondary }]}>Toplam Soru</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Text style={[styles.statBoxVal, { color: theme.accent }]}>%{successRate}</Text>
          <Text style={[styles.statBoxSub, { color: theme.textSecondary }]}>Doğru Oranı</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Text style={[styles.statBoxVal, { color: theme.accentGold }]}>{userStats.duelsWon}</Text>
          <Text style={[styles.statBoxSub, { color: theme.textSecondary }]}>Düello Zaferi</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Text style={[styles.statBoxVal, { color: '#EA580C' }]}>{userStats.totalStudyMinutes || 0}m</Text>
          <Text style={[styles.statBoxSub, { color: theme.textSecondary }]}>Odaklanma</Text>
        </View>
      </View>

      {/* Sub Tabs: 4 Modules */}
      <View style={[styles.tabSelector, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'errors' && [styles.tabButtonActive, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]]}
          onPress={() => setActiveTab('errors')}
        >
          <Ionicons
            name="alert-circle"
            size={14}
            color={activeTab === 'errors' ? theme.danger : theme.textMuted}
          />
          <Text style={[styles.tabButtonText, { color: activeTab === 'errors' ? theme.textPrimary : theme.textMuted }, activeTab === 'errors' && styles.tabButtonTextActive]}>
            Hatalar ({errorQuestions.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'starred' && [styles.tabButtonActive, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]]}
          onPress={() => setActiveTab('starred')}
        >
          <Ionicons
            name="star"
            size={14}
            color={activeTab === 'starred' ? theme.accentGold : theme.textMuted}
          />
          <Text style={[styles.tabButtonText, { color: activeTab === 'starred' ? theme.textPrimary : theme.textMuted }, activeTab === 'starred' && styles.tabButtonTextActive]}>
            Yıldızlılar ({starredQuestions.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'exams' && [styles.tabButtonActive, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]]}
          onPress={() => setActiveTab('exams')}
        >
          <Ionicons
            name="document-text"
            size={14}
            color={activeTab === 'exams' ? theme.primaryLight : theme.textMuted}
          />
          <Text style={[styles.tabButtonText, { color: activeTab === 'exams' ? theme.textPrimary : theme.textMuted }, activeTab === 'exams' && styles.tabButtonTextActive]}>
            Karneler ({mockExams.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'analytics' && [styles.tabButtonActive, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]]}
          onPress={() => setActiveTab('analytics')}
        >
          <Ionicons
            name="pie-chart"
            size={14}
            color={activeTab === 'analytics' ? theme.purple : theme.textMuted}
          />
          <Text style={[styles.tabButtonText, { color: activeTab === 'analytics' ? theme.textPrimary : theme.textMuted }, activeTab === 'analytics' && styles.tabButtonTextActive]}>
            Analitik
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab 1: Hata Defteri Content */}
      {activeTab === 'errors' && (
        <View style={styles.listSection}>
          <View style={[styles.errorHeaderActionRow, { backgroundColor: isDarkMode ? '#450A0A' : '#FEF2F2', borderColor: isDarkMode ? '#7F1D1D' : '#FECACA' }]}>
            <Text style={[styles.infoNoteText, { color: isDarkMode ? '#FCA5A5' : '#991B1B' }]}>
              💡 Yanlış yaptığın soruları buradan tekrar ederek zayıf yönlerini pekiştir!
            </Text>
            {errorQuestions.length > 0 && (
              <TouchableOpacity style={styles.clearAllErrorsBtn} onPress={handleClearAllErrors}>
                <Ionicons name="trash" size={13} color="#F88181" />
                <Text style={styles.clearAllErrorsText}>Hepsini Temizle</Text>
              </TouchableOpacity>
            )}
          </View>

          {errorQuestions.length > 0 && (
            <TouchableOpacity
              style={[styles.reviewStartBtn, { backgroundColor: dueQuestionIds.length ? theme.danger : theme.surface2 }]}
              onPress={() => setReviewVisible(true)}
              disabled={dueQuestionIds.length === 0}
              activeOpacity={0.85}
            >
              <Ionicons name="repeat" size={18} color={dueQuestionIds.length ? '#FFF' : theme.textMuted} />
              <Text style={[styles.reviewStartText, { color: dueQuestionIds.length ? '#FFF' : theme.textMuted }]}>
                {dueQuestionIds.length
                  ? `Tekrara Başla (${dueQuestionIds.length} vadeli)`
                  : 'Bugünkü tekrarlar tamam'}
              </Text>
              {userStats.questionsMastered > 0 && (
                <Text style={[styles.reviewStartSub, { color: dueQuestionIds.length ? '#FFE4E9' : theme.textMuted }]}>
                  🎓 {userStats.questionsMastered} öğrenildi
                </Text>
              )}
            </TouchableOpacity>
          )}

          {errorQuestions.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Ionicons name="checkmark-done-circle" size={48} color={theme.accent} />
              <Text style={[styles.emptyCardTitle, { color: theme.textPrimary }]}>Hata Defterin Tertemiz!</Text>
              <Text style={[styles.emptyCardSub, { color: theme.textSecondary }]}>
                Şu anda kayıtlı yanlış sorun bulunmuyor. Soru çözmeye ve denemelere devam et!
              </Text>
            </View>
          ) : (
            errorQuestions.map(q => (
              <View key={q.id}>
                {(() => {
                  const st = userStats.questionSrs[q.id];
                  const due = !st || st.due <= dateKey();
                  return (
                    <View style={styles.reviewMetaRow}>
                      <View style={[styles.reviewPill, { backgroundColor: due ? 'rgba(255,77,109,0.15)' : theme.surface2 }]}>
                        <Ionicons name={due ? 'alarm' : 'time-outline'} size={12} color={due ? theme.danger : theme.textSecondary} />
                        <Text style={[styles.reviewPillText, { color: due ? '#FF8FA3' : theme.textSecondary }]}>
                          {due ? 'Tekrar zamanı geldi' : `Sıradaki tekrar: ${formatDue(st!.due)}`}
                        </Text>
                      </View>
                      <View style={styles.reviewDots}>
                        {Array.from({ length: QUESTION_GRADUATE_AFTER }, (_, i) => (
                          <View key={i} style={[styles.reviewDot, { backgroundColor: i < (st?.reps || 0) ? theme.accent : theme.surface2 }]} />
                        ))}
                      </View>
                    </View>
                  );
                })()}
                <QuestionCard question={q} mode="study" showExplanationDirectly />
                <TouchableOpacity
                  style={styles.removeErrorBtn}
                  onPress={() => removeFromErrorNotebook(q.id)}
                >
                  <Ionicons name="checkmark-circle-outline" size={15} color={theme.accent} />
                  <Text style={styles.removeErrorText}>Öğrendim, Hata Defterinden Çıkar</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

      {/* Tab 2: Starred Content */}
      {activeTab === 'starred' && (
        <View style={styles.listSection}>
          {starredQuestions.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Ionicons name="star-outline" size={48} color={theme.textMuted} />
              <Text style={[styles.emptyCardTitle, { color: theme.textPrimary }]}>Henüz Yıldızlı Soru Yok</Text>
              <Text style={[styles.emptyCardSub, { color: theme.textSecondary }]}>
                Soru çözerken sağ üstteki yıldız ikonuna dokunarak önemli bulduğun soruları buraya kaydedebilirsin.
              </Text>
            </View>
          ) : (
            starredQuestions.map(q => (
              <QuestionCard key={q.id} question={q} mode="study" />
            ))
          )}
        </View>
      )}

      {/* Tab 3: Mock Exams History */}
      {activeTab === 'exams' && (
        <View style={styles.listSection}>
          {mockExams.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Ionicons name="document-text-outline" size={48} color={theme.textMuted} />
              <Text style={[styles.emptyCardTitle, { color: theme.textPrimary }]}>Henüz Çözülmüş Deneme Yok</Text>
              <Text style={[styles.emptyCardSub, { color: theme.textSecondary }]}>
                Ana sayfadaki "Mini Deneme" butonuna dokunarak 10 veya 20 soruluk süreli TUS denemesi çözebilirsin.
              </Text>
            </View>
          ) : (
            mockExams.map((exam) => (
              <View key={exam.id} style={[styles.examHistoryCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                <View style={styles.examCardTop}>
                  <View>
                    <Text style={[styles.examCardTitle, { color: theme.textPrimary }]}>{exam.title}</Text>
                    <Text style={[styles.examCardDate, { color: theme.textMuted }]}>{exam.date}</Text>
                  </View>
                  <View style={[styles.examScorePill, { backgroundColor: isDarkMode ? '#1E3A8A' : '#EFF6FF' }]}>
                    <Text style={[styles.examScorePillText, { color: theme.primaryLight }]}>{exam.estimatedScore} Puan</Text>
                  </View>
                </View>

                <View style={[styles.examCardStatsRow, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]}>
                  <View style={styles.examStatItem}>
                    <Text style={[styles.examStatVal, { color: theme.textPrimary }]}>{exam.net}</Text>
                    <Text style={[styles.examStatLbl, { color: theme.textSecondary }]}>TUS Neti</Text>
                  </View>
                  <View style={styles.examStatItem}>
                    <Text style={[styles.examStatVal, { color: theme.accent }]}>{exam.correctCount}</Text>
                    <Text style={[styles.examStatLbl, { color: theme.textSecondary }]}>Doğru</Text>
                  </View>
                  <View style={styles.examStatItem}>
                    <Text style={[styles.examStatVal, { color: theme.danger }]}>{exam.wrongCount}</Text>
                    <Text style={[styles.examStatLbl, { color: theme.textSecondary }]}>Yanlış</Text>
                  </View>
                  <View style={styles.examStatItem}>
                    <Text style={[styles.examStatVal, { color: theme.textPrimary }]}>{exam.emptyCount}</Text>
                    <Text style={[styles.examStatLbl, { color: theme.textSecondary }]}>Boş</Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {/* Tab 4: Analytics, Charts & Insights */}
      {activeTab === 'analytics' && (
        <View style={styles.listSection}>
          {/* TUS Puan Hesaplayıcı Launch Card */}
          <TouchableOpacity
            style={styles.calcLaunchCard}
            onPress={() => setCalcModalVisible(true)}
            activeOpacity={0.85}
          >
            <View style={styles.calcLaunchIcon}>
              <Ionicons name="calculator" size={24} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.calcLaunchTitle}>TUS Puan & Net Simülatörü</Text>
              <Text style={styles.calcLaunchSub}>
                Temel ve Klinik Tıp netlerini gir, yaklaşık puan tahminini anında gör.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#BFDBFE" />
          </TouchableOpacity>

          {/* Smart Insights Cards */}
          <View style={styles.insightsRow}>
            <View style={[styles.insightCard, { backgroundColor: 'rgba(66,240,158,0.14)', borderColor: 'rgba(66,240,160,0.35)' }]}>
              <View style={styles.insightHeader}>
                <Ionicons name="trophy" size={16} color="#81F8D3" />
                <Text style={[styles.insightTitle, { color: '#81F8D7' }]}>En Güçlü Branş</Text>
              </View>
              <Text style={[styles.insightSubject, { color: '#81F8D6' }]}>{strongestSubject?.name || 'Henüz veri yok'}</Text>
              <Text style={[styles.insightRate, { color: '#81F8D3' }]}>
                {strongestSubject ? `%${strongestSubject.successRate} Başarı` : 'Soru çözdükçe dolacak'}
              </Text>
            </View>

            <View style={[styles.insightCard, { backgroundColor: 'rgba(240,66,66,0.14)', borderColor: 'rgba(240,66,66,0.35)' }]}>
              <View style={styles.insightHeader}>
                <Ionicons name="alert-circle" size={16} color="#DC2626" />
                <Text style={[styles.insightTitle, { color: '#F88181' }]}>Öncelikli Tekrar</Text>
              </View>
              <Text style={[styles.insightSubject, { color: '#F88181' }]}>{weakestSubject?.name || 'Henüz veri yok'}</Text>
              <Text style={[styles.insightRate, { color: '#DC2626' }]}>
                {weakestSubject ? `%${weakestSubject.successRate} Başarı` : 'En az 2 branştan soru çöz'}
              </Text>
            </View>
          </View>

          {/* Visual Branch Progress Bars (11 Subjects Bar Chart) */}
          <View style={[styles.analyticsCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.chartTitleRow}>
              <Text style={[styles.analyticsTitle, { color: theme.textPrimary }]}>📊 11 Branş Başarı Dağılımı</Text>
              <Text style={[styles.chartSub, { color: theme.textSecondary }]}>Doğruluk Oranları</Text>
            </View>

            <View style={styles.barsContainer}>
              {subjectPerformance.map((subj) => {
                const rate = subj.successRate ?? 0;
                let barColor = theme.accent;
                if (subj.successRate === null) barColor = theme.textMuted;
                else if (rate < 60) barColor = theme.danger;
                else if (rate < 75) barColor = theme.accentGold;

                return (
                  <View key={subj.name} style={styles.barItem}>
                    <View style={styles.barLabelRow}>
                      <Text style={[styles.barSubjectName, { color: theme.textPrimary }]}>
                        {subj.icon} {subj.name}
                      </Text>
                      <Text style={[styles.barPercentText, { color: barColor }]}>
                        {subj.successRate === null ? '—' : `%${rate} • ${subj.attempted} soru`}
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${rate}%`,
                            backgroundColor: barColor,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      )}

      {/* Edit Profile Modal */}
      <Modal visible={editModalVisible} animationType="fade" transparent onRequestClose={() => setEditModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalDialog, { backgroundColor: theme.cardBackground }]}>
            <Text style={[styles.dialogTitle, { color: theme.textPrimary }]}>Hedef & Profilini Güncelle</Text>

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>İsim & Ünvan</Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC', color: theme.textPrimary, borderColor: theme.border }]}
              value={editName}
              onChangeText={setEditName}
              placeholder="Dr. Adınız"
              placeholderTextColor={theme.textMuted}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>TUS Hedef Puanı</Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC', color: theme.textPrimary, borderColor: theme.border }]}
              value={editTargetScore}
              onChangeText={setEditTargetScore}
              keyboardType="numeric"
              placeholder="Örn: 72.5"
              placeholderTextColor={theme.textMuted}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Hedef Uzmanlık Branşı</Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC', color: theme.textPrimary, borderColor: theme.border }]}
              value={editTargetBranch}
              onChangeText={setEditTargetBranch}
              placeholder="Örn: Radyoloji, Dermatoloji"
              placeholderTextColor={theme.textMuted}
            />

            <View style={styles.dialogActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={[styles.cancelBtnText, { color: theme.textSecondary }]}>Vazgeç</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveProfile}
              >
                <Text style={styles.saveBtnText}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Hesap & otomatik senkron */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setAccountVisible(true)}
        style={[styles.backupCard, { backgroundColor: theme.cardBackground, borderColor: cloud.session ? theme.accent + '55' : theme.border }]}
      >
        <Ionicons name={cloud.session ? 'cloud-done' : 'person-add-outline'} size={22} color={cloud.session ? theme.accent : theme.primary} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.backupTitle, { color: theme.textPrimary }]}>
            {cloud.session ? 'Hesap & Senkron' : 'Giriş yap / Kayıt ol'}
          </Text>
          <Text style={[styles.backupSub, { color: theme.textSecondary }]} numberOfLines={2}>
            {!cloud.enabled
              ? 'Bulut bu sürümde yapılandırılmamış.'
              : cloud.session
              ? `${cloud.email} • ${cloud.status === 'ok' ? 'eşitlendi' : cloud.status === 'conflict' ? 'seçim bekliyor' : cloud.status === 'error' ? 'eşitlenemedi' : 'eşitleniyor'}`
              : 'Cihazlar arası otomatik senkron, Türkiye geneli sıralama ve soru yorumları.'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
      </TouchableOpacity>
      <AccountModal visible={accountVisible} onClose={() => setAccountVisible(false)} />

      {/* Yedekle / Geri yükle */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => {
          setBackupMsg(null);
          setBackupVisible(true);
        }}
        style={[styles.backupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      >
        <Ionicons name="cloud-upload-outline" size={22} color={theme.cyan} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.backupTitle, { color: theme.textPrimary }]}>Yedekle & Cihaz Değiştir</Text>
          <Text style={[styles.backupSub, { color: theme.textSecondary }]}>
            İlerlemeni dosyaya al, telefon / tablet / bilgisayar arasında taşı.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
      </TouchableOpacity>

      <Modal visible={backupVisible} animationType="fade" transparent onRequestClose={() => setBackupVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalDialog, { backgroundColor: theme.cardBackground }]}>
            <Text style={[styles.dialogTitle, { color: theme.textPrimary }]}>Yedekle & Geri Yükle</Text>
            <Text style={[styles.backupSub, { color: theme.textSecondary, marginBottom: 12 }]}>
              1) Eski cihazda "Yedeği al". 2) Yeni cihazda dosyayı seç ya da metni yapıştır, "Geri yükle". Geri yükleme bu cihazdaki ilerlemenin yerine geçer.
            </Text>

            <TouchableOpacity style={[styles.saveBtn, { alignItems: 'center', marginBottom: 12 }]} onPress={handleExport}>
              <Text style={styles.saveBtnText}>Yedeği al</Text>
            </TouchableOpacity>

            <TextInput
              style={[styles.textInput, styles.backupInput, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC', color: theme.textPrimary, borderColor: theme.border }]}
              value={backupText}
              onChangeText={t => {
                setBackupText(t);
                setBackupMsg(null);
              }}
              placeholder="Yedek metnini buraya yapıştır..."
              placeholderTextColor={theme.textMuted}
              multiline
            />
            {Platform.OS === 'web' && (
              <TouchableOpacity onPress={handlePickFile} style={{ marginBottom: 8 }}>
                <Text style={{ color: theme.primaryLight, fontSize: 12, fontWeight: '800' }}>📂 Yedek dosyası seç</Text>
              </TouchableOpacity>
            )}
            {backupMsg && (
              <Text style={{ color: backupMsg.ok ? theme.accent : theme.danger, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>
                {backupMsg.text}
              </Text>
            )}

            <View style={styles.dialogActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}
                onPress={() => setBackupVisible(false)}
              >
                <Text style={[styles.cancelBtnText, { color: theme.textSecondary }]}>Kapat</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, !backupText.trim() && { opacity: 0.4 }]}
                onPress={handleImport}
                disabled={!backupText.trim()}
              >
                <Text style={styles.saveBtnText}>Geri yükle</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Tus Calculator Modal */}
      <SmartPracticeModal visible={reviewVisible} onClose={() => setReviewVisible(false)} mode="review" />
      <TusCalculatorModal visible={calcModalVisible} onClose={() => setCalcModalVisible(false)} />

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  backupCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 14, marginHorizontal: 16, marginTop: 16 },
  backupTitle: { fontSize: 14, fontWeight: '900' },
  backupSub: { fontSize: 11, lineHeight: 16, marginTop: 2 },
  backupInput: { minHeight: 90, maxHeight: 160, textAlignVertical: 'top', marginBottom: 8, fontSize: 11 },
  reviewStartBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 14, marginBottom: 14 },
  reviewStartText: { fontSize: 14, fontWeight: '900' },
  reviewStartSub: { fontSize: 11, fontWeight: '700', marginLeft: 6 },
  reviewMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  reviewPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  reviewPillText: { fontSize: 11, fontWeight: '800' },
  reviewDots: { flexDirection: 'row', gap: 4 },
  reviewDot: { width: 18, height: 5, borderRadius: 3 },
  container: {
    flex: 1,
    padding: 16,
  },
  profileCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  avatarEmoji: {
    fontSize: 28,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  doctorName: {
    fontSize: 17,
    fontWeight: '800',
  },
  editBtn: {
    padding: 4,
  },
  doctorTitle: {
    fontSize: 12,
    marginTop: 1,
  },
  leaguePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginTop: 6,
  },
  leagueEmoji: {
    fontSize: 11,
  },
  leaguePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  targetBanner: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  targetCol: {
    flex: 1,
    alignItems: 'center',
  },
  targetDivider: {
    width: 1,
  },
  targetLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 2,
  },
  targetValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  statsSummary: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  statBoxVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  statBoxSub: {
    fontSize: 10,
    marginTop: 2,
  },
  tabSelector: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 10,
  },
  tabButtonActive: {},
  tabButtonText: {
    fontSize: 10,
    fontWeight: '700',
  },
  tabButtonTextActive: {
    fontWeight: '800',
  },
  listSection: {
    gap: 12,
  },
  errorHeaderActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 6,
    gap: 8,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 15,
  },
  clearAllErrorsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(240,66,66,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  clearAllErrorsText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F88181',
  },
  emptyCard: {
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
  },
  emptyCardSub: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  removeErrorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(66,240,158,0.14)',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(66,240,160,0.35)',
    marginTop: -8,
    marginBottom: 12,
  },
  removeErrorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#81F8D7',
  },
  examHistoryCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  examCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  examCardTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  examCardDate: {
    fontSize: 11,
    marginTop: 2,
  },
  examScorePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  examScorePillText: {
    fontSize: 13,
    fontWeight: '800',
  },
  examCardStatsRow: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 8,
  },
  examStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  examStatVal: {
    fontSize: 14,
    fontWeight: '800',
  },
  examStatLbl: {
    fontSize: 10,
    marginTop: 1,
  },
  calcLaunchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    padding: 16,
  },
  calcLaunchIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcLaunchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  calcLaunchSub: {
    fontSize: 11,
    color: '#BFDBFE',
    marginTop: 2,
    lineHeight: 15,
  },
  insightsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  insightCard: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  insightTitle: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  insightSubject: {
    fontSize: 14,
    fontWeight: '800',
    marginVertical: 2,
  },
  insightRate: {
    fontSize: 11,
    fontWeight: '700',
  },
  analyticsCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  chartTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  analyticsTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  chartSub: {
    fontSize: 11,
  },
  barsContainer: {
    gap: 10,
  },
  barItem: {
    gap: 4,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barSubjectName: {
    fontSize: 12,
    fontWeight: '700',
  },
  barPercentText: {
    fontSize: 12,
    fontWeight: '800',
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalDialog: {
    width: '100%',
    borderRadius: 20,
    padding: 20,
  },
  dialogTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
    marginTop: 8,
  },
  textInput: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

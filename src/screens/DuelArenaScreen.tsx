import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { COLORS } from '../constants/theme';
import { QUESTIONS_DATA } from '../data/questionsData';
import { pickBotForRating } from '../data/duelBots';
import { DuelOpponent, Question } from '../types';
import { Ionicons } from '@expo/vector-icons';

type DuelPhase = 'lobby' | 'searching' | 'matched' | 'in_game' | 'round_result' | 'game_over';

const TOTAL_ROUNDS = 5;
const ROUND_TIME_LIMIT = 20;

export const DuelArenaScreen: React.FC = () => {
  const { userStats, recordDuelResult, recordQuestionAnswer } = useApp();

  const [phase, setPhase] = useState<DuelPhase>('lobby');
  const [opponent, setOpponent] = useState<DuelOpponent | null>(null);
  const [duelQuestions, setDuelQuestions] = useState<Question[]>([]);
  const [currentRound, setCurrentRound] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(ROUND_TIME_LIMIT);

  const [userScore, setUserScore] = useState<number>(0);
  const [opponentScore, setOpponentScore] = useState<number>(0);

  const [userSelectedOption, setUserSelectedOption] = useState<string | null>(null);
  const [opponentAnswered, setOpponentAnswered] = useState<boolean>(false);
  const [opponentSelectedOption, setOpponentSelectedOption] = useState<string | null>(null);

  const [roundUserDelta, setRoundUserDelta] = useState<number>(0);
  const [roundOpponentDelta, setRoundOpponentDelta] = useState<number>(0);
  const [showReviewQuestions, setShowReviewQuestions] = useState<boolean>(false);


  // Animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const timerRef = useRef<any>(null);

  // Random Matchmaking
  const startRandomMatchmaking = () => {
    setPhase('searching');
    setUserScore(0);
    setOpponentScore(0);
    setCurrentRound(0);

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    setTimeout(() => {
      setupMatch(pickBotForRating(userStats.ratingPoints));
    }, 1200);
  };

  const setupMatch = (chosenOpponent: DuelOpponent) => {
    setOpponent(chosenOpponent);
    setShowReviewQuestions(false);
    const shuffled = [...QUESTIONS_DATA].sort(() => 0.5 - Math.random());
    setDuelQuestions(shuffled.slice(0, TOTAL_ROUNDS));

    setPhase('matched');

    setTimeout(() => {
      startRound(0, shuffled.slice(0, TOTAL_ROUNDS), chosenOpponent);
    }, 2000);
  };

  const startRound = (roundIdx: number, questions: Question[], currentOpp: DuelOpponent) => {
    setCurrentRound(roundIdx);
    setTimeLeft(ROUND_TIME_LIMIT);
    setUserSelectedOption(null);
    setOpponentAnswered(false);
    setOpponentSelectedOption(null);
    setRoundUserDelta(0);
    setRoundOpponentDelta(0);
    setPhase('in_game');

    const opponentReactionTime = Math.min(
      ROUND_TIME_LIMIT - 3,
      Math.max(3, currentOpp.reactionSpeed + (Math.random() * 3 - 1.5))
    );

    const willOpponentBeCorrect = Math.random() < currentOpp.accuracyRate;
    const currentQ = questions[roundIdx];

    setTimeout(() => {
      setOpponentAnswered(true);
      if (willOpponentBeCorrect) {
        setOpponentSelectedOption(currentQ.correctOptionId);
      } else {
        const wrongOpts = currentQ.options
          .filter(o => o.id !== currentQ.correctOptionId)
          .map(o => o.id);
        const randomWrong = wrongOpts[Math.floor(Math.random() * wrongOpts.length)];
        setOpponentSelectedOption(randomWrong);
      }
    }, opponentReactionTime * 1000);
  };

  // Timer effect
  useEffect(() => {
    if (phase === 'in_game' && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (phase === 'in_game' && timeLeft === 0) {
      handleTimeUp();
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [phase, timeLeft]);

  const handleSelectOption = (optionId: string) => {
    if (userSelectedOption !== null) return;
    setUserSelectedOption(optionId);

    const currentQ = duelQuestions[currentRound];
    const isCorrect = optionId === currentQ.correctOptionId;

    const points = isCorrect ? 100 + timeLeft * 3 : 0;
    setRoundUserDelta(points);
    setUserScore(prev => prev + points);
    recordQuestionAnswer(currentQ.id, isCorrect);

    setTimeout(() => {
      finalizeRound(points, optionId);
    }, 1200);
  };

  const handleTimeUp = () => {
    if (userSelectedOption === null) {
      setUserSelectedOption('GECİKTİ');
      setRoundUserDelta(0);
      finalizeRound(0, 'GECİKTİ');
    }
  };

  const finalizeRound = (userPts: number, userOpt: string) => {
    const currentQ = duelQuestions[currentRound];
    const willOpponentBeCorrect = opponentSelectedOption === currentQ.correctOptionId;
    const oppPts = willOpponentBeCorrect ? 100 + Math.floor(Math.random() * 40) : 0;

    setRoundOpponentDelta(oppPts);
    setOpponentScore(prev => prev + oppPts);
    setPhase('round_result');

    setTimeout(() => {
      if (currentRound + 1 < TOTAL_ROUNDS) {
        startRound(currentRound + 1, duelQuestions, opponent!);
      } else {
        setPhase('game_over');
        const finalUserScore = userScore + userPts;
        const finalOppScore = opponentScore + oppPts;
        const won = finalUserScore >= finalOppScore;
        const rpDelta = won ? 25 : -12;
        recordDuelResult(won, rpDelta);
      }
    }, 3000);
  };

  const currentQ = duelQuestions[currentRound];

  return (
    <View style={styles.container}>
      {/* 1. LOBBY */}
      {phase === 'lobby' && (
        <ScrollView contentContainerStyle={styles.lobbyScroll} showsVerticalScrollIndicator={false}>
          {/* TAB 1: RANDOM DUEL */}
          {(
            <View>
              <View style={styles.arenaHeaderCard}>
                <View style={styles.arenaBadge}>
                  <Text style={styles.arenaBadgeText}>⚔️ TUS ARENASI</Text>
                </View>
                <Text style={styles.arenaTitle}>Yapay Rakip Düellosu</Text>
                <Text style={styles.arenaDescription}>
                  Ligine uygun zorlukta bir yapay rakibe (bot) karşı yarış. Aynı 5 soru, 20'şer saniye. Hızlı olan daha çok puan alır!
                </Text>
              </View>

              {/* Start Match Button */}
              <TouchableOpacity
                style={styles.findMatchBtn}
                onPress={startRandomMatchmaking}
                activeOpacity={0.85}
              >
                <Ionicons name="flash" size={24} color="#FFFFFF" />
                <Text style={styles.findMatchBtnText}>DÜELLOYU BAŞLAT</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* User Status Card */}
          <View style={styles.userStatusBox}>
            <Text style={styles.userStatusTitle}>Senin Arena Profilin</Text>
            <View style={styles.userStatusRow}>
              <View>
                <Text style={styles.userStatusName}>{userStats.name}</Text>
                <Text style={styles.userStatusSub}>{userStats.league}</Text>
              </View>
              <View style={styles.rpPill}>
                <Ionicons name="trophy" size={16} color="#F8C181" />
                <Text style={styles.rpPillText}>{userStats.ratingPoints} RP</Text>
              </View>
            </View>
            <View style={styles.duelStatsSummary}>
              <Text style={styles.duelStatsText}>
                🎮 Oynanan: {userStats.duelsPlayed}  |  🏆 Galibiyet: {userStats.duelsWon}  |  🔥 Oran: %
                {userStats.duelsPlayed > 0 ? Math.round((userStats.duelsWon / userStats.duelsPlayed) * 100) : 0}
              </Text>
            </View>
          </View>
        </ScrollView>
      )}

      {/* 2. SEARCHING / MATCHMAKING */}
      {phase === 'searching' && (
        <View style={styles.centerContainer}>
          <Animated.View style={[styles.radarCircle, { transform: [{ scale: pulseAnim }] }]}>
            <Ionicons name="search" size={44} color={COLORS.primaryLight} />
          </Animated.View>
          <Text style={styles.searchingTitle}>Yapay Rakip Hazırlanıyor...</Text>
          <Text style={styles.searchingSubtitle}>
            Ligine uygun zorlukta bir bot seçiliyor.
          </Text>
          <ActivityIndicator size="small" color={COLORS.primaryLight} style={{ marginTop: 20 }} />
        </View>
      )}

      {/* 3. MATCHED (VS SCREEN) */}
      {phase === 'matched' && opponent && (
        <View style={styles.centerContainer}>
          <Text style={styles.matchFoundText}>⚡ RAKİBİN HAZIR</Text>

          <View style={styles.vsContainer}>
            <View style={styles.playerCard}>
              <Text style={styles.avatarEmoji}>👨‍⚕️</Text>
              <Text style={styles.playerName}>{userStats.name}</Text>
              <Text style={styles.playerUniv}>Sen</Text>
              <Text style={styles.playerRp}>{userStats.ratingPoints} RP</Text>
            </View>

            <View style={styles.vsBadge}>
              <Text style={styles.vsText}>VS</Text>
            </View>

            <View style={styles.playerCard}>
              <Text style={styles.avatarEmoji}>{opponent.avatar}</Text>
              <Text style={styles.playerName}>{opponent.name}</Text>
              <Text style={styles.playerUniv}>Yapay rakip • {opponent.university}</Text>
              <Text style={styles.playerRp}>{opponent.rating} RP</Text>
            </View>
          </View>

          <Text style={styles.countdownAlert}>Düello başlıyor...</Text>
        </View>
      )}

      {/* 4. IN GAME & ROUND RESULT */}
      {(phase === 'in_game' || phase === 'round_result') && currentQ && (
        <View style={styles.gameContainer}>
          <View style={styles.scoreboard}>
            <View style={styles.scorePlayer}>
              <Text style={styles.scoreName}>{userStats.name}</Text>
              <Text style={styles.scorePoints}>{userScore}</Text>
            </View>

            <View style={styles.timerCenter}>
              <Text style={styles.roundLabel}>Soru {currentRound + 1} / {TOTAL_ROUNDS}</Text>
              <View style={[styles.timerCircle, timeLeft <= 5 && styles.timerUrgent]}>
                <Text style={[styles.timerNumber, timeLeft <= 5 && styles.timerTextUrgent]}>
                  {timeLeft}
                </Text>
              </View>
            </View>

            <View style={[styles.scorePlayer, { alignItems: 'flex-end' }]}>
              <Text style={styles.scoreName}>{opponent?.name.split(' ')[0]}</Text>
              <Text style={styles.scorePoints}>{opponentScore}</Text>
              {opponentAnswered && (
                <Text style={styles.oppAnsweredBadge}>✓ Cevapladı</Text>
              )}
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.questionScroll}>
            <View style={styles.activeQuestionCard}>
              <View style={styles.qSubjectTag}>
                <Text style={styles.qSubjectText}>{currentQ.subjectName}</Text>
              </View>

              {currentQ.clinicalVignette && (
                <View style={styles.vignetteSmall}>
                  <Text style={styles.vignetteSmallText}>{currentQ.clinicalVignette}</Text>
                </View>
              )}

              <Text style={styles.activeQuestionText}>{currentQ.questionText}</Text>

              <View style={styles.activeOptionsList}>
                {currentQ.options.map(opt => {
                  const isSelected = userSelectedOption === opt.id;
                  const isCorrect = opt.id === currentQ.correctOptionId;

                  let optBg = styles.optLobby;
                  if (phase === 'round_result') {
                    if (isCorrect) optBg = styles.optCorrect;
                    else if (isSelected) optBg = styles.optWrong;
                  } else if (isSelected) {
                    optBg = styles.optChosen;
                  }

                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.activeOptionBtn, optBg]}
                      onPress={() => handleSelectOption(opt.id)}
                      disabled={userSelectedOption !== null || phase === 'round_result'}
                      activeOpacity={0.8}
                    >
                      <View style={styles.optLetterBox}>
                        <Text style={styles.optLetter}>{opt.id}</Text>
                      </View>
                      <Text style={styles.optContentText}>{opt.text}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {phase === 'round_result' && (
              <View style={styles.roundResultBanner}>
                <View style={styles.resultFeedbackRow}>
                  <Text style={styles.resultFeedbackText}>
                    {userSelectedOption === currentQ.correctOptionId
                      ? `🎯 Doğru! +${roundUserDelta} Puan`
                      : '❌ Yanlış cevap!'}
                  </Text>
                  <Text style={styles.oppResultText}>
                    Rakip: {opponentSelectedOption === currentQ.correctOptionId ? `+${roundOpponentDelta} Puan` : 'Yanlış'}
                  </Text>
                </View>
                <Text style={styles.explanationQuick}>{currentQ.explanation}</Text>
              </View>
            )}
          </ScrollView>
        </View>
      )}

      {/* 5. GAME OVER */}
      {phase === 'game_over' && (
        <ScrollView contentContainerStyle={styles.centerContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.gameOverCard}>
            <Text style={styles.resultEmoji}>
              {userScore >= opponentScore ? '🏆' : '💔'}
            </Text>
            <Text style={styles.resultMainTitle}>
              {userScore >= opponentScore ? 'TEBRİKLER, KAZANDIN!' : 'DÜELLOYU KAYBETTİN'}
            </Text>

            <View style={styles.finalScoreRow}>
              <View style={styles.finalScoreCol}>
                <Text style={styles.finalScoreName}>Sen</Text>
                <Text style={styles.finalScoreVal}>{userScore}</Text>
              </View>
              <Text style={styles.finalScoreSep}>-</Text>
              <View style={styles.finalScoreCol}>
                <Text style={styles.finalScoreName}>{opponent?.name.split(' ')[0]}</Text>
                <Text style={styles.finalScoreVal}>{opponentScore}</Text>
              </View>
            </View>

            <View style={[styles.rpAwardBox, userScore >= opponentScore ? styles.rpGreen : styles.rpRed]}>
              <Text style={styles.rpAwardText}>
                {userScore >= opponentScore ? '+25 RP Kazandın!' : '-12 RP'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.playAgainBtn}
              onPress={() => setPhase('lobby')}
              activeOpacity={0.8}
            >
              <Text style={styles.playAgainBtnText}>Yeni Düello Başlat</Text>
            </TouchableOpacity>

            {/* Review Duel Questions Button */}
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 12,
                marginTop: 10,
                backgroundColor: 'rgba(66,142,240,0.14)',
                borderRadius: 14,
                width: '100%',
              }}
              onPress={() => setShowReviewQuestions(!showReviewQuestions)}
            >
              <Ionicons name={showReviewQuestions ? 'eye-off-outline' : 'book-outline'} size={16} color={COLORS.primary} />
              <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.primary }}>
                {showReviewQuestions ? 'Çözümleri Gizle' : 'Soruları ve Açıklamaları İncele (5 Soru)'}
              </Text>
            </TouchableOpacity>

            {/* Questions Detailed Review List */}
            {showReviewQuestions && (
              <View style={{ width: '100%', marginTop: 14, gap: 10 }}>
                {duelQuestions.map((q, idx) => (
                  <View key={q.id} style={{ backgroundColor: 'rgba(66,153,240,0.14)', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: 'rgba(66,141,240,0.35)', alignItems: 'flex-start' }}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.primaryLight }}>Soru {idx + 1} • {q.subjectName}</Text>
                    {q.clinicalVignette && (
                      <Text style={{ fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic', marginVertical: 4 }}>{q.clinicalVignette}</Text>
                    )}
                    <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.primaryDark, marginVertical: 4 }}>{q.questionText}</Text>
                    <Text style={{ fontSize: 12, color: COLORS.accent, fontWeight: '800', marginBottom: 4 }}>
                      Doğru Cevap: {q.correctOptionId} - {q.options.find(o => o.id === q.correctOptionId)?.text}
                    </Text>
                    <Text style={{ fontSize: 11, color: COLORS.textSecondary, lineHeight: 16 }}>{q.explanation}</Text>
                    {q.highYieldTip && (
                      <Text style={{ fontSize: 11, color: '#F8C181', fontWeight: '700', marginTop: 6 }}>⚡ Altın Spot: {q.highYieldTip}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  lobbyScroll: {
    padding: 16,
    paddingBottom: 40,
  },
  lobbyNavContainer: {
    flexDirection: 'row',
    backgroundColor: '#0F1629',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  lobbyNavBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: 'rgba(66,153,240,0.14)',
  },
  lobbyNavBtnActive: {
    backgroundColor: '#1E3A8A',
  },
  lobbyNavBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  lobbyNavBtnTextActive: {
    color: '#FFFFFF',
  },
  arenaHeaderCard: {
    backgroundColor: '#1E3A8A',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  arenaBadge: {
    backgroundColor: '#3B82F6',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  arenaBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '800',
  },
  arenaTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  arenaDescription: {
    fontSize: 13,
    color: '#BFDBFE',
    lineHeight: 18,
  },
  findMatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  findMatchBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  friendHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  friendSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  friendSectionSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  addFriendTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addFriendTopBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  friendsList: {
    gap: 10,
    marginBottom: 16,
  },
  emptyFriendsCard: {
    backgroundColor: '#0F1629',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyFriendsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginTop: 10,
  },
  emptyFriendsSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F1629',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  friendAvatarBox: {
    position: 'relative',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(66,142,240,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  friendAvatarEmoji: {
    fontSize: 22,
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  statusOnline: {
    backgroundColor: COLORS.accent,
  },
  statusOffline: {
    backgroundColor: COLORS.textMuted,
  },
  friendInfoCol: {
    flex: 1,
  },
  friendNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  friendNameText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  customPill: {
    backgroundColor: 'rgba(240,205,66,0.14)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  customPillText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#F8AE81',
  },
  friendUnivText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  friendBranchText: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  friendRpText: {
    fontWeight: '800',
    color: COLORS.accentGold,
  },
  friendActionsCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  challengeFriendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  challengeFriendText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '800',
  },
  deleteFriendBtn: {
    padding: 4,
  },
  roomBox: {
    backgroundColor: '#0F1629',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  roomBoxTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  roomBoxSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 17,
  },
  myCodeBadge: {
    backgroundColor: 'rgba(66,142,240,0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(66,148,240,0.35)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  myCodeText: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 2,
  },
  copyCodeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  copyCodeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  roomInput: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primaryDark,
    textAlign: 'center',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  joinRoomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 12,
    borderRadius: 12,
  },
  joinRoomBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  userStatusBox: {
    backgroundColor: '#0F1629',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 10,
    marginBottom: 16,
  },
  userStatusTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  userStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  userStatusName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  userStatusSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  rpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(240,205,66,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  rpPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F8AE81',
  },
  duelStatsSummary: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(66,153,240,0.35)',
    paddingTop: 8,
  },
  duelStatsText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  radarCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(66,142,240,0.14)',
    borderWidth: 2,
    borderColor: 'rgba(66,148,240,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  searchingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginBottom: 6,
  },
  searchingSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  matchFoundText: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 24,
    letterSpacing: 0.5,
  },
  vsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 24,
  },
  playerCard: {
    width: 120,
    backgroundColor: '#0F1629',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarEmoji: {
    fontSize: 36,
    marginBottom: 6,
  },
  playerName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
    textAlign: 'center',
  },
  playerUniv: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginVertical: 2,
  },
  playerRp: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.accentGold,
  },
  vsBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 14,
  },
  countdownAlert: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  gameContainer: {
    flex: 1,
  },
  scoreboard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0F1629',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  scorePlayer: {
    width: 100,
  },
  scoreName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  scorePoints: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  oppAnsweredBadge: {
    fontSize: 10,
    color: COLORS.accent,
    fontWeight: '700',
  },
  timerCenter: {
    alignItems: 'center',
  },
  roundLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  timerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(66,142,240,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.primaryLight,
  },
  timerUrgent: {
    borderColor: COLORS.danger,
    backgroundColor: 'rgba(240,66,66,0.14)',
  },
  timerNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  timerTextUrgent: {
    color: COLORS.danger,
  },
  questionScroll: {
    flex: 1,
    padding: 16,
  },
  activeQuestionCard: {
    backgroundColor: '#0F1629',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  qSubjectTag: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 10,
  },
  qSubjectText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  vignetteSmall: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    padding: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primaryLight,
    marginBottom: 10,
  },
  vignetteSmallText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  activeQuestionText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primaryDark,
    lineHeight: 22,
    marginBottom: 16,
  },
  activeOptionsList: {
    gap: 8,
  },
  activeOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  optLobby: {
    backgroundColor: '#0F1629',
    borderColor: 'rgba(66,141,240,0.35)',
  },
  optChosen: {
    backgroundColor: 'rgba(66,142,240,0.14)',
    borderColor: COLORS.primaryLight,
  },
  optCorrect: {
    backgroundColor: 'rgba(66,240,158,0.14)',
    borderColor: COLORS.accent,
  },
  optWrong: {
    backgroundColor: 'rgba(240,66,66,0.14)',
    borderColor: COLORS.danger,
  },
  optLetterBox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(66,153,240,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  optLetter: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  optContentText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textPrimary,
    flex: 1,
  },
  roundResultBanner: {
    backgroundColor: '#0F1629',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  resultFeedbackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  resultFeedbackText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  oppResultText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  explanationQuick: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  gameOverCard: {
    width: '100%',
    backgroundColor: '#0F1629',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resultEmoji: {
    fontSize: 54,
    marginBottom: 10,
  },
  resultMainTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.primaryDark,
    marginBottom: 16,
  },
  finalScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 16,
  },
  finalScoreCol: {
    alignItems: 'center',
  },
  finalScoreName: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  finalScoreVal: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  finalScoreSep: {
    fontSize: 24,
    color: COLORS.textMuted,
  },
  rpAwardBox: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 24,
  },
  rpGreen: {
    backgroundColor: 'rgba(66,240,158,0.14)',
  },
  rpRed: {
    backgroundColor: 'rgba(240,66,66,0.14)',
  },
  rpAwardText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  playAgainBtn: {
    width: '100%',
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  playAgainBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
});

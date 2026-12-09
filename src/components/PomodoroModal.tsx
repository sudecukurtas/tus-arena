import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  Vibration,
} from 'react-native';
import { COLORS } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { Ionicons } from '@expo/vector-icons';

interface PomodoroModalProps {
  visible: boolean;
  onClose: () => void;
}

type TimerMode = 25 | 50; // 25 min or 50 min study session

export const PomodoroModal: React.FC<PomodoroModalProps> = ({ visible, onClose }) => {
  const { addStudyMinutes, userStats } = useApp();

  const [sessionDuration, setSessionDuration] = useState<TimerMode>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isBreak, setIsBreak] = useState<boolean>(false);
  const [completedSessions, setCompletedSessions] = useState<number>(0);

  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (visible && !isActive && !isBreak) {
      setSecondsLeft(sessionDuration * 60);
    }
  }, [sessionDuration, visible]);

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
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
  }, [isActive, isBreak]);

  const handleTimerComplete = () => {
    setIsActive(false);
    if (!isBreak) {
      // Completed a study session
      const minutesCompleted = sessionDuration;
      addStudyMinutes(minutesCompleted);
      setCompletedSessions((prev) => prev + 1);
      setIsBreak(true);
      setSecondsLeft(sessionDuration === 25 ? 5 * 60 : 10 * 60);
      try {
        Vibration.vibrate([0, 500, 200, 500]);
      } catch (e) {}
    } else {
      // Break finished
      setIsBreak(false);
      setSecondsLeft(sessionDuration * 60);
    }
  };

  const toggleTimer = () => {
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setIsBreak(false);
    setSecondsLeft(sessionDuration * 60);
  };

  const selectDuration = (duration: TimerMode) => {
    if (isActive) return;
    setSessionDuration(duration);
    setIsBreak(false);
    setSecondsLeft(duration * 60);
  };

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const totalTime = isBreak ? (sessionDuration === 25 ? 5 * 60 : 10 * 60) : sessionDuration * 60;
  const progressPercent = Math.min(100, Math.round(((totalTime - secondsLeft) / totalTime) * 100));

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>⏱️ TUSiyer Odaklanma & Pomodoro</Text>
              <Text style={styles.subtitle}>Derin çalışma blokları ile verimini maksimuma çıkar</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Mode Selector */}
          <View style={styles.modeRow}>
            <TouchableOpacity
              style={[styles.modeBtn, sessionDuration === 25 && styles.modeBtnActive]}
              onPress={() => selectDuration(25)}
              disabled={isActive}
            >
              <Text style={[styles.modeBtnText, sessionDuration === 25 && styles.modeBtnTextActive]}>
                🎯 25 Dk (Standart)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, sessionDuration === 50 && styles.modeBtnActive]}
              onPress={() => selectDuration(50)}
              disabled={isActive}
            >
              <Text style={[styles.modeBtnText, sessionDuration === 50 && styles.modeBtnTextActive]}>
                🚀 50 Dk (TUS Etüdü)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Status Badge */}
          <View style={[styles.statusBadge, isBreak ? styles.statusBreak : styles.statusStudy]}>
            <Ionicons
              name={isBreak ? 'cafe' : 'book'}
              size={16}
              color={isBreak ? '#D97706' : COLORS.primaryLight}
            />
            <Text style={[styles.statusText, isBreak ? styles.statusBreakText : styles.statusStudyText]}>
              {isBreak ? '☕ MOLA ZAMANI - Zihnini Dinlendir' : '📚 TUS ÇALIŞMA BLOKU - Tam Odak'}
            </Text>
          </View>

          {/* Main Timer Display */}
          <View style={styles.timerCenterBox}>
            <View style={styles.circleOuter}>
              <Text style={styles.timerNumbers}>{timeFormatted}</Text>
              <Text style={styles.progressText}>%{progressPercent} Tamamlandı</Text>
            </View>
          </View>

          {/* Controls */}
          <View style={styles.controlsRow}>
            <TouchableOpacity style={styles.resetBtn} onPress={resetTimer}>
              <Ionicons name="refresh" size={20} color={COLORS.textSecondary} />
              <Text style={styles.resetBtnText}>Sıfırla</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.playBtn, isActive ? styles.pauseBtn : styles.startBtn]}
              onPress={toggleTimer}
              activeOpacity={0.85}
            >
              <Ionicons name={isActive ? 'pause' : 'play'} size={24} color="#FFFFFF" />
              <Text style={styles.playBtnText}>{isActive ? 'DURAKLAT' : 'BAŞLAT'}</Text>
            </TouchableOpacity>
          </View>

          {/* Total Study Stats Footer */}
          <View style={styles.statsFooter}>
            <View style={styles.statCol}>
              <Text style={styles.statVal}>{userStats.totalStudyMinutes || 0} Dk</Text>
              <Text style={styles.statSub}>Toplam Odaklanma</Text>
            </View>
            <View style={styles.statDiv} />
            <View style={styles.statCol}>
              <Text style={styles.statVal}>{completedSessions}</Text>
              <Text style={styles.statSub}>Bugünkü Oturum</Text>
            </View>
            <View style={styles.statDiv} />
            <View style={styles.statCol}>
              <Text style={styles.statVal}>{userStats.streakDays} Gün</Text>
              <Text style={styles.statSub}>Günlük Seri 🔥</Text>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: '#0F1629',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 20,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 14,
    padding: 4,
    gap: 6,
    width: '100%',
    marginBottom: 14,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  modeBtnActive: {
    backgroundColor: '#0F1629',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modeBtnTextActive: {
    color: COLORS.primaryDark,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
  },
  statusStudy: {
    backgroundColor: 'rgba(66,142,240,0.14)',
  },
  statusBreak: {
    backgroundColor: 'rgba(240,205,66,0.14)',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  statusStudyText: {
    color: COLORS.primary,
  },
  statusBreakText: {
    color: '#F8AE81',
  },
  timerCenterBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  circleOuter: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 6,
    borderColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerNumbers: {
    fontSize: 44,
    fontWeight: '900',
    color: COLORS.primaryDark,
    letterSpacing: 2,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    marginBottom: 20,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 18,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 14,
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  playBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  startBtn: {
    backgroundColor: '#2563EB',
  },
  pauseBtn: {
    backgroundColor: '#D97706',
  },
  playBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  statsFooter: {
    flexDirection: 'row',
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 14,
    padding: 12,
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statDiv: {
    width: 1,
    backgroundColor: 'rgba(66,141,240,0.14)',
  },
  statVal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  statSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});

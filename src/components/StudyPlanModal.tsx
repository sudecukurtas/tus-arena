import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { DailyGoals } from '../types';
import { buildStudyPlan, parseTrDate, formatTrDate } from '../utils/plan';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const GOAL_ROWS: { key: keyof DailyGoals; label: string; icon: string; step: number; min: number; max: number; unit: string }[] = [
  { key: 'questions', label: 'Günlük soru', icon: 'help-circle', step: 5, min: 5, max: 300, unit: 'soru' },
  { key: 'cards', label: 'Günlük kart tekrarı', icon: 'albums', step: 5, min: 5, max: 200, unit: 'kart' },
  { key: 'minutes', label: 'Günlük odak süresi', icon: 'timer', step: 25, min: 25, max: 600, unit: 'dk' },
];

export const StudyPlanModal: React.FC<Props> = ({ visible, onClose }) => {
  const { theme, userStats, setExamDate, setDailyGoals } = useApp();
  const [dateText, setDateText] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [goals, setGoals] = useState<DailyGoals>(userStats.dailyGoals);

  useEffect(() => {
    if (visible) {
      setDateText(userStats.examDate ? formatTrDate(userStats.examDate) : '');
      setDateError(null);
      setGoals(userStats.dailyGoals);
    }
  }, [visible]);

  // Önizleme: girilen tarih ve hedeflerle plan nasıl görünür
  const parsed = parseTrDate(dateText);
  const preview = buildStudyPlan({ ...userStats, examDate: parsed || undefined, dailyGoals: goals });

  const bump = (key: keyof DailyGoals, dir: 1 | -1) => {
    const row = GOAL_ROWS.find(r => r.key === key)!;
    setGoals(g => ({ ...g, [key]: Math.min(row.max, Math.max(row.min, g[key] + dir * row.step)) }));
  };

  const save = () => {
    if (dateText.trim() && !parsed) {
      setDateError('Tarihi GG.AA.YYYY biçiminde yaz (örn. 21.03.2027).');
      return;
    }
    setExamDate(parsed || undefined);
    setDailyGoals(goals);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <View style={styles.head}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>🗓️ Çalışma Planı</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Gireceğin TUS'un tarihi</Text>
            <TextInput
              style={[styles.input, { color: theme.textPrimary, borderColor: dateError ? theme.danger : theme.border, backgroundColor: theme.surface2 }]}
              value={dateText}
              onChangeText={t => {
                setDateText(t);
                setDateError(null);
              }}
              placeholder="GG.AA.YYYY"
              placeholderTextColor={theme.textMuted}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
            <Text style={[styles.hint, { color: dateError ? theme.danger : theme.textMuted }]}>
              {dateError || 'Kesin tarihi ÖSYM sınav takviminden kontrol et. Boş bırakırsan plan kapanır.'}
            </Text>

            <Text style={[styles.label, { color: theme.textSecondary, marginTop: 14 }]}>Günlük hedefler</Text>
            {GOAL_ROWS.map(r => (
              <View key={r.key} style={[styles.goalRow, { borderColor: theme.border }]}>
                <Ionicons name={r.icon as any} size={18} color={theme.primary} />
                <Text style={[styles.goalLabel, { color: theme.textPrimary }]}>{r.label}</Text>
                <TouchableOpacity onPress={() => bump(r.key, -1)} style={[styles.stepBtn, { backgroundColor: theme.surface2 }]}>
                  <Ionicons name="remove" size={16} color={theme.textPrimary} />
                </TouchableOpacity>
                <Text style={[styles.goalVal, { color: theme.textPrimary }]}>
                  {goals[r.key]} {r.unit}
                </Text>
                <TouchableOpacity onPress={() => bump(r.key, 1)} style={[styles.stepBtn, { backgroundColor: theme.surface2 }]}>
                  <Ionicons name="add" size={16} color={theme.textPrimary} />
                </TouchableOpacity>
              </View>
            ))}

            {preview && preview.phase !== 'bitti' && preview.neededPerDay > 0 && (
              <View style={[styles.suggest, { borderColor: theme.accent + '55' }]}>
                <Text style={[styles.suggestText, { color: theme.textPrimary }]}>
                  Bankada çözmediğin {preview.unsolved} soru var. Sınavdan 2 hafta önce bitirmek için günde
                  <Text style={{ color: theme.accent, fontWeight: '900' }}> {preview.neededPerDay} yeni soru</Text> gerekir
                  (tekrarlar hariç).
                </Text>
                {preview.neededPerDay > goals.questions && (
                  <TouchableOpacity
                    onPress={() => setGoals(g => ({ ...g, questions: Math.min(300, Math.ceil(preview.neededPerDay / 5) * 5) }))}
                    style={[styles.suggestBtn, { backgroundColor: theme.accent }]}
                  >
                    <Text style={styles.suggestBtnText}>Soru hedefini buna göre ayarla</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </ScrollView>

          <TouchableOpacity onPress={save} style={[styles.saveBtn, { backgroundColor: theme.primary }]}>
            <Text style={styles.saveText}>Kaydet</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 18 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '900' },
  label: { fontSize: 12, fontWeight: '800', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 44, fontSize: 15, fontWeight: '700' },
  hint: { fontSize: 11, marginTop: 5 },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  goalLabel: { flex: 1, fontSize: 13, fontWeight: '700' },
  stepBtn: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  goalVal: { minWidth: 64, textAlign: 'center', fontSize: 13, fontWeight: '900', fontVariant: ['tabular-nums'] },
  suggest: { borderWidth: 1, borderRadius: 14, padding: 12, marginTop: 14, backgroundColor: 'rgba(34,227,160,0.06)' },
  suggestText: { fontSize: 12, lineHeight: 18 },
  suggestBtn: { marginTop: 10, borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  suggestBtnText: { fontSize: 12, fontWeight: '900', color: '#06101F' },
  saveBtn: { marginTop: 14, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  saveText: { color: '#FFF', fontSize: 15, fontWeight: '900' },
});

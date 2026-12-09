import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { COLORS } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { Ionicons } from '@expo/vector-icons';

interface TusCalculatorModalProps {
  visible: boolean;
  onClose: () => void;
}

export const TusCalculatorModal: React.FC<TusCalculatorModalProps> = ({ visible, onClose }) => {
  const { userStats } = useApp();

  // Temel Tıp (100 soru)
  const [temelDogru, setTemelDogru] = useState('68');
  const [temelYanlis, setTemelYanlis] = useState('24');

  // Klinik Tıp (100 soru)
  const [klinikDogru, setKlinikDogru] = useState('72');
  const [klinikYanlis, setKlinikYanlis] = useState('20');

  // Calculate Nets
  const parseNum = (v: string) => {
    const n = parseFloat(v);
    return isNaN(n) ? 0 : Math.max(0, n);
  };

  const tDogru = parseNum(temelDogru);
  const tYanlis = parseNum(temelYanlis);
  const temelNet = Math.max(0, Number((tDogru - tYanlis / 4).toFixed(2)));

  const kDogru = parseNum(klinikDogru);
  const kYanlis = parseNum(klinikYanlis);
  const klinikNet = Math.max(0, Number((kDogru - kYanlis / 4).toFixed(2)));

  const toplamNet = Number((temelNet + klinikNet).toFixed(2));

  // Yaklaşık puan tahmini. Resmi ÖSYM hesabı DEĞİLDİR: gerçek TUS puanı o dönemki
  // tüm adayların ortalama ve standart sapmasına göre hesaplanır, sabit katsayıyla bulunamaz.
  // Temel puanda temel netin, klinik puanda klinik netin ağırlığı daha yüksektir.
  const hesaplananTTP = Number((38 + temelNet * 0.32 + klinikNet * 0.14).toFixed(2));
  const hesaplananKTP = Number((38 + temelNet * 0.14 + klinikNet * 0.32).toFixed(2));

  const targetScore = userStats.targetScore || 70.0;
  const targetDiff = Number((hesaplananKTP - targetScore).toFixed(1));

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>🧮 TUS Puan & Net Hesaplayıcı</Text>
              <Text style={styles.subtitle}>Netlerine göre yaklaşık puan tahmini (resmi hesap değildir)</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {/* Score Result Cards */}
            <View style={styles.resultBanner}>
              <View style={styles.resultCol}>
                <Text style={styles.scoreTitle}>KLİNİK TIP (KTP)</Text>
                <Text style={[styles.scoreValue, { color: COLORS.primaryLight }]}>{hesaplananKTP}</Text>
                <Text style={styles.scoreSub}>Uzmanlık Puanı</Text>
              </View>
              <View style={styles.resultDivider} />
              <View style={styles.resultCol}>
                <Text style={styles.scoreTitle}>TEMEL TIP (TTP)</Text>
                <Text style={[styles.scoreValue, { color: COLORS.accent }]}>{hesaplananTTP}</Text>
                <Text style={styles.scoreSub}>Temel Bilimler</Text>
              </View>
              <View style={styles.resultDivider} />
              <View style={styles.resultCol}>
                <Text style={styles.scoreTitle}>TOPLAM NET</Text>
                <Text style={[styles.scoreValue, { color: COLORS.accentGold }]}>{toplamNet}</Text>
                <Text style={styles.scoreSub}>/ 200 Soru</Text>
              </View>
            </View>

            {/* Target Comparison Bar */}
            <View style={[styles.targetBox, targetDiff >= 0 ? styles.targetBoxSuccess : styles.targetBoxPending]}>
              <Ionicons
                name={targetDiff >= 0 ? 'checkmark-circle' : 'trending-up'}
                size={22}
                color={targetDiff >= 0 ? COLORS.accent : COLORS.primaryLight}
              />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.targetTitle}>
                  Hedefin: {targetScore} Puan ({userStats.targetBranch || 'Uzmanlık'})
                </Text>
                <Text style={styles.targetSub}>
                  {targetDiff >= 0
                    ? `🎉 Harika! Hedef puanını +${targetDiff} puan ile aşıyorsun!`
                    : `🎯 Hedefine ulaşmak için yaklaşık ${Math.abs(Number((targetDiff / 0.4).toFixed(1)))} net daha gerekiyor.`}
                </Text>
              </View>
            </View>

            {/* Input Section: Temel Tıp */}
            <View style={styles.sectionBox}>
              <View style={styles.sectionHeader}>
                <Ionicons name="flask-outline" size={18} color={COLORS.primary} />
                <Text style={styles.sectionHeading}>Temel Tıp Bilimleri (100 Soru)</Text>
                <View style={styles.netBadge}>
                  <Text style={styles.netBadgeText}>Net: {temelNet}</Text>
                </View>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputCol}>
                  <Text style={styles.inputLabel}>Doğru Sayısı</Text>
                  <TextInput
                    style={styles.numInput}
                    keyboardType="numeric"
                    value={temelDogru}
                    onChangeText={setTemelDogru}
                    maxLength={3}
                  />
                </View>
                <View style={styles.inputCol}>
                  <Text style={styles.inputLabel}>Yanlış Sayısı</Text>
                  <TextInput
                    style={styles.numInput}
                    keyboardType="numeric"
                    value={temelYanlis}
                    onChangeText={setTemelYanlis}
                    maxLength={3}
                  />
                </View>
                <View style={styles.inputCol}>
                  <Text style={styles.inputLabel}>Boş Soru</Text>
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyVal}>
                      {Math.max(0, 100 - (tDogru + tYanlis))}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Input Section: Klinik Tıp */}
            <View style={styles.sectionBox}>
              <View style={styles.sectionHeader}>
                <Ionicons name="medkit-outline" size={18} color="#81F8D3" />
                <Text style={styles.sectionHeading}>Klinik Tıp Bilimleri (100 Soru)</Text>
                <View style={[styles.netBadge, { backgroundColor: 'rgba(66,240,158,0.14)' }]}>
                  <Text style={[styles.netBadgeText, { color: '#81F8D3' }]}>Net: {klinikNet}</Text>
                </View>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputCol}>
                  <Text style={styles.inputLabel}>Doğru Sayısı</Text>
                  <TextInput
                    style={styles.numInput}
                    keyboardType="numeric"
                    value={klinikDogru}
                    onChangeText={setKlinikDogru}
                    maxLength={3}
                  />
                </View>
                <View style={styles.inputCol}>
                  <Text style={styles.inputLabel}>Yanlış Sayısı</Text>
                  <TextInput
                    style={styles.numInput}
                    keyboardType="numeric"
                    value={klinikYanlis}
                    onChangeText={setKlinikYanlis}
                    maxLength={3}
                  />
                </View>
                <View style={styles.inputCol}>
                  <Text style={styles.inputLabel}>Boş Soru</Text>
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyVal}>
                      {Math.max(0, 100 - (kDogru + kYanlis))}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Rule Explanations */}
            <View style={styles.infoBox}>
              <Text style={styles.infoHeading}>💡 TUS Puanlama Kriterleri:</Text>
              <Text style={styles.infoText}>• Her 4 yanlış cevap 1 doğru cevabı götürür (Net = Doğru - Yanlış / 4).</Text>
              <Text style={styles.infoText}>• Klinik puanında Klinik Tıp netleri daha yüksek katsayıya sahiptir.</Text>
              <Text style={styles.infoText}>• Gerçek TUS puanı, o dönemki tüm adayların netlerine göre standartlaştırılır; buradaki sonuç yalnızca yaklaşık bir tahmindir.</Text>
            </View>
          </ScrollView>

          {/* Close button */}
          <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
            <Text style={styles.doneBtnText}>Tamam</Text>
          </TouchableOpacity>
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
    maxHeight: '90%',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  scroll: {
    paddingBottom: 20,
  },
  resultBanner: {
    flexDirection: 'row',
    backgroundColor: '#1E3A8A',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  resultCol: {
    flex: 1,
    alignItems: 'center',
  },
  resultDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  scoreTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#93C5FD',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  scoreValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  scoreSub: {
    fontSize: 10,
    color: '#BFDBFE',
    marginTop: 2,
  },
  targetBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  targetBoxSuccess: {
    backgroundColor: 'rgba(66,240,158,0.14)',
    borderColor: 'rgba(66,240,160,0.35)',
  },
  targetBoxPending: {
    backgroundColor: 'rgba(66,142,240,0.14)',
    borderColor: 'rgba(66,143,240,0.35)',
  },
  targetTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  targetSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  sectionBox: {
    backgroundColor: '#0F1629',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginLeft: 6,
    flex: 1,
  },
  netBadge: {
    backgroundColor: 'rgba(66,142,240,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  netBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  numInput: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
    textAlign: 'center',
  },
  emptyBox: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyVal: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textMuted,
  },
  infoBox: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  infoHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  infoText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
    marginBottom: 2,
  },
  doneBtn: {
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  doneBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
});

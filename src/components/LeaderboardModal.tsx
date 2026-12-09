import React from 'react';
import { StyleSheet, Text, View, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { useApp } from '../context/AppContext';
import { COLORS, LEAGUE_COLORS, LEAGUE_THRESHOLDS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface LeaderboardModalProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Lig basamakları: kullanıcının kendi RP'sine göre ilerleme yolu.
 * Çevrimiçi bir sıralama olmadığı için başka oyuncu listelenmez.
 */
export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ visible, onClose }) => {
  const { userStats } = useApp();
  const rp = userStats.ratingPoints;
  const winRate = userStats.duelsPlayed > 0 ? Math.round((userStats.duelsWon / userStats.duelsPlayed) * 100) : 0;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>🏆 Lig Basamakları</Text>
              <Text style={styles.modalSubtitle}>Yapay rakiplere karşı düello kazanarak RP topla</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.currentUserCard}>
            <Text style={styles.bigIcon}>{LEAGUE_COLORS[userStats.league]?.icon || '🩺'}</Text>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.currentUserName}>{userStats.league}</Text>
              <Text style={styles.currentUserSub}>
                {userStats.duelsPlayed} düello • {userStats.duelsWon} galibiyet • %{winRate}
              </Text>
            </View>
            <View style={styles.userRpBox}>
              <Text style={styles.userRpVal}>{rp}</Text>
              <Text style={styles.userRpUnit}>RP</Text>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollList}>
            {[...LEAGUE_THRESHOLDS].reverse().map((t, i, arr) => {
              const meta = LEAGUE_COLORS[t.league];
              const isCurrent = t.league === userStats.league;
              const reached = rp >= (t.min || 0);
              const nextMin = i > 0 ? arr[i - 1].min : undefined;
              return (
                <View
                  key={t.league}
                  style={[styles.tierRow, isCurrent && { borderColor: meta.glow, backgroundColor: meta.bg }]}
                >
                  <Text style={[styles.tierIcon, !reached && { opacity: 0.35 }]}>{meta.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.tierName, { color: reached ? meta.text : COLORS.textMuted }]}>{t.league}</Text>
                    <Text style={styles.tierRange}>
                      {t.min === 0 ? `${nextMin} RP altı` : nextMin ? `${t.min} – ${nextMin - 1} RP` : `${t.min}+ RP`}
                    </Text>
                  </View>
                  {isCurrent ? (
                    <Text style={[styles.tierBadge, { color: meta.text }]}>BURADASIN</Text>
                  ) : reached ? (
                    <Ionicons name="checkmark-circle" size={18} color={COLORS.accent} />
                  ) : (
                    <Text style={styles.tierNeed}>{t.min - rp} RP</Text>
                  )}
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.leaguesFooter}>
            <Text style={styles.footerInfoText}>
              🤖 Düello rakipleri yapay rakiplerdir (bot); zorlukları ligine göre artar. Galibiyet +25 RP, yenilgi −12 RP.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(7, 11, 22, 0.7)', justifyContent: 'flex-end' },
  content: {
    backgroundColor: COLORS.cardBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '80%',
    padding: 20,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: COLORS.textPrimary },
  modalSubtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  closeBtn: { padding: 6, backgroundColor: COLORS.surface2, borderRadius: 20 },
  currentUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface2,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  bigIcon: { fontSize: 30 },
  currentUserName: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  currentUserSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  userRpBox: { alignItems: 'flex-end' },
  userRpVal: { fontSize: 18, fontWeight: '900', color: COLORS.primaryLight },
  userRpUnit: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '600' },
  scrollList: { flex: 1 },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  tierIcon: { fontSize: 24 },
  tierName: { fontSize: 14, fontWeight: '800' },
  tierRange: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  tierBadge: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  tierNeed: { fontSize: 11, fontWeight: '800', color: COLORS.textMuted },
  leaguesFooter: { backgroundColor: COLORS.surface2, padding: 12, borderRadius: 12, marginTop: 10 },
  footerInfoText: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 17 },
});

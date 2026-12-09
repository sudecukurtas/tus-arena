import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { useApp } from '../context/AppContext';
import { LEAGUE_COLORS, glow } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface HeaderProps {
  title?: string;
  onOpenLeaderboard?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ title, onOpenLeaderboard }) => {
  const { userStats, theme, currentStreak } = useApp();
  const league = LEAGUE_COLORS[userStats.league] || LEAGUE_COLORS['Bronz İntörn'];
  const streakOn = currentStreak > 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
      <View style={styles.brand}>
        <View style={[styles.logo, { borderColor: theme.primary }, glow(theme.primary, 10, 0.6)]}>
          <Text style={[styles.logoText, { color: theme.primary }]}>TUS</Text>
        </View>
        <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
          {title || 'ARENA'}
        </Text>
      </View>

      <View style={styles.right}>
        <View
          style={[
            styles.pill,
            {
              backgroundColor: streakOn ? 'rgba(255,122,26,0.14)' : theme.surface2,
              borderColor: streakOn ? 'rgba(255,122,26,0.45)' : theme.border,
            },
          ]}
        >
          <Ionicons name="flame" size={14} color={streakOn ? '#FF7A1A' : theme.textMuted} />
          <Text style={[styles.pillText, { color: streakOn ? '#FFB37A' : theme.textMuted }]}>{currentStreak}</Text>
        </View>

        <TouchableOpacity
          style={[styles.pill, { backgroundColor: league.bg, borderColor: league.glow + '66' }]}
          onPress={onOpenLeaderboard}
          activeOpacity={0.8}
        >
          <Text style={styles.leagueIcon}>{league.icon}</Text>
          <Text style={[styles.pillText, { color: league.text }]}>{userStats.ratingPoints}</Text>
          <Text style={[styles.rpLabel, { color: league.text }]}>RP</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  logo: {
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    transform: [{ skewX: '-8deg' }],
  },
  logoText: { fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },
  title: { fontSize: 17, fontWeight: '900', letterSpacing: 1.2 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillText: { fontSize: 12, fontWeight: '900', fontVariant: ['tabular-nums'] },
  rpLabel: { fontSize: 9, fontWeight: '800', opacity: 0.8 },
  leagueIcon: { fontSize: 12 },
});

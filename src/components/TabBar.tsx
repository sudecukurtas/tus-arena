import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { useApp } from '../context/AppContext';
import { glow } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

export type TabKey = 'home' | 'duel' | 'questions' | 'notes' | 'stats' | 'profile';

interface TabBarProps {
  currentTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  errorCount: number;
}

export const TabBar: React.FC<TabBarProps> = ({ currentTab, onSelectTab, errorCount }) => {
  const { theme, dueCardIds } = useApp();

  const tabs: { key: TabKey; label: string; icon: string; badge?: number; badgeColor?: string }[] = [
    { key: 'home', label: 'Arena', icon: 'home-outline' },
    { key: 'duel', label: '1v1', icon: 'flash-outline' },
    { key: 'questions', label: 'Sorular', icon: 'book-outline' },
    {
      key: 'notes',
      label: 'Kartlar',
      icon: 'albums-outline',
      badge: dueCardIds.length || undefined,
      badgeColor: theme.primary,
    },
    { key: 'stats', label: 'Analiz', icon: 'analytics-outline' },
    { key: 'profile', label: 'Profil', icon: 'person-outline', badge: errorCount || undefined, badgeColor: theme.danger },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}>
      {tabs.map(tab => {
        const active = currentTab === tab.key;
        const color = active ? theme.primary : theme.textMuted;
        return (
          <TouchableOpacity key={tab.key} style={styles.tab} onPress={() => onSelectTab(tab.key)} activeOpacity={0.7}>
            <View style={[styles.indicator, active && [{ backgroundColor: theme.primary }, glow(theme.primary, 8, 0.9)]]} />
            <View>
              <Ionicons name={(active ? tab.icon.replace('-outline', '') : tab.icon) as any} size={21} color={color} />
              {tab.badge !== undefined && (
                <View style={[styles.badge, { backgroundColor: tab.badgeColor, borderColor: theme.cardBackground }]}>
                  <Text style={styles.badgeText}>{tab.badge > 99 ? '99+' : tab.badge}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, { color }, active && styles.labelActive]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingBottom: 14,
  },
  tab: { flex: 1, alignItems: 'center', paddingTop: 0 },
  indicator: { width: 26, height: 3, borderRadius: 2, marginBottom: 8, backgroundColor: 'transparent' },
  badge: {
    position: 'absolute',
    top: -5,
    right: -11,
    borderRadius: 9,
    minWidth: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 2,
  },
  badgeText: { color: '#FFF', fontSize: 9, fontWeight: '900' },
  label: { fontSize: 10, marginTop: 4, fontWeight: '600' },
  labelActive: { fontWeight: '900' },
});

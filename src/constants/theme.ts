export interface ThemeColors {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  accent: string;
  accentGold: string;
  danger: string;
  background: string;
  cardBackground: string;
  surface2: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  purple: string;
  indigo: string;
  cyan: string;
  magenta: string;
}

/**
 * ARENA — tek, koyu, neon tema.
 * Not: `primaryDark` eski açık temada başlık metni rengi olarak kullanılıyordu;
 * burada da başlık metni (en parlak) rengi olarak kalıyor.
 */
export const ARENA_COLORS: ThemeColors = {
  primary: '#4F8CFF',        // Elektrik mavisi
  primaryDark: '#EEF2FF',    // Başlık metni
  primaryLight: '#7AA8FF',
  accent: '#22E3A0',         // Neon yeşil
  accentGold: '#FFC53D',     // Altın
  danger: '#FF4D6D',         // Neon kırmızı
  background: '#070B16',     // Arena zemini
  cardBackground: '#0F1629', // Kart yüzeyi
  surface2: '#16203A',       // İkincil yüzey
  textPrimary: '#EEF2FF',
  textSecondary: '#94A3C4',
  textMuted: '#5F6E91',
  border: '#22304F',
  purple: '#A78BFA',
  indigo: '#818CF8',
  cyan: '#22D3EE',
  magenta: '#F472B6',
};

// Geriye dönük uyumluluk: eski importlar aynı paleti alır.
export const LIGHT_COLORS = ARENA_COLORS;
export const DARK_COLORS = ARENA_COLORS;
export const COLORS = ARENA_COLORS;

/** Neon parlama efekti (iOS gölgesi + web boxShadow). */
export const glow = (color: string, radius = 14, opacity = 0.45) => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: opacity,
  shadowRadius: radius,
  elevation: 8,
});

export const LEAGUE_COLORS: Record<string, { bg: string; text: string; icon: string; glow: string }> = {
  'Bronz İntörn': { bg: 'rgba(205,127,50,0.16)', text: '#F0B27A', icon: '🥉', glow: '#CD7F32' },
  'Gümüş Asistan': { bg: 'rgba(203,213,225,0.14)', text: '#E2E8F0', icon: '🥈', glow: '#CBD5E1' },
  'Altın Başasistan': { bg: 'rgba(255,197,61,0.16)', text: '#FFC53D', icon: '🥇', glow: '#FFC53D' },
  'Platin Uzman': { bg: 'rgba(34,211,238,0.16)', text: '#67E8F9', icon: '💎', glow: '#22D3EE' },
  'Elmas Profesör': { bg: 'rgba(244,114,182,0.16)', text: '#F9A8D4', icon: '👑', glow: '#F472B6' },
};

export const LEAGUE_THRESHOLDS: { league: string; min: number }[] = [
  { league: 'Bronz İntörn', min: 0 },
  { league: 'Gümüş Asistan', min: 1300 },
  { league: 'Altın Başasistan', min: 1450 },
  { league: 'Platin Uzman', min: 1600 },
  { league: 'Elmas Profesör', min: 1800 },
];

// İlk açılışta gösterilen "nasıl kullanılır" tanıtımı.
import React, { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { glow } from '../constants/theme';

interface Props {
  onDone: () => void;
}

const SLIDES: { icon: string; color: string; kicker: string; title: string; points: string[] }[] = [
  {
    icon: 'medkit',
    color: '#4F8CFF',
    kicker: 'HOŞ GELDİN',
    title: 'TUS hazırlığın tek yerde',
    points: [
      '11 branşta yaklaşık 600 vaka temelli soru',
      'Her soruda açıklama, kaynak ve altın spot bilgi',
      'Şıkların üstünü çiz, yıldızla, kendi notunu ekle',
    ],
  },
  {
    icon: 'document-text',
    color: '#22E3A0',
    kicker: 'DENEME',
    title: 'Gerçek TUS formatında dene',
    points: [
      '200 soruluk tam deneme ya da 100\'lük Temel / Klinik',
      'Branş branş karne, net ve tahmini puan',
      'Hesabınla Türkiye geneli sıralamanı gör',
    ],
  },
  {
    icon: 'repeat',
    color: '#FF4D6D',
    kicker: 'AKILLI TEKRAR',
    title: 'Yanlışların seni bulsun',
    points: [
      'Yanlış ve boş bıraktığın sorular hata defterine düşer',
      '1, 3 ve 7 gün arayla tekrar sorulur; 3 kez doğru → çıkar',
      'Bilgi kartları hafızana göre doğru günde karşına gelir',
    ],
  },
  {
    icon: 'calendar',
    color: '#FFC53D',
    kicker: 'PLAN & ANALİZ',
    title: 'Sınava göre planla',
    points: [
      'Sınav tarihini gir: geri sayım ve günlük hedef',
      'Zayıf branşların ve soru başına süren analizde',
      'Pomodoro, günlük seri ve 1v1 düello ile motive kal',
    ],
  },
];

export const OnboardingScreen: React.FC<Props> = ({ onDone }) => {
  const { theme } = useApp();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  const go = (next: number) => {
    Animated.timing(fade, { toValue: 0, duration: 140, useNativeDriver: true }).start(() => {
      setIndex(next);
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={styles.topRow}>
        <Text style={[styles.brand, { color: theme.textMuted }]}>TUS ARENA</Text>
        {!last && (
          <TouchableOpacity onPress={onDone} hitSlop={12}>
            <Text style={[styles.skip, { color: theme.textSecondary }]}>Atla</Text>
          </TouchableOpacity>
        )}
      </View>

      <Animated.View style={[styles.body, { opacity: fade, maxWidth: Math.min(width, 520) }]}>
        <View style={[styles.iconWrap, { borderColor: slide.color + '66', backgroundColor: slide.color + '18' }, glow(slide.color, 28, 0.45)]}>
          <Ionicons name={slide.icon as any} size={54} color={slide.color} />
        </View>
        <Text style={[styles.kicker, { color: slide.color }]}>{slide.kicker}</Text>
        <Text style={[styles.title, { color: theme.textPrimary }]}>{slide.title}</Text>
        <View style={styles.points}>
          {slide.points.map(p => (
            <View key={p} style={styles.pointRow}>
              <Ionicons name="checkmark-circle" size={18} color={slide.color} />
              <Text style={[styles.pointText, { color: theme.textSecondary }]}>{p}</Text>
            </View>
          ))}
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <TouchableOpacity key={s.kicker} onPress={() => go(i)} hitSlop={8}>
              <View style={[styles.dot, { backgroundColor: i === index ? slide.color : theme.surface2, width: i === index ? 22 : 8 }]} />
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity activeOpacity={0.9} onPress={() => (last ? onDone() : go(index + 1))} style={styles.ctaWrap}>
          <LinearGradient colors={[slide.color, theme.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cta}>
            <Text style={styles.ctaText}>{last ? 'Başlayalım' : 'İleri'}</Text>
            <Ionicons name={last ? 'rocket' : 'arrow-forward'} size={18} color="#FFF" />
          </LinearGradient>
        </TouchableOpacity>
        {index > 0 && (
          <TouchableOpacity onPress={() => go(index - 1)} hitSlop={10} style={{ marginTop: 14 }}>
            <Text style={[styles.back, { color: theme.textMuted }]}>Geri</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 28 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 32 },
  brand: { fontSize: 12, fontWeight: '900', letterSpacing: 3 },
  skip: { fontSize: 14, fontWeight: '800' },
  body: { flex: 1, justifyContent: 'center', alignSelf: 'center', width: '100%' },
  iconWrap: { width: 112, height: 112, borderRadius: 32, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  kicker: { fontSize: 12, fontWeight: '900', letterSpacing: 2.5, marginBottom: 8 },
  title: { fontSize: 30, fontWeight: '900', lineHeight: 36, marginBottom: 22 },
  points: { gap: 14 },
  pointRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  pointText: { flex: 1, fontSize: 15, lineHeight: 21 },
  footer: { alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 22 },
  dot: { height: 8, borderRadius: 4 },
  ctaWrap: { width: '100%', maxWidth: 520, borderRadius: 16, overflow: 'hidden' },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16 },
  ctaText: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  back: { fontSize: 13, fontWeight: '700' },
});

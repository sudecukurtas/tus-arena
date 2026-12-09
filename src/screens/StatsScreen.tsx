import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { glow } from '../constants/theme';
import { subjectPerformance, rankWeakest, expectedNet, SubjectPerformance } from '../utils/analytics';
import { dateKey, addDays, MASTERED_INTERVAL } from '../utils/srs';
import { SmartPracticeModal } from '../components/SmartPracticeModal';
import { SubjectType } from '../types';

const STATUS_META: Record<SubjectPerformance['status'], { label: string; color: string; icon: string }> = {
  zayif: { label: 'Zayıf', color: '#FF4D6D', icon: 'alert-circle' },
  gelisiyor: { label: 'Gelişiyor', color: '#FFC53D', icon: 'trending-up' },
  guclu: { label: 'Güçlü', color: '#22E3A0', icon: 'checkmark-circle' },
  yok: { label: 'Veri yok', color: '#5F6E91', icon: 'ellipse-outline' },
};

/** TUS temposu: 300 dakikada 200 soru → soru başına 90 saniye. */
const TUS_PACE_SEC = 90;

const formatSec = (s: number) => {
  const r = Math.round(s);
  return r < 60 ? `${r} sn` : `${Math.floor(r / 60)} dk ${r % 60} sn`;
};

// Isı haritası: tek ton (mavi), yüzeyden parlağa.
const HEAT_STEPS = ['#16203A', '#1C3566', '#254F9C', '#3A72E0', '#7AA8FF'];

export const StatsScreen: React.FC = () => {
  const { theme, userStats, currentStreak, dueCardIds, dueQuestionIds, availableCards } = useApp();
  const [practice, setPractice] = useState<{ subject?: SubjectType; name?: string } | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const perf = useMemo(() => subjectPerformance(userStats), [userStats.subjectStats]);
  const ranked = useMemo(() => rankWeakest(perf), [perf]);
  const weakest = ranked.find(p => p.status === 'zayif' || p.status === 'gelisiyor');

  // --- Soru başına süre ---
  const timing = useMemo(() => {
    let totalSec = 0;
    let totalCount = 0;
    const rows = perf
      .map(p => {
        const st = userStats.subjectStats[p.key];
        const count = st?.timedCount || 0;
        const sec = st?.timeSeconds || 0;
        totalSec += sec;
        totalCount += count;
        return { key: p.key, name: p.name, count, avg: count > 0 ? sec / count : 0 };
      })
      .filter(r => r.count > 0)
      .sort((a, b) => b.avg - a.avg);
    const scaleMax = Math.max(TUS_PACE_SEC * 1.5, ...rows.map(r => r.avg));
    return { rows, totalCount, overall: totalCount > 0 ? totalSec / totalCount : 0, scaleMax };
  }, [perf, userStats.subjectStats]);

  const accuracy = userStats.totalQuestionsSolved > 0 ? userStats.correctAnswersCount / userStats.totalQuestionsSolved : 0;
  const net = expectedNet(accuracy);

  // --- 12 haftalık aktivite ---
  const todayKey = dateKey();
  const weeks = 12;
  const heat = useMemo(() => {
    const now = new Date();
    const dow = (now.getDay() + 6) % 7; // Pazartesi = 0
    const start = addDays(todayKey, -(weeks * 7 - 1) + (6 - dow));
    const cols: { key: string; score: number; future: boolean }[][] = [];
    for (let w = 0; w < weeks; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const key = addDays(start, w * 7 + d);
        const a = userStats.dailyActivity[key];
        const score = a ? a.questions + a.cards * 0.5 + a.minutes / 5 : 0;
        col.push({ key, score, future: key > todayKey });
      }
      cols.push(col);
    }
    return cols;
  }, [userStats.dailyActivity, todayKey]);
  const heatColor = (s: number) => (s <= 0 ? HEAT_STEPS[0] : s < 5 ? HEAT_STEPS[1] : s < 12 ? HEAT_STEPS[2] : s < 25 ? HEAT_STEPS[3] : HEAT_STEPS[4]);
  const activeDays = Object.keys(userStats.dailyActivity).length;
  const selActivity = selectedDay ? userStats.dailyActivity[selectedDay] : undefined;

  // --- Kart hafızası ---
  const cardBuckets = useMemo(() => {
    let fresh = 0, learning = 0, mastered = 0;
    for (const c of availableCards) {
      const s = userStats.cardSrs[c.id];
      if (!s) fresh++;
      else if (s.interval >= MASTERED_INTERVAL) mastered++;
      else learning++;
    }
    const forecast = Array.from({ length: 7 }, (_, i) => {
      const key = addDays(todayKey, i);
      const n = Object.values(userStats.cardSrs).filter(s => (i === 0 ? s.due <= key : s.due === key)).length;
      return { key, n, label: i === 0 ? 'Bugün' : ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'][(() => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).getDay(); })()] };
    });
    return { fresh, learning, mastered, forecast };
  }, [userStats.cardSrs, todayKey, availableCards]);
  const maxForecast = Math.max(1, ...cardBuckets.forecast.map(f => f.n));

  // mockExamsHistory en yeni başta tutulur → grafikte soldan sağa kronolojik
  const exams = (userStats.mockExamsHistory || []).slice(0, 10).reverse();
  const lastTus = (userStats.mockExamsHistory || []).find(e => e.examType === 'tus');
  const totalCards = availableCards.length;

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* HERO: tahmini net */}
      <View style={[styles.hero, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        <Text style={[styles.kicker, { color: theme.textMuted }]}>TAHMİNİ NET • 100 SORULUK TEST</Text>
        <View style={styles.heroRow}>
          <Text style={[styles.heroNum, { color: theme.textPrimary, textShadowColor: theme.primary, textShadowRadius: 18 }]}>
            {userStats.totalQuestionsSolved > 0 ? net.toFixed(1) : '—'}
          </Text>
          <View style={{ flex: 1, gap: 6 }}>
            <MiniStat label="Doğruluk" value={`%${Math.round(accuracy * 100)}`} theme={theme} />
            <MiniStat label="Çözülen" value={String(userStats.totalQuestionsSolved)} theme={theme} />
            <MiniStat label="Seri" value={`${currentStreak} gün`} theme={theme} />
          </View>
        </View>
        <Text style={[styles.heroFoot, { color: theme.textSecondary }]}>
          Doğruluk oranına göre, her yanlış ¼ doğru götürürse 100 soruda beklenen net.
        </Text>
      </View>

      {/* Önerilen hamle */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setPractice(weakest ? { subject: weakest.key, name: weakest.name } : {})}
        style={[styles.cta, { backgroundColor: 'rgba(255,77,109,0.10)', borderColor: 'rgba(255,77,109,0.45)' }]}
      >
        <View style={[styles.ctaIcon, { backgroundColor: theme.danger }, glow(theme.danger, 12, 0.6)]}>
          <Ionicons name="locate" size={20} color="#FFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.ctaKicker, { color: '#FF8FA3' }]}>ÖNERİLEN HAMLE</Text>
          <Text style={[styles.ctaTitle, { color: theme.textPrimary }]}>
            {weakest ? `${weakest.name}: 10 soruluk saldırı` : 'Akıllı antrenmanı başlat'}
          </Text>
          <Text style={[styles.ctaSub, { color: theme.textSecondary }]}>
            {weakest
              ? `Doğruluk %${Math.round((weakest.accuracy || 0) * 100)} • önce hata defteri, sonra çözülmemişler`
              : 'Biraz soru çöz, zayıf branşlarını burada bulalım.'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.textSecondary} />
      </TouchableOpacity>

      {/* Branş performansı */}
      <SectionTitle title="Branş Haritası" sub="Dokun → o branşta antrenman" theme={theme} />
      <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        {ranked.map(p => {
          const meta = STATUS_META[p.status];
          const pct = p.accuracy === null ? 0 : Math.round(p.accuracy * 100);
          return (
            <TouchableOpacity
              key={p.key}
              style={styles.subjRow}
              activeOpacity={0.7}
              onPress={() => setPractice({ subject: p.key, name: p.name })}
            >
              <View style={styles.subjTop}>
                <Text style={[styles.subjName, { color: theme.textPrimary }]} numberOfLines={1}>
                  {p.name}
                </Text>
                <View style={styles.subjMetaRow}>
                  <Ionicons name={meta.icon as any} size={12} color={meta.color} />
                  <Text style={[styles.subjStatus, { color: theme.textSecondary }]}>{meta.label}</Text>
                  <Text style={[styles.subjPct, { color: theme.textPrimary }]}>
                    {p.accuracy === null ? '—' : `%${pct}`}
                  </Text>
                  <Text style={[styles.subjN, { color: theme.textMuted }]}>{p.correct}/{p.attempted}</Text>
                </View>
              </View>
              <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
                <View style={[styles.fill, { width: `${Math.max(pct, p.accuracy === null ? 0 : 3)}%`, backgroundColor: meta.color }]} />
                {/* %75 güçlü eşiği */}
                <View style={[styles.threshold, { left: '75%', backgroundColor: theme.textMuted }]} />
              </View>
            </TouchableOpacity>
          );
        })}
        <Text style={[styles.note, { color: theme.textMuted }]}>Çizgi: %75 güçlü eşiği. Az veride sonuçlar yumuşatılır.</Text>
      </View>

      {/* Soru başına süre */}
      <SectionTitle
        title="Soru Başına Süre"
        sub={timing.totalCount > 0 ? `ort. ${formatSec(timing.overall)} • hedef ≤ ${TUS_PACE_SEC} sn` : 'henüz veri yok'}
        theme={theme}
      />
      <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        {timing.rows.length === 0 ? (
          <Text style={[styles.note, { color: theme.textMuted, marginTop: 0 }]}>
            Soru bankası, akıllı antrenman ve günün sorusunda cevaplarken geçen süre ölçülür. Birkaç soru çöz, burada branş bazında görünsün.
          </Text>
        ) : (
          <>
            {timing.rows.map(r => {
              const color = r.avg > TUS_PACE_SEC ? theme.danger : r.avg > TUS_PACE_SEC * 0.75 ? theme.accentGold : theme.accent;
              return (
                <View key={r.key} style={styles.subjRow}>
                  <View style={styles.subjTop}>
                    <Text style={[styles.subjName, { color: theme.textPrimary }]} numberOfLines={1}>{r.name}</Text>
                    <View style={styles.subjMetaRow}>
                      <Text style={[styles.subjPct, { color }]}>{formatSec(r.avg)}</Text>
                      <Text style={[styles.subjN, { color: theme.textMuted }]}>{r.count} soru</Text>
                    </View>
                  </View>
                  <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
                    <View style={[styles.fill, { width: `${Math.max(3, (r.avg / timing.scaleMax) * 100)}%`, backgroundColor: color }]} />
                    <View style={[styles.threshold, { left: `${(TUS_PACE_SEC / timing.scaleMax) * 100}%`, backgroundColor: theme.textMuted }]} />
                  </View>
                </View>
              );
            })}
            <Text style={[styles.note, { color: theme.textMuted }]}>
              Çizgi: TUS temposu (300 dk / 200 soru ≈ {TUS_PACE_SEC} sn). En yavaş branş üstte. 10 dk üzeri cevaplar sayılmaz.
            </Text>
          </>
        )}
      </View>

      {/* Aktivite ısı haritası */}
      <SectionTitle title="Son 12 Hafta" sub={`${activeDays} aktif gün`} theme={theme} />
      <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        <View style={styles.heatWrap}>
          <View style={styles.heatDays}>
            {['Pt', '', 'Ça', '', 'Cu', '', 'Pz'].map((d, i) => (
              <Text key={i} style={[styles.heatDayLabel, { color: theme.textMuted }]}>{d}</Text>
            ))}
          </View>
          {heat.map((col, ci) => (
            <View key={ci} style={styles.heatCol}>
              {col.map(cell => (
                <TouchableOpacity
                  key={cell.key}
                  disabled={cell.future}
                  onPress={() => setSelectedDay(cell.key === selectedDay ? null : cell.key)}
                  style={[
                    styles.heatCell,
                    { backgroundColor: cell.future ? 'transparent' : heatColor(cell.score) },
                    cell.key === todayKey && { borderWidth: 1.5, borderColor: theme.accent },
                    cell.key === selectedDay && { borderWidth: 1.5, borderColor: theme.textPrimary },
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
        <View style={styles.heatFooter}>
          <Text style={[styles.note, { color: theme.textSecondary, marginTop: 0 }]}>
            {selectedDay
              ? `${selectedDay.split('-').reverse().join('.')}: ${selActivity ? `${selActivity.questions} soru (${selActivity.correct} doğru), ${selActivity.cards} kart, ${selActivity.minutes} dk` : 'aktivite yok'}`
              : 'Bir güne dokun → detay'}
          </Text>
          <View style={styles.legendRow}>
            <Text style={[styles.legendText, { color: theme.textMuted }]}>Az</Text>
            {HEAT_STEPS.map(c => (
              <View key={c} style={[styles.legendCell, { backgroundColor: c }]} />
            ))}
            <Text style={[styles.legendText, { color: theme.textMuted }]}>Çok</Text>
          </View>
        </View>
      </View>

      {/* Deneme gelişimi */}
      <SectionTitle title="Deneme Gelişimi" sub={exams.length ? `son ${exams.length} deneme` : undefined} theme={theme} />
      <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        {exams.length === 0 ? (
          <Text style={[styles.note, { color: theme.textSecondary, marginTop: 0 }]}>
            Henüz deneme çözmedin. Ana sayfadaki "Deneme" butonundan TUS formatında 200 soruluk deneme başlatabilirsin.
          </Text>
        ) : (
          <>
            <View style={styles.examChart}>
              {exams.map(e => {
                const pct = e.totalQuestions ? Math.max(0, e.net / e.totalQuestions) : 0;
                const isTus = e.examType === 'tus';
                return (
                  <View key={e.id} style={[styles.fcCol, styles.examCol]}>
                    <Text style={[styles.fcVal, { color: theme.textPrimary }]}>%{Math.round(pct * 100)}</Text>
                    <View style={styles.fcBarArea}>
                      <View
                        style={[
                          styles.fcBar,
                          { height: `${Math.max(3, pct * 100)}%`, backgroundColor: isTus ? theme.primary : theme.surface2 },
                          !isTus && { borderWidth: 1, borderColor: theme.primary },
                        ]}
                      />
                    </View>
                    <Text style={[styles.fcLabel, { color: theme.textMuted }]}>{e.totalQuestions}</Text>
                  </View>
                );
              })}
            </View>
            <View style={[styles.memLegend, { justifyContent: 'flex-start', gap: 16 }]}>
              <LegendItem color={theme.primary} label="TUS formatı" value={exams.filter(e => e.examType === 'tus').length} theme={theme} />
              <LegendItem color={theme.surface2} label="Mini deneme" value={exams.filter(e => e.examType !== 'tus').length} theme={theme} border />
            </View>
            {lastTus && (
              <Text style={[styles.note, { color: theme.textSecondary }]}>
                Son TUS denemesi ({lastTus.date}): net {lastTus.net}
                {lastTus.temelNet !== undefined && lastTus.klinikNet !== undefined && lastTus.categoryFilter === 'all'
                  ? ` • Temel ${lastTus.temelNet} / Klinik ${lastTus.klinikNet}`
                  : ''}
              </Text>
            )}
            <Text style={[styles.note, { color: theme.textMuted }]}>
              Çubuk: net / soru sayısı (farklı uzunluktaki denemeleri kıyaslamak için). Altındaki sayı soru sayısıdır.
            </Text>
          </>
        )}
      </View>

      {/* Kart hafızası */}
      <SectionTitle title="Hafıza (Aralıklı Tekrar)" sub={`${dueCardIds.length} kart bugün vadeli`} theme={theme} />
      <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        <View style={styles.stackBar}>
          {[
            { n: cardBuckets.mastered, color: theme.accent },
            { n: cardBuckets.learning, color: theme.primary },
            { n: cardBuckets.fresh, color: theme.surface2 },
          ]
            .filter(s => s.n > 0)
            .map((s, i) => (
              <View key={i} style={{ flex: s.n, backgroundColor: s.color, borderRadius: 4 }} />
            ))}
        </View>
        <View style={styles.memLegend}>
          <LegendItem color={theme.accent} label="Kalıcı" value={cardBuckets.mastered} theme={theme} />
          <LegendItem color={theme.primary} label="Öğreniliyor" value={cardBuckets.learning} theme={theme} />
          <LegendItem color={theme.surface2} label="Yeni" value={cardBuckets.fresh} theme={theme} border />
        </View>

        <Text style={[styles.subHead, { color: theme.textSecondary }]}>7 GÜNLÜK TEKRAR YÜKÜ</Text>
        <View style={styles.forecast}>
          {cardBuckets.forecast.map(f => (
            <View key={f.key} style={styles.fcCol}>
              <Text style={[styles.fcVal, { color: f.n ? theme.textPrimary : theme.textMuted }]}>{f.n}</Text>
              <View style={styles.fcBarArea}>
                <View
                  style={[
                    styles.fcBar,
                    { height: `${Math.max(4, (f.n / maxForecast) * 100)}%`, backgroundColor: f.n ? theme.primary : theme.surface2 },
                  ]}
                />
              </View>
              <Text style={[styles.fcLabel, { color: theme.textMuted }]}>{f.label}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.note, { color: theme.textMuted }]}>
          {totalCards} kartın {cardBuckets.mastered} tanesi {MASTERED_INTERVAL}+ gün aralığa ulaştı.
        </Text>

        <Text style={[styles.subHead, { color: theme.textSecondary }]}>HATA DEFTERİ TEKRARI</Text>
        <View style={styles.memLegend}>
          <LegendItem color={theme.danger} label="Bugün vadeli" value={dueQuestionIds.length} theme={theme} />
          <LegendItem color={theme.primary} label="Sırada" value={userStats.errorNotebookIds.length - dueQuestionIds.length} theme={theme} />
          <LegendItem color={theme.accent} label="Öğrenildi" value={userStats.questionsMastered || 0} theme={theme} />
        </View>
        <Text style={[styles.note, { color: theme.textMuted }]}>
          Yanlış soru 1, 3 ve 7 gün arayla 3 kez doğru çözülünce hata defterinden çıkar.
        </Text>
      </View>

      <View style={{ height: 30 }} />

      <SmartPracticeModal
        visible={practice !== null}
        onClose={() => setPractice(null)}
        focusSubject={practice?.subject}
        focusName={practice?.name}
      />
    </ScrollView>
  );
};

const MiniStat = ({ label, value, theme }: { label: string; value: string; theme: any }) => (
  <View style={styles.miniStat}>
    <Text style={[styles.miniLabel, { color: theme.textMuted }]}>{label}</Text>
    <Text style={[styles.miniValue, { color: theme.textPrimary }]}>{value}</Text>
  </View>
);

const SectionTitle = ({ title, sub, theme }: { title: string; sub?: string; theme: any }) => (
  <View style={styles.sectionTitle}>
    <Text style={[styles.sectionText, { color: theme.textPrimary }]}>{title}</Text>
    {sub ? <Text style={[styles.sectionSub, { color: theme.textMuted }]}>{sub}</Text> : null}
  </View>
);

const LegendItem = ({ color, label, value, theme, border }: { color: string; label: string; value: number; theme: any; border?: boolean }) => (
  <View style={styles.legendItem}>
    <View style={[styles.legendDot, { backgroundColor: color }, border && { borderWidth: 1, borderColor: theme.textMuted }]} />
    <Text style={[styles.legendLabel, { color: theme.textSecondary }]}>{label}</Text>
    <Text style={[styles.legendValue, { color: theme.textPrimary }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  content: { padding: 16 },
  hero: { borderRadius: 20, borderWidth: 1, padding: 18, marginBottom: 12 },
  kicker: { fontSize: 10, fontWeight: '900', letterSpacing: 1.8 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 6 },
  heroNum: { fontSize: 64, fontWeight: '900', letterSpacing: -2, fontVariant: ['tabular-nums'] },
  heroFoot: { fontSize: 11, marginTop: 8, lineHeight: 16 },
  miniStat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  miniLabel: { fontSize: 11, fontWeight: '700' },
  miniValue: { fontSize: 15, fontWeight: '900', fontVariant: ['tabular-nums'] },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 8 },
  ctaIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ctaKicker: { fontSize: 9, fontWeight: '900', letterSpacing: 1.6 },
  ctaTitle: { fontSize: 15, fontWeight: '900', marginTop: 2 },
  ctaSub: { fontSize: 11, marginTop: 2 },
  sectionTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 18, marginBottom: 8 },
  sectionText: { fontSize: 16, fontWeight: '900' },
  sectionSub: { fontSize: 11, fontWeight: '700' },
  card: { borderRadius: 18, borderWidth: 1, padding: 14 },
  subjRow: { paddingVertical: 7 },
  subjTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 },
  subjName: { fontSize: 13, fontWeight: '800', flexShrink: 1 },
  subjMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  subjStatus: { fontSize: 10, fontWeight: '700' },
  subjPct: { fontSize: 13, fontWeight: '900', minWidth: 36, textAlign: 'right', fontVariant: ['tabular-nums'] },
  subjN: { fontSize: 10, minWidth: 30, textAlign: 'right', fontVariant: ['tabular-nums'] },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', position: 'relative' },
  fill: { height: '100%', borderRadius: 4 },
  threshold: { position: 'absolute', top: 0, bottom: 0, width: 1.5, opacity: 0.8 },
  note: { fontSize: 10, marginTop: 8, lineHeight: 14 },
  heatWrap: { flexDirection: 'row', gap: 3, justifyContent: 'center' },
  heatDays: { gap: 3, marginRight: 2 },
  heatDayLabel: { height: 18, fontSize: 9, lineHeight: 18, fontWeight: '700' },
  heatCol: { gap: 3 },
  heatCell: { width: 18, height: 18, borderRadius: 4 },
  heatFooter: { marginTop: 10, gap: 6 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-end' },
  legendText: { fontSize: 9, fontWeight: '700', marginHorizontal: 2 },
  legendCell: { width: 11, height: 11, borderRadius: 3 },
  stackBar: { flexDirection: 'row', height: 14, gap: 2 },
  memLegend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  legendLabel: { fontSize: 11, fontWeight: '700' },
  legendValue: { fontSize: 12, fontWeight: '900' },
  subHead: { fontSize: 10, fontWeight: '900', letterSpacing: 1.4, marginTop: 18, marginBottom: 8 },
  forecast: { flexDirection: 'row', gap: 8, height: 110 },
  examChart: { flexDirection: 'row', gap: 6, height: 130, marginBottom: 10, justifyContent: 'flex-start' },
  examCol: { maxWidth: 36 },
  fcCol: { flex: 1, alignItems: 'center' },
  fcVal: { fontSize: 11, fontWeight: '900', marginBottom: 4 },
  fcBarArea: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  fcBar: { width: '100%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  fcLabel: { fontSize: 10, fontWeight: '700', marginTop: 4 },
});

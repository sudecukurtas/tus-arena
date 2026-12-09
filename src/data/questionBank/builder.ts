import { Question, SubjectType, CategoryType, Difficulty } from '../../types';

const SUBJECT_META: Record<SubjectType, { name: string; category: CategoryType }> = {
  anatomi: { name: 'Anatomi', category: 'temel' },
  fizyoloji: { name: 'Fizyoloji', category: 'temel' },
  biyokimya: { name: 'Biyokimya', category: 'temel' },
  mikrobiyoloji: { name: 'Mikrobiyoloji', category: 'temel' },
  patoloji: { name: 'Patoloji', category: 'temel' },
  farmakoloji: { name: 'Farmakoloji', category: 'temel' },
  dahiliye: { name: 'Dahiliye', category: 'klinik' },
  pediatri: { name: 'Pediatri', category: 'klinik' },
  genel_cerrahi: { name: 'Genel Cerrahi', category: 'klinik' },
  kadin_dogum: { name: 'Kadın Hastalıkları ve Doğum', category: 'klinik' },
  kucuk_stajlar: { name: 'Küçük Stajlar', category: 'klinik' },
};

export interface QInput {
  id: string;
  d: Difficulty;
  v?: string; // klinik vaka (opsiyonel)
  q: string; // soru kökü
  o: [string, string, string, string, string]; // A-E
  a: 'A' | 'B' | 'C' | 'D' | 'E';
  e: string; // açıklama
  t?: string; // altın spot
  r?: string; // kaynak
  k?: boolean; // true: şıklar sıralı (sınıf/tip/yaş vb.), karıştırılmaz
}

/** id'den sabit bir sayı üretir (her açılışta aynı şık sırası için). */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Doğru şıkkı id'ye göre belirlenen bir konuma taşır; böylece doğru cevaplar
 * A-E arasında dengeli dağılır ve sıra her açılışta aynı kalır.
 */
function placeAnswer(opts: string[], correctIdx: number, id: string): { texts: string[]; answerIdx: number } {
  const target = hash(id) % 5;
  const texts = [...opts];
  [texts[correctIdx], texts[target]] = [texts[target], texts[correctIdx]];
  return { texts, answerIdx: target };
}

/** Kompakt soru tanımlarını uygulamanın Question tipine çevirir. */
export function build(subject: SubjectType, items: QInput[]): Question[] {
  const meta = SUBJECT_META[subject];
  return items.map(it => {
    const { texts, answerIdx } = it.k
      ? { texts: [...it.o], answerIdx: 'ABCDE'.indexOf(it.a) }
      : placeAnswer(it.o, 'ABCDE'.indexOf(it.a), it.id);
    return {
    id: it.id,
    category: meta.category,
    subject,
    subjectName: meta.name,
    source: 'ornek_vaka' as const,
    clinicalVignette: it.v,
    questionText: it.q,
    options: texts.map((text, i) => ({ id: 'ABCDE'[i], text })),
    correctOptionId: 'ABCDE'[answerIdx],
    explanation: it.e,
    referenceBook: it.r,
    difficulty: it.d,
    highYieldTip: it.t,
    };
  });
}

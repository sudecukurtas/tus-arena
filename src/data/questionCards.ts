import { Flashcard } from '../types';
import { QUESTIONS_DATA } from './questionsData';

/**
 * Soru bankasından otomatik bilgi kartı üretimi.
 *
 * - Ön yüz: vaka + soru kökü. Arka yüz: doğru cevap + açıklamanın ilk cümlesi.
 *   Altın ipucu: sorunun altın spotu.
 * - "Hangisi yanlıştır / değildir" tipi sorular dışarıda bırakılır: doğru şık
 *   yanlış bir bilgi olduğundan karta çevrilince yanlış ezber oluşturur.
 * - Kartlar, kaynak soru çözüldüğünde açılır (bkz. AppContext). Böylece
 *   çözülmemiş soruların cevabı önceden görülmez.
 */

const NEGATIVE_STEM =
  /yanlıştır|yanlış olan|doğru değildir|değildir\?|görülmez\?|gösterilmemiştir|kullanılmamalıdır|hangisi yanlış|uygun bir kriter değildir/i;

function firstSentence(text: string): string {
  const m = text.match(/^(.+?[.!?])(\s|$)/);
  const s = (m ? m[1] : text).trim();
  return s.length > 260 ? s.slice(0, 257).trimEnd() + '…' : s;
}

export const QUESTION_CARDS: Flashcard[] = QUESTIONS_DATA.filter(
  q => q.highYieldTip && !NEGATIVE_STEM.test(q.questionText)
).map(q => {
  const answer = q.options.find(o => o.id === q.correctOptionId)?.text || '';
  return {
    id: `qc-${q.id}`,
    category: q.category,
    subject: q.subject,
    subjectName: q.subjectName,
    front: q.clinicalVignette ? `${q.clinicalVignette}\n\n${q.questionText}` : q.questionText,
    back: `${answer}\n\n${firstSentence(q.explanation)}`,
    keyConcept: q.highYieldTip!,
    frequency: 'Yuksek',
    sourceQuestionId: q.id,
  };
});

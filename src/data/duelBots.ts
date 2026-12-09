import { DuelOpponent } from '../types';

/**
 * Yapay rakipler (botlar). Gerçek kişi değildir ve uygulamada açıkça "yapay rakip"
 * olarak gösterilir. Zorluk, kullanıcının RP'sine göre seçilir.
 * `university` alanı arayüzde zorluk etiketi olarak kullanılır.
 */
export const DUEL_OPPONENTS: DuelOpponent[] = [
  { id: 'bot-1', name: 'Stajyer Bot', title: 'Yapay rakip', university: 'Kolay', avatar: '🤖', rating: 1150, winRate: 40, reactionSpeed: 9.0, accuracyRate: 0.5 },
  { id: 'bot-2', name: 'İntörn Bot', title: 'Yapay rakip', university: 'Orta', avatar: '🤖', rating: 1300, winRate: 50, reactionSpeed: 7.5, accuracyRate: 0.62 },
  { id: 'bot-3', name: 'Asistan Bot', title: 'Yapay rakip', university: 'Zorlu', avatar: '🤖', rating: 1450, winRate: 60, reactionSpeed: 6.2, accuracyRate: 0.72 },
  { id: 'bot-4', name: 'Uzman Bot', title: 'Yapay rakip', university: 'Zor', avatar: '🤖', rating: 1600, winRate: 70, reactionSpeed: 5.0, accuracyRate: 0.82 },
  { id: 'bot-5', name: 'Profesör Bot', title: 'Yapay rakip', university: 'Çok zor', avatar: '🤖', rating: 1800, winRate: 80, reactionSpeed: 4.0, accuracyRate: 0.9 },
];

/** Kullanıcının RP'sine en yakın iki bottan birini seçer (biraz çeşitlilik için). */
export function pickBotForRating(rp: number): DuelOpponent {
  const sorted = [...DUEL_OPPONENTS].sort((a, b) => Math.abs(a.rating - rp) - Math.abs(b.rating - rp));
  return sorted[Math.random() < 0.7 ? 0 : 1];
}

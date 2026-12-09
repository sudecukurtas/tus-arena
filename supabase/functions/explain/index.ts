// Supabase Edge Function: "Bu soruyu bana basitçe anlat"
// Gizli değerler (Supabase panelinde Edge Functions → Secrets):
//   ANTHROPIC_API_KEY  — zorunlu
//   AI_MODEL           — isteğe bağlı, varsayılan claude-opus-5-5 (daha ucuz: claude-haiku-5-5)
//   AI_DAILY_LIMIT     — isteğe bağlı, kullanıcı başına günlük hak, varsayılan 20
// SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY Supabase tarafından otomatik verilir.

import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const MODEL = Deno.env.get('AI_MODEL') || 'claude-opus-5-5';
const DAILY_LIMIT = Number(Deno.env.get('AI_DAILY_LIMIT') || '20');
// Sunucu taraflı yedek model yönlendirmesi bu modellerde destekleniyor.
const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-fable-5-2']);

const SYSTEM = `Sen TUS'a (Tıpta Uzmanlık Sınavı) hazırlanan Türk tıp öğrencilerine yardım eden bir anlatıcısın.
Sana bir çoktan seçmeli soru, doğru cevabı ve kitaptaki açıklama verilecek. Görevin bunu sade bir Türkçeyle anlatmak:
- Önce 1-2 cümlede sorunun neyi ölçtüğünü söyle.
- Doğru şıkkın neden doğru olduğunu temel mekanizmasıyla, adım adım ama kısa anlat.
- Diğer şıkların her biri için tek cümleyle neden yanlış olduğunu yaz.
- Varsa akılda kalıcı bir ipucu ya da kodlama ekle.
Toplam 200 kelimeyi geçme. Başlık yerine kısa paragraflar ve "A)", "B)" gibi satırlar kullan.
Verilen doğru cevaba ve açıklamaya sadık kal; emin olmadığın bir bilgiyi kesinmiş gibi yazma.
Tıbbi eğitim amaçlıdır; gerçek bir hastaya tavsiye verme.`;

const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Yalnızca POST.' }, 405);

  // 1) Kim çağırıyor? (giriş yapmış kullanıcı şart)
  const authHeader = req.headers.get('Authorization') || '';
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData.user) return json({ error: 'Asistanı kullanmak için giriş yap.' }, 401);

  // 2) Girdi — yalnızca soru alanları, uzunlukları sınırlı (genel amaçlı sohbet aracı olmasın)
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Geçersiz istek.' }, 400);
  }
  const options: string[] = Array.isArray(body?.options) ? body.options.slice(0, 5).map((o: unknown) => clip(o, 300)) : [];
  const correct = clip(body?.correctOptionId, 1);
  const question = clip(body?.questionText, 1200);
  if (!question || options.length < 2 || !'ABCDE'.includes(correct) || !correct) {
    return json({ error: 'Soru bilgisi eksik.' }, 400);
  }

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'Yapay zekâ asistanı henüz etkinleştirilmedi.' }, 503);

  // 3) Günlük kota
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: allowed, error: quotaErr } = await admin.rpc('consume_ai_quota', {
    p_user: userData.user.id,
    p_limit: DAILY_LIMIT,
  });
  if (quotaErr) return json({ error: 'Kota kontrol edilemedi.' }, 500);
  if (!allowed) return json({ error: `Bugünkü ${DAILY_LIMIT} anlatım hakkını kullandın. Yarın yenilenir.` }, 429);

  const prompt = [
    body?.subjectName ? `Branş: ${clip(body.subjectName, 60)}` : '',
    body?.clinicalVignette ? `Vaka: ${clip(body.clinicalVignette, 1500)}` : '',
    `Soru: ${question}`,
    ...options.map((o, i) => `${'ABCDE'[i]}) ${o}`),
    `Doğru cevap: ${correct}`,
    body?.explanation ? `Kitaptaki açıklama: ${clip(body.explanation, 2000)}` : '',
    body?.userAnswer && body.userAnswer !== correct ? `Öğrencinin işaretlediği (yanlış) şık: ${clip(body.userAnswer, 1)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  // 4) Claude
  const client = new Anthropic({ apiKey });
  try {
    const params: any = {
      model: MODEL,
      max_tokens: 2000,
      system: SYSTEM,
      output_config: { effort: 'low' },
      messages: [{ role: 'user', content: prompt }],
    };
    if (FALLBACK_MODELS.has(MODEL)) {
      params.betas = ['server-side-fallback-2026-07-01'];
      params.fallbacks = 'default';
    }
    const response = FALLBACK_MODELS.has(MODEL)
      ? await client.beta.messages.create(params)
      : await client.messages.create(params);

    if (response.stop_reason === 'refusal') {
      return json({ error: 'Asistan bu soruyu anlatamadı. Kitaptaki açıklamaya göz at.' }, 422);
    }
    const text = response.content
      .filter((b: any) => b.type === 'text')
      .map((b: any) => b.text)
      .join('\n')
      .trim();
    if (!text) return json({ error: 'Boş yanıt geldi, tekrar dene.' }, 502);
    return json({ text });
  } catch (error) {
    // Hak harcanmasın
    await admin.rpc('refund_ai_quota', { p_user: userData.user.id }).then(() => {}, () => {});
    if (error instanceof Anthropic.RateLimitError) return json({ error: 'Asistan şu an yoğun, birazdan tekrar dene.' }, 503);
    if (error instanceof Anthropic.AuthenticationError) return json({ error: 'Sunucu yapılandırması eksik (API anahtarı).' }, 500);
    if (error instanceof Anthropic.APIError) return json({ error: `Asistan hatası (${error.status}).` }, 502);
    return json({ error: 'Asistana ulaşılamadı.' }, 502);
  }
});

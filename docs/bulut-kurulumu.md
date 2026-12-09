# TUS Arena — Bulut (Supabase) Kurulumu

Bulut kurulmadan da uygulama eskisi gibi çevrimdışı çalışır. Aşağıdaki adımlar şunları açar:
hesap + cihazlar arası otomatik senkron, "çözenlerin %X'i doğru yaptı", deneme sıralaması,
soru altı yorumlar ve yapay zekâ "bana basitçe anlat" asistanı.

## 1. Supabase projesi
1. https://supabase.com → ücretsiz hesap → **New project** (bölge: Frankfurt / `eu-central-1`, Türkiye'ye yakın).
2. **Project Settings → API** sayfasından `Project URL` ve `anon public` anahtarını al.

## 2. Veritabanı
**SQL Editor → New query** → `supabase/migrations/0001_init.sql` dosyasının tamamını yapıştır → **Run**.
Ardından aynı şekilde `supabase/migrations/0002_hardening.sql`. (İkisini de tekrar çalıştırmak güvenli.)
CLI ile: `npx supabase db query --remote=PROJE-KODUN --yes -f supabase/migrations/0001_init.sql` (sonra 0002).

## 3. Giriş ayarı
**Authentication → Providers → Email** açık olmalı.
- "Confirm email" açıksa kullanıcı kayıttan sonra e-postasındaki bağlantıya tıklamalı (önerilen).
- Ücretsiz planın e-posta gönderim limiti düşüktür; yayına çıkmadan önce **Authentication → SMTP Settings**'ten kendi e-posta servisini bağla.

## 4. Uygulamayı bağla
Proje kökünde `.env.example` dosyasını `.env.local` adıyla kopyala, iki değeri doldur, sonra:
```bash
npx expo start --clear
```
Profil → **Giriş yap / Kayıt ol**.

## 5. Yapay zekâ asistanı (Edge Function)
Bu adım olmadan diğer her şey çalışır; yalnızca "Bana basitçe anlat" butonu hata verir.

1. Anthropic API anahtarı al: https://console.anthropic.com → API Keys. (Ücretlidir, kullanım başına.)
2. Supabase CLI ile fonksiyonu yükle (bilgisayarında bir kez):
   ```bash
   npx supabase login
   npx supabase link --project-ref PROJE-KODUN
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   npx supabase functions deploy explain
   ```
3. İsteğe bağlı ayarlar (`secrets set` ile):
   - `AI_MODEL` — varsayılan `claude-opus-5-5`. Çok daha ucuzu: `claude-haiku-5-5`.
   - `AI_DAILY_LIMIT` — kullanıcı başına günlük anlatım hakkı, varsayılan `20`.

API anahtarı yalnızca sunucuda durur; uygulamanın içine asla yazılmaz.

## Nasıl çalışıyor (kısaca)
| Özellik | Nerede | Not |
|---|---|---|
| Senkron | `user_progress` tablosu, `src/context/CloudContext.tsx` | "En son değişen kazanır". Bir cihazda ilk girişte iki tarafta da ilerleme varsa kullanıcıya hangisinin kalacağı sorulur. |
| Doğru oranı | `question_stats` + `record_answer` | Her kullanıcının bir soruya **ilk** cevabı sayılır. 5 kişiden az çözümde yüzde gösterilmez. |
| Sıralama | `exam_results` + `exam_rank` | Yalnızca TUS formatı denemelerde, sorularının en az yarısı cevaplanmışsa. Her kullanıcının en iyi neti sayılır. Uygulama içi sıralamadır, ÖSYM değil. |
| Yorumlar | `comments`, `comment_reports` | Dakikada en fazla 3 yorum. 3 farklı şikâyet alan yorum otomatik gizlenir. Gizlenenleri Supabase panelinde `comments` tablosundan (`hidden = true`) inceleyebilirsin. |
| Yapay zekâ | `supabase/functions/explain` | Giriş zorunlu, günlük sınır var, sadece soru alanlarını kabul eder (genel sohbet aracı olarak kullanılamaz). |

## Bilinen sınırlar
- Aynı anda iki cihazda çalışılırsa, birleştirme yapılmaz; en son değişen cihazın kaydı geçerli olur.
- Moderasyon şimdilik topluluk şikâyetine dayalı; büyüdükçe bir yönetici ekranı gerekecek.
- Ücretsiz Supabase projesi 1 hafta hiç kullanılmazsa duraklatılır; panelden tek tıkla açılır.

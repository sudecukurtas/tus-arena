# TUS Arena – Mağaza Bilgileri

Google Play Console ve App Store Connect'e kopyalanacak metinler ve form cevapları.

## Temel bilgiler

| Alan | Değer |
|---|---|
| Uygulama adı | TUS Arena |
| Paket adı (Android) / Bundle ID (iOS) | `com.tusarena.app` — mağazada daha önce alınmışsa değiştirilmeli (`app.json`) |
| Kategori | Eğitim (Education) |
| Dil | Türkçe |
| Fiyat | Ücretsiz, uygulama içi satın alma yok, reklam yok |
| Gizlilik politikası | https://effulgent-tarsier-58587e.netlify.app/gizlilik.html |
| İletişim e-postası | _(doldurulacak — gizlilik sayfasındaki adresle aynı olmalı)_ |

## Kısa açıklama (Google Play, en fazla 80 karakter)

```
TUS hazırlık: 550 soru, TUS formatında deneme, akıllı tekrar ve bilgi kartları.
```
(79 karakter)

## Uzun açıklama (en fazla 4000 karakter)

```
TUS Arena, Tıpta Uzmanlık Sınavı'na (TUS) hazırlanan tıp öğrencileri, intörnler ve hekimler için hazırlanmış bir çalışma uygulamasıdır. Soru çöz, eksiklerini gör, unutmadan tekrar et.

📚 SORU BANKASI
• 11 branşta 550 vaka temelli soru: Anatomi, Fizyoloji, Biyokimya, Mikrobiyoloji, Patoloji, Farmakoloji, Dahiliye, Pediatri, Genel Cerrahi, Kadın Hastalıkları ve Doğum, Küçük Stajlar
• Her soruda ayrıntılı açıklama, kaynak ve "altın spot" bilgi
• Şık eleme, yıldızlama ve sesli okuma

📝 TUS FORMATINDA DENEME
• 200 soruluk tam deneme veya 100'er soruluk Temel / Klinik kitapçık
• Branş dağılımı gerçek sınava yakın, soru başına 1,5 dakika
• Ara verip kaldığın yerden devam et
• Temel ve Klinik net, branş branş karne, deneme gelişim grafiği

🔁 AKILLI TEKRAR
• Yanlış yaptığın sorular 1, 3 ve 7 gün arayla yeniden karşına gelir; 3 kez doğru çözünce hata defterinden çıkar
• Çözdüğün her sorunun altın spotu bilgi kartına dönüşür
• Bilgi kartlarında aralıklı tekrar: "Tekrar / Zor / İyi / Kolay" ile hafızana göre planlanır

📊 ANALİZ
• Branş haritası: zayıf, gelişen ve güçlü branşların
• 12 haftalık çalışma takvimi, günlük görevler ve seri
• Zayıf branşına odaklanan akıllı antrenman setleri

⚔️ YAPAY RAKİP DÜELLOSU
• Ligine uygun zorluktaki yapay rakiplere (bot) karşı 5 soruluk hızlı düellolar
• RP topla, Bronz İntörn'den Elmas Profesör'e yüksel

🔒 GİZLİLİK
• Hesap gerekmez, reklam ve takip yok
• Tüm ilerlemen yalnızca kendi cihazında saklanır
• İnternetsiz çalışır

Not: Sorular TUS tarzında hazırlanmış örnek vakalardır; ÖSYM'ye ait çıkmış sorular değildir. Uygulama ÖSYM ile bağlantılı değildir. Puan hesaplayıcı yaklaşık bir tahmin verir, resmi hesaplama değildir.
```

## Anahtar kelimeler (App Store, en fazla 100 karakter, virgülle)

```
tus,tıpta uzmanlık,soru bankası,tıp,deneme,intörn,hekim,anatomi,farmakoloji,patoloji,dahiliye
```

## Ekran görüntüleri

`docs/ekran-goruntuleri/` klasöründe, 1080×1920 (9:16) PNG. Google Play için 2–8 adet telefon görüntüsü yeterlidir.
App Store için ayrıca 6,9" (1320×2868) veya 6,7" (1290×2796) boyutunda görüntüler gerekir — iOS'a geçilirse üretilecek.

## Google Play – Veri güvenliği (Data safety) formu

| Soru | Cevap |
|---|---|
| Uygulama kullanıcı verisi topluyor mu veya paylaşıyor mu? | **Hayır** |
| Tüm kullanıcı verileri aktarım sırasında şifreleniyor mu? | Veri aktarılmadığı için geçerli değil |
| Kullanıcılar verilerinin silinmesini isteyebilir mi? | Veriler cihazda tutulur; uygulamayı silmek tüm verileri kaldırır |

Gerekçe: Uygulama yalnızca cihaz içi depolama (AsyncStorage) kullanır; ağ isteği, analitik, reklam SDK'sı veya hesap sistemi yoktur. "Toplama" tanımı cihazdan dışarı aktarılan verileri kapsadığından cevap Hayır'dır.

## İçerik derecelendirme (IARC) anketi

- Kategori: **Referans, Haberler veya Eğitim**
- Şiddet, cinsellik, küfür, kumar, uyuşturucu: **Hayır**
- Kullanıcılar arası etkileşim / içerik paylaşımı: **Hayır** (düello rakipleri bot)
- Konum paylaşımı: **Hayır**
- Dijital satın alma: **Hayır**
- Not: Tıbbi eğitim içeriğinde hastalık, ilaç ve zehirlenme bilgileri vardır; bu bilgilendirme amaçlı eğitim içeriğidir. Ankette "uyuşturucu kullanımını özendirme" sorusuna Hayır.

Beklenen sonuç: Herkes / 3+ (PEGI 3).

## Hedef kitle ve içerik

- Hedef yaş grubu: **18 yaş ve üzeri** (çocuklara yönelik değil)
- Reklam içeriyor mu: **Hayır**
- Uygulama erişimi: Tüm özellikler giriş yapmadan kullanılabilir (inceleme ekibine hesap bilgisi gerekmez)

## Sağlık uygulaması beyanı

Google Play bazı tıp/sağlık uygulamalarından ek beyan isteyebilir. TUS Arena teşhis veya tedavi aracı değil, **tıp eğitimi** uygulamasıdır. Uzun açıklamaya ve gerekirse beyana şu not eklenebilir:

> TUS Arena sınav hazırlığı amaçlı bir eğitim uygulamasıdır; tıbbi tavsiye, teşhis veya tedavi sunmaz.

## Kapalı test (yeni kişisel Play hesapları için)

Yeni kişisel geliştirici hesaplarında üretim yayınından önce kapalı test zorunlu olabilir (yazıldığı sırada: en az 12 test kullanıcısı, kesintisiz 14 gün). Güncel şartı Play Console'da kontrol et. Test kullanıcılarının Gmail adresleri bir test listesine eklenir ve onlara katılım bağlantısı gönderilir.

import { Flashcard, SpotNote } from '../types';
import { EXTRA_FLASHCARDS } from './cardBank';
import { EXTRA_SPOT_NOTES } from './spotBank';

const BASE_FLASHCARDS: Flashcard[] = [
  // ================= TEMEL TIP FLASHCARDS =================
  {
    id: 'fc-01',
    category: 'temel',
    subject: 'patoloji',
    subjectName: 'Patoloji',
    front: 'Aspirin veya NSAİİ kullanımı sonrası mide antrumunda gelişen mukozal erozyon ve kanamaların patolojik tanısı nedir?',
    back: 'Akut Erozif Gastrit (NSAİİ gastropatisi). Nötrofil infiltrasyonundan ziyade mukozal iskemi ve prostaglandin E2 sentez blokajı esastır.',
    keyConcept: 'PGE2 mukus ve bikarbonat salgısını artırarak korur. COX-1 inhibisyonu mukozayı savunmasız bırakır.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-02',
    category: 'temel',
    subject: 'farmakoloji',
    subjectName: 'Farmakoloji',
    front: 'Heparin doz takibinde kullanılan koagülasyon testi ve heparinin spesifik antidotu nedir?',
    back: 'Takip: aPTT (Aktive Parsiyel Tromboplastin Zamanı).\nAntidot: Protamin Sülfat (Pozitif yüklü bazik protein, negatif heparini nötralize eder).',
    keyConcept: 'Varfarin takibi: PT/INR. Varfarin antidotu: K Vitamini veya PCC (Protrombin Kompleks Konsantresi).',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-03',
    category: 'temel',
    subject: 'anatomi',
    subjectName: 'Anatomi',
    front: 'Apeks kordis (kalbin tepesi) hangi anatomik interkostal aralıkta ve hangi çizgide yer alır?',
    back: 'Sol 5. interkostal aralık (İKA), linea medioclavicularis (orta klavikula çizgisi) üzerinde.',
    keyConcept: 'Sol ventrikül tarafından oluşturulur. Mitral odak oskültasyonu burada yapılır.',
    frequency: 'Yuksek'
  },
  {
    id: 'fc-04',
    category: 'temel',
    subject: 'biyokimya',
    subjectName: 'Biyokimya',
    front: 'Glikolizin hız kısıtlayıcı basamağını katalizleyen enzim ve bu enzimin en güçlü allosterik aktivatörü nedir?',
    back: 'Enzim: Fosfofruktokinaz-1 (PFK-1).\nEn güçlü aktivatör: Fruktoz 2,6-bisfosfat (F-2,6-BP).',
    keyConcept: 'ATP ve Sitrat PFK-1\'i inhibe eder; AMP ve F-2,6-BP aktive eder.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-05',
    category: 'temel',
    subject: 'fizyoloji',
    subjectName: 'Fizyoloji',
    front: 'İskelet kasında aksiyon potansiyelinin sarkoplazmik retikuluma iletilmesinde rol oynayan T-tübül voltaj sensörü ve SR kalsiyum salınım kanalı hangileridir?',
    back: 'Voltaj sensörü: Dihidropiridin (DHP) reseptörü.\nKalsiyum salınım kanalı: Ryanodin (RyR1) reseptörü.',
    keyConcept: 'Malign hipertermide ryanodin reseptör (RyR1) gen mutasyonu mevcuttur; tedavide Dantrolen verilir.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-06',
    category: 'temel',
    subject: 'mikrobiyoloji',
    subjectName: 'Mikrobiyoloji',
    front: 'Katalaz pozitif, koagülaz pozitif, protein A içeren ve osteomiyelitin en sık etkeni olan Gram pozitif kok hangisidir?',
    back: 'Staphylococcus aureus. Protein A, immünoglobulin G\'nin Fc parçasına bağlanarak opsonizasyon ve fagositozu engeller.',
    keyConcept: 'Protein A, koagülaz ve enterotoksin S. aureus\'un en kilit TUS virülans faktörleridir.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-07',
    category: 'temel',
    subject: 'farmakoloji',
    subjectName: 'Farmakoloji',
    front: 'Parasetamol (Asetaminofen) intoksikasyonunda toksik metabolit NAPQI\'yi nötralize eden spesifik antidot nedir?',
    back: 'N-Asetilsistein (NAC). Karaciğerde tükenen glutatyon depolarını yenileyerek hepatotoksisiteyi önler.',
    keyConcept: 'İlk 8-10 saat içinde başlanan NAC tedavisi hepatik yetmezliği ve mortaliteyi belirgin önler.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-08',
    category: 'temel',
    subject: 'anatomi',
    subjectName: 'Anatomi',
    front: 'Karpal tünel sendromunda fleksör retinakulum altında sıkışan sinir ve etkilenen tenar kaslar hangileridir?',
    back: 'Sinir: Nervus medianus.\nKaslar: M. abductor pollicis brevis, M. opponens pollicis, M. flexor pollicis brevis (yüzeyel başı).',
    keyConcept: 'Elde ilk 3.5 parmağın palmar yüzünde parestezi ve tenar atrofisi (Maymun eli deformitesi).',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-09',
    category: 'temel',
    subject: 'patoloji',
    subjectName: 'Patoloji',
    front: 'Tümör süpresör genler arasında "Genomun Muhafızı" olarak bilinen ve Li-Fraumeni sendromunda mutasyona uğrayan gen hangisidir?',
    back: 'TP53 (p53 proteini). DNA hasarında p21 ekspresyonunu artırarak hücre döngüsünü G1/S fazında durdurur; onarılamazsa apoptoza yönlendirir.',
    keyConcept: 'İnsan malignitelerinin %50\'den fazlasında mutasyona uğrayan en yaygın tümör baskılayıcı gendir.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-10',
    category: 'temel',
    subject: 'biyokimya',
    subjectName: 'Biyokimya',
    front: 'Kolesterol biyosentezinde hız kısıtlayıcı basamağı katalizleyen ve Statin grubu ilaçların hedefi olan enzim nedir?',
    back: 'HMG-KoA Redüktaz (Hidroksimetilglutaril-KoA Redüktaz).',
    keyConcept: 'Statinler HMG-KoA Redüktazı kompetitif inhibe ederek hepatik LDL reseptör sentezini artırır.',
    frequency: 'Cok Yuksek'
  },

  // ================= KLİNİK TIP FLASHCARDS =================
  {
    id: 'fc-11',
    category: 'klinik',
    subject: 'dahiliye',
    subjectName: 'Dahiliye',
    front: 'Aort yetersizliğinde nabız basıncının genişlemesine bağlı görülen karakteristik periferal nabız ve oskültasyon bulgusu nedir?',
    back: 'Kollaps nabız (Corrigan nabzı / Sıçrayıcı nabız) ve mezodiyastolik Austin Flint üfürümü (rölatif mitral darlık).',
    keyConcept: 'Aort yetmezliğinde sistolik tansiyon yükselir, diyastolik dramatik düşer (Örn: 150/40 mmHg).',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-12',
    category: 'klinik',
    subject: 'dahiliye',
    subjectName: 'Dahiliye',
    front: 'Primer biliyer kolanjitte (PBK) en karakteristik otoantikor ve patoloji nedir?',
    back: 'Otoantikor: Anti-Mitokondriyal Antikor (AMA - %95 pozitif).\nPatoloji: İnterlobüler safra kanallarının otoimmün granülomatöz destrüksiyonu.',
    keyConcept: 'Orta yaşlı kadınlarda pruritus (kaşıntı), yorgunluk ve izole ALP yüksekliğinde akla gelmelidir. Tedavide Ursodeoksikolik asit kullanılır.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-13',
    category: 'klinik',
    subject: 'pediatri',
    subjectName: 'Pediatri',
    front: 'Yenidoğan döneminde mekonyum çıkışının 48 saati aşması ve rektal tuşede dışkı fışkırması hangi hastalığı düşündürür?',
    back: 'Hirschsprung Hastalığı (Konjenital Aganglionik Megakolon). Meissner ve Auerbach pleksuslarında ganglion hücre yokluğu.',
    keyConcept: 'Kesin tanı: Rektal emme biyopsisinde ganglion hücrelerinin izlenmemesi ve asetilkolinesteraz aktivite artışı.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-14',
    category: 'klinik',
    subject: 'pediatri',
    subjectName: 'Pediatri',
    front: 'Kızamık (Rubeola) hastalığında döküntü öncesi prodromal dönemde ağız içinde alt azı dişleri hizasında görülen patognomonik lezyon nedir?',
    back: 'Koplik Lekeleri (Eritematöz zemin üzerinde mavimsi-beyaz noktacıklar).',
    keyConcept: '3C belirtisi: Cough (Öksürük), Coryza (Nezle), Conjunctivitis (Konjonktivit) + Koplik lekesi.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-15',
    category: 'klinik',
    subject: 'genel_cerrahi',
    subjectName: 'Genel Cerrahi',
    front: 'Tıkanma sarılığı olan hastada ağrısız ele gelen safra kesesi (Courvoisier-Terrier bulgusu) öncelikle neyi düşündürür?',
    back: 'Pankreas başı karsinomu veya periampuller bölge tümörleri.',
    keyConcept: 'Koledok taşında kese genellikle kronik fibrozis nedeniyle genişleyemez; malign darlıkta ise ağrısız ve hidropik büyür.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-16',
    category: 'klinik',
    subject: 'kadin_dogum',
    subjectName: 'Kadın Hastalıkları ve Doğum',
    front: 'Ağrısız, parlak kırmızı vajinal kanama ile başvuran 32 haftalık gebede aksi ispat edilene kadar dışlanması gereken tanı ve KESİNLİKLE YAPILMAMASI gereken muayene nedir?',
    back: 'Tanı: Plasenta Previa.\nYapılmaması gereken: Parmakla Vajinal Tuşe (Spekülüm veya dijital muayene masif fatal kanamaya yol açabilir!).',
    keyConcept: 'Ağrılı kanama + Tahta karın = Plasenta Dekolmanı. Ağrısız kanama = Plasenta Previa.',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-17',
    category: 'klinik',
    subject: 'kucuk_stajlar',
    subjectName: 'Küçük Stajlar',
    front: 'Guillain-Barré Sendromunda (AIDP) lomber ponksiyonda saptanan karakteristik BOS bulgusu nedir?',
    back: 'Albümino-sitolojik disosiasyon (BOS hücre sayısı normal iken protein düzeyinin belirgin artması).',
    keyConcept: 'Simetrik assendan (ayaklardan yukarı tırmanan) kas güçsüzlüğü ve derin tendon reflekslerinin kaybı (Arefleksi).',
    frequency: 'Cok Yuksek'
  },
  {
    id: 'fc-18',
    category: 'klinik',
    subject: 'kucuk_stajlar',
    subjectName: 'Küçük Stajlar',
    front: 'Wolff-Parkinson-White (WPW) sendromunda EKG bulguları nelerdir?',
    back: 'Kısa PR aralığı (< 120 ms), QRS başlangıcında eğimli çentiklenme (Delta dalgası) ve genişlemiş QRS kompleksi.',
    keyConcept: 'Atriyum ile ventrikül arasındaki aksesuar iletim yolu (Kent demeti) nedeniyle ventriküller erken uyarılır (Pre-eksitasyon).',
    frequency: 'Cok Yuksek'
  }
];

const BASE_SPOT_NOTES: SpotNote[] = [
  {
    id: 'spot-01',
    category: 'temel',
    subject: 'farmakoloji',
    subjectName: 'Farmakoloji',
    title: 'TUS\'ta Soru Çıkaran Zehirlenme Antidotları',
    summary: 'Sınavlarda her yıl en az 1-2 soru doğrudan antidot tablolarından gelir.',
    points: [
      'Parasetamol -> N-Asetilsistein (NAC)',
      'Opioidler (Morfin, Eroin) -> Nalokson',
      'Benzodiazepinler (Diazepam vb.) -> Flumazenil',
      'Heparin -> Protamin Sülfat',
      'Varfarin -> K Vitamini / PCC',
      'Metanol ve Etilen Glikol -> Fomepizol / Etanol',
      'Beta Bloker -> Glukagon',
      'Organofosfat / Kolinesteraz zehirlenmesi -> Atropin + Pralidoksim (2-PAM)',
      'Karbonmonoksit (CO) -> %100 Hiperbarik Oksijen',
      'Demir intoksikasyonu -> Deferoksamin'
    ],
    mnemonic: 'ANTİDOT FORMÜLÜ: Glukagon Beta Blokere can verir; Flumazenil Benzoyu devirir!',
    badge: 'Sınavda %99 Çıkar'
  },
  {
    id: 'spot-02',
    category: 'temel',
    subject: 'patoloji',
    subjectName: 'Patoloji',
    title: 'Patognomonik Histopatolojik Cisimcikler',
    summary: 'Mikroskopik incelemede hastalığa doğrudan tanı koyduran cisimcikler:',
    points: [
      'Aschoff cisimciği & Anitschkow hücresi -> Akut Romatizmal Ateş (ARA)',
      'Psammoma cisimciği -> Papiller Tiroid Ca, Over Seröz Ca, Menenjiom, Mezotelyoma (PSaMMoma)',
      'Mallory-Denk cisimciği -> Alkolik hepatit (hasarlı sitokeratin filamanları)',
      'Lewy cisimciği (alfa-sinüklein) -> Parkinson Hastalığı ve Lewy Cisimcikli Demans',
      'Negri cisimciği (Purkinje ve hipokampus) -> Kuduz (Rabies)',
      'Auer rod (Auer çomakçığı) -> Akut Miyeloid Lösemi (AML - özellikle M3 / APL)',
      'Councilman cisimciği (Apoptozis) -> Akut viral hepatit ve sarı humma',
      'Birbeck granülleri (Tenis raketi görünümü) -> Langerhans Hücreli Histiyositoz'
    ],
    mnemonic: 'PSaMMoma: Papiller Tiroid, Seröz Over, Menenjiom, Mezotelyoma',
    badge: 'TUS Altın Kuralı'
  },
  {
    id: 'spot-03',
    category: 'temel',
    subject: 'biyokimya',
    subjectName: 'Biyokimya',
    title: 'Glikojen Depo Hastalıkları Özeti',
    summary: 'Eksik enzim ve klinik ipuçlarıyla 4 büyük glikojen depo tipi:',
    points: [
      'Tip I (Von Gierke): Glukoz-6-Fosfataz eksikliği. Ağır hipoglisemi, hepatomegali, laktik asidoz ve hiperürisemi.',
      'Tip II (Pompe): Lizozomal alfa-1,4-glukozidaz (asit maltaz). Masif kardiyomegali, kalp yetmezliği ve erken ölüm.',
      'Tip III (Cori): Dallandırıcı enzim defekti. Limit dekstrin birikimi, daha hafif seyirli hipoglisemi.',
      'Tip V (McArdle): Kas glikojen fosforilaz eksikliği. Egzersizle kas krampları, miyoglobinüri ve laktat artışının olmaması.'
    ],
    mnemonic: 'POMPE kalbi pompalar (Kardiyomegali); McArdle kasta kramp yapar!',
    badge: 'Klinik Spot'
  },
  {
    id: 'spot-04',
    category: 'temel',
    subject: 'anatomi',
    subjectName: 'Anatomi',
    title: 'Üst Ekstremite Sinir Lezyonları & Deformiteler',
    summary: 'Kırık seviyesi ve ortaya çıkan tipik el deformiteleri:',
    points: [
      'N. Radialis hasarı (Humerus şaft kırığı / Koltuk değneği felci) -> DÜŞÜK EL (El bilek ve parmak ekstansiyonu yok)',
      'N. Ulnaris hasarı (Medial epikondil kırığı / Guyon kanalı) -> PENÇE EL (Klips / Claw hand - 4. ve 5. parmak fleksiyonu)',
      'N. Medianus hasarı (Karpal tünel / Suprakondiler kırık) -> MAYMUN ELİ ve VAİZ ELİ (Tenar atrofi, ilk 3 parmak fleksiyon kaybı)',
      'N. Axillaris hasarı (Humerus cerrahi boyun kırığı / Omuz çıkığı) -> Deltoid felci ve omuz dış yanında duyu kaybı',
      'N. Thoracicus longus hasarı (Mastektomi aksiller diseksiyonu) -> M. Serratus anterior felci ve KANAT SKAPULA (Winged scapula)'
    ],
    mnemonic: 'DR. CUMA: Düşük el=Radialis, Claw=Ulnaris, Maymun el=Medianus, Axillaris=Deltoid',
    badge: 'Vaka Sorusu Favorisi'
  },
  {
    id: 'spot-05',
    category: 'klinik',
    subject: 'dahiliye',
    subjectName: 'Dahiliye',
    title: 'Dahiliye Sınavında En Çok Çıkan Triadlar & Pentadlar',
    summary: 'Klinik vaka sorularında doğrudan tanıya götüren bulgu demetleri:',
    points: [
      'Charcot Kolanjit Triadı: Sağ üst kadran ağrısı + Ateş + Sarılık (Reynolds Pentadı: + Şok + Bilinç bulanıklığı)',
      'Beck Triadı (Kardiyak Tamponad): Hipotansiyon + Boyun venöz dolgunluğu + Kalp seslerinin derinden gelmesi',
      'Virchow Triadı (Tromboz): Endotel hasarı + Hiperkoagülabilite + Kan akımında staz',
      'TTP (Trombotik Trombositopenik Purpura) Pentadı: Ateş + Trombositopeni + Mikroanjiyopatik hemolitik anemi (Şistositler) + Nörolojik bulgular + Renal yetmezlik (ADAMTS13 eksikliği)',
      'Whipple Triadı (İnsülinoma): Açlıkta hipoglisemi semptomları + Kan şekeri < 50 mg/dL + Glukoz verilince düzelme',
      'Cushing Triadı (Artmış KİBAS): Hipertansiyon + Bradikardi + Düzensiz solunum'
    ],
    mnemonic: 'BECK = Boğuk ses, Eksen düşüşü (Hipotansiyon), Ciddi venöz dolgunluk!',
    badge: 'TUS Triadları'
  },
  {
    id: 'spot-06',
    category: 'klinik',
    subject: 'pediatri',
    subjectName: 'Pediatri',
    title: 'Çocukluk Çağı Döküntülü Hastalıkları Ayırıcı Tanısı',
    summary: 'Ateş, döküntü sırası ve döküntünün morfolojisi:',
    points: [
      'Kızamık (Rubeola): 3-4 gün yüksek ateş, 3C (öksürük, nezle, konjonktivit), Koplik lekesi. Döküntü saç çizgisinden başlar, aşağı yayılır, kahverengi deskuamasyonla solar.',
      'Kızamıkçık (Rubella): Hafif ateş, suboksipital ve retroauriküler LAP. Döküntü hızla gelir, 3 günde solar, iz bırakmaz. Forchheimer lekeleri (yumuşak damakta).',
      'Altıncı Hastalık (Roseola Infantum / HHV-6): 3 gün boyunca çok yüksek ateş (febril konvülziyon sık!), ATEŞ ANİDEN DÜŞER VE DÖKÜNTÜ BAŞLAR!',
      'Kızıl (Grup A Streptokok - Pişik toksini): Pastia çizgileri (kıvrım yerlerinde hiperpigmente çizgiler), Beyaz çilek -> Kırmızı çilek dili, zımpara kağıdı döküntü.',
      'Suçiçeği (VZV): Aynı anda makül, papül, vezikül ve krut (Polimorfik döküntü / Yıldızlı gökyüzü manzarası). Kaşıntılıdır.'
    ],
    mnemonic: 'Roseola kuralı: Ateş düşer, döküntü güler! Suçiçeği: Gökyüzünde her faz bir arada.',
    badge: 'Pediatri Klasiği'
  },
  {
    id: 'spot-07',
    category: 'klinik',
    subject: 'genel_cerrahi',
    subjectName: 'Genel Cerrahi',
    title: 'Akut Karın Cerrahisinde Altın Kriterler',
    summary: 'Acil cerrahi kararlarında kılavuz bulgular:',
    points: [
      'Akut Apandisit: Viseral periumblikal ağrı -> 4-6 saatte sağ alt kadrana lokalize somatik ağrı (McBurney hassasiyeti). En sık neden erişkinde fekalit, çocukta lenfoid hiperplazi.',
      'Akut Mezenter İskemi: "Fizik muayene bulgusuyla orantısız şiddette dayanılmaz karın ağrısı" (Atriyal fibrilasyonlu hastada SMA embolisi). Altın standart anjiyografidir.',
      'Perfore Peptik Ülser: Ani başlayan bıçak saplanır tarzda ağrı, tahta karın, subdiyafragmatik serbest hava hilali.',
      'Akut Pankreatit Skorlamaları: Ranson kriterleri (Başvuru ve 48. saat parametreleri) ve Balthazar BT ciddiyet indeksi.'
    ],
    mnemonic: 'Mezenter İskemi = Şiddetli feryat var ama karın yumuşak!',
    badge: 'Cerrahi Spot'
  },
  {
    id: 'spot-08',
    category: 'klinik',
    subject: 'kadin_dogum',
    subjectName: 'Kadın Hastalıkları ve Doğum',
    title: 'Obstetrik Kanama ve Acil Yönetim',
    summary: 'Gebelik kanamaları ve kritik ayırt edici noktalar:',
    points: [
      'Plasenta Dekolmanı: Ağrılı, koyu renk kanama + Tahta sertliğinde hassas uterus + Fetal distres. En sık risk faktörü hipertansiyon/preeklampsidir.',
      'Plasenta Previa: Ağrısız, parlak kırmızı kanama + Yumuşak uterus. Kesinlikle vajinal tuşe yapılmaz!',
      'Uterus Rüptürü: Geçirilmiş sezaryen öyküsü, doğum eyleminde ani şiddetli yırtılma ağrısı, kontraksiyonların aniden durması ve fetal prezantasyon parçasının yukarı kaçması.',
      'Postpartum Kanama (PPH): En sık neden UTERUS ATONİSİDİR (%80). İlk basamak fundus masajı ve İ.V. Oksitosin infüzyonudur.'
    ],
    mnemonic: 'DEKOLMAN = Dertli (Ağrılı) + Koyu kanama. PREVİA = Parlak + Problemsiz (Ağrısız).',
    badge: 'Kadın Doğum Spot'
  }
];

export const FLASHCARDS_DATA: Flashcard[] = [...BASE_FLASHCARDS, ...EXTRA_FLASHCARDS];
export const SPOT_NOTES_DATA: SpotNote[] = [...BASE_SPOT_NOTES, ...EXTRA_SPOT_NOTES];

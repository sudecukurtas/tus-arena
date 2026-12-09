import { Question } from '../types';
import { FARMAKOLOJI_EXTRA, ANATOMI_EXTRA, FIZYOLOJI_EXTRA } from './questionBank/temel1';
import { BIYOKIMYA_EXTRA, MIKROBIYOLOJI_EXTRA, PATOLOJI_EXTRA } from './questionBank/temel2';
import { DAHILIYE_EXTRA, PEDIATRI_EXTRA } from './questionBank/klinik1';
import { CERRAHI_EXTRA, KADIN_DOGUM_EXTRA, KUCUK_STAJLAR_EXTRA } from './questionBank/klinik2';
import { FARMAKOLOJI_EXTRA2, ANATOMI_EXTRA2, FIZYOLOJI_EXTRA2 } from './questionBank/temel3';
import { BIYOKIMYA_EXTRA2, MIKROBIYOLOJI_EXTRA2, PATOLOJI_EXTRA2 } from './questionBank/temel4';
import { DAHILIYE_EXTRA2, PEDIATRI_EXTRA2 } from './questionBank/klinik3';
import { CERRAHI_EXTRA2, KADIN_DOGUM_EXTRA2, KUCUK_STAJLAR_EXTRA2 } from './questionBank/klinik4';

const BASE_QUESTIONS: Question[] = [
  // =========================================================================
  // 1. TEMEL TIP: FARMAKOLOJİ
  // =========================================================================
  {
    id: 'far-01',
    category: 'temel',
    subject: 'farmakoloji',
    subjectName: 'Farmakoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Hipertansiyon ve tip 2 diyabet tanılı 52 yaşında bir erkek hastada mikroalbüminüri saptanıyor.',
    questionText: 'Bu hastada renal hemodinamiği düzenleyerek glomerüler içi basıncı düşüren ve nefropati progresyonunu yavaşlatan ilk tercih antihipertansif ilaç grubu hangisidir?',
    options: [
      { id: 'A', text: 'Tiyazid grubu diüretikler' },
      { id: 'B', text: 'Dihidropiridin grubu kalsiyum kanal blokerleri' },
      { id: 'C', text: 'ACE inhibitörleri veya ARB grubu' },
      { id: 'D', text: 'Santral etkili alfa-2 agonistler' },
      { id: 'E', text: 'Beta-blokerler' }
    ],
    correctOptionId: 'C',
    explanation: 'ACE inhibitörleri ve ARB\'ler (Anjiyotensin Reseptör Blokerleri), efferent arteriyolde vazodilatasyon yaparak intraglomerüler kapiller basıncı düşürürler. Bu özellikleri sayesinde diyabetik ve nondiyabetik nefropatide proteinüriyi belirgin azaltır ve böbrek fonksiyonlarını korurlar.',
    referenceBook: 'Katzung Temel & Klinik Farmakoloji (Renin-Anjiyotensin Sistemi)',
    difficulty: 'kolay',
    highYieldTip: 'ACEi / ARB -> Efferent arteriyol dilatasyonu -> Glomerül içi filtrasyon basıncında azalma -> Nefroprotektif etki.'
  },
  {
    id: 'far-02',
    category: 'temel',
    subject: 'farmakoloji',
    subjectName: 'Farmakoloji',
    source: 'ornek_vaka',
    clinicalVignette: '34 yaşında bir kadın hasta majör depresyon tedavisi alırken şiddetli baş ağrısı, terleme, çarpıntı ve kan basıncında aşırı yükselme (190/110 mmHg) ile acil servise başvuruyor. Öyküsünden akşam yemeğinde eski kaşar peyniri ve kırmızı şarap tükettiği öğreniliyor.',
    questionText: 'Bu hastada hipertansif krize yol açan antidepresan ilaç ve mekanizma aşağıdakilerden hangisidir?',
    options: [
      { id: 'A', text: 'Fluoksetin - Serotonin geri alım inhibisyonu' },
      { id: 'B', text: 'Moklobemid - MAO-B selektif blokajı' },
      { id: 'C', text: 'Tranilsipromin / Fenelzin - Tiramin yıkımının MAO inhibisyonuyla engellenmesi' },
      { id: 'D', text: 'Venlafaksin - Dopamin reseptör agonizması' },
      { id: 'E', text: 'Amitriptilin - Muskarinik kolinerjik reseptör aşırı uyarımı' }
    ],
    correctOptionId: 'C',
    explanation: 'Non-selektif geri dönüşümsüz MAO inhibitörleri (Tranilsipromin, Fenelzin) bağırsak ve karaciğerdeki MAO-A enzimini bloke eder. Mayalı gıdalarda bol bulunan tiramin yıkılamaz, sistemik dolaşıma geçer ve sempatik uçlardan ani noradrenalin deşarjına neden olarak "Peynir Reaksiyonu" tablosu oluşturur.',
    referenceBook: 'Goodman & Gilman\'s Farmakolojik Temeller (Antidepresanlar)',
    difficulty: 'orta',
    highYieldTip: 'Peynir reaksiyonu tedavisinde acilde alfa bloker (Fentolamin) tercih edilir.'
  },
  {
    id: 'far-03',
    category: 'temel',
    subject: 'farmakoloji',
    subjectName: 'Farmakoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Atriyal fibrilasyon ve kalp yetmezliği nedeniyle digoksin kullanan 68 yaşında erkek hastada sarı-yeşil görme bozukluğu, bulantı ve ventriküler ekstrasistoller gelişiyor.',
    questionText: 'Digoksin intoksikasyonunu en çok tetikleyen ve miyokardın digoksine duyarlılığını artıran temel elektrolit bozukluğu hangisidir?',
    options: [
      { id: 'A', text: 'Hiperkalemi' },
      { id: 'B', text: 'Hipokalemi' },
      { id: 'C', text: 'Hipokalsemi' },
      { id: 'D', text: 'Hiperürisemi' },
      { id: 'E', text: 'Hiperkloremi' }
    ],
    correctOptionId: 'B',
    explanation: 'Digoksin, Na+/K+ ATPaz pompasında potasyum ile yarışır (kompetitif antagonizma). Hipokalemi durumunda potasyum pompadan çekildiği için digoksin pompaya daha güçlü bağlanır ve toksisite riski katlanarak artar.',
    referenceBook: 'Katzung Farmakoloji (Kardiyak Glikozitler)',
    difficulty: 'kolay',
    highYieldTip: 'Hipokalemi, hipomagnezemi ve hiperkalsemi -> Digoksin toksisitesini tetikler.'
  },
  {
    id: 'far-04',
    category: 'temel',
    subject: 'farmakoloji',
    subjectName: 'Farmakoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Akut derin ven trombozu tanısıyla standart fraksiyone olmayan heparin infüzyonu başlanan hastada ani masif burun ve diş eti kanaması gelişiyor.',
    questionText: 'Heparinin antikoagülan etkisini pozitif yüküyle hızla nötralize eden spesifik antidotu aşağıdakilerden hangisidir?',
    options: [
      { id: 'A', text: 'K vitamini (Fitonadion)' },
      { id: 'B', text: 'Protamin sülfat' },
      { id: 'C', text: 'İdarusizumab' },
      { id: 'D', text: 'Andeksanet alfa' },
      { id: 'E', text: 'Traneksamik asit' }
    ],
    correctOptionId: 'B',
    explanation: 'Heparin kuvvetli asidik ve negatif yüklü bir polianiyondur. Bazik ve pozitif yüklü bir protein olan Protamin sülfat ile stabil inaktif bir tuz kompleksi oluşturarak bağlanır ve antikoagülan etkiyi hızla geri çevirir.',
    referenceBook: 'Katzung Farmakoloji (Antikoagülanlar)',
    difficulty: 'kolay',
    highYieldTip: 'Heparin antidotu: Protamin sülfat | Dabigatran antidotu: İdarusizumab | Faktör Xa inhibitörleri antidotu: Andeksanet alfa.'
  },
  {
    id: 'far-05',
    category: 'temel',
    subject: 'farmakoloji',
    subjectName: 'Farmakoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Gram negatif basil üremesi olan hastaya aminoglikozid (gentamisin) ve vankomisin kombinasyonu başlanıyor.',
    questionText: 'Bu iki antibiyotik grubunun birlikte kullanımında sinerjistik olarak artan en önemli toksisite riski hangisidir?',
    options: [
      { id: 'A', text: 'Hepatotoksisite' },
      { id: 'B', text: 'Nefrotoksisite ve ototoksisite' },
      { id: 'C', text: 'Aplastik anemi' },
      { id: 'D', text: 'Kardiyotoksisite (QT uzaması)' },
      { id: 'E', text: 'Pulmoner fibrozis' }
    ],
    correctOptionId: 'B',
    explanation: 'Aminoglikozidler (Gentamisin, Amikasin) ve glikopeptidler (Vankomisin) her ikisi de proksimal tübül hücrelerinde birikerek akut tübüler nekroz (nefrotoksisite) ve koklear/vestibüler kıl hücrelerini hasarlayarak ototoksisiteye neden olurlar. Birlikte kullanımlarında bu toksisite riski katlanır.',
    referenceBook: 'Goodman & Gilman (Antibakteriyeller)',
    difficulty: 'orta',
    highYieldTip: 'Aminoglikozid + Vankomisin / Furosemid -> Nefrotoksisite ve Ototoksisite riski tavan yapar.'
  },

  // =========================================================================
  // 2. TEMEL TIP: ANATOMİ
  // =========================================================================
  {
    id: 'ana-01',
    category: 'temel',
    subject: 'anatomi',
    subjectName: 'Anatomi',
    source: 'ornek_vaka',
    clinicalVignette: 'Humerus cisim (korpus) kırığı geçiren bir hastada el bileği ve parmak ekstansiyonunun kaybolduğu ("Düşük el") ve başparmak sırtında duyu kaybı olduğu görülüyor.',
    questionText: 'Humerus şaft kırıklarında sulcus nervi radialis seviyesinde en sık hasarlanan sinir ve arter ikilisi hangisidir?',
    options: [
      { id: 'A', text: 'Nervus medianus - Arteria brachialis' },
      { id: 'B', text: 'Nervus ulnaris - Arteria collateralis ulnaris superior' },
      { id: 'C', text: 'Nervus axillaris - Arteria circumflexa humeri posterior' },
      { id: 'D', text: 'Nervus radialis - Arteria profunda brachii' },
      { id: 'E', text: 'Nervus musculocutaneus - Arteria axillaris' }
    ],
    correctOptionId: 'D',
    explanation: 'Humerus orta şaft kırıklarında sulcus nervi radialis\'te seyreden Nervus Radialis ve eşlik eden Arteria profunda brachii en sık yaralanan yapılardır. Hasarında el bileği ve parmak ekstansör kasları felç olur; klinik tablo tipik "Düşük El" (Wrist drop) manzarasıdır.',
    referenceBook: 'Moore Klinik Yönelimli Anatomi (Üst Ekstremite)',
    difficulty: 'kolay',
    highYieldTip: 'Humerus cerrahi boyun -> N. axillaris | Korpus -> N. radialis | Medial epikondil -> N. ulnaris.'
  },
  {
    id: 'ana-02',
    category: 'temel',
    subject: 'anatomi',
    subjectName: 'Anatomi',
    source: 'ornek_vaka',
    clinicalVignette: 'Fibula başı kırığı sonrası ayağını yerden kaldıramayan, dorsifleksiyon ve eversiyon yapamayan bir hastada tipik "Düşük Ayak" (Foot drop) deformitesi gelişiyor.',
    questionText: 'Collum fibulae çevresini dolanırken travmalara ve alçı basılarına en duyarlı olan periferik sinir hangisidir?',
    options: [
      { id: 'A', text: 'Nervus tibialis' },
      { id: 'B', text: 'Nervus peroneus (fibularis) communis' },
      { id: 'C', text: 'Nervus femoralis' },
      { id: 'D', text: 'Nervus obturatorius' },
      { id: 'E', text: 'Nervus saphenus' }
    ],
    correctOptionId: 'B',
    explanation: 'Nervus peroneus communis, fibula boynu etrafında son derece yüzeyel seyreder. Fibula kırıklarında, diz çıkıklarında veya sıkı bacak alçılarında kolayca basıya uğrar. Hasarında ön ve lateral kompartman kasları felç olur, ayak bileği dorsifleksiyon yapamaz (Düşük ayak).',
    referenceBook: 'Snell Klinik Anatomi (Alt Ekstremite)',
    difficulty: 'kolay',
    highYieldTip: 'Collum fibulae travması -> N. peroneus communis hasarı -> Düşük Ayak (Steppage yürüyüşü).'
  },
  {
    id: 'ana-03',
    category: 'temel',
    subject: 'anatomi',
    subjectName: 'Anatomi',
    source: 'ornek_vaka',
    clinicalVignette: 'Yutma güçlüğü, ses kısıklığı, öğürme refleksinde kayıp ve sternokleidomastoid kasında güçsüzlük saptanan hastanın kafa tabanı MRG\'sinde juguler foramen düzeyinde kitle saptanıyor.',
    questionText: 'Foramen jugulare\'den geçen kraniyal sinirler aşağıdakilerden hangisinde eksiksiz olarak verilmiştir?',
    options: [
      { id: 'A', text: 'CN VII, CN VIII, CN IX' },
      { id: 'B', text: 'CN IX (Glossofaringeus), CN X (Vagus), CN XI (Aksesorius)' },
      { id: 'C', text: 'CN X, CN XI, CN XII' },
      { id: 'D', text: 'CN V3, CN VII, CN IX' },
      { id: 'E', text: 'CN III, CN IV, CN VI' }
    ],
    correctOptionId: 'B',
    explanation: 'Foramen jugulare\'den Vena jugularis interna başlangıcı ile birlikte 9. (N. glossopharyngeus), 10. (N. vagus) ve 11. (N. accessorius) kraniyal sinirler geçer. Buradaki tümörlerde (Glomus jugulare vb.) Vernet Sendromu (9, 10, 11 parezisi) gelişir.',
    referenceBook: 'Moore Klinik Anatomi (Baş ve Boyun)',
    difficulty: 'orta',
    highYieldTip: 'Foramen jugulare = CN 9 + 10 + 11 + V. jugularis interna. (CN 12 Canalis hypoglossi\'den geçer!).'
  },
  {
    id: 'ana-04',
    category: 'temel',
    subject: 'anatomi',
    subjectName: 'Anatomi',
    source: 'ornek_vaka',
    clinicalVignette: 'Omuz ekleminde 0-15 derece abdüksiyonu başlatamayan bir voleybolcuda rotator cuff (rotatör manşet) kas yırtığı tespit ediliyor.',
    questionText: 'Kolun abdüksiyon hareketini ilk 15 derecede başlatan ve rotatör manşetin en sık yırtılan kası hangisidir?',
    options: [
      { id: 'A', text: 'M. deltoideus' },
      { id: 'B', text: 'M. supraspinatus' },
      { id: 'C', text: 'M. infraspinatus' },
      { id: 'D', text: 'M. subscapularis' },
      { id: 'E', text: 'M. teres minor' }
    ],
    correctOptionId: 'B',
    explanation: 'M. supraspinatus (N. suprascapularis tarafından innerve edilir), kolun abdüksiyonunu başlatan (ilk 15 derece) kastır. Akromion altındaki dar alanda sıkıştığı için rotatör manşet tendinitleri ve yırtıklarının açık ara en sık görüldüğü kastır.',
    referenceBook: 'Netter İnsan Anatomisi Atlası & Moore',
    difficulty: 'kolay',
    highYieldTip: 'Abdüksiyon: 0-15° M. supraspinatus | 15-90° M. deltoideus | 90° üzeri M. serratus anterior ve M. trapezius.'
  },

  // =========================================================================
  // 3. TEMEL TIP: FİZYOLOJİ
  // =========================================================================
  {
    id: 'fiz-01',
    category: 'temel',
    subject: 'fizyoloji',
    subjectName: 'Fizyoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Fizyoloji laboratuvarında bir deneğin renal plazma akımı (RPF) ve glomerüler filtrasyon değeri ölçülmektedir.',
    questionText: 'Böbreklerde glomerülden serbestçe filtre olan, tübüllerden ne reabsorbe edilen ne de sekrete edilen, bu nedenle GFR (Glomerüler Filtrasyon Değeri) tayininde altın standart kabul edilen madde hangisidir?',
    options: [
      { id: 'A', text: 'Para-aminohippürik asit (PAH)' },
      { id: 'B', text: 'İnülin' },
      { id: 'C', text: 'Glukoz' },
      { id: 'D', text: 'Üre' },
      { id: 'E', text: 'Albumin' }
    ],
    correctOptionId: 'B',
    explanation: 'İnülin eksojen bir polisakkarittir. Glomerülden serbestçe filtre olur, tübüllerden emilmez ve salgılanmaz. Bu yüzden klirensi doğrudan GFR\'ye eşittir. PAH ise tübüllerden neredeyse tamamen sekrete edildiği için Renal Plazma Akımını (RPF) ölçmede kullanılır.',
    referenceBook: 'Guyton ve Hall Tıbbi Fizyoloji (Böbrek Fizyolojisi)',
    difficulty: 'kolay',
    highYieldTip: 'GFR tayini altın standart = İnülin klirensi | RPF tayini = PAH klirensi.'
  },
  {
    id: 'fiz-02',
    category: 'temel',
    subject: 'fizyoloji',
    subjectName: 'Fizyoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Derin deniz dalgıcı yüzeye çok hızlı çıktığında dokularda nitrojen gaz kabarcıklarının oluşmasına bağlı şiddetli eklem ağrıları ve solunum sıkıntısı (Vurgun / Dekompresyon hastalığı) yaşıyor.',
    questionText: 'Bir gazın sıvı içerisindeki çözünürlüğünün, o gazın sıvının üzerindeki kısmi basıncı ile doğru orantılı olduğunu açıklayan temel fizik kuralı hangisidir?',
    options: [
      { id: 'A', text: 'Boyle Kanunu' },
      { id: 'B', text: 'Henry Kanunu' },
      { id: 'C', text: 'Dalton Kanunu' },
      { id: 'D', text: 'Fick Difüzyon Kanunu' },
      { id: 'E', text: 'Laplace Kanunu' },
    ],
    correctOptionId: 'B',
    explanation: 'Henry Kanunu: Sabit sıcaklıkta bir sıvıda çözünen gaz miktarı, o gazın sıvı üzerindeki kısmi basıncıyla doğru orantılıdır. Yüksek basınçta dokuda çözünen nitrojen, aniden basınç düşünce hızla gaz fazına geçip emboli oluşturur.',
    referenceBook: 'Guyton ve Hall Tıbbi Fizyoloji (Havacılık ve Derin Deniz Fizyolojisi)',
    difficulty: 'orta',
    highYieldTip: 'Henry kanunu: Gaz basıncı artarsa sıvıdaki çözünürlüğü artar (Dekompresyon / Vurgun patogenezi).'
  },
  {
    id: 'fiz-03',
    category: 'temel',
    subject: 'fizyoloji',
    subjectName: 'Fizyoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Kalp yetmezliği olan bir hastada ventrikül diyastol sonu hacminin (preload) artması ile birlikte ventrikül kas liflerinin gerilerek bir sonraki sistolde daha güçlü kasıldığı izleniyor.',
    questionText: 'Diyastol sonu lif uzunluğu ile kalp kasının kasılma gücü arasındaki bu ilişkiyi tanımlayan temel kardiyovasküler mekanizma nedir?',
    options: [
      { id: 'A', text: 'Bainbridge refleksi' },
      { id: 'B', text: 'Frank-Starling kanunu' },
      { id: 'C', text: 'Bowditch merdiven etkisi' },
      { id: 'D', text: 'Cushing refleksi' },
      { id: 'E', text: 'Bezold-Jarisch refleksi' }
    ],
    correctOptionId: 'B',
    explanation: 'Frank-Starling mekanizması: Ventrikül doluşu (diyastol sonu hacim/preload) arttıkça, miyokard lifleri gerilir; aktin-miyozin örtüşmesi optimal seviyeye yaklaşır ve atım hacmi (stroke volume) artar.',
    referenceBook: 'Berne & Levy Fizyoloji (Kardiyovasküler Sistem)',
    difficulty: 'kolay',
    highYieldTip: 'Preload artışı -> Lif uzunluğu artışı -> Kontraktilitede artış = Frank-Starling Yasası.'
  },

  // =========================================================================
  // 4. TEMEL TIP: BİYOKİMYA
  // =========================================================================
  {
    id: 'biy-01',
    category: 'temel',
    subject: 'biyokimya',
    subjectName: 'Biyokimya',
    source: 'ornek_vaka',
    clinicalVignette: 'Hayatın ilk günlerinde letarji, kusma, koma ve aşırı hiperamonyemi tablosuyla getirilen erkek bebekte orotik asidüri saptanıyor.',
    questionText: 'Üre döngüsünün X\'e bağlı resesif kalıtılan, hem hiperamonyemiye hem de pirimidin yoluna kayarak idrarda orotik asit atılımına yol açan kilit enzim eksikliği hangisidir?',
    options: [
      { id: 'A', text: 'Karbamoil fosfat sentaz I (CPS-I)' },
      { id: 'B', text: 'Ornitin transkarbamoilaz (OTC)' },
      { id: 'C', text: 'Arjininosüksinat sentetaz' },
      { id: 'D', text: 'Arjinaz' },
      { id: 'E', text: 'N-asetilglutamat sentaz' }
    ],
    correctOptionId: 'B',
    explanation: 'Üre döngüsü hastalıklarının neredeyse tamamı otozomal resesif iken Ornitin Transkarbamoilaz (OTC) eksikliği X\'e bağlı resesiftir. Mitokondride biriken karbamoil fosfat sitoplazmaya sızar ve pirimidin sentezine girerek orotik asit sentezini tetikler (Orotik asit artışı + Hiperamonyemi).',
    referenceBook: 'Harper Biyokimya & Lippincott (Aminoasit Metabolizması)',
    difficulty: 'orta',
    highYieldTip: 'Orotik asit yüksek + Amonyak yüksek = OTC eksikliği. Orotik asit yüksek + Megaloblastik anemi = Herediter orotik asidüri (amonyak normaldir!).'
  },
  {
    id: 'biy-02',
    category: 'temel',
    subject: 'biyokimya',
    subjectName: 'Biyokimya',
    source: 'ornek_vaka',
    clinicalVignette: '3 aylık bir bebekte masif hepatomegali, laktik asidoz, hiperürisemi ve açlıkta ağır hipoglisemi krizleri saptanıyor. Karaciğer biyopsisinde aşırı miktarda yapısal olarak normal glikojen biriktiği görülüyor.',
    questionText: 'Glikojenoliz ve glukoneogenezin ortak son basamağını katalizleyen enzim eksikliğine bağlı gelişen Von Gierke (Tip 1 Glikojen Depo) hastalığında eksik enzim nedir?',
    options: [
      { id: 'A', text: 'Glikojen fosforilaz' },
      { id: 'B', text: 'Glukoz-6-fosfataz' },
      { id: 'C', text: 'Alfa-1,4-glukozidaz (Asit maltaz)' },
      { id: 'D', text: 'Dallandırıcı enzim' },
      { id: 'E', text: 'Fosfofruktokinaz-1' }
    ],
    correctOptionId: 'B',
    explanation: 'Von Gierke (Tip 1a Glikojen Depo Hastalığı), karaciğer ve böbrekteki Glukoz-6-fosfataz eksikliğidir. Glukoz-6-fosfat serbest glukoza dönüştürülemediği için açlıkta derin hipoglisemi gelişir. Glukoz-6-fosfat birikimi laktik asit, ürik asit ve trigliserid sentezini patlatır.',
    referenceBook: 'Lippincott Görsel Biyokimya (Glikojen Metabolizması)',
    difficulty: 'kolay',
    highYieldTip: 'Von Gierke: Glukoz-6-Fosfataz eksikliği + Ağır açlık hipoglisemisi + Hepatomegali + Laktik asidoz + Ürik asit yüksekliği.'
  },
  {
    id: 'biy-03',
    category: 'temel',
    subject: 'biyokimya',
    subjectName: 'Biyokimya',
    source: 'ornek_vaka',
    clinicalVignette: 'Açık tenli, sarı saçlı ve mavi gözlü, idrarında küf kokusu (fare kokusu) olan 6 aylık bebekte mikrosefali ve motor gerilik tespit ediliyor.',
    questionText: 'Fenilalanin hidroksilaz enzim eksikliğinde kofaktör olarak görev yapan ve atipik fenilketonüri olgularında eksikliği araştırılan molekül hangisidir?',
    options: [
      { id: 'A', text: 'Piridoksal fosfat (B6)' },
      { id: 'B', text: 'Tetrahidrobiopterin (BH4)' },
      { id: 'C', text: 'Tiamin pirofosfat (B1)' },
      { id: 'D', text: 'Biotin (B7)' },
      { id: 'E', text: 'S-adenozilmetiyonin (SAM)' }
    ],
    correctOptionId: 'B',
    explanation: 'Fenilalaninin tirozine dönüşümünde Fenilalanin hidroksilaz enzimi Tetrahidrobiopterin (BH4) kofaktörünü kullanır. BH4 sentez veya dihidrobiopterin redüktaz defektleri atipik fenilketonüriye yol açar (Dopamin ve serotonin sentezi de bozulur).',
    referenceBook: 'Harper Resimli Biyokimya',
    difficulty: 'orta',
    highYieldTip: 'Fenilketonüri kofaktörü: Tetrahidrobiopterin (BH4). Eksikliğinde tirosin esansiyel hale gelir!'
  },

  // =========================================================================
  // 5. TEMEL TIP: MİKROBİYOLOJİ
  // =========================================================================
  {
    id: 'mik-01',
    category: 'temel',
    subject: 'mikrobiyoloji',
    subjectName: 'Mikrobiyoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Geniş spektrumlu sefalosporin tedavisi alan 65 yaşındaki hastada sarımsı-beyaz psödomembranlarla kaplı kolon mukozası ve bol sulu ishal gelişiyor.',
    questionText: 'Psödomembranöz enterokolitin temel etkeni olan Clostridioides difficile patogenezinde enterotoksin (Toksin A) ve sitotoksin (Toksin B) hangi hücresel mekanizmayı hedef alır?',
    options: [
      { id: 'A', text: 'Adenilat siklazı ADP-ribozilasyon ile aşırı aktive etmek' },
      { id: 'B', text: 'Rho GTPaz ailesini UDP-glukozilasyon ile inaktive ederek aktin hücre iskeletini parçalamak' },
      { id: 'C', text: '60S ribozomal alt birimi inaktive ederek protein sentezini durdurmak' },
      { id: 'D', text: 'GABA ve glisin salınımını engelleyerek spastik felç yapmak' },
      { id: 'E', text: 'Glikoprotein reseptörlerine bağlanarak por oluşturmak' }
    ],
    correctOptionId: 'B',
    explanation: 'C. difficile Toksin A (enterotoksin) ve Toksin B (sitotoksin), küçük GTP bağlayan Rho proteinlerini glukozilleyerek inaktive eder. Aktin polimerizasyonu bozulur, hücreler arası sıkı bağlantılar (tight junction) kopar, apoptoz ve ağır epitel nekrozu meydana gelir.',
    referenceBook: 'Murray Tıbbi Mikrobiyoloji (Anaerop Gram Pozitif Basiller)',
    difficulty: 'zor',
    highYieldTip: 'C. difficile toksin mekanizması: Rho proteinlerinin glukozilasyonu -> Aktin filament hasarı.'
  },
  {
    id: 'mik-02',
    category: 'temel',
    subject: 'mikrobiyoloji',
    subjectName: 'Mikrobiyoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Otelde konaklama sonrası yüksek ateş, kuru öksürük, konfüzyon, hiponatremi ve ishal tablosu ile başvuran hastanın balgam Gram boyamasında belirgin lökosit izlenirken bakteri saptanamıyor.',
    questionText: 'BCYE (Buffered Charcoal Yeast Extract) besiyerinde L-sistein ve demir varlığında üreyen, idrar antijen testi ile hızla tanı konulan atipik pnömoni etkeni hangisidir?',
    options: [
      { id: 'A', text: 'Mycoplasma pneumoniae' },
      { id: 'B', text: 'Legionella pneumophila' },
      { id: 'C', text: 'Chlamydia pneumoniae' },
      { id: 'D', text: 'Coxiella burnetii' },
      { id: 'E', text: 'Klebsiella pneumoniae' }
    ],
    correctOptionId: 'B',
    explanation: 'Legionella pneumophila (Lejyoner hastalığı), su sistemleri ve klimalardan bulaşır. Pnömoniye ek olarak hiponatremi, ishal ve MSS bulguları tipiktir. Üremek için L-sistein ve demire (BCYE besiyeri) ihtiyaç duyar. İdrar antijen testi (serogrup 1) en hızlı tanı yöntemidir.',
    referenceBook: 'Jawetz, Melnick & Adelberg Tıbbi Mikrobiyoloji',
    difficulty: 'orta',
    highYieldTip: 'Legionella = BCYE besiyeri (Sistein + Demir) + İdrar antijeni + Hiponatremi + Su depoları/Klimalar.'
  },
  {
    id: 'mik-03',
    category: 'temel',
    subject: 'mikrobiyoloji',
    subjectName: 'Mikrobiyoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Boğaz ağrısı, ateş ve yaygın servikal lenfadenopatisi olan 19 yaşındaki üniversite öğrencisinin periferik yaymasında atipik mononükleer hücreler (Downey hücreleri / uyarılmış sitotoksik T hücreleri) görülüyor.',
    questionText: 'B lenfositlerindeki CD21 reseptörüne bağlanarak Enfeksiyöz Mononükleoz tablosu oluşturan ve Burkitt lenfoma ile nazofarenks karsinomunda onkojenik rol oynayan virüs hangisidir?',
    options: [
      { id: 'A', text: 'Sitomegalovirüs (CMV)' },
      { id: 'B', text: 'Epstein-Barr Virüsü (EBV - HHV-4)' },
      { id: 'C', text: 'Human Herpes Virüs 6 (HHV-6)' },
      { id: 'D', text: 'Parvovirüs B19' },
      { id: 'E', text: 'Kızamıkçık virüsü' }
    ],
    correctOptionId: 'B',
    explanation: 'EBV, B lenfosit yüzeyindeki CD21 (CR2) reseptörüne bağlanarak hücreyi enfekte eder. B lenfosit proliferasyonuna yanıt olarak reaktif Sitotoksik T lenfositleri (CD8+) prolifere olur (periferik yaymadaki atipik Downey hücreleri T lenfositleridir!). Heterofil antikor (Monospot) testi pozitiftir.',
    referenceBook: 'Murray Tıbbi Mikrobiyoloji (Herpesvirüsler)',
    difficulty: 'kolay',
    highYieldTip: 'EBV: CD21 reseptörü + Downey hücresi (Reaktif CD8+ T lenfosit) + Burkitt lenfoma & Nazofarenks ca.'
  },

  // =========================================================================
  // 6. TEMEL TIP: PATOLOJİ
  // =========================================================================
  {
    id: 'pat-01',
    category: 'temel',
    subject: 'patoloji',
    subjectName: 'Patoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Ağrısız servikal lenfadenopati nedeniyle biyopsi yapılan 26 yaşındaki erkek hastada baykuş gözü manzaralı çift nükleuslu dev hücreler (Reed-Sternberg hücreleri) ve CD15+, CD30+ immün boyanma saptanıyor.',
    questionText: 'Bu hastada en olası tanı aşağıdakilerden hangisidir?',
    options: [
      { id: 'A', text: 'Burkitt Lenfoma' },
      { id: 'B', text: 'Hodgkin Lenfoma' },
      { id: 'C', text: 'Folliküler Lenfoma' },
      { id: 'D', text: 'Kronik Lenfositer Lösemi' },
      { id: 'E', text: 'Multipl Miyelom' }
    ],
    correctOptionId: 'B',
    explanation: 'Reed-Sternberg (RS) hücreleri Hodgkin Lenfomanın patognomonik tanısal hücresidir. Klasik Hodgkin lenfomada RS hücreleri karakterize olarak CD15 ve CD30 pozitiftir; CD45 ve CD20 ise genellikle negatiftir.',
    referenceBook: 'Robbins ve Cotran Hastalığın Patolojik Temeli (Hematopoetik Sistem)',
    difficulty: 'kolay',
    highYieldTip: 'Hodgkin Lenfoma: Reed-Sternberg hücresi + CD15(+) + CD30(+) + Eozinofillerden zengin reaktif zemin.'
  },
  {
    id: 'pat-02',
    category: 'temel',
    subject: 'patoloji',
    subjectName: 'Patoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Tiroid nodülü saptanan hastanın ince iğne aspirasyon biyopsisinde buzlu cam nükleus (Orphan Annie gözü), nükleer oluklanma ve konsantrik lameller kalsifikasyonlar (Psammoma cisimcikleri) izleniyor.',
    questionText: 'En sık görülen ve prognozu en iyi olan tiroid malignitesi aşağıdakilerden hangisidir?',
    options: [
      { id: 'A', text: 'Folliküler karsinom' },
      { id: 'B', text: 'Papiller tiroid karsinomu' },
      { id: 'C', text: 'Medüller tiroid karsinomu' },
      { id: 'D', text: 'Anaplastik karsinom' },
      { id: 'E', text: 'Hurthle hücreli karsinom' }
    ],
    correctOptionId: 'B',
    explanation: 'Papiller tiroid karsinomu (PTK), en sık görülen tiroid kanseridir. Tanı nükleer özelliklerle (Orphan Annie nükleus, nükleer inklüzyon ve oluklanma) konur. Psammoma cisimcikleri (konsantrik lameller kalsifiye papiller yapılar) karakteristiktir. Lenfojen yolla metastaz yapar.',
    referenceBook: 'Robbins Temel Patoloji (Endokrin Sistem)',
    difficulty: 'kolay',
    highYieldTip: 'Papiller Ca: Orphan Annie gözü + Psammoma cisimcikleri + BRAF mutasyonu + Lenfatik metastaz.'
  },
  {
    id: 'pat-03',
    category: 'temel',
    subject: 'patoloji',
    subjectName: 'Patoloji',
    source: 'ornek_vaka',
    clinicalVignette: 'Akut böbrek yetmezliği ve hemoptizi (alveoler kanama) ile başvuran hastanın böbrek biyopsisinde glomerül bazal membranında (GBM) düzgün çizgisel (lineer) IgG ve C3 birikimi izleniyor.',
    questionText: 'Tip IV kollajenin alfa-3 zincirine karşı otoantikorlarla karakterize olan Goodpasture Sendromu hangi aşırı duyarlılık (hipersensitivite) reaksiyonu tipindedir?',
    options: [
      { id: 'A', text: 'Tip I (Anafilaktik / IgE aracılı)' },
      { id: 'B', text: 'Tip II (Dokuye özgü antikor aracılı sitotoksik)' },
      { id: 'C', text: 'Tip III (İmmün kompleks aracılı)' },
      { id: 'D', text: 'Tip IV (Hücresel / Gecikmiş tip)' },
      { id: 'E', text: 'Tip V (Granülomatöz)' }
    ],
    correctOptionId: 'B',
    explanation: 'Goodpasture Sendromunda antikorlar doğrudan glomerül ve alveol bazal membranındaki Tip IV kollajen antijenlerine bağlanır. İmmünofloresanda tipik "Lineer / Düzgün Çizgisel" patern verir. Bu tablo antikor aracılı sitotoksisite yani Tip II Aşırı Duyarlılık Reaksiyonudur.',
    referenceBook: 'Robbins Patoloji (İmmünopatoloji ve Renal Patoloji)',
    difficulty: 'orta',
    highYieldTip: 'Lineer GBM boyanması = Tip II hipersensitivite (Goodpasture). Granüler boyanma = Tip III hipersensitivite (PSGN, SLE).'
  },

  // =========================================================================
  // 7. KLİNİK TIP: DAHİLİYE
  // =========================================================================
  {
    id: 'dah-01',
    category: 'klinik',
    subject: 'dahiliye',
    subjectName: 'Dahiliye',
    source: 'ornek_vaka',
    clinicalVignette: 'Tip 1 diyabetli 19 yaşında genç hasta bulantı, kusma, karın ağrısı ve Kussmaul solunumu ile acile getiriliyor. Kan gazında pH: 7.15, HCO3: 10 mEq/L, kan şekeri: 480 mg/dL ve idrarda keton (+++) saptanıyor.',
    questionText: 'Diyabetik Ketoasidoz (DKA) acil tedavisinde serum potasyum değeri kaç mEq/L\'nin altında ise İNTRAVENÖZ İNSÜLİN BAŞLANMAZ, öncelikle potasyum replasmanı yapılır?',
    options: [
      { id: 'A', text: '2.5 mEq/L' },
      { id: 'B', text: '3.3 mEq/L' },
      { id: 'C', text: '4.0 mEq/L' },
      { id: 'D', text: '4.5 mEq/L' },
      { id: 'E', text: '5.0 mEq/L' }
    ],
    correctOptionId: 'B',
    explanation: 'İnsülin potasyumu hücre içine sokar ve serum K+ seviyesini hızla düşürür. Eğer serum K+ < 3.3 mEq/L iken insülin verilirse letal aritmiler ve kardiyak arrest gelişebilir! Bu nedenle K+ < 3.3 mEq/L ise önce potasyum replasmanı yapılır, K+ > 3.3 olunca insülin başlanır.',
    referenceBook: 'Harrison İç Hastalıkları İlkeleri (Diyabet ve Metabolizma)',
    difficulty: 'orta',
    highYieldTip: 'DKA kuralı: K+ < 3.3 ise İNSÜLİN VERİLMEZ! Önce potasyum düzeltilir.'
  },
  {
    id: 'dah-02',
    category: 'klinik',
    subject: 'dahiliye',
    subjectName: 'Dahiliye',
    source: 'ornek_vaka',
    clinicalVignette: 'Prostetik kalp kapağı olan hastada 3 haftadır süren ateş, yeni duyulan üfürüm, tırnak altında kıymık kanamaları (splinter hemoraji) ve parmak uçlarında ağrılı kırmızı nodüller (Osler nodülleri) gelişiyor.',
    questionText: 'İnfektif endokardit tanısında Duke kriterlerine göre minör kriterlerden olan "immünolojik fenomenler" arasında hangisi yer alır?',
    options: [
      { id: 'A', text: 'Janeway lezyonları' },
      { id: 'B', text: 'Roth lekeleri ve Osler nodülleri' },
      { id: 'C', text: 'Dalak enfarktüsü' },
      { id: 'D', text: 'Mikotik anevrizma' },
      { id: 'E', text: 'Splinter hemoraji' }
    ],
    correctOptionId: 'B',
    explanation: 'Duke kriterlerinde: Janeway lezyonları, mikotik anevrizma, splinter hemoraji VASKÜLER fenomenlerdir (ağrısız embolik). Osler nodülleri, Roth lekeleri ve Glomerulonefrit ise İMMÜNOLOJİK fenomenlerdir (antijen-antikor kompleksi çöker, ağrılıdır).',
    referenceBook: 'Harrison İç Hastalıkları & Cecil Medicine',
    difficulty: 'orta',
    highYieldTip: 'İnfektif Endokardit: Osler nodülleri + Roth lekeleri = İMMÜNOLOJİK | Janeway lezyonları = VASKÜLER.'
  },
  {
    id: 'dah-03',
    category: 'klinik',
    subject: 'dahiliye',
    subjectName: 'Dahiliye',
    source: 'ornek_vaka',
    clinicalVignette: 'Yaygın eklem ağrısı, malar raş (kelebek döküntü), proteinüri ve pansitopenisi olan genç kadın hastada ANA (antinükleer antikor) pozitif saptanıyor.',
    questionText: 'Sistemik Lupus Eritematozus (SLE) hastalığında nefrit gelişimi ve hastalık aktivitesi (alevlenme) ile en korele otoantikor hangisidir?',
    options: [
      { id: 'A', text: 'Anti-Smith (Anti-Sm)' },
      { id: 'B', text: 'Anti-dsDNA' },
      { id: 'C', text: 'Anti-Ro (SSA)' },
      { id: 'D', text: 'Anti-Sentromer' },
      { id: 'E', text: 'Anti-Histon' }
    ],
    correctOptionId: 'B',
    explanation: 'Anti-Smith antikoru SLE için en spesifik antikordur ancak hastalık aktivitesini takip etmez. Anti-dsDNA ise hem SLE\'ye son derece spesifiktir hem de lupus nefriti varlığı ve hastalık aktivitesiyle doğrudan paralellik gösterir (Alevlenmede titresi artar, kompleman düşer).',
    referenceBook: 'Harrison İç Hastalıkları (Romatoloji / SLE)',
    difficulty: 'kolay',
    highYieldTip: 'SLE aktivite takibi & Lupus Nefriti = Anti-dsDNA düzeyi artar + C3/C4 kompleman düşer.'
  },

  // =========================================================================
  // 8. KLİNİK TIP: PEDİATRİ
  // =========================================================================
  {
    id: 'ped-01',
    category: 'klinik',
    subject: 'pediatri',
    subjectName: 'Pediatri',
    source: 'ornek_vaka',
    clinicalVignette: '3 yaşında erkek çocuk 5 gündür düşmeyen yüksek ateş, bilateral pürülan olmayan konjonktivit, dudaklarda kuruma-çatlama ve çilek dili, el-ayak sırtında indüratif ödem ve tek taraflı servikal lenfadenopati ile getiriliyor.',
    questionText: 'Kawasaki Hastalığı tanısı konulan bu hastada koroner arter anevrizması gelişimini önlemek için ilk 10 gün içinde verilmesi gereken standart tedavi protokolü hangisidir?',
    options: [
      { id: 'A', text: 'Yüksek doz Prednizolon + Siklofosfamid' },
      { id: 'B', text: 'İntravenöz İmmünoglobulin (IVIG) + Yüksek doz Aspirin' },
      { id: 'C', text: 'Metotreksat + Biyolojik anti-TNF ajanlar' },
      { id: 'D', text: 'Plazmaferez + Heparin infüzyonu' },
      { id: 'E', text: 'Sadece oral antibiyotik (Ampisilin-Sulbaktam)' }
    ],
    correctOptionId: 'B',
    explanation: 'Kawasaki Hastalığı çocukluk çağının en sık edinsel kalp hastalığı nedenidir. Koroner anevrizma riskini %25\'lerden %3-5\'lere indiren kanıtlanmış tedavi tek doz 2 g/kg IVIG ve antiinflamatuar dozda (80-100 mg/kg/gün) Aspirin kombinasyonudur.',
    referenceBook: 'Nelson Pediatri (Vaskülitler)',
    difficulty: 'kolay',
    highYieldTip: 'Kawasaki: Ateş >= 5 gün + 4 kriter. Tedavi: IVIG (2 g/kg) + Aspirin. Aşı takviminde canlı aşılar 11 ay ertelenir!'
  },
  {
    id: 'ped-02',
    category: 'klinik',
    subject: 'pediatri',
    subjectName: 'Pediatri',
    source: 'ornek_vaka',
    clinicalVignette: '2 yaşında çocuk gece aniden başlayan havlar tarzda öksürük (barking cough), inspiratuar stridor ve ses kısıklığı ile acile getiriliyor. Çekilen ön-arka boyun grafisinde subglottik alanda huni tarzı daralma ("Çan kulesi" / Steeple sign) izleniyor.',
    questionText: 'Krup (Akut Laringotrakeobronşit) tablosunun en sık viral etkeni aşağıdakilerden hangisidir?',
    options: [
      { id: 'A', text: 'Respiratuar Sinsityal Virüs (RSV)' },
      { id: 'B', text: 'Parainfluenza virüs tip 1' },
      { id: 'C', text: 'Adenovirüs' },
      { id: 'D', text: 'Rinovirüs' },
      { id: 'E', text: 'Epstein-Barr Virüsü' }
    ],
    correctOptionId: 'B',
    explanation: 'Krup (Akut Laringotrakeit) tablosunun açık ara en sık (%75) etkeni Parainfluenza virüsüdür (özellikle Tip 1). Havlar tarzda öksürük, stridor ve Steeple belirtisi tipiktir. Tedavide tek doz oral/IM Deksametazon ve gerekirse nebulize rasemik epinefrin verilir.',
    referenceBook: 'Nelson Pediatri (Solunum Sistemi Hastalıkları)',
    difficulty: 'kolay',
    highYieldTip: 'Krup = Parainfluenza + Havlar öksürük + Steeple sign. Bronşiolit = RSV + Hışıltı (Wheezing).'
  },
  {
    id: 'ped-03',
    category: 'klinik',
    subject: 'pediatri',
    subjectName: 'Pediatri',
    source: 'ornek_vaka',
    clinicalVignette: 'Ağlama ve beslenme sırasında morarma (siyanoz atakları) yaşayan ve çömelerek (squatting) rahatlayan 8 aylık bebekte telekardiyografide sağ ventrikül hipertrofisine bağlı "Tahta pabuç" (Coeur en sabot) kalp konfigürasyonu görülüyor.',
    questionText: 'Fallot Tetralojisinde (TOF) siyanozun derecesini ve prognozu belirleyen en kritik anatomik komponent hangisidir?',
    options: [
      { id: 'A', text: 'Ventriküler Septal Defekt (VSD) genişliği' },
      { id: 'B', text: 'Sağ ventrikül çıkım yolu obstrüksiyonu (Pulmoner stenoz) derecesi' },
      { id: 'C', text: 'Aortun dekstropozisyonu (ata biner aort)' },
      { id: 'D', text: 'Atriyal Septal Defekt varlığı' },
      { id: 'E', text: 'Patent Duktus Arteriyozus genişliği' }
    ],
    correctOptionId: 'B',
    explanation: 'Fallot Tetralojisi 4 bileşenden oluşur: VSD, Pulmoner Stenoz, Sağ Ventrikül Hipertrofisi ve Aort Dekstropozisyonu. Klinik gidişatı, sağdan sola şant miktarını ve siyanozun ağırlığını belirleyen yegane faktör Pulmoner Stenozun (subvalvüler darlığın) derecesidir.',
    referenceBook: 'Nelson Pediatri (Konjenital Kalp Hastalıkları)',
    difficulty: 'orta',
    highYieldTip: 'Fallot Tetralojisi: Prognoz ve siyanozu Pulmoner Stenoz belirler. Tahta pabuç kalp + Çömelme atağı.'
  },

  // =========================================================================
  // 9. KLİNİK TIP: GENEL CERRAHİ
  // =========================================================================
  {
    id: 'cer-01',
    category: 'klinik',
    subject: 'genel_cerrahi',
    subjectName: 'Genel Cerrahi',
    source: 'ornek_vaka',
    clinicalVignette: 'Sağ üst kadran ağrısı, bulantı ve subfebril ateşle başvuran hastada derin inspiryum sırasında sağ subkostal bölgeye palpasyon yapıldığında hastanın ağrı nedeniyle nefesini aniden tuttuğu (Murphy bulgusu) saptanıyor.',
    questionText: 'Akut taşlı kolesistit şüphesinde acil serviste hem maliyet-etkinliği hem de yüksek duyarlılığı nedeniyle ilk tercih görüntüleme yöntemi hangisidir?',
    options: [
      { id: 'A', text: 'Kontrastsız Abdomen BT' },
      { id: 'B', text: 'Hepatobiliyer İminodiasetik Asit (HIDA) Sintigrafisi' },
      { id: 'C', text: 'Batın Ultrasonografisi (USG)' },
      { id: 'D', text: 'Manyetik Rezonans Kolanjiyopankreatografi (MRCP)' },
      { id: 'E', text: 'Direk karın grafisi' }
    ],
    correctOptionId: 'C',
    explanation: 'Akut kolesistit tanısında İLK TERCİH görüntüleme yöntemi USG\'dir (safra kesesi duvar kalınlaşması > 4 mm, perikolesistik sıvı, taş ve sonografik Murphy gösterir). Eğer USG yetersiz veya şüpheli kalırsa EN DUYARLI altın standart yöntem HIDA sintigrafisidir.',
    referenceBook: 'Schwartz Cerrahinin İlkeleri (Safra Yolları)',
    difficulty: 'kolay',
    highYieldTip: 'Akut kolesistit: İlk tercih = USG. Altın standart = HIDA sintigrafisi (Kese dolmaz!).'
  },
  {
    id: 'cer-02',
    category: 'klinik',
    subject: 'genel_cerrahi',
    subjectName: 'Genel Cerrahi',
    source: 'ornek_vaka',
    clinicalVignette: 'Karın ameliyatı öyküsü olan 60 yaşındaki hastada kramp tarzında karın ağrısı, safralı kusma, gaz-gaita çıkaramama ve batında distansiyon gelişiyor. Ayakta direkt batın grafisinde (ADBG) çok sayıda hava-sıvı seviyesi görülüyor.',
    questionText: 'Geçirilmiş laparotomi öyküsü olan erişkinlerde mekanik ince bağırsak obstrüksiyonunun (ileus) en sık rastlanan etiyolojik nedeni nedir?',
    options: [
      { id: 'A', text: 'Kolon adenokarsinomu' },
      { id: 'B', text: 'Postoperatif intraabdominal yapışıklıklar (Adezyonlar)' },
      { id: 'C', text: 'İnkarsere inguinal herni' },
      { id: 'D', text: 'Safra taşı ileusu' },
      { id: 'E', text: 'Volvulus' }
    ],
    correctOptionId: 'B',
    explanation: 'Erişkinlerde ince bağırsak mekanik tıkanıklıklarının açık ara en sık nedeni (%60-70) postoperatif peritoneal adezyonlardır (yapışıklıklar). Ameliyat öyküsü olmayanlarda ise en sık neden fıtıklardır (herniler). Kalın bağırsak tıkanıklığının en sık nedeni ise malignitedir.',
    referenceBook: 'Schwartz Cerrahinin İlkeleri & Sabiston Cerrahi',
    difficulty: 'kolay',
    highYieldTip: 'İnce bağırsak obstrüksiyonu: Ameliyatlıda -> Adezyon. Ameliyatsızda -> Fıtık (Herni).'
  },
  {
    id: 'cer-03',
    category: 'klinik',
    subject: 'genel_cerrahi',
    subjectName: 'Genel Cerrahi',
    source: 'ornek_vaka',
    clinicalVignette: 'Meme ca taramasında sağ memede 1.8 cm kitle saptanan hastaya meme koruyucu cerrahi planlanıyor. Aksillada klinik ve radyolojik olarak şüpheli lenf nodu saptanmıyor.',
    questionText: 'Klinik ve radyolojik olarak aksillası negatif olan erken evre meme kanserinde gereksiz aksiller lenf nodu diseksiyonundan kaçınmak için uygulanan standart cerrahi prosedür nedir?',
    options: [
      { id: 'A', text: 'Radikal mastektomi' },
      { id: 'B', text: 'Sentinel (Bekçi) Lenf Nodu Biyopsisi (SLNB)' },
      { id: 'C', text: 'Seviye I-II-III tam aksiller diseksiyon' },
      { id: 'D', text: 'Rutin aksiller radyoterapi' },
      { id: 'E', text: 'Sadece profilaktik kemoterapi' }
    ],
    correctOptionId: 'B',
    explanation: 'Aksillası klinik ve ultrasonda negatif (cN0) olan erken evre meme kanserinde tümörün drene olduğu ilk lenf nodu olan Sentinel Lenf Nodu (radyokolloid ve/veya mavi boya ile) bulunur ve biyopsi yapılır. Eğer sentinel nod negatifse aksiller diseksiyon yapılmaz, lenfödem komplikasyonu önlenir.',
    referenceBook: 'Schwartz Cerrahinin İlkeleri (Meme Hastalıkları)',
    difficulty: 'kolay',
    highYieldTip: 'cN0 erken evre meme kanserinde aksilla evrelemesi: Sentinel Lenf Nodu Biyopsisi (SLNB).'
  },

  // =========================================================================
  // 10. KLİNİK TIP: KADIN HASTALIKLARI VE DOĞUM
  // =========================================================================
  {
    id: 'kad-01',
    category: 'klinik',
    subject: 'kadin_dogum',
    subjectName: 'Kadın Hastalıkları ve Doğum',
    source: 'ornek_vaka',
    clinicalVignette: '34 haftalık gebe rutin kontrolde kan basıncı 165/110 mmHg ve idrarda 3+ proteinüri ile geliyor. Laboratuvarında trombosit sayısı 75.000/uL, AST ve ALT normalin 3 katı yüksek, LDH yüksek ve serum kreatinin 1.3 mg/dL saptanıyor.',
    questionText: 'Ağır preeklampsi / HELLP sendromu tablosunda maternal nörolojik komplikasyonları ve eklamptik konvülsiyonları önlemede ilk tercih nöroprotektif antikonvülzan ajan hangisidir?',
    options: [
      { id: 'A', text: 'Fenitoin infüzyonu' },
      { id: 'B', text: 'Magnezyum sülfat (MgSO4)' },
      { id: 'C', text: 'Diazepam oral' },
      { id: 'D', text: 'Levetirasetam' },
      { id: 'E', text: 'Sodyum valproat' }
    ],
    correctOptionId: 'B',
    explanation: 'Preeklampsi ve eklampside nöbet profilaksisinde ve tedavisinde altın standart ilaç Magnezyum sülfattır (MgSO4). Nöromüsküler kavşakta asetilkolin salınımını bloke eder ve serebral vazodilatasyon sağlar. Mg toksisitesinde (patella refleksi kaybı, solunum depresyonu) antidot Kalsiyum Glukonattır.',
    referenceBook: 'Williams Doğum Bilgisi (Obstetrik Komplikasyonlar)',
    difficulty: 'kolay',
    highYieldTip: 'Eklampsi nöbet profilaksisi = Magnezyum Sülfat. Magnezyum antidotu = Kalsiyum Glukonat!'
  },
  {
    id: 'kad-02',
    category: 'klinik',
    subject: 'kadin_dogum',
    subjectName: 'Kadın Hastalıkları ve Doğum',
    source: 'ornek_vaka',
    clinicalVignette: '56 yaşında postmenopozal kadın hasta 2 aydır aralıklı vajinal lekelenme ve kanama şikayeti ile başvuruyor. Transvajinal USG\'de endometriyal kalınlık 11 mm (postmenopozda normal < 4-5 mm) ölçülüyor.',
    questionText: 'Postmenopozal kanama ile başvuran bir kadında endometriyal kanseri ekarte etmek için yapılması gereken İLK VE EN ÖNEMLİ tanısal basamak nedir?',
    options: [
      { id: 'A', text: 'Serum CA-125 düzeyi bakmak' },
      { id: 'B', text: 'Endometriyal örnekleme / biyopsi (Pipelle biyopsi veya Fraksiyone Küretaj)' },
      { id: 'C', text: 'Histerektomi kararı almak' },
      { id: 'D', text: 'Pelvik MRG çekmek' },
      { id: 'E', text: 'Oral progesteron tedavisi başlamak' }
    ],
    correctOptionId: 'B',
    explanation: 'Postmenopozal kanama aksi ispat edilene kadar endometriyal karsinom kabul edilir. TVUSG\'de endometriyal kalınlık > 4-5 mm ise derhal histopatolojik inceleme için Endometriyal Biyopsi (Pipelle veya D&C) yapılmalıdır.',
    referenceBook: 'Berek & Novak Jinekoloji (Endometrium Kanseri)',
    difficulty: 'kolay',
    highYieldTip: 'Postmenopozal kanama + Endometrium > 4 mm -> İlk tanısal adım: Endometriyal biyopsi.'
  },

  // =========================================================================
  // 11. KLİNİK TIP: KÜÇÜK STAJLAR (NÖRO, KARDİYO, DERMA, PSİKİ, GÖZ, KBB, ÜRO)
  // =========================================================================
  {
    id: 'kuc-01',
    category: 'klinik',
    subject: 'kucuk_stajlar',
    subjectName: 'Küçük Stajlar',
    source: 'ornek_vaka',
    clinicalVignette: 'Motosiklet kazası geçiren 24 yaşında genç, kaza anında kısa bir bilinç kaybı yaşıyor; sonrasında tamamen normale dönerek acilde yakınlarıyla sohbet ediyor (Lucid interval - berrak aralık). 2 saat sonra aniden bilinci kapanıyor, anizokori (sağ pupilde dilatasyon) ve sol hemiparezisi gelişiyor.',
    questionText: 'Beyin BT\'sinde kemiğe komşu bikonveks (mercek / lens şeklinde) hiperdens kanama alanı oluşturan epidural hematomda en sık yırtılan damar hangisidir?',
    options: [
      { id: 'A', text: 'Köprü venleri (Bridging veins)' },
      { id: 'B', text: 'Arteria meningea media' },
      { id: 'C', text: 'Arteria basilaris' },
      { id: 'D', text: 'Arteria cerebri media anevrizması' },
      { id: 'E', text: 'Sinus sagittalis superior' }
    ],
    correctOptionId: 'B',
    explanation: 'Temporal kemik skuama kırıklarında pterion bölgesi altındaki Arteria meningea media yırtılır. Basınçlı arteriyel kan durayı kemikten ayırır ve tipik bikonveks hiperdens epidural kanama oluşturur. Berrak aralık (Lucid interval) epidural hematom için karakteristiktir.',
    referenceBook: 'Adams and Victor Nöroloji Prensipleri',
    difficulty: 'kolay',
    highYieldTip: 'Epidural hematom: A. meningea media, Lucid interval, Bikonveks (lens) görünüm. Sutur çizgilerini AŞMAZ!'
  },
  {
    id: 'kuc-02',
    category: 'klinik',
    subject: 'kucuk_stajlar',
    subjectName: 'Küçük Stajlar',
    source: 'ornek_vaka',
    clinicalVignette: 'Akşam saatlerinde belirginleşen göz kapağı düşüklüğü (ptozis), çift görme (diplopi) ve çiğneme kaslarında çabuk yorulma şikayeti olan 30 yaşında bir kadın hastada anti-AChR (asetilkolin reseptör antikoru) pozitif saptanıyor.',
    questionText: 'Myasthenia Gravis tanısında kullanılan, kısa etkili asetilkolinesteraz inhibitörü ile kas gücünün geçici olarak düzelmesini gösteren test ve eşlik edebilen mediastinal patoloji nedir?',
    options: [
      { id: 'A', text: 'Edrofonyum (Tensilon) testi - Timoma / Timik hiperplazi' },
      { id: 'B', text: 'Pridostigmin provokasyonu - Nöroblastoma' },
      { id: 'C', text: 'Atropin testi - Tiroid adenomu' },
      { id: 'D', text: 'Neostigmin duyarlılık testi - Feokromositoma' },
      { id: 'E', text: 'Metakolin bronşiyal provokasyonu - Bronşiyal karsinoid' }
    ],
    correctOptionId: 'A',
    explanation: 'Myasthenia Gravis postsinaptik nikotinik ACh reseptörlerine karşı otoantikorlarla karakterizedir. Tanıda kısa etkili Edrofonyum (Tensilon testi) verilir ve ptoziste dramatik düzelme gözlenir. Olguların %65\'inde timus hiperplazisi, %10-15\'inde ise Timoma görülür.',
    referenceBook: 'Merritt Nöroloji (Nöromüsküler Hastalıklar)',
    difficulty: 'kolay',
    highYieldTip: 'Myasthenia Gravis: Postsinaptik AChR blokajı + Yoruldukça artan ptozis + Tensilon testi + Timoma araştırması.'
  },
  {
    id: 'kuc-03',
    category: 'klinik',
    subject: 'kucuk_stajlar',
    subjectName: 'Küçük Stajlar',
    source: 'ornek_vaka',
    clinicalVignette: 'Göğüs ağrısı ile acile başvuran 58 yaşındaki erkek hastanın 12 derivasyonlu EKG\'sinde DII, DIII ve aVF derivasyonlarında ST segment elevasyonu ve karşılıklı (resiprokal) aVL ve DI\'de ST çökmesi izleniyor.',
    questionText: 'İnferior miyokard enfarktüsü (İnferior STEMI) tablosunda en sık tıkanan koroner arter hangisidir?',
    options: [
      { id: 'A', text: 'Sol Ön İnen Arter (LAD)' },
      { id: 'B', text: 'Sağ Koroner Arter (RCA)' },
      { id: 'C', text: 'Sirkumfleks Arter (Cx)' },
      { id: 'D', text: 'Sol Ana Koroner Arter (LMCA)' },
      { id: 'E', text: 'Diagonal arter' }
    ],
    correctOptionId: 'B',
    explanation: 'DII, DIII ve aVF inferior duvarı gösterir. Kalbin inferior yüzü vakaların %85-90\'ında Sağ Koroner Arter (RCA) tarafından beslenir. İnferior MI\'da bradikardi, AV tam blok ve sağ ventrikül enfarktüsü riski yüksektir.',
    referenceBook: 'Braunwald Kalp Hastalıkları',
    difficulty: 'kolay',
    highYieldTip: 'D2, D3, aVF = İnferior MI -> RCA | V1-V4 = Anterior MI -> LAD | V5, V6, D1, aVL = Lateral MI -> Cx.'
  },
  {
    id: 'kuc-04',
    category: 'klinik',
    subject: 'kucuk_stajlar',
    subjectName: 'Küçük Stajlar',
    source: 'ornek_vaka',
    clinicalVignette: 'Diz ve dirsek ekstansör yüzeylerinde gümüşi beyaz kepeklerle (skuam) kaplı eritemli plakları olan hastada lezyon kazındığında mum lekesi ve sonrasında nokta tarzında kanama odakları (Auspitz belirtisi) gözleniyor.',
    questionText: 'Epidermal hiperproliferasyon ve parakeratozla seyreden bu hastalıkta travma alanlarında yeni lezyon çıkması fenomeni (Koebner fenomeni) hangi hastalığa özgüdür?',
    options: [
      { id: 'A', text: 'Atopik Dermatit' },
      { id: 'B', text: 'Psoriasis (Sedef Hastalığı)' },
      { id: 'C', text: 'Pemfigus Vulgaris' },
      { id: 'D', text: 'Liken Planus' },
      { id: 'E', text: 'Eritema Multiforme' }
    ],
    correctOptionId: 'B',
    explanation: 'Psoriasis (Sedef), T lenfosit aracılı otoimmün bir dermatozdur. Karakteristik özellikleri: Gümüşi skuamlar, Auspitz belirtisi (noktasal kanama), Koebner fenomeni (izomorfik yanıt) ve tırnakta yüksük tırnak (pitting) bulgusudur.',
    referenceBook: 'Fitzpatrick Dermatoloji',
    difficulty: 'kolay',
    highYieldTip: 'Psoriasis = Auspitz belirtisi + Koebner fenomeni + Parakeratoz + Munro mikroapseleri.'
  },
  {
    id: 'kuc-05',
    category: 'klinik',
    subject: 'kucuk_stajlar',
    subjectName: 'Küçük Stajlar',
    source: 'ornek_vaka',
    clinicalVignette: 'Bipolar bozukluk nedeniyle lityum kullanan hastada kaba el tremoru, ataksi, dizartri, konfüzyon ve poliüri gelişiyor. Serum lityum düzeyi 2.4 mEq/L (terapötik aralık: 0.6-1.2 mEq/L) ölçülüyor.',
    questionText: 'Hipertansiyon nedeniyle başlanan hangi antihipertansif ilaç grubu böbrekten sodyum atılımını artırıp proksimal tübülde kompansatuar lityum geri emilimini patlatarak lityum toksisitesine en sık yol açar?',
    options: [
      { id: 'A', text: 'Dihidropiridin grubu kalsiyum kanal blokerleri' },
      { id: 'B', text: 'Tiyazid grubu diüretikler' },
      { id: 'C', text: 'Beta-blokerler' },
      { id: 'D', text: 'Alfa-1 blokerler' },
      { id: 'E', text: 'Santral sempatolitikler' }
    ],
    correctOptionId: 'B',
    explanation: 'Lityum proksimal tübülde sodyum ile aynı taşıyıcıyı paylaşır. Tiyazid diüretikler (ve NSAİİ\'ler) sodyum kaybına yol açarak proksimal tübülden sodyum ve lityum geri emilimini aşırı artırır; bu da lityum intoksikasyonunu tetikler.',
    referenceBook: 'Kaplan & Sadock Psikiyatri Prensipleri',
    difficulty: 'orta',
    highYieldTip: 'Lityum toksisitesini artıran ilaçlar: Tiyazid diüretikler, NSAİİ\'ler ve ACE inhibitörleri!'
  },
  {
    id: 'kuc-06',
    category: 'klinik',
    subject: 'kucuk_stajlar',
    subjectName: 'Küçük Stajlar',
    source: 'ornek_vaka',
    clinicalVignette: 'Karanlık ortamda aniden başlayan şiddetli göz ağrısı, baş ağrısı, bulantı, ışıklar etrafında haleler görme ve görmede ani bulanıklık ile başvuran 60 yaşında hipermetrop kadında göz içi basıncı (GİB) 55 mmHg ölçülüyor.',
    questionText: 'Akut açı kapanması glokomunda acil medikal tedavide pupillayı daraltarak (miyozis) iridokorneal açıyı açmak için topikal olarak ilk tercih damla hangisidir?',
    options: [
      { id: 'A', text: 'Atropin' },
      { id: 'B', text: 'Pilokarpin (%2)' },
      { id: 'C', text: 'Tropikamid' },
      { id: 'D', text: 'Siklopentolat' },
      { id: 'E', text: 'Fenilefrin' }
    ],
    correctOptionId: 'B',
    explanation: 'Akut açı kapanması glokomunda midriyazis açıyı kapatarak krizi tetikler. Tedavide amaç sfinkter pupillayı kasarak miyozis yapmak ve iris kökünü trabeküler ağdan uzaklaştırmaktır. Bunun için direkt kolinerjik Pilokarpin damla verilir. Midriyatikler (Atropin vb.) kontrendikedir!',
    referenceBook: 'Kanski Klinik Oftalmoloji (Glokom)',
    difficulty: 'kolay',
    highYieldTip: 'Akut açı kapanması glokomu: Pilokarpin + Timolol + İ.V. Asetazolamid / Mannitol. Asla atropin verilmez!'
  }
];

// Genişletilmiş soru bankası (branş başına 50 soru)
export const QUESTIONS_DATA: Question[] = [
  ...BASE_QUESTIONS,
  ...FARMAKOLOJI_EXTRA,
  ...ANATOMI_EXTRA,
  ...FIZYOLOJI_EXTRA,
  ...BIYOKIMYA_EXTRA,
  ...MIKROBIYOLOJI_EXTRA,
  ...PATOLOJI_EXTRA,
  ...DAHILIYE_EXTRA,
  ...PEDIATRI_EXTRA,
  ...CERRAHI_EXTRA,
  ...KADIN_DOGUM_EXTRA,
  ...KUCUK_STAJLAR_EXTRA,
  ...FARMAKOLOJI_EXTRA2,
  ...ANATOMI_EXTRA2,
  ...FIZYOLOJI_EXTRA2,
  ...BIYOKIMYA_EXTRA2,
  ...MIKROBIYOLOJI_EXTRA2,
  ...PATOLOJI_EXTRA2,
  ...DAHILIYE_EXTRA2,
  ...PEDIATRI_EXTRA2,
  ...CERRAHI_EXTRA2,
  ...KADIN_DOGUM_EXTRA2,
  ...KUCUK_STAJLAR_EXTRA2,
].sort((a, b) => (a.category === b.category ? 0 : a.category === 'temel' ? -1 : 1));

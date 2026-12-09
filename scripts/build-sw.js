#!/usr/bin/env node
/**
 * `expo export -p web` sonrası dist/ içindeki tüm dosyaları önbelleğe alan
 * bir service worker (dist/sw.js) üretir. Ek bağımlılık gerektirmez.
 *
 * Strateji:
 *  - Kurulumda (install) tüm dosyalar önbelleğe alınır → uygulama internetsiz açılır.
 *  - Sayfa (navigasyon) istekleri: önce ağ, ağ yoksa önbellekteki index.html.
 *    Böylece internet varken yeni sürüm hemen gelir.
 *  - Diğer dosyalar (JS, font, görsel): önce önbellek. Expo dosya adlarına
 *    içerik özeti (hash) eklediği için eski dosya sunma riski yoktur.
 *  - Sürüm adı dosyaların içerik özetinden üretilir; yeni build eski önbelleği siler.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIST = path.join(__dirname, '..', 'dist');
if (!fs.existsSync(DIST)) {
  console.error('dist/ bulunamadı. Önce `npx expo export -p web` çalıştırın.');
  process.exit(1);
}

// --- 1) node_modules yolunu yeniden adlandır ---------------------------------
// Expo, simge fontlarını dist/assets/node_modules/... altına koyar. Netlify'ın
// sürükle-bırak yüklemesi "node_modules" adlı klasörleri atlar; fontlar
// yüklenmez ve tüm simgeler kaybolur. Klasörü "vendor" yapıp JS'teki yolları güncelliyoruz.
function walkFiles(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}
// Not: yalnızca yeniden adlandırmak yetmedi; Netlify Drop "@expo" gibi "@" ile
// başlayan klasörleri de atladı. Bu yüzden dosyalar düz bir klasöre taşınır
// (Expo dosya adları içerik özeti içerdiğinden çakışma olmaz).
const NM_DIR = path.join(DIST, 'assets', 'node_modules');
if (fs.existsSync(NM_DIR)) {
  const FLAT = path.join(DIST, 'assets', 'fonts');
  fs.mkdirSync(FLAT, { recursive: true });
  const moves = []; // [eski URL, yeni URL]
  for (const f of walkFiles(NM_DIR)) {
    const base = path.basename(f);
    const target = path.join(FLAT, base);
    if (fs.existsSync(target)) throw new Error('Aynı adlı varlık iki kez: ' + base);
    fs.renameSync(f, target);
    moves.push(['/' + path.relative(DIST, f).split(path.sep).join('/'), '/assets/fonts/' + base]);
  }
  fs.rmSync(NM_DIR, { recursive: true, force: true });
  let patched = 0;
  for (const f of walkFiles(DIST)) {
    if (!/\.(js|html|json|css)$/.test(f)) continue;
    let txt = fs.readFileSync(f, 'utf8');
    const before = txt;
    for (const [from, to] of moves) txt = txt.split(from).join(to);
    if (txt !== before) {
      fs.writeFileSync(f, txt);
      patched++;
    }
  }
  console.log(`${moves.length} varlık assets/fonts/ altına taşındı (${patched} dosyada yol güncellendi)`);
}

// --- 2) Service worker -------------------------------------------------------
const files = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else files.push(full);
  }
})(DIST);

const hash = crypto.createHash('sha256');
const urls = [];
for (const full of files.sort()) {
  const rel = '/' + path.relative(DIST, full).split(path.sep).join('/');
  // _redirects/_headers: barındırma ayar dosyaları; sunucu bunları dışarı vermez (404),
  // listede kalırlarsa cache.addAll başarısız olur ve çevrimdışı mod hiç kurulmaz.
  if (['/sw.js', '/metadata.json', '/_redirects', '/_headers'].includes(rel) || rel.endsWith('.map')) continue;
  urls.push(encodeURI(rel));
  hash.update(rel);
  hash.update(fs.readFileSync(full));
}
const version = hash.digest('hex').slice(0, 12);

const sw = `// Otomatik üretildi: scripts/build-sw.js — elle düzenlemeyin.
const CACHE = 'tus-arena-${version}';
const PRECACHE = ${JSON.stringify(['/', ...urls], null, 0)};

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('tus-arena-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Sayfa açılışı: önce ağ (güncel sürüm), yoksa önbellek
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('/index.html', copy));
          return res;
        })
        .catch(() => caches.match('/index.html').then(r => r || caches.match('/')))
    );
    return;
  }

  // Statik dosyalar: önce önbellek
  event.respondWith(
    caches.match(req).then(
      cached =>
        cached ||
        fetch(req).then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy));
          }
          return res;
        })
    )
  );
});
`;

fs.writeFileSync(path.join(DIST, 'sw.js'), sw);
const totalKb = Math.round(files.reduce((a, f) => a + fs.statSync(f).size, 0) / 1024);
console.log(`sw.js üretildi: sürüm ${version}, ${urls.length} dosya (~${totalKb} KB) önbelleğe alınacak.`);

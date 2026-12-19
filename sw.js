/* P’Nata – service worker: gim tetap bisa dimainkan tanpa internet setelah dibuka sekali dengan internet.
   Naikkan VERSION kalau Anda menambah/menghapus berkas gim (daftar PRECACHE ikut diperbarui). */
const VERSION = 'v91f86ba9';
const PREFIX = 'gim-taman-ceria-';
const CACHE = PREFIX + VERSION;
const CORE = ["index.html", "./", "manifest.json"];
const PRECACHE = [
 "./",
 "apple-touch-icon.png",
 "audio/alif.mp3",
 "audio/ba.mp3",
 "audio/bis.mp3",
 "audio/cari-alif.mp3",
 "audio/cari-ba.mp3",
 "audio/cari-dal.mp3",
 "audio/cari-dzal.mp3",
 "audio/cari-ha.mp3",
 "audio/cari-jim.mp3",
 "audio/cari-kho.mp3",
 "audio/cari-ro.mp3",
 "audio/cari-sin.mp3",
 "audio/cari-syin.mp3",
 "audio/cari-ta.mp3",
 "audio/cari-tsa.mp3",
 "audio/cari-zai.mp3",
 "audio/coba.mp3",
 "audio/dal.mp3",
 "audio/doa.mp3",
 "audio/dzal.mp3",
 "audio/ha.mp3",
 "audio/jim.mp3",
 "audio/kak.mp3",
 "audio/kep.mp3",
 "audio/kho.mp3",
 "audio/kum.mp3",
 "audio/p-aduh.mp3",
 "audio/p-alhamdulillah.mp3",
 "audio/p-assalamu-alaikum.mp3",
 "audio/p-berlari.mp3",
 "audio/p-berteriak.mp3",
 "audio/p-bismillah.mp3",
 "audio/p-diam-saja.mp3",
 "audio/p-dibuka-lebar.mp3",
 "audio/p-ditutup.mp3",
 "audio/p-duduk.mp3",
 "audio/p-jazakallahu-khairan.mp3",
 "audio/p-kanan.mp3",
 "audio/p-kiri.mp3",
 "audio/p-kurang-banyak.mp3",
 "audio/p-salam.mp3",
 "audio/p-selamat-tinggal.mp3",
 "audio/p-wa-alaikumussalam.mp3",
 "audio/ro.mp3",
 "audio/selesai.mp3",
 "audio/sin.mp3",
 "audio/soal1-1.mp3",
 "audio/soal1-2.mp3",
 "audio/soal1-3.mp3",
 "audio/soal1-4.mp3",
 "audio/soal1-5.mp3",
 "audio/soal2-1.mp3",
 "audio/soal2-2.mp3",
 "audio/soal2-3.mp3",
 "audio/soal2-4.mp3",
 "audio/soal2-5.mp3",
 "audio/soal3-1.mp3",
 "audio/soal3-2.mp3",
 "audio/soal3-3.mp3",
 "audio/soal3-4.mp3",
 "audio/soal3-5.mp3",
 "audio/syin.mp3",
 "audio/ta.mp3",
 "audio/tan.mp3",
 "audio/tel.mp3",
 "audio/tsa.mp3",
 "audio/waj.mp3",
 "audio/wudhu.mp3",
 "audio/zai.mp3",
 "favicon.png",
 "icon-192.png",
 "icon-512.png",
 "icon-maskable-512.png",
 "index.html",
 "manifest.json"
];
const FONT_CSS = ["https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Noto+Naskh+Arabic:wght@700&display=swap"];

const open = () => caches.open(CACHE);
const keep = (request, response) => { if (response && (response.ok || response.type === 'opaque')) { const copy = response.clone(); open().then(c => c.put(request, copy)); } return response; };
const fromCache = async (request, opts) => (await (await open()).match(request, opts));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await open();
    await Promise.all(CORE.map(u => cache.add(new Request(u, { cache: 'reload' }))));          // wajib berhasil
    await Promise.allSettled(PRECACHE.filter(u => !CORE.includes(u)).map(u => cache.add(new Request(u, { cache: 'reload' }))));
    // Google Fonts: simpan CSS dan berkas hurufnya supaya tampilan tetap sama saat offline.
    for (const css of FONT_CSS) {
      try {
        const res = await fetch(css, { mode: 'cors' });
        if (!res.ok) continue;
        const text = await res.clone().text();
        await cache.put(css, res);
        const files = [...new Set([...text.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))];
        await Promise.allSettled(files.map(f => fetch(f, { mode: 'cors' }).then(r => r.ok ? cache.put(f, r) : null)));
      } catch (e) { /* tanpa internet saat pemasangan: huruf cadangan perangkat dipakai */ }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Safari meminta audio per potongan (Range): jawab dari berkas lengkap yang tersimpan.
async function rangeFromCache(request, cached) {
  const buffer = await cached.arrayBuffer(), total = buffer.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') || '');
  let start = m && m[1] !== '' ? parseInt(m[1], 10) : 0;
  let end = m && m[2] !== '' ? parseInt(m[2], 10) : total - 1;
  if (m && m[1] === '' && m[2] !== '') { start = Math.max(0, total - parseInt(m[2], 10)); end = total - 1; }
  end = Math.min(end, total - 1);
  if (start > end || start >= total) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + total } });
  const chunk = buffer.slice(start, end + 1);
  return new Response(chunk, { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
    'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
    'Content-Length': String(chunk.byteLength), 'Accept-Ranges': 'bytes' } });
}

// Halaman, skrip, gaya, manifest: utamakan versi terbaru dari internet, cadangan dari simpanan.
async function networkFirst(request) {
  try { return keep(request, await fetch(request, { cache: 'no-cache' })); }
  catch (e) { return (await fromCache(request, { ignoreSearch: true })) || (await fromCache(CORE[0])) || (await fromCache('./')) || Response.error(); }
}
// Gambar, audio, huruf: pakai simpanan dulu, perbarui diam-diam di belakang.
async function staleWhileRevalidate(event, request) {
  const cached = await fromCache(request);
  const refresh = fetch(request).then(r => keep(request, r)).catch(() => null);
  if (cached) { event.waitUntil(refresh); return cached; }
  return (await refresh) || Response.error();
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !isFont) return;
  if (request.headers.has('range')) {
    event.respondWith((async () => { const c = await fromCache(request.url, { ignoreSearch: true }); return c ? rangeFromCache(request, c) : fetch(request); })());
    return;
  }
  if (isFont) { event.respondWith(staleWhileRevalidate(event, request)); return; }
  const p = url.pathname;
  if (request.mode === 'navigate' || /\.(html|js|css|json|webmanifest)$/i.test(p) || p.endsWith('/')) { event.respondWith(networkFirst(request)); return; }
  event.respondWith(staleWhileRevalidate(event, request));
});

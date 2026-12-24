const CACHE = 'meter-v4';
const FILES = ['./', './index.html', './verify.html', './common.js', './common.css', './theme.js',
  './thai-date.js', './dialog.js', './pw-toggle.js', 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'];
const NET_TIMEOUT = 6000;   // รอเครือข่ายไม่เกิน 6 วินาที แล้วใช้ของในแคชแทน

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

const offlinePage = () => new Response(
  '<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  + '<title>ไม่มีอินเทอร์เน็ต</title><body style="font-family:sans-serif;text-align:center;padding:48px 16px;line-height:1.7">'
  + '<h2>📶 ไม่มีอินเทอร์เน็ต</h2><p>เปิดหน้านี้ไม่ได้ในขณะนี้<br>ตรวจสัญญาณแล้วลองใหม่</p>'
  + '<button onclick="location.reload()" style="font-size:18px;padding:10px 28px">ลองใหม่</button></body></html>',
  { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const own = u.origin === location.origin;
  if (!own && u.hostname !== 'cdn.jsdelivr.net') return;
  // ไฟล์ของเราเก็บโดยไม่สน ?… (verify.html?c=… ทุกใบใช้แคชเดียวกัน)
  const key = own ? u.origin + u.pathname : req.url;
  e.respondWith(handle(req, own, key, req.mode === 'navigate'));
});

async function handle(req, own, key, nav) {
  // ไฟล์ของเราเอง: ถามเซิร์ฟเวอร์ทุกครั้งว่ามีเวอร์ชันใหม่ไหม
  const net = fetch(own ? new Request(req, { cache: 'no-cache' }) : req).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(key, cp)); }
    return r;
  });
  net.catch(() => {});
  try {
    return await Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error('slow')), NET_TIMEOUT))]);
  } catch (e) {
    const c = await caches.match(key, { ignoreSearch: true });
    if (c) return c;                       // ช้าหรือออฟไลน์: ใช้ของในแคช
    try { return await net; }              // ไม่มีในแคช: รอเครือข่ายต่อ
    catch (e2) { return nav ? offlinePage() : Response.error(); }
  }
}
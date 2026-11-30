/* 清掃管理PRO - オフライン対応。新しい版を出すときは VERSION を変えてください。
 * 通信できるときは最新版を取得し、できないときは保存済みの版を表示します。 */
const VERSION = '1.5.0-d';
const CACHE = 'seisouprod-' + VERSION;
const FILES = ['./', './index.html', './manifest.json', './icon.png', './app.css',
  './config.js', './store.js', './calc.js', './ui.js', './pages.js', './main.js'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('seisouprod-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});

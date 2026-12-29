declare const self: ServiceWorkerGlobalScope;
// 인터넷이 없어도 앱이 열리게 한다. 기록은 기기 저장소(IndexedDB)에 있어 여기서 다루지 않는다.
// 화면(HTML)은 새것을 먼저 받고, 못 받으면 담아 둔 것을 쓴다. 이름에 해시가 붙은 파일은 담아 둔 것을 먼저 쓴다.
const CACHE = 'mul-hanjan-v1';
const PAGES = ['/', '/log', '/stats', '/settings'];
const EXTRA = ['/icon.svg', '/icon-192.png', '/badge-96.png', '/manifest.webmanifest'];
const ASSET = /\/_next\/static\/[^"'\\\s)<>]+/g;
const WAIT = 3000;

/** 네 화면과 거기에 쓰는 파일을 함께 담는다. 하나라도 못 받으면 전에 담은 것을 그대로 둔다 */
async function refresh() {
  const cache = await caches.open(CACHE);
  const got = await Promise.all(PAGES.map(async (p) => {
    const r = await fetch(p, { cache: 'no-cache' });
    if (!r.ok || r.redirected) throw new Error(`${p} ${r.status}`);
    return [p, r.clone(), await r.text()] as const;
  }));
  const need = new Set<string>(got.flatMap(([, , html]) => html.match(ASSET) ?? []));
  await keep([...need]);
  await Promise.all(got.map(([p, r]) => cache.put(p, r)));
  await Promise.all(EXTRA.map((u) => cache.add(u).catch(() => {})));
  // 지난 버전의 코드만 지운다. 글꼴은 버전이 바뀌어도 같으므로 둔다
  for (const q of await cache.keys()) {
    const { pathname } = new URL(q.url);
    if (/\.(js|css)$/.test(pathname) && pathname.startsWith('/_next/') && !need.has(pathname)) await cache.delete(q);
  }
}
async function keep(paths: string[]) {
  const cache = await caches.open(CACHE);
  await Promise.all(paths.map(async (u) => { if (!(await cache.match(u))) await cache.add(u); }));
}

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(refresh()); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('mul-hanjan-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
// 앱을 열 때마다 화면이 새 버전으로 다시 담기도록 부탁하고, 이미 받은 글꼴 주소를 알려 준다
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'open') return;
  const paths = (e.data.paths ?? []).filter((p: unknown) => typeof p === 'string' && /^\/_next\/static\/.+\.woff2$/.test(p));
  e.waitUntil(Promise.all([refresh(), keep(paths)]).catch(() => {}));
});

async function page(req: Request) {
  const saved = () => caches.match(new URL(req.url).pathname, { cacheName: CACHE });
  const fresh = fetch(req);
  try {
    const r = await Promise.race([fresh, new Promise<never>((_, no) => setTimeout(() => no(new Error('느림')), WAIT))]);
    return r.status >= 500 ? (await saved()) ?? r : r;
  } catch {
    return (await saved()) ?? fresh;
  }
}
async function asset(req: Request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok && r.status === 200) cache.put(req, r.clone());
  return r;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { if (PAGES.includes(u.pathname)) e.respondWith(page(e.request)); } else if (u.pathname.startsWith('/_next/static/') || EXTRA.includes(u.pathname)) e.respondWith(asset(e.request));
});
export {};

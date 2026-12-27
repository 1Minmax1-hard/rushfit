/* RushFit offline shell. Change BUILD and the HTML marker together. */
const BUILD = 63;
const SCOPE = self.registration.scope;
const CACHE_PREFIX = 'rushfit-shell:' + SCOPE + ':';
const CACHE = CACHE_PREFIX + BUILD;
const PAGE_URL = new URL('index.html', SCOPE);
const PAGE = PAGE_URL.href;
const ROOT_PATH = new URL(SCOPE).pathname;
const MARKER = '<meta name="rushfit-build" content="' + BUILD + '">';
const ASSETS = new Map([
  ['manifest.webmanifest', ['application/manifest+json', 'application/json', 'application/octet-stream']],
  ...['icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon-64.png', 'icon-maskable-512.png']
    .map(name => ['icons/' + name, ['image/png']])
].map(([path, types]) => [new URL(path, SCOPE).href, types]));

async function fetchBounded(resource, options, consume, limit = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), limit);
  try {
    const response = await fetch(resource, { ...options, signal: controller.signal });
    return consume ? await consume(response) : response;
  } finally {
    clearTimeout(timer);
  }
}

function cacheable(response, url, types) {
  const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  return response.status === 200 && !response.redirected && response.url === url && types.includes(type);
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Cache only the verified static shell, including on hosts with HTTP caching disabled.
    await fetchBounded(PAGE, { cache: 'no-store' }, async response => {
      const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      // Some static hosts redirect index.html to the directory URL.
      if (response.status !== 200 || (response.url !== PAGE && response.url !== SCOPE) || type !== 'text/html') {
        throw new Error('RushFit shell missing');
      }
      // A same-build update replaces the existing offline copy. Reject incomplete downloads first.
      const html = await response.clone().text();
      // During a same-build rollout, an edge may briefly serve the previous page.
      const staleShell = BUILD === 63 && !html.includes('data-action="aiReport"');
      if (staleShell || !html.includes(MARKER) || !html.trimEnd().endsWith('</html>')) {
        throw new Error('RushFit shell incomplete or build does not match');
      }
      await cache.put(PAGE, response);
    }, 120000);   // The page is about 3 MB: 8 s was too short on slow connections, so the update never installed.
    // The single HTML file is required. Optional icons and manifest can be recovered later.
    await Promise.allSettled([...ASSETS].map(([url, types]) =>
      fetchBounded(url, { cache: 'no-store' }, async response => {
        if (cacheable(response, url, types)) await cache.put(url, response);
      })
    ));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      const stale = keys.filter(key => {
        if (!key.startsWith(CACHE_PREFIX)) return false;
        const build = key.slice(CACHE_PREFIX.length);
        return /^\d+$/.test(build) && Number(build) < BUILD;
      });
      // 顺手清掉旧架构（rushfit-vNN）留下的缓存
      const legacy = keys.filter(key => /^rushfit-v\d+$/.test(key));
      await Promise.allSettled(stale.concat(legacy).map(key => caches.delete(key)));
    } finally {
      await self.clients.claim();
    }
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'RUSHFIT_APPLY_UPDATE' && event.source?.type === 'window') {
    event.waitUntil(self.skipWaiting());
  }
});

async function cachedResponse(url) {
  try {
    const cache = await caches.open(CACHE);
    return await cache.match(url);
  } catch {
    return undefined;
  }
}

async function servePage(request) {
  // Keep the loaded page and its cache on one build until the new worker takes over.
  const shell = await cachedResponse(PAGE);
  if (shell) return shell;
  try {
    return await fetchBounded(request, { cache: 'no-store' });
  } catch {
    return new Response('RushFit：此设备还没有离线页面，请联网打开一次。\nRushFit: Open once while online to prepare offline access.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
}

async function serveAsset(url, types) {
  const cached = await cachedResponse(url);
  if (cached) return cached;
  try {
    return await fetchBounded(url, { cache: 'no-store' }, async response => {
      if (cacheable(response, url, types)) {
        try {
          const cache = await caches.open(CACHE);
          await cache.put(url, response.clone());
        } catch { /* The network response is still usable. */ }
      }
      return response;
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== PAGE_URL.origin) return;
  if (request.mode === 'navigate' && (url.pathname === ROOT_PATH || url.pathname === PAGE_URL.pathname)) {
    event.respondWith(servePage(request));
    return;
  }
  if (ASSETS.has(url.href)) event.respondWith(serveAsset(url.href, ASSETS.get(url.href)));
});

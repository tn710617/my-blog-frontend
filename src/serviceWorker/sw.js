// 建置時由 precachePlugin.js 在檔頭補上 self.__PRECACHE__ 與 self.__CACHE_VERSION__,開發模式不註冊(決策 24vsz-1 第 25 點)。
const CACHE_PREFIX = 'learn-or-die-offline-';
const CACHE = `${CACHE_PREFIX}${self.__CACHE_VERSION__}`;
const PRECACHE = self.__PRECACHE__ || [];
const APP_SHELL = '/index.html';

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(caches.keys()
        .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
        .then(() => self.clients.claim()));
});

const fromCache = async (request) => (await caches.open(CACHE)).match(request);

// 頁面一律先問網路,拿不到才用存下的那一份殼:部署後的新版要立刻生效(決策 24vsz-1 第 25 點)
const navigate = async (request) => {
    try {
        return await fetch(request);
    } catch (error) {
        const shell = await fromCache(APP_SHELL);
        if (shell) return shell;
        throw error;
    }
};

const staticAsset = async (request) => {
    const cached = await fromCache(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
    }
    return response;
};

const networkThenCache = async (request) => {
    try {
        return await fetch(request);
    } catch (error) {
        const cached = await fromCache(request);
        if (cached) return cached;
        throw error;
    }
};

self.addEventListener('fetch', (event) => {
    const {request} = event;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (request.mode === 'navigate') {
        event.respondWith(navigate(request));
        return;
    }
    event.respondWith(url.pathname.startsWith('/static/') ? staticAsset(request) : networkThenCache(request));
});

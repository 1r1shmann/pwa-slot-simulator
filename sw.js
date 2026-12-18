/* =========================================================
 Service Worker для офлайн-работы Sweet Bonanza 1000
 Кэширует все ресурсы приложения
 ========================================================= */

const CACHE_NAME = 'sweet-bonanza-v1';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './game.js',
    './manifest.json'
];

// Установка — кэшируем все файлы
self.addEventListener('install', event => {
    event.waitUntil(
            caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[SW] Кэширование ресурсов');
                return cache.addAll(ASSETS);
            })
            .catch(err => console.warn('[SW] Ошибка кэширования:', err))
            );
    self.skipWaiting();
});

// Активация — удаляем старые кэши
self.addEventListener('activate', event => {
    event.waitUntil(
            caches.keys().then(keys =>
        Promise.all(
                keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
                )
    )
            );
    self.clients.claim();
});

// Обработка запросов — сначала кэш, потом сеть
self.addEventListener('fetch', event => {
    // Игнорируем не-GET запросы
    if (event.request.method !== 'GET')
        return;

    event.respondWith(
            caches.match(event.request).then(cached => {
        if (cached)
            return cached;
        return fetch(event.request).then(response => {
            // Кэшируем только успешные ответы с нашего origin
            if (!response || response.status !== 200 || response.type !== 'basic') {
                return response;
            }
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then(cache => {
                cache.put(event.request, responseToCache);
            });
            return response;
        }).catch(() => {
            // Если сеть недоступна и нет в кэше — возвращаем главную страницу
            if (event.request.destination === 'document') {
                return caches.match('./index.html');
            }
        });
    })
            );
});
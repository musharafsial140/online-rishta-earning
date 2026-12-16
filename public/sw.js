const CACHE_NAME = 'rogo-shell-v123';
const APP_SHELL = [
  '/',
  '/index.html',
  '/akhirat.html',
  '/manifest-akhirat.webmanifest',
  '/icons/dunya-akhirat.svg',
  '/design-preview.html',
  '/rishta.html',
  '/rishta-local-backup.js',
  '/rishta-onboarding.js',
  '/country-codes.js', '/data/pakistan-admin-divisions.json',
  '/manifest-rishta.webmanifest',
  '/icons/rishta.svg',
  '/manifest.webmanifest',
  '/manifest-earning.webmanifest',
  '/manifest-video.webmanifest',
  '/manifest-callchat.webmanifest',
  '/icons/rogo.svg',
  '/icons/earning.svg',
  '/icons/video.svg',
  '/icons/callchat.svg',
  '/styles.css',
  '/app.js',
  '/firebase-config.js',
  '/auth-gate.js',
  '/language.js',
  '/tutorials.js',
  '/invite-bonus.js',
  '/clock-widget.js',
  '/rogo-ai.js',
  '/earning.html',
  '/earning-welcome.html',
  '/earning-entry.js',
  '/earning-register.html',
  '/earning-register.js',
  '/earning-report.html',
  '/earning-report.js', '/rishta-device-notifications.js',
  '/deposit.html',
  '/video.html',
  '/video-studio.js',
  '/creator.html',
  '/creator.js',
  '/callchat.html',
  '/callchat-onboarding.js',
  '/callchat-device-notifications.js',
  '/callchat-language.js',
  '/search.html',
  '/blue-tick.html',
  '/blue-tick-apply.html',
  '/promotion.html',
  '/help.html'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        // Cache shell files independently: one missing optional asset must not
        // abort the entire service-worker install and leave the app on an old worker.
        const results = await Promise.allSettled(APP_SHELL.map(path => cache.add(path)));
        const failed = results.filter(result => result.status === 'rejected').length;
        if (failed) console.warn('RoGo offline shell: ' + failed + ' asset(s) could not be cached.');
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(url.pathname, copy));
        }
        return response;
      }).catch(async () => {
        // Embedded app pages may include ?embedded=1; use the path-only shell key.
        return (await caches.match(url.pathname)) || (await caches.match('/index.html')) || (await caches.match('/'));
      })
    );
    return;
  }

  if (['style', 'script'].includes(request.destination)) {
    event.respondWith(
      caches.match(request).then(cached => cached || fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }))
    );
  }
});

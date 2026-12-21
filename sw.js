// v6.5 — Service worker: lets phones install "Sethna Stock" as an app, and shows alerts (notifications).
// It never touches the data requests to Google, and always loads fresh pages (no old data).
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;   // leave Google requests alone
  // always get the newest page from GitHub (skip the browser's 10-minute cache)
  e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(function () { return fetch(e.request); }));
});
// alerts: the app's server sends a message through Google's free notification service (Firebase)
self.addEventListener('push', function (e) {
  var d = {}; try { var j = e.data ? e.data.json() : {}; d = j.data || j || {}; } catch (x) { d = { t: 'Sethna STP', b: e.data ? e.data.text() : '' }; }
  var urgent = d.u === '1';
  e.waitUntil(self.registration.showNotification(d.t || 'Sethna STP', {
    body: d.b || '', tag: d.g || undefined, renotify: !!d.g, requireInteraction: urgent,
    icon: 'icon-192.png', badge: 'icon-192.png', vibrate: urgent ? [300, 120, 300, 120, 600] : [200, 100, 200],
    data: { l: d.l || 'alerts' }, timestamp: Date.now() }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var l = (e.notification.data && e.notification.data.l) || 'alerts', url = new URL('./#al=' + l, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { var c = list[i]; if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) { c.postMessage({ al: l }); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});

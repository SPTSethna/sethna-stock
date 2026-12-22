// v6.7 — Service worker: lets phones install "Sethna Stock" as an app, and shows alerts (notifications).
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
  // v6.7: every urgent reminder gets its own tag, so each one rings again (the older reminder of the same motor is taken away first)
  var tag = d.g ? d.g + (urgent && d.r ? '#' + d.r : '') : undefined;
  var tidy = urgent && d.g && self.registration.getNotifications ? self.registration.getNotifications().then(function (l) {
    l.forEach(function (n) { if (n.tag && n.tag.indexOf(d.g + '#') === 0) n.close(); }); }).catch(function () {}) : Promise.resolve();
  e.waitUntil(tidy.then(function () { return self.registration.showNotification(d.t || 'Sethna STP', {
    body: d.b || '', tag: tag, renotify: !!tag, requireInteraction: urgent,
    icon: 'icon-192.png', badge: 'icon-192.png', vibrate: urgent ? [800, 250, 800, 250, 800, 250, 1200] : [200, 100, 200],
    data: { l: d.l || 'alerts' }, timestamp: Date.now() }); }).then(function () {
      if (!urgent) return;                                    // v6.6: if the app is open on screen, it also plays its own alarm sound
      return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) { list.forEach(function (c) { c.postMessage({ alarm: 1, t: d.t || '', b: d.b || '', l: d.l || 'alerts' }); }); });
    }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var l = (e.notification.data && e.notification.data.l) || 'alerts', url = new URL('./#al=' + l, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { var c = list[i]; if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) { c.postMessage({ al: l }); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});

/* Service Worker for Satkhira Ghor PWA & Instant Order Push Notifications */

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle incoming Web Push messages even when app/browser is closed
self.addEventListener('push', (event) => {
  let payload = {
    title: 'নতুন অর্ডার এসেছে! 🎉',
    body: 'সাতক্ষীরা ঘরে একটি নতুন অর্ডার এসেছে। বিস্তারিত দেখতে ক্লিক করুন।',
    url: '/admin?tab=orders',
    tag: 'satkhiraghor-order-alert',
    orderNumber: '',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const options = {
    body: payload.body,
    icon: '/icon.png',
    badge: '/favicon-48x48.png',
    vibrate: [250, 100, 250, 100, 300],
    tag: payload.tag || `order-${payload.orderNumber || Date.now()}`,
    renotify: true,
    requireInteraction: true,
    data: {
      url: payload.url || '/admin?tab=orders',
      orderNumber: payload.orderNumber || '',
    },
    actions: [
      { action: 'open_admin', title: 'অর্ডার দেখুন' },
    ],
  };

  event.waitUntil(
    self.registration.showNotification(payload.title, options)
  );
});

// Focus existing /admin tab or open a new one when notification is tapped
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/admin?tab=orders';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/admin') && 'focus' in client) {
          client.focus();
          if ('navigate' in client) {
            return client.navigate(targetUrl).catch(() => client.focus());
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

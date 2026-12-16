importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: 'AIzaSyBxoJzfQUinIVof1WDXybvCQG3js6lkoWA',
  authDomain: 'online-rishta-earning.firebaseapp.com',
  projectId: 'online-rishta-earning',
  storageBucket: 'online-rishta-earning.firebasestorage.app',
  messagingSenderId: '457347878417',
  appId: '1:457347878417:web:41dc7974130c49d1bc2bb0'
});
const messaging = firebase.messaging();
messaging.onBackgroundMessage(payload => {
  const title = payload.notification?.title || 'RoGo';
  const options = {
    body: payload.notification?.body || 'آپ کے لیے نئی اطلاع موجود ہے۔',
    icon: '/icons/rogo.svg',
    badge: '/icons/rogo.svg',
    data: { ...payload.data, url: payload.data?.url || '/' },
    tag: payload.data?.notificationId || 'rogo-notification'
  };
  self.registration.showNotification(title, options);
});
function safeNotificationTarget(value) {
  try {
    const url = new URL(typeof value === 'string' ? value : '/', self.location.origin);
    if (url.origin !== self.location.origin || !['https:', 'http:'].includes(url.protocol) || url.username || url.password) return '/';
    return url.href;
  } catch {
    return '/';
  }
}
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = safeNotificationTarget(event.notification.data?.url);
  const destination = new URL(target, self.location.origin);
  const data = event.notification.data || {};
  if (data.kind === 'incoming_call' &&
      typeof data.roomId === 'string' && data.roomId.length <= 128 &&
      typeof data.callId === 'string' && data.callId.length <= 128 &&
      ['audio', 'video'].includes(data.callType)) {
    destination.searchParams.set('incomingCall', '1');
    destination.searchParams.set('roomId', data.roomId);
    destination.searchParams.set('callId', data.callId);
    destination.searchParams.set('callType', data.callType);
  }
  const finalTarget = safeNotificationTarget(destination.href);
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => {
    for (const client of windows) {
      if ('focus' in client) { client.navigate(finalTarget); return client.focus(); }
    }
    return clients.openWindow(finalTarget);
  }));
});

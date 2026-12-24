importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"
);

// FIREBASE CONFIGURATION

firebase.initializeApp({
  apiKey: "AIzaSyAQ5laWKKTJvCtYVYBaeuTnijcJrlHA46I",
  authDomain: "shopora.firebaseapp.com",
  projectId: "shopora-1503",
  storageBucket: "Shopora-1503.firebasestorage.app",
  messagingSenderId: "848717296507",
  appId: "1:848717296507:web:77f5c87234020003bc03de",
});

// FIREBASE MESSAGING

const messaging = firebase.messaging();

// BACKGROUND NOTIFICATIONS

messaging.onBackgroundMessage((payload) => {
    console.log("Background notification:", payload);

    const title =
        payload.notification?.title || "Shopora Notification";

    const options = {
        body: payload.notification?.body || "You have a new update.",
        icon: "/logo.png",
        badge: "/logo.png",
        data: payload.data || {},
        tag: payload.data?.orderId || "shopora-notification",
    };

    return self.registraction.showNotification(title, options);
});

// NOTIFICATION CLICK EVENT

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const notificationData = event.notification.data || {};

    const targetUrl = new URL(
        notificationData.url || "/my-orders",
        self.location.origin
    ).href;

    event.waitUntil(
        clients.matchAll({
            type: "window",
            includeUncontrolled: true,
        }).then((clientList) => {
            for (const client of clientList) {
                if (client.url.startsWith(self.location.origin)) {
                    return client.focus().then(() => {
                        return client.navigate(targetUrl);
                    });
                }
            }

            return clients.openWindow(targetUrl);
        })
    );
});
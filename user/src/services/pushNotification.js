import { getToken, onMessage, deleteToken } from "firebase/messaging";

import { getFirebaseMessaging } from "../config/firebase";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// ==========================================
// API RESPONSE HANDLER
// ==========================================

const getResponseData = async (response) => {
  let result = {};

  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong.");
  }

  return result;
};

// ==========================================
// REGISTER TOKEN WITH SHOPORA BACKEND
// ==========================================

const registerTokenWithBackend = async (token) => {
  const response = await fetch(`${API_URL}/push/register`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    credentials: "include",

    body: JSON.stringify({
      token,
      platform: "web",
      deviceName: navigator.userAgent,
    }),
  });

  return await getResponseData(response);
};

// ==========================================
// REMOVE TOKEN FROM SHOPORA BACKEND
// ==========================================

const removeTokenFromBackend = async (token) => {
  const response = await fetch(`${API_URL}/push/remove`, {
    method: "DELETE",

    headers: {
      "Content-Type": "application/json",
    },

    credentials: "include",

    body: JSON.stringify({ token }),
  });

  return await getResponseData(response);
};

// CHECK WHETHER THIS ACCOUNT HAS ACTIVE PUSH TOKENS

export const getPushNotificationStatus = async () => {
  const response = await fetch(`${API_URL}/push/my-tokens`, {
    credentials: "include",
    cache: "no-store",
  });

  const result = await getResponseData(response);

  return result.count > 0;
};

// ==========================================
// ENABLE PUSH NOTIFICATIONS
// ==========================================

export const enablePushNotifications = async () => {
  try {
    // Check browser support

    if (typeof window === "undefined" || !("Notification" in window)) {
      throw new Error("Your browser does not support notifications.");
    }

    if (!("serviceWorker" in navigator)) {
      throw new Error("Your browser does not support service workers.");
    }

    if (!window.isSecureContext) {
      throw new Error("Notifications require HTTPS or localhost.");
    }

    // Check VAPID key

    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;

    if (!vapidKey) {
      throw new Error("Firebase VAPID key is missing.");
    }

    // Request browser permission

    let permission = Notification.permission;

    if (permission !== "granted") {
      permission = await Notification.requestPermission();
    }

    if (permission !== "granted") {
      throw new Error("Notification permission was not granted.");
    }

    // Register service worker

    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js",
    );

    await navigator.serviceWorker.ready;

    // Get Firebase messaging

    const messaging = await getFirebaseMessaging();

    if (!messaging) {
      throw new Error("Firebase messaging is unavailable.");
    }

    // Generate FCM token

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      throw new Error("Unable to generate Firebase token.");
    }

    // Register token with Shopora backend

    await registerTokenWithBackend(token);

    return {
      success: true,
      message: "Notifications enabled successfully!",
      token,
    };
  } catch (error) {
    console.error("Enable push notifications error:", error);

    return {
      success: false,
      message: error.message || "Unable to enable notifications.",
    };
  }
};

// ==========================================
// DISABLE PUSH NOTIFICATIONS
// ==========================================

export const disablePushNotifications = async () => {
  try {
    if (!("serviceWorker" in navigator)) {
      throw new Error("Service workers are not supported.");
    }

    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;

    if (!vapidKey) {
      throw new Error("Firebase VAPID key is missing.");
    }

    const messaging = await getFirebaseMessaging();

    if (!messaging) {
      throw new Error("Firebase messaging is unavailable.");
    }

    // Get existing service worker registration

    const registration = await navigator.serviceWorker.getRegistration(
      "/firebase-messaging-sw.js",
    );

    if (!registration) {
      throw new Error("Notification service worker was not found.");
    }

    // Get current FCM token

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (token) {
      // Remove token from backend first

      await removeTokenFromBackend(token);

      // Delete token from Firebase

      await deleteToken(messaging);
    }

    return {
      success: true,
      message: "Notifications disabled successfully.",
    };
  } catch (error) {
    console.error("Disable push notifications error:", error);

    return {
      success: false,
      message: error.message || "Unable to disable notifications.",
    };
  }
};

// ==========================================
// FOREGROUND NOTIFICATION LISTENER
// ==========================================

export const listenForegroundNotifications = async (callback) => {
  try {
    const messaging = await getFirebaseMessaging();

    if (!messaging) {
      return () => {};
    }

    const unsubscribe = onMessage(messaging, (payload) => {
      console.log("Foreground notification:", payload);

      callback?.(payload);
    });

    return unsubscribe;
  } catch (error) {
    console.error("Foreground notification error:", error);

    return () => {};
  }
};

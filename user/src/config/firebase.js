
import {
    initializeApp,
    getApps,
    getApp,
} from "firebase/app";

import {
    getMessaging,
    isSupported,
} from "firebase/messaging";

// ==========================================
// FIREBASE CONFIGURATION
// ==========================================

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// ==========================================
// VALIDATE FIREBASE CONFIGURATION
// ==========================================

const requiredConfig = [
    "apiKey",
    "projectId",
    "messagingSenderId",
    "appId",
];

const missingConfig = requiredConfig.filter(
    (key) => !firebaseConfig[key]
);

if (missingConfig.length > 0) {
    console.error(
        "Missing Firebase configuration:",
        missingConfig.join(", ")
    );
}

// ==========================================
// INITIALIZE FIREBASE APP
// ==========================================

const app =
    getApps().length > 0
        ? getApp()
        : initializeApp(firebaseConfig);

// ==========================================
// GET FIREBASE MESSAGING
// ==========================================

export const getFirebaseMessaging = async () => {
    try {
        if (missingConfig.length > 0) {
            throw new Error(
                "Firebase configuration is incomplete."
            );
        }

        const supported = await isSupported();

        if (!supported) {
            console.warn(
                "Firebase messaging is not supported in this browser."
            );

            return null;
        }

        return getMessaging(app);

    } catch (error) {
        console.error(
            "Firebase messaging initialization error:",
            error
        );

        return null;
    }
};

export default app;

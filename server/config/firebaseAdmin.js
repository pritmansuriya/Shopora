import admin from "firebase-admin";

let firebaseApp = null;

// ==========================================
// INITIALIZE FIREBASE ADMIN
// ==========================================

const initializeFirebase = () => {
  // Return existing Firebase app

  if (firebaseApp) {
    return firebaseApp;
  }

  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } =
    process.env;

  // Check environment variables

  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
    console.warn("Firebase credentials are not configured.");

    return null;
  }

  try {
    // Convert escaped newlines into actual newlines

    const privateKey = FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n");

    // Initialize Firebase Admin

    firebaseApp =
      admin.apps.length > 0
        ? admin.app()
        : admin.initializeApp({
            credential: admin.credential.cert({
              projectId: FIREBASE_PROJECT_ID,
              clientEmail: FIREBASE_CLIENT_EMAIL,
              privateKey,
            }),
          });

    console.log("Firebase Admin initialized successfully.");

    return firebaseApp;
  } catch (error) {
    console.error("Firebase initialization failed:", error.message);

    return null;
  }
};

// ==========================================
// GET FIREBASE ADMIN
// ==========================================

export const getFirebaseAdmin = () => {
  const app = initializeFirebase();

  if (!app) {
    throw new Error("Firebase Admin is not configured.");
  }

  return app;
};

export default initializeFirebase;

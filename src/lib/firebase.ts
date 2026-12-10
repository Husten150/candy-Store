import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBhRAQtrd8DkfWYDjh0f6VBQImG9lnofJ0",
  authDomain: "candy-store-85e1e.firebaseapp.com",
  projectId: "candy-store-85e1e",
  storageBucket: "candy-store-85e1e.firebasestorage.app",
  messagingSenderId: "426717009807",
  appId: "1:426717009807:web:a8978387bbabb2702c5dfa",
  measurementId: "G-TMZ253D92N",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  if (typeof window === "undefined") {
    return getFirestore(app);
  }
  try {
    return initializeFirestore(app, { experimentalForceLongPolling: true });
  } catch {
    return getFirestore(app);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export let analytics: Analytics | null = null;
if (typeof window !== "undefined") {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {});
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

if (typeof window !== "undefined") {
  testConnection();
}

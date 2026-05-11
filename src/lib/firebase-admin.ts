import {
  initializeApp,
  getApps,
  cert,
  type ServiceAccount,
} from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

function initAdmin() {
  if (getApps().length > 0) return;

  const base64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;

  if (base64) {
    // Production / Vercel: service account stored as base64 env var
    const serviceAccount = JSON.parse(
      Buffer.from(base64, "base64").toString("utf8")
    ) as ServiceAccount;
    initializeApp({ credential: cert(serviceAccount) });
  } else {
    // Local dev with GOOGLE_APPLICATION_CREDENTIALS or emulator
    initializeApp();
  }
}

initAdmin();

export const adminDb = getFirestore();
export const adminAuth = getAuth();

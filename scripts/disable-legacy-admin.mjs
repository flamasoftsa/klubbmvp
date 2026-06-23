/**
 * Deshabilita la cuenta administrativa heredada sin eliminar sus datos.
 * Uso: node scripts/disable-legacy-admin.mjs
 */

import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envContent = readFileSync(resolve(__dirname, "../.env.local"), "utf-8");

function readEnv(name) {
  const processValue = process.env[name]?.trim();
  if (processValue) return processValue;
  const line = envContent
    .split(/\r?\n/)
    .find((candidate) => candidate.startsWith(`${name}=`));
  if (!line) return undefined;
  const value = line.slice(name.length + 1).trim();
  const quoted = value.match(/^(["'])(.*)\1$/);
  return (quoted ? quoted[2] : value) || undefined;
}

const serviceAccountBase64 = readEnv("FIREBASE_SERVICE_ACCOUNT_BASE64");
const currentAdminEmail = readEnv("ADMIN_EMAIL")?.toLowerCase();
const legacyEmail = "admin@klubb.com";

if (!serviceAccountBase64) {
  throw new Error("Falta FIREBASE_SERVICE_ACCOUNT_BASE64.");
}
if (currentAdminEmail === legacyEmail) {
  throw new Error("La cuenta heredada coincide con ADMIN_EMAIL; operación cancelada.");
}

const serviceAccount = JSON.parse(
  Buffer.from(serviceAccountBase64, "base64").toString("utf-8")
);
initializeApp({ credential: cert(serviceAccount) });

const auth = getAuth();
const db = getFirestore();

try {
  const user = await auth.getUserByEmail(legacyEmail);
  await auth.updateUser(user.uid, { disabled: true });
  await auth.revokeRefreshTokens(user.uid);
  await db.collection("users").doc(user.uid).set({
    role: "disabled",
    disabledAt: FieldValue.serverTimestamp(),
    disabledReason: "legacy-admin-credential-rotation",
  }, { merge: true });
  console.log(`✅ Cuenta heredada deshabilitada: ${legacyEmail}`);
} catch (error) {
  if (error?.code === "auth/user-not-found") {
    console.log(`ℹ️  La cuenta heredada no existe: ${legacyEmail}`);
  } else {
    throw error;
  }
}

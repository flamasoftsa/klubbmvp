/**
 * Crea un usuario admin en Firebase para acceder al panel administrativo.
 * Uso: node scripts/create-admin.mjs
 */

import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Leer configuración desde variables del proceso o desde .env.local
const envPath = resolve(__dirname, "../.env.local");
const envContent = readFileSync(envPath, "utf-8");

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

function requireEnv(name) {
  const value = readEnv(name);
  if (!value) {
    console.error(`❌ Falta la variable obligatoria ${name}.`);
    process.exit(1);
  }
  return value;
}

const serviceAccountBase64 = requireEnv("FIREBASE_SERVICE_ACCOUNT_BASE64");
const EMAIL = requireEnv("ADMIN_EMAIL");
const PASSWORD = requireEnv("ADMIN_PASSWORD");
const DISPLAY_NAME = readEnv("ADMIN_DISPLAY_NAME") || "Administrador Klubb";

if (PASSWORD.length < 12) {
  console.error("❌ ADMIN_PASSWORD debe tener al menos 12 caracteres.");
  process.exit(1);
}

const serviceAccount = JSON.parse(
  Buffer.from(serviceAccountBase64, "base64").toString("utf-8")
);

initializeApp({ credential: cert(serviceAccount) });

const auth = getAuth();
const db = getFirestore();

async function main() {
  let uid;

  // Crear o recuperar usuario
  try {
    const existing = await auth.getUserByEmail(EMAIL);
    uid = existing.uid;
    await auth.updateUser(uid, {
      password: PASSWORD,
      displayName: DISPLAY_NAME,
    });
    console.log(`ℹ️  Usuario ya existe (${uid}), rotando credenciales y actualizando rol...`);
  } catch {
    const newUser = await auth.createUser({
      email: EMAIL,
      password: PASSWORD,
      displayName: DISPLAY_NAME,
    });
    uid = newUser.uid;
    console.log(`✅ Usuario creado: ${uid}`);
  }

  // Escribir documento en Firestore
  await db.collection("users").doc(uid).set(
    {
      email: EMAIL,
      displayName: DISPLAY_NAME,
      role: "admin",
      createdAt: new Date().toISOString(),
    },
    { merge: true }
  );

  console.log("\n🎉 Usuario admin listo:");
  console.log(`   Email:      ${EMAIL}`);
  console.log("   Contraseña: configurada de forma segura (no se muestra)");
  console.log(`   Panel:      http://localhost:3001/login`);
}

main().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});

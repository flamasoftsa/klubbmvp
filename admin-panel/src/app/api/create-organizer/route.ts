import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

async function verifyAdmin(req: NextRequest): Promise<string | NextResponse> {
  const idToken = (req.headers.get("authorization") ?? "").replace("Bearer ", "").trim();
  if (!idToken) return NextResponse.json({ error: "No autenticado." }, { status: 401 });

  let uid: string;
  try {
    uid = (await adminAuth.verifyIdToken(idToken)).uid;
  } catch {
    return NextResponse.json({ error: "Token inválido." }, { status: 401 });
  }

  const callerDoc = await adminDb.collection("users").doc(uid).get();
  if (!callerDoc.exists || callerDoc.data()?.role !== "admin") {
    return NextResponse.json({ error: "Sin permisos." }, { status: 403 });
  }
  return uid;
}

// POST: create a new organizer or validator user
export async function POST(req: NextRequest) {
  const result = await verifyAdmin(req);
  if (result instanceof NextResponse) return result;

  try {
    const { displayName, email, password, role, organizerId } = await req.json();

    if (!displayName?.trim() || !email?.trim() || !password?.trim()) {
      return NextResponse.json({ error: "Nombre, email y contraseña son requeridos." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "La contraseña debe tener al menos 6 caracteres." }, { status: 400 });
    }

    const assignedRole = role === "validator" ? "validator" : "organizer";

    if (assignedRole === "validator" && !organizerId?.trim()) {
      return NextResponse.json({ error: "El validador debe estar asignado a un organizador." }, { status: 400 });
    }

    // Verify organizerId exists (for validators)
    if (assignedRole === "validator") {
      const orgDoc = await adminDb.collection("users").doc(organizerId.trim()).get();
      if (!orgDoc.exists || orgDoc.data()?.role !== "organizer") {
        return NextResponse.json({ error: "Organizador no encontrado." }, { status: 400 });
      }
    }

    // Create Firebase Auth user
    const userRecord = await adminAuth.createUser({
      email: email.trim(),
      password: password.trim(),
      displayName: displayName.trim(),
    });

    // Create Firestore user doc
    const docData: Record<string, unknown> = {
      email: email.trim(),
      displayName: displayName.trim(),
      role: assignedRole,
      wishlist: [],
      createdAt: FieldValue.serverTimestamp(),
    };
    if (assignedRole === "validator") {
      docData.organizerId = organizerId.trim();
    }
    await adminDb.collection("users").doc(userRecord.uid).set(docData);

    const roleLabel = assignedRole === "validator" ? "Validador" : "Organizador";
    return NextResponse.json({
      success: true,
      uid: userRecord.uid,
      message: `${roleLabel} ${displayName} creado correctamente.`,
    });
  } catch (err: unknown) {
    console.error("create-user error:", err);
    const msg = err instanceof Error ? err.message : "Error interno.";
    if (msg.includes("email-already-exists")) {
      return NextResponse.json({ error: "Ya existe un usuario con ese email." }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// GET: list organizers and validators
export async function GET(req: NextRequest) {
  const result = await verifyAdmin(req);
  if (result instanceof NextResponse) return result;

  try {
    const [orgSnap, valSnap] = await Promise.all([
      adminDb.collection("users").where("role", "==", "organizer").orderBy("createdAt", "desc").get(),
      adminDb.collection("users").where("role", "==", "validator").orderBy("createdAt", "desc").get(),
    ]);

    type UserRow = Record<string, unknown> & { uid: string; createdAt: string | null };
    const mapDoc = (d: FirebaseFirestore.QueryDocumentSnapshot): UserRow => ({
      uid: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.()?.toISOString() ?? null,
    });

    const organizers = orgSnap.docs.map(mapDoc);
    const validators = valSnap.docs.map(mapDoc);

    // Attach organizer display name to each validator
    const orgMap = new Map(organizers.map((o) => [o.uid, o.displayName as string]));
    const validatorsWithOrg = validators.map((v) => ({
      ...v,
      organizerName: orgMap.get(v.organizerId as string) ?? "—",
    }));

    return NextResponse.json({ organizers, validators: validatorsWithOrg });
  } catch (err) {
    console.error("list users error:", err);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}

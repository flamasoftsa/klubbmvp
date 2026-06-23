import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import * as jwt from "jsonwebtoken";

interface JwtPayload {
  ticketId: string;
  eventId: string;
  userId: string;
  orderId: string;
  issuedAt: number;
}

async function verifyAccess(req: NextRequest): Promise<
  { uid: string; role: string; organizerId: string | null } | NextResponse
> {
  const idToken = (req.headers.get("authorization") ?? "").replace("Bearer ", "").trim();
  if (!idToken) return NextResponse.json({ error: "No autenticado." }, { status: 401 });

  let uid: string;
  try {
    uid = (await adminAuth.verifyIdToken(idToken)).uid;
  } catch {
    return NextResponse.json({ error: "Token inválido." }, { status: 401 });
  }

  const userDoc = await adminDb.collection("users").doc(uid).get();
  const role = userDoc.data()?.role;
  if (!userDoc.exists || (role !== "validator" && role !== "admin")) {
    return NextResponse.json({ error: "Sin permisos de validación." }, { status: 403 });
  }

  const organizerId: string | null = userDoc.data()?.organizerId ?? null;
  if (role === "validator" && !organizerId) {
    return NextResponse.json(
      { error: "Validador sin organizador asignado." },
      { status: 403 }
    );
  }
  return { uid, role, organizerId };
}

// POST: look up ticket (does NOT mark as used)
export async function POST(req: NextRequest) {
  const access = await verifyAccess(req);
  if (access instanceof NextResponse) return access;

  const { role, organizerId } = access;

  try {
    const { signature, ticketId: directId } = await req.json();
    let ticketId: string;

    if (signature) {
      const secret = process.env.JWT_SECRET;
      if (!secret) return NextResponse.json({ error: "JWT_SECRET no configurado." }, { status: 500 });
      try {
        const payload = jwt.verify(signature, secret, { issuer: "klubb" }) as JwtPayload;
        ticketId = payload.ticketId;
      } catch {
        return NextResponse.json({ error: "QR inválido o expirado." }, { status: 400 });
      }
    } else if (directId) {
      ticketId = directId;
    } else {
      return NextResponse.json({ error: "Proporciona un QR o ID de ticket." }, { status: 400 });
    }

    const snap = await adminDb.collection("tickets").doc(ticketId).get();
    if (!snap.exists) return NextResponse.json({ error: "Ticket no encontrado." }, { status: 404 });

    const data = snap.data() as Record<string, unknown>;

    // ── Organizer scope check ───────────────────────────────────────────
    // Validators are scoped to their organizer's events.
    // Admins bypass this check.
    if (role === "validator") {
      const eventId = data.eventId as string | undefined;
      if (!eventId) {
        return NextResponse.json({ error: "Ticket sin evento asociado." }, { status: 400 });
      }
      const eventSnap = await adminDb.collection("events").doc(eventId).get();
      if (!eventSnap.exists) {
        return NextResponse.json({ error: "Evento del ticket no encontrado." }, { status: 404 });
      }
      const eventOrganizerId = eventSnap.data()?.organizerId as string | undefined;
      if (eventOrganizerId !== organizerId) {
        return NextResponse.json({ error: "Este ticket no pertenece a tus eventos." }, { status: 403 });
      }
    }
    // ────────────────────────────────────────────────────────────────────

    const ticket = { id: snap.id, ...data };

    if (data.used) {
      return NextResponse.json({ valid: false, alreadyUsed: true, ticket });
    }
    return NextResponse.json({ valid: true, alreadyUsed: false, ticket });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}

// PATCH: mark ticket as used
export async function PATCH(req: NextRequest) {
  const access = await verifyAccess(req);
  if (access instanceof NextResponse) return access;

  const { uid, role, organizerId } = access;

  try {
    const { ticketId } = await req.json();
    if (!ticketId) return NextResponse.json({ error: "ticketId requerido." }, { status: 400 });

    const ticketRef = adminDb.collection("tickets").doc(ticketId);
    await adminDb.runTransaction(async (transaction) => {
      const ticketSnap = await transaction.get(ticketRef);
      if (!ticketSnap.exists) throw new Error("Ticket no encontrado.");
      if (ticketSnap.data()?.used) throw new Error("Ya fue utilizado.");

      if (role === "validator") {
        const eventId = ticketSnap.data()?.eventId as string | undefined;
        if (!eventId) throw new Error("Ticket sin evento asociado.");

        const eventRef = adminDb.collection("events").doc(eventId);
        const eventSnap = await transaction.get(eventRef);
        if (!eventSnap.exists) throw new Error("Evento del ticket no encontrado.");
        if (eventSnap.data()?.organizerId !== organizerId) {
          throw new Error("Este ticket no pertenece a tus eventos.");
        }
      }

      transaction.update(ticketRef, {
        used: true,
        usedAt: FieldValue.serverTimestamp(),
        usedBy: uid,
      });
    });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error(err);
    const message = err instanceof Error ? err.message : "Error interno.";
    const statuses: Record<string, number> = {
      "Ticket no encontrado.": 404,
      "Ya fue utilizado.": 409,
      "Ticket sin evento asociado.": 400,
      "Evento del ticket no encontrado.": 404,
      "Este ticket no pertenece a tus eventos.": 403,
    };
    return NextResponse.json(
      { error: statuses[message] ? message : "Error interno." },
      { status: statuses[message] ?? 500 }
    );
  }
}

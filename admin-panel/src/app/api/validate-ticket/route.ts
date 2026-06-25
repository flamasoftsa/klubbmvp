import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import * as jwt from "jsonwebtoken";

interface JwtPayload {
  ticketId: string;
  eventId: string;
  userId: string;
  ticketTypeId: string;
  orderId: string;
  issuedAt: number;
}

export async function POST(req: NextRequest) {
  try {
    // ── Auth: verify admin token ───────────────────────────────────────
    const idToken = (req.headers.get("authorization") ?? "").replace("Bearer ", "").trim();
    if (!idToken) return NextResponse.json({ error: "No autenticado." }, { status: 401 });

    let uid: string;
    try {
      uid = (await adminAuth.verifyIdToken(idToken)).uid;
    } catch {
      return NextResponse.json({ error: "Token inválido." }, { status: 401 });
    }

    // Verify admin role
    const userDoc = await adminDb.collection("users").doc(uid).get();
    if (!userDoc.exists || userDoc.data()?.role !== "admin") {
      return NextResponse.json({ error: "Sin permisos." }, { status: 403 });
    }

    // ── Body ──────────────────────────────────────────────────────────
    const { signature, ticketId: directTicketId } = await req.json();

    let ticketId: string;

    if (signature) {
      // Verify JWT signature (from QR)
      const jwtSecret = process.env.JWT_SECRET;
      if (!jwtSecret) return NextResponse.json({ error: "JWT_SECRET no configurado." }, { status: 500 });

      try {
        const payload = jwt.verify(signature, jwtSecret, { issuer: "klubb" }) as JwtPayload;
        ticketId = payload.ticketId;
      } catch {
        return NextResponse.json({ error: "QR inválido o expirado." }, { status: 400 });
      }
    } else if (directTicketId) {
      ticketId = directTicketId;
    } else {
      return NextResponse.json({ error: "Proporciona un QR o ID de ticket." }, { status: 400 });
    }

    // ── Fetch ticket ──────────────────────────────────────────────────
    const ticketRef = adminDb.collection("tickets").doc(ticketId);
    const ticketSnap = await ticketRef.get();

    if (!ticketSnap.exists) {
      return NextResponse.json({ error: "Ticket no encontrado." }, { status: 404 });
    }

    const ticketData = ticketSnap.data() as Record<string, unknown>;
    const ticket = { id: ticketSnap.id, ...ticketData };

    if (ticketData.used) {
      return NextResponse.json({
        valid: false,
        alreadyUsed: true,
        ticket,
        message: "Este ticket ya fue utilizado.",
      });
    }

    return NextResponse.json({ valid: true, alreadyUsed: false, ticket });
  } catch (err) {
    console.error("validate-ticket error:", err);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    // ── Auth ──────────────────────────────────────────────────────────
    const idToken = (req.headers.get("authorization") ?? "").replace("Bearer ", "").trim();
    if (!idToken) return NextResponse.json({ error: "No autenticado." }, { status: 401 });

    let uid: string;
    try {
      uid = (await adminAuth.verifyIdToken(idToken)).uid;
    } catch {
      return NextResponse.json({ error: "Token inválido." }, { status: 401 });
    }

    const userDoc = await adminDb.collection("users").doc(uid).get();
    if (!userDoc.exists || userDoc.data()?.role !== "admin") {
      return NextResponse.json({ error: "Sin permisos." }, { status: 403 });
    }

    const { ticketId } = await req.json();
    if (!ticketId) return NextResponse.json({ error: "ticketId requerido." }, { status: 400 });

    const ticketRef = adminDb.collection("tickets").doc(ticketId);
    await adminDb.runTransaction(async (transaction) => {
      const ticketSnap = await transaction.get(ticketRef);
      if (!ticketSnap.exists) throw new Error("Ticket no encontrado.");
      if (ticketSnap.data()?.used) throw new Error("Ya fue utilizado.");

      transaction.update(ticketRef, {
        used: true,
        usedAt: FieldValue.serverTimestamp(),
        usedBy: uid,
      });
    });

    return NextResponse.json({ success: true, message: "Ticket marcado como utilizado." });
  } catch (err: unknown) {
    console.error("validate-ticket PATCH error:", err);
    const message = err instanceof Error ? err.message : "Error interno.";
    const statuses: Record<string, number> = {
      "Ticket no encontrado.": 404,
      "Ya fue utilizado.": 409,
    };
    return NextResponse.json(
      { error: statuses[message] ? message : "Error interno." },
      { status: statuses[message] ?? 500 }
    );
  }
}

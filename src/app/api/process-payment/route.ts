import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import * as jwt from "jsonwebtoken";
import { sendTicketEmail } from "@/lib/email-server";

interface ProcessPaymentBody {
  eventId: string;
  ticketTypeId: string;
  quantity: number;
  holderName: string;
  holderEmail: string;
}

interface TicketType {
  id: string;
  name: string;
  price: number;
  description: string;
  capacity: number;
  sold?: number;
}

export async function POST(req: NextRequest) {
  try {
    // ── Auth ───────────────────────────────────────────────────────────
    const idToken = (req.headers.get("authorization") ?? "")
      .replace("Bearer ", "")
      .trim();

    if (!idToken) {
      return NextResponse.json({ error: "No autenticado." }, { status: 401 });
    }

    let uid: string;
    try {
      uid = (await adminAuth.verifyIdToken(idToken)).uid;
    } catch {
      return NextResponse.json({ error: "Token inválido." }, { status: 401 });
    }

    // ── Body ───────────────────────────────────────────────────────────
    const { eventId, ticketTypeId, quantity, holderName, holderEmail } =
      (await req.json()) as ProcessPaymentBody;

    if (!eventId || !ticketTypeId || !quantity) {
      return NextResponse.json(
        { error: "Faltan campos requeridos." },
        { status: 400 }
      );
    }
    if (quantity < 1 || quantity > 10) {
      return NextResponse.json(
        { error: "Cantidad debe ser entre 1 y 10." },
        { status: 400 }
      );
    }

    // ── Evento ─────────────────────────────────────────────────────────
    const eventRef = adminDb.collection("events").doc(eventId);
    const eventSnap = await eventRef.get();

    if (!eventSnap.exists) {
      return NextResponse.json(
        { error: "Evento no encontrado." },
        { status: 404 }
      );
    }

    const eventData = eventSnap.data()!;

    if (!eventData.published) {
      return NextResponse.json(
        { error: "El evento no está publicado." },
        { status: 400 }
      );
    }

    // ── Tipo de ticket ─────────────────────────────────────────────────
    const ticketTypes: TicketType[] = eventData.ticketTypes ?? [];
    const ticketType = ticketTypes.find((t) => t.id === ticketTypeId);

    if (!ticketType) {
      return NextResponse.json(
        { error: "Tipo de ticket no encontrado." },
        { status: 404 }
      );
    }

    // ── Capacidad ──────────────────────────────────────────────────────
    const sold = ticketType.sold ?? 0;
    if (ticketType.capacity > 0 && sold + quantity > ticketType.capacity) {
      return NextResponse.json(
        { error: "No hay suficientes tickets disponibles." },
        { status: 409 }
      );
    }

    const orderId = `ORD-${Date.now()}-${uid.slice(0, 6)}`;

    // ── JWT secret ─────────────────────────────────────────────────────
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return NextResponse.json(
        { error: "JWT_SECRET no configurado." },
        { status: 500 }
      );
    }

    // ── Crear tickets en Firestore ─────────────────────────────────────
    const ticketIds: string[] = [];
    const batch = adminDb.batch();

    for (let i = 0; i < quantity; i++) {
      const ticketRef = adminDb.collection("tickets").doc();
      const ticketId = ticketRef.id;

      const signature = jwt.sign(
        {
          ticketId,
          eventId,
          userId: uid,
          ticketTypeId,
          orderId,
          issuedAt: Date.now(),
        },
        jwtSecret,
        { expiresIn: "365d", issuer: "klubb" }
      );

      batch.set(ticketRef, {
        eventId,
        userId: uid,
        ticketType,
        price: ticketType.price,
        used: false,
        signature,
        issuedAt: FieldValue.serverTimestamp(),
        orderId,
        eventName: eventData.name,
        eventDate: eventData.date,
        eventVenue: eventData.venue,
        holderName,
        holderEmail,
      });

      ticketIds.push(ticketId);
    }

    // Actualizar contador de vendidos
    batch.update(eventRef, {
      ticketTypes: ticketTypes.map((t) =>
        t.id === ticketTypeId ? { ...t, sold: (t.sold ?? 0) + quantity } : t
      ),
    });

    await batch.commit();

    // ── Email (no bloquea la respuesta) ────────────────────────────────
    const eventDate = eventData.date?.toDate
      ? eventData.date.toDate()
      : new Date(eventData.date._seconds * 1000);

    sendTicketEmail({
      to: holderEmail,
      holderName,
      eventName: eventData.name,
      eventDate,
      eventVenue: eventData.venue,
      ticketTypeName: ticketType.name,
      quantity,
      totalAmount: ticketType.price * quantity,
      orderId,
      ticketIds,
    }).catch((err) => console.error("Email error:", err));

    return NextResponse.json({ success: true, ticketIds, orderId });
  } catch (err: unknown) {
    console.error("process-payment error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error interno." },
      { status: 500 }
    );
  }
}

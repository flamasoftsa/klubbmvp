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
    if (!holderName?.trim() || !holderEmail?.trim()) {
      return NextResponse.json(
        { error: "Nombre y email del asistente son obligatorios." },
        { status: 400 }
      );
    }

    // ── JWT secret — fail fast ─────────────────────────────────────────
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error("FATAL: JWT_SECRET no configurado");
      return NextResponse.json(
        { error: "Configuración del servidor incompleta." },
        { status: 500 }
      );
    }

    const orderId = `ORD-${Date.now()}-${uid.slice(0, 6)}`;
    const eventRef = adminDb.collection("events").doc(eventId);

    // Pre-generate ticket document refs so we know IDs before the transaction
    const ticketRefs = Array.from({ length: quantity }, () =>
      adminDb.collection("tickets").doc()
    );

    // ── Atomic transaction: check capacity + create tickets ───────────
    let ticketTypeSnapshot: TicketType | null = null;
    let eventNameSnapshot = "";
    let eventDateSnapshot: unknown = null;
    let eventVenueSnapshot = "";

    try {
      await adminDb.runTransaction(async (t) => {
        const eventSnap = await t.get(eventRef);

        if (!eventSnap.exists) {
          throw new Error("Evento no encontrado.");
        }

        const eventData = eventSnap.data()!;

        if (!eventData.published) {
          throw new Error("El evento no está publicado.");
        }

        const ticketTypes: TicketType[] = eventData.ticketTypes ?? [];
        const ticketType = ticketTypes.find((t) => t.id === ticketTypeId);

        if (!ticketType) {
          throw new Error("Tipo de ticket no encontrado.");
        }

        // Paid checkout is intentionally disabled until the payment provider
        // confirms charges server-side. Never issue a paid ticket for free.
        if (ticketType.price > 0) {
          throw new Error("Los pagos están temporalmente deshabilitados.");
        }

        const sold = ticketType.sold ?? 0;
        if (ticketType.capacity > 0 && sold + quantity > ticketType.capacity) {
          throw new Error("No hay suficientes tickets disponibles.");
        }

        // Capture data for use after transaction
        ticketTypeSnapshot = ticketType;
        eventNameSnapshot = eventData.name;
        eventDateSnapshot = eventData.date;
        eventVenueSnapshot = eventData.venue;

        // Create ticket documents inside the transaction
        for (const ticketRef of ticketRefs) {
          const signature = jwt.sign(
            {
              ticketId: ticketRef.id,
              eventId,
              userId: uid,
              ticketTypeId,
              orderId,
              issuedAt: Date.now(),
            },
            jwtSecret,
            { expiresIn: "365d", issuer: "klubb" }
          );

          t.set(ticketRef, {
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
            holderName: holderName.trim(),
            holderEmail: holderEmail.trim(),
          });
        }

        // Atomically update sold count
        t.update(eventRef, {
          ticketTypes: ticketTypes.map((tt) =>
            tt.id === ticketTypeId
              ? { ...tt, sold: (tt.sold ?? 0) + quantity }
              : tt
          ),
        });
      });
    } catch (txErr: unknown) {
      const msg = txErr instanceof Error ? txErr.message : "Error interno.";
      const knownErrors = [
        "Evento no encontrado.",
        "El evento no está publicado.",
        "Tipo de ticket no encontrado.",
        "No hay suficientes tickets disponibles.",
      ];
      const status = msg === "Los pagos están temporalmente deshabilitados."
        ? 503
        : knownErrors.includes(msg)
          ? 409
          : 500;
      return NextResponse.json({ error: msg }, { status });
    }

    const ticketIds = ticketRefs.map((r) => r.id);

    // ── Email (non-blocking — failure doesn't cancel the order) ────────
    const eventDate =
      eventDateSnapshot && typeof (eventDateSnapshot as { toDate?: () => Date }).toDate === "function"
        ? (eventDateSnapshot as { toDate: () => Date }).toDate()
        : new Date(
            ((eventDateSnapshot as { _seconds?: number })._seconds ?? 0) * 1000
          );

    sendTicketEmail({
      to: holderEmail.trim(),
      holderName: holderName.trim(),
      eventName: eventNameSnapshot,
      eventDate,
      eventVenue: eventVenueSnapshot,
      ticketTypeName: ticketTypeSnapshot!.name,
      quantity,
      totalAmount: ticketTypeSnapshot!.price * quantity,
      orderId,
      ticketIds,
    }).catch((err) =>
      console.error(`Email error for order ${orderId}:`, err)
    );

    return NextResponse.json({ success: true, ticketIds, orderId });
  } catch (err: unknown) {
    console.error("process-payment error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error interno." },
      { status: 500 }
    );
  }
}

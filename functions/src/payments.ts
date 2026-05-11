import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as jwt from "jsonwebtoken";
import axios from "axios";
import { sendTicketEmail } from "./email";

interface ProcessPaymentData {
  kushkiToken: string;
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

interface KushkiChargeResponse {
  ticketNumber?: string;
  code?: string;
  message?: string;
  details?: string;
}

async function chargeKushki(
  token: string,
  amount: {
    subtotalIva: number;
    iva: number;
    subtotalIva0: number;
    currency: string;
  },
  orderId: string,
  metadata: { description: string }
): Promise<string> {
  const privateKey = process.env.KUSHKI_PRIVATE_KEY;
  const isTest = process.env.KUSHKI_IS_TEST === "true";

  if (!privateKey) {
    throw new functions.https.HttpsError(
      "failed-precondition",
      "Kushki private key not configured"
    );
  }

  const endpoint = isTest
    ? "https://api-uat.kushkipagos.com/charges/v1/charges"
    : "https://api.kushkipagos.com/charges/v1/charges";

  const body = {
    token,
    amount: {
      subtotalIva: amount.subtotalIva,
      iva: amount.iva,
      subtotalIva0: amount.subtotalIva0,
      currency: amount.currency,
    },
    metadata: {
      description: metadata.description,
      orderId,
    },
  };

  const response = await axios.post<KushkiChargeResponse>(endpoint, body, {
    headers: {
      "Content-Type": "application/json",
      "Private-Merchant-Id": privateKey,
    },
  });

  const data = response.data;

  if (!data.ticketNumber) {
    const msg = data.message || data.details || "Payment declined by Kushki";
    throw new functions.https.HttpsError("aborted", msg);
  }

  return data.ticketNumber;
}

export const processPayment = functions.https.onCall(
  async (request) => {
    const auth = request.auth;
    if (!auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "User must be authenticated"
      );
    }

    const data = request.data as ProcessPaymentData;
    const {
      kushkiToken,
      eventId,
      ticketTypeId,
      quantity,
      holderName,
      holderEmail,
    } = data;

    if (!kushkiToken || !eventId || !ticketTypeId || !quantity) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "Missing required fields"
      );
    }

    if (quantity < 1 || quantity > 10) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "Quantity must be between 1 and 10"
      );
    }

    const db = admin.firestore();

    // Fetch event
    const eventRef = db.collection("events").doc(eventId);
    const eventSnap = await eventRef.get();

    if (!eventSnap.exists) {
      throw new functions.https.HttpsError("not-found", "Event not found");
    }

    const eventData = eventSnap.data()!;

    if (!eventData.published) {
      throw new functions.https.HttpsError(
        "failed-precondition",
        "Event is not published"
      );
    }

    // Find ticket type
    const ticketTypes: TicketType[] = eventData.ticketTypes || [];
    const ticketType = ticketTypes.find((t) => t.id === ticketTypeId);

    if (!ticketType) {
      throw new functions.https.HttpsError(
        "not-found",
        "Ticket type not found"
      );
    }

    // Check capacity
    const sold = ticketType.sold || 0;
    if (
      ticketType.capacity > 0 &&
      sold + quantity > ticketType.capacity
    ) {
      throw new functions.https.HttpsError(
        "resource-exhausted",
        "Not enough tickets available"
      );
    }

    const totalAmount = ticketType.price * quantity;
    const orderId = `ORD-${Date.now()}-${auth.uid.slice(0, 6)}`;

    // Charge via Kushki (skip actual charge if price is 0)
    let kushkiTicketNumber = "FREE";
    if (totalAmount > 0) {
      const subtotalIva0 = 0;
      const iva = parseFloat((totalAmount * 0.12).toFixed(2));
      const subtotalIva = parseFloat((totalAmount - iva).toFixed(2));

      kushkiTicketNumber = await chargeKushki(
        kushkiToken,
        {
          subtotalIva,
          iva,
          subtotalIva0,
          currency: "USD",
        },
        orderId,
        {
          description: `${quantity}x ${ticketType.name} - ${eventData.name}`,
        }
      );
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new functions.https.HttpsError(
        "failed-precondition",
        "JWT secret not configured"
      );
    }

    // Create tickets in Firestore
    const ticketIds: string[] = [];
    const batch = db.batch();

    for (let i = 0; i < quantity; i++) {
      const ticketRef = db.collection("tickets").doc();
      const ticketId = ticketRef.id;

      // Sign QR payload with JWT
      const qrPayload = {
        ticketId,
        eventId,
        userId: auth.uid,
        ticketTypeId,
        orderId,
        issuedAt: Date.now(),
      };

      const signature = jwt.sign(qrPayload, jwtSecret, {
        expiresIn: "365d",
        issuer: "klubb",
      });

      const ticketData = {
        eventId,
        userId: auth.uid,
        ticketType: ticketType,
        price: ticketType.price,
        used: false,
        signature,
        issuedAt: admin.firestore.FieldValue.serverTimestamp(),
        orderId,
        eventName: eventData.name,
        eventDate: eventData.date,
        eventVenue: eventData.venue,
        holderName,
        holderEmail,
        kushkiTicketNumber,
      };

      batch.set(ticketRef, ticketData);
      ticketIds.push(ticketId);
    }

    // Update sold count on ticket type
    const updatedTicketTypes = ticketTypes.map((t) => {
      if (t.id === ticketTypeId) {
        return { ...t, sold: (t.sold || 0) + quantity };
      }
      return t;
    });

    batch.update(eventRef, { ticketTypes: updatedTicketTypes });

    await batch.commit();

    // Send confirmation email (non-blocking)
    try {
      await sendTicketEmail({
        to: holderEmail,
        holderName,
        eventName: eventData.name,
        eventDate: eventData.date.toDate
          ? eventData.date.toDate()
          : new Date(eventData.date._seconds * 1000),
        eventVenue: eventData.venue,
        ticketTypeName: ticketType.name,
        quantity,
        totalAmount,
        orderId,
        ticketIds,
      });
    } catch (emailError) {
      functions.logger.error("Failed to send ticket email:", emailError);
      // Don't fail the whole transaction for email errors
    }

    return {
      success: true,
      ticketIds,
      orderId,
      message: `${quantity} ticket(s) purchased successfully`,
    };
  }
);

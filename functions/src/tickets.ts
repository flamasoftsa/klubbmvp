import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as jwt from "jsonwebtoken";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

interface GenerateTicketPDFData {
  ticketId: string;
}

interface TicketDoc {
  eventId: string;
  userId: string;
  ticketType: { id: string; name: string; price: number; description: string };
  price: number;
  used: boolean;
  signature: string;
  issuedAt: admin.firestore.Timestamp;
  orderId: string;
  eventName: string;
  eventDate: admin.firestore.Timestamp;
  eventVenue: string;
  holderName: string;
  holderEmail: string;
}

function formatDate(ts: admin.firestore.Timestamp): string {
  const date = ts.toDate();
  return new Intl.DateTimeFormat("es-EC", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Guayaquil",
  }).format(date);
}

function formatPrice(amount: number): string {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

async function generateQRDataURL(data: string): Promise<string> {
  return QRCode.toDataURL(data, {
    width: 300,
    margin: 2,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
    errorCorrectionLevel: "H",
  });
}

async function buildTicketPDF(ticket: TicketDoc & { id: string }): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: [595, 280], // Custom landscape-ish ticket size (A5 width × short height)
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Ticket — ${ticket.eventName}`,
          Author: "Klubb",
          Subject: ticket.eventName,
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // ── Background ────────────────────────────────────────────────────
      // Dark left panel (65%)
      const leftWidth = 380;
      doc.rect(0, 0, leftWidth, 280).fill("#0d0d0d");
      // Light QR panel (35%)
      doc.rect(leftWidth, 0, 595 - leftWidth, 280).fill("#ffffff");

      // Accent strip top
      doc
        .rect(0, 0, leftWidth, 6)
        .fill("#7c3aed");

      // ── Left panel: event info ────────────────────────────────────────
      const lx = 32;
      let ly = 28;

      // App name / logo text
      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor("#7c3aed")
        .text("KLUBB", lx, ly, { characterSpacing: 3 });

      ly += 28;

      // Event name
      doc
        .font("Helvetica-Bold")
        .fontSize(18)
        .fillColor("#ffffff")
        .text(ticket.eventName, lx, ly, {
          width: leftWidth - lx - 20,
          lineGap: 2,
        });

      ly += doc.currentLineHeight(true) * 1.4 + 6;

      // Ticket type badge
      doc
        .roundedRect(lx, ly, 100, 18, 4)
        .fill("#7c3aed");
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor("#ffffff")
        .text(ticket.ticketType.name.toUpperCase(), lx + 8, ly + 4);

      ly += 28;

      // Date
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#aaaaaa")
        .text("FECHA", lx, ly);
      ly += 13;
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor("#eeeeee")
        .text(formatDate(ticket.eventDate), lx, ly, {
          width: leftWidth - lx - 20,
        });
      ly += 18;

      // Venue
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#aaaaaa")
        .text("LUGAR", lx, ly);
      ly += 13;
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor("#eeeeee")
        .text(ticket.eventVenue, lx, ly, { width: leftWidth - lx - 20 });
      ly += 18;

      // Holder
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#aaaaaa")
        .text("TITULAR", lx, ly);
      ly += 13;
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor("#eeeeee")
        .text(ticket.holderName || "—", lx, ly);

      // Bottom order info
      const bottomY = 252;
      doc
        .moveTo(lx, bottomY - 10)
        .lineTo(leftWidth - 20, bottomY - 10)
        .strokeColor("#1f1f1f")
        .lineWidth(1)
        .stroke();

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#555555")
        .text(`Orden: ${ticket.orderId}`, lx, bottomY, {
          width: 200,
          lineBreak: false,
        });

      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor(ticket.price === 0 ? "#a78bfa" : "#ffffff")
        .text(
          ticket.price === 0 ? "GRATIS" : formatPrice(ticket.price),
          leftWidth - 90,
          bottomY,
          { width: 70, align: "right" }
        );

      // ── Dashed separator ──────────────────────────────────────────────
      doc
        .moveTo(leftWidth, 20)
        .lineTo(leftWidth, 260)
        .strokeColor("#cccccc")
        .lineWidth(1)
        .dash(6, { space: 4 })
        .stroke()
        .undash();

      // Tear-off circles
      doc
        .circle(leftWidth, 0, 12)
        .fill("#0a0a0a");
      doc
        .circle(leftWidth, 280, 12)
        .fill("#0a0a0a");

      // ── Right panel: QR code ──────────────────────────────────────────
      const qrX = leftWidth + 8;

      // Generate QR
      const qrDataURL = await generateQRDataURL(ticket.signature);
      const qrBase64 = qrDataURL.replace(/^data:image\/png;base64,/, "");
      const qrBuffer = Buffer.from(qrBase64, "base64");

      const qrSize = 140;
      const qrY = (280 - qrSize) / 2 - 10;
      doc.image(qrBuffer, qrX + (595 - leftWidth - qrSize - 16) / 2, qrY, {
        width: qrSize,
        height: qrSize,
      });

      // Ticket ID below QR
      const shortId = ticket.id.slice(0, 8).toUpperCase();
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#888888")
        .text(shortId, qrX, qrY + qrSize + 8, {
          width: 595 - leftWidth - 16,
          align: "center",
        });

      // "Válido" or "Usado" label
      const statusText = ticket.used ? "USADO" : "VÁLIDO";
      const statusColor = ticket.used ? "#ef4444" : "#16a34a";
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(statusColor)
        .text(statusText, qrX, qrY + qrSize + 22, {
          width: 595 - leftWidth - 16,
          align: "center",
          characterSpacing: 1,
        });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

export const generateTicketPDF = functions.https.onCall(
  async (request) => {
    const auth = request.auth;
    if (!auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "User must be authenticated"
      );
    }

    const data = request.data as GenerateTicketPDFData;
    const { ticketId } = data;

    if (!ticketId) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "ticketId is required"
      );
    }

    const db = admin.firestore();
    const ticketRef = db.collection("tickets").doc(ticketId);
    const ticketSnap = await ticketRef.get();

    if (!ticketSnap.exists) {
      throw new functions.https.HttpsError("not-found", "Ticket not found");
    }

    const ticket = { id: ticketSnap.id, ...ticketSnap.data() } as TicketDoc & {
      id: string;
    };

    // Authorization: only the ticket owner or an admin can download
    const isOwner = ticket.userId === auth.uid;
    if (!isOwner) {
      // Check if admin
      const userSnap = await db.collection("users").doc(auth.uid).get();
      const userData = userSnap.data();
      if (!userData || userData.role !== "admin") {
        throw new functions.https.HttpsError(
          "permission-denied",
          "You do not have permission to access this ticket"
        );
      }
    }

    // Verify JWT signature
    const jwtSecret = process.env.JWT_SECRET;
    if (jwtSecret) {
      try {
        jwt.verify(ticket.signature, jwtSecret);
      } catch {
        throw new functions.https.HttpsError(
          "failed-precondition",
          "Ticket signature is invalid"
        );
      }
    }

    // Generate PDF
    const pdfBuffer = await buildTicketPDF(ticket);
    const pdfBase64 = pdfBuffer.toString("base64");

    const safeEventName = (ticket.eventName || "evento")
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

    const filename = `klubb-ticket-${safeEventName}-${ticket.id.slice(0, 8)}.pdf`;

    functions.logger.info(
      `Generated PDF for ticket ${ticketId} — ${pdfBuffer.length} bytes`
    );

    return { pdfBase64, filename };
  }
);

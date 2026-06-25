import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";
import * as jwt from "jsonwebtoken";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import type { Timestamp } from "firebase-admin/firestore";

interface TicketDoc {
  eventId: string;
  userId: string;
  ticketType: { id: string; name: string; price: number; description: string };
  price: number;
  used: boolean;
  signature: string;
  issuedAt: Timestamp;
  orderId: string;
  eventName: string;
  eventDate: Timestamp;
  eventVenue: string;
  holderName: string;
  holderEmail: string;
}

function formatDate(ts: Timestamp): string {
  return new Intl.DateTimeFormat("es-EC", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Guayaquil",
  }).format(ts.toDate());
}

function formatPrice(amount: number): string {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

async function buildPDF(ticket: TicketDoc & { id: string }): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      const qrDataURL = await QRCode.toDataURL(ticket.signature, {
        width: 300,
        margin: 2,
        errorCorrectionLevel: "H",
        color: { dark: "#000000", light: "#ffffff" },
      });
      const qrBuffer = Buffer.from(
        qrDataURL.replace(/^data:image\/png;base64,/, ""),
        "base64"
      );

      const doc = new PDFDocument({
        size: [595, 280],
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: { Title: `Ticket — ${ticket.eventName}`, Author: "Klubb" },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const leftWidth = 380;

      // Backgrounds
      doc.rect(0, 0, leftWidth, 280).fill("#0d0d0d");
      doc.rect(leftWidth, 0, 595 - leftWidth, 280).fill("#ffffff");
      doc.rect(0, 0, leftWidth, 6).fill("#7c3aed");

      // ── Left panel ────────────────────────────────────────────────────
      const lx = 32;
      let ly = 28;

      doc.font("Helvetica-Bold").fontSize(11).fillColor("#7c3aed")
        .text("KLUBB", lx, ly, { characterSpacing: 3 });
      ly += 28;

      doc.font("Helvetica-Bold").fontSize(18).fillColor("#ffffff")
        .text(ticket.eventName, lx, ly, { width: leftWidth - lx - 20, lineGap: 2 });
      ly += doc.currentLineHeight(true) * 1.4 + 6;

      // Ticket type badge
      doc.roundedRect(lx, ly, 100, 18, 4).fill("#7c3aed");
      doc.font("Helvetica-Bold").fontSize(9).fillColor("#ffffff")
        .text(ticket.ticketType.name.toUpperCase(), lx + 8, ly + 4);
      ly += 28;

      // Date
      doc.font("Helvetica").fontSize(9).fillColor("#aaaaaa").text("FECHA", lx, ly);
      ly += 13;
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#eeeeee")
        .text(formatDate(ticket.eventDate), lx, ly, { width: leftWidth - lx - 20 });
      ly += 18;

      // Venue
      doc.font("Helvetica").fontSize(9).fillColor("#aaaaaa").text("LUGAR", lx, ly);
      ly += 13;
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#eeeeee")
        .text(ticket.eventVenue, lx, ly, { width: leftWidth - lx - 20 });
      ly += 18;

      // Holder
      doc.font("Helvetica").fontSize(9).fillColor("#aaaaaa").text("TITULAR", lx, ly);
      ly += 13;
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#eeeeee")
        .text(ticket.holderName || "—", lx, ly);

      // Bottom order bar
      const bottomY = 252;
      doc.moveTo(lx, bottomY - 10).lineTo(leftWidth - 20, bottomY - 10)
        .strokeColor("#1f1f1f").lineWidth(1).stroke();

      doc.font("Helvetica").fontSize(8).fillColor("#555555")
        .text(`Orden: ${ticket.orderId}`, lx, bottomY, { width: 200, lineBreak: false });

      doc.font("Helvetica-Bold").fontSize(10)
        .fillColor(ticket.price === 0 ? "#a78bfa" : "#ffffff")
        .text(
          ticket.price === 0 ? "GRATIS" : formatPrice(ticket.price),
          leftWidth - 90,
          bottomY,
          { width: 70, align: "right" }
        );

      // Dashed separator + circles
      doc.moveTo(leftWidth, 20).lineTo(leftWidth, 260)
        .strokeColor("#cccccc").lineWidth(1).dash(6, { space: 4 }).stroke().undash();
      doc.circle(leftWidth, 0, 12).fill("#0a0a0a");
      doc.circle(leftWidth, 280, 12).fill("#0a0a0a");

      // ── Right panel: QR ───────────────────────────────────────────────
      const qrSize = 140;
      const panelWidth = 595 - leftWidth;
      const qrX = leftWidth + (panelWidth - qrSize) / 2;
      const qrY = (280 - qrSize) / 2 - 14;

      doc.image(qrBuffer, qrX, qrY, { width: qrSize, height: qrSize });

      doc.font("Helvetica").fontSize(8).fillColor("#888888")
        .text(ticket.id.slice(0, 8).toUpperCase(), leftWidth + 8, qrY + qrSize + 8, {
          width: panelWidth - 16,
          align: "center",
        });

      const statusText = ticket.used ? "USADO" : "VÁLIDO";
      const statusColor = ticket.used ? "#ef4444" : "#16a34a";
      doc.font("Helvetica-Bold").fontSize(9).fillColor(statusColor)
        .text(statusText, leftWidth + 8, qrY + qrSize + 22, {
          width: panelWidth - 16,
          align: "center",
          characterSpacing: 1,
        });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

export async function POST(req: NextRequest) {
  try {
    // ── Auth ───────────────────────────────────────────────────────────
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.replace("Bearer ", "").trim();

    if (!idToken) {
      return NextResponse.json({ error: "No autenticado." }, { status: 401 });
    }

    let uid: string;
    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      uid = decoded.uid;
    } catch {
      return NextResponse.json({ error: "Token inválido." }, { status: 401 });
    }

    const { ticketId } = await req.json();
    if (!ticketId) {
      return NextResponse.json({ error: "ticketId requerido." }, { status: 400 });
    }

    // ── Fetch ticket ───────────────────────────────────────────────────
    const ticketSnap = await adminDb.collection("tickets").doc(ticketId).get();
    if (!ticketSnap.exists) {
      return NextResponse.json({ error: "Ticket no encontrado." }, { status: 404 });
    }

    const ticket = { id: ticketSnap.id, ...ticketSnap.data() } as TicketDoc & { id: string };

    // Authorization check
    if (ticket.userId !== uid) {
      const userSnap = await adminDb.collection("users").doc(uid).get();
      if (userSnap.data()?.role !== "admin") {
        return NextResponse.json({ error: "Sin permiso." }, { status: 403 });
      }
    }

    // Verify JWT signature — always required
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error("FATAL: JWT_SECRET no configurado");
      return NextResponse.json({ error: "Configuración del servidor incompleta." }, { status: 500 });
    }
    try {
      jwt.verify(ticket.signature, jwtSecret);
    } catch {
      return NextResponse.json({ error: "Firma del ticket inválida." }, { status: 400 });
    }

    // ── Generate PDF ───────────────────────────────────────────────────
    const pdfBuffer = await buildPDF(ticket);
    const pdfBase64 = pdfBuffer.toString("base64");

    const safeEventName = (ticket.eventName ?? "evento")
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

    const filename = `klubb-ticket-${safeEventName}-${ticket.id.slice(0, 8)}.pdf`;

    return NextResponse.json({ pdfBase64, filename });
  } catch (err: unknown) {
    console.error("generate-ticket-pdf error:", err);
    const message = err instanceof Error ? err.message : "Error interno.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

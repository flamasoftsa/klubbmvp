import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

interface EventStat {
  id: string;
  name: string;
  date?: string | null;
  venue?: string;
  published: boolean;
  ticketsSold: number;
  ticketsUsed: number;
  grossRevenue: number;
}

export async function GET(req: NextRequest) {
  try {
    // ── Auth: verify organizer/admin token ──────────────────────────────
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

    // Verify organizer or admin role
    const userDoc = await adminDb.collection("users").doc(uid).get();
    if (!userDoc.exists) {
      return NextResponse.json({ error: "Usuario no encontrado." }, { status: 403 });
    }
    const role = userDoc.data()?.role as string;
    if (role !== "organizer" && role !== "admin") {
      return NextResponse.json({ error: "Sin permisos de organizador." }, { status: 403 });
    }

    // ── Fetch organizer's events ─────────────────────────────────────────
    const eventsSnap = await adminDb
      .collection("events")
      .where("organizerId", "==", uid)
      .orderBy("createdAt", "desc")
      .get();

    const eventIds = eventsSnap.docs.map((d) => d.id);

    // ── Fetch all tickets for these events ───────────────────────────────
    // Firestore "in" query supports up to 30 items; batch if needed
    const allTickets: FirebaseFirestore.DocumentData[] = [];

    if (eventIds.length > 0) {
      // chunk into groups of 30
      const chunks: string[][] = [];
      for (let i = 0; i < eventIds.length; i += 30) {
        chunks.push(eventIds.slice(i, i + 30));
      }
      for (const chunk of chunks) {
        const ticketsSnap = await adminDb
          .collection("tickets")
          .where("eventId", "in", chunk)
          .get();
        ticketsSnap.docs.forEach((d) => allTickets.push({ id: d.id, ...d.data() }));
      }
    }

    // ── Build per-event stats ────────────────────────────────────────────
    const eventStats: EventStat[] = eventsSnap.docs.map((eventDoc) => {
      const data = eventDoc.data();
      const eventTickets = allTickets.filter((t) => t.eventId === eventDoc.id);
      const ticketsSold = eventTickets.length;
      const ticketsUsed = eventTickets.filter((t) => t.used === true).length;
      const grossRevenue = eventTickets.reduce(
        (sum: number, t) => sum + (t.ticketType?.price ?? 0),
        0
      );

      let dateStr: string | null = null;
      if (data.date?.toDate) {
        dateStr = data.date.toDate().toISOString();
      }

      return {
        id: eventDoc.id,
        name: data.name ?? "Sin nombre",
        date: dateStr,
        venue: data.venue ?? "",
        published: data.published ?? false,
        ticketsSold,
        ticketsUsed,
        grossRevenue,
      };
    });

    // ── Totals ───────────────────────────────────────────────────────────
    const totalTickets = eventStats.reduce((s, e) => s + e.ticketsSold, 0);
    const totalUsed = eventStats.reduce((s, e) => s + e.ticketsUsed, 0);
    const totalGross = Math.round(eventStats.reduce((s, e) => s + e.grossRevenue, 0) * 100) / 100;
    const totalNet = Math.round(totalGross * 0.95 * 100) / 100;

    return NextResponse.json({
      totalTickets,
      totalUsed,
      totalGross,
      totalNet,
      events: eventStats,
    });
  } catch (err) {
    console.error("organizer-stats error:", err);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

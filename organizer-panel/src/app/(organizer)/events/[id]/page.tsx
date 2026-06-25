"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Loader2,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Calendar,
  MapPin,
  Ticket,
  DollarSign,
} from "lucide-react";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import type { KlubbEvent, KlubbTicket } from "@/types";

function formatDate(ts: { toDate: () => Date } | undefined) {
  if (!ts) return "—";
  try {
    const d = ts.toDate();
    return d.toLocaleDateString("es-EC", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function formatPrice(usd: number) {
  return new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(usd);
}

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, klubbUser } = useAuth();

  const [event, setEvent] = useState<KlubbEvent | null>(null);
  const [tickets, setTickets] = useState<KlubbTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!user || !id) return;
      try {
        // Fetch event
        const eventSnap = await getDoc(doc(db, "events", id));
        if (!eventSnap.exists()) {
          setError("Evento no encontrado.");
          setLoading(false);
          return;
        }
        const eventData = { id: eventSnap.id, ...eventSnap.data() } as KlubbEvent;

        // Verify organizer owns this event (admins bypass this check)
        const isAdmin = klubbUser?.role === "admin";
        if (!isAdmin && eventData.organizerId !== user.uid) {
          setError("No tienes permisos para ver este evento.");
          setLoading(false);
          return;
        }

        setEvent(eventData);

        // Fetch tickets for this event
        const ticketsQ = query(
          collection(db, "tickets"),
          where("eventId", "==", id),
          orderBy("issuedAt", "desc")
        );
        const ticketsSnap = await getDocs(ticketsQ);
        const tix = ticketsSnap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as KlubbTicket)
        );
        setTickets(tix);
      } catch (err) {
        console.error(err);
        setError("Error al cargar los datos del evento.");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [user, id, klubbUser?.role]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-sm text-red-400">{error || "Error desconocido"}</p>
        <Link
          href="/events"
          className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/40 hover:text-[#fcee21] transition-colors"
        >
          ← Volver a eventos
        </Link>
      </div>
    );
  }

  const ticketsSold = tickets.length;
  const ticketsUsed = tickets.filter((t) => t.used).length;
  const grossRevenue = tickets.reduce((sum, t) => sum + (t.ticketType?.price ?? 0), 0);
  const netRevenue = grossRevenue * 0.95;

  return (
    <div className="space-y-8">

      {/* ── Back + Header ─────────────────────────────────── */}
      <div>
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-white/30 hover:text-[#fcee21] transition-colors mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a eventos
        </Link>

        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
              {"// Detalle de evento"}
            </p>
            <h1 className="text-3xl font-black uppercase tracking-tight text-white">
              {event.name}
            </h1>
            <div className="flex flex-wrap items-center gap-4 mt-3">
              {event.date && (
                <span className="flex items-center gap-1.5 text-xs text-white/40">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDate(event.date as { toDate: () => Date } | undefined)}
                </span>
              )}
              {event.venue && (
                <span className="flex items-center gap-1.5 text-xs text-white/40">
                  <MapPin className="h-3.5 w-3.5" />
                  {event.venue}
                </span>
              )}
              {event.published ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/10 border border-green-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-green-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  Publicado
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-white/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
                  Borrador
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Stats ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Tickets Vendidos</span>
            <Ticket className="h-4 w-4 text-white/20" />
          </div>
          <span className="text-2xl font-black text-white">{ticketsSold}</span>
        </div>
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Tickets Usados</span>
            <CheckCircle2 className="h-4 w-4 text-white/20" />
          </div>
          <span className="text-2xl font-black text-white">{ticketsUsed}</span>
          <span className="text-[10px] text-white/25 uppercase tracking-wider">
            {ticketsSold > 0 ? Math.round((ticketsUsed / ticketsSold) * 100) : 0}% escaneados
          </span>
        </div>
        <div className="rounded-2xl border border-[#fcee21]/30 bg-[#fcee21]/5 p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Ingresos Brutos</span>
            <DollarSign className="h-4 w-4 text-[#fcee21]/60" />
          </div>
          <span className="text-2xl font-black text-[#fcee21]">{formatPrice(grossRevenue)}</span>
          <span className="text-[10px] text-white/25 uppercase tracking-wider">Antes de comisión</span>
        </div>
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Ingresos Netos</span>
            <DollarSign className="h-4 w-4 text-white/20" />
          </div>
          <span className="text-2xl font-black text-white">{formatPrice(netRevenue)}</span>
          <span className="text-[10px] text-white/25 uppercase tracking-wider">Después de 5% Klubb</span>
        </div>
      </div>

      {/* ── Ticket types ──────────────────────────────────── */}
      {event.ticketTypes && event.ticketTypes.length > 0 && (
        <div>
          <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 mb-4">
            Tipos de Ticket
          </h2>
          <div className="flex flex-wrap gap-3">
            {event.ticketTypes.map((tt) => (
              <div
                key={tt.id}
                className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 min-w-[140px]"
              >
                <p className="text-[10px] font-black uppercase tracking-[0.15em] text-white/50">{tt.name}</p>
                <p className="text-lg font-black text-white mt-1">{formatPrice(tt.price)}</p>
                <p className="text-[10px] text-white/25 mt-0.5">Qty: {tt.quantity}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Tickets table ─────────────────────────────────── */}
      <div>
        <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 mb-4">
          Tickets ({ticketsSold})
        </h2>

        <div className="rounded-2xl border border-white/[0.07] overflow-hidden">
          {tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <Ticket className="h-10 w-10 text-white/10" />
              <p className="text-sm font-bold text-white/40">No hay tickets vendidos aún</p>
            </div>
          ) : (
            <>
              {/* Desktop */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                      {["Nombre", "Email", "Tipo", "Precio", "Orden", "Estado", "Fecha"].map((col) => (
                        <th
                          key={col}
                          className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25 whitespace-nowrap"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.map((ticket) => (
                      <tr
                        key={ticket.id}
                        className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="px-4 py-3">
                          <p className="text-sm font-bold text-white">
                            {ticket.holderName || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-white/40 max-w-[160px] truncate">
                          {ticket.holderEmail || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-white/60">
                          {ticket.ticketType?.name || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs font-bold text-[#fcee21]">
                          {ticket.ticketType?.price != null
                            ? formatPrice(ticket.ticketType.price)
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-[10px] text-white/25 font-mono max-w-[100px] truncate">
                          {ticket.orderId || "—"}
                        </td>
                        <td className="px-4 py-3">
                          {ticket.used ? (
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-green-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Usado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white/30">
                              <XCircle className="h-3.5 w-3.5" />
                              No usado
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-white/30 whitespace-nowrap">
                          {formatDate(ticket.createdAt as { toDate: () => Date } | undefined)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-white/[0.04]">
                {tickets.map((ticket) => (
                  <div key={ticket.id} className="px-5 py-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-white">
                        {ticket.holderName || "—"}
                      </p>
                      {ticket.used ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-green-400">
                          <CheckCircle2 className="h-3 w-3" />
                          Usado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-white/30">
                          <XCircle className="h-3 w-3" />
                          No usado
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-white/30">{ticket.holderEmail || "—"}</p>
                    <div className="flex items-center gap-4">
                      <span className="text-[10px] text-white/40">{ticket.ticketType?.name || "—"}</span>
                      {ticket.ticketType?.price != null && (
                        <span className="text-[10px] font-bold text-[#fcee21]">
                          {formatPrice(ticket.ticketType.price)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

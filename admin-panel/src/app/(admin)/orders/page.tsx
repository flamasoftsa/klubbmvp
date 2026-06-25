"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from "react";
import { Loader2, ShoppingBag } from "lucide-react";
import { getAllTickets, getAllEvents, formatPrice, formatEventDate } from "@/lib/firestore";
import { Badge } from "@/components/ui/badge";
import type { Ticket, KlubbEvent } from "@/types";

export default function AdminOrdersPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [events, setEvents] = useState<KlubbEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAllTickets(), getAllEvents()])
      .then(([tix, evs]) => { setTickets(tix); setEvents(evs); })
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    selectedEvent === "all"
      ? tickets
      : tickets.filter((t) => t.eventId === selectedEvent);

  const totalRevenue = filtered.reduce((s, t) => s + (t.price || 0), 0);
  const usedCount = filtered.filter((t) => t.used).length;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">

      {/* ── Header ────────────────────────────────────────── */}
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
          {"// Registro de ventas"}
        </p>
        <h1 className="text-3xl font-black uppercase tracking-tight text-white">Ventas</h1>
      </div>

      {/* ── Filters + summary ─────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3">
          <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/30 shrink-0">
            Filtrar por evento
          </label>
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-white/70 uppercase tracking-wider focus:border-[#fcee21] focus:outline-none transition-colors"
          >
            <option value="all">Todos los eventos</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-6 ml-auto flex-wrap">
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-widest text-white/25">Entradas</p>
            <p className="text-xl font-black text-white">{filtered.length}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-widest text-white/25">Utilizadas</p>
            <p className="text-xl font-black text-white">{usedCount}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-widest text-white/25">Recaudado</p>
            <p className="text-xl font-black text-[#fcee21]">{formatPrice(totalRevenue)}</p>
          </div>
        </div>
      </div>

      {/* ── Table ─────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/[0.07] overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <ShoppingBag className="h-12 w-12 text-white/10" />
            <p className="text-sm font-bold text-white/30 uppercase tracking-wide">Sin ventas registradas</p>
            <p className="text-xs text-white/20 text-center max-w-xs">
              {selectedEvent === "all"
                ? "Cuando se vendan entradas aparecerán aquí."
                : "Este evento aún no tiene ventas."}
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[680px]">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                {["Orden", "Evento", "Comprador", "Tipo de entrada", "Importe", "Estado", "Emisión"].map((col) => (
                  <th key={col} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((ticket) => (
                <tr
                  key={ticket.id}
                  className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] transition-colors"
                >
                  <td className="px-5 py-4">
                    <span className="font-mono text-[10px] text-white/30 bg-white/5 px-2 py-1 rounded-lg">
                      {(ticket.orderId || ticket.id).slice(-8)}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-xs font-bold text-white">{ticket.eventName || "—"}</span>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-xs font-medium text-white/70">{ticket.holderName || "—"}</p>
                    <p className="text-[10px] text-white/30 mt-0.5">{ticket.holderEmail || ""}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-xs text-white/50 font-bold uppercase tracking-wide">
                      {ticket.ticketType?.name || "—"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm font-black text-[#fcee21]">
                      {ticket.price === 0 ? "Gratis" : formatPrice(ticket.price || 0)}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    {ticket.used ? (
                      <Badge variant="secondary">Utilizado</Badge>
                    ) : (
                      <Badge variant="success">Válido</Badge>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-[10px] text-white/30">
                      {ticket.issuedAt ? formatEventDate(ticket.issuedAt) : "—"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <p className="text-[10px] text-white/20 uppercase tracking-widest text-center">
          {filtered.length} registro{filtered.length !== 1 ? "s" : ""} · exportación CSV próximamente
        </p>
      )}
    </div>
  );
}

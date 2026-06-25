"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  Calendar,
  ShoppingBag,
  DollarSign,
  FileEdit,
  ArrowUpRight,
  Plus,
  TrendingUp,
} from "lucide-react";
import { getAllEvents, getAllTickets, formatPrice, formatEventDate } from "@/lib/firestore";
import { Badge } from "@/components/ui/badge";
import type { KlubbEvent, Ticket } from "@/types";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  sub?: string;
  accent?: boolean;
}

function StatCard({ label, value, icon: Icon, sub, accent }: StatCardProps) {
  return (
    <div className={`rounded-2xl border p-6 flex flex-col gap-4 transition-all ${
      accent
        ? "border-[#fcee21]/30 bg-[#fcee21]/5"
        : "border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04]"
    }`}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{label}</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${accent ? "bg-[#fcee21]" : "bg-white/5"}`}>
          <Icon className={`h-4 w-4 ${accent ? "text-black" : "text-white/60"}`} />
        </div>
      </div>
      <div className={`text-3xl font-black tracking-tight ${accent ? "text-[#fcee21]" : "text-white"}`}>
        {value}
      </div>
      {sub && <p className="text-[10px] font-medium uppercase tracking-wider text-white/25">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [events, setEvents] = useState<KlubbEvent[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAllEvents(), getAllTickets()])
      .then(([evs, tix]) => { setEvents(evs); setTickets(tix); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  const publishedEvents = events.filter((e) => e.published);
  const draftEvents = events.filter((e) => !e.published);
  const totalRevenue = tickets.reduce((sum, t) => sum + (t.price || 0), 0);
  const usedTickets = tickets.filter((t) => t.used).length;
  const recentEvents = [...events].slice(0, 6);

  return (
    <div className="space-y-10">

      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
            {"// Resumen general"}
          </p>
          <h1 className="text-3xl font-black uppercase tracking-tight text-white">Dashboard</h1>
        </div>
        <Link
          href="/events/new"
          className="flex items-center gap-2 bg-[#fcee21] text-black text-[10px] font-black uppercase tracking-[0.2em] px-5 py-2.5 rounded-full hover:bg-white transition-colors shadow-[0_0_20px_rgba(252,238,33,0.3)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Nuevo evento
        </Link>
      </div>

      {/* ── Stats ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Eventos activos" value={publishedEvents.length} icon={Calendar} />
        <StatCard label="Tickets emitidos" value={tickets.length} icon={ShoppingBag} sub={`${usedTickets} ya utilizados`} />
        <StatCard label="Ingresos totales" value={formatPrice(totalRevenue)} icon={DollarSign} accent />
        <StatCard label="Borradores" value={draftEvents.length} icon={FileEdit} sub="Sin publicar" />
      </div>

      {/* ── Recent events ─────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <TrendingUp className="h-4 w-4 text-[#fcee21]" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Eventos recientes</span>
          </div>
          <Link
            href="/events"
            className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-white/40 hover:text-[#fcee21] transition-colors"
          >
            Ver todos <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-white/[0.07] overflow-hidden">
          {recentEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Calendar className="h-12 w-12 text-white/10" />
              <div className="text-center">
                <p className="text-sm font-bold text-white/40">Aún no hay eventos</p>
                <p className="text-xs text-white/25 mt-1">Crea tu primer evento para comenzar a vender.</p>
              </div>
              <Link
                href="/events/new"
                className="mt-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-black bg-[#fcee21] px-5 py-2.5 rounded-full hover:bg-white transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Crear primer evento
              </Link>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                  {["Evento", "Fecha", "Venue", "Estado", ""].map((col) => (
                    <th
                      key={col}
                      className={`px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25 ${col === "Fecha" ? "hidden md:table-cell" : ""} ${col === "Venue" ? "hidden lg:table-cell" : ""}`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentEvents.map((event) => (
                  <tr key={event.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-white leading-tight">{event.name}</p>
                    </td>
                    <td className="hidden px-5 py-4 text-xs text-white/40 md:table-cell">
                      {formatEventDate(event.date)}
                    </td>
                    <td className="hidden px-5 py-4 text-xs text-white/40 lg:table-cell max-w-[180px] truncate">
                      {event.venue}
                    </td>
                    <td className="px-5 py-4">
                      {event.published ? (
                        <Badge variant="success">Publicado</Badge>
                      ) : (
                        <Badge variant="secondary">Borrador</Badge>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/events/${event.id}`}
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white/30 hover:text-[#fcee21] transition-colors"
                      >
                        Editar <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

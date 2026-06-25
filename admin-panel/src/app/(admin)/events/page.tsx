"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Loader2,
  Calendar,
  Eye,
  EyeOff,
  ArrowUpRight,
  AlertCircle,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getAllEvents, formatEventDate, formatPrice } from "@/lib/firestore";
import type { KlubbEvent } from "@/types";

export default function AdminEventsPage() {
  const [events, setEvents] = useState<KlubbEvent[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAllEvents()
      .then(setEvents)
      .catch(() => setError("No se pudieron cargar los eventos. Verifica tu conexión."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = events.filter((e) =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.venue.toLowerCase().includes(search.toLowerCase())
  );

  const publishedCount = events.filter((e) => e.published).length;
  const draftCount = events.filter((e) => !e.published).length;

  return (
    <div className="space-y-8">

      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
            {"// Gestión de eventos"}
          </p>
          <h1 className="text-3xl font-black uppercase tracking-tight text-white">Eventos</h1>
          <p className="mt-1.5 text-xs text-white/30 uppercase tracking-wider">
            {publishedCount} publicado{publishedCount !== 1 ? "s" : ""} &middot; {draftCount} borrador{draftCount !== 1 ? "es" : ""}
          </p>
        </div>
        <Link
          href="/events/new"
          className="flex items-center gap-2 bg-[#fcee21] text-black text-[10px] font-black uppercase tracking-[0.2em] px-5 py-2.5 rounded-full hover:bg-white transition-colors shadow-[0_0_20px_rgba(252,238,33,0.3)] shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Nuevo evento
        </Link>
      </div>

      {/* ── Search ───────────────────────────────────────── */}
      {events.length > 0 && (
        <div className="flex items-center gap-3 border-b border-white/10 pb-3 max-w-xs focus-within:border-[#fcee21] transition-colors">
          <Search className="h-4 w-4 text-white/25 shrink-0" />
          <input
            type="text"
            placeholder="Buscar evento o lugar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent text-sm text-white placeholder-white/25 outline-none flex-grow"
          />
        </div>
      )}

      {/* ── Content ──────────────────────────────────────── */}
      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
        </div>
      ) : error ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
          <AlertCircle className="h-10 w-10 text-red-400" />
          <p className="text-sm text-white/50">{error}</p>
        </div>
      ) : events.length === 0 ? (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-5 text-center rounded-2xl border border-white/[0.07] bg-white/[0.02]">
          <Calendar className="h-14 w-14 text-white/10" />
          <div>
            <p className="text-base font-black uppercase tracking-tight text-white/50">Sin eventos todavía</p>
            <p className="mt-1.5 text-xs text-white/25 max-w-xs">
              Crea tu primer evento para que aparezca en la plataforma y puedas vender entradas.
            </p>
          </div>
          <Link
            href="/events/new"
            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-black bg-[#fcee21] px-6 py-3 rounded-full hover:bg-white transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Crear primer evento
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <p className="text-xs text-white/30 uppercase tracking-widest">
            Ningún evento coincide con &ldquo;{search}&rdquo;
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[0.07] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                <th className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">Evento</th>
                <th className="hidden px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25 md:table-cell">Fecha</th>
                <th className="hidden px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25 lg:table-cell">Entradas</th>
                <th className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">Estado</th>
                <th className="px-5 py-3 text-right text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">Acción</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((event) => {
                const totalSold = event.ticketTypes.reduce((s, t) => s + (t.sold ?? 0), 0);
                const minPrice = event.ticketTypes.length
                  ? Math.min(...event.ticketTypes.map((t) => t.price))
                  : null;
                return (
                  <tr
                    key={event.id}
                    className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-white leading-tight">{event.name}</p>
                      <p className="text-xs text-white/30 mt-0.5 truncate max-w-[220px]">{event.venue}</p>
                    </td>
                    <td className="hidden px-5 py-4 text-xs text-white/40 md:table-cell">
                      {formatEventDate(event.date)}
                    </td>
                    <td className="hidden px-5 py-4 lg:table-cell">
                      {event.ticketTypes.length === 0 ? (
                        <span className="text-xs text-white/20">Sin entradas configuradas</span>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs font-bold text-white">{totalSold} vendidas</span>
                          <span className="text-[10px] text-white/30">
                            desde {minPrice !== null ? formatPrice(minPrice) : "—"}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {event.published ? (
                        <Badge variant="success" className="flex items-center gap-1 w-fit">
                          <Eye className="h-2.5 w-2.5" />
                          Publicado
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="flex items-center gap-1 w-fit">
                          <EyeOff className="h-2.5 w-2.5" />
                          Borrador
                        </Badge>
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
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

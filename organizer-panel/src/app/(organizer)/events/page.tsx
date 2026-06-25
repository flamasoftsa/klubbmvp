"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Calendar,
  MapPin,
  ChevronRight,
} from "lucide-react";
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import type { KlubbEvent } from "@/types";

function formatDate(ts: { toDate: () => Date } | undefined) {
  if (!ts) return "—";
  try {
    const d = ts.toDate();
    return d.toLocaleDateString("es-EC", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function OrganizerEventsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [events, setEvents] = useState<KlubbEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchEvents() {
      if (!user) return;
      try {
        const q = query(
          collection(db, "events"),
          where("organizerId", "==", user.uid),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        const evs = snap.docs.map((d) => ({ id: d.id, ...d.data() } as KlubbEvent));
        setEvents(evs);
      } catch (err) {
        console.error("Error fetching events:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchEvents();
  }, [user]);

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
          {"// Mis eventos"}
        </p>
        <h1 className="text-3xl font-black uppercase tracking-tight text-white">Eventos</h1>
        <p className="text-sm text-white/30 mt-1">
          {events.length} evento{events.length !== 1 ? "s" : ""} encontrado{events.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* ── Events table ──────────────────────────────────── */}
      <div className="rounded-2xl border border-white/[0.07] overflow-hidden">
        {events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Calendar className="h-12 w-12 text-white/10" />
            <div className="text-center">
              <p className="text-sm font-bold text-white/40">Sin eventos aún</p>
              <p className="text-xs text-white/25 mt-1">
                Contacta al administrador para crear eventos.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                    {["Evento", "Fecha", "Venue", "Estado", "Tipos de ticket", ""].map((col) => (
                      <th
                        key={col}
                        className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => (
                    <tr
                      key={event.id}
                      onClick={() => router.push(`/events/${event.id}`)}
                      className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-bold text-white">{event.name}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-white/40">
                        {formatDate(event.date as { toDate: () => Date } | undefined)}
                      </td>
                      <td className="px-5 py-4 text-xs text-white/40 max-w-[180px] truncate">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {event.venue || "—"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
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
                      </td>
                      <td className="px-5 py-4 text-xs text-white/40">
                        {event.ticketTypes?.length ?? 0} tipo{(event.ticketTypes?.length ?? 0) !== 1 ? "s" : ""}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <ChevronRight className="h-4 w-4 text-white/20 ml-auto" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-white/[0.04]">
              {events.map((event) => (
                <div
                  key={event.id}
                  onClick={() => router.push(`/events/${event.id}`)}
                  className="flex items-center justify-between px-5 py-4 hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{event.name}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] text-white/30">
                        {formatDate(event.date as { toDate: () => Date } | undefined)}
                      </span>
                      {event.published ? (
                        <span className="text-[10px] font-bold text-green-400 uppercase">Publicado</span>
                      ) : (
                        <span className="text-[10px] font-bold text-white/30 uppercase">Borrador</span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-white/20 shrink-0 ml-3" />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

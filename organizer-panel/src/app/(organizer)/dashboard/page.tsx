"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  Ticket,
  ScanLine,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  Calendar,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase";

interface EventStat {
  id: string;
  name: string;
  date?: string;
  venue?: string;
  published: boolean;
  ticketsSold: number;
  ticketsUsed: number;
  grossRevenue: number;
}

interface OrganizerStats {
  totalTickets: number;
  totalUsed: number;
  totalGross: number;
  totalNet: number;
  events: EventStat[];
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-6 flex flex-col gap-4 transition-all ${
        accent
          ? "border-[#fcee21]/30 bg-[#fcee21]/5"
          : "border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04]"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
          {label}
        </span>
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-xl ${
            accent ? "bg-[#fcee21]" : "bg-white/5"
          }`}
        >
          <Icon className={`h-4 w-4 ${accent ? "text-black" : "text-white/60"}`} />
        </div>
      </div>
      <div
        className={`text-3xl font-black tracking-tight ${
          accent ? "text-[#fcee21]" : "text-white"
        }`}
      >
        {value}
      </div>
      {sub && (
        <p className="text-[10px] font-medium uppercase tracking-wider text-white/25">
          {sub}
        </p>
      )}
    </div>
  );
}

function formatPrice(usd: number) {
  return new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(usd);
}

export default function OrganizerDashboard() {
  const { klubbUser, user } = useAuth();
  const [stats, setStats] = useState<OrganizerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      if (!user) return;
      try {
        const token = await auth.currentUser?.getIdToken();
        const res = await fetch("/api/organizer-stats", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Error fetching stats");
        const data = await res.json();
        setStats(data);
      } catch (err) {
        console.error(err);
        setError("No se pudieron cargar las estadísticas.");
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-sm text-red-400">{error || "Error desconocido"}</p>
      </div>
    );
  }

  const displayName = klubbUser?.displayName || user?.email?.split("@")[0] || "Organizador";

  return (
    <div className="space-y-10">

      {/* ── Header ────────────────────────────────────────── */}
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
          {"// Resumen general"}
        </p>
        <h1 className="text-3xl font-black uppercase tracking-tight text-white">
          Hola, {displayName}
        </h1>
        <p className="text-sm text-white/30 mt-1">
          Aquí están las estadísticas de tus eventos.
        </p>
      </div>

      {/* ── Stats ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Tickets Vendidos"
          value={stats.totalTickets}
          icon={Ticket}
          sub="Total emitidos"
        />
        <StatCard
          label="Tickets Usados"
          value={stats.totalUsed}
          icon={ScanLine}
          sub={`${stats.totalTickets > 0 ? Math.round((stats.totalUsed / stats.totalTickets) * 100) : 0}% escaneados`}
        />
        <StatCard
          label="Ingresos Brutos"
          value={formatPrice(stats.totalGross)}
          icon={DollarSign}
          accent
          sub="Antes de comisión"
        />
        <StatCard
          label="Ingresos Netos"
          value={formatPrice(stats.totalNet)}
          icon={TrendingUp}
          sub="Después de 5% Klubb"
        />
      </div>

      {/* ── Recent events ─────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <Calendar className="h-4 w-4 text-[#fcee21]" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">
              Tus eventos
            </span>
          </div>
          <Link
            href="/events"
            className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-white/40 hover:text-[#fcee21] transition-colors"
          >
            Ver todos <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-white/[0.07] overflow-hidden">
          {stats.events.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Calendar className="h-12 w-12 text-white/10" />
              <div className="text-center">
                <p className="text-sm font-bold text-white/40">Sin eventos aún</p>
                <p className="text-xs text-white/25 mt-1">
                  Contacta al administrador para crear tu primer evento.
                </p>
              </div>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                  {["Evento", "Tickets", "Usados", "Ingresos", ""].map((col) => (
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
                {stats.events.map((event) => {
                  const usedPct =
                    event.ticketsSold > 0
                      ? Math.round((event.ticketsUsed / event.ticketsSold) * 100)
                      : 0;
                  return (
                    <tr
                      key={event.id}
                      className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-bold text-white leading-tight">
                          {event.name}
                        </p>
                        {event.venue && (
                          <p className="text-[10px] text-white/30 mt-0.5">{event.venue}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-white/60">
                        {event.ticketsSold}
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-white/60">{event.ticketsUsed}</span>
                        <span className="text-[10px] text-white/25 ml-1">({usedPct}%)</span>
                      </td>
                      <td className="px-5 py-4 text-sm font-bold text-[#fcee21]">
                        {formatPrice(event.grossRevenue)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/events/${event.id}`}
                          className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white/30 hover:text-[#fcee21] transition-colors"
                        >
                          Ver <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

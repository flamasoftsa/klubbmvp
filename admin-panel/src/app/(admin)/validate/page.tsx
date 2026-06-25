"use client";

export const dynamic = "force-dynamic";

import React, { useState } from "react";
import { Loader2, QrCode, CheckCircle2, XCircle, AlertCircle, ScanLine } from "lucide-react";
import { auth } from "@/lib/firebase";
import { formatEventDate, formatPrice } from "@/lib/firestore";
import { Timestamp } from "firebase/firestore";

interface TicketData {
  id: string;
  eventName?: string;
  eventDate?: Timestamp;
  eventVenue?: string;
  holderName?: string;
  holderEmail?: string;
  ticketType?: { name: string; price: number };
  used: boolean;
  orderId?: string;
}

type ScanState = "idle" | "loading" | "valid" | "used" | "invalid";

export default function ValidatePage() {
  const [input, setInput] = useState("");
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [ticket, setTicket] = useState<TicketData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const [marked, setMarked] = useState(false);

  const reset = () => {
    setInput("");
    setScanState("idle");
    setTicket(null);
    setError(null);
    setMarked(false);
  };

  const validate = async () => {
    if (!input.trim()) return;
    setScanState("loading");
    setError(null);
    setTicket(null);
    setMarked(false);

    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("No autenticado.");

      // Determine if input looks like a JWT (has dots) or a plain ticket ID
      const isJwt = input.trim().split(".").length === 3;
      const body = isJwt
        ? { signature: input.trim() }
        : { ticketId: input.trim() };

      const res = await fetch("/api/validate-ticket", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setScanState("invalid");
        setError(data.error || "Error al validar.");
        return;
      }

      setTicket(data.ticket);
      if (data.alreadyUsed) {
        setScanState("used");
      } else {
        setScanState("valid");
      }
    } catch (err: unknown) {
      setScanState("invalid");
      setError(err instanceof Error ? err.message : "Error inesperado.");
    }
  };

  const markAsUsed = async () => {
    if (!ticket) return;
    setMarking(true);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/validate-ticket", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ ticketId: ticket.id }),
      });

      if (res.ok) {
        setMarked(true);
        setScanState("used");
        setTicket((t) => t ? { ...t, used: true } : t);
      }
    } finally {
      setMarking(false);
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">

      {/* ── Header ────────────────────────────────────────── */}
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
          {"// Validación de entradas"}
        </p>
        <h1 className="text-3xl font-black uppercase tracking-tight text-white">Validar Ticket</h1>
        <p className="mt-1.5 text-xs text-white/30 max-w-md">
          Pega el contenido del QR o introduce el ID del ticket para verificar su validez.
        </p>
      </div>

      {/* ── Input ─────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06]">
          <ScanLine className="h-4 w-4 text-[#fcee21]" />
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Lector de QR</p>
        </div>
        <div className="p-5 flex flex-col gap-4">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
              Contenido del QR / ID del ticket
            </label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); validate(); } }}
              placeholder="Pega aquí el JWT del QR o el ID del ticket (p.ej. eyJhbGciO... o AbCdEfGh)"
              rows={3}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-white/80 placeholder-white/15 focus:outline-none focus:border-[#fcee21] transition-colors font-mono resize-none"
            />
            <p className="mt-1 text-[10px] text-white/20">
              Si usas un lector USB de QR, haz clic en el campo y escanea · Enter para validar
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={validate}
              disabled={!input.trim() || scanState === "loading"}
              className="flex items-center gap-2 bg-[#fcee21] text-black text-[10px] font-black uppercase tracking-[0.2em] px-6 py-3 rounded-full hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {scanState === "loading" ? (
                <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Validando...</>
              ) : (
                <><QrCode className="h-3.5 w-3.5" /> Validar</>
              )}
            </button>
            {scanState !== "idle" && (
              <button
                onClick={reset}
                className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/30 hover:text-white transition-colors"
              >
                Nuevo escaneo
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Result ────────────────────────────────────────── */}
      {scanState === "invalid" && (
        <div className="flex items-center gap-4 rounded-2xl bg-red-500/10 border border-red-500/20 p-6">
          <XCircle className="h-8 w-8 text-red-400 shrink-0" />
          <div>
            <p className="font-black uppercase tracking-wide text-red-400">QR Inválido</p>
            <p className="text-xs text-red-400/60 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {scanState === "used" && ticket && (
        <div className="rounded-2xl bg-yellow-500/10 border border-yellow-500/20 overflow-hidden">
          <div className="flex items-center gap-4 p-5 border-b border-yellow-500/10">
            <AlertCircle className="h-7 w-7 text-yellow-400 shrink-0" />
            <div>
              <p className="font-black uppercase tracking-wide text-yellow-400">
                {marked ? "Ticket marcado como utilizado" : "Ticket ya utilizado"}
              </p>
              <p className="text-xs text-yellow-400/50 mt-0.5">Este ticket ya fue escaneado anteriormente</p>
            </div>
          </div>
          <TicketCard ticket={ticket} />
        </div>
      )}

      {scanState === "valid" && ticket && (
        <div className="rounded-2xl bg-green-500/10 border border-green-500/20 overflow-hidden">
          <div className="flex items-center gap-4 p-5 border-b border-green-500/10">
            <CheckCircle2 className="h-7 w-7 text-green-400 shrink-0" />
            <div className="flex-1">
              <p className="font-black uppercase tracking-wide text-green-400">Ticket Válido</p>
              <p className="text-xs text-green-400/50 mt-0.5">No ha sido utilizado</p>
            </div>
            <button
              onClick={markAsUsed}
              disabled={marking}
              className="flex items-center gap-2 bg-green-500 text-white text-[10px] font-black uppercase tracking-[0.15em] px-4 py-2.5 rounded-full hover:bg-green-400 transition-colors disabled:opacity-50"
            >
              {marking ? (
                <><Loader2 className="h-3 w-3 animate-spin" /> Marcando...</>
              ) : (
                "Marcar como usado"
              )}
            </button>
          </div>
          <TicketCard ticket={ticket} />
        </div>
      )}
    </div>
  );
}

function TicketCard({ ticket }: { ticket: TicketData }) {
  return (
    <div className="p-5 grid grid-cols-2 gap-4">
      <InfoRow label="Evento" value={ticket.eventName || "—"} />
      <InfoRow label="Fecha" value={ticket.eventDate ? formatEventDate(ticket.eventDate) : "—"} />
      <InfoRow label="Lugar" value={ticket.eventVenue || "—"} />
      <InfoRow label="Tipo" value={ticket.ticketType?.name || "—"} />
      <InfoRow label="Asistente" value={ticket.holderName || "—"} />
      <InfoRow label="Email" value={ticket.holderEmail || "—"} />
      <InfoRow label="Precio" value={ticket.ticketType ? (ticket.ticketType.price === 0 ? "Gratis" : formatPrice(ticket.ticketType.price)) : "—"} />
      <InfoRow label="Orden" value={ticket.orderId ? ticket.orderId.slice(-8).toUpperCase() : "—"} mono />
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[9px] font-black uppercase tracking-widest text-white/25">{label}</p>
      <p className={`text-xs font-bold text-white/70 mt-0.5 ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  );
}

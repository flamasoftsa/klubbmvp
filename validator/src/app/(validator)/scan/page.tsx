"use client";

export const dynamic = "force-dynamic";

import React, { useState, useRef, useEffect } from "react";
import { Loader2, QrCode, CheckCircle2, XCircle, AlertCircle, RefreshCw, ScanLine } from "lucide-react";
import { auth } from "@/lib/firebase";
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

function formatDate(ts: Timestamp | undefined): string {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date((ts as unknown as { _seconds: number })._seconds * 1000);
  return new Intl.DateTimeFormat("es-EC", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    timeZone: "America/Guayaquil",
  }).format(d);
}

function formatPrice(n: number) {
  return new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n);
}

export default function ScanPage() {
  const [input, setInput] = useState("");
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [ticket, setTicket] = useState<TicketData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const [marked, setMarked] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus input for USB QR scanners
  useEffect(() => {
    inputRef.current?.focus();
  }, [scanState]);

  const reset = () => {
    setInput("");
    setScanState("idle");
    setTicket(null);
    setError(null);
    setMarked(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const validate = async (value?: string) => {
    const raw = (value ?? input).trim();
    if (!raw) return;

    setScanState("loading");
    setError(null);
    setTicket(null);
    setMarked(false);

    try {
      const idToken = await auth.currentUser?.getIdToken();
      const isJwt = raw.split(".").length === 3;
      const body = isJwt ? { signature: raw } : { ticketId: raw };

      const res = await fetch("/api/validate-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) { setScanState("invalid"); setError(data.error); return; }

      setTicket(data.ticket);
      setScanState(data.alreadyUsed ? "used" : "valid");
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
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ ticketId: ticket.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setMarked(true);
        setScanState("used");
        setTicket((t) => t ? { ...t, used: true } : t);
      } else {
        setError(data.error);
      }
    } finally {
      setMarking(false);
    }
  };

  return (
    <div className="w-full max-w-lg flex flex-col gap-5">

      {/* ── Scanner input ─────────────────────────────── */}
      {scanState === "idle" || scanState === "invalid" ? (
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06]">
            <ScanLine className="h-4 w-4 text-[#fcee21]" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Escanear Entrada</p>
              <p className="text-[9px] text-white/20 mt-0.5">Apunta el lector al código QR del ticket</p>
            </div>
          </div>
          <div className="p-5 flex flex-col gap-4">
            {scanState === "invalid" && error && (
              <div className="flex items-center gap-3 rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-xs text-red-400">
                <XCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  validate();
                }
              }}
              rows={3}
              placeholder="El contenido del QR aparecerá aquí automáticamente al escanear con lector USB · También puedes pegarlo manualmente"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-white/70 placeholder-white/15 focus:outline-none focus:border-[#fcee21] transition-colors font-mono resize-none"
            />
            <button
              onClick={() => validate()}
              disabled={!input.trim()}
              className="w-full flex items-center justify-center gap-2 bg-[#fcee21] text-black text-[10px] font-black uppercase tracking-[0.2em] py-3.5 rounded-full hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <QrCode className="h-4 w-4" />
              Validar ticket
            </button>
          </div>
        </div>
      ) : scanState === "loading" ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-[#fcee21]" />
          <p className="text-xs font-bold uppercase tracking-widest text-white/30">Verificando...</p>
        </div>
      ) : null}

      {/* ── Result cards ──────────────────────────────── */}
      {scanState === "valid" && ticket && (
        <div className="rounded-2xl border border-green-500/30 bg-green-500/[0.06] overflow-hidden">
          <div className="flex items-center gap-4 p-5 border-b border-green-500/10">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500/20">
              <CheckCircle2 className="h-5 w-5 text-green-400" />
            </div>
            <div className="flex-1">
              <p className="font-black uppercase tracking-wide text-green-400">VÁLIDO</p>
              <p className="text-[10px] text-green-400/50 mt-0.5">Ticket no utilizado · listo para ingresar</p>
            </div>
          </div>
          <TicketInfo ticket={ticket} />
          <div className="px-5 pb-5 flex flex-col gap-3">
            <button
              onClick={markAsUsed}
              disabled={marking}
              className="w-full flex items-center justify-center gap-2 bg-green-500 text-white text-[10px] font-black uppercase tracking-[0.2em] py-4 rounded-full hover:bg-green-400 transition-colors disabled:opacity-50 text-sm"
            >
              {marking
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Marcando...</>
                : "✓ Confirmar ingreso"}
            </button>
            <button onClick={reset} className="text-[10px] font-bold uppercase tracking-widest text-white/25 hover:text-white transition-colors text-center py-1">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {scanState === "used" && ticket && (
        <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/[0.06] overflow-hidden">
          <div className="flex items-center gap-4 p-5 border-b border-yellow-500/10">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-500/20">
              <AlertCircle className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <p className="font-black uppercase tracking-wide text-yellow-400">
                {marked ? "INGRESO CONFIRMADO" : "YA UTILIZADO"}
              </p>
              <p className="text-[10px] text-yellow-400/50 mt-0.5">
                {marked ? "Ticket marcado como usado exitosamente" : "Este ticket ya fue escaneado anteriormente"}
              </p>
            </div>
          </div>
          <TicketInfo ticket={ticket} />
          <div className="px-5 pb-5">
            <button
              onClick={reset}
              className="w-full flex items-center justify-center gap-2 bg-white/10 text-white text-[10px] font-black uppercase tracking-[0.2em] py-3.5 rounded-full hover:bg-white/20 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Nuevo escaneo
            </button>
          </div>
        </div>
      )}

      {scanState === "invalid" && !error?.includes("inválido") && (
        <button
          onClick={reset}
          className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest text-white/30 hover:text-white transition-colors py-2"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Intentar de nuevo
        </button>
      )}

      {/* When result is shown, allow scanning again */}
      {(scanState === "valid" || scanState === "used") && (
        <button
          onClick={reset}
          className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest text-white/20 hover:text-white/50 transition-colors py-1"
        >
          <RefreshCw className="h-3 w-3" /> Escanear otro ticket
        </button>
      )}
    </div>
  );
}

function TicketInfo({ ticket }: { ticket: TicketData }) {
  const rows = [
    { label: "Evento", value: ticket.eventName || "—" },
    { label: "Fecha", value: formatDate(ticket.eventDate) },
    { label: "Lugar", value: ticket.eventVenue || "—" },
    { label: "Asistente", value: ticket.holderName || "—" },
    { label: "Email", value: ticket.holderEmail || "—" },
    { label: "Tipo", value: ticket.ticketType?.name || "—" },
    { label: "Precio", value: ticket.ticketType ? (ticket.ticketType.price === 0 ? "Gratis" : formatPrice(ticket.ticketType.price)) : "—" },
    { label: "Orden", value: ticket.orderId ? `#${ticket.orderId.slice(-8).toUpperCase()}` : "—" },
  ];
  return (
    <div className="px-5 py-4 grid grid-cols-2 gap-3 mb-4">
      {rows.map(({ label, value }) => (
        <div key={label}>
          <p className="text-[9px] font-black uppercase tracking-widest text-white/25">{label}</p>
          <p className="text-xs font-bold text-white/70 mt-0.5 truncate">{value}</p>
        </div>
      ))}
    </div>
  );
}

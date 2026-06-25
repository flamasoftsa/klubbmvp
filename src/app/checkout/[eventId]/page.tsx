"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState, Suspense } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle,
  Ticket,
  User,
  Mail,
  CreditCard,
  ChevronRight,
} from "lucide-react";
import { getEvent, formatEventDate, formatPrice } from "@/lib/firestore";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import type { KlubbEvent, TicketType } from "@/types";

// ── Step types ────────────────────────────────────────────────────────
type Step = "select" | "attendee" | "success";

function CheckoutInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, klubbUser } = useAuth();

  const eventId = params.eventId as string;
  const typeId = searchParams.get("type");
  const urlQty = parseInt(searchParams.get("qty") || "1") || 1;

  const [event, setEvent] = useState<KlubbEvent | null>(null);
  const [selectedType, setSelectedType] = useState<TicketType | null>(null);
  const [quantity, setQuantity] = useState(Math.min(Math.max(urlQty, 1), 10));
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [step, setStep] = useState<Step>("select");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderTicketIds, setOrderTicketIds] = useState<string[]>([]);

  // Attendee form
  const [holderNameInput, setHolderNameInput] = useState<string | null>(null);
  const [holderEmailInput, setHolderEmailInput] = useState<string | null>(null);
  const [holderIdDoc, setHolderIdDoc] = useState("");
  const holderName = holderNameInput ?? klubbUser?.displayName ?? "";
  const holderEmail = holderEmailInput ?? user?.email ?? "";

  useEffect(() => {
    if (!user) {
      router.push(`/auth/login?redirect=/checkout/${eventId}`);
      return;
    }
  }, [user, klubbUser, eventId, router]);

  useEffect(() => {
    getEvent(eventId)
      .then((data) => {
        if (!data) { setError("Evento no encontrado."); return; }
        setEvent(data);
        const tt = typeId
          ? data.ticketTypes.find((t) => t.id === typeId)
          : data.ticketTypes[0];
        setSelectedType(tt ?? data.ticketTypes[0] ?? null);
      })
      .catch(() => setError("Error al cargar el evento."))
      .finally(() => setLoadingEvent(false));
  }, [eventId, typeId]);

  const total = selectedType ? selectedType.price * quantity : 0;

  const handleConfirm = async () => {
    if (!selectedType || !event || !user) return;
    if (selectedType.price > 0) {
      setError("Los pagos están temporalmente deshabilitados. Las entradas gratuitas siguen disponibles.");
      return;
    }
    if (!holderName.trim() || !holderEmail.trim()) {
      setError("Nombre y email son obligatorios.");
      return;
    }

    setError(null);
    setProcessing(true);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("No se pudo obtener el token de sesión.");

      const res = await fetch("/api/process-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          eventId,
          ticketTypeId: selectedType.id,
          quantity,
          holderName: holderName.trim(),
          holderEmail: holderEmail.trim(),
        }),
        signal: controller.signal,
      });

      const result = await res.json();

      if (res.ok && result.success) {
        setOrderTicketIds(result.ticketIds);
        setStep("success");
      } else {
        setError(result.error ?? "Error al procesar la solicitud.");
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("La solicitud tardó demasiado. Verifica tu conexión y vuelve a intentar.");
      } else {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    } finally {
      clearTimeout(timeout);
      setProcessing(false);
    }
  };

  // ── Guards ──────────────────────────────────────────────────────────
  if (!user) return null;

  if (loadingEvent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <Loader2 className="h-6 w-6 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  if (error && !event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-black px-4">
        <AlertCircle className="h-10 w-10 text-red-400" />
        <p className="text-sm text-white/60">{error}</p>
        <Link href="/" className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#fcee21] border-b border-[#fcee21] pb-0.5">Volver</Link>
      </div>
    );
  }

  // ── Success screen ──────────────────────────────────────────────────
  if (step === "success") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 bg-black text-white">
        <div className="w-full max-w-sm text-center">
          <div className="mb-8 flex justify-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border border-green-500/30 bg-green-500/10">
              <CheckCircle className="h-12 w-12 text-green-400" />
            </div>
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-3">
            {"// Confirmado"}
          </p>
          <h2 className="text-3xl font-black uppercase tracking-tight text-white mb-3">
            ¡Tickets listos!
          </h2>
          <p className="text-sm text-white/50 mb-2">
            {orderTicketIds.length} ticket{orderTicketIds.length !== 1 ? "s" : ""} generado{orderTicketIds.length !== 1 ? "s" : ""} para <span className="text-white font-bold">{holderName}</span>
          </p>
          <p className="text-xs text-white/30 mb-10">
            Revisa tu email — {holderEmail}
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/dashboard"
              className="flex items-center justify-center gap-2 bg-[#fcee21] text-black text-[10px] font-black uppercase tracking-[0.2em] px-6 py-3.5 rounded-full hover:bg-white transition-colors"
            >
              <Ticket className="h-3.5 w-3.5" />
              Ver mis tickets
            </Link>
            <Link
              href="/"
              className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/30 hover:text-white transition-colors py-2"
            >
              Volver al inicio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!event || !selectedType) return null;

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6">

        {/* Back */}
        <Link
          href={`/events/${eventId}`}
          className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-white/30 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al evento
        </Link>

        {/* Step indicator */}
        <div className="flex items-center gap-3 mb-8">
          {(["select", "attendee"] as Step[]).map((s, i) => (
            <React.Fragment key={s}>
              <div className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ${step === s ? "text-[#fcee21]" : "text-white/20"}`}>
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-black ${step === s ? "bg-[#fcee21] text-black" : "bg-white/10 text-white/40"}`}>
                  {i + 1}
                </span>
                {s === "select" ? "Entradas" : "Tus datos"}
              </div>
              {i < 1 && <ChevronRight className="h-3 w-3 text-white/15" />}
            </React.Fragment>
          ))}
        </div>

        {error && (
          <div className="flex items-center gap-3 rounded-2xl bg-red-500/10 border border-red-500/20 px-5 py-4 text-sm text-red-400 mb-6">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* ── Left panel ─────────────────────────────────────── */}
          <div className="lg:col-span-3 flex flex-col gap-4">

            {step === "select" && (
              <>
                {/* Ticket type selector */}
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
                  <div className="px-5 py-4 border-b border-white/[0.06]">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Tipo de acceso</p>
                  </div>
                  <div className="p-4 flex flex-col gap-3">
                    {event.ticketTypes.map((tt) => {
                      const avail = tt.capacity > 0 ? Math.max(0, tt.capacity - (tt.sold ?? 0)) : null;
                      const soldOut = avail !== null && avail === 0;
                      return (
                        <button
                          key={tt.id}
                          type="button"
                          onClick={() => !soldOut && setSelectedType(tt)}
                          disabled={soldOut}
                          className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                            selectedType?.id === tt.id
                              ? "border-[#fcee21] bg-[#fcee21]/5"
                              : soldOut
                              ? "border-white/5 bg-white/[0.02] opacity-40 cursor-not-allowed"
                              : "border-white/10 bg-white/[0.03] hover:border-white/30"
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <span className="font-black uppercase tracking-wide text-sm text-white">{tt.name}</span>
                            <span className="font-black text-[#fcee21]">
                              {tt.price === 0 ? "Gratis" : formatPrice(tt.price)}
                            </span>
                          </div>
                          {tt.description && <p className="mt-1 text-xs text-white/40">{tt.description}</p>}
                          {avail !== null && (
                            <p className="mt-1.5 text-[10px] text-white/25 uppercase tracking-wider">
                              {soldOut ? "Agotado" : `${avail} disponibles`}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity */}
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Cantidad</p>
                      <p className="text-xs text-white/25 mt-0.5">Máximo 10 por orden</p>
                    </div>
                    <div className="flex items-center gap-3 bg-white/5 rounded-full px-2 py-1 border border-white/10">
                      <button
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors disabled:opacity-30"
                      >−</button>
                      <span className="font-black text-white w-6 text-center">{quantity}</span>
                      <button
                        onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                        disabled={quantity >= 10}
                        className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors disabled:opacity-30"
                      >+</button>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => { setError(null); setStep("attendee"); }}
                  disabled={!selectedType}
                  className="w-full bg-[#fcee21] text-black py-4 rounded-full text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white transition-all shadow-[0_0_20px_rgba(252,238,33,0.3)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  Continuar
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            {step === "attendee" && (
              <>
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
                  <div className="px-5 py-4 border-b border-white/[0.06]">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Información del asistente</p>
                    <p className="text-[10px] text-white/20 mt-0.5">Los tickets se emitirán a nombre de esta persona</p>
                  </div>
                  <div className="p-5 flex flex-col gap-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
                        <User className="h-3 w-3" />
                        Nombre completo *
                      </label>
                      <input
                        type="text"
                        value={holderName}
                        onChange={(e) => setHolderNameInput(e.target.value)}
                        placeholder="Juan Pérez"
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
                        <Mail className="h-3 w-3" />
                        Email *
                      </label>
                      <input
                        type="email"
                        value={holderEmail}
                        onChange={(e) => setHolderEmailInput(e.target.value)}
                        placeholder="juan@email.com"
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
                        <CreditCard className="h-3 w-3" />
                        Cédula / Pasaporte <span className="text-white/20 normal-case font-medium">(opcional)</span>
                      </label>
                      <input
                        type="text"
                        value={holderIdDoc}
                        onChange={(e) => setHolderIdDoc(e.target.value)}
                        placeholder="0912345678"
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <button
                    onClick={handleConfirm}
                    disabled={processing || !holderName.trim() || !holderEmail.trim()}
                    className="w-full bg-[#fcee21] text-black py-4 rounded-full text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white transition-all shadow-[0_0_20px_rgba(252,238,33,0.3)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {processing ? (
                      <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Generando tickets...</>
                    ) : (
                      <>Confirmar {quantity} ticket{quantity !== 1 ? "s" : ""}</>
                    )}
                  </button>
                  <button
                    onClick={() => { setError(null); setStep("select"); }}
                    className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/30 hover:text-white transition-colors py-2"
                  >
                    ← Volver a selección
                  </button>
                </div>
              </>
            )}
          </div>

          {/* ── Right panel: order summary ──────────────────────── */}
          <div className="lg:col-span-2">
            <div className="sticky top-8 rounded-2xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
              <div className="px-5 py-4 border-b border-white/[0.06]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Resumen</p>
              </div>
              <div className="p-5 flex flex-col gap-4">
                {event.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={event.imageUrl} alt={event.name} className="w-full aspect-video object-cover rounded-xl" />
                )}
                <div>
                  <p className="font-black text-white uppercase tracking-tight">{event.name}</p>
                  <p className="text-[10px] text-white/40 mt-1">{formatEventDate(event.date)}</p>
                  <p className="text-[10px] text-white/30">{event.venue}</p>
                </div>
                {selectedType && (
                  <div className="border-t border-white/[0.06] pt-4 flex flex-col gap-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-white/50">{selectedType.name} × {quantity}</span>
                      <span className="text-white font-bold">
                        {selectedType.price === 0 ? "Gratis" : formatPrice(selectedType.price * quantity)}
                      </span>
                    </div>
                    <div className="flex justify-between items-end pt-3 border-t border-white/[0.06]">
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Total</span>
                      <span className="text-2xl font-black text-[#fcee21]">
                        {total === 0 ? "Gratis" : formatPrice(total)}
                      </span>
                    </div>
                  </div>
                )}
                <p className="text-[10px] text-white/20 text-center uppercase tracking-widest">
                  Tickets digitales · Confirmación inmediata
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-black">
        <Loader2 className="h-6 w-6 animate-spin text-[#fcee21]" />
      </div>
    }>
      <CheckoutInner />
    </Suspense>
  );
}

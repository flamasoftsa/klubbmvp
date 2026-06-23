"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Ticket, AlertCircle, Loader2, Share2 } from "lucide-react";
import { getEvent, formatEventDate, formatPrice } from "@/lib/firestore";
import { useAuth } from "@/context/AuthContext";
import type { KlubbEvent, TicketType } from "@/types";

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();

  const [event, setEvent] = useState<KlubbEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<TicketType | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [copied, setCopied] = useState(false);

  const eventId = params.id as string;

  useEffect(() => {
    getEvent(eventId)
      .then((data) => {
        if (!data || !data.published) {
          setError("Evento no encontrado.");
        } else {
          setEvent(data);
          if (data.ticketTypes.length > 0) setSelectedType(data.ticketTypes[0]);
        }
      })
      .catch(() => setError("Error al cargar el evento."))
      .finally(() => setLoading(false));
  }, [eventId]);

  const handleBuy = () => {
    if (!user) {
      router.push(`/auth/login?redirect=/checkout/${eventId}`);
      return;
    }
    if (selectedType) router.push(`/checkout/${eventId}?type=${selectedType.id}&qty=${quantity}`);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // ── Loading / error states ────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <Loader2 className="h-8 w-8 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-black">
        <AlertCircle className="h-12 w-12 text-red-400" />
        <p className="text-white/60">{error || "Evento no encontrado."}</p>
        <Link href="/" className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#fcee21] border-b border-[#fcee21] pb-1">
          Volver
        </Link>
      </div>
    );
  }

  let isUpcoming = true;
  try {
    const eventDate = event.date.toDate();
    isUpcoming = eventDate > new Date();
  } catch {
    // Malformed timestamp — treat as upcoming to allow purchase
  }
  const selectedAvail = selectedType?.capacity
    ? Math.max(0, selectedType.capacity - (selectedType.sold ?? 0))
    : null;
  const maxQty = selectedAvail !== null ? Math.min(10, selectedAvail) : 10;
  const total = selectedType ? selectedType.price * quantity : 0;

  return (
    <div className="min-h-screen bg-black text-white">

      {/* ── FLYER: pantalla completa ────────────────────────────────── */}
      <div className="relative h-screen w-full overflow-hidden">
        {/* Flyer image */}
        {event.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.imageUrl}
            alt={event.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-black" />
        )}
        {/* Gradient bottom overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

        {/* Back arrow — top-left, solo flecha */}
        <Link
          href="/"
          className="absolute top-6 left-6 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/40 backdrop-blur-sm text-white hover:border-[#fcee21] hover:text-[#fcee21] transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        {/* Event info — bottom-left */}
        <div className="absolute bottom-0 left-0 right-0 z-10 px-6 md:px-10 pb-14 max-w-3xl">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
            {formatEventDate(event.date)}
          </p>
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase leading-[0.85] text-white mb-2">
            {event.name}
          </h1>
          <p className="text-xs font-bold uppercase tracking-widest text-white/50">
            {event.venue}
          </p>
          {event.ageLimit > 0 && (
            <span className="mt-3 inline-flex items-center px-3 py-1 text-[8px] font-black uppercase tracking-widest text-black bg-[#fcee21] rounded-full">
              +{event.ageLimit} años
            </span>
          )}
        </div>
      </div>

      {/* Share button — justo bajo el flyer */}
      <div className="flex justify-center py-6 border-b border-white/5">
        <button
          onClick={handleShare}
          className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-white/40 hover:text-[#fcee21] transition-colors"
        >
          <Share2 className="w-4 h-4" />
          {copied ? "¡Enlace copiado!" : "Compartir Evento"}
        </button>
      </div>

      {/* ── Descripción — pantalla completa ─────────────────────────── */}
      <section className="max-w-4xl mx-auto px-6 py-20">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#fcee21] mb-8">
          01 // Descripción
        </p>

        {/* Descripción corta */}
        <p className="text-2xl md:text-3xl font-medium leading-relaxed tracking-tight text-white border-l-4 border-[#fcee21] pl-6 mb-16">
          {event.description}
        </p>

        {/* Descripción larga */}
        {event.longDescription && (
          <p className="text-sm text-white/50 leading-loose whitespace-pre-line">
            {event.longDescription}
          </p>
        )}
      </section>

      {/* ── Tickets — aparece al hacer scroll ───────────────────────── */}
      <section className="max-w-4xl mx-auto px-6 pb-32">
        <div className="border-t border-white/10 pt-16">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#fcee21] mb-8">
            02 // Entradas
          </p>

          {event.ticketTypes.length === 0 ? (
            <p className="text-white/40 text-sm">No hay entradas disponibles.</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
              {/* Ticket type selector */}
              <div className="space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-4">
                  Tipo de acceso
                </p>
                {event.ticketTypes.map((tt) => {
                  const avail = tt.capacity > 0 ? Math.max(0, tt.capacity - (tt.sold ?? 0)) : null;
                  const soldOut = avail !== null && avail === 0;
                  return (
                    <button
                      key={tt.id}
                      type="button"
                      onClick={() => !soldOut && setSelectedType(tt)}
                      disabled={soldOut}
                      className={`w-full text-left p-5 rounded-2xl border-2 transition-all duration-300 ${
                        selectedType?.id === tt.id
                          ? "border-[#fcee21] bg-[#fcee21]/5"
                          : soldOut
                          ? "border-white/5 bg-white/[0.02] opacity-40 cursor-not-allowed"
                          : "border-white/10 bg-white/5 hover:border-white/30"
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-black uppercase tracking-wider text-white">
                          {tt.name}
                        </span>
                        <span className="font-bold text-[#fcee21]">
                          {tt.price === 0 ? "Gratis" : formatPrice(tt.price)}
                        </span>
                      </div>
                      {tt.description && (
                        <p className="mt-1 text-xs text-white/40">{tt.description}</p>
                      )}
                      {avail !== null && (
                        <p className="mt-1 text-[10px] text-white/25 uppercase tracking-wider">
                          {soldOut ? "Agotado" : `${avail} disponibles`}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Quantity + CTA */}
              <div className="bg-white/[0.03] rounded-3xl border border-white/10 p-8">
                <div className="flex items-center justify-between mb-8 border-b border-white/10 pb-6">
                  <Ticket className="w-5 h-5 text-[#fcee21]" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">
                    Resumen
                  </span>
                </div>

                {/* Quantity */}
                <div className="flex justify-between items-center mb-8">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                    Cantidad
                  </span>
                  <div className="flex items-center gap-4 bg-white/5 rounded-full p-1 border border-white/10">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors disabled:opacity-30"
                    >
                      −
                    </button>
                    <span className="font-bold text-sm w-6 text-center text-white">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      disabled={quantity >= maxQty}
                      className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Total */}
                <div className="flex justify-between items-end mb-8 pt-4 border-t border-white/10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/40">
                    Total
                  </span>
                  <span className="text-3xl font-black text-[#fcee21] tracking-tighter">
                    {total === 0 ? "Gratis" : formatPrice(total)}
                  </span>
                </div>

                {/* CTA */}
                {isUpcoming ? (
                  <button
                    onClick={handleBuy}
                    disabled={!selectedType}
                    className="w-full bg-[#fcee21] text-black py-4 rounded-full text-xs font-black uppercase tracking-[0.2em] hover:bg-white transition-all duration-500 shadow-[0_0_20px_rgba(252,238,33,0.4)] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {user
                      ? `Obtener ${quantity} ticket${quantity !== 1 ? "s" : ""}`
                      : "Inicia sesión para comprar"}
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full bg-white/10 text-white/40 py-4 rounded-full text-xs font-black uppercase tracking-[0.2em] cursor-not-allowed"
                  >
                    Evento Finalizado
                  </button>
                )}

                <p className="text-center text-[10px] text-white/20 uppercase tracking-widest mt-4">
                  Tickets digitales · Confirmación inmediata
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import EventForm from "@/components/EventForm";
import { getEvent } from "@/lib/firestore";
import type { KlubbEvent } from "@/types";

export default function EditEventPage() {
  const params = useParams();
  const eventId = params.id as string;

  const [event, setEvent] = useState<KlubbEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getEvent(eventId)
      .then((data) => {
        if (!data) setError("Evento no encontrado.");
        else setEvent(data);
      })
      .catch(() => setError("Error al cargar el evento."))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <AlertCircle className="h-10 w-10 text-red-400" />
        <p className="text-sm text-white/50">{error || "Evento no encontrado."}</p>
        <Link href="/events" className="text-[10px] font-bold uppercase tracking-widest text-[#fcee21] hover:text-white transition-colors">
          Volver a eventos
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-white/30 hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a eventos
        </Link>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
          {"// Editar evento"}
        </p>
        <h1 className="text-3xl font-black uppercase tracking-tight text-white">{event.name}</h1>
        <p className="mt-1.5 text-xs text-white/30">
          Última modificación guardada automáticamente al hacer clic en guardar.
        </p>
      </div>
      <EventForm mode="edit" initial={event} />
    </div>
  );
}

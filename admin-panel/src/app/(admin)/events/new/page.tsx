export const dynamic = "force-dynamic";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import EventForm from "@/components/EventForm";

export default function NewEventPage() {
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
          {"// Nuevo evento"}
        </p>
        <h1 className="text-3xl font-black uppercase tracking-tight text-white">Crear Evento</h1>
        <p className="mt-1.5 text-xs text-white/30 max-w-md">
          Completa los campos y activa la visibilidad cuando el evento esté listo para publicar.
        </p>
      </div>
      <EventForm mode="create" />
    </div>
  );
}

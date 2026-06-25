"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    q: "¿Cómo compro un ticket?",
    a: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.",
  },
  {
    q: "¿Los tickets son transferibles?",
    a: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.",
  },
  {
    q: "¿Cómo presento mi ticket en el evento?",
    a: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Recibirás un código QR por email y en tu dashboard. Muéstralo en la entrada del evento para validarlo.",
  },
  {
    q: "¿Puedo solicitar un reembolso?",
    a: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis nostrud exercitation ullamco laboris.",
  },
  {
    q: "¿Qué pasa si el evento se cancela?",
    a: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
  {
    q: "¿Cómo puedo contactarlos?",
    a: "Puedes escribirnos directamente por WhatsApp usando el botón verde en la esquina inferior derecha de la pantalla. Te atendemos en horario de oficina.",
  },
];

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-white/10">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between py-6 text-left gap-6 group"
      >
        <span className="text-sm font-bold uppercase tracking-wide text-white group-hover:text-[#fcee21] transition-colors">
          {q}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-white/40 shrink-0 transition-transform duration-300 ${open ? "rotate-180 text-[#fcee21]" : ""}`}
        />
      </button>
      {open && (
        <p className="pb-6 text-sm text-white/50 leading-relaxed max-w-2xl">
          {a}
        </p>
      )}
    </div>
  );
}

export default function FAQPage() {
  return (
    <div className="min-h-screen bg-black text-white pt-28 pb-32">
      <div className="max-w-3xl mx-auto px-6">
        {/* Header */}
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-4">
          {"// FAQ"}
        </p>
        <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.85] text-white mb-4">
          Preguntas<br />
          <span className="text-white/20">Frecuentes</span>
        </h1>
        <p className="text-xs font-medium text-white/40 tracking-widest uppercase mb-20">
          Lorem ipsum dolor sit amet consectetur.
        </p>

        {/* FAQ list */}
        <div>
          {faqs.map((item, i) => (
            <FAQItem key={i} q={item.q} a={item.a} />
          ))}
        </div>

        {/* Redirect to WhatsApp (FAB) */}
        <div className="mt-20 text-center">
          <p className="text-xs text-white/30 uppercase tracking-widest mb-4">
            ¿No encontraste tu respuesta?
          </p>
          <a
            href="https://wa.me/593999999999"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 bg-[#25D366] text-white text-xs font-black uppercase tracking-[0.2em] px-8 py-4 rounded-full hover:bg-white hover:text-black transition-all duration-300 shadow-[0_0_20px_rgba(37,211,102,0.4)]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Contáctanos por WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

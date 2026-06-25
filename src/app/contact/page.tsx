"use client";

import React, { useState } from "react";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", role: "", message: "" });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = encodeURIComponent(
      `Hola! Mi nombre es ${form.name} (${form.email}).\n\nRol: ${form.role}\n\n${form.message}`
    );
    window.open(`https://wa.me/593999999999?text=${text}`, "_blank");
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-black text-white pt-28 pb-32 overflow-x-hidden">
      <div className="max-w-4xl mx-auto px-6">

        {/* Header */}
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-4">
          {"// Trabaja con nosotros"}
        </p>
        <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.85] text-white mb-4">
          Sé Parte<br />
          <span className="text-white/20">Del Equipo</span>
        </h1>
        <p className="text-xs font-medium text-white/40 tracking-widest uppercase mb-20 max-w-md">
          Únete a la comunidad que está redefiniendo la vida nocturna en Ecuador.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-start">
          {/* Left: reasons */}
          <div className="space-y-12">
            {[
              {
                n: "01",
                title: "Organizadores",
                desc: "¿Tienes un evento, fiesta o experiencia que compartir? Súmate a Klubb y llega a miles de personas que buscan vivir la noche al máximo.",
              },
              {
                n: "02",
                title: "Artistas & DJs",
                desc: "Conecta con los mejores eventos de la escena. Muestra tu trabajo, expande tu audiencia y colabora con organizadores top del país.",
              },
              {
                n: "03",
                title: "Staff & Promotores",
                desc: "¿Quieres ser parte de la operación? Buscamos personas apasionadas por la música y los eventos para crecer junto a nosotros.",
              },
            ].map((item) => (
              <div key={item.n} className="flex gap-6 group">
                <span className="text-[10px] font-black text-[#fcee21] tracking-widest shrink-0 mt-1">
                  {item.n}
                </span>
                <div>
                  <h3 className="font-black uppercase tracking-wider text-white mb-2 group-hover:text-[#fcee21] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-white/40 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Right: form */}
          {sent ? (
            <div className="flex flex-col items-center justify-center gap-4 text-center py-20">
              <div className="w-16 h-16 rounded-full bg-[#25D366]/20 flex items-center justify-center mb-4">
                <svg viewBox="0 0 24 24" className="h-8 w-8 fill-[#25D366]" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </div>
              <h2 className="text-xl font-black uppercase tracking-tight text-white">
                ¡Mensaje enviado!
              </h2>
              <p className="text-xs text-white/40 tracking-widest uppercase">
                Te redirigimos a WhatsApp. Te contactaremos pronto.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {[
                { label: "Nombre completo", key: "name", type: "text", placeholder: "Tu nombre" },
                { label: "Correo electrónico", key: "email", type: "email", placeholder: "tu@email.com" },
                { label: "¿Qué rol te interesa?", key: "role", type: "text", placeholder: "Organizador, Artista, Staff..." },
              ].map((field) => (
                <div key={field.key} className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
                    {field.label}
                  </label>
                  <input
                    type={field.type}
                    placeholder={field.placeholder}
                    value={form[field.key as keyof typeof form]}
                    onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                    required
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors"
                  />
                </div>
              ))}

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
                  Mensaje
                </label>
                <textarea
                  rows={4}
                  placeholder="Cuéntanos más sobre ti y lo que buscas..."
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#25D366] text-white py-4 rounded-full text-xs font-black uppercase tracking-[0.2em] hover:bg-white hover:text-black transition-all duration-500 shadow-[0_0_20px_rgba(37,211,102,0.4)] mt-2 flex items-center justify-center gap-3"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                Enviar por WhatsApp
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

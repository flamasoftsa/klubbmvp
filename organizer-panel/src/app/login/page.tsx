"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Loader2, AlertCircle, BarChart2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function OrganizerLoginPage() {
  const { user, canOrganize, loading, login, klubbUser } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user && canOrganize) {
      router.replace("/dashboard");
    }
    // If user is logged in but not organizer/admin, show error after auth resolves
    if (!loading && user && !canOrganize && klubbUser) {
      setError("Credenciales incorrectas o sin permisos de organizador.");
    }
  }, [user, canOrganize, loading, klubbUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      // redirect handled by useEffect above after auth state updates
    } catch {
      setError("Credenciales incorrectas o sin permisos de organizador.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black px-4">

      {/* Logo */}
      <div className="mb-10 flex flex-col items-center gap-4">
        <div className="relative w-32 h-12 bg-black">
          <Image src="/klubb-logo.jpg" alt="KLUBB" fill className="object-contain" priority />
        </div>
        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">
          <BarChart2 className="h-3 w-3" />
          Panel Organizador
        </div>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm rounded-2xl border border-white/[0.07] bg-white/[0.02] p-8">
        <h1 className="text-xl font-black uppercase tracking-tight text-white mb-1">
          Iniciar Sesión
        </h1>
        <p className="text-xs text-white/30 mb-8">
          Acceso exclusivo para organizadores de KLUBB.
        </p>

        {error && (
          <div className="flex items-center gap-3 rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-xs text-red-400 mb-6">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="organizador@klubbec.com"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex items-center justify-center gap-2 bg-[#fcee21] text-black text-[10px] font-black uppercase tracking-[0.2em] px-6 py-3.5 rounded-full hover:bg-white transition-all duration-300 shadow-[0_0_20px_rgba(252,238,33,0.2)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Verificando...</>
            ) : (
              "Entrar al panel"
            )}
          </button>
        </form>
      </div>

      <p className="mt-8 text-[10px] text-white/15 uppercase tracking-widest">
        KLUBB © {new Date().getFullYear()}
      </p>
    </div>
  );
}

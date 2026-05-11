"use client";

export const dynamic = "force-dynamic";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

function RegisterForm() {
  const { register } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordStrength = (): "weak" | "medium" | "strong" | null => {
    if (!password) return null;
    if (password.length < 6) return "weak";
    if (password.length < 10) return "medium";
    return "strong";
  };

  const strength = passwordStrength();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName || !email || !password || !confirm) {
      setError("Por favor completa todos los campos.");
      return;
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await register(email, password, displayName);
      router.push(redirect);
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code === "auth/email-already-in-use") {
        setError("Este email ya está registrado.");
      } else if (code === "auth/invalid-email") {
        setError("El email no es válido.");
      } else if (code === "auth/weak-password") {
        setError("La contraseña es muy débil.");
      } else {
        setError("Error al crear la cuenta. Intenta de nuevo.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16 bg-black">
      <div className="w-full max-w-md">
        {/* Logo */}
        <Link href="/" className="block w-40 h-16 relative bg-black mx-auto mb-10">
          <Image
            src="/klubb-logo.jpg"
            alt="KLUBB"
            fill
            className="object-contain mix-blend-screen"
          />
        </Link>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-black uppercase tracking-tight text-white">
            Crear Cuenta
          </h1>
          <p className="mt-2 text-xs font-medium tracking-widest uppercase text-white/40">
            Únete a la experiencia KLUBB
          </p>
        </div>

        {/* Form */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {error && (
              <div className="flex items-center gap-2 rounded-2xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {[
              { label: "Nombre completo", type: "text", value: displayName, setter: setDisplayName, placeholder: "Juan Pérez", autoComplete: "name" },
              { label: "Correo electrónico", type: "email", value: email, setter: setEmail, placeholder: "tu@email.com", autoComplete: "email" },
            ].map((field) => (
              <div key={field.label} className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                  {field.label}
                </label>
                <input
                  type={field.type}
                  placeholder={field.placeholder}
                  value={field.value}
                  onChange={(e) => field.setter(e.target.value)}
                  autoComplete={field.autoComplete}
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-[#fcee21] transition-colors"
                />
              </div>
            ))}

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                Contraseña
              </label>
              <input
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-[#fcee21] transition-colors"
              />
              {strength && (
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex gap-1 flex-1">
                    <div className={`h-0.5 flex-1 rounded-full transition-colors ${strength !== null ? "bg-red-500" : "bg-white/10"}`} />
                    <div className={`h-0.5 flex-1 rounded-full transition-colors ${strength === "medium" || strength === "strong" ? "bg-[#fcee21]" : "bg-white/10"}`} />
                    <div className={`h-0.5 flex-1 rounded-full transition-colors ${strength === "strong" ? "bg-green-500" : "bg-white/10"}`} />
                  </div>
                  <span className="text-[10px] text-white/40 uppercase tracking-widest">
                    {strength === "weak" && "Débil"}
                    {strength === "medium" && "Media"}
                    {strength === "strong" && "Fuerte"}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                Confirmar contraseña
              </label>
              <input
                type="password"
                placeholder="Repite tu contraseña"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-[#fcee21] transition-colors"
              />
              {confirm && password && (
                <div className="flex items-center gap-1.5 mt-1 text-[10px] uppercase tracking-widest">
                  {confirm === password ? (
                    <>
                      <CheckCircle className="h-3 w-3 text-green-500" />
                      <span className="text-green-400">Las contraseñas coinciden</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3 w-3 text-red-500" />
                      <span className="text-red-400">No coinciden</span>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full bg-[#fcee21] text-black py-4 rounded-full text-xs font-black uppercase tracking-[0.2em] hover:bg-white transition-all duration-500 shadow-[0_0_20px_rgba(252,238,33,0.3)] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creando cuenta...
                </>
              ) : (
                "Crear cuenta"
              )}
            </button>

            <p className="text-center text-[10px] text-white/25 uppercase tracking-widest">
              Al registrarte aceptas nuestros{" "}
              <span className="text-[#fcee21]/60 cursor-pointer hover:text-[#fcee21] transition-colors">
                Términos de Servicio
              </span>
            </p>
          </form>

          <p className="mt-6 text-center text-xs text-white/40">
            ¿Ya tienes cuenta?{" "}
            <Link
              href={`/auth/login${redirect !== "/" ? `?redirect=${redirect}` : ""}`}
              className="text-[#fcee21] hover:text-white transition-colors font-bold"
            >
              Iniciar sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-black">
          <Loader2 className="h-8 w-8 animate-spin text-[#fcee21]" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}

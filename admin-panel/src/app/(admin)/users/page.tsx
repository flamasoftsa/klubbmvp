"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState, useCallback } from "react";
import {
  Loader2, UserPlus, Users, AlertCircle, CheckCircle2, X,
  Eye, EyeOff, ScanLine, BarChart2, RefreshCw, Copy, Check,
} from "lucide-react";
import { auth } from "@/lib/firebase";

interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  role: string;
  createdAt: string | null;
  organizerId?: string;
  organizerName?: string;
}

type TabRole = "organizer" | "validator";

export default function UsersPage() {
  const [organizers, setOrganizers] = useState<AppUser[]>([]);
  const [validators, setValidators] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabRole>("organizer");
  const [showForm, setShowForm] = useState(false);

  // Form
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newRole, setNewRole] = useState<TabRole>("organizer");
  const [validatorOrgId, setValidatorOrgId] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const idToken = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/create-organizer", {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setOrganizers(data.organizers ?? []);
        setValidators(data.validators ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const openForm = (role: TabRole) => {
    setNewRole(role);
    setShowForm(true);
    setFormError(null);
    setFormSuccess(null);
    setDisplayName("");
    setEmail("");
    setPassword("");
    setValidatorOrgId("");
    setShowPwd(false);
    setCopiedPwd(false);
  };

  const closeForm = () => {
    setShowForm(false);
    setFormError(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newRole === "validator" && !validatorOrgId) {
      setFormError("Debes seleccionar el organizador al que pertenece este validador.");
      return;
    }
    setFormError(null);
    setFormSuccess(null);
    setSubmitting(true);

    try {
      const idToken = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/create-organizer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          displayName,
          email,
          password,
          role: newRole,
          organizerId: newRole === "validator" ? validatorOrgId : undefined,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setFormSuccess(data.message);
        setShowForm(false);
        setDisplayName(""); setEmail(""); setPassword(""); setValidatorOrgId("");
        setActiveTab(newRole); // switch to the tab of what we just created
        fetchUsers();
      } else {
        setFormError(data.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const copyPassword = async () => {
    if (!password) return;
    await navigator.clipboard.writeText(password);
    setCopiedPwd(true);
    setTimeout(() => setCopiedPwd(false), 2000);
  };

  // Count how many validators are assigned to each organizer
  const validatorCountByOrg = validators.reduce<Record<string, number>>((acc, v) => {
    if (v.organizerId) acc[v.organizerId] = (acc[v.organizerId] ?? 0) + 1;
    return acc;
  }, {});

  const currentList = activeTab === "organizer" ? organizers : validators;
  const rl = (r: TabRole) => r === "organizer" ? "Organizador" : "Validador";

  return (
    <div className="space-y-8 max-w-4xl">

      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
            {"// Gestión de usuarios"}
          </p>
          <h1 className="text-3xl font-black uppercase tracking-tight text-white">Usuarios</h1>
          <p className="mt-1.5 text-xs text-white/30">
            {organizers.length} organizador{organizers.length !== 1 ? "es" : ""}
            {" · "}
            {validators.length} validador{validators.length !== 1 ? "es" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchUsers()}
            className="flex items-center gap-1.5 border border-white/10 text-white/30 hover:text-white hover:border-white/30 text-[10px] font-bold uppercase tracking-widest px-3 py-2.5 rounded-full transition-colors"
            title="Actualizar lista"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => showForm ? closeForm() : openForm(activeTab)}
            className="flex items-center gap-2 bg-[#fcee21] text-black text-[10px] font-black uppercase tracking-[0.2em] px-5 py-2.5 rounded-full hover:bg-white transition-colors shadow-[0_0_20px_rgba(252,238,33,0.25)] shrink-0"
          >
            {showForm ? <X className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
            {showForm ? "Cancelar" : `Nuevo ${rl(activeTab).toLowerCase()}`}
          </button>
        </div>
      </div>

      {/* ── Success alert ─────────────────────────────────── */}
      {formSuccess && (
        <div className="flex items-center gap-3 rounded-2xl bg-green-500/10 border border-green-500/20 px-5 py-4 text-sm text-green-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {formSuccess}
        </div>
      )}

      {/* ── Create form ───────────────────────────────────── */}
      {showForm && (
        <div className="rounded-2xl border border-[#fcee21]/20 bg-[#fcee21]/[0.03] overflow-hidden">
          <div className="flex items-center gap-3 px-6 py-4 border-b border-[#fcee21]/10">
            <UserPlus className="h-4 w-4 text-[#fcee21]" />
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white flex-1">
              Crear nuevo {rl(newRole).toLowerCase()}
            </p>
            <button onClick={closeForm} className="text-white/30 hover:text-white transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
          <form onSubmit={handleCreate} className="p-6 flex flex-col gap-5">

            {/* Role toggle */}
            <div className="flex flex-col gap-2">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Tipo de usuario</p>
              <div className="flex gap-2">
                {(["organizer", "validator"] as TabRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => { setNewRole(r); setValidatorOrgId(""); setFormError(null); }}
                    className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                      newRole === r
                        ? "bg-[#fcee21] text-black shadow-[0_0_15px_rgba(252,238,33,0.3)]"
                        : "border border-white/10 text-white/40 hover:border-white/30 hover:text-white/70"
                    }`}
                  >
                    {r === "organizer" ? <BarChart2 className="h-3 w-3" /> : <ScanLine className="h-3 w-3" />}
                    {rl(r)}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-white/25 mt-0.5">
                {newRole === "organizer"
                  ? "Accede a organizer.klubbec.com · ve sus eventos, tickets y ganancias."
                  : "Accede a validate.klubbec.com · escanea entradas de su organizador."}
              </p>
            </div>

            {/* Organizer selector — only for validators */}
            {newRole === "validator" && (
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
                  Organizador asignado *
                </label>
                {organizers.length === 0 ? (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl border border-yellow-500/20 bg-yellow-500/5 text-xs text-yellow-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    No hay organizadores. Crea uno primero desde esta misma página.
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <select
                        value={validatorOrgId}
                        onChange={(e) => setValidatorOrgId(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 pr-10 text-sm text-white focus:outline-none focus:border-[#fcee21] transition-colors"
                      >
                        <option value="" disabled className="bg-neutral-900 text-white/40">
                          Selecciona un organizador…
                        </option>
                        {organizers.map((o) => (
                          <option key={o.uid} value={o.uid} className="bg-neutral-900 text-white">
                            {o.displayName}
                            {o.email ? ` (${o.email})` : ""}
                          </option>
                        ))}
                      </select>
                      <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                    <p className="mt-1.5 text-[10px] text-white/20">
                      Solo podrá escanear entradas de eventos de este organizador.
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Error */}
            {formError && (
              <div className="flex items-center gap-3 rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {formError}
              </div>
            )}

            {/* Fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  placeholder={newRole === "organizer" ? "DJ Fulanito / Club XYZ" : "Juan Pérez"}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
                  Email *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="off"
                  placeholder="usuario@email.com"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1.5">
                  Contraseña temporal *
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Mínimo 6 caracteres"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 pr-20 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors"
                  />
                  {/* Copy button */}
                  <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                    {password && (
                      <button
                        type="button"
                        onClick={copyPassword}
                        className="p-2 text-white/30 hover:text-[#fcee21] transition-colors"
                        title="Copiar contraseña"
                      >
                        {copiedPwd ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      className="p-2 text-white/30 hover:text-white transition-colors"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-[10px] text-white/20">
                  Comparte esta contraseña con el usuario. Podrá cambiarla después.
                </p>
              </div>
            </div>

            {/* Submit */}
            <div className="flex gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting || (newRole === "validator" && !validatorOrgId)}
                className="flex items-center gap-2 bg-[#fcee21] text-black text-[10px] font-black uppercase tracking-[0.2em] px-7 py-3 rounded-full hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {submitting
                  ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Creando…</>
                  : <><UserPlus className="h-3.5 w-3.5" /> Crear {rl(newRole).toLowerCase()}</>}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="text-[10px] font-bold uppercase tracking-widest text-white/25 hover:text-white transition-colors px-2"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Tabs ──────────────────────────────────────────── */}
      <div className="flex gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1 w-fit">
        {(["organizer", "validator"] as TabRole[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
              activeTab === tab
                ? "bg-[#fcee21] text-black"
                : "text-white/40 hover:text-white"
            }`}
          >
            {tab === "organizer" ? <BarChart2 className="h-3 w-3" /> : <ScanLine className="h-3 w-3" />}
            {rl(tab)}s
            <span className={`ml-1 min-w-[18px] text-center text-[9px] px-1.5 py-0.5 rounded-full font-black ${
              activeTab === tab ? "bg-black/20" : "bg-white/10"
            }`}>
              {tab === "organizer" ? organizers.length : validators.length}
            </span>
          </button>
        ))}
      </div>

      {/* ── User list ─────────────────────────────────────── */}
      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
        </div>
      ) : currentList.length === 0 ? (
        <div className="flex min-h-[35vh] flex-col items-center justify-center gap-5 rounded-2xl border border-white/[0.07] bg-white/[0.02]">
          <Users className="h-12 w-12 text-white/10" />
          <div className="text-center">
            <p className="text-sm font-bold text-white/40">
              Sin {rl(activeTab).toLowerCase()}es todavía
            </p>
            <p className="text-xs text-white/25 mt-1.5 max-w-xs mx-auto">
              {activeTab === "organizer"
                ? "Crea el primer organizador para asignarle eventos y validadores."
                : "Crea el primer validador y asígnalo a un organizador."}
            </p>
          </div>
          <button
            onClick={() => openForm(activeTab)}
            className="flex items-center gap-2 border border-[#fcee21]/30 text-[#fcee21]/70 text-[10px] font-black uppercase tracking-[0.2em] px-5 py-2.5 rounded-full hover:bg-[#fcee21]/10 transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Crear {rl(activeTab).toLowerCase()}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[0.07] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                <th className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">Nombre</th>
                <th className="hidden sm:table-cell px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">Email</th>
                {activeTab === "validator" ? (
                  <th className="hidden md:table-cell px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">Organizador</th>
                ) : (
                  <th className="hidden md:table-cell px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">Validadores</th>
                )}
                <th className="hidden lg:table-cell px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">Creado</th>
                <th className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">Rol</th>
              </tr>
            </thead>
            <tbody>
              {currentList.map((u) => (
                <tr key={u.uid} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-white">{u.displayName || "—"}</p>
                    <p className="text-[10px] font-mono text-white/20 mt-0.5">{u.uid.slice(0, 10)}…</p>
                    {/* Show email inline on mobile */}
                    <p className="sm:hidden text-[10px] text-white/35 mt-0.5">{u.email}</p>
                  </td>
                  <td className="hidden sm:table-cell px-5 py-4 text-xs text-white/45">{u.email}</td>
                  {activeTab === "validator" ? (
                    <td className="hidden md:table-cell px-5 py-4">
                      {u.organizerName ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#fcee21]/70">
                          <BarChart2 className="h-3 w-3" />
                          {u.organizerName}
                        </span>
                      ) : (
                        <span className="text-[10px] text-white/20">—</span>
                      )}
                    </td>
                  ) : (
                    <td className="hidden md:table-cell px-5 py-4">
                      {(validatorCountByOrg[u.uid] ?? 0) > 0 ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-blue-400">
                          <ScanLine className="h-2.5 w-2.5" />
                          {validatorCountByOrg[u.uid]}
                        </span>
                      ) : (
                        <span className="text-[10px] text-white/20">Sin validadores</span>
                      )}
                    </td>
                  )}
                  <td className="hidden lg:table-cell px-5 py-4 text-[10px] text-white/30">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString("es-EC") : "—"}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[8px] font-black tracking-widest uppercase ${
                      u.role === "validator"
                        ? "border-blue-500/20 bg-blue-500/10 text-blue-400"
                        : "border-[#fcee21]/20 bg-[#fcee21]/10 text-[#fcee21]"
                    }`}>
                      {u.role === "validator" ? <ScanLine className="h-2.5 w-2.5" /> : <BarChart2 className="h-2.5 w-2.5" />}
                      {rl(u.role as TabRole)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ScanLine, LogOut, Loader2, Building2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function ValidatorLayout({ children }: { children: React.ReactNode }) {
  const { user, canValidate, loading, logout, klubbUser, assignedOrgId } = useAuth();
  const router = useRouter();
  const [organizerName, setOrganizerName] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!user || !canValidate)) router.push("/login");
  }, [user, canValidate, loading, router]);

  // Fetch the assigned organizer's display name
  useEffect(() => {
    if (!assignedOrgId) return;
    getDoc(doc(db, "users", assignedOrgId))
      .then((snap) => {
        if (snap.exists()) {
          setOrganizerName(snap.data().displayName || snap.data().email || null);
        }
      })
      .catch(() => {/* silent */});
  }, [assignedOrgId]);

  if (loading || !user || !canValidate) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  const displayName = klubbUser?.displayName || user.email?.split("@")[0];

  return (
    <div className="min-h-screen bg-black flex flex-col">

      {/* ── Top bar ──────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-black border-b border-white/[0.06]">
        <div className="flex items-center justify-between px-5 py-3">

          {/* Left: logo + app tag */}
          <div className="flex items-center gap-3">
            <div className="relative w-20 h-7 bg-black">
              <Image src="/klubb-logo.jpg" alt="KLUBB" fill className="object-contain" />
            </div>
            <span className="text-[9px] font-black uppercase tracking-[0.25em] text-white/25 border-l border-white/10 pl-3">
              Validator
            </span>
          </div>

          {/* Right: organizer badge + name + logout */}
          <div className="flex items-center gap-3">
            {organizerName && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-[#fcee21]/25 bg-[#fcee21]/5 px-3 py-1">
                <Building2 className="h-3 w-3 text-[#fcee21]/60 shrink-0" />
                <span className="text-[9px] font-black uppercase tracking-[0.15em] text-[#fcee21]/70 max-w-[120px] truncate">
                  {organizerName}
                </span>
              </div>
            )}
            <span className="hidden sm:block text-[10px] text-white/30 font-bold truncate max-w-[100px]">
              {displayName}
            </span>
            <button
              onClick={() => logout().then(() => router.push("/login"))}
              className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-white/25 hover:text-red-400 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>
        </div>

        {/* Mobile: organizer strip */}
        {organizerName && (
          <div className="sm:hidden flex items-center gap-1.5 px-5 pb-2.5">
            <Building2 className="h-3 w-3 text-[#fcee21]/50 shrink-0" />
            <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#fcee21]/60 truncate">
              {organizerName}
            </span>
          </div>
        )}
      </header>

      {/* Watermark */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center opacity-[0.018]">
        <ScanLine className="h-96 w-96" />
      </div>

      {/* Main */}
      <main className="flex-1 pt-16 flex items-start justify-center p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}

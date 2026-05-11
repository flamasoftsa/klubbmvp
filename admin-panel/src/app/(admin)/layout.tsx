"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Shield,
  LayoutDashboard,
  Calendar,
  ShoppingBag,
  Loader2,
  ExternalLink,
  ChevronRight,
  LogOut,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const sidebarLinks = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard, exact: true },
  { href: "/events", label: "Eventos", icon: Calendar, exact: false },
  { href: "/orders", label: "Ventas", icon: ShoppingBag, exact: false },
  { href: "/users", label: "Usuarios", icon: Users, exact: false },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading, logout, klubbUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) {
      if (!user || !isAdmin) router.push("/login");
    }
  }, [user, isAdmin, loading, router]);

  if (loading || !user || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-black">

      {/* ── Sidebar (desktop) ───────────────────────────────── */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-white/[0.06] bg-black fixed top-0 bottom-0 left-0 z-40">

        {/* Brand row */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/[0.06]">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#fcee21]">
            <Shield className="h-3.5 w-3.5 text-black" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Panel Admin</p>
            <p className="text-[9px] text-white/30 tracking-wider mt-0.5">KLUBB</p>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex flex-col gap-0.5 p-3 flex-1">
          {sidebarLinks.map(({ href, label, icon: Icon, exact }) => {
            const active = exact
              ? pathname === href
              : pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.15em] transition-all duration-200",
                  active
                    ? "bg-[#fcee21]/10 text-[#fcee21]"
                    : "text-white/40 hover:text-white hover:bg-white/5"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {label}
                {active && <ChevronRight className="h-3 w-3 ml-auto text-[#fcee21]/50" />}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-3 border-t border-white/[0.06] space-y-1">
          <div className="px-3 py-2">
            <p className="text-[9px] font-bold uppercase tracking-widest text-white/20">Conectado como</p>
            <p className="text-[10px] font-bold text-white/50 truncate mt-0.5">
              {klubbUser?.displayName || user.email?.split("@")[0]}
            </p>
          </div>

          <a
            href={process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.15em] text-white/30 hover:text-white hover:bg-white/5 transition-all"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ver sitio público
          </a>

          <button
            onClick={() => logout().then(() => router.push("/login"))}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.15em] text-white/30 hover:text-red-400 hover:bg-red-500/5 transition-all"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>

          <div className="px-3 pb-2 pt-1">
            <div className="relative w-24 h-8 bg-black">
              <Image src="/klubb-logo.jpg" alt="KLUBB" fill className="object-contain" />
            </div>
          </div>
        </div>
      </aside>

      {/* ── Mobile top bar ────────────────────────────────────── */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-black border-b border-white/[0.06] px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#fcee21]">
            <Shield className="h-3 w-3 text-black" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Admin</span>
        </div>
        <div className="flex items-center gap-4">
          {sidebarLinks.map(({ href, label, exact }) => {
            const active = exact
              ? pathname === href
              : pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "text-[10px] font-bold uppercase tracking-[0.15em] pb-0.5 transition-colors",
                  active
                    ? "text-[#fcee21] border-b border-[#fcee21]"
                    : "text-white/40 hover:text-white"
                )}
              >
                {label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────── */}
      <div className="flex-1 md:ml-60 overflow-auto">
        <div className="pt-12 md:pt-0 p-6 md:p-10 max-w-6xl mx-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

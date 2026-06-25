"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Menu, X, User, LogOut, Ticket, BarChart2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const { user, klubbUser, logout, loading, isAdmin } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
  };

  const navLinks = [
    { href: "/", label: "Eventos" },
    { href: "/faq", label: "FAQs" },
    { href: "/contact", label: "Trabaja con nosotros" },
  ];

  return (
    <nav
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
        scrolled
          ? "bg-black/95 backdrop-blur-md border-b border-white/5 py-3"
          : "bg-transparent py-5"
      )}
    >
      <div className="mx-auto max-w-7xl flex items-center justify-between px-6">

        {/* Left: nav links */}
        <div className="hidden md:flex items-center gap-10 flex-1">
          {navLinks.slice(0, 2).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "relative group text-[10px] font-bold tracking-[0.2em] uppercase transition-colors duration-500",
                pathname === link.href
                  ? "text-[#fcee21]"
                  : "text-white/60 hover:text-[#fcee21]"
              )}
            >
              {link.label}
              <span className="absolute -bottom-1 left-1/2 w-0 h-[2px] bg-[#fcee21] transition-all duration-500 group-hover:w-full group-hover:left-0" />
            </Link>
          ))}
        </div>

        {/* Center: Logo image */}
        <Link href="/" className="mx-auto">
          <div className="relative w-28 h-11 md:w-36 md:h-14 bg-black overflow-hidden">
            <Image
              src="/klubb-logo.jpg"
              alt="KLUBB"
              fill
              className="object-contain"
              priority
            />
          </div>
        </Link>

        {/* Right: remaining links + auth */}
        <div className="hidden md:flex items-center gap-8 flex-1 justify-end">
          {navLinks.slice(2).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "relative group text-[10px] font-bold tracking-[0.2em] uppercase transition-colors duration-500",
                pathname === link.href
                  ? "text-[#fcee21]"
                  : "text-white/60 hover:text-[#fcee21]"
              )}
            >
              {link.label}
              <span className="absolute -bottom-1 left-1/2 w-0 h-[2px] bg-[#fcee21] transition-all duration-500 group-hover:w-full group-hover:left-0" />
            </Link>
          ))}

          {!loading && (
            <>
              {user ? (
                <div className="flex items-center gap-4">
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.15em] uppercase text-white/60 hover:text-[#fcee21] transition-colors"
                  >
                    <Ticket className="h-3.5 w-3.5" />
                    Mis Tickets
                  </Link>
                  {klubbUser?.role === "organizer" && (
                    <a
                      href={process.env.NEXT_PUBLIC_ORGANIZER_PANEL_URL || "http://localhost:3002"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.15em] uppercase text-white/60 hover:text-[#fcee21] transition-colors"
                    >
                      <BarChart2 className="h-3.5 w-3.5" />
                      Mi Panel
                    </a>
                  )}
                  {isAdmin && (
                    <a
                      href={process.env.NEXT_PUBLIC_ADMIN_PANEL_URL || "http://localhost:3001"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.15em] uppercase text-white/60 hover:text-[#fcee21] transition-colors"
                    >
                      <BarChart2 className="h-3.5 w-3.5" />
                      Admin
                    </a>
                  )}
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-white/40">
                    <User className="h-3.5 w-3.5" />
                    <span className="max-w-[80px] truncate">
                      {klubbUser?.displayName || user.email?.split("@")[0]}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="text-white/30 hover:text-white transition-colors"
                    aria-label="Cerrar sesión"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth/login"
                  className="text-[10px] font-bold tracking-[0.2em] uppercase text-white/60 hover:text-[#fcee21] transition-colors border-b border-white/20 hover:border-[#fcee21] pb-0.5"
                >
                  Iniciar Sesión
                </Link>
              )}
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden text-white/60 hover:text-white transition-colors"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t border-white/5 bg-black/95 backdrop-blur-md px-6 pb-8 md:hidden">
          <div className="flex flex-col gap-1 pt-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-3 text-xs font-bold uppercase tracking-[0.2em] text-white/60 hover:text-[#fcee21] transition-colors border-b border-white/5"
              >
                {link.label}
              </Link>
            ))}

            {!loading && (
              <div className="mt-4 pt-4">
                {user ? (
                  <div className="flex flex-col gap-3">
                    <Link
                      href="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 py-2 text-xs font-bold uppercase tracking-widest text-white/60 hover:text-[#fcee21] transition-colors"
                    >
                      <Ticket className="h-4 w-4" />
                      Mis Tickets
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 py-2 text-xs font-bold uppercase tracking-widest text-white/40 hover:text-white transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Cerrar Sesión
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <Link
                      href="/auth/login"
                      onClick={() => setMenuOpen(false)}
                      className="py-3 text-center text-xs font-bold uppercase tracking-[0.2em] bg-[#fcee21] text-black rounded-full hover:bg-white transition-colors"
                    >
                      Iniciar Sesión
                    </Link>
                    <Link
                      href="/auth/register"
                      onClick={() => setMenuOpen(false)}
                      className="py-3 text-center text-xs font-bold uppercase tracking-[0.2em] border border-white/10 text-white/60 rounded-full hover:border-[#fcee21] hover:text-[#fcee21] transition-colors"
                    >
                      Registrarse
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

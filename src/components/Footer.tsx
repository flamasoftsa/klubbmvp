import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Instagram, Twitter, Facebook } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-black text-white/50 pt-24 pb-12 border-t border-white/5 relative overflow-hidden">
      {/* Yellow radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(252,238,33,0.04),transparent_70%)] pointer-events-none" />

      <div className="mx-auto max-w-7xl px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-16 md:gap-8 mb-20">
          {/* Brand */}
          <div className="md:col-span-4">
            <Link href="/" className="block w-36 h-14 relative bg-black mb-4">
              <Image
                src="/klubb-logo.jpg"
                alt="KLUBB"
                fill
                className="object-contain mix-blend-screen"
              />
            </Link>
            <p className="text-xs font-medium tracking-wide max-w-xs leading-relaxed text-white/35 mt-4">
              El destino principal para eventos exclusivos y experiencias inigualables en la vida nocturna.
            </p>
          </div>

          {/* Directorio */}
          <div className="md:col-span-2 md:col-start-7">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-white mb-5">
              Directorio
            </h4>
            <ul className="space-y-3 text-xs font-medium">
              <li>
                <Link href="/" className="hover:text-[#fcee21] transition-colors">
                  Eventos
                </Link>
              </li>
              <li>
                <a href="mailto:hola@klubb.ec" className="hover:text-[#fcee21] transition-colors">
                  Contacto
                </a>
              </li>
              <li>
                <Link href="/faq" className="hover:text-[#fcee21] transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div className="md:col-span-2">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-white mb-5">
              Legal
            </h4>
            <ul className="space-y-3 text-xs font-medium">
              <li>
                <Link href="#" className="hover:text-[#fcee21] transition-colors">
                  Términos
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-[#fcee21] transition-colors">
                  Privacidad
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-[#fcee21] transition-colors">
                  Cookies
                </Link>
              </li>
            </ul>
          </div>

          {/* Social */}
          <div className="md:col-span-2">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-white mb-5">
              Social
            </h4>
            <div className="flex gap-4">
              <a href="#" className="hover:text-[#fcee21] hover:scale-110 transition-all">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="#" className="hover:text-[#fcee21] hover:scale-110 transition-all">
                <Twitter className="w-4 h-4" />
              </a>
              <a href="#" className="hover:text-[#fcee21] hover:scale-110 transition-all">
                <Facebook className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-white/5 text-[10px] font-bold uppercase tracking-[0.2em] gap-4">
          <p>&copy; {new Date().getFullYear()} KLUBB. Todos los derechos reservados.</p>
          <p>
            Hecho en{" "}
            <span className="text-[#fcee21]">Ecuador 🇪🇨</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppFAB from "@/components/WhatsAppFAB";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  title: {
    default: "Klubb — Tickets para eventos en Ecuador",
    template: "%s | Klubb",
  },
  description:
    "Compra y vende tickets para los mejores eventos en Ecuador. Conciertos, festivales, fiestas y más.",
  keywords: ["tickets", "eventos", "ecuador", "conciertos", "festivales"],
  openGraph: {
    type: "website",
    locale: "es_EC",
    siteName: "Klubb",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className={`${montserrat.variable} font-sans min-h-screen bg-black text-white`}>
        <AuthProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
          <WhatsAppFAB />
        </AuthProvider>
      </body>
    </html>
  );
}

"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Ticket,
  Loader2,
  AlertCircle,
  QrCode,
  Download,
  Calendar,
  MapPin,
  CheckCircle,
  XCircle,
} from "lucide-react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getUserTickets, formatEventDate, formatPrice } from "@/lib/firestore";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import type { Ticket as TicketType } from "@/types";

function QRCanvas({ data }: { data: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, data, {
        width: 180,
        margin: 2,
        color: {
          dark: "#ffffff",
          light: "#141414",
        },
      }).catch(console.error);
    }
  }, [data]);

  return <canvas ref={canvasRef} className="rounded-lg" />;
}

function TicketCard({ ticket }: { ticket: TicketType }) {
  const [showQR, setShowQR] = useState(false);
  const [downloadingPDF, setDownloadingPDF] = useState(false);

  const handleDownloadPDF = async () => {
    setDownloadingPDF(true);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("No autenticado.");

      const res = await fetch("/api/generate-ticket-pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ ticketId: ticket.id }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Error al generar el PDF.");
      const { pdfBase64, filename } = result;

      // Decode base64 and trigger download
      const byteChars = atob(pdfBase64);
      const byteNumbers = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNumbers[i] = byteChars.charCodeAt(i);
      }
      const blob = new Blob([new Uint8Array(byteNumbers)], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error generating PDF:", err);
    } finally {
      setDownloadingPDF(false);
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        {/* Left: ticket info */}
        <div className="flex-1 p-5">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-white text-lg leading-tight">
                {ticket.eventName || "Evento"}
              </h3>
              <p className="text-sm text-violet-400 font-medium mt-0.5">
                {ticket.ticketType?.name}
              </p>
            </div>
            <Badge variant={ticket.used ? "secondary" : "success"}>
              {ticket.used ? (
                <span className="flex items-center gap-1">
                  <XCircle className="h-3 w-3" /> Usado
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" /> Válido
                </span>
              )}
            </Badge>
          </div>

          <div className="flex flex-col gap-1.5 text-sm text-white/50 mb-4">
            {ticket.eventDate && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-violet-500" />
                <span>{formatEventDate(ticket.eventDate)}</span>
              </div>
            )}
            {ticket.eventVenue && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-violet-500" />
                <span>{ticket.eventVenue}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowQR((v) => !v)}
              className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5 transition-colors"
            >
              <QrCode className="h-3.5 w-3.5" />
              {showQR ? "Ocultar QR" : "Ver QR"}
            </button>
            <button
              onClick={handleDownloadPDF}
              disabled={downloadingPDF}
              className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5 transition-colors disabled:opacity-50"
            >
              {downloadingPDF ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Descargar PDF
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-xs text-white/30">
              Orden #{ticket.orderId?.slice(-8)}
            </span>
            <span className="text-sm font-semibold text-white">
              {ticket.price === 0 ? "Gratis" : formatPrice(ticket.price)}
            </span>
          </div>
        </div>

        {/* Right: QR code */}
        {showQR && (
          <div className="flex flex-col items-center justify-center border-t border-white/10 p-5 sm:border-l sm:border-t-0">
            <p className="mb-3 text-xs text-white/40">Código QR</p>
            <QRCanvas data={ticket.signature} />
            <p className="mt-2 text-xs text-white/30 text-center max-w-[180px] break-all">
              ID: {ticket.id}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth/login?redirect=/dashboard");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    getUserTickets(user.uid)
      .then(setTickets)
      .catch(() => setError("Error al cargar tus tickets."))
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading || (!user && !authLoading)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
      </div>
    );
  }

  const upcomingTickets = tickets.filter((t) => !t.used);
  const usedTickets = tickets.filter((t) => t.used);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Mis Tickets</h1>
          <p className="mt-1 text-sm text-white/50">
            {tickets.length} ticket{tickets.length !== 1 ? "s" : ""} en total
          </p>
        </div>
        <Link href="/">
          <Button variant="outline" size="sm">
            Ver eventos
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
        </div>
      ) : error ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
          <AlertCircle className="h-10 w-10 text-red-400" />
          <p className="text-white/60">{error}</p>
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
          <Ticket className="h-16 w-16 text-white/10" />
          <div>
            <p className="text-lg font-semibold text-white/60">
              Aún no tienes tickets
            </p>
            <p className="mt-1 text-sm text-white/40">
              Explora los eventos disponibles y compra tu primer ticket.
            </p>
          </div>
          <Link href="/">
            <Button>Explorar eventos</Button>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {upcomingTickets.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-white/40">
                Válidos ({upcomingTickets.length})
              </h2>
              <div className="flex flex-col gap-4">
                {upcomingTickets.map((t) => (
                  <TicketCard key={t.id} ticket={t} />
                ))}
              </div>
            </section>
          )}

          {usedTickets.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-white/40">
                Usados ({usedTickets.length})
              </h2>
              <div className="flex flex-col gap-4 opacity-60">
                {usedTickets.map((t) => (
                  <TicketCard key={t.id} ticket={t} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

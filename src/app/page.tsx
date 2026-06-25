"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { Search, Loader2, Slash, ArrowRight, ArrowLeft, ChevronRight } from "lucide-react";
import EventCard from "@/components/EventCard";
import { getEvents, formatEventDate } from "@/lib/firestore";
import type { KlubbEvent } from "@/types";

// ── Carousel ────────────────────────────────────────────────────────────────
function HeroCarousel({ events }: { events: KlubbEvent[] }) {
  const [current, setCurrent] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const eventsWithImage = events.filter((e) => e.imageUrl);

  const startAuto = () => {
    intervalRef.current = setInterval(() => {
      setCurrent((c) => (c + 1) % (eventsWithImage.length || 1));
    }, 4000);
  };

  useEffect(() => {
    if (eventsWithImage.length > 1) startAuto();
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventsWithImage.length]);

  const goTo = (idx: number) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setCurrent(idx);
    startAuto();
  };

  if (eventsWithImage.length === 0) {
    return (
      <section className="relative h-screen flex items-center justify-center bg-black overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[50vw] h-[50vw] bg-[#fcee21] rounded-full blur-[300px] opacity-[0.06]" />
        </div>
        <div className="text-center z-10">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-white/20">
            Próximos eventos disponibles pronto
          </p>
        </div>
      </section>
    );
  }

  const slide = eventsWithImage[current];

  return (
    <section className="relative h-screen overflow-hidden">
      {/* Slides */}
      {eventsWithImage.map((ev, idx) => (
        <div
          key={ev.id}
          className={`absolute inset-0 transition-opacity duration-1000 ${idx === current ? "opacity-100" : "opacity-0"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ev.imageUrl!}
            alt={ev.name}
            className="w-full h-full object-cover"
          />
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/20" />
        </div>
      ))}

      {/* Bottom info */}
      <div className="absolute bottom-0 left-0 right-0 z-10 px-6 pb-16 md:px-12 max-w-7xl mx-auto w-full">
        <Link href={`/events/${slide.id}`} className="group block">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#fcee21] mb-2">
            {formatEventDate(slide.date)}
          </p>
          <h2 className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tighter uppercase leading-[0.85] text-white group-hover:text-[#fcee21] transition-colors duration-500 mb-3">
            {slide.name}
          </h2>
          <p className="text-xs font-bold uppercase tracking-widest text-white/50 mb-8">
            {slide.venue}
          </p>
          <span className="inline-flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] text-black bg-[#fcee21] px-6 py-3 rounded-full group-hover:bg-white transition-colors duration-300">
            Ver Evento <ChevronRight className="w-3 h-3" />
          </span>
        </Link>
      </div>

      {/* Slide indicators */}
      {eventsWithImage.length > 1 && (
        <div className="absolute bottom-6 right-6 z-10 flex items-center gap-2">
          {eventsWithImage.map((_, idx) => (
            <button
              key={idx}
              onClick={() => goTo(idx)}
              className={`h-1 rounded-full transition-all duration-500 ${
                idx === current ? "w-8 bg-[#fcee21]" : "w-2 bg-white/30"
              }`}
            />
          ))}
        </div>
      )}

      {/* Arrow controls */}
      {eventsWithImage.length > 1 && (
        <>
          <button
            onClick={() => goTo((current - 1 + eventsWithImage.length) % eventsWithImage.length)}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/30 text-white hover:border-[#fcee21] hover:text-[#fcee21] transition-all backdrop-blur-sm"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => goTo((current + 1) % eventsWithImage.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/30 text-white hover:border-[#fcee21] hover:text-[#fcee21] transition-all backdrop-blur-sm"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </>
      )}
    </section>
  );
}

// ── Home ─────────────────────────────────────────────────────────────────────
export default function HomePage() {
  const [events, setEvents] = useState<KlubbEvent[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCity, setSelectedCity] = useState("Todos");
  const [displayLimit, setDisplayLimit] = useState(6);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getEvents()
      .then((data) => {
        setEvents(data);
      })
      .catch(() => setError("Error al cargar los eventos."))
      .finally(() => setLoading(false));
  }, []);

  // Extract unique cities from venue names
  const cities = ["Todos", ...Array.from(new Set(
    events.map((e) => {
      // Try to extract city: last part after comma, or full venue if no comma
      const parts = e.venue.split(",");
      return parts[parts.length - 1].trim();
    })
  )).filter(Boolean).sort()];

  const filtered = useMemo(() => {
    let result = events;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((e) => e.name.toLowerCase().includes(q));
    }
    if (selectedCity !== "Todos") {
      result = result.filter((e) => e.venue.toLowerCase().includes(selectedCity.toLowerCase()));
    }
    return result;
  }, [search, selectedCity, events]);

  const displayedEvents = filtered.slice(0, displayLimit);
  const hasMore = displayLimit < filtered.length;

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">

      {/* ── Carousel Hero ─────────────────────────────────────────── */}
      {!loading && <HeroCarousel events={events} />}
      {loading && (
        <section className="relative h-screen flex items-center justify-center bg-black">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-6 w-6 animate-spin text-[#fcee21]" />
          </div>
        </section>
      )}

      {/* ── Directorio ────────────────────────────────────────────── */}
      <section className="py-16 px-6 max-w-screen-xl mx-auto">

        {/* Section header */}
        <div className="mb-10 flex items-center gap-4">
          <span className="text-[10px] font-black text-[#fcee21] uppercase tracking-widest">
            01 // Directorio
          </span>
          <div className="flex-1 border-t border-white/5" />
        </div>

        {/* Filters: search + city */}
        <div className="sticky top-14 z-30 mb-12 py-4 bg-black/90 backdrop-blur-xl border-b border-white/5">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
            {/* Search by name */}
            <div className="flex items-center gap-3 border-b-2 border-white/15 focus-within:border-[#fcee21] transition-colors py-2 flex-1 max-w-xs group">
              <Search className="w-4 h-4 text-white/30 group-focus-within:text-[#fcee21] transition-colors shrink-0" />
              <input
                type="text"
                placeholder="Buscar evento..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setDisplayLimit(6);
                }}
                className="bg-transparent border-none outline-none text-white placeholder-white/30 text-xs font-semibold tracking-[0.15em] uppercase flex-grow"
              />
            </div>

            {/* City filter pills */}
            {cities.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {cities.map((city) => (
                  <button
                    key={city}
                    onClick={() => {
                      setSelectedCity(city);
                      setDisplayLimit(6);
                    }}
                    className={`text-[10px] font-bold uppercase tracking-[0.15em] px-4 py-2 rounded-full border transition-all duration-300 ${
                      selectedCity === city
                        ? "bg-[#fcee21] text-black border-[#fcee21]"
                        : "text-white/50 border-white/10 hover:border-[#fcee21] hover:text-[#fcee21]"
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Events grid */}
        {loading ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#fcee21]" />
          </div>
        ) : error ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-32 border border-white/5 rounded-3xl bg-white/[0.02]">
            <Slash className="w-8 h-8 text-white/20 mx-auto mb-6 rotate-12" />
            <p className="text-white/40 text-xs font-bold uppercase tracking-widest">
              {search || selectedCity !== "Todos"
                ? "Sin resultados para los filtros aplicados."
                : "No hay eventos publicados aún."}
            </p>
            {(search || selectedCity !== "Todos") && (
              <button
                onClick={() => { setSearch(""); setSelectedCity("Todos"); }}
                className="mt-8 text-[#fcee21] text-[10px] font-bold uppercase tracking-widest hover:text-white transition-colors border-b border-[#fcee21]/50 pb-1"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-16">
              {displayedEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {hasMore && (
              <div className="mt-24 text-center border-t border-white/5 pt-12">
                <button
                  onClick={() => setDisplayLimit((prev) => prev + 6)}
                  className="inline-flex items-center gap-4 text-xs font-bold uppercase tracking-[0.2em] text-white/50 hover:text-[#fcee21] transition-colors group bg-white/5 px-8 py-4 rounded-full border border-white/10 hover:border-[#fcee21]/50"
                >
                  Cargar Más
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform duration-500" />
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

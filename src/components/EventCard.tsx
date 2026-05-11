import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { KlubbEvent } from "@/types";
import { formatEventDate, formatPrice } from "@/lib/firestore";

interface EventCardProps {
  event: KlubbEvent;
}

export default function EventCard({ event }: EventCardProps) {
  const minPrice = event.ticketTypes.length
    ? Math.min(...event.ticketTypes.map((t) => t.price))
    : 0;
  const maxPrice = event.ticketTypes.length
    ? Math.max(...event.ticketTypes.map((t) => t.price))
    : 0;

  const isFree = minPrice === 0 && maxPrice === 0;
  const priceLabel = isFree
    ? "Gratis"
    : minPrice === maxPrice
    ? formatPrice(minPrice)
    : `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`;

  return (
    <Link href={`/events/${event.id}`} className="group relative block cursor-pointer">
      {/* Image container */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-black border-2 border-white/5 group-hover:border-[#fcee21]/60 transition-all duration-700 shadow-2xl group-hover:shadow-[0_0_50px_-15px_rgba(252,238,33,0.3)]">
        {event.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.imageUrl}
            alt={event.name}
            className="w-full h-full object-cover transition-all duration-[1.5s] ease-[cubic-bezier(0.16,1,0.3,1)] grayscale opacity-70 group-hover:grayscale-0 group-hover:scale-105 group-hover:opacity-100"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-white/5">
            <div className="text-6xl opacity-10">▶</div>
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent group-hover:via-transparent transition-colors duration-700" />

        {/* Age limit badge */}
        {event.ageLimit > 0 && (
          <div className="absolute top-5 left-5 opacity-0 group-hover:opacity-100 translate-y-[-8px] group-hover:translate-y-0 transition-all duration-500">
            <span className="inline-flex items-center px-3 py-1 text-[8px] font-black uppercase tracking-widest text-black bg-[#fcee21] rounded-full">
              +{event.ageLimit}
            </span>
          </div>
        )}

        {/* Info overlaid at bottom */}
        <div className="absolute bottom-5 left-5 right-5 flex flex-col gap-3 translate-y-3 group-hover:translate-y-0 transition-transform duration-700">
          <div className="flex justify-between items-end border-b border-white/20 pb-3 group-hover:border-[#fcee21]/40 transition-colors duration-500">
            <h3 className="text-xl font-black uppercase tracking-tighter leading-none text-white group-hover:text-[#fcee21] transition-colors duration-500 line-clamp-2">
              {event.name}
            </h3>
            <ArrowUpRight className="w-5 h-5 text-white/40 group-hover:text-[#fcee21] opacity-0 group-hover:opacity-100 transition-all duration-500 shrink-0 ml-2" />
          </div>

          <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-white/60">
            <div className="flex flex-col gap-0.5">
              <span className="text-[#fcee21]">{formatEventDate(event.date)}</span>
              <span className="text-white/40 line-clamp-1">{event.venue}</span>
            </div>
            <span
              className={`text-sm font-black px-3 py-1.5 rounded-full transition-colors duration-500 ${
                isFree
                  ? "text-black bg-[#fcee21] group-hover:bg-white"
                  : "text-white bg-white/10 group-hover:bg-[#fcee21] group-hover:text-black"
              }`}
            >
              {priceLabel}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

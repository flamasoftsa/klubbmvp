"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, AlertCircle, Save, Eye, EyeOff, CheckCircle2, Upload, X, ChevronDown } from "lucide-react";
import { createEvent, updateEvent } from "@/lib/firestore";
import { useAuth } from "@/context/AuthContext";
import { Timestamp, collection, query, where, getDocs } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage, db } from "@/lib/firebase";
import type { KlubbEvent, TicketType } from "@/types";

interface OrganizerOption {
  uid: string;
  displayName: string;
  email: string;
}

interface EventFormProps {
  initial?: KlubbEvent;
  mode: "create" | "edit";
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function toDatetimeLocal(ts: Timestamp): string {
  const d = ts.toDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function FieldLabel({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex items-center justify-between mb-1.5">
      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">
        {children}
      </label>
      {hint && <span className="text-[10px] text-white/20">{hint}</span>}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors";

const textareaCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#fcee21] transition-colors resize-none";

function Section({ title, index, children }: { title: string; index: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-white/[0.06]">
        <span className="text-[10px] font-black text-[#fcee21] tracking-widest">{index}</span>
        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white">{title}</h3>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

export default function EventForm({ initial, mode }: EventFormProps) {
  const router = useRouter();
  const { user } = useAuth();

  const [name, setName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [longDescription, setLongDescription] = useState(initial?.longDescription || "");
  const [venue, setVenue] = useState(initial?.venue || "");
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl || "");
  const [dateStr, setDateStr] = useState(initial ? toDatetimeLocal(initial.date) : "");
  const [capacity, setCapacity] = useState(String(initial?.capacity || 0));
  const [ageLimit, setAgeLimit] = useState(String(initial?.ageLimit || 0));
  const [published, setPublished] = useState(initial?.published || false);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>(initial?.ticketTypes || []);
  const [organizerId, setOrganizerId] = useState(initial?.organizerId || "");
  const [organizers, setOrganizers] = useState<OrganizerOption[]>([]);
  const [loadingOrganizers, setLoadingOrganizers] = useState(true);

  useEffect(() => {
    const fetchOrganizers = async () => {
      try {
        const q = query(collection(db, "users"), where("role", "==", "organizer"));
        const snap = await getDocs(q);
        const list = snap.docs.map((d) => ({
          uid: d.id,
          displayName: d.data().displayName || d.data().email || d.id,
          email: d.data().email || "",
        }));
        setOrganizers(list);
      } finally {
        setLoadingOrganizers(false);
      }
    };
    fetchOrganizers();
  }, []);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>(initial?.imageUrl || "");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    // Clear URL field if file is picked
    setImageUrl("");
  };

  const uploadImageIfNeeded = async (): Promise<string> => {
    if (imageFile) {
      setUploadingImage(true);
      try {
        const ext = imageFile.name.split(".").pop() || "jpg";
        const storageRef = ref(storage, `events/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`);
        await uploadBytes(storageRef, imageFile);
        const url = await getDownloadURL(storageRef);
        return url;
      } finally {
        setUploadingImage(false);
      }
    }
    return imageUrl.trim();
  };

  const addTicketType = () => {
    setTicketTypes((prev) => [
      ...prev,
      { id: generateId(), name: "", price: 0, description: "", capacity: 0 },
    ]);
  };

  const removeTicketType = (id: string) =>
    setTicketTypes((prev) => prev.filter((t) => t.id !== id));

  const updateTicketType = (id: string, field: keyof TicketType, value: string | number) =>
    setTicketTypes((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: value } : t))
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!name.trim()) { setError("El nombre del evento es obligatorio."); return; }
    if (!venue.trim()) { setError("El lugar del evento es obligatorio."); return; }
    if (!dateStr) { setError("La fecha y hora son obligatorias."); return; }

    setSaving(true);
    setError(null);

    try {
      const finalImageUrl = await uploadImageIfNeeded();

      const eventData: Omit<KlubbEvent, "id" | "createdAt"> = {
        name: name.trim(),
        description: description.trim(),
        longDescription: longDescription.trim() || undefined,
        venue: venue.trim(),
        imageUrl: finalImageUrl,
        date: Timestamp.fromDate(new Date(dateStr)),
        capacity: parseInt(capacity) || 0,
        ageLimit: parseInt(ageLimit) || 0,
        published,
        ticketTypes,
        organizerId: organizerId || user.uid,
      };

      if (mode === "create") {
        await createEvent(eventData);
      } else if (initial?.id) {
        await updateEvent(initial.id, eventData);
      }

      setSaved(true);
      setTimeout(() => router.push("/events"), 1200);
    } catch (err) {
      console.error(err);
      setError("No se pudo guardar el evento. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-3xl">

      {error && (
        <div className="flex items-center gap-3 rounded-2xl bg-red-500/10 border border-red-500/20 px-5 py-4 text-sm text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
      {saved && (
        <div className="flex items-center gap-3 rounded-2xl bg-green-500/10 border border-green-500/20 px-5 py-4 text-sm text-green-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {mode === "create" ? "Evento creado exitosamente." : "Cambios guardados."} Redirigiendo...
        </div>
      )}

      {/* ── 01 Información básica ─────────────────────────── */}
      <Section title="Información básica" index="01">
        <div className="flex flex-col gap-5">

          {/* Organizer selector */}
          <div>
            <FieldLabel hint="Requerido">Organizador *</FieldLabel>
            {loadingOrganizers ? (
              <div className="flex items-center gap-2 h-12 px-4 rounded-xl border border-white/10 bg-white/[0.04]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-white/30" />
                <span className="text-sm text-white/30">Cargando organizadores…</span>
              </div>
            ) : organizers.length === 0 ? (
              <div className="flex items-center gap-2 h-12 px-4 rounded-xl border border-yellow-500/20 bg-yellow-500/5 text-xs text-yellow-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                No hay organizadores creados. Ve a Usuarios → Crear organizador primero.
              </div>
            ) : (
              <div className="relative">
                <select
                  value={organizerId}
                  onChange={(e) => setOrganizerId(e.target.value)}
                  required
                  className="w-full appearance-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 pr-10 text-sm text-white focus:outline-none focus:border-[#fcee21] transition-colors"
                >
                  <option value="" disabled className="bg-black text-white/40">
                    Selecciona un organizador…
                  </option>
                  {organizers.map((o) => (
                    <option key={o.uid} value={o.uid} className="bg-black text-white">
                      {o.displayName} — {o.email}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30" />
              </div>
            )}
          </div>

          <div>
            <FieldLabel>Nombre del evento *</FieldLabel>
            <input
              type="text"
              placeholder="Ej: Festival de Verano 2025"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className={inputCls}
            />
          </div>

          <div>
            <FieldLabel hint="Frase corta · aparece destacada en el evento">Descripción corta</FieldLabel>
            <textarea
              placeholder="Describe brevemente la experiencia que vivirán los asistentes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className={textareaCls}
            />
          </div>

          <div>
            <FieldLabel hint="Texto completo · aparece debajo de la descripción corta">Información del evento</FieldLabel>
            <textarea
              placeholder="Horarios, lineup, dress code, política de reembolso, indicaciones especiales..."
              value={longDescription}
              onChange={(e) => setLongDescription(e.target.value)}
              rows={6}
              className={textareaCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <FieldLabel>Lugar / Ciudad *</FieldLabel>
              <input
                type="text"
                placeholder="Ej: Centro de Arte, Quito"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                required
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel hint="JPG, PNG, WebP · máx. 10 MB">Imagen del evento</FieldLabel>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {imagePreview ? (
                <div className="relative w-full max-w-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="Vista previa" className="w-full aspect-[4/5] object-cover rounded-xl border border-white/10" />
                  <button
                    type="button"
                    onClick={() => { setImageFile(null); setImagePreview(""); setImageUrl(""); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                    className="absolute top-2 right-2 h-7 w-7 flex items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-500/80 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 w-full text-center text-[10px] font-bold uppercase tracking-[0.15em] text-white/30 hover:text-[#fcee21] transition-colors"
                  >
                    Cambiar imagen
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-video max-w-xs flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-white/10 hover:border-[#fcee21]/40 transition-colors group"
                >
                  <Upload className="h-6 w-6 text-white/20 group-hover:text-[#fcee21]/60 transition-colors" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/20 group-hover:text-white/40 transition-colors">
                    Seleccionar imagen
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </Section>

      {/* ── 02 Fecha y detalles ───────────────────────────── */}
      <Section title="Fecha y detalles" index="02">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <FieldLabel>Fecha y hora *</FieldLabel>
            <input
              type="datetime-local"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              required
              className={`${inputCls} [color-scheme:dark]`}
            />
          </div>
          <div>
            <FieldLabel hint="0 = ilimitado">Aforo máximo</FieldLabel>
            <input
              type="number"
              min="0"
              placeholder="Ej: 500"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <FieldLabel hint="0 = sin restricción">Edad mínima</FieldLabel>
            <input
              type="number"
              min="0"
              max="21"
              placeholder="Ej: 18"
              value={ageLimit}
              onChange={(e) => setAgeLimit(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </Section>

      {/* ── 03 Tipos de entrada ──────────────────────────── */}
      <Section title="Tipos de entrada" index="03">
        {ticketTypes.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center">
              <Plus className="h-5 w-5 text-white/20" />
            </div>
            <div>
              <p className="text-sm font-bold text-white/40">Sin tipos de entrada</p>
              <p className="text-xs text-white/20 mt-1">
                Agrega al menos un tipo para poder vender tickets.
              </p>
            </div>
            <button
              type="button"
              onClick={addTicketType}
              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-black bg-[#fcee21] px-5 py-2.5 rounded-full hover:bg-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar tipo de entrada
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {ticketTypes.map((tt, index) => (
              <div
                key={tt.id}
                className="relative rounded-xl border border-white/[0.08] bg-white/[0.03] p-5"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fcee21]">
                    Entrada #{index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeTicketType(tt.id)}
                    className="text-white/20 hover:text-red-400 transition-colors"
                    title="Eliminar tipo"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel>Nombre del tipo</FieldLabel>
                    <input
                      type="text"
                      placeholder="Ej: General, VIP, Early Bird"
                      value={tt.name}
                      onChange={(e) => updateTicketType(tt.id, "name", e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <FieldLabel hint="USD">Precio</FieldLabel>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00 para entrada gratuita"
                      value={String(tt.price)}
                      onChange={(e) => updateTicketType(tt.id, "price", parseFloat(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <FieldLabel hint="Opcional">Descripción del tipo</FieldLabel>
                    <input
                      type="text"
                      placeholder="Ej: Incluye consumición"
                      value={tt.description}
                      onChange={(e) => updateTicketType(tt.id, "description", e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <FieldLabel hint="0 = sin límite">Cupo disponible</FieldLabel>
                    <input
                      type="number"
                      min="0"
                      placeholder="Ej: 100"
                      value={String(tt.capacity)}
                      onChange={(e) => updateTicketType(tt.id, "capacity", parseInt(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addTicketType}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-dashed border-white/10 text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 hover:border-[#fcee21]/40 hover:text-[#fcee21] transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar otro tipo
            </button>
          </div>
        )}
      </Section>

      {/* ── 04 Visibilidad ───────────────────────────────── */}
      <Section title="Visibilidad" index="04">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-white">
              {published ? "Publicado" : "Borrador"}
            </p>
            <p className="text-xs text-white/30 mt-1">
              {published
                ? "El evento es visible en la plataforma y acepta ventas."
                : "Solo tú puedes verlo. Publícalo cuando esté listo."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPublished((v) => !v)}
            aria-label="Cambiar visibilidad"
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none ${
              published ? "bg-[#fcee21]" : "bg-white/10"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full shadow-sm transition-transform ${
                published ? "translate-x-6 bg-black" : "translate-x-1 bg-white"
              }`}
            />
          </button>
        </div>

        <div className={`mt-4 flex items-center gap-2 text-xs rounded-xl px-4 py-3 ${
          published
            ? "bg-green-500/10 border border-green-500/20 text-green-400"
            : "bg-white/5 border border-white/[0.07] text-white/30"
        }`}>
          {published ? <Eye className="h-3.5 w-3.5 shrink-0" /> : <EyeOff className="h-3.5 w-3.5 shrink-0" />}
          {published
            ? "Visible al público · aparece en la pantalla de inicio"
            : "No visible · no aparece en la plataforma"}
        </div>
      </Section>

      {/* ── Actions ───────────────────────────────────────── */}
      <div className="flex items-center gap-4 pt-2">
        <button
          type="submit"
          disabled={saving || saved || uploadingImage}
          className="flex items-center gap-2 bg-[#fcee21] text-black text-[10px] font-black uppercase tracking-[0.2em] px-8 py-3.5 rounded-full hover:bg-white transition-all duration-300 shadow-[0_0_20px_rgba(252,238,33,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uploadingImage ? (
            <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Subiendo imagen...</>
          ) : saving ? (
            <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Guardando...</>
          ) : saved ? (
            <><CheckCircle2 className="h-3.5 w-3.5" /> Guardado</>
          ) : (
            <><Save className="h-3.5 w-3.5" /> {mode === "create" ? "Crear evento" : "Guardar cambios"}</>
          )}
        </button>

        <button
          type="button"
          onClick={() => router.push("/events")}
          className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 hover:text-white transition-colors"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

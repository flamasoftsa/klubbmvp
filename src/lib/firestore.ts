import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import type { KlubbEvent, KlubbUser, Ticket } from "@/types";

// ─── Events ────────────────────────────────────────────────────────────────

export async function getEvents(): Promise<KlubbEvent[]> {
  const q = query(
    collection(db, "events"),
    where("published", "==", true),
    orderBy("date", "asc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as KlubbEvent));
}

export async function getAllEvents(): Promise<KlubbEvent[]> {
  const q = query(collection(db, "events"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as KlubbEvent));
}

export async function getEvent(id: string): Promise<KlubbEvent | null> {
  const ref = doc(db, "events", id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as KlubbEvent;
}

export async function createEvent(
  data: Omit<KlubbEvent, "id" | "createdAt">
): Promise<string> {
  const ref = await addDoc(collection(db, "events"), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateEvent(
  id: string,
  data: Partial<Omit<KlubbEvent, "id">>
): Promise<void> {
  const ref = doc(db, "events", id);
  await updateDoc(ref, data);
}

// ─── Users ─────────────────────────────────────────────────────────────────

export async function getUser(uid: string): Promise<KlubbUser | null> {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { uid: snap.id, ...snap.data() } as KlubbUser;
}

export async function createUser(
  uid: string,
  data: Omit<KlubbUser, "uid" | "createdAt">
): Promise<void> {
  const ref = doc(db, "users", uid);
  await updateDoc(ref, {
    ...data,
    createdAt: serverTimestamp(),
  }).catch(async () => {
    // Doc doesn't exist yet, use setDoc via updateDoc workaround
    const { setDoc } = await import("firebase/firestore");
    await setDoc(ref, {
      ...data,
      createdAt: serverTimestamp(),
    });
  });
}

export async function updateUser(
  uid: string,
  data: Partial<Omit<KlubbUser, "uid">>
): Promise<void> {
  const ref = doc(db, "users", uid);
  await updateDoc(ref, data);
}

// ─── Tickets ───────────────────────────────────────────────────────────────

export async function getUserTickets(userId: string): Promise<Ticket[]> {
  const q = query(
    collection(db, "tickets"),
    where("userId", "==", userId),
    orderBy("issuedAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Ticket));
}

export async function getTicket(ticketId: string): Promise<Ticket | null> {
  const ref = doc(db, "tickets", ticketId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Ticket;
}

export async function getAllTickets(): Promise<Ticket[]> {
  const q = query(collection(db, "tickets"), orderBy("issuedAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Ticket));
}

// ─── Helpers ───────────────────────────────────────────────────────────────

export function timestampToDate(ts: Timestamp): Date {
  return ts.toDate();
}

export function formatEventDate(ts: Timestamp): string {
  const date = ts.toDate();
  return new Intl.DateTimeFormat("es-EC", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Guayaquil",
  }).format(date);
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

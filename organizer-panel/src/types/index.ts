import { Timestamp } from "firebase/firestore";

export interface KlubbUser {
  uid: string;
  email: string;
  displayName?: string;
  role: "user" | "admin" | "organizer" | "validator";
}

export interface TicketType {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface KlubbEvent {
  id: string;
  name: string;
  date?: Timestamp;
  venue?: string;
  imageUrl?: string;
  published: boolean;
  organizerId?: string;
  ticketTypes?: TicketType[];
  longDescription?: string;
  createdAt: Timestamp;
}

export interface KlubbTicket {
  id: string;
  eventId: string;
  orderId?: string;
  holderName?: string;
  holderEmail?: string;
  ticketType?: { name: string; price: number };
  used: boolean;
  createdAt?: Timestamp;
}

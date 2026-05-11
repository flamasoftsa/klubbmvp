import { Timestamp } from "firebase/firestore";

export interface TicketType {
  id: string;
  name: string;
  price: number;
  description: string;
  capacity: number;
  sold?: number;
}

export interface KlubbEvent {
  id: string;
  name: string;
  description: string;
  date: Timestamp;
  venue: string;
  imageUrl: string;
  ticketTypes: TicketType[];
  organizerId: string;
  ageLimit: number;
  capacity: number;
  longDescription?: string;
  published: boolean;
  createdAt: Timestamp;
}

export interface KlubbUser {
  uid: string;
  email: string;
  displayName: string;
  role: "user" | "admin" | "organizer";
  wishlist: string[];
  createdAt: Timestamp;
}

export interface Ticket {
  id: string;
  eventId: string;
  userId: string;
  ticketType: TicketType;
  price: number;
  used: boolean;
  signature: string;
  issuedAt: Timestamp;
  orderId: string;
  eventName?: string;
  eventDate?: Timestamp;
  eventVenue?: string;
  holderName?: string;
  holderEmail?: string;
}

export interface ProcessPaymentPayload {
  kushkiToken: string;
  eventId: string;
  ticketTypeId: string;
  quantity: number;
  holderName: string;
  holderEmail: string;
}

export interface ProcessPaymentResult {
  success: boolean;
  ticketIds: string[];
  orderId: string;
  message: string;
}

export interface GenerateTicketPDFPayload {
  ticketId: string;
}

export interface GenerateTicketPDFResult {
  pdfBase64: string;
  filename: string;
}

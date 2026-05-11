import { Timestamp } from "firebase/firestore";

export interface KlubbUser {
  uid: string;
  email: string;
  displayName: string;
  role: "user" | "admin" | "organizer" | "validator";
  createdAt: Timestamp;
}

import * as admin from "firebase-admin";

// Initialize admin SDK once
admin.initializeApp();

// Export provider-neutral cloud functions only.
export { generateTicketPDF } from "./tickets";

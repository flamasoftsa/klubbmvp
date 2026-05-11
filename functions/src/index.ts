import * as admin from "firebase-admin";

// Initialize admin SDK once
admin.initializeApp();

// Export all cloud functions
export { processPayment } from "./payments";
export { generateTicketPDF } from "./tickets";

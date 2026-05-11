import * as sgMail from "@sendgrid/mail";
import * as functions from "firebase-functions";

interface SendTicketEmailParams {
  to: string;
  holderName: string;
  eventName: string;
  eventDate: Date;
  eventVenue: string;
  ticketTypeName: string;
  quantity: number;
  totalAmount: number;
  orderId: string;
  ticketIds: string[];
}

function formatDate(date: Date): string {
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

function formatPrice(amount: number): string {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

export async function sendTicketEmail(
  params: SendTicketEmailParams
): Promise<void> {
  const apiKey = process.env.SENDGRID_API_KEY;
  const fromEmail = process.env.SENDGRID_FROM_EMAIL || "noreply@klubb.app";

  if (!apiKey) {
    functions.logger.warn(
      "SENDGRID_API_KEY not set — skipping email send."
    );
    return;
  }

  sgMail.setApiKey(apiKey);

  const {
    to,
    holderName,
    eventName,
    eventDate,
    eventVenue,
    ticketTypeName,
    quantity,
    totalAmount,
    orderId,
    ticketIds,
  } = params;

  const ticketListHtml = ticketIds
    .map(
      (id, i) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #1f1f1f;color:#ccc;font-size:13px;">
            Ticket #${i + 1}
          </td>
          <td style="padding:8px 12px;border-bottom:1px solid #1f1f1f;color:#a78bfa;font-size:12px;font-family:monospace;">
            ${id}
          </td>
        </tr>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tus tickets — Klubb</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

          <!-- Header -->
          <tr>
            <td style="padding-bottom:32px;text-align:center;">
              <div style="display:inline-flex;align-items:center;gap:10px;">
                <div style="background:#6d28d9;border-radius:10px;width:36px;height:36px;display:inline-block;line-height:36px;text-align:center;font-size:18px;">⚡</div>
                <span style="color:#fff;font-size:22px;font-weight:700;vertical-align:middle;margin-left:8px;">Klubb</span>
              </div>
            </td>
          </tr>

          <!-- Main card -->
          <tr>
            <td style="background:#141414;border-radius:16px;border:1px solid #1f1f1f;padding:32px;">

              <h1 style="margin:0 0 8px;color:#fff;font-size:22px;font-weight:700;">
                ¡Tu compra fue exitosa! 🎉
              </h1>
              <p style="margin:0 0 28px;color:#888;font-size:14px;">
                Hola ${holderName}, tus tickets están listos.
              </p>

              <!-- Event info -->
              <div style="background:#1a1a1a;border-radius:12px;border:1px solid #272727;padding:20px;margin-bottom:24px;">
                <p style="margin:0 0 12px;color:#a78bfa;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">
                  Evento
                </p>
                <h2 style="margin:0 0 12px;color:#fff;font-size:18px;font-weight:700;">${eventName}</h2>
                <table cellpadding="0" cellspacing="0" width="100%">
                  <tr>
                    <td style="padding:4px 0;color:#888;font-size:13px;">📅 ${formatDate(eventDate)}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;color:#888;font-size:13px;">📍 ${eventVenue}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;color:#888;font-size:13px;">🎫 ${ticketTypeName} × ${quantity}</td>
                  </tr>
                </table>
              </div>

              <!-- Tickets table -->
              <p style="margin:0 0 12px;color:#a78bfa;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">
                Tus tickets
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#1a1a1a;border-radius:10px;border:1px solid #272727;overflow:hidden;margin-bottom:24px;">
                <thead>
                  <tr style="background:#1f1f1f;">
                    <th style="padding:8px 12px;text-align:left;color:#666;font-size:11px;font-weight:600;text-transform:uppercase;">#</th>
                    <th style="padding:8px 12px;text-align:left;color:#666;font-size:11px;font-weight:600;text-transform:uppercase;">ID del ticket</th>
                  </tr>
                </thead>
                <tbody>
                  ${ticketListHtml}
                </tbody>
              </table>

              <!-- Order summary -->
              <div style="border-top:1px solid #272727;padding-top:20px;margin-bottom:28px;">
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="color:#888;font-size:13px;">Orden</td>
                    <td style="color:#ccc;font-size:13px;text-align:right;font-family:monospace;">${orderId}</td>
                  </tr>
                  <tr>
                    <td style="color:#888;font-size:13px;padding-top:8px;">Total pagado</td>
                    <td style="color:#a78bfa;font-size:16px;font-weight:700;text-align:right;padding-top:8px;">
                      ${totalAmount === 0 ? "Gratis" : formatPrice(totalAmount)}
                    </td>
                  </tr>
                </table>
              </div>

              <!-- CTA -->
              <a href="https://klubb.app/dashboard" style="display:block;background:#6d28d9;color:#fff;text-decoration:none;text-align:center;padding:14px 24px;border-radius:10px;font-size:15px;font-weight:600;margin-bottom:20px;">
                Ver mis tickets →
              </a>

              <p style="margin:0;color:#555;font-size:12px;text-align:center;line-height:1.6;">
                Presenta el código QR en la entrada del evento.<br/>
                Los tickets son de un solo uso.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding-top:24px;text-align:center;">
              <p style="margin:0;color:#444;font-size:12px;">
                © ${new Date().getFullYear()} Klubb — Plataforma de tickets para Ecuador 🇪🇨
              </p>
              <p style="margin:6px 0 0;color:#444;font-size:11px;">
                Si no realizaste esta compra, contáctanos de inmediato.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  const textContent = `
¡Compra exitosa! — Klubb
========================

Hola ${holderName},

Tu compra para "${eventName}" fue procesada correctamente.

Evento: ${eventName}
Fecha:  ${formatDate(eventDate)}
Lugar:  ${eventVenue}
Ticket: ${ticketTypeName} × ${quantity}
Orden:  ${orderId}
Total:  ${totalAmount === 0 ? "Gratis" : formatPrice(totalAmount)}

Tus tickets:
${ticketIds.map((id, i) => `  ${i + 1}. ${id}`).join("\n")}

Accede a tus tickets en: https://klubb.app/dashboard
Presenta el código QR en la entrada del evento.

© ${new Date().getFullYear()} Klubb
  `.trim();

  const msg: sgMail.MailDataRequired = {
    to,
    from: {
      email: fromEmail,
      name: "Klubb Tickets",
    },
    subject: `Tus tickets para ${eventName} ✅`,
    text: textContent,
    html,
  };

  await sgMail.send(msg);
  functions.logger.info(`Ticket email sent to ${to} for order ${orderId}`);
}

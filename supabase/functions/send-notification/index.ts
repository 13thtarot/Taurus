// Supabase Edge Function: send-notification
// Emails the customer whenever the database adds a row to public.notifications: booking confirmed (payment
// approved or phone booking), cancelled by the salon, reminders (about 24 hours and 2 hours before), rescheduled,
// receipt ready, no-show, and so on.
//
// Connect it with a Supabase Database Webhook on `public.notifications` (INSERT) pointing to this function.
//
// Secrets (Supabase Dashboard -> Edge Functions -> Secrets). SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided
// automatically. Set ONE way of sending:
//   Gmail / any SMTP:  SMTP_HOST (smtp.gmail.com), SMTP_PORT (465), SMTP_USER (the Gmail address),
//                      SMTP_PASS (a Google App password), MAIL_FROM (e.g. "Fairytale Nails Salon <you@gmail.com>")
//   Resend:            RESEND_API_KEY, MAIL_FROM (an address on a domain verified in Resend)
// Optional:
//   SITE_URL        the public site address, used for the "View my appointments" button
//   WEBHOOK_SECRET  if set, the webhook must send the header `x-webhook-secret: <WEBHOOK_SECRET>`

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const SUBJECTS: Record<string, string> = {
  confirmed: "Your Fairytale Nails booking is confirmed",
  reminder: "Reminder: your Fairytale Nails appointment is coming up",
  reminder_soon: "See you soon: your Fairytale Nails appointment is in 2 hours",
  cancelled: "Your Fairytale Nails booking was cancelled",
  noshow: "Update on your Fairytale Nails appointment (no-show)",
  receipt_reupload: "Action needed: please re-upload your payment receipt",
  rescheduled: "Your Fairytale Nails booking has been moved",
  reschedule_declined: "Update on your reschedule request",
  receipt: "Your Fairytale Nails receipt is ready",
  completed: "Thank you for visiting Fairytale Nails Salon!",
};

const HEADLINES: Record<string, string> = {
  confirmed: "Your booking is confirmed ✓",
  reminder: "Your appointment is coming up",
  reminder_soon: "Your appointment starts soon",
  cancelled: "Your booking was cancelled",
  rescheduled: "Your booking has a new time",
};

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const manila = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { timeZone: "Asia/Manila", weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (secret && req.headers.get("x-webhook-secret") !== secret) return new Response("Unauthorized", { status: 401 });

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const smtpHost = Deno.env.get("SMTP_HOST"), smtpUser = Deno.env.get("SMTP_USER"), smtpPass = Deno.env.get("SMTP_PASS");
  const useSmtp = !!(smtpHost && smtpUser && smtpPass);
  if (!useSmtp && !resendKey) return Response.json({ skipped: true, reason: "no email sender configured (SMTP_* or RESEND_API_KEY)" });
  const from = Deno.env.get("MAIL_FROM") || (useSmtp ? `Fairytale Nails Salon <${smtpUser}>` : "Fairytale Nails Salon <onboarding@resend.dev>");
  const site = (Deno.env.get("SITE_URL") || "").replace(/\/+$/, "");

  try {
    const body = await req.json();
    const rec = body.record || body;
    const userId: string | undefined = rec.user_id;
    const apptId: string | undefined = rec.appointment_id;
    const kind: string = rec.type || rec.kind || "update";
    const message: string = rec.message || "";
    if (!message) return Response.json({ skipped: true, reason: "empty message" });
    if (!SUBJECTS[kind]) return Response.json({ skipped: true, reason: `no email for "${kind}" notices` });

    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    let toEmail = "", customerName = "", details: [string, string][] = [];
    if (apptId) {
      const { data: a } = await sb.from("appointments")
        .select("code, customer_email, customer_name, start_at, technician_id, appointment_items(name)")
        .eq("id", apptId).maybeSingle();
      if (a) {
        toEmail = a.customer_email || "";
        customerName = a.customer_name || "";
        let tech = "";
        if (a.technician_id) {
          const { data: t } = await sb.from("technicians").select("name").eq("id", a.technician_id).maybeSingle();
          tech = t?.name || "";
        }
        const svcs = (a.appointment_items || []).map((i: { name: string }) => i.name).filter(Boolean).join(", ");
        details = [["Booking", a.code], ["When", a.start_at ? manila(a.start_at) : ""], ["Services", svcs], ["Technician", tech || "Any available"]]
          .filter(([, v]) => v) as [string, string][];
      }
    }
    if (userId) { // the account's own email wins over the one typed on the booking
      const { data: p } = await sb.from("profiles").select("email, full_name").eq("id", userId).maybeSingle();
      if (p?.email) toEmail = p.email;
      if (!customerName && p?.full_name) customerName = p.full_name;
    }
    if (!toEmail) return Response.json({ skipped: true, reason: "no recipient email" });

    const subject = SUBJECTS[kind];
    const rows = details.map(([k, v]) =>
      `<tr><td style="padding:6px 12px 6px 0;color:#6f7466;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:6px 0;font-weight:600">${esc(v)}</td></tr>`).join("");
    const html = `
<div style="background:#f4f1ea;padding:24px 12px;font-family:Poppins,system-ui,-apple-system,Segoe UI,sans-serif;color:#2e3328">
  <div style="max-width:520px;margin:0 auto;background:#fffdf8;border-radius:14px;padding:28px;border:1px solid #e8e2d4">
    <p style="margin:0 0 4px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#8a7a5c">Fairytale Nails Salon</p>
    <h2 style="margin:0 0 16px;color:#4e6240;font-size:22px">${esc(HEADLINES[kind] || subject)}</h2>
    <p style="margin:0 0 12px">Hi ${esc(customerName || "there")},</p>
    <p style="margin:0 0 16px;line-height:1.55">${esc(message)}</p>
    ${rows ? `<table style="border-collapse:collapse;margin:0 0 18px;font-size:14px">${rows}</table>` : ""}
    ${site ? `<p style="margin:0 0 18px"><a href="${esc(site)}/#/appointments" style="display:inline-block;background:#4e6240;color:#fff;text-decoration:none;padding:10px 18px;border-radius:999px;font-weight:600">View my appointments</a></p>` : ""}
    <p style="margin:0;font-size:12px;color:#6f7466;line-height:1.5">16 Holy Spirit Drive, Don Antonio, Quezon City<br>This is an automatic message about your booking. Please contact the salon if you have questions.</p>
  </div>
</div>`;
    const text = `Hi ${customerName || "there"},\n\n${message}\n\n${details.map(([k, v]) => `${k}: ${v}`).join("\n")}${site ? `\n\nView your appointments: ${site}/#/appointments` : ""}\n\nFairytale Nails Salon`;

    if (useSmtp) {
      const port = Number(Deno.env.get("SMTP_PORT") || 465);
      const client = new SMTPClient({ connection: { hostname: smtpHost!, port, tls: port === 465, auth: { username: smtpUser!, password: smtpPass! } } });
      try { await client.send({ from, to: toEmail, subject, content: text, html }); }
      finally { await client.close(); }
    } else {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [toEmail], subject, html, text }),
      });
      if (!res.ok) return Response.json({ ok: false, error: await res.text() }, { status: 502 });
    }
    return Response.json({ ok: true, to: toEmail, subject, via: useSmtp ? "smtp" : "resend" });
  } catch (err) {
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
});

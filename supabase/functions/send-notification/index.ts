// Supabase Edge Function: send-notification
// Trigger via a Supabase Database Webhook on `public.notifications` (INSERT).
// Required Supabase Secrets:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, MAIL_FROM (e.g. "Fairytale Nails <bookings@yourdomain.com>")
// Optional Secret:
//   WEBHOOK_SECRET (if set, send header `x-webhook-secret: <WEBHOOK_SECRET>` from the Database Webhook)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const SUBJECTS: Record<string, string> = {
  confirmed: "Your Fairytale Nails booking is confirmed",
  reminder: "Reminder: your upcoming Fairytale Nails appointment",
  noshow: "Update on your Fairytale Nails appointment (No-show)",
  receipt_reupload: "Action needed: please re-upload your payment receipt",
  cancelled: "Update on your Fairytale Nails booking",
  rescheduled: "Your Fairytale Nails booking has been moved",
  reschedule_declined: "Update on your reschedule request",
  receipt: "Your Fairytale Nails receipt is ready",
  completed: "Thank you for visiting Fairytale Nails Salon!",
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (secret && req.headers.get("x-webhook-secret") !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("MAIL_FROM") || "Fairytale Nails Salon <onboarding@resend.dev>";
  if (!resendKey) {
    return Response.json({ skipped: true, reason: "RESEND_API_KEY not configured" });
  }

  try {
    const body = await req.json();
    const rec = body.record || body;
    const userId: string | undefined = rec.user_id;
    const apptId: string | undefined = rec.appointment_id;
    const kind: string = rec.kind || rec.type || "update";
    const message: string = rec.message || "";
    if (!message) return Response.json({ skipped: true, reason: "empty message" });

    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    let toEmail = "";
    let customerName = "Valued Client";

    if (apptId) {
      const { data: appt } = await sb
        .from("appointments")
        .select("customer_email, customer_name")
        .eq("id", apptId)
        .maybeSingle();
      if (appt?.customer_email) toEmail = appt.customer_email;
      if (appt?.customer_name) customerName = appt.customer_name;
    }

    if (!toEmail && userId) {
      const { data: prof } = await sb
        .from("profiles")
        .select("email, full_name")
        .eq("id", userId)
        .maybeSingle();
      if (prof?.email) toEmail = prof.email;
      if (prof?.full_name) customerName = prof.full_name;
    }

    if (!toEmail) return Response.json({ skipped: true, reason: "no recipient email" });

    const subject = SUBJECTS[kind] || "Update from Fairytale Nails Salon";
    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#2e3328;background:#faf8f3;border-radius:12px">
        <h2 style="margin:0 0 12px;color:#4e6240">Fairytale Nails Salon</h2>
        <p style="margin:0 0 12px">Hi ${customerName.replace(/[<>&"]/g, "")},</p>
        <p style="margin:0 0 16px;line-height:1.5">${message.replace(/[<>&"]/g, "")}</p>
        <p style="margin:0;font-size:12px;color:#6f7466">You can view your booking details anytime in your My Appointments page.</p>
      </div>`;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [toEmail], subject, html }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return Response.json({ ok: false, error: errText }, { status: 502 });
    }
    return Response.json({ ok: true, to: toEmail, subject });
  } catch (err) {
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
});

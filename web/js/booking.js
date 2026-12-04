import { sb, must, newKey } from "./client.js";
import { currentUser } from "./auth.js";

/** Free start-minutes for a day. The SERVER computes this (hours, lunch, days off, tech days off, capacity, holds). */
export async function getSlots(date, durationMin, techId = null) {
  const { data, error } = await sb.rpc("get_available_slots", { p_date: date, p_duration: durationMin, p_tech: techId || null });
  if (error) throw error;
  return data || [];
}

// One idempotency key per DISTINCT booking request: retries/double-clicks of the same request replay the same
// appointment, but choosing a different slot/service/technician always gets a fresh key.
let attempt = { fp: null, key: null };
export const resetAttempt = () => (attempt = { fp: null, key: null });

/** Step 1: reserve the slot (status 'held') while payment is pending. */
export async function createHold({ serviceIds, date, startMin, techId, method, name, phone, email, notes }) {
  const fp = JSON.stringify([[...serviceIds].sort(), date, startMin, techId || 0, method, name, phone, email, notes || ""]);
  if (attempt.fp !== fp) attempt = { fp, key: newKey() };
  const out = must(await sb.rpc("create_booking_hold", {
    p_service_ids: serviceIds, p_date: date, p_start_min: startMin, p_tech: techId || null,
    p_method: method, p_name: name, p_phone: phone, p_email: email, p_notes: notes || "", p_idem: attempt.key,
  }));
  return out.appointment;
}

/** Optional nail reference image -> private bucket, path starts with the user's id (enforced by Storage RLS). */
export async function uploadReference(file, appointmentId) {
  if (!file) return null;
  if (!/^image\//.test(file.type) || file.size > 5 * 1024 * 1024) throw new Error("Use an image under 5 MB.");
  const u = await currentUser();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${u.id}/${appointmentId}/${crypto.randomUUID()}.${ext}`;
  const up = await sb.storage.from("nail-references").upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw up.error;
  must(await sb.from("appointment_references").insert({ appointment_id: appointmentId, owner_id: u.id, storage_path: path }));
  return path;
}

export async function referenceUrl(path, seconds = 300) {
  const { data, error } = await sb.storage.from("nail-references").createSignedUrl(path, seconds);
  if (error) throw error;
  return data.signedUrl;
}

export async function myAppointments() {
  // Only the signed-in customer's own bookings, even if the account also has a staff or owner role.
  const u = await currentUser();
  if (!u) return [];
  return must(await sb.from("appointments")
    .select("*, appointment_items(*), payments(id,kind,status,amount,method,provider,paid_at,receipt_path,pay_option,reject_reason,created_at), sales(id,receipt_no,total,balance_due,status,paid_at), reschedule_requests(id,status,new_start,new_end,new_tech,reason,created_at)")
    .eq("customer_id", u.id)
    .order("start_at", { ascending: false }));
}

/** Move the customer's own booking to another free date/time (and technician). The server re-checks the slot. */
export const rescheduleMyBooking = async (id, date, startMin, techId) =>
  must(await sb.rpc("reschedule_my_booking", { p_appt: id, p_date: date, p_start_min: startMin, p_tech: techId || 0 }));

/** Timeline of what happened to one of the customer's bookings. */
export const myAppointmentHistory = async (id) =>
  must(await sb.from("appointment_history").select("action, created_at").eq("appointment_id", id).order("created_at"));

/** Withdraw a reschedule request that the salon has not answered yet. */
export const cancelMyReschedule = async (requestId) => must(await sb.rpc("cancel_my_reschedule", { p_req: requestId }));

/** The signed-in customer's latest updates (payment confirmed / rejected, reschedule answered, receipt ready). */
export const myNotifications = async () =>
  must(await sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(30));
export const markNotificationsRead = async () => must(await sb.rpc("mark_my_notifications_read"));

export const cancelMyBooking = async (id) => must(await sb.rpc("cancel_my_booking", { p_appt: id }));

/** After returning from checkout: wait for the DATABASE (webhook-driven) to say 'confirmed'. */
export function waitForConfirmation(appointmentId, onChange, timeoutMs = 120000) {
  let done = false;
  const check = async () => {
    const { data } = await sb.from("appointments").select("status,hold_expires_at").eq("id", appointmentId).single();
    if (data && data.status !== "held") { finish(data.status); }
  };
  const ch = sb.channel("confirm-" + appointmentId)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "appointments", filter: `id=eq.${appointmentId}` },
        (p) => { if (p.new.status !== "held") finish(p.new.status); })
    .subscribe();
  const poll = setInterval(check, 4000);       // fallback if the websocket is blocked
  const t = setTimeout(() => finish("timeout"), timeoutMs);
  function finish(s) { if (done) return; done = true; clearInterval(poll); clearTimeout(t); sb.removeChannel(ch); onChange(s); }
  check();
  return () => finish("cancelled");
}

/** Customer reviews & ratings (1 review per completed appointment). */
export async function submitReview(appointmentId, rating, comment = "") {
  return must(await sb.rpc("submit_review", { p_appt: appointmentId, p_rating: rating, p_comment: comment || "" }));
}
export async function featuredReviews(limit = 100) {
  const { data, error } = await sb.from("reviews")
    .select("id, customer_name, technician_id, rating, comment, created_at")
    .eq("featured", true)
    .order("created_at", { ascending: false })
    .limit(limit);
  return error ? [] : data || [];
}
export async function myReviewedAppointmentIds() {
  const u = await currentUser();
  if (!u) return [];
  const { data, error } = await sb.from("reviews").select("appointment_id, rating, comment").eq("customer_id", u.id);
  return error ? [] : data || [];
}
export async function myLoyaltyStatus() {
  const u = await currentUser();
  if (!u) return { completed_visits: 0, cycle_stamps: 0, next_visit_no: 1, reward_percent: 0 };
  const { data, error } = await sb.rpc("customer_loyalty_status", { p_customer: u.id });
  return error || !data ? { completed_visits: 0, cycle_stamps: 0, next_visit_no: 1, reward_percent: 0 } : data;
}

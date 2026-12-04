// Staff / owner bookings for customers who call or message the salon.
import { sb, must } from "./client.js";

/** Customer accounts matching a name, email, mobile number or username (for linking the booking). */
export async function findCustomers(q) {
  const t = String(q || "").replace(/[,()*%\\]/g, " ").replace(/\s+/g, " ").trim();
  if (t.length < 2) return [];
  return must(await sb.from("profiles").select("id, full_name, username, phone, email")
    .or(`full_name.ilike.%${t}%,email.ilike.%${t}%,phone.ilike.%${t}%,username.ilike.%${t}%`).limit(8));
}

/** Free start times (minutes after midnight) for a date, duration and technician (0 = any). */
export async function slotsFor(date, durationMin, techId = 0) {
  const { data, error } = await sb.rpc("get_available_slots", { p_date: date, p_duration: durationMin, p_tech: techId || null });
  if (error) throw error;
  return data || [];
}

/** Blocking appointments on a given date (Asia/Manila) so staff can see which technicians are open or taken. */
export async function dayTechnicianSchedule(date) {
  const from = new Date(date + "T00:00:00+08:00").toISOString();
  const to = new Date(new Date(date + "T00:00:00+08:00").getTime() + 864e5).toISOString();
  return must(await sb.from("appointments")
    .select("id, technician_id, start_at, end_at, status, customer_name")
    .in("status", ["held", "confirmed", "waiting", "service"])
    .gte("start_at", from).lt("start_at", to)
    .order("start_at"));
}

/** Books a confirmed, pay-at-the-salon appointment. */
export const staffCreateBooking = (b) =>
  sb.rpc("staff_create_booking", {
    p_service_ids: b.serviceIds, p_date: b.date, p_start_min: b.startMin, p_tech: b.techId || 0,
    p_name: b.name, p_phone: b.phone, p_email: b.email || "", p_notes: b.notes || "",
    p_customer: b.customerId || null, p_idem: b.idem,
  }).then(must);

/** Books an instant walk-in using the current arrival time (falls back cleanly if migration 0033/0028 isn't applied yet). */
export async function staffCreateWalkin(b) {
  let res = await sb.rpc("staff_create_walkin", {
    p_service_ids: b.serviceIds, p_tech: b.techId || 0,
    p_name: b.name, p_phone: b.phone || "", p_email: b.email || "",
    p_notes: b.notes || "", p_idem: b.idem, p_force: !!b.force,
  });
  if (res.error && (res.error.code === "PGRST202" || /Could not find the function/i.test(res.error.message || ""))) {
    res = await sb.rpc("staff_create_walkin", {
      p_service_ids: b.serviceIds, p_tech: b.techId || 0,
      p_name: b.name, p_phone: b.phone || "", p_email: b.email || "",
      p_notes: b.notes || "", p_idem: b.idem,
    });
  }
  if (!res.error) return res.data;
  if (res.error.code === "PGRST202" || /Could not find the function/i.test(res.error.message || "")) {
    const slots = await slotsFor(b.date, b.durationMin || 30, b.techId || 0);
    if (!slots.length) throw new Error("No open slot left today. Run migration 0033 for anytime walk-ins.");
    const note = (b.notes ? b.notes + " · " : "") + "Walk-in arrived at " + b.arrivedAt;
    return staffCreateBooking({ ...b, startMin: slots[0], notes: note, customerId: null });
  }
  throw new Error(res.error.message);
}

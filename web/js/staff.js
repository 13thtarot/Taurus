import { sb, must, newKey } from "./client.js";

const APPT = "*, appointment_items(*), payments(id,kind,status,amount,method,provider,paid_at), sales(*, sale_items(*)), appointment_references(storage_path)";

/** All appointments for one calendar day (Asia/Manila). */
export async function appointmentsForDay(isoDate) {
  const from = new Date(isoDate + "T00:00:00+08:00").toISOString();
  const to = new Date(new Date(isoDate + "T00:00:00+08:00").getTime() + 864e5).toISOString();
  return must(await sb.from("appointments").select(APPT).gte("start_at", from).lt("start_at", to).order("start_at"));
}
/** All appointments from 60 days ago to 90 days ahead (newest window first-sorted by time), up to 500. */
export async function allAppointments() {
  const from = new Date(Date.now() - 60 * 864e5).toISOString(), to = new Date(Date.now() + 90 * 864e5).toISOString();
  return must(await sb.from("appointments").select(APPT).gte("start_at", from).lt("start_at", to).order("start_at").limit(500));
}
/** Any appointments currently in service across all dates so unfinished bills are never hidden by the day picker. */
export async function openActiveAppointments() {
  return must(await sb.from("appointments").select(APPT).eq("status", "service").order("start_at", { ascending: false }).limit(50));
}
export const appointmentHistory = async (id) =>
  must(await sb.from("appointment_history").select("*").eq("appointment_id", id).order("created_at"));
export const walkinQueue = async () =>
  must(await sb.from("walkin_queue").select("*").eq("status", "waiting").order("created_at"));
export const customers = async (q = "") =>
  must(await sb.from("profiles").select("*").or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`).limit(100));
export const customerAppointments = async (customerId) =>
  must(await sb.from("appointments").select("*, appointment_items(name)").eq("customer_id", customerId).order("start_at", { ascending: false }));

export const completeAppointment = (id) => sb.rpc("staff_complete_appointment", { p_appt: id }).then(must);
export const reopenNoshow = (id) => sb.rpc("staff_reopen_noshow", { p_appt: id }).then(must);
export const autoMarkNoshows = () => sb.rpc("auto_mark_noshows").then((r) => (r.error ? 0 : r.data || 0));
export const sendDueReminders = () => sb.rpc("send_due_reminders").then((r) => (r.error ? 0 : r.data || 0));
export const setStatus = (id, status) => sb.rpc("staff_set_status", { p_appt: id, p_status: status }).then(must);
export const assign = (id, techId, stationId) => sb.rpc("staff_assign", { p_appt: id, p_tech: techId || null, p_station: stationId || null }).then(must);
export const rescheduleAppointment = (id, date, startMin, techId = 0, reason = "") =>
  sb.rpc("staff_reschedule_appointment", { p_appt: id, p_date: date, p_start_min: startMin, p_tech: techId || 0, p_reason: reason || "" }).then(must);

export const addWalkin = (name, serviceId) => sb.rpc("walkin_add", { p_name: name, p_service: serviceId }).then(must);
export const checkinWalkin = (queueId) => sb.rpc("walkin_checkin", { p_queue: queueId }).then(must);
export const removeWalkin = (queueId) => sb.rpc("walkin_remove", { p_queue: queueId }).then(must);

/** lines: [{ service_id, unit_price?, technician_id }]; appointmentId null => manual walk-in sale (optional customerId for Loyalty). */
export async function createInvoice(appointmentId, walkinName, lines, discount = null, customerId = null) {
  const args = { p_appt: appointmentId || null, p_walkin_name: walkinName || null, p_lines: lines, p_discount: discount || null };
  const unwrap = (d) => (d && d.sale ? d.sale : d);
  if (customerId) {
    const res = await sb.rpc("create_invoice", { ...args, p_customer: customerId });
    if (res.error && /Could not find the function|function public\.create_invoice/i.test(res.error.message || "")) {
      return sb.rpc("create_invoice", args).then(must).then(unwrap);
    }
    return unwrap(must(res));
  }
  return sb.rpc("create_invoice", args).then(must).then(unwrap);
}

let payKey = null;                                     // reuse the same key across retries of one click-flow
export const newPaymentAttempt = () => (payKey = newKey());
export async function recordCounterPayment(saleId, amount, method, refNo = "") {
  const idem = (payKey ||= newKey());
  const cleanRef = String(refNo || "").replace(/\D/g, "").slice(0, 13);
  if (cleanRef || method === "gcash_counter" || method === "gcash") {
    const res = await sb.rpc("record_counter_payment_with_ref", {
      p_sale: saleId, p_amount: amount, p_method: method, p_idem: idem, p_ref: cleanRef || null,
    });
    if (!res.error) return res.data;
    if (!/Could not find the function|PGRST202/i.test(res.error.message || res.error.code || "")) throw new Error(res.error.message);
  }
  return sb.rpc("record_counter_payment", { p_sale: saleId, p_amount: amount, p_method: method, p_idem: idem }).then(must);
}
export const recordSaleCashTender = (saleId, tendered, change) =>
  sb.rpc("record_sale_cash_tender", { p_sale: saleId, p_tendered: tendered || 0, p_change: change || 0 }).then(() => true).catch(() => false);

export const voidOpenSale = (saleId, reason) => sb.rpc("void_open_sale", { p_sale: saleId, p_reason: reason }).then(must);

export const receipt = async (saleId) =>
  must(await sb.from("sales").select("*, sale_items(*), payments(id, amount, method, status, reference_no, paid_at), appointments(code, start_at, customer_name, payments(id, amount, method, status, reference_no, paid_at))").eq("id", saleId).single());
export const todaysSales = async (isoDate) => {
  const from = new Date(isoDate + "T00:00:00+08:00").toISOString();
  return must(await sb.from("sales").select("*, sale_items(*)").gte("created_at", from).order("created_at", { ascending: false }));
};
export const eodExpected = (isoDate) => sb.rpc("eod_expected", { p_day: isoDate }).then(must);
export async function customerLoyaltyStatus(customerId, phone = "") {
  const cleanPhone = String(phone || "").replace(/\D/g, "");
  if (!customerId && !/^09\d{9}$/.test(cleanPhone)) return null;
  let res = await sb.rpc("customer_loyalty_status", { p_customer: customerId || null, p_phone: cleanPhone || null });
  if (res.error && /Could not find the function|PGRST202/i.test(res.error.message || res.error.code || "") && customerId) {
    res = await sb.rpc("customer_loyalty_status", { p_customer: customerId });
  }
  return res.error ? null : res.data;
}
export const closeShift = ({ day, cash, gcash, maya, card, bank, notes = "" }) =>
  sb.rpc("staff_close_shift", {
    p_day: day, p_actual_cash: cash, p_actual_gcash: gcash, p_actual_maya: maya,
    p_actual_card: card, p_actual_bank: bank, p_notes: notes,
  }).then(must);

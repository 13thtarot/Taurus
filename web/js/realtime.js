import { sb } from "./client.js";

/** Subscribe to one or more tables; RLS decides which rows this user may receive. Returns an unsubscribe fn. */
export function watch(name, tables, onChange, filter = {}) {
  const ch = sb.channel(name);
  const debounced = debounce(onChange, 250);                        // bursts => one refresh
  tables.forEach((table) =>
    ch.on("postgres_changes", { event: "*", schema: "public", table, ...(filter[table] ? { filter: filter[table] } : {}) },
      (payload) => debounced(table, payload)));
  ch.subscribe();
  return () => sb.removeChannel(ch);
}

export const watchStaffBoard = (cb) => watch("staff-board", ["appointments", "payments", "walkin_queue", "sales", "reschedule_requests", "services", "technicians", "business_settings", "days_off"], cb);
export const watchOwnerBoard = (cb) => watch("owner-board", ["appointments", "payments", "sales", "reschedule_requests", "shift_closings", "reviews", "services", "technicians", "business_settings", "days_off", "gallery_images"], cb);
export const watchMyBookings = (uid, cb) =>
  watch("my-" + uid, ["appointments", "payments", "notifications", "sales"], cb,
        { appointments: `customer_id=eq.${uid}`, notifications: `user_id=eq.${uid}` });
/** The customer's open bookings, watched by booking id. Changes made by staff (approve, reject, cancel, reschedule)
 *  were seen to reach customers on an id filter but not on the customer_id filter above, so both are kept. */
export const watchBookingIds = (ids, cb) =>
  ids.length ? watch("my-bookings-" + Date.now(), ["appointments"], cb, { appointments: `id=in.(${ids.slice(0, 100).join(",")})` }) : () => {};

function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

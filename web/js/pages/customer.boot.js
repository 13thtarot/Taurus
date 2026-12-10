import { sb } from "../client.js";
import * as auth from "../auth.js";
import { loadCatalog, loadGallery } from "../catalog.js";
import * as booking from "../booking.js";
import { submitReceipt, receiptUrl } from "../receipts.js";
import { watchMyBookings, watchBookingIds } from "../realtime.js";
// Loader.wrap() puts the loading screen in front of EVERY async call below (FN.raw = same calls, silent).
window.FN = (window.Loader ? Loader.wrap : (x) => x)({
  ...auth, ...booking, submitReceipt, receiptUrl, loadCatalog, loadGallery, watchMyBookings, watchBookingIds,
  usernameTaken: async (u) => !!(await sb.rpc("email_for_username", { p_username: u })).data,
});window.__fnReady();


/*
 * "Payment checks" screen, shared by the staff and owner portals (classic script, load BEFORE the page script).
 * Customers pay by GCash and upload a receipt; staff open it, check the money arrived, then approve or reject.
 * Uses the page's own globals: FN, modal, MF, toast, esc, render.
 */
var PCK = { list: [], loaded: false, loading: false, err: "" };

function pckMoney(n) { return "₱" + Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function pckWhen(iso) {
  return new Date(iso).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
function pckAgo(iso) {
  var m = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return m + " min ago";
  var h = Math.floor(m / 60);
  if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
  var d = Math.floor(h / 24);
  return d + (d === 1 ? " day ago" : " days ago");
}
// "Nov 28, 9:15 AM" with "1 day ago" underneath.
function pckSent(iso) { return pckWhen(iso) + '<br><small class="mute">' + pckAgo(iso) + "</small>"; }

// A reload asked for while one is running is not dropped: the running one goes round once more when it finishes,
// so a receipt saved halfway through a load (payment row first, receipt details a moment later) still shows up.
async function pckLoad(quiet) {
  if (PCK.loading) { PCK.again = true; return PCK.running; }
  PCK.loading = true;
  PCK.running = (async function () {
    do {
      PCK.again = false;
      try { PCK.list = await (quiet ? FN.raw || FN : FN).pendingReceipts(); PCK.err = ""; }
      catch (e) { PCK.err = (e && e.message) || "Could not load payments."; }
      quiet = true;
    } while (PCK.again);
    PCK.loaded = true; PCK.loading = false;
  })();
  return PCK.running;
}

async function pckSyncHost() {
  var jobs = [pckLoad(true), rsqLoad(true)];
  if (typeof loadAppts === "function") jobs.push(loadAppts(true).catch(function () {}));
  else if (typeof loadDay === "function") jobs.push(loadDay(true).catch(function () {}));
  await Promise.all(jobs);
  render();
}

function pckHTML() {
  if (!PCK.loaded) { pckLoad().then(render); return '<p class="mute">Loading payments…</p>'; }
  var head = '<div class="row" style="justify-content:space-between;margin-bottom:.8rem"><p class="mute" style="margin:0">Open each receipt and check that the money arrived in the salon\'s GCash account before approving.</p><button class="btn w" onclick="pckLoad().then(render)">Refresh</button></div>';
  if (PCK.err) return head + '<div class="msg">' + esc(PCK.err) + '</div>';
  if (!PCK.list.length) return head + '<div class="card"><p class="mute" style="margin:0">No payments waiting to be checked.</p></div>';
  var rows = PCK.list.map(function (p) {
    var a = p.appointments, svc = (a.appointment_items || []).map(function (i) { return i.name; }).join(", ");
    var pastDue = a.start_at && new Date(a.start_at) < new Date();
    return '<tr><td class="nowrap"><b>' + esc(a.customer_name) + '</b><br><small class="mute">Ref: ' + esc(a.code) + (a.customer_phone ? ' · Tel: ' + esc(a.customer_phone) : "") + '</small></td>' +
      '<td class="svc-col">' + esc(svc) + '<br><small class="mute">' + pckWhen(a.start_at) + (pastDue ? ' · <span style="color:var(--red);font-weight:600">Past scheduled time</span>' : "") + '</small></td>' +
      '<td class="nowrap"><b>' + pckMoney(p.amount) + '</b><br><small class="mute">' + (p.pay_option === "full" ? "Full payment" : "Down payment") + ' · ' + (p.method === "maya" ? "Maya (legacy)" : "GCash") + (p.reference_no ? '<br>Ref ' + esc(p.reference_no) : "") + '</small></td>' +
      '<td class="nowrap">' + pckSent(p.created_at) + '</td>' +
      '<td style="text-align:right"><button class="btn sm" onclick="pckView(\'' + p.id + '\')">Check receipt</button></td></tr>';
  }).join("");
  return head + '<div class="card"><div class="tbl"><table><tr><th>Customer</th><th>Booking</th><th>Amount</th><th>Sent</th><th style="text-align:right">Actions</th></tr>' + rows + '</table></div></div>';
}

async function pckView(id) {
  var p = PCK.list.find(function (x) { return x.id === id; });
  if (!p) return;
  var a = p.appointments, url = "", pdf = /\.pdf$/i.test(p.receipt_path || "");
  try { url = await FN.receiptUrl(p.receipt_path); } catch (e) { return toast("Could not open the receipt. Please try again."); }
  var dup = [];
  try { if (p.reference_no && FN.sameReference) dup = await (FN.raw || FN).sameReference(p.reference_no, p.id); } catch (e) { /* the check is extra */ }
  var refLine = p.reference_no
    ? '<p style="margin:.4rem 0">Reference number: <b>' + esc(p.reference_no) + '</b></p>' + (dup.length ? '<div class="msg">This reference number was already used on ' + dup.map(function (d) { return esc((d.appointments || {}).code || "another payment") + " (" + esc((d.appointments || {}).customer_name || "") + ")"; }).join(", ") + '. Check carefully before approving.</div>' : "")
    : '<p class="mute" style="margin:.4rem 0">No reference number was given.</p>';
  var methodLbl = p.method === "maya" ? "Maya (legacy)" : "GCash";
  var pastWarn = a.start_at && new Date(a.start_at) < new Date()
    ? '<div class="msg" style="margin:.45rem 0"><b>Booking time has passed:</b> This booking was for ' + pckWhen(a.start_at) + '. The customer already sent this payment, so it stays here until you decide. If you approve it, check the customer in or reschedule the booking right away; otherwise it is marked as a no-show when the grace period ends. If the payment is not real, reject it.</div>'
    : "";
  var verifyBox = '<div style="margin:.85rem 0 .2rem;padding:.75rem .9rem;border:1px solid var(--line);border-radius:12px;background:var(--bg)">' +
    '<small class="mute" style="display:block;margin-bottom:.4rem"><b>Before approving:</b> Match expected <b>' + pckMoney(p.amount) + '</b> via <b>' + methodLbl + '</b>' + (p.reference_no ? ' · Ref <b>' + esc(p.reference_no) + '</b>' : '') + ' against your ' + methodLbl + ' account history.</small>' +
    '<label style="display:flex;align-items:flex-start;gap:.55rem;cursor:pointer;margin:0;font-weight:400;font-size:.86rem;line-height:1.4">' +
      '<input id="pck_vfy" type="checkbox" style="width:auto;margin:.2rem 0 0;flex:0 0 auto;accent-color:var(--deep)" onchange="pckToggleVerify(this)">' +
      '<span><b>I verify</b> that I carefully checked this receipt, confirmed the amount (<b>' + pckMoney(p.amount) + '</b>), date, and 13-digit reference number match our ' + methodLbl + ' history with no discrepancies' + (dup.length ? ' <b style="color:var(--red)">(including checking the duplicate reference warning above)</b>' : '') + '.</span>' +
    '</label></div>';
  modal('<h3>Check payment · ' + esc(a.code) + '</h3>' +
    '<p class="mute" style="margin-top:0">' + esc(a.customer_name) + ' · ' + pckWhen(a.start_at) + '<br>Expected <b>' + pckMoney(p.amount) + '</b> via ' + methodLbl + ' (' + (p.pay_option === "full" ? "full payment" : "down payment") + ')</p>' + pastWarn + refLine +
    (pdf
      ? '<iframe src="' + esc(url) + '" title="Payment receipt (PDF)" style="display:block;width:100%;height:60vh;border:1px solid var(--line);border-radius:10px;background:#fff"></iframe>' +
        '<p style="margin:.4rem 0"><a class="btn w sm" href="' + esc(url) + '" target="_blank" rel="noopener">Open the PDF in a new tab</a></p>'
      : '<a href="' + esc(url) + '" target="_blank" rel="noopener"><img src="' + esc(url) + '" alt="Payment receipt" style="display:block;width:100%;max-height:60vh;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff"></a>') +
    '<small class="mute">' + (pdf ? "This receipt is a PDF." : "Tap the image to open it full size.") + ' Compare the amount and 13-digit reference number with your GCash history.</small>' +
    verifyBox +
    MF('<button class="btn w" onclick="modal()">Close</button><button class="btn w" onclick="pckReupload(\'' + id + '\')">Ask to re-upload</button><button class="btn w" onclick="pckReject(\'' + id + '\')">Reject &amp; cancel</button><button class="btn" id="pck_ok" disabled onclick="pckApprove(\'' + id + '\')">Approve</button>'));
}

function pckToggleVerify(cb) {
  var btn = document.getElementById("pck_ok");
  if (btn) btn.disabled = !(cb && cb.checked);
}

async function pckApprove(id) {
  var cb = document.getElementById("pck_vfy");
  if (cb && !cb.checked) return toast("Please tick 'I verify' after checking the receipt before approving.");
  var p = PCK.list.find(function (x) { return x.id === id; }), a = (p && p.appointments) || {};
  var late = a.start_at && new Date(a.start_at) < new Date();
  try {
    await FN.reviewPayment(id, true);
    if (window.FN_SYNC) FN_SYNC.emit("appts", { payment: id });
    modal(); toast(late ? "Payment approved. The booking time has passed, so check the customer in or reschedule " + (a.code || "the booking") + " now." : "Payment approved. The booking is confirmed.");
  } catch (e) { toast(pckErr(e)); }
  await pckSyncHost();
}

function pckReupload(id) {
  modal('<h3>Ask for a clearer receipt?</h3><p class="mute">The booking stays held for 15 minutes so the customer can upload a better screenshot or fix the reference number without losing their slot.</p>' +
    '<label for="pck_ru">What should the customer fix?</label><select id="pck_ru_pick" onchange="document.getElementById(\'pck_ru\').value=this.value"><option value="">Choose a reason…</option><option>Receipt is blurry or cropped</option><option>Reference number is not visible</option><option>Reference number does not match the screenshot</option><option>Wrong screenshot uploaded</option></select>' +
    '<input id="pck_ru" placeholder="Or type your own message" maxlength="200">' +
    MF('<button class="btn w" onclick="pckView(\'' + id + '\')">Back</button><button class="btn" onclick="pckReuploadGo(\'' + id + '\')">Send re-upload request</button>'));
}

async function pckReuploadGo(id) {
  var r = (document.getElementById("pck_ru").value || "").trim();
  if (r.length < 3) return toast("Tell the customer what needs to be fixed.");
  try {
    await FN.requestReceiptReupload(id, r, 15);
    if (window.FN_SYNC) FN_SYNC.emit("appts", { payment: id });
    modal(); toast("Re-upload requested. The customer has 15 minutes to send a new receipt.");
  } catch (e) { toast(pckErr(e)); }
  await pckSyncHost();
}

function pckReject(id) {
  modal('<h3>Reject this payment?</h3><p class="mute">The booking will be cancelled, the time slot released, and the customer will see your reason.</p>' +
    '<label for="pck_r">Reason</label><select id="pck_r_pick" onchange="document.getElementById(\'pck_r\').value=this.value"><option value="">Choose a reason…</option><option>Payment not received</option><option>Amount does not match</option><option>Receipt is unclear or unreadable</option><option>Receipt was already used</option></select>' +
    '<input id="pck_r" placeholder="Or type your own reason" maxlength="200">' +
    MF('<button class="btn w" onclick="pckView(\'' + id + '\')">Back</button><button class="btn" onclick="pckRejectGo(\'' + id + '\')">Reject payment</button>'));
}

async function pckRejectGo(id) {
  var r = (document.getElementById("pck_r").value || "").trim();
  if (r.length < 3) return toast("Enter a reason for the customer.");
  try {
    await FN.reviewPayment(id, false, r);
    if (window.FN_SYNC) FN_SYNC.emit("appts", { payment: id });
    modal(); toast("Payment rejected. The customer has been told.");
  } catch (e) { toast(pckErr(e)); }
  await pckSyncHost();
}

function pckErr(e) {
  var m = String((e && e.message) || "");
  if (/ALREADY_REVIEWED/.test(m)) return "Someone already checked this payment.";
  if (/NOT_AWAITING_PAYMENT/.test(m)) return "This booking is no longer waiting for payment.";
  if (/FORBIDDEN/.test(m)) return "Your account can't approve payments.";
  return m || "Something went wrong.";
}

/* ---------- menu counts (#5): how many receipts and reschedule requests are waiting ---------- */
var APPR_TAB = "pay";
function navCount(k) {
  var n = k === "pay" ? PCK.list.length
    : k === "resched" ? RSQ.list.length
    : k === "appr" ? PCK.list.length + RSQ.list.length
    : 0;
  return n ? ' <span class="nbadge" title="' + n + ' waiting">' + n + "</span>" : "";
}
function apprHTML() {
  var tabs = '<div class="subtabs">' +
    '<button type="button" class="subtab' + (APPR_TAB === "pay" ? " on" : "") + '" onclick="APPR_TAB=\'pay\';render()">Payment checks' + navCount("pay") + '</button>' +
    '<button type="button" class="subtab' + (APPR_TAB === "resched" ? " on" : "") + '" onclick="APPR_TAB=\'resched\';render()">Reschedule requests' + navCount("resched") + '</button>' +
    '</div>';
  return tabs + (APPR_TAB === "resched" ? rsqHTML() : pckHTML());
}
// Reloads both lists quietly; true when a count changed (so the page only redraws when needed).
async function countsLoad() {
  var before = PCK.list.length + "|" + RSQ.list.length;
  await Promise.all([pckLoad(true), rsqLoad(true)]);
  return before !== PCK.list.length + "|" + RSQ.list.length;
}

/* ---------- "Reschedule requests": customers ask to move a booking; staff approve or decline ---------- */
var RSQ = { list: [], loaded: false, loading: false, err: "" };

function rsqTech(id) {
  if (!id) return "Any available technician";
  var L = (typeof TE !== "undefined" && TE && TE.length) ? TE : (typeof DB !== "undefined" && DB.TE) || [];
  var t = L.find(function (x) { return x.id === id; });
  return t ? t.n : "Technician #" + id;
}
function rsqSpan(a, b, tech) {
  var t = function (iso) { return new Date(iso).toLocaleTimeString("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }); };
  var d = new Date(a).toLocaleDateString("en-PH", { timeZone: "Asia/Manila", weekday: "short", month: "short", day: "numeric" });
  return "<b>" + d + "</b>, " + t(a) + " to " + t(b) + "<br><small>" + esc(rsqTech(tech)) + "</small>";
}

async function rsqLoad(quiet) {
  if (RSQ.loading) { RSQ.again = true; return RSQ.running; }   // same "go round once more" rule as pckLoad
  RSQ.loading = true;
  RSQ.running = (async function () {
    do {
      RSQ.again = false;
      try { RSQ.list = await (quiet ? FN.raw || FN : FN).pendingReschedules(); RSQ.err = ""; }
      catch (e) { RSQ.err = (e && e.message) || "Could not load reschedule requests."; }
      quiet = true;
    } while (RSQ.again);
    RSQ.loaded = true; RSQ.loading = false;
  })();
  return RSQ.running;
}

function rsqHTML() {
  if (!RSQ.loaded) { rsqLoad().then(render); return '<p class="mute">Loading reschedule requests…</p>'; }
  var head = '<div class="row" style="justify-content:space-between;margin-bottom:.8rem"><p class="mute" style="margin:0">Customers asked to move these bookings. The requested time is held until you decide. Check the technician and the day\'s schedule, then approve or decline.</p><button class="btn w" onclick="rsqLoad().then(render)">Refresh</button></div>';
  if (RSQ.err) return head + '<div class="msg">' + esc(RSQ.err) + '</div>';
  if (!RSQ.list.length) return head + '<div class="card"><p class="mute" style="margin:0">No reschedule requests waiting.</p></div>';
  var rows = RSQ.list.map(function (r) {
    var a = r.appointments, svc = (a.appointment_items || []).map(function (i) { return i.name; }).join(", ");
    return '<tr><td class="nowrap"><b>' + esc(a.customer_name) + '</b><br><small class="mute">' + esc(a.code) + ' · ' + esc(a.customer_phone || "") + '</small></td>' +
      '<td class="svc-col">' + esc(svc) + '</td>' +
      '<td class="nowrap">' + rsqSpan(r.old_start, r.old_end, r.old_tech) + '</td>' +
      '<td class="nowrap">' + rsqSpan(r.new_start, r.new_end, r.new_tech) + '</td>' +
      '<td class="nowrap">' + pckSent(r.created_at) + '</td>' +
      '<td><div class="row" style="flex-wrap:nowrap;justify-content:flex-end;gap:.35rem"><button class="btn w sm" onclick="rsqDecline(\'' + r.id + '\')">Decline</button><button class="btn sm" onclick="rsqApprove(\'' + r.id + '\')">Approve</button></div></td></tr>';
  }).join("");
  return head + '<div class="card"><div class="tbl"><table><tr><th>Customer</th><th>Services</th><th>Current time</th><th>Requested time</th><th>Sent</th><th style="text-align:right">Actions</th></tr>' + rows + '</table></div></div>';
}

function rsqApprove(id) {
  var r = RSQ.list.find(function (x) { return x.id === id; });
  if (!r) return;
  modal('<h3>Approve this reschedule?</h3><p>' + esc(r.appointments.customer_name) + ' · ' + esc(r.appointments.code) + '</p>' +
    '<dl class="sumlist"><dt>From</dt><dd>' + rsqSpan(r.old_start, r.old_end, r.old_tech) + '</dd><dt>To</dt><dd>' + rsqSpan(r.new_start, r.new_end, r.new_tech) + '</dd></dl>' +
    '<p class="mute">The booking moves to the new time and the customer is notified.</p>' +
    MF('<button class="btn w" onclick="modal()">Back</button><button class="btn" onclick="rsqApproveGo(\'' + id + '\')">Approve</button>'));
}
async function rsqApproveGo(id) {
  try { await FN.reviewReschedule(id, true); if (window.FN_SYNC) FN_SYNC.emit("appts", { reschedule: id }); modal(); toast("Reschedule approved. The booking has been moved."); }
  catch (e) { modal(); toast(rsqErr(e)); }
  await pckSyncHost();
}

function rsqDecline(id) {
  modal('<h3>Decline this reschedule?</h3><p class="mute">The booking keeps its current time and the customer will see your reason.</p>' +
    '<label for="rsq_r_pick">Reason</label><select id="rsq_r_pick" onchange="document.getElementById(\'rsq_r\').value=this.value"><option value="">Choose a reason…</option><option>That time is no longer available</option><option>The technician is not available then</option><option>Too close to the appointment time</option><option>Please call the salon to arrange a new time</option></select>' +
    '<input id="rsq_r" placeholder="Or type your own reason" maxlength="200">' +
    MF('<button class="btn w" onclick="modal()">Back</button><button class="btn" onclick="rsqDeclineGo(\'' + id + '\')">Decline request</button>'));
}
async function rsqDeclineGo(id) {
  var reason = (document.getElementById("rsq_r").value || "").trim();
  if (reason.length < 3) return toast("Enter a reason for the customer.");
  try { await FN.reviewReschedule(id, false, reason); if (window.FN_SYNC) FN_SYNC.emit("appts", { reschedule: id }); modal(); toast("Request declined. The customer has been told."); }
  catch (e) { modal(); toast(rsqErr(e)); }
  await pckSyncHost();
}
function rsqErr(e) {
  var m = String((e && e.message) || "");
  if (/SLOT_UNAVAILABLE|just taken/i.test(m)) return "That time is no longer free. Decline the request so the customer can pick another time.";
  if (/ALREADY_REVIEWED|already handled/i.test(m)) return "Someone already handled this request.";
  if (/NOT_RESCHEDULABLE|no longer be rescheduled/i.test(m)) return "This booking can no longer be moved.";
  return m || "Something went wrong.";
}

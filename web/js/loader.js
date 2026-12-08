/*
 * Fairytale loading screen (classic script, no imports; load it BEFORE the module scripts).
 *
 * Idea: every call that talks to the database goes through Loader.wrap(FN). While ANY call is in flight a
 * full-screen loading screen blocks the page, and it only goes away after the code that awaited the data has
 * had time to render it. So the user never sees half-loaded or stale screens, and can't double-click while
 * something is processing.
 *
 *   window.FN = Loader.wrap({ ...api });   // every async function in the object is tracked automatically
 *   FN.raw.someCall()                      // same call WITHOUT a loading screen (silent background refresh)
 *   Loader.run("Saving…", async () => {})  // for non-FN work you also want covered
 *   Loader.endInitial()                    // call once, after the first render, to drop the start-up screen
 */
(function () {
  "use strict";

  // ---- tuning ---------------------------------------------------------------------------------------------
  var MIN_VISIBLE_MS = 320;   // once shown, stay at least this long (prevents a one-frame flash on fast calls)
  var HIDE_GRACE_MS = 140;    // wait after the last call settles so the caller can render before we reveal
  var FADE_MS = 220;
  var STICKY_MS = 8000;       // after a redirecting call (payment checkout) keep the screen up while the browser navigates
  var SLOW_MS = 1500;         // after start-up, clicks never flash the loading screen: it only appears if a call is still
                              // running after this long. Until then an invisible shield just blocks double-clicks.

  // Friendly text per call; anything not listed shows DEFAULT_LABEL.
  var DEFAULT_LABEL = "Just a moment…";
  var LABELS = {
    loadCatalog: "Gathering services & prices…",
    getSlots: "Checking available times…",
    createHold: "Reserving your slot…",
    uploadReference: "Uploading your reference photo…",
    submitReview: "Saving your review…",
    recordCommissionPayout: "Recording commission payout…",
    myAppointments: "Loading your appointments…",
    cancelMyBooking: "Cancelling your appointment…",
    rescheduleMyBooking: "Sending your request…",
    cancelMyReschedule: "Withdrawing your request…",
    myAppointmentHistory: "Loading details…",
    signIn: "Signing you in…",
    signUp: "Creating your account…",
    signOut: "Signing you out…",
    myProfile: "Loading your profile…",
    saveProfile: "Saving your details…",
    setAvatar: "Uploading your photo…",
    removeAvatar: "Removing your photo…",
    changeEmail: "Updating your email…",
    emailInUse: "Checking that email…",
    usernameAvailable: "Checking that username…",
    requirePortalRole: "Checking your access…",
    myHomePortal: "Opening your portal…",
    sendPasswordReset: "Sending the reset link…",
    recoveryFromUrl: "Opening your reset link…",
    updatePassword: "Saving your new password…",
    ownerAppointments: "Loading appointments…",
    ownerWalkinSales: "Loading walk-in sales…",
    profileNames: "Loading appointments…",
    dashboard: "Crunching the numbers…",
    exportAll: "Preparing your backup…",
    rescheduleAppointment: "Rescheduling appointment…",
    requestReceiptReupload: "Requesting a clearer receipt…",
    eodExpected: "Calculating shift totals…",
    closeShift: "Saving end-of-day closing…",
    listShiftClosings: "Loading shift closings…",
    listStaff: "Loading your team…",
    addStaffByEmail: "Adding team member…",
    appointmentHistory: "Loading history…",
    allPayments: "Loading payments…",
    auditLog: "Loading activity log…",
    appointmentsForDay: "Loading the day's appointments…",
    allAppointments: "Loading all appointments…",
    staffCreateBooking: "Booking the appointment…",
    walkinQueue: "Loading the walk-in queue…",
    todaysSales: "Loading today's sales…",
    customers: "Searching customers…",
    customerAppointments: "Loading history…",
    setStatus: "Updating appointment…",
    completeAppointment: "Marking as completed…",
    assign: "Assigning technician…",
    addWalkin: "Adding walk-in…",
    checkinWalkin: "Checking in walk-in…",
    removeWalkin: "Removing walk-in…",
    createInvoice: "Saving invoice…",
    recordCounterPayment: "Recording payment…",
    voidOpenSale: "Voiding invoice…",
    receipt: "Loading receipt…",
    loadGallery: "Loading photos…",
    addGalleryPhoto: "Uploading your photo…",
    replaceGalleryPhoto: "Replacing photo…",
    updateGalleryItem: "Saving…",
    moveGalleryItem: "Reordering photos…",
    deleteGalleryItem: "Removing photo…",
    insertService: "Adding service…",
    updateService: "Saving service…",
    deleteService: "Removing service…",
    saveServiceImage: "Uploading picture…",
    clearServiceImage: "Removing picture…",
    submitReceipt: "Sending your receipt…",
    receiptUrl: "Opening receipt…",
    pendingReceipts: "Loading payments to check…",
    reviewPayment: "Saving your decision…",
    savePaymentQr: "Uploading QR code…",
    pendingReschedules: "Loading reschedule requests…",
    reviewReschedule: "Saving your decision…"
  };
  // Calls that end in a full-page redirect: keep the screen up instead of flashing the old page.
  var STICKY = {};

  // ---- DOM ------------------------------------------------------------------------------------------------
  var CSS =
    "#fn-loader{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:1.5rem;" +
    "background:color-mix(in srgb,var(--bg,#faf8f3) 88%,transparent);" +
    "-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);" +
    "opacity:0;visibility:hidden;pointer-events:none;transition:opacity " + FADE_MS + "ms ease,visibility 0s linear " + FADE_MS + "ms;" +
    "font-family:Poppins,system-ui,sans-serif;color:var(--ink,#2e3328)}" +
    "#fn-loader.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity " + FADE_MS + "ms ease,visibility 0s}" +
    "#fn-loader.quiet{visibility:visible;pointer-events:auto;cursor:progress;transition:none}" +
    "#fn-loader .fn-box{display:flex;flex-direction:column;align-items:center;gap:1rem;text-align:center;max-width:280px}" +
    "#fn-loader .fn-orb{position:relative;width:88px;height:88px;display:grid;place-items:center}" +
    "#fn-loader .fn-ring{position:absolute;inset:0;border-radius:50%;border:2px solid var(--line,#e8e4d8);" +
    "border-top-color:var(--red,#c43d36);border-right-color:var(--deep,#4e6240);animation:fn-spin 1.1s linear infinite}" +
    "#fn-loader .fn-lg{width:58px;height:58px;border-radius:50%;background:var(--pink,#fbe6e6);display:grid;place-items:center;" +
    "font:italic 2rem 'DM Serif Display',serif;color:var(--red,#c43d36);animation:fn-pulse 1.8s ease-in-out infinite}" +
    "#fn-loader .fn-sp{position:absolute;width:7px;height:7px;border-radius:50%;background:var(--head,#7a6a48);opacity:.0;animation:fn-twinkle 1.8s ease-in-out infinite}" +
    "#fn-loader .fn-sp:nth-child(3){top:2px;right:6px}" +
    "#fn-loader .fn-sp:nth-child(4){bottom:6px;left:0;animation-delay:.6s;background:var(--deep,#4e6240)}" +
    "#fn-loader .fn-sp:nth-child(5){bottom:0;right:14px;animation-delay:1.2s;background:var(--red,#c43d36)}" +
    "#fn-loader .fn-name{font:italic 1.25rem 'DM Serif Display',serif;color:var(--head,#7a6a48);line-height:1}" +
    "#fn-loader .fn-msg{font-size:.85rem;color:var(--mute,#6f7466);min-height:1.3em}" +
    "@keyframes fn-spin{to{transform:rotate(360deg)}}" +
    "@keyframes fn-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}" +
    "@keyframes fn-twinkle{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:.9;transform:scale(1)}}" +
    "@media print{#fn-loader{display:none!important}}" +
    "@media (prefers-reduced-motion:reduce){#fn-loader .fn-ring{animation-duration:2.6s}#fn-loader .fn-lg,#fn-loader .fn-sp{animation:none}#fn-loader .fn-sp{opacity:.5}}";

  var style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  var el = document.createElement("div");
  el.id = "fn-loader";
  el.className = "on";                               // visible from the very first paint (start-up)
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.innerHTML =
    '<div class="fn-box"><div class="fn-orb"><span class="fn-ring"></span><span class="fn-lg">f</span>' +
    '<span class="fn-sp"></span><span class="fn-sp"></span><span class="fn-sp"></span></div>' +
    '<div class="fn-name">fairytale</div><div class="fn-msg">Opening the salon…</div></div>';
  var msg = el.querySelector(".fn-msg");

  function mount() { if (!el.parentNode) document.body.appendChild(el); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);

  // ---- state ----------------------------------------------------------------------------------------------
  var pending = 1;            // 1 = the start-up screen, released by endInitial()
  var initial = true;
  var shownAt = Date.now();
  var hideTimer = null;
  var stickyUntil = 0;
  var HIDE_NOW = false;
  var slowTimer = null;

  function reveal() {
    clearTimeout(slowTimer);
    el.classList.remove("quiet");
    if (!el.classList.contains("on")) { shownAt = Date.now(); el.classList.add("on"); }
  }
  function show(label) {
    clearTimeout(hideTimer);
    if (label) msg.textContent = label;
    document.body && document.body.setAttribute("aria-busy", "true");
    if (initial || el.classList.contains("on")) { reveal(); return; }
    // Quick actions after start-up: no animation, only an invisible click shield; show the screen if it gets slow.
    if (!el.classList.contains("quiet")) { el.classList.add("quiet"); clearTimeout(slowTimer); slowTimer = setTimeout(reveal, SLOW_MS); }
  }
  function scheduleHide() {
    clearTimeout(hideTimer);
    var wait = HIDE_NOW || !el.classList.contains("on") ? 0 : Math.max(HIDE_GRACE_MS, MIN_VISIBLE_MS - (Date.now() - shownAt), stickyUntil - Date.now());
    HIDE_NOW = false;
    hideTimer = setTimeout(function () {
      if (pending > 0) return;                       // another call started during the grace period
      clearTimeout(slowTimer);
      el.classList.remove("on", "quiet");
      document.body && document.body.removeAttribute("aria-busy");
    }, wait);
  }
  function begin(label) {
    pending++;
    show(label || DEFAULT_LABEL);
    var done = false;
    return function end() {
      if (done) return;
      done = true;
      pending = Math.max(0, pending - 1);
      if (pending === 0) scheduleHide();
    };
  }

  // ---- public API -----------------------------------------------------------------------------------------
  function run(label, fn) {
    var end = begin(label);
    var p;
    try { p = Promise.resolve(fn()); } catch (e) { end(); throw e; }
    return p.then(function (v) { end(); return v; }, function (e) { end(); throw e; });
  }

  function wrap(api) {
    var out = {};
    Object.keys(api).forEach(function (name) {
      var f = api[name];
      if (typeof f !== "function") { out[name] = f; return; }
      out[name] = function () {
        var r = f.apply(this, arguments);
        // Synchronous helpers (realtime subscriptions, key resets, ...) return non-promises: leave them alone.
        if (!r || typeof r.then !== "function") return r;
        var end = begin(LABELS[name]);
        return r.then(
          function (v) {
            if (STICKY[name]) { stickyUntil = Date.now() + STICKY_MS; reveal(); }
            end(); return v;
          },
          function (e) { end(); throw e; }
        );
      };
    });
    out.raw = api;                                   // untracked access for silent background refreshes
    return out;
  }

  // now = true: the page is already rendered, so fade the start-up screen out straight away (no minimum time).
  function endInitial(now) {
    if (!initial) return;
    initial = false;
    pending = Math.max(0, pending - 1);
    if (pending !== 0) return;
    if (now) { shownAt = 0; HIDE_NOW = true; }
    scheduleHide();
  }

  function reset() {
    pending = 0; initial = false; stickyUntil = 0;
    clearTimeout(hideTimer); clearTimeout(slowTimer);
    el.classList.remove("on", "quiet");
    document.body && document.body.removeAttribute("aria-busy");
  }

  // Clear any stuck loading overlay when returning via browser Back/Forward cache (e.g. after Google OAuth).
  window.addEventListener("pageshow", function (ev) {
    if (ev.persisted) reset();
  });

  // Safety net: never leave a user staring at a spinner if something hangs.
  setInterval(function () {
    if (el.classList.contains("on") && Date.now() - shownAt > 60000) { reset(); }
  }, 5000);

  window.Loader = { wrap: wrap, run: run, begin: begin, endInitial: endInitial, reset: reset, setLabel: function (t) { msg.textContent = t; } };
})();

/*
 * "New booking" for customers who call or message the salon. Shared by the staff and owner portals
 * (classic script, load BEFORE the page script). Uses the page's own globals: FN, modal, MF, toast, esc, render, DB.
 * The booking is confirmed right away and paid at the salon. The database re-checks the time slot.
 */
var PB = null;

function pbToday() {
  var p = {};
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
  return p.year + "-" + p.month + "-" + p.day;
}
function pbKey() { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()).replace(/-/g, ""); }
function pbMoney(n) { return "₱" + Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function pbTime(m) { var h = Math.floor(m / 60); return (h % 12 || 12) + ":" + String(m % 60).padStart(2, "0") + (h < 12 ? " AM" : " PM"); }
function pbDur(m) { var h = Math.floor(m / 60), r = Math.round(m % 60); return h ? h + (h === 1 ? " hr" : " hrs") + (r ? " " + r + " mins" : "") : r + " mins"; }
function pbDay(d) { return new Date(d + "T00:00").toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" }); }
function pbServices() { return (DB.SV || []).filter(function (s) { return s.on !== false; }); }
function pbTechs() {
  var L = (typeof TE !== "undefined" && TE && TE.length) ? TE : (DB.TE || []);
  return L.filter(function (t) { return t.on !== false; });
}
function pbSel() { return pbServices().filter(function (s) { return PB.sel.indexOf(s.id) >= 0; }); }
function pbMins() { return pbSel().reduce(function (t, s) { return t + (s.dx || s.d || 0); }, 0); }
function pbAddOn(s) { return /add-on/i.test(s.g || ""); }

function pbNowMin() {
  var p = {};
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
  return (+p.hour || 0) * 60 + (+p.minute || 0);
}
function pbMinOf(iso) {
  var p = {};
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; });
  return (+p.hour || 0) * 60 + (+p.minute || 0);
}
function pbSalonClosed() {
  var h = (typeof DB !== "undefined" && DB.hours) || { o: 600, c: 1110 };
  var days = (typeof DB !== "undefined" && DB.openDays) || [1, 2, 3, 4, 5, 6];
  var offs = (typeof DB !== "undefined" && DB.off) || [];
  var t = pbToday(), nowM = pbNowMin(), dow = new Date(t + "T00:00:00+08:00").getDay();
  if (offs.indexOf(t) >= 0) return "Today is marked as a salon day off.";
  if (days.indexOf(dow) < 0) return "The salon is closed today.";
  if (nowM < h.o || nowM >= h.c) return "Salon is currently outside operating hours (" + pbTime(h.o) + " – " + pbTime(h.c) + ").";
  return "";
}
var PB_DP_MIN = 250; // same threshold as DP_MIN in customer.js and migration 0042
function pbDefaultDep(price) {
  var base = (typeof DB !== "undefined" && +DB.dep > 0) ? +DB.dep : 250;
  return price > 0 ? Math.min(base, price) : base;
}
function pbPayOptFor(price, opt) {
  return price >= PB_DP_MIN ? (opt === "full" ? "full" : "down") : "full";
}
function pbPayAmt(price, opt) {
  if (!(price > 0)) return 0;
  return pbPayOptFor(price, opt) === "full" ? price : pbDefaultDep(price);
}
function pbOpen(mode) {
  var cats = [];
  pbServices().forEach(function (s) { if (cats.indexOf(s.g) < 0) cats.push(s.g); });
  var isAppt = mode === "account" || mode === "existing" || mode === "appt";
  PB = { mode: isAppt ? "appt" : "walkin", ctype: isAppt ? "account" : "guest", q: "", found: null, cust: null,
    name: "", phone: "", email: "", notes: "", sel: [], cat: cats[0] || "", tech: 0,
    date: pbToday(), slot: null, slots: null, slotsKey: "", dayBusy: null, dayKey: "",
    payOpt: "down", depMethod: "cash", depRef: "",
    err: "", busy: false, review: false, force: false, idem: pbKey() };
  pbDraw();
}

// Realtime: a booking changed somewhere (e.g. a reschedule was approved and freed its old time), so reload the
// free times of an open phone-booking form without flashing "loading".
function pbRefreshSlots() {
  if (!PB || PB.review || !document.querySelector("#md .pb")) return;
  PB.slotsKey = ""; PB.dayKey = "";
  pbLoadDay(true);
  pbLoadSlots(true);
}

function pbLoadDay(quiet) {
  if (!PB || !PB.date || !FN.dayTechnicianSchedule) return;
  var key = PB.date;
  if (PB.dayKey === key) return;
  PB.dayKey = key;
  if (!quiet || !Array.isArray(PB.dayBusy)) PB.dayBusy = "loading";
  (FN.raw || FN).dayTechnicianSchedule(PB.date).then(function (rows) {
    if (!PB || PB.dayKey !== key) return;
    PB.dayBusy = (rows || []).map(function (r) {
      return { tech: r.technician_id || 0, s: pbMinOf(r.start_at), e: pbMinOf(r.end_at), who: r.customer_name || "", st: r.status };
    });
    if (document.querySelector("#md .pb")) pbDraw();
  }, function () { if (PB && PB.dayKey === key) { PB.dayBusy = []; if (document.querySelector("#md .pb")) pbDraw(); } });
}

// Loads free times for the chosen services, technician and date (each answer is matched to its question).
function pbLoadSlots(quiet) {
  var mins = pbMins();
  if (!PB || !mins || !PB.date) { if (PB) { PB.slots = null; PB.slotsKey = ""; } return; }
  var key = PB.date + "|" + mins + "|" + PB.tech;
  if (PB.slotsKey === key) return;
  PB.slotsKey = key; if (!quiet || !Array.isArray(PB.slots)) PB.slots = "loading";
  (FN.raw || FN).slotsFor(PB.date, mins, PB.tech).then(function (L) {
    if (!PB || PB.slotsKey !== key) return;
    PB.slots = L;
    if (!document.querySelector("#md .pb")) return; // the form was closed or is on the review screen
    if (PB.slot != null && L.indexOf(PB.slot) < 0) PB.slot = null;
    pbDraw();
  }, function () { if (PB && PB.slotsKey === key) { PB.slots = []; PB.err = "Could not load the free times. Try again."; if (document.querySelector("#md .pb")) pbDraw(); } });
}

function pbDraw() {
  if (!PB) return;
  if (PB.review) return pbReviewDraw();
  var isWalkin = PB.mode === "walkin";
  var isGuestAppt = !isWalkin && PB.ctype === "guest";
  if (isWalkin) PB.date = pbToday();
  pbLoadDay();
  if (!isWalkin) pbLoadSlots();
  var sv = pbServices(), cats = [], sel = pbSel(), mins = pbMins();
  sv.forEach(function (s) { if (cats.indexOf(s.g) < 0) cats.push(s.g); });
  var onlyAdd = sel.length > 0 && sel.every(pbAddOn);
  var price = sel.reduce(function (t, s) { return t + (s.p || 0); }, 0), priceMax = sel.reduce(function (t, s) { return t + (s.px || s.p || 0); }, 0);
  var effOpt = pbPayOptFor(price, PB.payOpt);
  var depVal = pbPayAmt(price, effOpt);
  var dow = new Date(PB.date + "T00:00:00+08:00").getDay();
  var busyList = Array.isArray(PB.dayBusy) ? PB.dayBusy : [];
  var techs = pbTechs();
  var nowM = pbNowMin();
  var checkStart = isWalkin ? nowM : PB.slot;
  var openTechs = techs.filter(function (t) {
    if (t.off === dow) return false;
    if (checkStart == null || !mins) return true;
    return !busyList.some(function (b) { return b.tech === t.id && b.s < checkStart + mins && checkStart < b.e; });
  });
  var hiddenCnt = techs.length - openTechs.length;
  if (PB.tech && !openTechs.some(function (t) { return t.id === PB.tech; })) PB.tech = 0;
  var techCards = !sel.length || (!isWalkin && PB.slot == null)
    ? '<p class="mute" style="margin:.3rem 0">' + (isWalkin ? "Pick the services above to see technicians open right now." : "Pick services and a start time above to see open technicians for that slot.") + '</p>'
    : !openTechs.length
      ? '<div class="msg">No technicians are open ' + (isWalkin ? "right now (" + pbTime(nowM) + ")" : "at " + pbTime(PB.slot) + "–" + pbTime(PB.slot + mins)) + ".</div>"
      : '<div class="pb-techs"><button type="button" class="pb-tech ' + (PB.tech === 0 ? "on" : "") + '" onclick="pbPickTech(0)"><div><b>Any available technician</b><small>' + openTechs.length + ' technician' + (openTechs.length === 1 ? "" : "s") + ' open ' + (isWalkin ? "right now" : "at this time") + '</small></div><span class="pb-tag open">Open</span></button>' +
        openTechs.map(function (t) {
          var mine = busyList.filter(function (b) { return b.tech === t.id; });
          var schedTxt = mine.length ? "Other bookings: " + mine.map(function (b) { return pbTime(b.s) + "–" + pbTime(b.e); }).join(", ") : "Free all day";
          return '<button type="button" class="pb-tech ' + (PB.tech === t.id ? "on" : "") + '" onclick="pbPickTech(' + t.id + ')"><div><b>' + esc(t.n) + (t.sp ? ' <small style="font-weight:400">· ' + esc(t.sp) + "</small>" : "") + '</b><small>' + schedTxt + '</small></div><span class="pb-tag open">Open</span></button>';
        }).join("") + '</div>' + (hiddenCnt ? '<small class="mute">' + hiddenCnt + ' technician' + (hiddenCnt === 1 ? " is" : "s are") + ' busy or off ' + (isWalkin ? "right now" : "at this time") + '.</small>' : "");

  var found = PB.found === null ? "" : PB.found === "loading" ? '<small class="mute">Searching…</small>'
    : !PB.found.length ? '<small class="mute">No customer account found. Fill in the details below to book without an account.</small>'
    : '<div class="pb-found">' + PB.found.map(function (c) {
        return '<button type="button" class="pb-cust" onclick="pbUse(\'' + c.id + '\')"><b>' + esc(c.full_name || c.username || "Customer") + '</b><br><small>' + esc([c.phone, c.email].filter(Boolean).join(" · ")) + "</small></button>";
      }).join("") + "</div>";

  var times = !sel.length ? '<p class="mute" style="margin:.3rem 0">Pick the services first.</p>'
    : onlyAdd ? '<div class="msg">Nail art and add-ons are done on top of another service. Add a manicure, pedicure, gel or extension service.</div>'
    : PB.slots === "loading" || PB.slots === null ? '<p class="mute" style="margin:.3rem 0">Loading free times…</p>'
    : !PB.slots.length ? '<div class="msg">No free times that day' + (PB.tech ? " for this technician" : "") + ". Try another day" + (PB.tech ? " or “Any available technician”" : "") + ".</div>"
    : '<div class="chips" style="margin-top:.3rem">' + PB.slots.map(function (t) {
        return '<button type="button" class="chip ' + (PB.slot === t ? "on" : "") + '" onclick="PB.slot=' + t + ';PB.err=\'\';pbDraw()">' + pbTime(t) + "</button>";
      }).join("") + "</div>";

  var custFields = '<div class="pb-two"><div><label for="pb_n">Name</label><input id="pb_n" maxlength="60" value="' + esc(PB.name) + '" oninput="PB.name=this.value" placeholder="e.g. Maria Santos"></div>' +
    '<div><label for="pb_p">Mobile number</label><input id="pb_p" inputmode="numeric" maxlength="11" value="' + esc(PB.phone) + '" oninput="this.value=this.value.replace(/\\D/g,\'\');PB.phone=this.value" placeholder="09XXXXXXXXX"></div></div>' +
    '<label for="pb_e">Email (optional)</label><input id="pb_e" type="email" maxlength="120" value="' + esc(PB.email) + '" oninput="PB.email=this.value" placeholder="you@example.com">';

  var custToggle = '<div class="subtabs" style="margin:.25rem 0 .65rem">' +
    (isWalkin
      ? '<button type="button" class="subtab ' + (PB.ctype === "guest" ? "on" : "") + '" onclick="pbSetType(\'guest\')">Walk-in (no account)</button>' +
        '<button type="button" class="subtab ' + (PB.ctype === "account" ? "on" : "") + '" onclick="pbSetType(\'account\')">Customer with account</button>'
      : '<button type="button" class="subtab ' + (PB.ctype === "account" ? "on" : "") + '" onclick="pbSetType(\'account\')">Customer with account</button>' +
        '<button type="button" class="subtab ' + (PB.ctype === "guest" ? "on" : "") + '" onclick="pbSetType(\'guest\')">Walk-in (no account)</button>') +
  '</div>';

  var custSection = PB.ctype === "account"
    ? (PB.cust
        ? '<div class="msg ok" style="margin:.4rem 0">Linked to <b>' + esc(PB.cust.name) + '</b>. This ' + (isWalkin ? "walk-in" : "booking") + ' will appear in their My Appointments &amp; Loyalty Card. <a class="pr" style="cursor:pointer" onclick="PB.cust=null;PB.name=\'\';PB.phone=\'\';PB.email=\'\';pbDraw()">Change account</a></div>' + custFields
        : '<label for="pb_q">Find customer account</label><div class="row" style="justify-content:flex-start;gap:.4rem"><input id="pb_q" style="flex:1;min-width:10rem" placeholder="Search by name, mobile number, or email" value="' + esc(PB.q) + '" oninput="PB.q=this.value" onkeydown="if(event.key===\'Enter\')pbFind()"><button type="button" class="btn w sm" onclick="pbFind()">Search</button></div>' + found)
    : (isGuestAppt ? '<small class="mute" style="display:block;margin:-.2rem 0 .5rem">Book a scheduled appointment without an online account (same down payment / full payment rules as online booking).</small>' : "") + custFields;

  var depRem = Math.max(0, price - depVal);
  var payChoiceHtml = !sel.length
    ? '<p class="mute" style="margin:.3rem 0">Select services above to see the payment options.</p>'
    : price >= PB_DP_MIN
      ? '<div class="pb-techs" style="margin-bottom:.65rem">' +
          '<button type="button" class="pb-tech ' + (effOpt === "down" ? "on" : "") + '" onclick="PB.payOpt=\'down\';PB.err=\'\';pbDraw()"><div><b>Down payment</b><small>Reserve slot now and pay the rest at the salon.</small></div><b style="color:var(--deep)">' + pbMoney(pbDefaultDep(price)) + '</b></button>' +
          '<button type="button" class="pb-tech ' + (effOpt === "full" ? "on" : "") + '" onclick="PB.payOpt=\'full\';PB.err=\'\';pbDraw()"><div><b>Full payment</b><small>Pay the estimated total now.</small></div><b style="color:var(--deep)">' + pbMoney(price) + '</b></button>' +
        '</div>'
      : '<div class="card" style="padding:.6rem .8rem;margin:0 0 .65rem;background:#fff;border-color:var(--line)"><div class="row" style="justify-content:space-between;align-items:center"><div><b>Full payment</b><br><small class="mute">Bookings under ' + pbMoney(PB_DP_MIN) + ' are paid in full now.</small></div><b style="color:var(--deep);font-size:1rem">' + pbMoney(price) + '</b></div></div>';

  var depSection = isWalkin ? "" : (
    '<h4>4. Payment <span class="pill waiting" style="font-size:.68rem;vertical-align:middle;margin-left:.3rem">Required</span></h4>' +
    '<div class="card" style="padding:.75rem .85rem;margin:.2rem 0 .65rem;background:var(--bg)">' +
      payChoiceHtml +
      (sel.length
        ? '<div class="pb-two">' +
            '<div><label>Amount to pay now</label><div style="padding:.55rem .7rem;border:1px solid var(--line);border-radius:10px;background:#fff;font-size:.9rem"><b>' + pbMoney(depVal) + '</b> <small class="mute">(' + (effOpt === "full" ? "Full payment" : "Down payment") + ')</small></div></div>' +
            '<div><label for="pb_dm">Payment method</label><select id="pb_dm" onchange="PB.depMethod=this.value;PB.err=\'\';pbDraw()"><option value="cash" ' + (PB.depMethod === "cash" ? "selected" : "") + '>Cash</option><option value="gcash" ' + (PB.depMethod === "gcash" ? "selected" : "") + '>GCash</option></select></div>' +
          '</div>' +
          '<div style="margin-top:.45rem;font-size:.82rem;color:var(--mute)">Estimated total: <b>' + pbMoney(price) + '</b> · Paying now: <b>' + pbMoney(depVal) + '</b> · Remaining balance: <b>' + pbMoney(depRem) + '</b></div>'
        : "") +
    '</div>'
  );

  modal('<div class="pb"><h3>' + (isWalkin ? "New walk-in" : "New appointment") + '</h3><p class="mute" style="margin-top:0">' + (isWalkin ? "In-person walk-in guest — starts In Service immediately and pays after service." : "Scheduled appointment — same down payment / full payment rules as online booking.") + '</p>' +
    '<h4>1. ' + (isWalkin ? "Walk-in guest" : "Customer") + '</h4>' +
    custToggle + custSection +
    '<h4>2. Services</h4><select onchange="PB.cat=this.value;pbDraw()">' + cats.map(function (g) { return '<option ' + (g === PB.cat ? "selected" : "") + ">" + esc(g) + "</option>"; }).join("") + "</select>" +
    '<div class="pb-svcs">' + sv.filter(function (s) { return s.g === PB.cat; }).map(function (s) {
      return '<label class="pb-svc"><input type="checkbox" ' + (PB.sel.indexOf(s.id) >= 0 ? "checked" : "") + ' onchange="pbToggle(' + s.id + ')"><span>' + esc(s.n) + '<br><small>' + pbDur(s.dx || s.d) + "</small></span><b>" + pbMoney(s.p) + (s.px > s.p ? "+" : "") + "</b></label>";
    }).join("") + "</div>" +
    (sel.length ? '<small class="mute">Selected: <b>' + sel.map(function (s) { return esc(s.n); }).join(", ") + "</b> · " + pbDur(mins) + " · " + pbMoney(price) + (priceMax > price ? " to " + pbMoney(priceMax) : "") + "</small>" : "") +
    (isWalkin
      ? '<h4>3. Technician (available right now)</h4>' +
        '<div class="card" style="padding:.6rem .8rem;margin:.3rem 0 .6rem;background:var(--bg);font-size:.86rem"><b>Walk-in check-in time:</b> ' + pbTime(nowM) + ' (today)' + (mins ? ' · Est. ' + pbDur(mins) : '') + '</div>' +
        (PB.dayBusy === "loading" ? '<small class="mute">Checking open technicians…</small>' : techCards)
      : '<h4>3. Date, time &amp; technician</h4>' +
        '<div class="pb-two"><div><label for="pb_d">Date</label><input id="pb_d" type="date" min="' + pbToday() + '" value="' + PB.date + '" onchange="PB.date=this.value;PB.slot=null;PB.dayKey=\'\';pbDraw()"></div>' +
        '<div><label>Estimated duration</label><div style="padding:.55rem .7rem;border:1px solid var(--line);border-radius:10px;background:var(--bg);font-size:.88rem">' + (mins ? "<b>" + pbDur(mins) + "</b>" + (PB.slot != null ? " · " + pbTime(PB.slot) + "–" + pbTime(PB.slot + mins) : "") : '<span class="mute">Select services above</span>') + '</div></div></div>' +
        '<label>Available start times' + (PB.tech ? " (for " + esc((techs.find(function (x) { return x.id === PB.tech; }) || {}).n || "selected technician") + ")" : "") + '</label>' + times +
        '<label style="margin-top:.8rem">Open technicians' + (PB.slot != null && mins ? " at " + pbTime(PB.slot) + "–" + pbTime(PB.slot + mins) : "") + '</label>' +
        (PB.dayBusy === "loading" ? '<small class="mute">Checking technician schedules…</small>' : techCards)) +
    depSection +
    '<label for="pb_x">Note (optional)</label><input id="pb_x" maxlength="500" value="' + esc(PB.notes) + '" oninput="PB.notes=this.value" placeholder="e.g. design ideas, or how the customer contacted you">' +
    (PB.err ? '<div class="msg">' + esc(PB.err) + "</div>" : "") +
    MF('<button class="btn w" onclick="PB=null;modal()">Cancel</button><button class="btn" onclick="pbCheck()">' + (isWalkin ? "Review walk-in" : "Review appointment") + '</button>') + "</div>");
}

function pbPickTech(id) {
  PB.tech = id;
  PB.err = "";
  // Keep chosen time if this technician is free then; otherwise reload will clear if invalid.
  PB.slotsKey = "";
  pbDraw();
}
function pbSetType(t) {
  if (!PB) return;
  PB.ctype = t === "guest" ? "guest" : "account";
  PB.err = "";
  if (PB.ctype === "guest") { PB.cust = null; PB.found = null; PB.q = ""; }
  pbDraw();
}
function pbToggle(id) {
  var i = PB.sel.indexOf(id);
  if (i >= 0) PB.sel.splice(i, 1); else PB.sel.push(id);
  PB.slot = null; PB.err = "";
  pbDraw();
}
function pbFind() {
  var q = (PB.q || "").trim();
  if (q.length < 2) { PB.err = "Type at least 2 letters or numbers to search."; return pbDraw(); }
  PB.err = ""; PB.found = "loading"; pbDraw();
  (FN.raw || FN).findCustomers(q).then(function (L) { if (PB) { PB.found = L; if (document.querySelector("#md .pb")) pbDraw(); } },
    function () { if (PB) { PB.found = null; PB.err = "Could not search customers. Try again."; if (document.querySelector("#md .pb")) pbDraw(); } });
}
function pbUse(id) {
  var c = (PB.found || []).find(function (x) { return x.id === id; });
  if (!c) return;
  PB.cust = { id: c.id, name: c.full_name || c.username || "Customer" };
  PB.name = c.full_name || PB.name;
  PB.phone = String(c.phone || PB.phone || "").replace(/\D/g, "").slice(0, 11);
  PB.email = c.email || PB.email;
  PB.found = null; PB.q = "";
  pbDraw();
}
function pbCheck() {
  var isWalkin = PB.mode === "walkin";
  var sel = pbSel(), name = (PB.name || "").trim().replace(/\s+/g, " "), email = (PB.email || "").trim();
  var price = sel.reduce(function (t, s) { return t + (s.p || 0); }, 0);
  var effOpt = pbPayOptFor(price, PB.payOpt);
  var depAmt = isWalkin ? 0 : pbPayAmt(price, effOpt);
  PB.err = PB.ctype === "account" && !PB.cust ? "Search and select the customer's account first, or switch to Walk-in (no account)."
    : name.length < 2 ? "Enter the customer's name."
    : !/^09\d{9}$/.test(PB.phone || "") ? "Enter an 11-digit mobile number that starts with 09."
    : email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Enter a valid email address, or leave it blank."
    : !sel.length ? "Pick at least one service."
    : sel.every(pbAddOn) ? "Add a manicure, pedicure, gel or extension service before nail art or add-ons."
    : !isWalkin && PB.slot == null ? "Pick a time."
    : !isWalkin && !(depAmt > 0) ? "Payment amount could not be calculated." : "";
  if (PB.err) return pbDraw();
  PB.name = name; PB.email = email; PB.payOpt = effOpt; PB.arrivedAt = pbTime(pbNowMin()); PB.review = true;
  pbDraw();
}
function pbReviewDraw() {
  var isWalkin = PB.mode === "walkin", isGuestAppt = !isWalkin && PB.ctype === "guest";
  var sel = pbSel(), t = pbTechs().find(function (x) { return x.id === PB.tech; });
  var price = sel.reduce(function (tot, s) { return tot + (s.p || 0); }, 0);
  var effOpt = pbPayOptFor(price, PB.payOpt);
  var depAmt = isWalkin ? 0 : pbPayAmt(price, effOpt);
  var closedWhy = isWalkin ? pbSalonClosed() : "";
  modal('<h3>' + (isWalkin ? "Check in walk-in?" : "Book this appointment?") + '</h3><dl class="sumlist">' +
    "<dt>Customer</dt><dd>" + esc(PB.name) + "<br><small>" + esc(PB.phone) + (PB.email ? " · " + esc(PB.email) : "") + (PB.cust ? " · linked to their account" : isGuestAppt ? " · walk-in appointment (no account)" : " · walk-in") + "</small></dd>" +
    "<dt>Services</dt><dd>" + sel.map(function (s) { return esc(s.n); }).join(", ") + "</dd>" +
    (isWalkin
      ? "<dt>Arrived at</dt><dd><b>" + esc(PB.arrivedAt || pbTime(pbNowMin())) + "</b> (Walk-in · Today)</dd>"
      : "<dt>When</dt><dd><b>" + pbDay(PB.date) + " at " + pbTime(PB.slot) + "</b> to " + pbTime(PB.slot + pbMins()) + "</dd>") +
    "<dt>Technician</dt><dd>" + (t ? esc(t.n) : "Any available technician") + "</dd>" +
    (!isWalkin
      ? "<dt>Payment</dt><dd><b>" + pbMoney(depAmt) + "</b> (" + (effOpt === "full" ? "Full payment" : "Down payment") + ") · " + (PB.depMethod === "gcash" ? "GCash" : "Cash") + "<br><small class=\"mute\">Est. remaining balance at salon: " + pbMoney(Math.max(0, price - depAmt)) + "</small></dd>"
      : "") +
    (PB.notes ? "<dt>Note</dt><dd>" + esc(PB.notes) + "</dd>" : "") + "</dl>" +
    (closedWhy ? '<div class="msg" style="margin:.6rem 0"><b>Outside salon hours:</b> ' + esc(closedWhy) + ' Confirm only if serving overtime or testing.</div>' : "") +
    '<p class="mute">' + (isWalkin ? "Recorded as an in-person walk-in and paid at the salon." : "Confirmed right away — payment is recorded and automatically deducted from the final bill." + (PB.cust ? " The customer sees it in My Appointments." : "")) + "</p>" +
    (PB.err ? '<div class="msg">' + esc(PB.err) + "</div>" : "") +
    MF('<button class="btn w" onclick="PB.review=false;pbDraw()">Back</button><button class="btn" ' + (PB.busy ? "disabled" : "") + ' onclick="pbSave(' + (closedWhy ? "true" : "false") + ')">' + (PB.busy ? "Saving…" : closedWhy ? "Start Service anyway" : isWalkin ? "Start Service" : "Book appointment") + "</button>"));
}
async function pbSave(forceHours) {
  if (!PB || PB.busy) return;
  var isWalkin = PB.mode === "walkin";
  var price = pbSel().reduce(function (tot, s) { return tot + (s.p || 0); }, 0);
  var effOpt = pbPayOptFor(price, PB.payOpt);
  var depAmt = isWalkin ? 0 : pbPayAmt(price, effOpt);
  var depMethod = !isWalkin ? PB.depMethod : null;
  PB.busy = true; PB.err = ""; pbDraw();
  try {
    var r = isWalkin && FN.staffCreateWalkin
      ? await FN.staffCreateWalkin({ serviceIds: PB.sel.slice(), date: PB.date, durationMin: pbMins(), techId: PB.tech,
          name: PB.name, phone: PB.phone, email: PB.email, notes: PB.notes, customerId: PB.cust ? PB.cust.id : null, arrivedAt: PB.arrivedAt || pbTime(pbNowMin()), force: !!forceHours, idem: PB.idem })
      : await FN.staffCreateBooking({ serviceIds: PB.sel.slice(), date: PB.date, startMin: PB.slot, techId: PB.tech,
          name: PB.name, phone: PB.phone, email: PB.email, notes: PB.notes, customerId: PB.cust ? PB.cust.id : null,
          depositAmount: depAmt, depositMethod: depMethod, idem: PB.idem });
    var a = (r && r.appointment) || {}, when = isWalkin ? "Walk-in · arrived at " + (PB.arrivedAt || pbTime(pbNowMin())) : pbDay(PB.date) + " at " + pbTime(PB.slot), who = PB.name, day = PB.date;
    PB = null;
    if (window.FN_SYNC) FN_SYNC.emit("appts", { day: day });
    if (typeof setDay === "function") { try { await setDay(day); } catch (e) { /* the list refreshes on its own */ } }
    else if (typeof loadAppts === "function") { try { await loadAppts(); } catch (e) { /* the list refreshes on its own */ } render(); }
    modal('<h3>' + (isWalkin ? "Walk-in service started" : "Appointment booked") + '</h3><p>Ticket <b>' + esc(a.code || "") + "</b> for <b>" + esc(who) + "</b> (" + esc(when) + ").</p><p class=\"mute\">" + (isWalkin ? "Status: <b>In Service</b> — open the ticket in <b>Active Queue</b> or <b>Walk-ins</b> to add mid-service add-ons or proceed to checkout." : (effOpt === "full" ? "Full payment" : "Down payment") + " recorded: <b>" + pbMoney(depAmt) + "</b> (" + (depMethod === "gcash" ? "GCash" : "Cash") + "). Deducted automatically at checkout.") + "</p>" + MF('<button class="btn" onclick="modal()">Done</button>'));
  } catch (e) {
    var m = String((e && e.message) || "");
    PB.busy = false;
    if (/SLOT_UNAVAILABLE|just taken/i.test(m)) { PB.review = false; PB.slot = null; PB.slotsKey = ""; PB.err = "That time was just taken. Pick another time."; }
    else if (/NO_TECH_AVAILABLE/i.test(m)) { PB.review = false; PB.err = "All on-duty technicians are currently busy. Try scheduling a later time slot instead."; }
    else if (/SALON_CLOSED/i.test(m)) { PB.err = "The salon is currently outside operating hours."; }
    else PB.err = m || "Something went wrong. Please try again.";
    pbDraw();
  }
}

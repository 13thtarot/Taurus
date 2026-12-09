      const $ = (q) => document.querySelector(q),
        php = (n) => "₱" + Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        pad = (n) => String(n).padStart(2, "0"),
        fmt = (d) =>
          d.getFullYear() +
          "-" +
          pad(d.getMonth() + 1) +
          "-" +
          pad(d.getDate()),
        today = () => fmt(new Date()),
        esc = (s) =>
          String(s ?? "")
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;"),
        key = (a) => a.date + String(a.start).padStart(4, "0");
      const m2t = (m) => {
        const h = Math.floor(m / 60);
        return (h % 12 || 12) + ":" + pad(m % 60) + (h < 12 ? " AM" : " PM");
      };
      

      const hsl = (h, s, l) => {
        s /= 100; l /= 100;
        const a = s * Math.min(l, 1 - l);
        const f = n => {
          const k = (n + h / 30) % 12;
          const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
          return Math.round(255 * c).toString(16).padStart(2, "0");
        };
        return "#" + f(0) + f(8) + f(4);
      };
      const svgArt = (s) => {
        const n = String(s.n || ""), g = String(s.g || "");
        const hue = (n.length * 37 + g.length * 11 + (Number(s.id) || 0) * 17) % 360;
        const colors = [
          hsl(hue, 68, 76), hsl((hue + 35) % 360, 62, 70),
          hsl((hue + 320) % 360, 58, 82), hsl((hue + 70) % 360, 55, 74),
          hsl((hue + 200) % 360, 50, 80)
        ];
        const bg = hsl(hue, 45, 94), skin = "#f2cdb8";
        const isGel = /Gel|BIAB|Soft|Luxury|Glam|Self-Care|Pamper/i.test(n);
        const isExtension = /Extension|BIAB|Luxury/i.test(n);
        const isFoot = /Pedi|Footspa/i.test(n) && !/Mani/i.test(n);
        const isRemoval = g === "Removal" || /Remov/i.test(n);
        const isKids = /Kids/i.test(n);
        const isPackage = g === "Packages" || /\+/.test(n);
        const star = (x, y, r) =>
          `<path d="M${x} ${y-r}L${x+r*.3} ${y-r*.3}L${x+r} ${y}L${x+r*.3} ${y+r*.3}L${x} ${y+r}L${x-r*.3} ${y+r*.3}L${x-r} ${y}L${x-r*.3} ${y-r*.3}Z" fill="#fff" opacity=".9"/>`;
        let art = `<rect width="160" height="120" fill="${bg}"/><circle cx="140" cy="18" r="30" fill="${colors[2]}" opacity=".5"/><circle cx="14" cy="108" r="26" fill="${colors[1]}" opacity=".35"/>`;
        if (isFoot) {
          art += `<ellipse cx="80" cy="88" rx="44" ry="26" fill="${skin}"/>`;
          art += [0,1,2,3,4].map(i => {
            const x = 44 + i * 18, y = 52 + Math.abs(i - 1) * 5 - (i === 0 ? 4 : 0);
            return `<circle cx="${x}" cy="${y}" r="${i===0?10:8}" fill="${skin}"/><circle cx="${x}" cy="${y-3}" r="${i===0?6:4.5}" fill="${colors[i%5]}"/>${isGel?`<circle cx="${x-2}" cy="${y-5}" r="1.6" fill="#fff" opacity=".8"/>`:""}`;
          }).join("");
          if (/Footspa/i.test(n)) art += `<path d="M10 100Q30 90 50 100T90 100T130 100T170 100V120H10Z" fill="#8ec9e6" opacity=".8"/>`;
        } else if (isRemoval) {
          art += `<rect x="64" y="40" width="32" height="64" rx="16" fill="${skin}"/><rect x="68" y="44" width="24" height="26" rx="10" fill="#f6e3d8"/><ellipse cx="108" cy="78" rx="22" ry="14" fill="#fff"/><path d="M40 30Q44 40 40 46Q36 40 40 30Z" fill="#7fc4e8"/>${star(122,38,7)}`;
        } else {
          const heights = [50,66,74,64,46];
          art += heights.map((height, i) => {
            const x = 18 + i * 28, y = 100 - height, nailHeight = (isExtension ? 36 : isKids ? 18 : 24) + (i === 2 ? 4 : 0);
            const color = colors[(i + (isKids ? 1 : 0)) % 5];
            return `<rect x="${x}" y="${y}" width="24" height="${height+24}" rx="12" fill="${skin}"/>${isExtension?`<path d="M${x+3} ${y+nailHeight} Q${x+3} ${y-10} ${x+12} ${y-14} Q${x+21} ${y-10} ${x+21} ${y+nailHeight}Z" fill="${color}"/>`:`<rect x="${x+3}" y="${y+4}" width="18" height="${nailHeight}" rx="8" fill="${color}"/>`}${isGel?`<rect x="${x+6}" y="${y+7}" width="3.5" height="${Math.max(8,nailHeight-8)}" rx="2" fill="#fff" opacity=".65"/>`:""}`;
          }).join("");
          if (isKids) art += star(132,26,9) + star(24,28,6);
        }
        if (isPackage) art += star(138,30,10) + star(22,24,7) + star(128,96,6);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">${art}</svg>`;
        return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      };
      // Same picture as the customer site (service-photos.js): the uploaded one, otherwise the matching studio photo.
      const svImg = (s) => {
        return (window.svPictureFor && window.svPictureFor(s)) || svgArt(s);
      };
      function togglePassword(id, button) {
        const input = document.getElementById(id);
        if (!input) return;
        input.type = input.type === "password" ? "text" : "password";
        if (button) button.textContent = input.type === "password" ? "Show" : "Hide";
      }

      const GR = [
          "Basic Care",
          "Gel Services",
          "Relaxation",
          "Nail Enhancements",
          "Packages",
          "Removal",
          "Nail Art Add-Ons",
          "Per Nail Add-Ons",
        ],
        GN = {
          "Per Nail Add-Ons":
            "Price per nail. Only applies if you prefer not to get a full set of nail art.",
        };
      const SV = [],
        TE0 = [];
      
      // In-memory view of server data, hydrated by boot(). Nothing is persisted in localStorage.
      let DB = {
        SV, TE: TE0, CATS: [], hours: { o: 600, c: 1110, ls: 720, le: 780 }, openDays: [1, 2, 3, 4, 5, 6],
        owner: null, sms: [], off: [], appts: [], q: [], users: [], staff: [], backup: null,
      };
      const TE = DB.TE;
      const save = () => {};
      let OWNP = null;
      const OWNR = () => OWNP;
      
      
      function sms(a, type, msg) {
        DB.sms = DB.sms || [];
        DB.sms.push({ t: Date.now(), to: a.phone, code: a.code, type, msg });
        if (DB.sms.length > 200) DB.sms.splice(0, DB.sms.length - 200);
        save();
      }
      const hhmm = (m) => pad(Math.floor(m / 60)) + ":" + pad(m % 60),
        DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      
      function dl(name, text, type) {
        try {
          const u = URL.createObjectURL(new Blob([text], { type }));
          const a = document.createElement("a");
          a.href = u;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(u), 1500);
          return true;
        } catch (e) {
          return false;
        }
      }
      const sess = () => null;
      async function showH(id) {
        const a = DB.appts.find((x) => x.id === id);
        if (!a) return;
        const [L, urls] = await Promise.all([
          (FN.raw || FN).appointmentHistory(id).catch(() => []),
          Promise.all((a.refs || []).map((p) => (FN.raw || FN).referenceUrl(p).catch(() => ""))),
        ]);
        const photos = urls.filter(Boolean).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Nail reference" style="display:block;width:100%;max-height:340px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff;margin-top:.4rem"></a>`).join("");
        const canMove = ["confirmed", "waiting"].includes(a.status);
        modal(
          `<h3>Booking ${esc(a.code)}</h3><p class="mute" style="margin-top:0">${esc(a.name)}${a.phone ? " · " + esc(a.phone) : ""}${a.email ? " · " + esc(a.email) : ""}<br>${esc(a.svc)} · ${a.date} ${m2t(a.start)}</p>
          ${a.notes ? `<div class="card" style="margin:.6rem 0;background:var(--bg)"><small class="mute">Customer notes</small><p style="margin:.2rem 0 0">${esc(a.notes)}</p></div>` : ""}
          ${photos ? `<h4 style="margin:.8rem 0 .2rem">Nail design reference</h4>${photos}` : ""}
          <h4 style="margin:.8rem 0 .2rem">History</h4>${L.map((h) => `<div class="row" style="border-top:1px solid var(--line);padding:.5rem 0;align-items:flex-start"><span>${esc(h.action)}<br><small>Handled by ${esc(h.actor_name || "System")}</small></span><small>${new Date(h.created_at).toLocaleString()}</small></div>`).join("") || '<p class="mute">No recorded actions yet.</p>'}${MF(`${canMove ? `<button class="btn w" onclick="ownerReschedM('${a.id}')">Reschedule</button>` : ""}${a.status === "confirmed" ? `<button class="btn w" onclick="oAskNoshow('${a.id}')">No-show</button>` : ""}${a.status === "noshow" && a.date === tdy() ? `<button class="btn w" onclick="modal();oReopenNs('${a.id}')">Reopen &amp; Check in</button>` : ""}<button class="btn w" onclick="modal()">Close</button>`)}`,
        );
      }
      function oSalonClosedReason() {
        const t = tdy(), p = Object.fromEntries(manila.formatToParts(new Date()).map((x) => [x.type, x.value])),
          nowM = +p.hour * 60 + +p.minute, dow = new Date(t + "T00:00:00+08:00").getDay(),
          h = DB.hours || { o: 600, c: 1110 };
        if ((DB.off || []).includes(t)) return "Today is marked as a salon day off.";
        if (!(DB.openDays || [1, 2, 3, 4, 5, 6]).includes(dow)) return "The salon is closed today.";
        if (nowM < h.o || nowM >= h.c) return `Salon operating hours are ${m2t(h.o)} – ${m2t(h.c)}.`;
        return "";
      }
      function oAskNoshow(id) {
        const a = DB.appts.find((x) => x.id === id);
        if (!a) return;
        modal(`<h3>Mark as No-Show? <small class="mute" style="font-size:.78rem;font-weight:500">(Step 1 of 2)</small></h3>
          <p style="margin:.25rem 0 .6rem"><b>${esc(a.name)}</b> · Ref: <b>${esc(a.code)}</b><br><small class="mute">${a.date} ${m2t(a.start)} · ${esc(a.svc)}</small></p>
          <div class="msg" style="margin:.6rem 0">Marking this booking as <b>No-Show</b> will close the appointment, release the time slot, and forfeit any paid down payment (non-refundable).</div>
          <p class="mute" style="margin:.4rem 0 0">Click continue only if you are sure the customer did not arrive.</p>
          ${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="oAskNoshowFinal('${a.id}')">Continue to final confirmation →</button>`)}`);
      }
      function oAskNoshowFinal(id) {
        const a = DB.appts.find((x) => x.id === id);
        if (!a) return;
        modal(`<h3>Final Confirmation: Mark as No-Show <small class="mute" style="font-size:.78rem;font-weight:500">(Step 2 of 2)</small></h3>
          <p style="margin:.25rem 0 .6rem"><b>${esc(a.name)}</b> · Ref: <b>${esc(a.code)}</b> (${a.date} ${m2t(a.start)})</p>
          <p class="mute" style="margin:0 0 .7rem">Please double-check that this was not an accidental click. Same-day no-shows can still be reopened if the customer arrives later today.</p>
          <label style="display:flex;align-items:flex-start;gap:.55rem;padding:.7rem .85rem;border:1px solid #e6b8b5;border-radius:10px;background:#fff7f6;cursor:pointer;margin:.4rem 0 .8rem;font-weight:400">
            <input id="o_ns_chk" type="checkbox" style="width:auto;margin:.2rem 0 0;flex:0 0 auto;accent-color:var(--red)" onchange="var b=$('#o_ns_go');if(b)b.disabled=!this.checked">
            <span>I confirm that <b>${esc(a.name)}</b> did not arrive and I want to mark this booking as <b>No-Show</b>.</span>
          </label>
          ${MF(`<button class="btn w" onclick="oAskNoshow('${a.id}')">← Back</button><button class="btn w" onclick="modal()">Cancel</button><button class="btn" id="o_ns_go" disabled onclick="oConfirmNoshow('${a.id}')">Yes, mark as No-Show</button>`)}`);
      }
      function oConfirmNoshow(id) {
        const chk = $("#o_ns_chk");
        if (!chk || !chk.checked) return toast("Please tick the confirmation box first.");
        modal();
        oSetSt(id, "noshow", true);
      }
      async function oSetSt(id, status, force) {
        const a = DB.appts.find((x) => x.id === id);
        if (status === "noshow" && !force) return oAskNoshow(id);
        if (a && ["waiting", "service"].includes(status) && !force) {
          const pNow = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
          const nowM = +pNow.hour * 60 + +pNow.minute;
          const isFutureDay = a.date > tdy();
          const isEarlyToday = a.date === tdy() && typeof a.start === "number" && nowM < a.start;
          if (isFutureDay || isEarlyToday) {
            const dateTxt = a.date ? new Date(a.date + "T00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";
            const schedLbl = `${dateTxt} at ${m2t(a.start)}`;
            const actLbl = status === "service" ? "Start service anyway" : "Check in anyway";
            return modal(`<h3>Early check-in warning</h3><p><b>${esc(a.name)}</b>'s appointment is scheduled for <b>${esc(schedLbl)}</b> — it is not its scheduled time yet.</p><p class="mute">Are you sure you want to ${status === "service" ? "start this service" : "check them in"} now?</p>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="modal();oSetSt('${id}','${status}',true)">${actLbl}</button>`)}`);
          }
        }
        if (status === "service" && !force) {
          const why = oSalonClosedReason();
          if (why) {
            return modal(`<h3>Outside salon hours</h3><p>${esc(why)}</p><p class="mute">Are you sure you want to start this service now (overtime or testing)?</p>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="modal();oSetSt('${id}','${status}',true)">Start anyway</button>`)}`);
          }
        }
        try { await FN.setStatus(id, status); if (window.FN_SYNC) FN_SYNC.emit("appts", { id, status }); toast(status === "service" ? "Service started" : "Updated"); await loadAppts(); }
        catch (e) { fail(e); }
        render();
      }
      async function oReopenNs(id) {
        try { await FN.reopenNoshow(id); if (window.FN_SYNC) FN_SYNC.emit("appts", { id, status: "waiting" }); toast("Reopened from No-show and checked in"); await loadAppts(); }
        catch (e) { fail(e); }
        render();
      }
      async function oAssign(id, techId, stationId) {
        const a = DB.appts.find((x) => x.id === id);
        // Once a technician or station is assigned, lock it so it cannot be moved to another.
        const finalTech = a && a.staff ? a.staff : (techId ? +techId : null);
        const finalStn = a && a.station ? a.station : (stationId ? +stationId : null);
        if (a && ((a.staff && techId && +techId !== +a.staff) || (a.station && stationId && +stationId !== +a.station))) {
          return toast("Technician and station are locked once assigned.");
        }
        const startOnStation = !!(a && a.status === "waiting" && !a.station && finalStn && finalTech);
        try {
          await FN.assign(id, finalTech, finalStn);
          if (window.FN_SYNC) FN_SYNC.emit("appts", { id });
          await loadAppts();
          if (startOnStation) {
            render();
            return oSetSt(id, "service");
          }
          toast(a && a.status === "waiting" && finalStn && !finalTech ? "Station assigned — assign a technician to start service" : "Assignment saved");
        } catch (e) { fail(e); }
        render();
      }
      let OSR = null;
      function ownerReschedM(id) {
        const a = DB.appts.find((x) => x.id === id);
        if (!a) return;
        const dur = Math.max(15, a.dur || 60);
        OSR = { id: a.id, code: a.code, name: a.name, dur, date: a.date >= tdy() ? a.date : tdy(), tech: a.staff || 0, slots: [], slot: null };
        modal(`<h3>Reschedule ${esc(a.code)}</h3><p class="mute" style="margin-top:0">${esc(a.name)} · ${esc(a.svc)} (${dur} min). Paid deposits stay linked.</p>
        <label for="osr_d">New date</label><input id="osr_d" type="date" min="${tdy()}" value="${OSR.date}" onchange="OSR.date=this.value;OSR.slot=null;osrLoad()">
        <label for="osr_t">Technician</label><select id="osr_t" onchange="OSR.tech=+this.value;OSR.slot=null;osrLoad()"><option value="0">Any available technician</option>${TE.filter((t) => t.on !== false).map((t) => `<option value="${t.id}" ${OSR.tech === t.id ? "selected" : ""}>${esc(t.n)}</option>`).join("")}</select>
        <label for="osr_s">Available time</label><div id="osr_sw"><small class="mute">Loading available times…</small></div>
        <label for="osr_r">Note for customer (optional)</label><input id="osr_r" maxlength="200" placeholder="e.g. Arranged with salon">
        ${MF('<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="osrSave()">Move booking</button>')}`);
        osrLoad();
      }
      async function osrLoad() {
        const w = $("#osr_sw"); if (!OSR || !w) return;
        w.innerHTML = '<small class="mute">Checking available times…</small>';
        try {
          const list = await (FN.raw || FN).slotsFor(OSR.date, OSR.dur, OSR.tech);
          OSR.slots = list || [];
          if (!OSR.slots.length) { w.innerHTML = '<div class="msg">No open slots on this date for that technician.</div>'; OSR.slot = null; return; }
          OSR.slot = OSR.slots[0];
          w.innerHTML = `<select id="osr_s" onchange="OSR.slot=+this.value">${OSR.slots.map((m) => `<option value="${m}">${m2t(m)}</option>`).join("")}</select>`;
        } catch (e) { w.innerHTML = `<div class="msg">${esc((e && e.message) || "Could not load times.")}</div>`; }
      }
      async function osrSave() {
        if (!OSR || OSR.slot == null) return toast("Pick an available time first.");
        const r = ($("#osr_r") && $("#osr_r").value || "").trim();
        try { await FN.rescheduleAppointment(OSR.id, OSR.date, OSR.slot, OSR.tech, r); if (window.FN_SYNC) FN_SYNC.emit("appts", { id: OSR.id }); OSR = null; modal(); toast("Booking rescheduled"); await loadAppts(); render(); }
        catch (e) { fail(e); }
      }
      const NAVS = {
        staff: [
          ["dash", "Dashboard"],
          ["appts", "Appointments & Queue"],
          ["pay", "Payment checks"],
          ["resched", "Reschedule requests"],
          ["cust", "Customer Records"],
          ["bill", "Billing & Payment"],
        ],
        owner: [
          ["dash", "Dashboard", "Operations"],
          ["appr", "Approvals", "Operations"],
          ["queue", "Active Queue", "Operations"],
          ["appts", "Appointments", "Operations"],
          ["walkins", "Walk-ins", "Operations"],
          ["daily", "Daily History", "Operations"],
          ["cust", "Customers", "Operations"],
          ["tx", "Transactions", "Finance"],
          ["rep", "Reports & EOD", "Finance"],
          ["comm", "Commissions", "Finance"],
          ["hs", "Services & Hours", "Salon Setup"],
          ["gal", "Gallery", "Salon Setup"],
          ["team", "Team", "Salon Setup"],
          ["set", "Owner Settings", "Salon Setup"],
          ["bk", "Backup", "Salon Setup"],
        ],
      };
      let OPAG = {}, HS_TAB = (() => { try { return sessionStorage.getItem("taurus_hs_tab") || "svc"; } catch { return "svc"; } })(), SET_TAB = "acct", APPT_TAB = "active", WALK_TAB = "active", WALK_Q = "", WALK_S = "", Q_TAB = "all", Q_Q = "", HIST_DAY = today(), HIST_TAB = "all",
        CUST_TAB = (() => { try { return sessionStorage.getItem("taurus_cust_tab") || "today"; } catch { return "today"; } })(), CUST_ST = "", CUST_TP = "",
        SV_Q = "", SV_G = "", TX_Q = "", TX_M = "", TX_S = "",
        AUDIT = { list: [], names: {}, loaded: false, loading: false, q: "", err: "" };
      function liveInp(id, fn) {
        const el = document.getElementById(id);
        const pos = el && typeof el.selectionStart === "number" ? el.selectionStart : null;
        fn(el ? el.value : "");
        render();
        const next = document.getElementById(id);
        if (next) {
          next.focus();
          if (pos != null && typeof next.setSelectionRange === "function") {
            const p = Math.min(pos, next.value.length);
            next.setSelectionRange(p, p);
          }
        }
      }
      function oSetTechStatus(id, val, force) {
        const t = TE.find((x) => x.id === id);
        if (!t || !window.FN_SYNC) return;
        const st = ["on", "break", "off"].includes(val) ? val : "on";
        // Warn before taking a technician off duty while they still have bookings today (Cancel leaves the dropdown as it was).
        if (st === "off" && !force) {
          const L = DB.appts.filter((a) => a.date === today() && a.staff === id && ["confirmed", "waiting", "service"].includes(a.status)).sort((a, b) => a.start - b.start);
          if (L.length) {
            modal(`<h3>Mark ${esc(t.n)} as Off Duty?</h3><p class="mute" style="margin-top:0">${esc(t.n)} still has ${L.length} active booking${L.length === 1 ? "" : "s"} today:</p>
              <ul style="margin:.3rem 0 .7rem;padding-left:1.2rem">${L.map((a) => `<li><b>${m2t(a.start)}</b> · ${esc(a.name)} · ${esc(a.code)} <small class="mute">(${a.status === "confirmed" ? "waiting to arrive" : a.status === "waiting" ? "checked in" : "in service"})</small></li>`).join("")}</ul>
              <div class="msg" style="margin:0 0 .6rem">Reassign or reschedule these bookings first (open each one with Details), or the customers will arrive with no technician.</div>
              ${MF(`<button class="btn w" onclick="modal();render()">Cancel</button><button class="btn danger" onclick="modal();oSetTechStatus(${id},'off',true)">Mark Off Duty anyway</button>`)}`);
            return;
          }
        }
        FN_SYNC.setTechStatus(today(), id, st);
        toast(`${t.n}: ${st === "on" ? "On Duty" : st === "break" ? "On Break" : "Off Duty"}`);
        render();
      }
      function opage(list, key, per = 15) {
        const total = list.length, pages = Math.max(1, Math.ceil(total / per));
        let cur = OPAG[key] || 1;
        if (cur > pages) cur = pages;
        if (cur < 1) cur = 1;
        OPAG[key] = cur;
        const start = (cur - 1) * per, items = list.slice(start, start + per);
        const html = total > 0
          ? `<div class="pager"><span>Showing <b>${start + 1}–${Math.min(start + per, total)}</b> of <b>${total}</b> · Page <b>${cur}</b> of <b>${pages}</b></span><span class="pg-btns"><button type="button" class="pg-btn" aria-label="Previous page" data-tip="Previous page" ${cur <= 1 ? "disabled" : ""} onclick="OPAG['${key}']=${cur - 1};render()">‹</button><button type="button" class="pg-btn" aria-label="Next page" data-tip="Next page" ${cur >= pages ? "disabled" : ""} onclick="OPAG['${key}']=${cur + 1};render()">›</button></span></div>`
          : "";
        return { items, html };
      }
      let V = "customer",
        P = "home",
        ST = null,
        OW = 0,
        B = { step: 0 },
        tab = GR[0],
        F = { q: "", s: "", k: "time", c: "", cs: "az" },
        PD = 30,
        RG = null,
        CM = { t: 0, f: "", e: "" };
      V = "owner";
      P = "dash";
      {
        const SS = sess();
        if (OWNR() && SS && SS.role === "owner") OW = 1;
      }
      let HE = "";
      const te = (id) => (TE.find((x) => x.id === id) || { n: "Unassigned" }).n,
        LB = {
          pending: "Held",
          expired: "Expired",
          confirmed: "Confirmed",
          waiting: "Waiting",
          service: "In service",
          completed: "Completed",
          cancelled: "Cancelled",
          noshow: "No-show",
          voided: "Voided",
        };
        const LB_TIP = {
          pending: "Slot is temporarily held while waiting for the customer's GCash receipt.",
          expired: "Hold timer ran out before a receipt was uploaded. Slot was released.",
          confirmed: "Booking is confirmed (deposit verified or phone-booked). Waiting for customer to arrive.",
          waiting: "Customer has checked in at the salon and is waiting for their technician.",
          service: "Service is currently in progress in the chair.",
          completed: "Service is finished and fully paid.",
          cancelled: "Booking was cancelled and the time slot was released.",
          noshow: "Customer did not arrive for their confirmed appointment.",
          voided: "Unpaid invoice was voided.",
        };
      const pill = (s) => `<span class="pill ${s}" data-tip="${esc(LB_TIP[s] || LB[s] || s)}">${LB[s]}</span>`,
        srcTag = (a) => {
          const isW = a.walkin || a.standalone || a.bookMethod === "walkin" || a.bookMethod === "pos_walkin";
          const isPh = !isW && (a.bookMethod === "phone" || (a.depReq === 0 && a.byStaff));
          const k = isW ? "walkin" : isPh ? "phone" : "online";
          return `<span class="src-tag ${k}">${k === "walkin" ? "Walk-in" : k === "phone" ? "Phone" : "Online"}</span>`;
        },
        stHint = (a) => {
          const s = a.status;
          if (s === "pending") return "Awaiting receipt approval";
          if (s === "confirmed") return "Waiting to arrive · click Check in";
          if (s === "waiting") return "Checked in · click Start service";
          if (s === "service") return a.saleStatus === "paid" ? "Bill paid · click Mark completed" : a.saleStatus === "open" && a.saleBalance > 0 ? "Bill open · click Pay to settle" : "In chair · click Bill & Pay when done";
          if (s === "completed") return "Finished & paid";
          if (s === "expired") return "Hold expired (no receipt)";
          if (s === "cancelled") return "Booking cancelled";
          if (s === "noshow") return "Customer did not arrive";
          return "";
        },
        rev = (a) => (a.status === "completed" ? (a.total ?? a.price) : 0);
      // Global floating hover tooltip (works on cards, pills, buttons, and SVG chart bars/dots)
      (() => {
        const el = document.createElement("div");
        el.id = "ftip";
        document.body.appendChild(el);
        let cur = null;
        const place = (e) => {
          const pad = 14, w = el.offsetWidth, h = el.offsetHeight;
          let x = e.clientX + pad, y = e.clientY + pad;
          if (x + w > innerWidth - 8) x = Math.max(8, e.clientX - w - pad);
          if (y + h > innerHeight - 8) y = Math.max(8, e.clientY - h - pad);
          el.style.left = x + "px"; el.style.top = y + "px";
        };
        document.addEventListener("mouseover", (e) => {
          const t = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
          if (!t) return;
          const msg = t.getAttribute("data-tip");
          if (!msg) return;
          cur = t; el.textContent = msg; el.classList.add("on"); place(e);
        });
        document.addEventListener("mousemove", (e) => { if (cur) place(e); });
        document.addEventListener("mouseout", (e) => {
          if (cur && (!e.relatedTarget || !cur.contains(e.relatedTarget))) { cur = null; el.classList.remove("on"); }
        });
        document.addEventListener("scroll", () => { if (cur) { cur = null; el.classList.remove("on"); } }, true);
      })();
      const modal = (h) => {
        document.body.classList.remove("rcp");
        $("#md").innerHTML = h
          ? `<div class="mb" onclick="if(event.target===this)modal()"><div class="mc">${h}</div></div>`
          : "";
      };
      const MF = (c) =>
        `<p class="row" style="justify-content:flex-end;margin-bottom:0">${c}</p>`;
      let MOD_ANIM = false, LAST_MOD = "";
      function go(p) {
        MOD_ANIM = p !== P;
        P = p;
        if (p === "book" && B.done) B = { step: 0 };
        render();
        scrollTo(0, 0);
      }
      
      const fld = (id, l, t = "text", v = "") =>
        `<label>${l}</label><input id="${id}" type="${t}" value="${esc(v)}">`;
      const dAgo = (n) => {
          const d = new Date();
          d.setDate(d.getDate() - n);
          return fmt(d);
        },
        inR = (a, f, t) => a.date >= f && a.date <= t;
      // Dashboard: "Performance overview" follows the chosen period; "Today's operations" is always about today.
      function dashRevChart(allDone, f, t0) {
        if (!allDone.length) {
          return '<div class="chart-empty"><b>No completed sales recorded in this period yet.</b><small>Paid appointments and walk-in sales will plot here automatically.</small></div>';
        }
        const yFmt = (v) => (v >= 1000 ? "₱" + (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1) + "k" : "₱" + Math.round(v));
        const x0 = 52, x1 = 564, w = x1 - x0;
        const days = [];
        for (let d = new Date(f + "T00:00"); fmt(d) <= t0 && days.length < 95; d.setDate(d.getDate() + 1)) days.push(fmt(d));
        if (days.length === 1) {
          const hrs = [...Array(10)].map((_, i) => 9 + i);
          const vals = hrs.map((h) => allDone.filter((a) => Math.floor(a.start / 60) === h).reduce((t, a) => t + rev(a), 0));
          const mx = Math.max(...vals, 1), colW = w / hrs.length, bw = Math.min(34, Math.max(18, Math.floor(colW * 0.58)));
          const bars = vals.map((v, i) => {
            const cx = x0 + i * colW + colW / 2, x = cx - bw / 2, bh = Math.round((v / mx) * 112), y = 140 - bh;
            const cnt = allDone.filter((a) => Math.floor(a.start / 60) === hrs[i]).length;
            const tip = `${m2t(hrs[i] * 60)} — ${php(v)} (${cnt} completed visit${cnt === 1 ? "" : "s"})`;
            return `<rect x="${x.toFixed(1)}" y="${y}" width="${bw}" height="${Math.max(bh, v > 0 ? 4 : 0)}" rx="5" fill="var(--deep)" data-tip="${esc(tip)}" style="cursor:pointer"></rect><text x="${cx.toFixed(1)}" y="158" text-anchor="middle" font-size="10" fill="var(--mute)">${hrs[i] > 12 ? hrs[i] - 12 + "p" : hrs[i] === 12 ? "12p" : hrs[i] + "a"}</text>`;
          }).join("");
          return `<svg viewBox="0 0 580 168" style="width:100%;height:auto;display:block" role="img" aria-label="Hourly revenue chart"><line x1="${x0}" y1="28" x2="${x1}" y2="28" stroke="var(--line)" stroke-dasharray="3 3"/><line x1="${x0}" y1="84" x2="${x1}" y2="84" stroke="var(--line)" stroke-dasharray="3 3"/><line x1="${x0}" y1="140" x2="${x1}" y2="140" stroke="var(--line)"/><text x="${x0 - 8}" y="32" text-anchor="end" font-size="10" fill="var(--mute)">${yFmt(mx)}</text><text x="${x0 - 8}" y="88" text-anchor="end" font-size="10" fill="var(--mute)">${yFmt(mx / 2)}</text><text x="${x0 - 8}" y="144" text-anchor="end" font-size="10" fill="var(--mute)">₱0</text>${bars}</svg>`;
        }
        const vals = days.map((d) => allDone.filter((a) => a.date === d).reduce((t, a) => t + rev(a), 0));
        const mx = Math.max(...vals, 1);
        const pts = vals.map((v, i) => [x0 + (i / Math.max(vals.length - 1, 1)) * w, 140 - (v / mx) * 112]);
        const poly = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
        const area = `${x0},140 ${poly} ${x1},140`;
        const dots = vals.length <= 31 ? pts.map(([x, y], i) => {
          const cnt = allDone.filter((a) => a.date === days[i]).length;
          const tip = `${days[i]} — ${php(vals[i])} (${cnt} completed visit${cnt === 1 ? "" : "s"})`;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="var(--deep)" stroke="#fff" stroke-width="1.5" data-tip="${esc(tip)}" style="cursor:pointer"></circle>`;
        }).join("") : "";
        const midDay = days.length >= 5 ? days[Math.floor(days.length / 2)] : "";
        return `<svg viewBox="0 0 580 168" style="width:100%;height:auto;display:block" role="img" aria-label="Revenue trend chart"><defs><linearGradient id="og" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#556b47" stop-opacity=".26"/><stop offset="100%" stop-color="#556b47" stop-opacity=".02"/></linearGradient></defs><line x1="${x0}" y1="28" x2="${x1}" y2="28" stroke="var(--line)" stroke-dasharray="3 3"/><line x1="${x0}" y1="84" x2="${x1}" y2="84" stroke="var(--line)" stroke-dasharray="3 3"/><line x1="${x0}" y1="140" x2="${x1}" y2="140" stroke="var(--line)"/><text x="${x0 - 8}" y="32" text-anchor="end" font-size="10" fill="var(--mute)">${yFmt(mx)}</text><text x="${x0 - 8}" y="88" text-anchor="end" font-size="10" fill="var(--mute)">${yFmt(mx / 2)}</text><text x="${x0 - 8}" y="144" text-anchor="end" font-size="10" fill="var(--mute)">₱0</text><polygon points="${area}" fill="url(#og)"/><polyline points="${poly}" fill="none" stroke="var(--deep)" stroke-width="2.5" stroke-linejoin="round"/>${dots}<text x="${x0}" y="158" font-size="10" fill="var(--mute)">${f}</text>${midDay ? `<text x="${(x0 + x1) / 2}" y="158" font-size="10" fill="var(--mute)" text-anchor="middle">${midDay}</text>` : ""}<text x="${x1}" y="158" font-size="10" fill="var(--mute)" text-anchor="end">${t0}</text></svg>`;
      }
      function openDashReport() {
        const t0 = today(), f = PD === 1 ? t0 : dAgo(PD - 1), live = (a) => !["expired", "cancelled", "voided"].includes(a.status);
        const due = DB.appts.filter((a) => inR(a, f, t0) && live(a));
        const done = due.filter((a) => a.status === "completed");
        const walkDone = (DB.walkSales || []).filter((w) => w.status === "completed" && inR(w, f, t0));
        const allDone = [...done, ...walkDone];
        const apptRev = done.reduce((t, a) => t + rev(a), 0);
        const walkRev = walkDone.reduce((t, a) => t + rev(a), 0);
        const totRev = apptRev + walkRev;
        const avgTicket = allDone.length ? totRev / allDone.length : 0;
        const ns = due.filter((a) => a.status === "noshow").length;
        const can = DB.appts.filter((a) => inR(a, f, t0) && a.status === "cancelled").length;
        const byMethod = {}, bySvc = {}, byTech = {};
        allDone.forEach((a) => {
          (a.pays || []).filter((p) => p.status === "paid").forEach((p) => {
            const m = p.method || "other";
            byMethod[m] = (byMethod[m] || 0) + +p.amount;
          });
          linesOf(a).forEach((l) => {
            const sn = l.n || "Service";
            bySvc[sn] = bySvc[sn] || { n: sn, cnt: 0, rev: 0 };
            bySvc[sn].cnt++; bySvc[sn].rev += +l.p || 0;
            const tn = te(l.tech);
            byTech[tn] = byTech[tn] || { n: tn, cnt: 0, rev: 0, comm: 0 };
            byTech[tn].cnt++; byTech[tn].rev += +l.p || 0; byTech[tn].comm += (+l.p || 0) * (l.rate ?? 0.1);
          });
        });
        const svcs = Object.values(bySvc).sort((a, b) => b.rev - a.rev).slice(0, 6);
        const techs = Object.values(byTech).sort((a, b) => b.rev - a.rev);
        const meths = Object.entries(byMethod).sort((a, b) => b[1] - a[1]);
        const periodLbl = PD === 1 ? "Today (" + t0 + ")" : f + " to " + t0 + " (Last " + PD + " days)";
        modal(`<div class="rpt-modal">
          <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3 style="margin:0">Detailed Salon Report</h3><small class="mute">${esc(periodLbl)}</small></div><span class="pill completed">${allDone.length} completed</span></div>
          <div class="rpt-grid">
            <div class="rpt-box"><small>Total Revenue</small><b>${php(totRev)}</b><small>${php(apptRev)} appts · ${php(walkRev)} walk-ins</small></div>
            <div class="rpt-box"><small>Avg. Ticket</small><b>${php(avgTicket)}</b><small>Across ${allDone.length} paid visits</small></div>
            <div class="rpt-box"><small>Completion Rate</small><b>${due.length ? Math.round((done.length / due.length) * 100) : 0}%</b><small>${done.length} of ${due.length} scheduled</small></div>
            <div class="rpt-box"><small>No-shows / Cancelled</small><b>${ns} / ${can}</b><small>In selected period</small></div>
          </div>
          <h4 style="margin:1rem 0 .4rem">Technician Performance</h4>
          <div class="tbl"><table><tr><th>Technician</th><th>Services</th><th>Sales</th><th>Commission</th></tr>${techs.map((t) => `<tr><td><b>${esc(t.n)}</b></td><td>${t.cnt}</td><td>${php(t.rev)}</td><td>${php(t.comm)}</td></tr>`).join("") || '<tr><td colspan="4" class="mute">No completed services in this period.</td></tr>'}</table></div>
          <h4 style="margin:1rem 0 .4rem">Top Services by Revenue</h4>
          <div class="tbl"><table><tr><th>Service</th><th>Availed</th><th>Revenue</th></tr>${svcs.map((s) => `<tr><td>${esc(s.n)}</td><td>${s.cnt}</td><td><b>${php(s.rev)}</b></td></tr>`).join("") || '<tr><td colspan="3" class="mute">No data yet.</td></tr>'}</table></div>
          <h4 style="margin:1rem 0 .4rem">Collections by Payment Method</h4>
          <div class="tbl"><table><tr><th>Method</th><th style="text-align:right">Collected</th></tr>${meths.map(([m, v]) => `<tr><td>${esc(m)}</td><td style="text-align:right"><b>${php(v)}</b></td></tr>`).join("") || '<tr><td colspan="2" class="mute">No payments recorded.</td></tr>'}</table></div>
          ${MF(`<button class="btn w" onclick="modal();RG={f:'${f}',t:'${t0}'};go('rep')">Open Full Reports &amp; EOD →</button><button class="btn w" onclick="print()">Print</button><button class="btn" onclick="modal()">Close</button>`)}
        </div>`);
      }
      function odash() {
        const t0 = today(), f = PD === 1 ? t0 : dAgo(PD - 1), live = (a) => !["expired", "cancelled", "voided"].includes(a.status),
          booked = DB.appts.filter((a) => a.booked && a.booked >= f && a.booked <= t0 && a.status !== "expired"),
          due = DB.appts.filter((a) => inR(a, f, t0) && live(a)),
          done = due.filter((a) => a.status === "completed"),
          walkDone = (DB.walkSales || []).filter((w) => w.status === "completed" && inR(w, f, t0)),
          allDone = [...done, ...walkDone],
          totRev = allDone.reduce((t, a) => t + rev(a), 0),
          ns = due.filter((a) => a.status === "noshow").length,
          pop = {}, hr = {};
        allDone.forEach((a) => {
          a.items.forEach((i) => (pop[i] = (pop[i] || 0) + 1));
          const h = Math.floor(a.start / 60);
          hr[h] = (hr[h] || 0) + 1;
        });
        const topSvcs = Object.entries(pop).sort((a, b) => b[1] - a[1]).slice(0, 5),
          maxSvc = topSvcs[0] ? topSvcs[0][1] : 1,
          bh = Object.entries(hr).sort((a, b) => b[1] - a[1])[0],
          w = new Date().getDay(),
          pct = (n, d) => (d ? Math.round((n / d) * 100) : 0) + "%",
          per = PD === 1 ? "today" : "in the last " + PD + " days",
          todaysAll = DB.appts.filter((a) => a.date === t0 && !["expired"].includes(a.status)).sort((a, b) => a.start - b.start),
          // Active = still to be served today: confirmed (waiting to arrive), checked in, or in service.
          todays = todaysAll.filter((a) => ["confirmed", "waiting", "service"].includes(a.status)),
          now = todays.filter((a) => ["waiting", "service"].includes(a.status)).length,
          techs = TE.filter((t) => t.on !== false),
          techOv = window.FN_SYNC ? FN_SYNC.getTechStatuses(t0) : {},
          techState = (t) => techOv[String(t.id)] || (t.off === w ? "off" : "on"),
          workingCount = techs.filter((t) => techState(t) !== "off").length;
        const card = (cls, label, big, small, tip) => `<div class="card stat ${cls}" data-tip="${esc(tip)}"><small>${label}</small><b>${big}</b><small>${small}</small></div>`;
        const apptRevOnly = done.reduce((t, a) => t + rev(a), 0), walkRevOnly = walkDone.reduce((t, a) => t + rev(a), 0);
        const techCards = techs.map((t) => {
          const ov = techState(t);
          const isOff = ov === "off";
          const isBreak = ov === "break";
          const myToday = todays.filter((a) => a.staff === t.id);
          const inSvc = myToday.find((a) => a.status === "service");
          const init = (t.n || "?").split(" ").map((x) => x[0]).join("").slice(0, 2).toUpperCase();
          const stCls = isOff ? "off" : isBreak ? "break" : inSvc ? "busy" : "on";
          const stTxt = isOff ? "Off duty today" : isBreak ? "On break" : inSvc ? "In service · " + esc(inSvc.name) : "Working · Available";
          const curSt = isOff ? "off" : isBreak ? "break" : "on";
          const tTip = isOff
            ? `${t.n} is off duty today (${DN[w]}).`
            : isBreak
              ? `${t.n} (${t.sp || "Nail Tech"}) is currently on break. ${myToday.length} booking(s) assigned today.`
              : inSvc
                ? `${t.n} (${t.sp || "Nail Tech"}) is currently serving ${inSvc.name} (${inSvc.svc}). ${myToday.length} total booking(s) today.`
                : `${t.n} (${t.sp || "Nail Tech"}) is on duty and available. ${myToday.length} booking(s) assigned today.`;
          return `<div class="tech-card ${stCls}" style="cursor:pointer" onclick="showTechHist(${t.id})" data-tip="${esc(tTip + "\nClick card for history, or use the dropdown to set shift status.")}"><span class="tech-av">${esc(init)}</span><div class="tech-meta"><b>${esc(t.n)}</b><small>${esc(t.sp || "Nail Technician")} · ${myToday.length} appt${myToday.length === 1 ? "" : "s"} today</small><span class="tech-st ${stCls}"><i></i>${stTxt}</span><div><select class="tech-tog" aria-label="Shift status for ${esc(t.n)}" style="width:auto;padding:.24rem .55rem;font-size:.76rem" onclick="event.stopPropagation()" onchange="event.stopPropagation();oSetTechStatus(${t.id},this.value)"><option value="on" ${curSt === "on" ? "selected" : ""}>On Duty</option><option value="break" ${curSt === "break" ? "selected" : ""}>On Break</option><option value="off" ${curSt === "off" ? "selected" : ""}>Off Duty</option></select></div></div></div>`;
        }).join("");
        const uniqClients = new Set(DB.appts.filter((a) => a.status !== "expired").map((a) => (a.name || "").trim().toLowerCase() + "|" + (a.phone || ""))).size;
        const canCnt = DB.appts.filter((a) => inR(a, f, t0) && a.status === "cancelled").length;
        const pendCnt = DB.appts.filter((a) => inR(a, f, t0) && a.status === "pending").length;
        const tpg = opage(todaysAll, "dash_today", 8);
        const pendingAppr = ((typeof PCK !== "undefined" && PCK.list) ? PCK.list.length : 0) + ((typeof RSQ !== "undefined" && RSQ.list) ? RSQ.list.length : 0);
        const todayClosing = (DB.closings || []).find((c) => c.business_day === t0);
        const activeSvcCount = DB.SV.filter((s) => s.on !== false).length;
        const flowSteps = [
          ["1", "Approvals", pendingAppr ? pendingAppr + " pending" : "All clear", "go('appr')", pendingAppr > 0, "Verify GCash receipts and reschedule requests."],
          ["2", "Today's Floor", todays.length + " active · " + now + " now", "go('appts')", false, "Monitor live bookings, check-ins, and services in progress."],
          ["3", "Daily History", todaysAll.length + " on today's log", `HIST_DAY='${t0}';go('daily')`, false, "Inspect transactions, visits, and EOD closing for any date."],
          ["4", "Reports & EOD", todayClosing ? "EOD closed" : "EOD open", "go('rep')", false, "Audit revenue breakdown, no-show rates, and cash reconciliation."],
          ["5", "Commissions", techs.length + " active techs", "go('comm')", false, "Review per-technician commissions and record payouts."],
          ["6", "Salon Setup", activeSvcCount + " services", "go('hs')", false, "Manage services, prices, opening hours, and payment QR codes."]
        ].map(([num, title, sub, fn, al, tip]) => `<button type="button" class="flow-step${al ? " alert" : ""}" onclick="${fn}" data-tip="${esc(tip)}"><span class="flow-num">${num}</span><span><b>${title}</b><small>${sub}</small></span></button>`).join("");
        return `<div class="dhead row" style="justify-content:space-between;align-items:center"><div><h2 style="margin:0">Salon Overview</h2><small class="mute">Follow your salon workflow from approvals to closing · Hover any metric for details.</small></div><div class="row" style="gap:.45rem"><select aria-label="Period" style="width:auto" onchange="PD=+this.value;render()">${[[1, "Today"], [7, "Last 7 days"], [30, "Last 30 days"], [90, "Last 90 days"]].map(([n, l]) => `<option value="${n}" ${PD === n ? "selected" : ""}>${l}</option>`).join("")}</select><button class="btn w sm" data-tip="See every transaction, customer, and shift closing for any specific date" onclick="HIST_DAY=today();go('daily')">Daily History</button><button class="btn sm" data-tip="Open printable executive report with technician performance and payment methods" onclick="openDashReport()">Detailed Report</button></div></div>
<div class="flow-wrap"><div class="flow-head"><b>Salon Management Flow</b><small class="mute">Click any stage to jump straight to that workspace</small></div><div class="flow-bar">${flowSteps}</div></div>
<section class="dsec">
<div class="stats">${card("dk", "Completed sales revenue", php(totRev), "Completed paid visits & walk-ins " + per, `Completed & paid sales ${per}:\n• Appointments: ${php(apptRevOnly)}\n• Walk-ins: ${php(walkRevOnly)}\nNote: Upcoming & forfeited deposits are shown separately in Reports & EOD.`)}${card("", "Appointments", booked.length, `Booked ${per} · ${due.length} scheduled for these dates`, `New bookings ${per}: ${booked.length}\n• Pending hold: ${pendCnt}\n• Cancelled: ${canCnt}\n• Unique customers on record: ${uniqClients}`)}${card("", "Completed", done.length, pct(done.length, due.length) + " of " + due.length + " scheduled" + (walkDone.length ? " · +" + walkDone.length + " walk-in" + (walkDone.length === 1 ? "" : "s") : ""), `Completion rate = ${done.length} completed ÷ ${due.length} appointments scheduled ${per} (cancelled and expired holds not counted). The Appointments card counts bookings made ${per}, so it can differ. Plus ${walkDone.length} standalone walk-in sale(s).`)}${card("", "No-show rate", pct(ns, due.length), ns + " of " + due.length + " scheduled " + per, `No-show rate = ${ns} no-show(s) ÷ ${due.length} appointments scheduled ${per} (cancelled and expired holds not counted).`)}</div>
<div class="dash-grid">
  <div class="card clk" onclick="openDashReport()" data-tip="Click anywhere on this chart to open the full Detailed Report"><div class="row" style="margin-bottom:.45rem"><b>${PD === 1 ? "Today's hourly revenue" : "Revenue trend (" + per + ")"}</b><b style="color:var(--deep)">${php(totRev)}</b></div>${dashRevChart(allDone, f, t0)}<div class="row" style="margin-top:.35rem"><small class="mute">Hover points for totals · Click for detailed report.</small><small class="mute">Peak hour: <b>${bh ? m2t(bh[0] * 60) : "—"}</b></small></div></div>
  <div class="card"><div class="row" style="margin-bottom:.45rem"><b>Top services (${per})</b><small class="mute">Most availed</small></div>${topSvcs.length ? topSvcs.map(([id, cnt]) => { const nm = (DB.SV.find((s) => s.id == id) || { n: "(removed)" }).n; const share = Math.round((cnt / Math.max(allDone.length, 1)) * 100); return `<div class="hbar-row" data-tip="${esc(`${nm}: availed ${cnt} time(s) ${per} (~${share}% of completed visits)`)}"><div class="hbar-top"><span>${esc(nm)}</span><b>${cnt}</b></div><div class="hbar-track"><div class="hbar-fill" style="width:${Math.round((cnt / maxSvc) * 100)}%"></div></div></div>`; }).join("") : '<p class="mute">No completed services in this period yet.</p>'}</div>
</div></section>
<section class="dsec"><div class="card"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">Working technicians today</h3><small class="mute">${workingCount} of ${techs.length} on duty · ${now} client${now === 1 ? "" : "s"} waiting or in service right now</small></div><button class="btn w sm" onclick="go('team')">Manage team →</button></div><div class="tech-grid">${techCards || '<p class="mute">No active technicians configured.</p>'}</div></div></section>
<section class="dsec"><div class="card"><div class="row" style="justify-content:space-between;margin-bottom:.6rem"><div><h3 style="margin:0">Appointed today (${todaysAll.length})</h3><small class="mute">${t0} · ${todays.length} active, ${todaysAll.filter((a) => a.status === "completed").length} completed</small></div><div class="row" style="gap:.4rem"><button class="btn w sm" onclick="HIST_DAY='${t0}';go('daily')">View day's full log</button><button class="btn sm" onclick="pbOpen()">+ New booking</button></div></div>
${tpg.items.length ? `<div class="tbl"><table><tr><th>Date / Time</th><th>Customer</th><th>Services</th><th>Technician</th><th>Status</th><th style="text-align:right">Actions</th></tr>${tpg.items.map((a) => `<tr><td class="nowrap"><b>${a.date}</b><br><small class="mute">${m2t(a.start)}</small></td><td class="nowrap"><b>${esc(a.name)}</b>${srcTag(a)}<br><small class="mute">Ref: ${esc(a.code)}${a.phone ? " · Tel: " + esc(a.phone) : ""}</small></td><td class="svc-col">${esc(a.svc)}</td><td class="nowrap">${esc(te(a.staff))}</td><td class="nowrap">${pill(a.status)}<span class="st-hint">${stHint(a)}</span></td><td><div class="row" style="justify-content:flex-end;gap:.35rem">${a.status === "service" && a.saleStatus === "paid" ? `<button class="btn sm" onclick="askDone('${a.id}')">Complete</button>` : a.status === "service" && a.saleStatus === "open" && a.saleBalance > 0 ? `<button class="btn sm" onclick="oPayM('${a.saleId}',${a.saleBalance},'${a.id}')">Pay ${oPhp(a.saleBalance)}</button>` : a.status === "service" ? `<button class="btn sm" onclick="oInvoice('${a.id}')">Bill &amp; Pay</button>` : a.status === "confirmed" ? `<button class="btn sm" onclick="oSetSt('${a.id}','waiting')">Check in</button>` : a.status === "waiting" ? `<button class="btn sm" onclick="oSetSt('${a.id}','service')">Start service</button>` : ""}<button class="btn sm w" onclick="showH('${a.id}')">Details</button></div></td></tr>`).join("")}</table></div>${tpg.html}` : '<p class="mute" style="margin:0">No appointments scheduled for today yet.</p>'}</div></section>`;
      }
      function shiftHistDay(delta) {
        const d = new Date(HIST_DAY + "T00:00");
        d.setDate(d.getDate() + delta);
        HIST_DAY = fmt(d);
        OPAG.hist_tx = 1; OPAG.hist_cust = 1;
        render();
      }
      function odaily() {
        const day = HIST_DAY || today();
        const dayAppts = DB.appts.filter((a) => a.date === day && a.status !== "expired").sort((a, b) => a.start - b.start);
        const dayWalks = (DB.walkSales || []).filter((w) => w.date === day);
        const dayAll = [...dayAppts, ...dayWalks].sort((a, b) => a.start - b.start);
        const dayTx = dayAll.filter((a) => a.total != null && (["completed", "voided"].includes(a.status) || ["paid", "voided"].includes(a.saleStatus)));
        const paidTx = dayTx.filter((a) => a.status === "completed" || a.saleStatus === "paid");
        const collected = paidTx.reduce((t, a) => t + (+a.total || 0), 0);
        const uniqCust = new Set(dayAll.map((a) => (a.name || "").trim().toLowerCase() + "|" + (a.phone || ""))).size;
        const closing = (DB.closings || []).find((c) => c.business_day === day);
        const eodBadge = closing
          ? (Math.abs(+closing.variance) < 0.01 ? "Balanced (" + php(closing.actual_total) + ")" : "Variance " + (+closing.variance > 0 ? "+" : "") + php(closing.variance))
          : "Not closed yet";
        const dayLabel = new Date(day + "T00:00").toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

        const txPg = opage(dayTx, "hist_tx", 10);
        const custPg = opage(dayAll, "hist_cust", 10);

        const txSection = `<div class="card" style="margin-bottom:1rem"><div class="row" style="justify-content:space-between;margin-bottom:.5rem"><div><h3 style="margin:0">Transactions on ${esc(day)} (${dayTx.length})</h3><small class="mute">Paid and voided bills (appointments + walk-ins)</small></div><b>${php(collected)}</b></div>
          ${txPg.items.length ? `<div class="tbl"><table><tr><th>Date / Time</th><th>Receipt</th><th>Customer</th><th>Services</th><th>Method</th><th>Total</th><th>Handled by</th><th>Status</th></tr>${txPg.items.map((a) => `<tr><td class="nowrap"><b>${a.date}</b><br><small class="mute">${m2t(a.start)}</small></td><td>${esc(a.rno || a.code)}</td><td><b>${esc(a.name)}</b>${a.standalone ? ' <small class="mute">(walk-in)</small>' : ""}</td><td>${esc(a.svc)}</td><td>${esc(a.method || "-")}</td><td><b>${php(a.total)}</b></td><td>${esc(a.by || "-")}</td><td>${pill(a.status)}</td></tr>`).join("")}</table></div>${txPg.html}` : '<p class="mute" style="margin:0">No transactions recorded on this day.</p>'}</div>`;

        const custSection = `<div class="card" style="margin-bottom:1rem"><div class="row" style="justify-content:space-between;margin-bottom:.5rem"><div><h3 style="margin:0">Customers &amp; Appointments on ${esc(day)} (${dayAll.length})</h3><small class="mute">Everyone who booked, visited, or walked in on this day</small></div></div>
          ${custPg.items.length ? `<div class="tbl"><table><tr><th>Date / Time</th><th>Customer</th><th>Services</th><th>Technician</th><th>Status</th><th>Total</th><th style="text-align:right">Actions</th></tr>${custPg.items.map((a) => `<tr><td class="nowrap"><b>${a.date}</b><br><small class="mute">${m2t(a.start)}</small></td><td class="nowrap"><b>${esc(a.name)}</b>${a.standalone ? ' <small class="mute">(walk-in)</small>' : ""}${a.phone ? '<br><small class="mute">' + esc(a.phone) + "</small>" : ""}</td><td class="svc-col">${esc(a.svc)}</td><td class="nowrap">${esc(te(a.staff))}</td><td class="nowrap">${pill(a.status)}</td><td class="nowrap">${a.total != null ? php(a.total) : a.price ? '<span class="mute">est. ' + php(a.price) + "</span>" : "-"}</td><td style="text-align:right">${a.standalone ? "" : `<button class="btn sm w" onclick="showH('${a.id}')">Details</button>`}</td></tr>`).join("")}</table></div>${custPg.html}` : '<p class="mute" style="margin:0">No customers or appointments on this day.</p>'}</div>`;

        const eodSection = closing
          ? `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:.4rem"><h3 style="margin:0">End-of-Day Shift Closing Record</h3><button class="btn w sm noprint" onclick="oOpenEod('${esc(day)}')">Update EOD closing</button></div><div class="rpt-grid"><div class="rpt-box"><small>Cash Counted</small><b>${php(closing.actual_cash)}</b><small>Expected ${php(closing.expected_cash)}</small></div><div class="rpt-box"><small>GCash</small><b>${php(closing.actual_gcash)}</b><small>Expected ${php(closing.expected_gcash)}</small></div><div class="rpt-box"><small>Variance</small><b style="color:${Math.abs(+closing.variance) < 0.01 ? "var(--deep)" : "var(--red)"}">${Math.abs(+closing.variance) < 0.01 ? "₱0 (Balanced)" : (+closing.variance > 0 ? "+" : "") + php(closing.variance)}</b><small>Closed by ${esc(closing.by || "Staff")}</small></div></div>${closing.notes ? `<p class="mute" style="margin:.4rem 0 0"><b>Notes:</b> ${esc(closing.notes)}</p>` : ""}</div>`
          : `<div class="card noprint"><div class="row" style="justify-content:space-between;align-items:center"><div><b>End-of-Day Closing (${esc(day)})</b><br><small class="mute">No shift closing recorded for this day yet.</small></div><button class="btn sm" onclick="oOpenEod('${esc(day)}')">Close shift now</button></div></div>`;

        return `<div class="card noprint" style="margin-bottom:1rem"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:.5rem"><div class="row" style="gap:.4rem"><button class="btn w sm" onclick="shiftHistDay(-1)">← Prev day</button><input type="date" style="width:auto" value="${day}" onchange="HIST_DAY=this.value||today();OPAG.hist_tx=1;OPAG.hist_cust=1;render()"><button class="btn w sm" onclick="shiftHistDay(1)">Next day →</button><button class="btn w sm" onclick="HIST_DAY=today();OPAG.hist_tx=1;OPAG.hist_cust=1;render()">Today</button></div><div class="row" style="gap:.4rem"><button class="btn w sm" onclick="oOpenEod('${esc(day)}')">End-of-Day Closing</button><button class="btn sm" onclick="print()">Print Day Record</button></div></div><p class="mute" style="margin:.5rem 0 0">Showing complete daily history for <b>${esc(dayLabel)}</b>.</p></div>
        <div class="stats" style="margin-bottom:1rem"><div class="card stat dk"><small>Collected on day</small><b>${php(collected)}</b><small>${paidTx.length} paid receipt${paidTx.length === 1 ? "" : "s"}</small></div><div class="card stat"><small>Customers</small><b>${uniqCust}</b><small>${dayAppts.length} booked · ${dayWalks.length} walk-in</small></div><div class="card stat"><small>Completed</small><b>${dayAll.filter((a) => a.status === "completed").length}</b><small>${dayAppts.filter((a) => a.status === "noshow").length} no-show · ${dayAppts.filter((a) => a.status === "cancelled").length} cancelled</small></div><div class="card stat"><small>Shift closing</small><b style="font-size:1.1rem">${eodBadge}</b><small>${closing ? "Closed by " + esc(closing.by || "Staff") : "Open"}</small></div></div>
        <div class="subtabs noprint">${[["all", "All Day Activity"], ["tx", "Transactions (" + dayTx.length + ")"], ["cust", "Customers (" + dayAll.length + ")"]].map(([k, l]) => `<button type="button" class="subtab ${HIST_TAB === k ? "on" : ""}" onclick="HIST_TAB='${k}';render()">${l}</button>`).join("")}</div>
        ${HIST_TAB === "tx" ? txSection : HIST_TAB === "cust" ? custSection : txSection + custSection + eodSection}`;
      }
      function setRepPreset(days) {
        const t = today();
        RG = { f: days <= 1 ? t : dAgo(days - 1), t };
        finReload();
      }
      function salesCsv() {
        RG = RG || { f: dAgo(29), t: today() };
        const L = [...DB.appts, ...(DB.walkSales || [])]
          .filter((a) => inR(a, RG.f, RG.t) && a.total != null && (["completed", "voided"].includes(a.status) || ["paid", "voided"].includes(a.saleStatus)))
          .sort((a, b) => key(a).localeCompare(key(b)));
        const q = (s) => '"' + String(s ?? "").replace(/"/g, '""') + '"';
        const csvTxt = "Date,Time,Receipt,Customer,Services,Method,Total,Handled By,Status\n" +
          L.map((a) => [a.date, m2t(a.start), a.rno || a.code, q(a.name), q(a.svc), q(a.method || ""), (+a.total || 0).toFixed(2), q(a.by || ""), a.status].join(",")).join("\n");
        if (dl(`fairytale-sales-${RG.f}-to-${RG.t}.csv`, csvTxt, "text/csv")) return toast("Sales CSV downloaded");
        modal(`<h3>Export Sales CSV</h3><textarea id="scv" style="width:100%;height:200px;font:12px monospace" readonly>${esc(csvTxt)}</textarea>${MF('<button class="btn w" onclick="modal()">Close</button>')}`);
      }
      function repBusiestSvg(list) {
        if (!list.length) {
          return '<div class="chart-empty" style="min-height:140px"><b>No completed visits in this range.</b><small>Hourly visit distribution will appear here automatically.</small></div>';
        }
        const H = DB.hours || { o: 600, c: 1110 }, h0 = Math.floor(H.o / 60), h1 = Math.max(h0 + 1, Math.ceil(H.c / 60));
        const hrs = []; for (let i = h0; i < h1; i++) hrs.push(i);
        const vals = hrs.map((h) => list.filter((a) => Math.floor(a.start / 60) === h).length);
        const mx = Math.max(...vals, 1), mid = Math.ceil(mx / 2);
        const x0 = 34, x1 = 564, w = x1 - x0, colW = w / Math.max(hrs.length, 1), bw = Math.min(34, Math.max(16, Math.floor(colW * 0.58)));
        const bars = vals.map((v, i) => {
          const cx = x0 + i * colW + colW / 2, x = cx - bw / 2, bh = Math.round((v / mx) * 100), y = 128 - bh;
          const lbl = hrs[i] > 12 ? (hrs[i] - 12) + "pm" : hrs[i] === 12 ? "12pm" : hrs[i] === 0 ? "12am" : hrs[i] + "am";
          const tip = `${m2t(hrs[i] * 60)} — ${v} completed visit${v === 1 ? "" : "s"}`;
          return `<rect x="${x.toFixed(1)}" y="${y}" width="${bw}" height="${Math.max(bh, v ? 4 : 0)}" rx="5" fill="var(--deep)" data-tip="${esc(tip)}" style="cursor:pointer"></rect>${v ? `<text x="${cx.toFixed(1)}" y="${y - 5}" text-anchor="middle" font-size="10" fill="var(--ink)" font-weight="600">${v}</text>` : ""}<text x="${cx.toFixed(1)}" y="148" text-anchor="middle" font-size="10" fill="var(--mute)">${lbl}</text>`;
        }).join("");
        return `<svg viewBox="0 0 580 166" style="width:100%;height:auto;display:block;margin-top:.4rem" role="img" aria-label="Busiest hours chart"><line x1="${x0}" y1="28" x2="${x1}" y2="28" stroke="var(--line)" stroke-dasharray="3 3"/><line x1="${x0}" y1="78" x2="${x1}" y2="78" stroke="var(--line)" stroke-dasharray="3 3"/><line x1="${x0}" y1="128" x2="${x1}" y2="128" stroke="var(--line)"/><text x="${x0 - 8}" y="32" text-anchor="end" font-size="10" fill="var(--mute)">${mx}</text><text x="${x0 - 8}" y="82" text-anchor="end" font-size="10" fill="var(--mute)">${mid}</text><text x="${x0 - 8}" y="132" text-anchor="end" font-size="10" fill="var(--mute)">0</text>${bars}</svg>`;
      }
      function orep() {
        RG = RG || { f: dAgo(29), t: today() };
        const L = DB.appts.filter((a) => inR(a, RG.f, RG.t)),
          D = [...L.filter((a) => a.status === "completed"), ...(DB.walkSales || []).filter((w) => w.status === "completed" && inR(w, RG.f, RG.t))],
          pop = {};
        D.forEach((a) => {
          a.items.forEach((i) => (pop[i] = (pop[i] || 0) + 1));
        });
        const top = Object.entries(pop).sort((a, b) => b[1] - a[1]).slice(0, 6),
          totSales = D.reduce((t, a) => t + rev(a), 0),
          ns = L.filter((a) => a.status === "noshow").length,
          spanDays = Math.round((new Date(RG.t + "T00:00") - new Date(RG.f + "T00:00")) / 864e5) + 1;
        const pBtn = (d, lbl) => `<button type="button" class="btn sm ${RG.t === today() && spanDays === d ? "" : "w"}" onclick="setRepPreset(${d})">${lbl}</button>`;
        return `<div class="row noprint" style="justify-content:space-between;margin-bottom:1rem;gap:.6rem;flex-wrap:wrap">
          <div class="row" style="gap:.4rem;flex-wrap:wrap">${pBtn(1, "Today")}${pBtn(7, "Weekly (7d)")}${pBtn(30, "Monthly (30d)")}${pBtn(365, "Yearly (365d)")}<label style="margin:0 0 0 .35rem">From</label><input type="date" style="width:auto" value="${RG.f}" onchange="RG.f=this.value;finReload()"><label style="margin:0">To</label><input type="date" style="width:auto" value="${RG.t}" onchange="RG.t=this.value;finReload()"></div>
          <div class="row" style="gap:.4rem"><button type="button" class="btn sm" onclick="oOpenEod(RG.t||today())">End-of-Day Closing</button><button type="button" class="btn w sm" onclick="salesCsv()">Export CSV</button><button type="button" class="btn w sm" onclick="print()">Print Report</button></div>
        </div>
${finCard()}<div class="g2"><div class="card"><div class="row" style="margin-bottom:.35rem"><b>Gross sales over time</b><b style="color:var(--deep)">${php(totSales)}</b></div>${dashRevChart(D, RG.f, RG.t)}</div><div class="card stat"><small>No-show rate</small><b>${((ns / (L.length || 1)) * 100).toFixed(1)}%</b><small>${ns} of ${L.length} appointments</small></div></div>
<div class="g2" style="grid-template-columns:1fr 1fr"><div class="card"><div class="row"><b>Busiest hours</b><small class="mute">${D.length} completed visit${D.length === 1 ? "" : "s"}</small></div>${repBusiestSvg(D)}</div><div class="card"><b>Most popular services</b>${top.map((t, i) => `<div class="row" style="border-top:1px solid var(--line);padding:.45rem 0"><span><span class="mute">0${i + 1}</span> ${(DB.SV.find((s) => s.id == t[0]) || { n: "(removed)" }).n}</span><b>${t[1]}</b></div>`).join("") || '<p class="mute">No data in this range.</p>'}</div></div>
${eodCard()}`;
      }
      function techRating(id) {
        const rs = (DB.reviews || []).filter((r) => r.technician_id === id);
        if (!rs.length) return "—";
        const avg = (rs.reduce((t, r) => t + +r.rating, 0) / rs.length).toFixed(1);
        return `★ ${avg} (${rs.length})`;
      }
      function revCard() {
        const list = DB.reviews || [], pg = opage(list, "revs", 8);
        const rows = pg.items.map((r) => `<tr><td class="nowrap">${new Date(r.created_at).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}</td><td class="nowrap"><b>${esc(r.customer_name || "Client")}</b></td><td class="nowrap">${esc(te(r.technician_id))}</td><td class="nowrap" style="color:#d49b27"><b>${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</b></td><td class="svc-col">${esc(r.comment || "—")}</td><td class="nowrap"><button class="btn sm w" onclick="toggleRev('${r.id}',${!r.featured})">${r.featured ? "Shown · Hide" : "Hidden · Show"}</button></td></tr>`).join("");
        return `<div class="card" style="margin-top:1rem"><b>Customer reviews (${list.length})</b><div class="tbl" style="margin-top:.5rem"><table><tr><th>Date</th><th>Customer</th><th>Technician</th><th>Rating</th><th>Comment</th><th>Public site</th></tr>${rows || '<tr><td colspan="6" class="mute">No customer reviews submitted yet.</td></tr>'}</table></div>${pg.html}</div>`;
      }
      async function toggleRev(id, featured) {
        try { await FN.setReviewFeatured(id, featured); const r = (DB.reviews || []).find((x) => x.id === id); if (r) r.featured = featured; toast(featured ? "Review shown on site" : "Review hidden"); }
        catch (e) { fail(e); }
        render();
      }
      let OEOD = null;
      async function oOpenEod(day) {
        const dStr = day || today();
        try {
          const d = await FN.eodExpected(dStr);
          const e = d.expected || { cash: 0, gcash: 0, total: 0, count: 0 }, c = d.closing;
          const expTot = (+e.cash || 0) + (+e.gcash || 0);
          OEOD = { day: dStr, exp: { cash: +e.cash || 0, gcash: +e.gcash || 0, total: expTot, count: e.count || 0 } };
          const row = (k, lbl) => `<tr><td>${lbl}</td><td style="text-align:right">${oPhp(OEOD.exp[k])}</td><td><input id="oeod_${k}" type="number" min="0" step="0.01" value="${c ? c["actual_" + k] : OEOD.exp[k]}" oninput="oEodCalc()" style="width:120px"></td></tr>`;
          // Day summary: visits finished and bookings still open, so nothing is closed by mistake.
          const dayA = DB.appts.filter((x) => x.date === dStr), doneN = dayA.filter((x) => x.status === "completed").length + (DB.walkSales || []).filter((w) => w.date === dStr && w.status === "completed").length;
          const openA = dayA.filter((x) => ["pending", "confirmed", "waiting", "service"].includes(x.status));
          const daySum = `<div class="card" style="margin:0 0 .7rem;padding:.7rem .9rem"><div class="row" style="justify-content:space-between"><span>Total collected (expected)</span><b>${oPhp(OEOD.exp.total)}</b></div><div class="row" style="justify-content:space-between"><span>Completed visits</span><b>${doneN}</b></div><div class="row" style="justify-content:space-between"><span>Bookings still open</span><b style="color:${openA.length ? "var(--red)" : "inherit"}">${openA.length}</b></div></div>${openA.length ? `<div class="msg" style="margin:0 0 .7rem">${openA.length} booking${openA.length === 1 ? " is" : "s are"} still open: ${openA.slice(0, 5).map((x) => `${m2t(x.start)} ${esc(x.name)}`).join(", ")}${openA.length > 5 ? "…" : ""}. Finish, mark as no-show or cancel ${openA.length === 1 ? "it" : "them"} before closing so the day is complete.</div>` : ""}`;
          modal(`<h3>End-of-Day Closing · ${esc(dStr)}</h3>${daySum}<p class="mute" style="margin-top:0">${OEOD.exp.count} paid payment${OEOD.exp.count === 1 ? "" : "s"} recorded.${c ? " Previously closed on " + new Date(c.closed_at).toLocaleTimeString("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }) + " (you can update it below)." : ""}</p>
          <div class="tbl"><table><tr><th>Method</th><th style="text-align:right">Expected</th><th>Counted / Actual</th></tr>${row("cash", "Cash")}${row("gcash", "GCash")}<tr><td><b>Total</b></td><td style="text-align:right"><b>${oPhp(OEOD.exp.total)}</b></td><td><b id="oeod_at">${oPhp(c ? (+c.actual_cash || 0) + (+c.actual_gcash || 0) : OEOD.exp.total)}</b></td></tr></table></div>
          <p id="oeod_var" style="margin:.6rem 0;font-weight:600"></p>
          <label for="oeod_n">Closing notes (optional)</label><input id="oeod_n" maxlength="500" placeholder="e.g. Petty cash, drawer notes, or variance explanation" value="${esc(c ? c.notes : "")}">
          ${MF('<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="oSaveEod()">Save EOD closing</button>')}`);
          oEodCalc();
        } catch (e) { fail(e); }
      }
      function oEodCalc() {
        if (!OEOD) return;
        const g = (k) => Math.max(0, +($("#oeod_" + k) && $("#oeod_" + k).value) || 0);
        const at = g("cash") + g("gcash"), v = at - OEOD.exp.total;
        if ($("#oeod_at")) $("#oeod_at").textContent = oPhp(at);
        if ($("#oeod_var")) $("#oeod_var").innerHTML = Math.abs(v) < 0.01 ? '<span style="color:var(--deep)">Balanced (₱0 variance)</span>' : `<span style="color:var(--red)">Variance: ${v > 0 ? "+" : ""}${oPhp(v)} (${v > 0 ? "over" : "short"})</span>`;
      }
      async function oSaveEod() {
        if (!OEOD) return;
        const g = (k) => Math.max(0, +($("#oeod_" + k) && $("#oeod_" + k).value) || 0);
        try {
          await FN.closeShift({ day: OEOD.day, cash: g("cash"), gcash: g("gcash"), maya: 0, card: 0, bank: 0, notes: ($("#oeod_n") && $("#oeod_n").value || "").trim() });
          if (window.FN_SYNC) FN_SYNC.emit("sales", { day: OEOD.day, eod: true });
          modal(); toast("End-of-Day closing saved");
          await loadAppts(true); render();
        } catch (e) { fail(e); }
      }
      function eodCard() {
        const list = (DB.closings || []).filter((c) => c.business_day >= RG.f && c.business_day <= RG.t);
        const pg = opage(list, "eod", 10);
        const rows = pg.items.map((c) => {
          const v = +c.variance, vTxt = Math.abs(v) < 0.01 ? '<span style="color:var(--deep)">Balanced</span>' : `<span style="color:var(--red)">${v > 0 ? "+" : ""}${php(v)}</span>`;
          return `<tr><td><b>${esc(c.business_day)}</b></td><td>${php(c.actual_cash)}<br><small class="mute">exp ${php(c.expected_cash)}</small></td><td>${php(c.actual_gcash)}<br><small class="mute">exp ${php(c.expected_gcash)}</small></td><td>${php(c.expected_total)}</td><td><b>${php(c.actual_total)}</b></td><td>${vTxt}</td><td>${esc(c.by || "-")}${c.notes ? '<br><small class="mute">' + esc(c.notes) + "</small>" : ""}</td></tr>`;
        }).join("");
        return `<div class="card" style="margin-top:1rem"><div class="row" style="justify-content:space-between;margin-bottom:.4rem"><b>End-of-Day shift closings</b><button class="btn w sm noprint" onclick="oOpenEod(today())">Close today's shift</button></div><div class="tbl" style="margin-top:.5rem"><table><tr><th>Date</th><th>Cash counted</th><th>GCash</th><th>Expected</th><th>Counted</th><th>Variance</th><th>Closed by</th></tr>${rows || '<tr><td colspan="7" class="mute">No end-of-day closings recorded in this date range yet.</td></tr>'}</table></div>${pg.html}</div>` + revCard();
      }
      const X = (id) => DB.SV.find((s) => s.id === id),
        pm = (v) => {
          const [h, m] = String(v || "0:0")
            .split(":")
            .map(Number);
          return Math.round(((h || 0) * 60 + (m || 0)) / 30) * 30;
        };
      async function setH(k, v) {
        const n = { ...DB.hours, [k]: pm(v) };
        if (!(n.o < n.c && n.ls >= n.o && n.ls <= n.le && n.le <= n.c)) {
          HE = "Opening must be before closing, and lunch must fall inside opening hours.";
          return render();
        }
        HE = "";
        try { await FN.saveSettings({ open_min: n.o, close_min: n.c, lunch_start_min: n.ls, lunch_end_min: n.le }); DB.hours = n; if (window.FN_SYNC) FN_SYNC.emit("catalog"); toast("Operating hours saved"); }
        catch (e) { fail(e); }
        render();
      }
      const tm = (l, v, k) =>
        `<div><label>${l}</label><input type="time" step="1800" value="${hhmm(v)}" onchange="setH('${k}',this.value)"></div>`;
      async function togDay(d, on) {
        const set = new Set(DB.openDays);
        on ? set.add(d) : set.delete(d);
        const days = [...set].sort((a, b) => a - b);
        try { await FN.saveSettings({ open_days: days }); DB.openDays = days; if (window.FN_SYNC) FN_SYNC.emit("catalog"); toast("Open days updated"); } catch (e) { fail(e); }
        render();
      }
      const svRow = (s) => {
        const i = (f, v, t = "number", st = "") =>
          `<td><input type="${t}" min="0" value="${esc(v)}"${st ? ` style="${st}"` : ""} onchange="svSet(${s.id},'${f}',this.value)" aria-label="${f}"></td>`;
        return `<tr style="${s.on === false ? "opacity:.55" : ""}"><td><img class="svt" src="${svImg(s)}" alt="Picture for ${esc(s.n)}" loading="lazy" style="cursor:pointer" title="Edit service and picture" onclick="svEditM(${s.id})"></td>${i("n", s.n, "text", "min-width:170px")}<td><select style="min-width:148px" onchange="svSet(${s.id},'g',this.value)">${GR.map((g) => `<option ${g === s.g ? "selected" : ""}>${g}</option>`).join("")}</select></td>${i("p", s.p, "number", "min-width:78px")}${i("px", s.px, "number", "min-width:78px")}${i("d", s.d, "number", "min-width:68px")}${i("dx", s.dx, "number", "min-width:68px")}<td style="text-align:right">${s.on === false ? `<small>Inactive</small> <button class="btn sm w" onclick="svActive(${s.id},true)">Reactivate</button> ` : ""}<button class="btn sm" onclick="svEditM(${s.id})">Edit</button> <button class="btn sm w" onclick="askRm(${s.id})">Remove</button></td></tr>`
      };
      const OERR = {
        NOT_IN_SERVICE: "Only appointments that are in service can be marked as completed.",
        BILL_FIRST: "Create the bill and collect payment first.",
        BALANCE_DUE: "Collect the remaining balance first.",
        STATUS_LOCKED: "This appointment can no longer be changed.",
        ASSIGN_TECHNICIAN_FIRST: "Assign a technician first.",
        TECH_OR_STATION_BUSY: "That technician or station is busy at that time.",
        NO_TECH_AVAILABLE: "All on-duty technicians are currently busy.",
        SALON_CLOSED: "The salon is currently outside operating hours.",
        NOT_BILLABLE: "This appointment can't be billed.",
        INVOICE_LOCKED: "This invoice already has a payment, so it can't be edited.",
        PRICE_OUT_OF_RANGE: "That price is outside the service's price range.",
        INVALID_SERVICE: "One of the services on this bill no longer exists. Remove it and pick the service again.",
        SALE_CLOSED: "This bill is already closed (paid or voided), so it can't be changed.",
        DISCOUNT_EXCEEDS_PAID_DEPOSIT: "The loyalty discount can't bring the bill below what was already paid in advance. Set the discount to No discount (the reward stays on the customer's card for their next visit) or add another service.",
        NAME_REQUIRED: "Enter the customer's name.",
        NO_LINES: "Add at least one service.",
        TECHNICIAN_REQUIRED: "Pick a technician for every service line.",
        INVALID_METHOD: "Pick a payment method.",
        SLOT_UNAVAILABLE: "That time slot is no longer available.",
        NOT_RESCHEDULABLE: "This appointment can no longer be rescheduled.",
        LOYALTY_NOT_ELIGIBLE: "Only registered loyalty members on their 5th (5%) or 10th (10%) visit qualify for a Loyalty Card discount.",
        DISCOUNT_EXCEEDS_UNPAID_BALANCE: "That discount would drop the total below what the customer already paid online.",
        INVALID_DISCOUNT: "Only Loyalty Card (5% / 10%) discounts are supported.",
        REOPEN_SAME_DAY_ONLY: "No-shows can only be reopened on the same day.",
        NOT_NOSHOW: "This appointment is not marked as a no-show.",
        REASON_REQUIRED: "Enter a short reason.",
        FORBIDDEN: "This account isn't allowed to do that.",
      };
      const errOf = (e) => OERR[String((e && e.message) || "").trim()] || (e && e.message) || "Something went wrong.";
      const fail = (e) => toast(errOf(e), "err");
      // Payment went through but "mark as completed" did not: say so instead of hiding it.
      const doneNote = (e) => " But the appointment couldn't be marked as completed: " + errOf(e);
      async function svSet(id, f, v) {
        const s = X(id), old = { ...s };
        s[f] = ["n", "g"].includes(f) ? String(v).trim() || s[f] : Math.max(0, +v || 0);
        if (s.px && s.px < s.p) s.px = s.p;
        if (s.dx && s.dx < s.d) s.dx = s.d;
        if (!s.d) s.d = old.d || 30;
        const cat = DB.CATS.find((c) => c.name === s.g);
        try {
          await FN.updateService(id, { name: s.n, category_id: cat.id, price: s.p, price_max: s.px || null, duration_min: s.d, duration_max: s.dx || null });
          if (window.FN_SYNC) FN_SYNC.emit("catalog");
          toast("Service updated");
        } catch (e) { Object.assign(s, old); fail(e); }
        render();
      }
      async function svActive(id, on) {
        try { await FN.updateService(id, { active: on }); X(id).on = on; if (window.FN_SYNC) FN_SYNC.emit("catalog"); toast(on ? "Service reactivated" : "Service deactivated"); } catch (e) { fail(e); }
        render();
      }
      /* ---------- Add / edit service pop-up: every price-list column plus the picture, in one place ---------- */
      let SVF = { id: null, file: null, clear: false };
      const svDraft = () => ({ id: SVF.id || 0, n: ($("#sv_n") || {}).value || "New service", g: ($("#sv_g") || {}).value || GR[0] });
      function svForm(s) {
        const v = s || { n: "", g: GR[0], p: 0, px: 0, d: 30, dx: 0, x: "" },
          num = (id, l, val, min = 0) => `<div><label>${l}</label><input id="${id}" type="number" min="${min}" step="any" value="${esc(val)}"></div>`;
        SVF = { id: s ? s.id : null, file: null, clear: false };
        modal(`<h3>${s ? "Edit service" : "Add a service"}</h3>
<div class="svpick"><img id="svp" class="svt big" src="${s ? svImg(s) : svgArt({ n: "New service", g: v.g })}" alt="Service picture"><div class="row" style="justify-content:center;gap:.4rem"><label class="btn w sm" style="cursor:pointer">Choose picture<input id="svf" type="file" accept="image/jpeg,image/png,image/webp" hidden onchange="svPick(this)"></label><button class="btn w sm" type="button" onclick="svNoPic()">Use generated art</button></div><small>JPG, PNG or WebP, any size. It is cropped to a square.</small></div>
${fld("sv_n", "Service name", "text", v.n)}<label>Group</label><select id="sv_g">${GR.map((g) => `<option ${g === v.g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>
<div class="sv2">${num("sv_p", "Price (₱)", v.p)}${num("sv_px", "Max price (0 = fixed)", v.px)}${num("sv_d", "Minutes", v.d, 5)}${num("sv_dx", "Max minutes (0 = fixed)", v.dx)}</div>
<label>Description (optional)</label><textarea id="sv_x" rows="2" maxlength="300">${esc(v.x)}</textarea><div id="sve"></div>${MF('<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="svSave()">' + (s ? "Save changes" : "Add service") + "</button>")}`);
      }
      const svAddM = () => svForm(null), svEditM = (id) => svForm(X(id));
      function svPick(inp) {
        const f = inp.files[0];
        if (!f) return;
        if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return ($("#sve").innerHTML = '<div class="msg">Please choose a JPG, PNG or WebP picture.</div>');
        SVF.file = f; SVF.clear = false; $("#sve").innerHTML = "";
        $("#svp").src = URL.createObjectURL(f);
      }
      function svNoPic() { SVF.file = null; SVF.clear = true; $("#svp").src = svgArt(svDraft()); }
      async function svSave() {
        const g = (id) => $("#" + id).value, n = g("sv_n").trim(), p = +g("sv_p") || 0, px = +g("sv_px") || 0, d = Math.round(+g("sv_d") || 0), dx = Math.round(+g("sv_dx") || 0),
          cat = DB.CATS.find((c) => c.name === g("sv_g")), err = (m) => ($("#sve").innerHTML = `<div class="msg">${m}</div>`);
        if (!n) return err("Enter a service name.");
        if (p < 0 || (px && px < p)) return err("Max price must be 0 or at least the price.");
        if (d < 5 || (dx && dx < d)) return err("Minutes must be at least 5, and max minutes 0 or at least the minutes.");
        const row = { category_id: cat.id, name: n, price: p, price_max: px || null, duration_min: d, duration_max: dx || null, detail: g("sv_x").trim() };
        try {
          if (SVF.id) await FN.updateService(SVF.id, row);
          else SVF.id = (await FN.insertService({ ...row, active: true, sort_order: Math.max(0, ...DB.SV.map((s) => s.id)) + 1 })).id;
        } catch (e) { return err(esc(e.message || "Could not save the service.")); }
        try {
          if (SVF.file) await FN.saveServiceImage(SVF.id, SVF.file);
          else if (SVF.clear && X(SVF.id) && X(SVF.id).imagePath) await FN.clearServiceImage(SVF.id);
        } catch (e) {
          await loadCatalogData(); render();
          return err("The service was saved, but the picture failed: " + esc(e.message || "upload error") + ". Run database_service_images.sql if you haven't, then try the picture again.");
        }
        await loadCatalogData(); if (window.FN_SYNC) FN_SYNC.emit("catalog"); modal(); toast("Service saved"); render();
      }
      const askRm = (id) => {
        const s = X(id),
          u = DB.appts.some((a) => (a.items || []).includes(id));
        modal(
          `<h3>${u ? "Deactivate" : "Remove"} ${esc(s.n)}?</h3><p>${u ? "This service appears in past appointments, so it will be deactivated instead of deleted. Customers and staff will no longer see it. Past records keep its original name and price." : "This service will be deleted from the price list."}</p>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="rmSv(${id})">${u ? "Deactivate" : "Remove"}</button>`)}`,
        );
      };
      async function rmSv(id) {
        const used = DB.appts.some((a) => (a.items || []).includes(id));
        try {
          if (used) { await FN.updateService(id, { active: false }); X(id).on = false; }
          else { await FN.deleteService(id); DB.SV.splice(DB.SV.indexOf(X(id)), 1); }
          if (window.FN_SYNC) FN_SYNC.emit("catalog");
          toast(used ? "Service deactivated" : "Service removed");
        } catch (e) { fail(e); }
        modal();
        render();
      }
      const payCard = () => {
        const p = DB.pay || {}, inp = (id, l, v, ph, extra = "") => `<div><label for="${id}">${l}</label><input id="${id}" value="${esc(v || "")}" placeholder="${ph}" ${extra}></div>`;
        return `<div class="card" style="margin-bottom:1rem"><b>GCash payment details</b><br><small>Customers see these when they pay for an online booking, then upload a screenshot of their GCash receipt with its 13-digit reference number for your team to verify.</small>${p.gcashNumber || p.qrUrl ? "" : '<div class="msg" style="margin:.6rem 0 0">Customers can\'t pay for bookings yet. Add your GCash number (or QR code) below.</div>'}
<div class="pay-grid">${inp("py_gn", "GCash account name", p.gcashName, "e.g. Fairytale Nails Salon", 'maxlength="60"')}${inp("py_gu", "GCash number", p.gcashNumber, "09XXXXXXXXX", 'maxlength="13" inputmode="numeric"')}</div>
${inp("py_nt", "Note for customers (optional)", p.note, "e.g. Payments are checked within 30 minutes during opening hours.", 'maxlength="200"')}
<p><button class="btn sm" onclick="savePay()">Save payment details</button></p>
<label>GCash QR code (optional)</label><small class="mute">Displayed on the customer payment screen so guests can scan directly with GCash.</small><div class="row" style="justify-content:flex-start;align-items:center;gap:1rem;margin-top:.4rem">${p.qrUrl ? `<img src="${esc(p.qrUrl)}" alt="GCash QR" style="width:110px;height:110px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff">` : '<small class="mute">Not uploaded yet.</small>'}<input type="file" accept="image/*" style="width:auto" onchange="qrUp(this,'gcash')"></div></div>`;
      };
      // Salon contact & location (TC-15, TC-21): shown in the customer site's footer, About page and after a receipt is sent.
      const contactCard = () => {
        const c = DB.contact || {}, inp = (id, l, v, ph, extra = "") => `<div><label for="${id}">${l}</label><input id="${id}" value="${esc(v || "")}" placeholder="${ph}" ${extra}></div>`;
        return `<div class="card" style="margin-bottom:1rem"><b>Salon contact &amp; location</b><br><small>Customers see these in the website footer, on the About page and after they send a payment receipt. Leave a field blank to hide it.</small>
<div class="pay-grid">${inp("ct_ad", "Address", c.address, "e.g. 12 Sampaguita St., Teachers Village, Quezon City", 'maxlength="160"')}${inp("ct_ph", "Phone / mobile", c.phone, "e.g. 0917 123 4567", 'maxlength="20" inputmode="tel"')}${inp("ct_em", "Email", c.email, "e.g. hello@yoursalon.com", 'maxlength="120" type="email"')}${inp("ct_ig", "Instagram username", c.instagram, "e.g. fairytale_nails.ph", 'maxlength="60"')}${inp("ct_fb", "Facebook page link", c.facebook, "e.g. https://www.facebook.com/yoursalon", 'maxlength="200"')}</div>
<p><button class="btn sm" onclick="saveContact()">Save contact details</button></p></div>`;
      };
      async function saveContact() {
        const v = (id) => (document.getElementById(id).value || "").trim().replace(/\s+/g, " ");
        const ad = v("ct_ad"), ph = v("ct_ph"), em = v("ct_em"), fb = v("ct_fb"), ig = v("ct_ig").replace(/^@/, "");
        if (ph && !/^[0-9+()\s-]{7,20}$/.test(ph)) return toast("Enter a valid phone number, e.g. 0917 123 4567.");
        if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return toast("Enter a valid email address.");
        if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) return toast("Enter just the Instagram username, e.g. fairytale_nails.ph.");
        if (fb && !/^(https?:\/\/)?(www\.|m\.|web\.)?(facebook|fb)\.com\/\S+$/i.test(fb)) return toast("Paste the full link to your Facebook page.");
        try {
          await FN.saveSettings({ salon_address: ad, salon_phone: ph, salon_email: em, salon_facebook: fb, salon_instagram: ig });
          DB.contact = { address: ad, phone: ph, email: em, facebook: fb, instagram: ig };
          if (window.FN_SYNC) FN_SYNC.emit("catalog");
          toast("Contact details saved.");
        } catch (e) { fail(e); }
        render();
      }
      async function savePay() {
        const v = (id) => (document.getElementById(id) ? document.getElementById(id).value : "").trim(), num = (id) => v(id).replace(/\D/g, "");
        const g = num("py_gu");
        if (!/^09\d{9}$/.test(g)) return toast("Enter a valid 11-digit GCash number starting with 09.");
        try {
          await FN.saveSettings({ pay_gcash_name: v("py_gn"), pay_gcash_number: g, pay_note: v("py_nt") });
          Object.assign(DB.pay, { gcashName: v("py_gn"), gcashNumber: g, note: v("py_nt") });
          if (window.FN_SYNC) FN_SYNC.emit("catalog");
          toast("GCash payment details saved.");
        } catch (e) { fail(e); }
        render();
      }
      async function qrUp(el) {
        const file = el.files && el.files[0];
        if (!file) return;
        try { await FN.savePaymentQr(file, "gcash"); await loadCatalogData(); if (window.FN_SYNC) FN_SYNC.emit("catalog"); toast("GCash QR code saved."); }
        catch (e) { fail(e); }
        render();
      }
      async function saveGrace(v) {
        const m = Math.max(0, Math.min(240, Math.round(+v || 0)));
        try {
          await FN.saveSettings({ noshow_grace_minutes: m });
          DB.noshowGrace = m;
          if (window.FN_SYNC) FN_SYNC.emit("catalog");
          toast("Auto no-show grace period saved (" + m + " min)");
        } catch (e) { fail(e); }
        render();
      }
      function ohs() {
        const H = DB.hours;
        const tabs = `<div class="subtabs">${[
          ["svc", "Services & Prices"],
          ["hrs", "Hours & Days Off"],
          ["pay", "Payments & Contact"],
        ].map(([k, l]) => `<button type="button" class="subtab ${HS_TAB === k ? "on" : ""}" onclick="HS_TAB='${k}';try{sessionStorage.setItem('taurus_hs_tab','${k}')}catch(e){}render()">${l}</button>`).join("")}</div>`;
        if (HS_TAB === "pay") return tabs + `<div class="set-grid">${payCard()}${contactCard()}</div>`;
        if (HS_TAB === "hrs") {
          const gr = DB.noshowGrace ?? 15;
          return tabs + `<div class="card" style="margin-bottom:1rem"><b>Operating hours</b><div class="hrs-grid">${tm("Opens", H.o, "o")}${tm("Closes", H.c, "c")}${tm("Lunch starts", H.ls, "ls")}${tm("Lunch ends", H.le, "le")}</div>${HE ? `<div class="msg">${HE}</div>` : ""}<small>Times use 30-minute steps.</small><label>Open days</label><div class="row" style="justify-content:flex-start;gap:1.2rem">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label style="display:inline-flex;gap:.3rem;align-items:center;margin:0;font-weight:400"><input type="checkbox" style="width:auto" ${DB.openDays.includes(d) ? "checked" : ""} onchange="togDay(${d},this.checked)">${DN[d]}</label>`).join("")}</div></div>
<div class="set-grid">
<div class="card"><b>Automatic No-Show</b><p class="mute" style="margin:.25rem 0 .6rem">Confirmed bookings that are not checked in within this grace period after their scheduled start time are automatically marked as <b>No-show</b>.</p><div class="row" style="justify-content:flex-start;gap:.6rem"><select style="width:auto" onchange="saveGrace(this.value)">${[0, 10, 15, 20, 30, 45, 60].map((m) => `<option value="${m}" ${gr === m ? "selected" : ""}>${m === 0 ? "Right at scheduled time (0 min)" : m + " minutes after start time"}</option>`).join("")}</select></div></div>
<div class="card"><b>Days off</b><div class="row" style="justify-content:flex-start;margin:.5rem 0"><input type="date" id="do" style="width:auto"><button class="btn sm" onclick="addOff()">Add day off</button></div><div class="chips">${
          [...DB.off]
            .sort()
            .map(
              (d) =>
                `<span class="chip">${d} <a style="cursor:pointer" onclick="rmOff('${d}')" aria-label="Remove ${d}">×</a></span>`,
            )
            .join("") ||
          "<small>No days off set. Customers cannot book on days off or on closed days.</small>"
        }</div></div></div>`;
        }
        const svq = SV_Q.trim().toLowerCase();
        const filteredSv = DB.SV.filter((s) => (!SV_G || s.g === SV_G) && (!svq || (s.n + " " + s.g + " " + (s.x || "")).toLowerCase().includes(svq)));
        const pg = opage(filteredSv, "svcs", 12);
        return tabs + `<div class="toolbar">
          <div class="toolbar-l">
            <input id="sv_q" type="search" placeholder="Search service name…" value="${esc(SV_Q)}" oninput="liveInp('sv_q',v=>{SV_Q=v;OPAG.svcs=1;})">
            <select onchange="SV_G=this.value;OPAG.svcs=1;render()"><option value="">All categories (${DB.SV.length})</option>${GR.map((g) => `<option value="${esc(g)}" ${SV_G === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>
            ${SV_Q || SV_G ? '<button type="button" class="btn w sm" onclick="SV_Q=\'\';SV_G=\'\';OPAG.svcs=1;render()">Clear</button>' : ""}
            <small class="mute">${filteredSv.length} service${filteredSv.length === 1 ? "" : "s"}</small>
          </div>
          <button class="btn sm" onclick="svAddM()">+ Add service</button>
        </div>
        <div class="card"><div class="tbl"><table><tr><th>Preview</th><th>Name</th><th>Group</th><th>Price</th><th>Max price</th><th>Minutes</th><th>Max min</th><th style="text-align:right">Actions</th></tr>${pg.items.length ? pg.items.map(svRow).join("") : '<tr><td colspan="8" class="empty">No services match your filter.</td></tr>'}</table></div>${pg.html}<small>Max price and max minutes: 0 means no range.</small></div>`;
      }
      async function addOff() {
        const v = $("#do").value;
        if (v && !DB.off.includes(v)) {
          try { await FN.addDayOff(v); DB.off.push(v); if (window.FN_SYNC) FN_SYNC.emit("catalog"); toast("Day off added"); } catch (e) { fail(e); }
          render();
        }
      }
      async function rmOff(d) {
        try { await FN.removeDayOff(d); DB.off = DB.off.filter((x) => x !== d); if (window.FN_SYNC) FN_SYNC.emit("catalog"); toast("Day off removed"); } catch (e) { fail(e); }
        render();
      }
      const DW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const TECH_SPECS = [
        ["Basic Manicure & Pedicure", /basic|classic|regular|pedicure|manicure/i],
        ["Gel Manicure", /\bgel\b.*mani|\bgel\b(?!.*pedi)/i],
        ["Gel Pedicure", /\bgel\b.*pedi/i],
        ["Nail Extensions / BIAB", /extension|biab|polygel|enhancement/i],
        ["Nail Art & 3D Design", /\bart\b|design|3d|floral|chrome|ombre/i],
        ["Spa & Relaxation", /spa|relax|massage|paraffin/i],
        ["Nail Removal", /removal/i],
        ["Kids Manicure & Pedicure", /kids/i],
      ];
      function parseTechSpecs(spStr) {
        const raw = String(spStr || "").trim();
        if (!raw) return [];
        const parts = raw.split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean);
        const picked = new Set();
        // Exact label matches first
        parts.forEach((p) => {
          const exact = TECH_SPECS.find(([lbl]) => lbl.toLowerCase() === p.toLowerCase());
          if (exact) picked.add(exact[0]);
        });
        // Fallback keyword matching for legacy free-text specialties (e.g. "Gel & extensions", "Basics & removal")
        if (!picked.size) {
          TECH_SPECS.forEach(([lbl, rx]) => { if (rx.test(raw)) picked.add(lbl); });
        }
        return [...picked];
      }
      function spTagsHtml(spStr) {
        const list = String(spStr || "").split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean);
        return list.length
          ? list.map((s) => `<span class="sp-tag">${esc(s)}</span>`).join("")
          : '<span class="mute" style="font-size:.8rem">Select specialties…</span>';
      }
      function spGridHtml(name, selected) {
        const set = new Set(selected || []);
        return `<div class="sp-grid">${TECH_SPECS.map(([lbl]) => `<label class="sp-opt"><input type="checkbox" name="${name}" value="${esc(lbl)}" ${set.has(lbl) ? "checked" : ""} onchange="spCount('${name}')"><span>${esc(lbl)}</span></label>`).join("")}</div><small class="mute" id="${name}_cnt">${set.size} ${set.size === 1 ? "specialty" : "specialties"} selected</small>`;
      }
      function spCount(name) {
        const n = document.querySelectorAll(`input[name="${name}"]:checked`).length;
        const el = $("#" + name + "_cnt");
        if (el) el.textContent = `${n} ${n === 1 ? "specialty" : "specialties"} selected`;
      }
      function spPicked(name) {
        return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((i) => i.value);
      }
      function editTechSp(id) {
        const t = TE.find((x) => x.id === id);
        if (!t) return;
        const cur = parseTechSpecs(t.sp);
        modal(`<h3>Specialties · ${esc(t.n)}</h3>
        <p class="mute" style="margin-top:0">Select one or more specialties for <b>${esc(t.n)}</b>. Customers see these during booking, and they power the automatic technician recommendations.</p>
        ${spGridHtml("esp", cur)}
        <div id="sp_err"></div>
        ${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="saveTechSp(${id})">Save specialties</button>`)}`);
      }
      async function saveTechSp(id) {
        const list = spPicked("esp");
        if (!list.length) return ($("#sp_err").innerHTML = '<div class="msg" style="margin-top:.6rem">Please select at least 1 specialty.</div>');
        modal();
        await techSet(id, "sp", list.join(", "));
      }
      function oteam() {
        const spg = opage(DB.staff, "team_staff", 10);
        const tpg = opage(TE, "team_techs", 10);
        return `<div class="row"><h3 style="margin:0">Receptionist-manager accounts</h3><button class="btn sm" onclick="acc('')">+ Add staff account</button></div><div class="card" style="margin:.6rem 0 1.4rem"><div class="tbl"><table><tr><th>Name</th><th>Email</th><th>Status</th><th style="text-align:right">Actions</th></tr>${spg.items.map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.user)}</td><td>${s.on ? "Active" : "Inactive"}</td><td style="text-align:right"><button class="btn sm w" onclick="acc('${s.id}')">Edit name</button> <button class="btn sm w" onclick="askStaffActive('${s.id}',${s.on ? "false" : "true"})">${s.on ? "Deactivate" : "Activate"}</button> <button class="btn sm w" onclick="askStaffDelete('${s.id}')">Delete</button></td></tr>`).join("") || '<tr><td colspan="4">No staff accounts yet.</td></tr>'}</table></div>${spg.html}</div>
<div class="row"><h3 style="margin:0">Nail technicians</h3><button class="btn sm" onclick="addTech()">+ Add technician</button></div><p class="mute">Technicians are records only. They do not have logins; receptionists assign them to appointments. Click any technician's <b>Specialties</b> to choose multiple skills, or <b>History</b> to view past visits.</p><div class="card"><div class="tbl"><table><tr><th>Name</th><th>Specialty</th><th>Rating</th><th>Weekly day off</th><th>Commission %</th><th>Status</th><th style="text-align:right">Actions</th></tr>${tpg.items.map((t) => `<tr style="${t.on === false ? "opacity:.55" : ""}"><td><input value="${esc(t.n)}" onchange="techSet(${t.id},'n',this.value)"></td><td><button type="button" class="sp-btn" onclick="editTechSp(${t.id})" title="Click to choose specialties"><span class="sp-tags">${spTagsHtml(t.sp)}</span><span class="sp-edit-ic">Edit</span></button></td><td class="nowrap" style="color:#b8861e;font-weight:600">${techRating(t.id)}</td><td><select onchange="techSet(${t.id},'off',this.value)"><option value="" ${t.off == null ? "selected" : ""}>None</option>${DW.map((d, i) => `<option value="${i}" ${t.off === i ? "selected" : ""}>${d}</option>`).join("")}</select></td><td><input type="number" min="0" max="100" step="1" style="width:90px" value="${Math.round((t.rate ?? 0.3) * 100)}" onchange="techSet(${t.id},'rate',this.value)"></td><td><button class="btn sm w" onclick="askTechActive(${t.id})">${t.on === false ? "Activate" : "Deactivate"}</button></td><td style="text-align:right;white-space:nowrap"><button class="btn sm w" onclick="showTechHist(${t.id})">History</button> <button class="btn sm w" onclick="askTechDelete(${t.id})">Delete</button></td></tr>`).join("") || '<tr><td colspan="7" class="empty">No technicians yet.</td></tr>'}</table></div>${tpg.html}<small>Commission is saved on each sale at the time it is made, so changing a rate never alters past reports.</small></div>`;
      }
      function showTechHist(id) {
        const t = TE.find((x) => x.id === id);
        if (!t) return;
        const all = [...DB.appts, ...(DB.walkSales || [])]
          .filter((a) => a.staff === id || (a.lines || []).some((l) => l.tech === id))
          .sort((a, b) => key(b).localeCompare(key(a)));
        const done = all.filter((a) => a.status === "completed");
        const upc = all.filter((a) => ["confirmed", "waiting", "service"].includes(a.status) && a.date >= today());
        let salesTot = 0, commTot = 0;
        done.forEach((a) => {
          linesOf(a).filter((l) => l.tech === id).forEach((l) => {
            salesTot += +l.p || 0;
            commTot += (+l.p || 0) * (l.rate ?? t.rate ?? 0.3);
          });
        });
        const rows = all.slice(0, 40).map((a) => `<tr>
          <td class="nowrap"><b>${a.date}</b><br><small class="mute">${m2t(a.start)}</small></td>
          <td class="nowrap"><b>${esc(a.name)}</b>${a.standalone ? ' <small class="mute">(walk-in)</small>' : ""}</td>
          <td class="svc-col">${esc(a.svc)}</td>
          <td class="nowrap">${pill(a.status)}</td>
          <td class="nowrap">${a.total != null ? php(a.total) : a.price ? '<span class="mute">est. ' + php(a.price) + "</span>" : "—"}</td>
          <td style="text-align:right">${a.standalone ? "" : `<button class="btn sm w" onclick="showH('${a.id}')">Details</button>`}</td>
        </tr>`).join("");
        modal(`<div class="rpt-modal">
          <div class="row" style="justify-content:space-between;align-items:flex-start">
            <div><h3 style="margin:0">${esc(t.n)} · Appointment History</h3><small class="mute">${esc(t.sp || "Nail Technician")} · Day off: ${t.off == null ? "None" : DW[t.off]} · Commission: ${Math.round((t.rate ?? 0.3) * 100)}% · Rating: ${techRating(t.id)}</small></div>
            <span class="pill ${t.on === false ? "cancelled" : "completed"}">${t.on === false ? "Inactive" : "Active"}</span>
          </div>
          <div class="rpt-grid">
            <div class="rpt-box"><small>Total Visits</small><b>${all.length}</b><small>${upc.length} upcoming</small></div>
            <div class="rpt-box"><small>Completed</small><b>${done.length}</b><small>Finished services</small></div>
            <div class="rpt-box"><small>Sales Generated</small><b>${php(salesTot)}</b><small>Completed service lines</small></div>
            <div class="rpt-box"><small>Commission Earned</small><b>${php(commTot)}</b><small>All recorded visits</small></div>
          </div>
          <div class="tbl" style="max-height:360px;overflow:auto"><table><tr><th>Date / Time</th><th>Customer</th><th>Services</th><th>Status</th><th>Amount</th><th style="text-align:right">Actions</th></tr>${rows || '<tr><td colspan="6" class="empty">No appointments recorded for this technician yet.</td></tr>'}</table></div>
          ${all.length > 40 ? `<small class="mute">Showing latest 40 of ${all.length} visits.</small>` : ""}
          ${MF(`<button class="btn w" onclick="modal();CM.t=${id};go('comm')">Open Commission Report →</button><button class="btn" onclick="modal()">Close</button>`)}
        </div>`);
      }
      async function techSet(id, f, v) {
        const t = TE.find((x) => x.id === id), old = { ...t };
        if (f === "n") t.n = String(v).trim() || t.n;
        else if (f === "sp") t.sp = String(v).trim();
        else if (f === "off") t.off = v === "" ? null : +v;
        else if (f === "rate") t.rate = Math.min(1, Math.max(0, (+v || 0) / 100));
        else if (f === "on") t.on = v;
        try {
          await FN.updateTechnician(id, { name: t.n, specialty: t.sp, day_off: t.off, commission_rate: t.rate, active: t.on !== false });
          if (window.FN_SYNC) FN_SYNC.emit("catalog");
          toast("Technician updated");
        } catch (e) { Object.assign(t, old); fail(e); }
        render();
      }
      // TC 8 / 9: a form first, with name and at least 1 specialty required.
      function addTech() {
        modal(`<h3>Add technician</h3><label for="nt_n">Name</label><input id="nt_n" maxlength="60" placeholder="e.g. Ana"><small class="fhint" id="nt_n_h"></small><label>Specialties <small class="mute">(pick 1 or more)</small></label>${spGridHtml("nt_sp", [])}<small class="fhint" id="nt_s_h" style="display:block;margin-top:.25rem">Customers see these, and they are used to recommend technicians.</small><div class="two-col" style="display:grid;grid-template-columns:1fr 1fr;gap:0 .8rem"><div><label for="nt_o">Weekly day off</label><select id="nt_o"><option value="">None</option>${DW.map((d, i) => `<option value="${i}">${d}</option>`).join("")}</select></div><div><label for="nt_r">Commission %</label><input id="nt_r" type="number" min="0" max="100" step="1" value="30"></div></div><div id="ae"></div>${MF('<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="saveTech()">Add technician</button>')}`);
        $("#nt_n").focus();
      }
      async function saveTech() {
        const n = $("#nt_n").value.trim().replace(/\s+/g, " "), spList = spPicked("nt_sp"), sp = spList.join(", "), r = +$("#nt_r").value;
        const bad = (id, m) => { $("#" + id + "_h").textContent = m; $("#" + id + "_h").style.color = "var(--red)"; const el = $("#" + id); if (el) el.focus(); };
        $("#nt_n_h").textContent = "";
        $("#nt_s_h").textContent = "Customers see these, and they are used to recommend technicians.";
        $("#nt_s_h").style.color = "";
        if (n.length < 2) return bad("nt_n", "Enter the technician's name (at least 2 letters).");
        if (!spList.length) return bad("nt_s", "Please check at least 1 specialty.");
        if (!(r >= 0 && r <= 100)) return ($("#ae").innerHTML = '<div class="msg">Commission must be between 0 and 100.</div>');
        try {
          await FN.insertTechnician({ name: n, specialty: sp, day_off: $("#nt_o").value === "" ? null : +$("#nt_o").value, commission_rate: r / 100 });
          await loadCatalogData(); if (window.FN_SYNC) FN_SYNC.emit("catalog"); modal(); toast(n + " was added."); render();
        } catch (e) { $("#ae").innerHTML = `<div class="msg">${esc(e.message)}</div>`; }
      }
      // TC 7: activating / deactivating asks first; Cancel leaves everything as it was.
      function askTechActive(id) {
        const t = TE.find((x) => x.id === id), off = t.on !== false;
        modal(`<h3>${off ? "Deactivate" : "Activate"} ${esc(t.n)}?</h3><p class="mute">${off ? "They will no longer appear for customers or in new bookings. Their past bookings and sales stay in the records." : "They will appear again for customers and in new bookings."}</p>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="modal();techSet(${id},'on',${off ? "false" : "true"})">${off ? "Deactivate" : "Activate"}</button>`)}`);
      }
      function askStaffActive(id, on) {
        const s = DB.staff.find((x) => x.id === id);
        modal(`<h3>${on ? "Activate" : "Deactivate"} ${esc(s ? s.name : "this staff account")}?</h3><p class="mute">${on ? "They will be able to sign in to the staff portal again." : "They will no longer be able to sign in to the staff portal. You can activate them again later."}</p>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="modal();staffActive('${id}',${on})">${on ? "Activate" : "Deactivate"}</button>`)}`);
      }
      // Delete a staff account: "Are you sure?", then type DELETE to confirm.
      function askStaffDelete(id) {
        const s = DB.staff.find((x) => x.id === id);
        if (!s) return;
        modal(`<h3>Delete ${esc(s.name)}'s staff account?</h3><p>They will lose access to the staff portal and be removed from this list. Their login stays as a normal customer account, and their past sales and records are kept.</p>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="askStaffDelete2('${id}')">Continue</button>`)}`);
      }
      function askStaffDelete2(id) {
        const s = DB.staff.find((x) => x.id === id);
        modal(`<h3>Are you sure?</h3><p>This can't be undone. To confirm, type <b>DELETE</b> below, in capital letters.</p><label for="sd_c">Type DELETE</label><input id="sd_c" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="DELETE" oninput="document.getElementById('sd_go').disabled=this.value.trim()!=='DELETE'" onkeydown="if(event.key==='Enter'&&this.value.trim()==='DELETE')staffDelete('${id}')"><div id="ae"></div>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" id="sd_go" disabled onclick="staffDelete('${id}')">Delete ${esc(s ? s.name : "account")}</button>`)}`);
        document.getElementById("sd_c").focus();
      }
      async function staffDelete(id) {
        const box = document.getElementById("sd_c"), s = DB.staff.find((x) => x.id === id);
        if (!box || box.value.trim() !== "DELETE") return;
        try {
          await FN.removeStaff(id);
          await loadStaff(); modal(); toast((s ? s.name : "The") + " staff account was deleted."); render();
        } catch (e) {
          const m = String(e.message || "");
          $("#ae").innerHTML = `<div class="msg">${esc(/CANNOT_REMOVE_SELF/.test(m) ? "You can't delete your own account." : /ALREADY_OWNER/.test(m) ? "Owner accounts can't be deleted here." : /NOT_STAFF/.test(m) ? "This account is no longer a staff account. Refresh the page." : m)}</div>`;
        }
      }
      // TC 13: delete a technician added by mistake (only if they were never used in a booking or sale).
      function askTechDelete(id) {
        const t = TE.find((x) => x.id === id);
        modal(`<h3>Delete ${esc(t.n)}?</h3><p>Are you sure you want to delete this technician? This can't be undone.</p><p class="mute">Use this for a technician added by mistake. If they already have bookings or sales, deactivate them instead so the records stay complete.</p>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="techDelete(${id})">Delete technician</button>`)}`);
      }
      async function techDelete(id) {
        const t = TE.find((x) => x.id === id);
        try { await FN.deleteTechnician(id); await loadCatalogData(); if (window.FN_SYNC) FN_SYNC.emit("catalog"); modal(); toast((t ? t.n : "Technician") + " was deleted."); }
        catch (e) {
          const m = String(e.message || "");
          modal(`<h3>Could not delete</h3><p>${/IN_USE/.test(m) ? esc(t ? t.n : "This technician") + " already has bookings or sales in the records, so they can't be deleted. Deactivate them instead." : /NOT_DELETED/.test(m) ? "The technician could not be deleted. Deactivate them instead." : esc(m)}</p>${MF('<button class="btn" onclick="modal()">OK</button>')}`);
        }
        render();
      }
      function acc(id) {
        const s = DB.staff.find((x) => x.id === id);
        modal(
          s
            ? `<h3>Edit staff name</h3>${fld("ac_n", "Full name", "text", s.name)}<p class="mute">${esc(s.user)}</p><div id="ae"></div>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="saveAcc('${id}')">Save</button>`)}`
            : `<h3>Add staff account</h3><p class="mute">The person must first create an account by signing up on the customer site with their email. Enter that email here to give them staff access.</p>${fld("ac_e", "Their email", "email", "")}<div id="ae"></div>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="saveAcc('')">Add staff</button>`)}`,
        );
      }
      const ERRS = { NO_ACCOUNT_FOR_EMAIL: "No account with that email yet. Ask them to sign up on the customer site first.", ALREADY_OWNER: "That account is an owner account." };
      async function saveAcc(id) {
        try {
          if (id) {
            const n = $("#ac_n").value.trim();
            if (!n) return ($("#ae").innerHTML = '<div class="msg">Enter a name.</div>');
            await FN.renameProfile(id, n);
          } else {
            const e = $("#ac_e").value.trim();
            if (!/^\S+@\S+\.\S+$/.test(e)) return ($("#ae").innerHTML = '<div class="msg">Enter a valid email.</div>');
            await FN.addStaffByEmail(e);
          }
          await loadStaff(); modal(); render();
        } catch (e) {
          const k = Object.keys(ERRS).find((x) => (e.code || e.message || "").includes(x));
          $("#ae").innerHTML = `<div class="msg">${esc(k ? ERRS[k] : e.message)}</div>`;
        }
      }
      async function staffActive(id, on) {
        try { await FN.setStaffActive(id, on); await loadStaff(); } catch (e) { fail(e); }
        render();
      }
      const linesOf = (a) =>
        a.lines && a.lines.length
          ? a.lines
          : [{ n: a.svc, p: a.sub ?? a.price, tech: a.staff }];
      function cmRows(tid = CM.t) {
        CM.f = CM.f || dAgo(29);
        CM.e = CM.e || today();
        return [...DB.appts, ...(DB.walkSales || [])]
          .filter((a) => a.status === "completed" && inR(a, CM.f, CM.e))
          .flatMap((a) =>
            linesOf(a)
              .filter((l) => !tid || l.tech === tid)
              .map((l) => ({
                techId: l.tech,
                date: a.date,
                code: a.rno || a.code,
                svc: l.n,
                base: +l.p || 0,
                c: (+l.p || 0) * (l.rate ?? 0.3),
                k: key(a),
              })),
          )
          .sort((a, b) => a.k.localeCompare(b.k));
      }
      function ocomm() {
        CM.f = CM.f || dAgo(29);
        CM.e = CM.e || today();
        const fmtD = (iso) => {
          if (!iso) return "";
          const dt = new Date(iso + "T00:00:00");
          return isNaN(dt) ? iso : dt.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
        };
        const cmPreset = (days, lbl) => {
          const f = dAgo(days - 1), e = today(), on = CM.f === f && CM.e === e;
          return `<button type="button" class="btn sm ${on ? "" : "w"}" onclick="CM.f='${f}';CM.e='${e}';render()">${lbl}</button>`;
        };
        const techOpts = `<option value="0" ${!CM.t ? "selected" : ""}>All technicians</option>` + TE.map((t) => `<option value="${t.id}" ${CM.t === t.id ? "selected" : ""}>${esc(t.n)}</option>`).join("");
        const dateFilterHtml = `<div class="date-range"><span class="dr-lbl">From</span><input type="date" aria-label="Start date" value="${CM.f}" max="${CM.e || today()}" onchange="CM.f=this.value;if(CM.e&&CM.f>CM.e)CM.e=CM.f;render()"><span class="dr-sep">→</span><span class="dr-lbl">To</span><input type="date" aria-label="End date" value="${CM.e}" min="${CM.f || ""}" onchange="CM.e=this.value;if(CM.f&&CM.e<CM.f)CM.f=CM.e;render()"></div>`;
        const periodSummary = `<span class="cm-period-txt">Showing period: <b>${esc(fmtD(CM.f))}</b> to <b>${esc(fmtD(CM.e))}</b></span>`;
        const payoutRows = (list) => {
          const pg = opage(list, "payouts", 10);
          return `<div class="card"><b>Settled commission payouts${CM.t ? " · " + esc(te(CM.t)) : ""}</b><div class="tbl" style="margin-top:.5rem"><table><tr><th>Paid on</th><th>Technician</th><th>Cutoff period</th><th>Services</th><th>Commission paid</th><th>Method</th><th>Notes</th></tr>${pg.items.map((p) => `<tr><td class="nowrap">${new Date(p.paid_at).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}</td><td class="nowrap"><b>${esc(te(p.technician_id))}</b></td><td class="nowrap">${esc(fmtD(p.period_from))} – ${esc(fmtD(p.period_to))}</td><td>${p.service_count}</td><td class="nowrap"><b>${php(p.commission_total)}</b></td><td class="nowrap">${esc(oPayLbl(p.method))}</td><td class="svc-col">${esc(p.notes || "—")}</td></tr>`).join("") || '<tr><td colspan="7" class="mute">No commission payouts recorded yet.</td></tr>'}</table></div>${pg.html}</div>`;
        };
        if (!CM.t) {
          const allLines = cmRows(0);
          const summaries = TE.map((t) => {
            const rows = allLines.filter((r) => r.techId === t.id);
            const base = rows.reduce((s, r) => s + r.base, 0);
            const comm = rows.reduce((s, r) => s + r.c, 0);
            const settled = (DB.payouts || []).find((p) => p.technician_id === t.id && p.period_from === CM.f && p.period_to === CM.e);
            return { t, count: rows.length, base, comm, settled };
          }).sort((a, b) => b.comm - a.comm || b.count - a.count || a.t.n.localeCompare(b.t.n));
          const totSvc = summaries.reduce((s, x) => s + x.count, 0);
          const totBase = summaries.reduce((s, x) => s + x.base, 0);
          const totComm = summaries.reduce((s, x) => s + x.comm, 0);
          const unpaidCnt = summaries.filter((x) => x.comm > 0 && !x.settled).length;
          const sumPg = opage(summaries, "comm_all", 10);
          return `<div class="cm-bar noprint">
            <div class="cm-bar-row">
              <div class="cm-bar-grp"><select aria-label="Filter by technician" style="width:auto" onchange="CM.t=+this.value;OPAG.payouts=1;OPAG.comm_lines=1;render()">${techOpts}</select>${dateFilterHtml}</div>
              <div class="cm-bar-grp"><button class="btn w sm" onclick="csv()">Export CSV</button><button class="btn w sm" onclick="print()">Print Report</button></div>
            </div>
            <div class="cm-bar-row">
              <div class="cm-bar-grp">${cmPreset(1, "Today")}${cmPreset(7, "Last 7 days")}${cmPreset(15, "Last 15 days")}${cmPreset(30, "Last 30 days")}</div>
              ${periodSummary}
            </div>
          </div>
<div class="stats" style="margin-bottom:1rem"><div class="card stat"><small>Completed Services</small><b>${totSvc}</b><small>${esc(fmtD(CM.f))} – ${esc(fmtD(CM.e))}</small></div><div class="card stat"><small>Total Sales</small><b>${php(totBase)}</b><small>Walk-ins included · voided excluded</small></div><div class="card stat"><small>Total Commissions</small><b>${php(totComm)}</b><small>${unpaidCnt ? unpaidCnt + " technician" + (unpaidCnt === 1 ? "" : "s") + " pending payout" : "All earned commissions settled"}</small></div></div>
<div class="card" style="margin-bottom:1rem"><div class="row" style="justify-content:space-between;margin-bottom:.4rem"><div><b>All Technicians · Commission Summary</b><br><small class="mute">Click any technician row to inspect their itemized services and commission breakdown.</small></div></div><div class="tbl"><table><tr><th>Technician</th><th>Rate</th><th>Services</th><th>Sales</th><th>Commission</th><th>Status</th><th style="text-align:right">Actions</th></tr>${sumPg.items.map(({ t, count, base, comm, settled }) => {
            const ini = esc(String(t.n || "T").trim().split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase());
            const stPill = settled ? `<span class="pill completed" data-tip="Paid via ${esc(oPayLbl(settled.method))} on ${new Date(settled.paid_at).toLocaleDateString()}">Paid ✓</span>`
              : comm > 0 ? '<span class="pill pending">Unpaid</span>'
              : '<span class="mute">No sales</span>';
            return `<tr class="clk-row" onclick="CM.t=${t.id};OPAG.payouts=1;OPAG.comm_lines=1;render()" style="${t.on === false ? "opacity:.6" : ""}">
              <td class="nowrap"><div style="display:flex;align-items:center;gap:.55rem"><span class="tech-av" style="width:32px;height:32px;font-size:.76rem;flex:0 0 32px">${ini}</span><div><b>${esc(t.n)}</b> <span style="color:#b8861e;font-weight:600;font-size:.78rem">${techRating(t.id)}</span><br><small class="mute">${esc(t.sp || "Nail Technician")}</small></div></div></td>
              <td class="nowrap">${Math.round((t.rate ?? 0.3) * 100)}%</td>
              <td class="nowrap">${count}</td>
              <td class="nowrap">${php(base)}</td>
              <td class="nowrap"><b>${php(comm)}</b></td>
              <td class="nowrap">${stPill}</td>
              <td style="text-align:right;white-space:nowrap" onclick="event.stopPropagation()"><button class="btn sm w" onclick="CM.t=${t.id};OPAG.payouts=1;OPAG.comm_lines=1;render()">View details</button>${comm > 0 ? ` <button class="btn sm" onclick="payCommM(${t.id},${count},${base.toFixed(2)},${comm.toFixed(2)})">${settled ? "Update payout" : "Mark as Paid"}</button>` : ""}</td>
            </tr>`;
          }).join("") || '<tr><td colspan="7" class="empty">No technicians yet.</td></tr>'}<tr><th colspan="2">Total (${summaries.length} technicians)</th><th>${totSvc}</th><th>${php(totBase)}</th><th>${php(totComm)}</th><th colspan="2"></th></tr></table></div>${sumPg.html}</div>
${payoutRows(DB.payouts || [])}`;
        }
        const L = cmRows(CM.t),
          lPg = opage(L, "comm_lines", 15),
          baseTot = L.reduce((t, r) => t + r.base, 0),
          tot = L.reduce((t, r) => t + r.c, 0),
          settled = (DB.payouts || []).find((p) => p.technician_id === CM.t && p.period_from === CM.f && p.period_to === CM.e),
          techPayouts = (DB.payouts || []).filter((p) => p.technician_id === CM.t);
        return `<div class="cm-bar noprint">
          <div class="cm-bar-row">
            <div class="cm-bar-grp"><button class="btn w sm" onclick="CM.t=0;OPAG.payouts=1;render()">← All technicians</button><select aria-label="Filter by technician" style="width:auto" onchange="CM.t=+this.value;OPAG.payouts=1;OPAG.comm_lines=1;render()">${techOpts}</select>${dateFilterHtml}</div>
            <div class="cm-bar-grp">${tot > 0 ? `<button class="btn sm" onclick="payCommM(${CM.t},${L.length},${baseTot.toFixed(2)},${tot.toFixed(2)})">${settled ? "Update payout" : "Mark as Paid"}</button>` : ""}<button class="btn w sm" onclick="csv()">Export CSV</button><button class="btn w sm" onclick="print()">Print Report</button></div>
          </div>
          <div class="cm-bar-row">
            <div class="cm-bar-grp">${cmPreset(1, "Today")}${cmPreset(7, "Last 7 days")}${cmPreset(15, "Last 15 days")}${cmPreset(30, "Last 30 days")}</div>
            ${periodSummary}
          </div>
        </div>
<div class="card" style="margin-bottom:1rem"><div class="row" style="justify-content:space-between"><div><b>Commission report: ${esc(te(CM.t))}</b> <span style="color:#b8861e;font-weight:600;margin-left:.3rem">${techRating(CM.t)}</span><br><small>${esc(fmtD(CM.f))} to ${esc(fmtD(CM.e))} · Each technician's commission rate (saved when the sale was made). Includes walk-in sales; voided bills are excluded.</small></div>${settled ? `<span class="pill completed" data-tip="Paid via ${esc(oPayLbl(settled.method))} on ${new Date(settled.paid_at).toLocaleDateString()}">Paid ✓</span>` : ""}</div><div class="tbl" style="margin-top:.5rem"><table><tr><th>Date</th><th>Receipt</th><th>Service</th><th>Amount</th><th>Commission</th></tr>${lPg.items.map((r) => `<tr><td>${esc(fmtD(r.date))}</td><td>${r.code}</td><td>${esc(r.svc)}</td><td>${php(r.base)}</td><td>${php(r.c)}</td></tr>`).join("") || '<tr><td colspan="5" class="mute">No completed service lines in this range.</td></tr>'}<tr><th colspan="3">Total (${L.length} service${L.length === 1 ? "" : "s"})</th><th>${php(baseTot)}</th><th>${php(tot)}</th></tr></table></div>${lPg.html}</div>
${payoutRows(techPayouts)}`;
      }
      function payCommM(techId, cnt, base, tot) {
        modal(`<h3>Mark commission as paid</h3><p class="mute" style="margin-top:0"><b>${esc(te(techId))}</b> · ${esc(CM.f)} to ${esc(CM.e)} (${cnt} service${cnt === 1 ? "" : "s"})<br>Commission total: <b>${php(tot)}</b></p>
        <label for="cp_m">Payout method</label><select id="cp_m"><option value="cash">Cash</option><option value="gcash">GCash</option></select>
        <label for="cp_n">Notes (optional)</label><input id="cp_n" maxlength="300" placeholder="e.g. Reference number or cutoff note">
        ${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="payCommGo(${techId},${cnt},${base},${tot})">Record payout</button>`)}`);
      }
      async function payCommGo(techId, cnt, base, tot) {
        try {
          await FN.recordCommissionPayout({ techId, from: CM.f, to: CM.e, count: cnt, base, total: tot, method: $("#cp_m").value, notes: ($("#cp_n").value || "").trim() });
          modal(); toast("Commission payout recorded"); await loadAppts(true); render();
        } catch (e) { fail(e); }
      }
      function csv() {
        let t = "", fname = "";
        if (!CM.t) {
          const all = cmRows(0);
          t = "Technician,Rate %,Services,Sales,Commission\n" + TE.map((tech) => {
            const rows = all.filter((r) => r.techId === tech.id);
            const base = rows.reduce((s, r) => s + r.base, 0);
            const comm = rows.reduce((s, r) => s + r.c, 0);
            return `"${tech.n}",${Math.round((tech.rate ?? 0.3) * 100)},${rows.length},${base.toFixed(2)},${comm.toFixed(2)}`;
          }).join("\n");
          fname = `commissions-all-technicians-${CM.f}-to-${CM.e}.csv`;
        } else {
          t = "Date,Receipt,Service,Amount,Commission\n" +
            cmRows(CM.t).map((r) => `${r.date},${r.code},"${r.svc}",${r.base},${r.c.toFixed(2)}`).join("\n");
          fname = `commission-${te(CM.t).replace(/\W+/g, "-")}-${CM.f}-to-${CM.e}.csv`;
        }
        if (dl(fname, t, "text/csv")) return toast("CSV downloaded");
        modal(
          `<h3>Export CSV</h3><p class="mute">The download was blocked. Copy this text into a .csv file instead.</p><textarea id="cv" style="width:100%;height:200px;font:12px monospace" readonly>${esc(t)}</textarea>${MF(`<button class="btn w" onclick="modal()">Close</button><button class="btn" onclick="$('#cv').select();try{document.execCommand('copy')}catch(e){}">Copy</button>`)}`,
        );
      }
      const toast = (m, tone) => {
        const text = String(m || "");
        const k = tone || (/cannot|can't|failed|error|short|invalid|not allowed|must be|less than|blocked|already taken|something went wrong|could not|enter |pick |please tick|please give|tell the customer/i.test(text) ? "err"
          : /outside|warning|check|wait|re-upload|rejected|voided|deactivated|removed|deleted|off duty|on break/i.test(text) ? "warn"
          : /saved|updated|completed|paid|approved|confirmed|started|added|reopened|rescheduled|recorded|downloaded|exported|on duty|copied|featured/i.test(text) ? "ok" : "info");
        const icMap = { ok: "✓", info: "i", warn: "!", err: "×" };
        const ttlMap = { ok: "Done", info: "Notice", warn: "Heads up", err: "Action needed" };
        const dur = k === "err" ? 5000 : 3800;
        let stack = document.getElementById("nt-stack");
        if (!stack) { stack = document.createElement("div"); stack.id = "nt-stack"; stack.className = "nt-stack noprint"; document.body.appendChild(stack); }
        while (stack.children.length >= 4) stack.firstElementChild.remove();
        const d = document.createElement("div");
        d.className = `nt-toast ${k}`;
        d.setAttribute("role", "status");
        d.style.setProperty("--dur", (dur / 1000) + "s");
        d.innerHTML = `<div class="nt-row"><span class="nt-ic">${icMap[k]}</span><div class="nt-body"><div class="nt-title">${ttlMap[k]}</div><div class="nt-msg">${esc(text)}</div></div><button type="button" class="nt-x" aria-label="Dismiss" onclick="this.closest('.nt-toast').remove()">×</button></div><div class="nt-prog"><i></i></div>`;
        stack.appendChild(d);
        setTimeout(() => { d.classList.add("out"); setTimeout(() => d.remove(), 220); }, dur);
      };
      function obk() {
        const b = DB.backup;
        return `<div class="set-grid">
          <div class="card">
            <h3 style="margin:0 0 .35rem">Export Salon Backup</h3>
            <p style="margin:.4rem 0 .8rem">Status: <b style="color:${b ? "var(--deep)" : "var(--red)"}">${b ? "Exported" : "No export yet"}</b><br><small class="mute">${b ? "Last export " + new Date(b.t).toLocaleString() : "No export has been made in this session."}</small></p>
            <button class="btn" onclick="doBk()">Export data now</button>
            <p class="mute" style="margin:.85rem 0 0">Downloads a JSON file with services, technicians, settings, appointments, sales, and payments. Your data lives in Supabase, which also keeps its own backups. Keep this file somewhere private.</p>
          </div>
          <div class="card">
            <h3 style="margin:0 0 .5rem">Records Included in Snapshot</h3>
            <div class="rpt-grid" style="margin:0">
              <div class="rpt-box"><small>Services</small><b>${DB.SV.length}</b></div>
              <div class="rpt-box"><small>Technicians</small><b>${TE.length}</b></div>
              <div class="rpt-box"><small>Appointments</small><b>${DB.appts.length}</b></div>
              <div class="rpt-box"><small>Walk-in Sales</small><b>${(DB.walkSales || []).length}</b></div>
              <div class="rpt-box"><small>EOD Closings</small><b>${(DB.closings || []).length}</b></div>
              <div class="rpt-box"><small>Gallery Photos</small><b>${GAL.length}</b></div>
            </div>
          </div>
        </div>`;
      }
      async function loadAudit(force) {
        if (AUDIT.loading || (AUDIT.loaded && !force)) return;
        AUDIT.loading = true;
        try {
          const rows = await (FN.raw || FN).auditLog(200);
          const ids = [...new Set((rows || []).map((r) => r.actor_id).filter(Boolean))];
          AUDIT.names = ids.length ? await (FN.raw || FN).profileNames(ids).catch(() => ({})) : {};
          AUDIT.list = rows || [];
          AUDIT.err = "";
        } catch (e) { AUDIT.err = (e && e.message) || "Could not load audit logs."; }
        AUDIT.loaded = true; AUDIT.loading = false;
        if (P === "set" && SET_TAB === "audit") render();
      }
      function oset() {
        const p = OWNR() || {};
        const init = esc(String(p.name || p.user || "O").trim().split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase());
        const tabs = `<div class="subtabs">${[
          ["acct", "Account & Profile"],
          ["sec", "Security & Password"],
          ["salon", "Salon Policies & Payments"],
          ["audit", "Audit Log"],
        ].map(([k, l]) => `<button type="button" class="subtab ${SET_TAB === k ? "on" : ""}" onclick="SET_TAB='${k}';${k === "audit" ? "loadAudit();" : ""}render()">${l}</button>`).join("")}</div>`;

        if (SET_TAB === "audit") {
          if (!AUDIT.loaded && !AUDIT.loading) loadAudit();
          const q = (AUDIT.q || "").trim().toLowerCase();
          const list = AUDIT.list.filter((r) => !q || [r.action, r.entity_type, r.entity_id, AUDIT.names[r.actor_id], JSON.stringify(r.details || "")].join(" ").toLowerCase().includes(q));
          const pg = opage(list, "audit", 15);
          const fmtDet = (d) => {
            if (!d || typeof d !== "object") return d ? esc(String(d)) : "—";
            return Object.entries(d).slice(0, 4).map(([k, v]) => `${esc(k)}: ${esc(typeof v === "object" ? JSON.stringify(v) : v)}`).join(" · ") || "—";
          };
          return tabs + `<div class="card">
            <div class="row" style="margin-bottom:.75rem;gap:.45rem;flex-wrap:wrap">
              <div><h3 style="margin:0">System Audit Log</h3><small class="mute">Security and operational activity trail (latest 200 events)</small></div>
              <div class="row" style="gap:.4rem">
                <input id="aud_q" type="search" style="width:240px" placeholder="Filter action, actor, entity…" value="${esc(AUDIT.q)}" oninput="liveInp('aud_q',v=>{AUDIT.q=v;OPAG.audit=1;})">
                <button type="button" class="btn w sm" onclick="loadAudit(true)">Refresh</button>
              </div>
            </div>
            ${AUDIT.err ? `<div class="msg">${esc(AUDIT.err)}</div>` : AUDIT.loading && !AUDIT.loaded ? '<p class="mute">Loading audit log…</p>' :
              `<div class="tbl"><table><tr><th>Date / Time</th><th>Actor</th><th>Action</th><th>Record</th><th>Details</th></tr>${pg.items.map((r) => `<tr><td class="nowrap">${new Date(r.created_at).toLocaleString("en-PH", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td><td class="nowrap"><b>${esc(AUDIT.names[r.actor_id] || "System")}</b></td><td class="nowrap"><span class="pill">${esc(r.action || "—")}</span></td><td class="nowrap">${esc(r.entity_type || "—")}${r.entity_id ? '<br><small class="mute">' + esc(String(r.entity_id).slice(0, 12)) + "</small>" : ""}</td><td class="svc-col"><small class="mute">${fmtDet(r.details)}</small></td></tr>`).join("") || '<tr><td colspan="5" class="empty">No audit log events recorded yet.</td></tr>'}</table></div>${pg.html}`}
          </div>`;
        }

        if (SET_TAB === "sec") {
          return tabs + `<div class="set-grid"><div class="card">
            <h3 style="margin:0 0 .2rem">Change password</h3>
            <p class="mute" style="margin:0 0 .8rem">Use at least 8 characters with uppercase, lowercase, a number, and a special character.</p>
            <label for="os_p1">New password</label>
            <div class="pwrow"><input id="os_p1" type="password" autocomplete="new-password" maxlength="72" placeholder="Enter new password"><button class="eye" type="button" onclick="togglePassword('os_p1',this)">Show</button></div>
            <label for="os_p2">Confirm new password</label>
            <div class="pwrow"><input id="os_p2" type="password" autocomplete="new-password" maxlength="72" placeholder="Re-enter new password" onkeydown="if(event.key==='Enter')saveOwnerPw()"><button class="eye" type="button" onclick="togglePassword('os_p2',this)">Show</button></div>
            <div id="os_pe"></div>
            <p style="margin:.9rem 0 0"><button class="btn" onclick="saveOwnerPw()">Update password</button></p>
          </div>
          <div class="card">
            <h3 style="margin:0 0 .2rem">Session</h3>
            <p class="mute" style="margin:0 0 .8rem">Signed in as <b>${esc(p.name || p.user || "Owner")}</b>${p.email ? " (" + esc(p.email) + ")" : ""}.</p>
            <div class="row" style="justify-content:flex-start;gap:.5rem">
              <button class="btn w" onclick="doSignOut()">Sign out of Owner Portal</button>
            </div>
          </div></div>`;
        }

        if (SET_TAB === "salon") {
          const gr = DB.noshowGrace ?? 15;
          return tabs + `<div class="set-grid">${payCard()}${contactCard()}</div><div class="card" style="margin-top:1rem"><b>Automatic No-Show Grace Period</b><p class="mute" style="margin:.25rem 0 .6rem">Confirmed bookings not checked in within this window after their scheduled start time are automatically marked as <b>No-show</b>.</p><div class="row" style="justify-content:flex-start;gap:.6rem"><select style="width:auto" onchange="saveGrace(this.value)">${[0, 10, 15, 20, 30, 45, 60].map((m) => `<option value="${m}" ${gr === m ? "selected" : ""}>${m === 0 ? "Right at scheduled time (0 min)" : m + " minutes after start time"}</option>`).join("")}</select></div></div>`;
        }

        return tabs + `<div class="set-grid"><div class="card">
          <h3 style="margin:0 0 .25rem">Owner profile</h3>
          <p class="mute" style="margin:0 0 .9rem">Your name and photo appear in the Owner Portal sidebar and activity logs.</p>
          <div class="row" style="justify-content:flex-start;gap:1rem;margin-bottom:1rem">
            <span class="av big">${p.avatar ? `<img src="${esc(p.avatar)}" alt="${esc(p.name || "Owner")}">` : init}</span>
            <div>
              <div class="row" style="justify-content:flex-start;gap:.45rem">
                <label class="btn w sm" style="margin:0;cursor:pointer">Upload photo<input type="file" accept="image/jpeg,image/png,image/webp" hidden onchange="ownerAvatarUp(this)"></label>
                ${p.avatar ? '<button type="button" class="btn w sm" onclick="ownerAvatarRm()">Remove photo</button>' : ""}
              </div>
              <small class="mute" style="display:block;margin-top:.35rem">JPG, PNG, or WebP. Automatically cropped to a square.</small>
            </div>
          </div>
          <div class="sv2">
            <div><label for="os_fn">Full name</label><input id="os_fn" maxlength="80" value="${esc(p.full_name || "")}" placeholder="e.g. Fairytale Owner"></div>
            <div><label for="os_un">Username</label><input id="os_un" maxlength="40" autocapitalize="none" value="${esc(p.username || "")}" placeholder="e.g. owner"></div>
          </div>
          <label for="os_ph">Mobile number</label>
          <input id="os_ph" inputmode="numeric" maxlength="15" value="${esc(p.phone || "")}" placeholder="09XXXXXXXXX">
          <div id="os_ae"></div>
          <p style="margin:.9rem 0 0"><button class="btn" onclick="saveOwnerProfile()">Save profile</button></p>
        </div>
        <div class="card">
          <h3 style="margin:0 0 .25rem">Login email</h3>
          <p class="mute" style="margin:0 0 .7rem">Used for signing in and password reset links.</p>
          <label for="os_em">Email address</label>
          <input id="os_em" type="email" maxlength="120" value="${esc(p.email || "")}" placeholder="owner@example.com">
          <div id="os_ee"></div>
          <p style="margin:.9rem 0 0"><button class="btn w" onclick="saveOwnerEmail()">Update login email</button></p>
        </div></div>`;
      }
      async function ownerAvatarUp(inp) {
        const f = inp.files && inp.files[0];
        if (!f) return;
        try {
          const p = await FN.setAvatar(f);
          OWNP.avatar = p && p.avatar_path ? FN.avatarUrl(p.avatar_path) : "";
          toast("Profile photo updated");
          render();
        } catch (e) { fail(e); }
      }
      async function ownerAvatarRm() {
        try {
          await FN.removeAvatar();
          OWNP.avatar = "";
          toast("Profile photo removed");
          render();
        } catch (e) { fail(e); }
      }
      async function saveOwnerProfile() {
        const fn = ($("#os_fn").value || "").trim().replace(/\s+/g, " ");
        const un = ($("#os_un").value || "").trim();
        const ph = ($("#os_ph").value || "").trim().replace(/\D/g, "");
        const err = (m) => ($("#os_ae").innerHTML = `<div class="msg">${esc(m)}</div>`);
        $("#os_ae").innerHTML = "";
        if (fn.length < 2) return err("Enter your full name (at least 2 characters).");
        if (un && !/^[A-Za-z0-9._-]{3,30}$/.test(un)) return err("Username must be 3–30 letters, numbers, dots, underscores, or hyphens.");
        if (ph && !/^09\d{9}$/.test(ph)) return err("Mobile number must be 11 digits starting with 09.");
        try {
          if (un && un.toLowerCase() !== (OWNP.username || "").toLowerCase()) {
            const ok = await FN.usernameAvailable(un);
            if (!ok) return err("That username is already taken.");
          }
          const patch = { full_name: fn, phone: ph || null };
          if (un) patch.username = un;
          const p = await FN.saveProfile(patch);
          OWNP.full_name = p.full_name || fn;
          OWNP.username = p.username || un;
          OWNP.phone = p.phone || "";
          OWNP.name = OWNP.full_name || OWNP.username || OWNP.email;
          OWNP.user = OWNP.username || OWNP.email;
          toast("Profile saved");
          render();
        } catch (e) { err((e && e.message) || "Could not save profile."); }
      }
      async function saveOwnerEmail() {
        const em = ($("#os_em").value || "").trim().toLowerCase();
        const err = (m) => ($("#os_ee").innerHTML = `<div class="msg">${esc(m)}</div>`);
        $("#os_ee").innerHTML = "";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return err("Enter a valid email address.");
        if (em === (OWNP.email || "").toLowerCase()) return toast("That is already your current email.");
        try {
          const r = await FN.changeEmail(em);
          if (r && r.pending) {
            $("#os_ee").innerHTML = '<div class="msg ok">Confirmation link sent. Check your inbox to complete the email change.</div>';
          } else {
            OWNP.email = em;
            toast("Login email updated");
            render();
          }
        } catch (e) { err((e && e.message) || "Could not update email."); }
      }
      async function saveOwnerPw() {
        const a = $("#os_p1").value, b = $("#os_p2").value;
        const err = (m) => ($("#os_pe").innerHTML = `<div class="msg">${esc(m)}</div>`);
        $("#os_pe").innerHTML = "";
        const rules = typeof PWR_RULES !== "undefined" ? PWR_RULES : [
          ["at least 8 characters", (p) => p.length >= 8],
          ["an uppercase letter", (p) => /[A-Z]/.test(p)],
          ["a lowercase letter", (p) => /[a-z]/.test(p)],
          ["a number", (p) => /\d/.test(p)],
          ["a special character", (p) => /[^A-Za-z0-9\s]/.test(p)],
        ];
        const missing = rules.filter((r) => !r[1](a)).map((r) => r[0]);
        if (missing.length) return err("Your password still needs " + missing.join(", ") + ".");
        if (a !== b) return err("The two passwords do not match.");
        try {
          await FN.updatePassword(a);
          $("#os_p1").value = ""; $("#os_p2").value = "";
          $("#os_pe").innerHTML = '<div class="msg ok">Password updated successfully.</div>';
          toast("Password updated");
        } catch (e) { err((e && e.message) || "Could not update password."); }
      }
      async function doBk() {
        try {
          const d = await FN.exportAll();
          DB.backup = { t: Date.now() };
          toast(dl(`fairytale-backup-${fmt(new Date())}.json`, JSON.stringify(d, null, 1), "application/json") ? "Export downloaded" : "The file download was blocked");
        } catch (e) { fail(e); }
        render();
      }
      function askDone(id) {
        const a = DB.appts.find((x) => x.id === id);
        modal(`<h3>Mark as completed?</h3><p>${a ? esc(a.name) + " · " + esc(a.svc) : ""}</p><p class="mute">Do this once the customer's service is finished. The bill is already paid.</p>${MF(`<button class="btn w" onclick="modal()">Not yet</button><button class="btn" onclick="doneGo('${id}')">Mark as completed</button>`)}`);
      }
      async function doneGo(id) {
        modal();
        try { await FN.completeAppointment(id); toast("Appointment completed"); await loadAppts(); }
        catch (e) { fail(e); }
        render();
      }
      /* ---------- Owner direct billing, payment & receipt (no redirect to Staff) ---------- */
      const oPhp = (n) => "₱" + Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        oPayLbl = (m) => ({ cash: "Cash", gcash: "GCash", gcash_counter: "GCash", maya: "Maya", maya_counter: "Maya" })[String(m || "").toLowerCase()] || String(m || "—"),
        oDtInline = (iso) => {
          const p = Object.fromEntries(manila.formatToParts(new Date(iso)).map((x) => [x.type, x.value])), h = +p.hour;
          return `${p.year}-${p.month}-${p.day} ${(h % 12) || 12}:${p.minute} ${h >= 12 ? "PM" : "AM"}`;
        },
        oDepPaid = (a) => ((a && a.pays) || []).filter((p) => p.status === "paid" && p.kind === "deposit").reduce((t, p) => t + +p.amount, 0);
      let OLN = [], OINV = null, ODISC = { type: "none" };
      function oInvSvcOpts(sel) {
        return '<option value="">Select service…</option>' + DB.SV.filter((s) => s.on !== false)
          .map((s) => `<option value="${s.id}" ${String(s.id) === String(sel) ? "selected" : ""}>${esc(s.n)} (${oPhp(s.p)}${s.px > s.p ? "–" + oPhp(s.px) : ""})</option>`).join("");
      }
      function oInvTechOpts(sel) {
        return '<option value="">Technician…</option>' + TE.filter((t) => t.on !== false)
          .map((t) => `<option value="${t.id}" ${String(t.id) === String(sel) ? "selected" : ""}>${esc(t.n)}</option>`).join("");
      }
      function oLineRow(l, i) {
        const sv = DB.SV.find((s) => s.id === +l.service_id), rng = sv && sv.px > sv.p;
        const priceCol = rng
          ? `<input type="number" min="${sv.p}" max="${sv.px}" placeholder="${sv.p}–${sv.px}" value="${esc(l.unit_price || sv.p)}" aria-label="Service price" oninput="OLN[${i}].unit_price=this.value;oInvSumDraw()">`
          : `<div class="inv-price">${sv ? oPhp(sv.p) : "—"}</div>`;
        if (l.locked) {
          const svcLbl = sv ? esc(sv.n) : esc(l.name || "Booked service");
          const techCol = l.technician_id
            ? `<div class="mute" style="font-size:.84rem;padding:.45rem .6rem;background:var(--card);border:1px solid var(--line);border-radius:10px">${esc(te(+l.technician_id))}</div>`
            : `<select aria-label="Technician" onchange="OLN[${i}].technician_id=this.value">${oInvTechOpts(l.technician_id)}</select>`;
          return `<div class="inv-line"><div style="padding:.45rem .6rem;background:var(--card);border:1px solid var(--line);border-radius:10px;font-size:.86rem"><b>${svcLbl}</b> <small class="mute">· booked</small></div>${techCol}${priceCol}<span style="text-align:center;color:var(--mute);font-size:.75rem" title="Booked service cannot be removed">Locked</span></div>`;
        }
        return `<div class="inv-line"><select aria-label="Service" onchange="OLN[${i}].service_id=this.value;OLN[${i}].unit_price='';oInvDraw()">${oInvSvcOpts(l.service_id)}</select><select aria-label="Technician" onchange="OLN[${i}].technician_id=this.value">${oInvTechOpts(l.technician_id)}</select>${priceCol}<button type="button" class="inv-rm" ${OLN.length <= 1 ? "disabled" : ""} onclick="OLN.splice(${i},1);oInvDraw()" aria-label="Remove line" title="Remove service">${ic("x")}</button></div>`;
      }
      function oInvSumDraw() {
        const box = $("#o_invs"); if (!box) return;
        const sub = OLN.reduce((sum, l) => {
          const sv = DB.SV.find((s) => s.id === +l.service_id); if (!sv) return sum;
          return sum + (sv.px > sv.p && +l.unit_price > 0 ? +l.unit_price : +sv.p);
        }, 0);
        let discAmt = 0, discLbl = "";
        if (ODISC.type === "loyalty5") { discAmt = Math.round(sub * 5) / 100; discLbl = "Loyalty Card (5% · 5th visit)"; }
        else if (ODISC.type === "loyalty10") { discAmt = Math.round(sub * 10) / 100; discLbl = "Loyalty Card (10% · 10th visit)"; }
        const est = Math.max(0, sub - discAmt), paidOnline = OINV && OINV.dep ? OINV.dep : 0, overDisc = discAmt > 0 && est < paidOnline;
        const dep = Math.min(paidOnline, est), due = Math.max(0, est - dep);
        const isFullyPaidOnline = due <= 0 && paidOnline > 0 && est > 0;
        const payBox = $("#o_inv_paybox"); if (payBox) payBox.style.display = due > 0 && !(OINV && OINV.ticket) ? "block" : "none";
        const saveOnlyBtn = $("#o_inv_saveonly"); if (saveOnlyBtn) saveOnlyBtn.style.display = due > 0 ? "" : "none";
        const payBtn = $("#o_inv_paybtn"); if (payBtn) payBtn.textContent = due > 0 ? "Pay & Show Receipt" : "Complete & Show Receipt";
        const isCash = !OINV || OINV.method === "cash";
        const gWrap = $("#o_inv_gwrap"); if (gWrap) gWrap.style.display = "block";
        const gLbl = $("#o_inv_glbl"); if (gLbl) gLbl.textContent = isCash ? "Customer money given (₱)" : "GCash payment amount (₱)";
        const gInp = $("#o_inv_given");
        if (gInp) {
          if (!isCash) {
            gInp.readOnly = true;
            gInp.value = due > 0 ? String(due) : "0";
          } else {
            gInp.readOnly = false;
            gInp.value = OINV ? OINV.given : "";
          }
        }
        const rWrap = $("#o_inv_rwrap"); if (rWrap) rWrap.style.display = due > 0 && !isCash ? "block" : "none";
        const hasGiven = due > 0 && isCash && OINV && OINV.given !== "", given = hasGiven ? Math.max(0, +OINV.given || 0) : 0, diff = given - due;
        const chgHtml = due <= 0
          ? `<div class="inv-sum-row" style="color:var(--deep);font-weight:600"><span>Payment status</span><span>✓ Fully Paid</span></div>`
          : !isCash
            ? `<div class="inv-sum-row" style="color:var(--deep)"><span>Exact payment via ${oPayLbl(OINV.method)}</span><b>${oPhp(due)}</b></div>`
            : hasGiven
              ? (diff >= 0
                ? `<div class="inv-sum-row"><span>Money given by customer</span><span>${oPhp(given)}</span></div><div class="inv-sum-row" style="color:var(--deep);font-weight:600"><span>Change (${oPhp(given)} − ${oPhp(due)})</span><b>${oPhp(diff)}</b></div>`
                : `<div class="msg" style="margin:.45rem 0 0">Money given (${oPhp(given)}) is short by <b>${oPhp(Math.abs(diff))}</b>.</div>`)
              : "";
        box.innerHTML = `<div class="inv-sum">
          <div class="inv-sum-row"><span>Services subtotal</span><span>${oPhp(sub)}</span></div>
          ${discAmt > 0 ? `<div class="inv-sum-row"><span>Discount (${esc(discLbl)})</span><span style="color:var(--red)">−${oPhp(discAmt)}</span></div>` : ""}
          <div class="inv-sum-row"${paidOnline > 0 ? ' style="font-weight:600;color:var(--ink)"' : ""}><span>Service total</span><span>${oPhp(est)}</span></div>
          ${paidOnline > 0 ? `<div class="inv-sum-row" style="color:var(--deep)"><span>${isFullyPaidOnline ? "Less: Full payment already paid" : "Less: Down payment already paid"}</span><b>−${oPhp(dep)}</b></div>` : ""}
          <div class="inv-sum-row tot"><span>${paidOnline > 0 ? "Remaining balance to pay" : "Total to pay"}</span><b>${oPhp(due)}</b></div>
          ${overDisc ? `<div class="msg" style="margin:.45rem 0 0">Loyalty discount cannot reduce the total below the <b>${oPhp(paidOnline)}</b> already paid online (no-refund policy).</div>` : ""}
          ${chgHtml}
        </div>`;
      }
      function oInvDraw() {
        const el = $("#o_invl"); if (!el) return;
        el.innerHTML = OLN.map(oLineRow).join("") || '<p class="mute" style="margin:0">No services added yet.</p>';
        oInvSumDraw();
      }
      function oDiscDraw() {
        const w = $("#o_invd"); if (!w) return;
        if (ODISC.type === "loyalty5" || ODISC.type === "loyalty10") {
          const pct = ODISC.type === "loyalty10" ? 10 : 5;
          w.innerHTML = `<small class="mute" style="display:block;margin-top:.35rem">Applies <b>${pct}% Loyalty Card discount</b> (${pct === 10 ? "10th" : "5th"} visit) and records it directly on the receipt.</small>`;
        } else w.innerHTML = "";
        oInvSumDraw();
      }
      function oApplyLoyalty(pct) {
        ODISC.type = pct === 10 ? "loyalty10" : "loyalty5";
        const el = $("#o_d_tp"); if (el) el.value = ODISC.type;
        oDiscDraw();
      }
      let OINV_QT = null;
      function oInvLoadLoy(custId, phone = "") {
        const box = $("#o_invloy"), o5 = $("#o_d_opt5"), o10 = $("#o_d_opt10");
        if (!OINV) return;
        OINV.loyReward = 0;
        if (o5) o5.disabled = true;
        if (o10) o10.disabled = true;
        const cleanPhone = String(phone || "").replace(/\D/g, "");
        if ((!custId && !/^09\d{9}$/.test(cleanPhone)) || !FN.customerLoyaltyStatus) { if (box) box.innerHTML = ""; return; }
        if (box) box.innerHTML = '<small class="mute" style="display:block;margin-bottom:.4rem">Checking Loyalty Card eligibility…</small>';
        (FN.raw || FN).customerLoyaltyStatus(custId || null, cleanPhone).then((loy) => {
          if (!OINV || (custId && OINV.custId !== custId)) return;
          const b = $("#o_invloy"); if (!b || !loy) return;
          OINV.loyReward = loy.reward_percent || 0;
          const x5 = $("#o_d_opt5"), x10 = $("#o_d_opt10");
          if (x5) x5.disabled = OINV.loyReward !== 5;
          if (x10) x10.disabled = OINV.loyReward !== 10;
          if (loy.reward_percent) {
            const subNow = OLN.reduce((sum, l) => { const s = DB.SV.find((x) => x.id == l.service_id); return sum + (l.unit_price !== "" && +l.unit_price >= 0 ? +l.unit_price : (s ? +s.p : 0)); }, 0);
            const afterDisc = subNow - Math.round(subNow * loy.reward_percent) / 100;
            const canAuto = !(OINV.dep > 0 && subNow > 0 && afterDisc < OINV.dep);
            if (canAuto) {
              b.innerHTML = `<div class="msg ok" style="margin:.4rem 0;display:flex;justify-content:space-between;align-items:center;gap:.5rem"><span>★ <b>Loyalty Reward Auto-Applied!</b> ${loy.carried ? `${loy.reward_percent}% OFF kept from visit #${loy.carried_from_visit}` : `Visit #${loy.next_visit_no} (${loy.reward_percent}% OFF)`}</span><button type="button" class="btn sm" onclick="oApplyLoyalty(${loy.reward_percent})">Apply ${loy.reward_percent}%</button></div>`;
              if (ODISC.type === "none") oApplyLoyalty(loy.reward_percent);
            } else {
              b.innerHTML = `<small class="mute" style="display:block;margin-bottom:.4rem">★ Loyalty Reward (${loy.reward_percent}% OFF) can't be taken off today because this visit was already paid in full in advance. It stays on the customer's Loyalty Card for their next visit. To use it today instead, add another service.</small>`;
            }
          } else {
            b.innerHTML = `<small class="mute" style="display:block;margin-bottom:.4rem">Loyalty Card: ${loy.cycle_stamps}/10 stamps (${loy.completed_visits} completed visit${loy.completed_visits === 1 ? "" : "s"} — 5% unlocks on 5th, 10% on 10th)</small>`;
          }
        }).catch(() => {});
      }
      function oInvFindCust(q) {
        clearTimeout(OINV_QT);
        const res = $("#o_iw_res"); if (!res) return;
        const s = (q || "").trim();
        if (s.length < 2) { res.innerHTML = ""; return; }
        OINV_QT = setTimeout(async () => {
          try {
            const L = await (FN.raw || FN).customers(s);
            const box = $("#o_iw_res"); if (!box || !OINV) return;
            if (!L || !L.length) { box.innerHTML = '<small class="mute">No matching customer account found — type a guest name below.</small>'; return; }
            box.innerHTML = `<div class="pb-found">${L.slice(0, 5).map((c) => {
              const nm = c.full_name || c.username || c.email || "Customer";
              return `<button type="button" class="pb-cust" onclick="oInvPickCust('${c.id}','${esc(nm).replace(/'/g, "&#39;")}')"><b>${esc(nm)}</b> <small class="mute">${esc(c.phone || c.email || "")}</small></button>`;
            }).join("")}</div>`;
          } catch (e) {}
        }, 220);
      }
      function oInvPickCust(id, name) {
        if (!OINV) return;
        OINV.custId = id;
        const iw = $("#o_iw"), iq = $("#o_iw_q"), res = $("#o_iw_res"), pillBox = $("#o_iw_link");
        if (iw) iw.value = name;
        if (iq) iq.value = "";
        if (res) res.innerHTML = "";
        if (pillBox) pillBox.innerHTML = `<div class="msg ok" style="margin:.35rem 0;display:flex;justify-content:space-between;align-items:center;gap:.5rem"><span>Linked account: <b>${esc(name)}</b> (earns Loyalty stamp)</span><button type="button" class="btn w sm" onclick="oInvClearCust()">Unlink</button></div>`;
        oInvLoadLoy(id);
      }
      function oInvClearCust() {
        if (!OINV) return;
        OINV.custId = null; ODISC.type = "none";
        const sel = $("#o_d_tp"), pillBox = $("#o_iw_link");
        if (sel) sel.value = "none";
        if (pillBox) pillBox.innerHTML = "";
        oInvLoadLoy(null); oDiscDraw();
      }
      // ticket = true when opened from Active Queue: services and add-ons only; payment is taken in Appointments.
      function oInvoice(id, ticket) {
        const a = id && DB.appts.find((x) => x.id === id);
        const depPaid = a ? (a.saleDeposit > 0 ? a.saleDeposit : oDepPaid(a)) : 0;
        OINV = { id: id || null, ticket: !!(ticket && id), dep: depPaid, method: "cash", given: "", gcashRef: "", loyReward: 0, autoDone: true, custId: a ? (a.customerId || null) : null, phone: a ? (a.phone || "") : "" };
        const booked = a ? (a.rawItems && a.rawItems.length ? a.rawItems : a.items.map((sid) => ({ service_id: sid, name: (DB.SV.find((s) => s.id == sid) || {}).n || "Booked service" }))) : [];
        // A saved bill/ticket is reopened with all its lines (booked services stay locked, added services and add-ons stay editable),
        // so saving again never drops what was added earlier.
        const left = booked.map((i) => String(i.service_id));
        OLN = a && a.saleId && (a.lines || []).length
          ? a.lines.map((l) => { const k = left.indexOf(String(l.sid)); if (k >= 0) left.splice(k, 1); return { service_id: l.sid, name: l.n, technician_id: l.tech || a.staff || "", unit_price: String(l.u), locked: k >= 0 }; })
          : a
          ? booked.map((i) => ({ service_id: i.service_id, name: i.name, technician_id: a.staff || "", unit_price: "", locked: true }))
          : [{ service_id: "", technician_id: "", unit_price: "", locked: false }];
        const initType = a && a.saleDiscType === "loyalty" ? (/10%/.test(a.saleDiscReason || "") ? "loyalty10" : "loyalty5") : "none";
        ODISC = { type: initType };
        modal(`<div class="inv-pos">
          <div class="inv-head"><h3>${a ? (OINV.ticket ? "Ticket · " : "Bill &amp; Pay · ") + esc(a.name) : "Direct Counter Sale (POS)"}</h3><small class="mute">${a ? esc(a.code) + " · " + a.date + " " + m2t(a.start) + (OINV.ticket ? " — add services or add-ons for this visit. Payment is taken in Appointments." : " — review services, enter payment, and generate the receipt right here.") : "Record walk-in services, optionally link a Loyalty member, enter money given, and generate a Fairytale Nails receipt right away."}</small></div>
          <div id="o_invloy"></div>
          ${a ? "" : '<label for="o_iw_q">Link registered customer <small class="mute">(optional — for Loyalty Card stamps &amp; 5%/10% discount)</small></label><input id="o_iw_q" type="search" placeholder="Search name, phone or email…" oninput="oInvFindCust(this.value)"><div id="o_iw_res"></div><div id="o_iw_link"></div><label for="o_iw">Customer name</label><input id="o_iw" placeholder="e.g. Maria Santos">'}
          <div class="inv-sec">
            <div class="inv-sec-h"><b>Services &amp; Technicians</b><button type="button" class="btn w sm" onclick="OLN.push({service_id:\'\',technician_id:\'\',unit_price:\'\',locked:false});oInvDraw()">${a ? "+ Add extra / add-on" : "+ Add service"}</button></div>
            <div id="o_invl"></div>
          </div>
          <label for="o_d_tp">Loyalty Card discount</label>
          <select id="o_d_tp" onchange="ODISC.type=this.value;oDiscDraw()">
            <option value="none" ${ODISC.type === "none" ? "selected" : ""}>No discount</option>
            <option id="o_d_opt5" value="loyalty5" ${ODISC.type === "loyalty5" ? "selected" : ""} ${ODISC.type === "loyalty5" ? "" : "disabled"}>Loyalty Card — 5% off (5th visit)</option>
            <option id="o_d_opt10" value="loyalty10" ${ODISC.type === "loyalty10" ? "selected" : ""} ${ODISC.type === "loyalty10" ? "" : "disabled"}>Loyalty Card — 10% off (10th visit)</option>
          </select>
          <div id="o_invd">${a && (a.customerId || a.phone) ? '<small class="mute" style="display:block;margin-top:.3rem">Checking Loyalty Card eligibility…</small>' : '<small class="mute" style="display:block;margin-top:.3rem">Loyalty discounts (5% on 5th visit, 10% on 10th visit) are tracked by account or mobile number.</small>'}</div>
          <div id="o_inv_paybox"${OINV.ticket ? ' style="display:none"' : ""}>
            <div class="pb-two" style="margin-top:.4rem">
              <div><label for="o_inv_pm">Payment method</label><select id="o_inv_pm" onchange="OINV.method=this.value;oInvSumDraw()"><option value="cash">Cash</option><option value="gcash_counter">GCash (at counter)</option></select></div>
              <div id="o_inv_gwrap"><label id="o_inv_glbl" for="o_inv_given">Customer money given (₱)</label><input id="o_inv_given" type="number" min="0" step="0.01" placeholder="e.g. 1000" value="${esc(OINV.given)}" oninput="if(OINV&&OINV.method==='cash'){OINV.given=this.value;oInvSumDraw()}"></div>
            </div>
            <div id="o_inv_rwrap" style="display:none;margin-top:.4rem"><label for="o_inv_ref">GCash Reference No. (13 digits)</label><input id="o_inv_ref" inputmode="numeric" maxlength="13" placeholder="13-digit GCash reference number" value="${esc(OINV.gcashRef)}" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,13);OINV.gcashRef=this.value"></div>
          </div>
          ${a && !OINV.ticket ? '<label style="display:flex;align-items:center;gap:.5rem;margin:.6rem 0 0;cursor:pointer;font-weight:400;font-size:.84rem"><input type="checkbox" checked style="width:auto;margin:0;accent-color:var(--deep)" onchange="if(OINV)OINV.autoDone=this.checked"><span>Mark appointment as <b>Completed</b> once fully paid (awards Loyalty stamp)</span></label>' : ""}
          <div id="o_invs"></div>
          ${MF(OINV.ticket
            ? `<button class="btn w" onclick="modal()">Cancel</button><button class="btn" id="o_inv_saveonly" onclick="oSaveInv(false)">Save ticket</button>`
            : `<button class="btn w" onclick="modal()">Cancel</button>${a ? '<button class="btn w" id="o_inv_saveonly" onclick="oSaveInv(false)">Save bill only</button>' : ""}<button class="btn" id="o_inv_paybtn" onclick="oSaveInv(true)">Pay &amp; Show Receipt</button>`)}
        </div>`);
        oInvDraw(); oDiscDraw();
        if (a && (a.customerId || a.phone)) oInvLoadLoy(a.customerId, a.phone);
      }
      async function oSaveInv(payNow = true) {
        const lines = OLN.filter((l) => l.service_id).map((l) => {
          const sv = DB.SV.find((x) => x.id == l.service_id);
          const unit = l.unit_price !== "" && +l.unit_price >= 0 ? +l.unit_price : (sv ? +sv.p : 0);
          return { service_id: +l.service_id, name: l.name || (sv ? sv.n : "Service"), technician_id: l.technician_id ? +l.technician_id : null, unit_price: unit };
        });
        if (!lines.length) return toast(OERR.NO_LINES);
        if (lines.some((l) => !l.technician_id)) return toast(OERR.TECHNICIAN_REQUIRED);
        // The price must stay inside the service's range (the database refuses it otherwise).
        for (const l of lines) {
          const sv = DB.SV.find((x) => x.id == l.service_id); if (!sv) continue;
          const lo = +sv.p, hi = Math.max(+sv.p, +(sv.px || sv.p));
          if (l.unit_price < lo || l.unit_price > hi) return toast(lo === hi ? `The price for ${sv.n} must be ${oPhp(lo)}.` : `The price for ${sv.n} must be between ${oPhp(lo)} and ${oPhp(hi)}.`, "err");
        }
        const isDirectPos = !OINV.id, shouldAutoDone = isDirectPos || !!OINV.autoDone;
        const m = OINV.method || "cash", hasGiven = m === "cash" && OINV.given !== "", givenVal = hasGiven ? +OINV.given : 0;
        const gcashRef = m === "gcash_counter" ? String(OINV.gcashRef || "").replace(/\D/g, "") : "";
        const subEst = lines.reduce((sum, l) => sum + (+l.unit_price || 0), 0);
        const discPct = ODISC.type === "loyalty10" ? 10 : ODISC.type === "loyalty5" ? 5 : 0;
        const estDue = Math.max(0, subEst - Math.round(subEst * discPct) / 100 - (OINV && OINV.dep ? OINV.dep : 0));
        if (payNow && estDue > 0 && m === "gcash_counter" && !/^\d{13}$/.test(gcashRef)) return toast("Enter the 13-digit numeric GCash Reference No.");
        const disc = ODISC.type === "none" ? null
          : ODISC.type === "loyalty5" ? { type: "loyalty", value: 5, reason: "Loyalty Card (5th visit - 5%)" }
          : ODISC.type === "loyalty10" ? { type: "loyalty", value: 10, reason: "Loyalty Card (10th visit - 10%)" } : null;
        try {
          const r = await FN.createInvoice(OINV.id, OINV.id ? null : ($("#o_iw") || {}).value, lines, disc, isDirectPos ? OINV.custId : null);
          let doneErr = null;
          if (payNow && r && r.status === "open" && +r.balance_due > 0) {
            const due = +r.balance_due;
            if (hasGiven && givenVal < due) {
              await loadAppts(); render();
              toast("Bill saved, but cash given is less than " + oPhp(due) + ". Enter full payment below.");
              return oPayM(r.id, due, r.appointment_id || OINV.id);
            }
            FN.newPaymentAttempt();
            await FN.recordCounterPayment(r.id, due, m, gcashRef);
            FN.newPaymentAttempt();
            const tend = m === "cash" ? (hasGiven ? givenVal : due) : 0, chg = m === "cash" ? Math.max(0, tend - due) : 0;
            if (m === "cash" && FN.recordSaleCashTender) await (FN.raw || FN).recordSaleCashTender(r.id, tend, chg);
            if (shouldAutoDone && r.appointment_id) await (FN.raw || FN).completeAppointment(r.appointment_id).catch((e) => { doneErr = e; });
            if (window.FN_SYNC) FN_SYNC.emit("sales", { sid: r.id });
            await loadAppts(); FINK = ""; render();
            const doneOk = shouldAutoDone && !doneErr;
            toast((chg > 0 ? `Paid${doneOk ? " & completed" : ""} · Change: ${oPhp(chg)}` : doneOk ? "Paid & appointment completed" : "Payment recorded") + (doneErr ? "." + doneNote(doneErr) : ""), doneErr ? "err" : undefined);
            return await oRcpt(r.id, { method: m, paid: due, tendered: tend, change: chg, refNo: gcashRef });
          }
          if (payNow && shouldAutoDone && r && r.status === "paid" && r.appointment_id) {
            await (FN.raw || FN).completeAppointment(r.appointment_id).catch((e) => { doneErr = e; });
          }
          if (window.FN_SYNC) FN_SYNC.emit("sales", { sid: r && r.id });
          await loadAppts(); FINK = ""; render();
          if (r && r.status === "paid") {
            toast(doneErr ? "Bill fully paid." + doneNote(doneErr) : payNow && shouldAutoDone ? "Bill settled & appointment completed" : "Bill fully paid.", doneErr ? "err" : undefined);
            return await oRcpt(r.id);
          }
          if (OINV && OINV.ticket) return oTicketSaved(OINV.id);
          modal(); toast("Bill saved");
        } catch (e) { fail(e); }
      }
      // After Save ticket: offer to go straight to the bill in Appointments, or stay in the queue.
      function oTicketSaved(id) {
        const a = DB.appts.find((x) => x.id === id);
        const rows = a && (a.lines || []).length ? a.lines.map((l) => `<div class="row" style="justify-content:space-between;padding:.15rem 0"><span>${esc(l.n)}</span><b>${oPhp(l.p)}</b></div>`).join("") : "";
        modal(`<h3>Ticket saved</h3><p class="mute" style="margin-top:0">${a ? esc(a.name) + " · " + esc(a.code) : ""}</p>${rows ? `<div class="card" style="margin:0 0 .6rem;padding:.6rem .85rem">${rows}${a.saleStatus === "open" ? `<div class="row" style="justify-content:space-between;border-top:1px solid var(--line);margin-top:.3rem;padding-top:.35rem"><span>Balance to pay</span><b>${oPhp(a.saleBalance)}</b></div>` : ""}</div>` : ""}<p class="mute">When the service is done, proceed to the bill in Appointments to take payment.</p>${MF(`<button class="btn w" onclick="modal()">Back to queue</button><button class="btn" onclick="oToBill('${id}')">Proceed to bill →</button>`)}`);
      }
      // Opens Appointments with this visit's bill (Bill & Pay) ready for payment.
      function oToBill(id) {
        modal();
        go("appts");
        const a = DB.appts.find((x) => x.id === id);
        if (!a) return toast("This appointment could not be found. Refresh and try again.", "err");
        if (a.saleStatus === "paid") return toast("This bill is already paid.");
        setTimeout(() => oInvoice(id), 0);
      }
      function oPayCalc() {
        const m = $("#o_pm") && $("#o_pm").value, w = $("#o_pt_wrap"), rw = $("#o_pr_wrap"), chg = $("#o_p_chg");
        if (!w || !chg) return;
        const isCash = m === "cash";
        w.style.display = isCash ? "block" : "none";
        if (rw) rw.style.display = isCash ? "none" : "block";
        if (!isCash) { chg.innerHTML = ""; return; }
        const amt = Math.max(0, +$("#o_pa").value || 0), tend = Math.max(0, +$("#o_pt").value || 0), diff = tend - amt;
        if (!$("#o_pt").value) { chg.innerHTML = '<small class="mute">Enter cash received from customer to calculate change.</small>'; return; }
        chg.innerHTML = diff >= 0
          ? `<div class="inv-sum" style="margin:.6rem 0 0;padding:.6rem .85rem"><div class="inv-sum-row tot" style="margin:0;padding:0;border:0"><span>Change due</span><b>${oPhp(diff)}</b></div></div>`
          : `<div class="msg" style="margin:.6rem 0 0">Cash tendered is short by <b>${oPhp(Math.abs(diff))}</b>.</div>`;
      }
      function oPayM(sid, bal, apptId) {
        FN.newPaymentAttempt();
        // Summary of what is being paid, shown before the payment is recorded.
        const pa = apptId ? DB.appts.find((x) => x.id === apptId) : null;
        const sumRow = (l, v, st) => `<div class="row" style="justify-content:space-between;padding:.2rem 0${st ? ";" + st : ""}"><span>${l}</span><b>${v}</b></div>`;
        const summary = `<div class="card" style="margin:0 0 .7rem;padding:.7rem .9rem;background:var(--soft, #f6f3ec)">${pa ? `<div style="margin-bottom:.3rem"><small class="mute">${esc(pa.name)} · ${esc(pa.code)}</small><br><b>${esc(pa.svc)}</b></div>` : ""}${pa && pa.total != null ? sumRow("Bill total", oPhp(pa.total)) : ""}${pa && +pa.saleDeposit > 0 ? sumRow("Less: down payment paid online", "− " + oPhp(pa.saleDeposit), "color:var(--deep)") : ""}${sumRow("Balance due", oPhp(bal), "border-top:1px solid var(--line);margin-top:.2rem;padding-top:.35rem")}</div>`;
        modal(`<h3>Take payment</h3>${summary}
        <label for="o_pm">Payment method</label>
        <select id="o_pm" onchange="oPayCalc()"><option value="cash">Cash</option><option value="gcash_counter">GCash (at counter)</option></select>
        <label for="o_pa">Amount to apply (balance ${oPhp(bal)})</label>
        <input id="o_pa" type="number" min="1" step="0.01" value="${bal}" oninput="oPayCalc()">
        <div id="o_pt_wrap"><label for="o_pt">Cash tendered (₱)</label><input id="o_pt" type="number" min="0" step="0.01" value="${bal}" placeholder="e.g. 1000" oninput="oPayCalc()"><div id="o_p_chg"></div></div>
        <div id="o_pr_wrap" style="display:none"><label for="o_pr">GCash Reference No. (13 digits)</label><input id="o_pr" inputmode="numeric" maxlength="13" placeholder="13-digit GCash reference number" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,13)"></div>
        ${apptId ? '<label style="display:flex;align-items:center;gap:.5rem;margin:.6rem 0 0;cursor:pointer;font-weight:400;font-size:.84rem"><input id="o_p_done" type="checkbox" checked style="width:auto;margin:0;accent-color:var(--deep)"><span>Mark appointment as <b>Completed</b> once balance is settled</span></label>' : ""}
        ${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn w" onclick="oVoidM('${sid}')">Void bill</button><button class="btn" onclick="oSavePay('${sid}',${bal},'${apptId || ""}')">Record payment</button>`)}`);
        oPayCalc();
      }
      async function oSavePay(sid, bal, apptId) {
        const amt = +$("#o_pa").value, m = $("#o_pm").value, tend = $("#o_pt") && $("#o_pt").value !== "" ? +$("#o_pt").value : 0;
        const gcashRef = m === "gcash_counter" ? String(($("#o_pr") || {}).value || "").replace(/\D/g, "") : "";
        const doDone = !!(apptId && $("#o_p_done") && $("#o_p_done").checked && amt >= +bal);
        if (!(amt > 0)) return toast("Enter an amount.");
        if (m === "cash" && $("#o_pt") && $("#o_pt").value !== "" && tend < amt) return toast("Cash tendered is less than the amount to apply.");
        if (m === "gcash_counter" && !/^\d{13}$/.test(gcashRef)) return toast("Enter the 13-digit numeric GCash Reference No.");
        try {
          const cashIn = m === "cash" ? (tend || amt) : 0, chg = m === "cash" && cashIn > amt ? cashIn - amt : 0;
          await FN.recordCounterPayment(sid, amt, m, gcashRef); FN.newPaymentAttempt();
          if (m === "cash" && FN.recordSaleCashTender) await (FN.raw || FN).recordSaleCashTender(sid, cashIn, chg);
          let doneErr = null;
          if (doDone) await (FN.raw || FN).completeAppointment(apptId).catch((e) => { doneErr = e; });
          if (window.FN_SYNC) FN_SYNC.emit("sales", { sid });
          const doneOk = doDone && !doneErr;
          toast((chg > 0 ? `Payment recorded${doneOk ? " & completed" : ""} · Change: ${oPhp(chg)}` : doneOk ? "Payment recorded & completed" : "Payment recorded") + (doneErr ? "." + doneNote(doneErr) : ""), doneErr ? "err" : undefined);
          await loadAppts(); FINK = ""; render();
          await oRcpt(sid, { method: m, paid: amt, tendered: cashIn, change: chg, refNo: gcashRef });
        } catch (e) { fail(e); }
      }
      const oVoidM = (sid) => modal(`<h3>Void this invoice?</h3><p class="mute">Only unpaid invoices can be voided.</p><label>Reason</label><input id="o_vr" placeholder="Reason">${MF(`<button class="btn w" onclick="modal()">Keep</button><button class="btn" onclick="oDoVoid('${sid}')">Void invoice</button>`)}`);
      async function oDoVoid(sid) {
        const r = ($("#o_vr").value || "").trim();
        if (r.length < 3) return toast("Please give a reason.");
        try { await FN.voidOpenSale(sid, r); if (window.FN_SYNC) FN_SYNC.emit("sales", { sid }); modal(); toast("Invoice voided"); await loadAppts(); FINK = ""; render(); } catch (e) { fail(e); }
      }
      async function oRcpt(sid, payInfo) {
        try {
          const s = await FN.receipt(sid), disc = +s.discount_amount > 0;
          const items = s.sale_items || [], blankCount = Math.max(0, 5 - items.length);
          const custName = s.customer_name || (s.appointments && s.appointments.customer_name) || "Walk-in Guest";
          const refNo = s.receipt_no || (s.appointments && s.appointments.code) || "Walk-in";
          const rawPays = [...(s.payments || []), ...((s.appointments && s.appointments.payments) || [])];
          const seenPay = new Set(), paidRows = rawPays.filter((p) => p.status === "paid" && (!p.id || (!seenPay.has(p.id) && seenPay.add(p.id))));
          const paidTot = paidRows.reduce((t, p) => t + +p.amount, 0) || (payInfo ? +payInfo.paid : (s.status === "paid" ? Math.max(0, (+s.total || 0) - (+s.balance_due || 0)) : 0));
          const methods = [...new Set(paidRows.map((p) => oPayLbl(p.method)))].join(", ") || (payInfo ? oPayLbl(payInfo.method) : (s.status === "paid" ? "Paid" : "—"));
          const whenTxt = oDtInline(s.paid_at || s.created_at || Date.now());
          const tulips = '<svg class="rcp-tulips" width="46" height="44" viewBox="0 0 48 46" fill="none" aria-hidden="true"><path d="M14 42V22" stroke="#85a170" stroke-width="2" stroke-linecap="round"/><path d="M14 35C9 33 7 29 7 26C10 27 13 30 14 35Z" fill="#99b484"/><path d="M14 37C19 35 21 31 21 28C18 29 15 32 14 37Z" fill="#85a170"/><path d="M9 13C9 20 11 23 14 23C17 23 19 20 19 13L16.5 16.5L14 11L11.5 16.5L9 13Z" fill="#ead089"/><path d="M33 42V25" stroke="#85a170" stroke-width="2" stroke-linecap="round"/><path d="M33 36C29 34 27 31 27 28C30 29 32 32 33 36Z" fill="#99b484"/><path d="M33 38C37 36 39 33 39 30C36 31 34 34 33 38Z" fill="#85a170"/><path d="M28.5 17C28.5 23 30.5 26 33 26C35.5 26 37.5 23 37.5 17L35.2 20L33 15L30.8 20L28.5 17Z" fill="#e9b9b9"/></svg>';
          const rowsHtml = items.map((l) => `<tr><td>${esc(l.name)}</td><td>${l.quantity || 1}</td><td>${oPhp(l.unit_price)}</td><td>${oPhp((+l.unit_price || 0) * (l.quantity || 1))}</td></tr>`).join("")
            + Array.from({ length: blankCount }).map(() => "<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>").join("");
          const cashTend = payInfo && payInfo.tendered > 0 ? +payInfo.tendered : (+s.cash_tendered || 0);
          const cashChg = payInfo && payInfo.tendered > 0 ? (+payInfo.change || 0) : (+s.change_given || 0);
          const counterPaid = payInfo && payInfo.paid > 0 ? +payInfo.paid : Math.max(0, paidTot - (+s.deposit_applied || 0));
          const gcashRefs = [...new Set([...paidRows.map((p) => p.reference_no).filter(Boolean), ...(payInfo && payInfo.refNo ? [payInfo.refNo] : [])])];
          modal(`<div class="rcp-sheet">
            <div class="rcp-top">
              <div class="rcp-meta"><div><b>Date:</b> ${esc(whenTxt)}</div><div><b>Receipt No.:</b> ${esc(refNo)}</div><div><b>Customer:</b> ${esc(custName)}</div>${+s.balance_due <= 0 ? '<div><b>Payment Status:</b> <span style="color:var(--deep);font-weight:600">Fully Paid</span></div>' : ""}${gcashRefs.length ? `<div><b>GCash Ref No.:</b> ${esc(gcashRefs.join(", "))}</div>` : ""}</div>
              <div class="rcp-brand"><h3>fairytale nails</h3><small>NAIL ART STUDIO</small></div>
            </div>
            <table class="rcp-tbl"><tr><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr>${rowsHtml}</table>
            <div class="rcp-foot">
              ${tulips}
              <div class="rcp-totals">
                <div class="rcp-trow"><span>Sub Total</span><span>${oPhp(s.subtotal)}</span></div>
                ${disc ? `<div class="rcp-trow"><span>Discount (${esc(s.discount_reason || s.discount_type)})</span><span style="color:var(--red)">−${oPhp(s.discount_amount)}</span></div>` : ""}
                <div class="rcp-trow sub"><span>Total</span><span>${oPhp(s.total)}</span></div>
                ${+s.deposit_applied > 0 ? `<div class="rcp-trow" style="color:var(--deep)"><span>${+s.deposit_applied >= +s.total && +s.total > 0 ? "Less: Full payment paid online" : "Less: Down payment paid"}</span><b>−${oPhp(s.deposit_applied)}</b></div>` : ""}
                <div class="rcp-trow pay"><span>Total Paid (${esc(methods)})</span><b>${oPhp(paidTot)}</b></div>
                ${cashTend > 0 ? `<div class="rcp-trow"><span>Cash Given</span><span>${oPhp(cashTend)}</span></div><div class="rcp-trow" style="color:var(--deep);font-weight:600"><span>Change (${oPhp(cashTend)} − ${oPhp(counterPaid)})</span><b>${oPhp(cashChg)}</b></div>` : ""}
                ${+s.balance_due > 0 ? `<div class="rcp-trow"><span style="color:var(--red)">Remaining Balance</span><b style="color:var(--red)">${oPhp(s.balance_due)}</b></div>` : ""}
              </div>
            </div>
            <p class="rcp-note">16 Holy Spirit Drive, Don Antonio, Quezon City · Thank you for visiting Fairytale Nails!</p>
          </div>
          ${MF('<button class="btn w noprint" onclick="modal()">Done</button><button class="btn noprint" onclick="document.body.classList.add(\'rcp\');print()">Print Receipt</button>')}`);
        } catch (e) { fail(e); }
      }
      const tdy = () => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map((x) => [x.type, x.value])); return p.year + "-" + p.month + "-" + p.day; };
      const isWalkRec = (a) => !!(a.walkin || a.bookMethod === "walkin" || a.bookMethod === "pos_walkin");
      function oappts() {
        const todayStr = tdy();
        const schedOnly = DB.appts.filter((a) => !isWalkRec(a));
        const isAct = (a) => ["pending", "confirmed", "waiting", "service"].includes(a.status);
        const isArch = (a) => ["cancelled", "expired", "noshow", "voided"].includes(a.status);
        const nf = (a) => ["confirmed", "waiting", "service"].includes(a.status) && a.date < todayStr;
        const nAct = schedOnly.filter(isAct).length,
          nUp = schedOnly.filter((a) => isAct(a) && a.date >= todayStr).length,
          nDone = schedOnly.filter((a) => a.status === "completed").length,
          nArch = schedOnly.filter(isArch).length,
          nAttn = schedOnly.filter(nf).length;
        let L = [...schedOnly];
        if (!F.s) {
          if (APPT_TAB === "active") L = L.filter(isAct);
          else if (APPT_TAB === "upcoming") L = L.filter((a) => isAct(a) && a.date >= todayStr);
          else if (APPT_TAB === "completed") L = L.filter((a) => a.status === "completed");
          else if (APPT_TAB === "archived") L = L.filter(isArch);
        }
        const q = F.q.toLowerCase();
        if (F.s === "attn") L = L.filter(nf);
        else if (F.s) L = L.filter((a) => a.status === F.s);
        if (q)
          L = L.filter((a) =>
            (a.name + a.svc + a.code + (a.phone || "")).toLowerCase().includes(q),
          );
        L.sort((a, b) => key(b).localeCompare(key(a)));
        const pg = opage(L, "appts", 15);
        const tabBar = `<div class="subtabs">${[
          ["active", `Active (${nAct})`],
          ["upcoming", `Upcoming (${nUp})`],
          ["completed", `Completed (${nDone})`],
          ["archived", `Cancelled / Expired (${nArch})`],
          ["all", `All (${schedOnly.length})`],
        ].map(([k, l]) => `<button type="button" class="subtab ${!F.s && APPT_TAB === k ? "on" : ""}" onclick="APPT_TAB='${k}';F.s='';OPAG.appts=1;render()">${l}</button>`).join("")}</div>`;
        const actTechs = TE.filter((t) => t.on !== false),
          actStns = DB.STN || [],
          oLive = (a) => ["confirmed", "waiting", "service"].includes(a.status),
          selOpts = (list, cur, blank) => `<option value="">${blank}</option>` + list.map((x) => `<option value="${x.id}" ${String(x.id) === String(cur || "") ? "selected" : ""}>${esc(x.n)}</option>`).join("");
        return `${tabBar}<div class="toolbar"><div class="toolbar-l"><input id="ap_q" type="search" placeholder="Search name, ref code, phone, service…" value="${esc(F.q)}" oninput="liveInp('ap_q',v=>{F.q=v;OPAG.appts=1;})"><select onchange="F.s=this.value;OPAG.appts=1;render()"><option value="">Filter by status…</option><option value="attn" ${F.s === "attn" ? "selected" : ""}>Needs attention (${nAttn})</option>${Object.keys(
          LB,
        )
          .map(
            (k) =>
              `<option value="${k}" ${F.s === k ? "selected" : ""}>${LB[k]}</option>`,
          )
          .join(
            "",
          )}</select>${nAttn ? `<button class="btn sm ${F.s === "attn" ? "" : "w"}" onclick="F.s=F.s==='attn'?'':'attn';OPAG.appts=1;render()">${nAttn} not finished</button>` : ""}</div><button class="btn sm" onclick="pbOpen('account')">+ New appointment</button></div>${F.s === "attn" ? '<p class="mute">Scheduled bookings whose day has passed but were never finished. You can check them in, bill them directly here, or mark them as no-show.</p>' : ""}<div class="card"><div class="tbl"><table><tr><th>Date / Time</th><th>Customer</th><th>Service</th><th>Technician</th><th>Status &amp; Next Step</th><th style="text-align:right">Actions</th></tr>${pg.items
          .map(
            (a) =>
              `<tr><td class="nowrap"><b>${a.date}</b><br><small class="mute">${m2t(a.start)}</small></td><td class="nowrap"><b>${esc(a.name)}</b>${srcTag(a)}<br><small class="mute">Ref: ${esc(a.code)}${a.phone ? " · Tel: " + esc(a.phone) : ""}</small></td><td class="svc-col">${esc(a.svc)}</td><td class="nowrap">${oLive(a) && !a.staff ? `<select aria-label="Assign technician" style="width:auto;min-width:118px;padding:.34rem .55rem;font-size:.8rem" onchange="oAssign('${a.id}',this.value,'')">${selOpts(actTechs, a.staff, "Unassigned")}</select>` : `<b>${esc(te(a.staff))}</b>`}</td><td class="nowrap">${pill(a.status)}${nf(a) ? ' <span class="pill noshow" data-tip="Appointment date passed without being completed or marked no-show.">Not finished</span>' : ""}${a.status === "service" && a.saleStatus === "paid" ? ' <span class="pill completed" data-tip="Invoice is fully paid — ready to mark completed.">Paid</span>' : ""}<span class="st-hint">${stHint(a)}</span></td><td><div class="row" style="justify-content:flex-end;gap:.35rem">${a.status === "confirmed" ? `<button class="btn sm w" data-tip="Mark customer as arrived and waiting at the salon" onclick="oSetSt('${a.id}','waiting')">Check in</button><button class="btn sm w" data-tip="Customer did not show up — requires 2-step confirmation" onclick="oAskNoshow('${a.id}')">No-show</button>` : ""}${a.status === "waiting" ? `<button class="btn sm" data-tip="Start the nail service" onclick="oSetSt('${a.id}','service')">Start</button>` : ""}${a.status === "noshow" && a.date === todayStr ? `<button class="btn sm w" data-tip="Customer arrived? Reopen from No-show and check them in" onclick="oReopenNs('${a.id}')">Reopen</button>` : ""}${a.status === "service" && a.saleStatus === "paid" ? `<button class="btn sm" data-tip="Mark this paid service as finished" onclick="askDone('${a.id}')">Mark as completed</button>${a.saleId ? `<button class="btn sm w" data-tip="View or print Fairytale Nails receipt" onclick="oRcpt('${a.saleId}')">Receipt</button>` : ""}` : a.status === "service" && a.saleStatus === "open" && a.saleBalance > 0 ? `<button class="btn sm w" data-tip="Edit services or Loyalty discount on this open bill" onclick="oInvoice('${a.id}')">Edit bill</button><button class="btn sm" data-tip="Take remaining payment (${oPhp(a.saleBalance)})" onclick="oPayM('${a.saleId}',${a.saleBalance},'${a.id}')">Pay ${oPhp(a.saleBalance)}</button>` : a.status === "service" ? `<button class="btn sm" data-tip="Generate invoice, take payment, and print receipt right here" onclick="oInvoice('${a.id}')">Bill &amp; Pay</button>` : ""}${a.status === "completed" && a.saleId ? `<button class="btn sm w" data-tip="View or print Fairytale Nails receipt" onclick="oRcpt('${a.saleId}')">Receipt</button>` : ""}<button class="btn sm w" data-tip="View contact info, notes, nail reference photos, history &amp; reschedule" onclick="showH('${a.id}')">Details</button></div></td></tr>`,
          )
          .join(
            "",
          )}${pg.items.length ? "" : `<tr><td colspan="6" class="empty">${q ? `No appointments match “${esc(F.q)}”${F.s ? " with this status" : ""}. <a class="pr" style="cursor:pointer" onclick="F.q='';OPAG.appts=1;render()">Clear the search</a>` : APPT_TAB === "active" && !F.s ? 'No active appointments right now. <a class="pr" style="cursor:pointer" onclick="APPT_TAB=\'all\';render()">View all appointments</a>' : F.s === "attn" ? "No unfinished appointments. Everything from past days has been completed or closed." : F.s ? `No ${esc(LB[F.s] || F.s).toLowerCase()} appointments.` : "No scheduled appointments yet."}${F.s ? ` <a class="pr" style="cursor:pointer" onclick="F.s='';OPAG.appts=1;render()">Show all statuses</a>` : ""}</td></tr>`}</table></div>${pg.html}</div>`;
      }
      function oqueue() {
        const floor = DB.appts.filter((a) => ["waiting", "service"].includes(a.status));
        const nSvc = floor.filter((a) => a.status === "service").length;
        const nWait = floor.filter((a) => a.status === "waiting").length;
        const nOpen = floor.filter((a) => a.status === "service" && a.saleStatus !== "paid").length;
        let L = [...floor];
        if (Q_TAB === "service") L = L.filter((a) => a.status === "service");
        else if (Q_TAB === "waiting") L = L.filter((a) => a.status === "waiting");
        const q = (Q_Q || "").trim().toLowerCase();
        if (q) L = L.filter((a) => (a.name + a.svc + a.code + (a.phone || "") + te(a.staff)).toLowerCase().includes(q));
        L.sort((a, b) => (a.status === b.status ? key(a).localeCompare(key(b)) : a.status === "service" ? -1 : 1));
        const pg = opage(L, "queue", 15);
        const tabBar = `<div class="subtabs">${[
          ["all", `All Active (${floor.length})`],
          ["service", `In Service (${nSvc})`],
          ["waiting", `Waiting (${nWait})`],
        ].map(([k, l]) => `<button type="button" class="subtab ${Q_TAB === k ? "on" : ""}" onclick="Q_TAB='${k}';OPAG.queue=1;render()">${l}</button>`).join("")}</div>`;
        const actTechs = TE.filter((t) => t.on !== false),
          actStns = DB.STN || [],
          selOpts = (list, cur, blank) => `<option value="">${blank}</option>` + list.map((x) => `<option value="${x.id}" ${String(x.id) === String(cur || "") ? "selected" : ""}>${esc(x.n)}</option>`).join("");
        const kpis = `<div class="stats" style="margin-bottom:.9rem">
          <div class="stat dk"><small>In Service</small><b>${nSvc}</b><small>currently being served</small></div>
          <div class="stat"><small>Waiting (Checked-in)</small><b>${nWait}</b><small>ready to start service</small></div>
          <div class="stat"><small>Open Service Tickets</small><b>${nOpen}</b><small>awaiting final checkout</small></div>
        </div>`;
        return `${kpis}${tabBar}<div class="toolbar"><div class="toolbar-l"><input id="oq_q" type="search" placeholder="Search active guest, ref code, phone, service, tech…" value="${esc(Q_Q)}" oninput="liveInp('oq_q',v=>{Q_Q=v;OPAG.queue=1;})"></div></div>
        <div class="card"><p class="mute" style="margin:0 0 .7rem">Unified floor queue combining checked-in <b>Appointments</b> and <b>Walk-ins</b>. Open a ticket to add services or add-ons while the customer is in the chair. Payment is taken in <b>Appointments</b>.</p><div class="tbl"><table><tr><th>Time</th><th>Guest</th><th>Services &amp; Open Ticket</th><th>Technician</th><th>Status &amp; Next Step</th><th style="text-align:right">Actions</th></tr>${pg.items.map((a) => `<tr><td class="nowrap"><b>${a.date}</b><br><small class="mute">${m2t(a.start)}</small></td><td class="nowrap"><b>${esc(a.name)}</b> ${isWalkRec(a) ? '<span class="src-tag walk">Walk-in</span>' : a.bookMethod === "phone" ? '<span class="src-tag phone">Appointment</span>' : '<span class="src-tag online">Online</span>'}<br><small class="mute">Ref: ${esc(a.code)}${a.phone ? " · Tel: " + esc(a.phone) : ""}</small></td><td class="svc-col">${esc(a.svc)}${a.saleStatus === "open" ? `<br><span class="pill waiting" style="font-size:.66rem;margin-top:.2rem">Open Ticket · Bal ${oPhp(a.saleBalance)}</span>` : a.saleStatus === "paid" ? '<br><span class="pill completed" style="font-size:.66rem;margin-top:.2rem">Ticket Paid</span>' : ""}</td><td class="nowrap">${!a.staff ? `<select aria-label="Assign technician" style="width:auto;min-width:118px;padding:.34rem .55rem;font-size:.8rem" onchange="oAssign('${a.id}',this.value,'')">${selOpts(actTechs, a.staff, "Unassigned")}</select>` : `<b>${esc(te(a.staff))}</b>`}</td><td class="nowrap">${pill(a.status)}<span class="st-hint">${a.status === "service" && a.saleStatus !== "paid" ? (a.saleStatus === "open" ? "Ticket saved · take payment in Appointments" : "In chair · open the ticket to add services") : stHint(a)}</span></td><td><div class="row" style="justify-content:flex-end;gap:.35rem">${a.status === "waiting" ? `<button class="btn sm" onclick="oSetSt('${a.id}','service')">Start service</button>` : ""}${a.status === "service" && a.saleStatus === "paid" ? `<button class="btn sm" onclick="askDone('${a.id}')">Mark as completed</button>${a.saleId ? `<button class="btn sm w" onclick="oRcpt('${a.saleId}')">Receipt</button>` : ""}` : a.status === "service" && a.saleStatus === "open" ? `<button class="btn sm" data-tip="Add services or add-ons. Take payment in Appointments." onclick="oInvoice('${a.id}',true)">Edit Ticket</button>` : a.status === "service" ? `<button class="btn sm" data-tip="Add services or add-ons. Take payment in Appointments." onclick="oInvoice('${a.id}',true)">Open Ticket</button>` : ""}<button class="btn sm w" onclick="showH('${a.id}')">Details</button></div></td></tr>`).join("") || `<tr><td colspan="6" class="empty">${q ? `No active guests match “${esc(Q_Q)}”. <a class="pr" style="cursor:pointer" onclick="Q_Q='';OPAG.queue=1;render()">Clear search</a>` : "No guests currently waiting or in service. Check in an appointment or walk-in to start the queue."}</td></tr>`}</table></div>${pg.html}</div>`;
      }
      function owalkins() {
        const walkOnly = DB.appts.filter(isWalkRec);
        const isAct = (a) => ["waiting", "service"].includes(a.status);
        const isArch = (a) => ["cancelled", "noshow", "voided"].includes(a.status);
        const nAct = walkOnly.filter(isAct).length,
          nDone = walkOnly.filter((a) => a.status === "completed").length,
          nArch = walkOnly.filter(isArch).length;
        let L = [...walkOnly];
        if (!WALK_S) {
          if (WALK_TAB === "active") L = L.filter(isAct);
          else if (WALK_TAB === "completed") L = L.filter((a) => a.status === "completed");
          else if (WALK_TAB === "archived") L = L.filter(isArch);
        } else {
          L = L.filter((a) => a.status === WALK_S);
        }
        const q = (WALK_Q || "").trim().toLowerCase();
        if (q) L = L.filter((a) => (a.name + a.svc + a.code + (a.phone || "")).toLowerCase().includes(q));
        L.sort((a, b) => key(b).localeCompare(key(a)));
        const pg = opage(L, "walkins", 15);
        const tabBar = `<div class="subtabs">${[
          ["active", `Active (${nAct})`],
          ["completed", `Completed (${nDone})`],
          ["archived", `Cancelled (${nArch})`],
          ["all", `All (${walkOnly.length})`],
        ].map(([k, l]) => `<button type="button" class="subtab ${!WALK_S && WALK_TAB === k ? "on" : ""}" onclick="WALK_TAB='${k}';WALK_S='';OPAG.walkins=1;render()">${l}</button>`).join("")}</div>`;
        const actTechs = TE.filter((t) => t.on !== false),
          actStns = DB.STN || [],
          oLive = (a) => ["waiting", "service"].includes(a.status),
          selOpts = (list, cur, blank) => `<option value="">${blank}</option>` + list.map((x) => `<option value="${x.id}" ${String(x.id) === String(cur || "") ? "selected" : ""}>${esc(x.n)}</option>`).join("");
        return `${tabBar}<div class="toolbar"><div class="toolbar-l"><input id="wk_q" type="search" placeholder="Search walk-in guest, ref code, phone, service…" value="${esc(WALK_Q)}" oninput="liveInp('wk_q',v=>{WALK_Q=v;OPAG.walkins=1;})"><select aria-label="Filter walk-ins by status" onchange="WALK_S=this.value;OPAG.walkins=1;render()"><option value="">All statuses</option>${["waiting", "service", "completed", "cancelled"].map((k) => `<option value="${k}" ${WALK_S === k ? "selected" : ""}>${LB[k]}</option>`).join("")}</select></div><button class="btn sm" onclick="pbOpen('walkin')">+ New walk-in</button></div><div class="card"><p class="mute" style="margin:0 0 .7rem">Walk-in guests start <b>In Service</b> immediately and pay after service completion.</p><div class="tbl"><table><tr><th>Arrived</th><th>Walk-in Guest</th><th>Services</th><th>Technician</th><th>Status &amp; Next Step</th><th style="text-align:right">Actions</th></tr>${pg.items.map((a) => `<tr><td class="nowrap"><b>${a.date}</b><br><small class="mute">${m2t(a.start)}</small></td><td class="nowrap"><b>${esc(a.name)}</b><br><small class="mute">Ref: ${esc(a.code)}${a.phone ? " · Tel: " + esc(a.phone) : ""}</small></td><td class="svc-col">${esc(a.svc)}</td><td class="nowrap">${oLive(a) && !a.staff ? `<select aria-label="Assign technician" style="width:auto;min-width:118px;padding:.34rem .55rem;font-size:.8rem" onchange="oAssign('${a.id}',this.value,'')">${selOpts(actTechs, a.staff, "Unassigned")}</select>` : `<b>${esc(te(a.staff))}</b>`}</td><td class="nowrap">${pill(a.status)}${a.status === "service" && a.saleStatus === "paid" ? ' <span class="pill completed">Paid</span>' : ""}<span class="st-hint">${stHint(a)}</span></td><td><div class="row" style="justify-content:flex-end;gap:.35rem">${a.status === "waiting" ? `<button class="btn sm" onclick="oSetSt('${a.id}','service')">Start</button>` : ""}${a.status === "service" && a.saleStatus === "paid" ? `<button class="btn sm" onclick="askDone('${a.id}')">Mark as completed</button>${a.saleId ? `<button class="btn sm w" onclick="oRcpt('${a.saleId}')">Receipt</button>` : ""}` : a.status === "service" && a.saleStatus === "open" && a.saleBalance > 0 ? `<button class="btn sm w" onclick="oInvoice('${a.id}')">Edit bill</button><button class="btn sm" onclick="oPayM('${a.saleId}',${a.saleBalance},'${a.id}')">Pay ${oPhp(a.saleBalance)}</button>` : a.status === "service" ? `<button class="btn sm" onclick="oInvoice('${a.id}')">Bill &amp; Pay</button>` : ""}${a.status === "completed" && a.saleId ? `<button class="btn sm w" onclick="oRcpt('${a.saleId}')">Receipt</button>` : ""}<button class="btn sm w" onclick="showH('${a.id}')">Details</button></div></td></tr>`).join("") || `<tr><td colspan="6" class="empty">${q ? `No walk-ins match “${esc(WALK_Q)}”. <a class="pr" style="cursor:pointer" onclick="WALK_Q='';OPAG.walkins=1;render()">Clear search</a>` : WALK_TAB === "active" && !WALK_S ? 'No active walk-ins right now. <a class="pr" style="cursor:pointer" onclick="WALK_TAB=\'all\';render()">View all walk-ins</a>' : "No walk-ins recorded yet."}</td></tr>`}</table></div>${pg.html}</div>`;
      }
      function otx() {
        const q = TX_Q.trim().toLowerCase();
        const L = [...DB.appts, ...(DB.walkSales || [])]
          .filter((a) => a.total != null && (["completed", "voided"].includes(a.status) || ["paid", "voided"].includes(a.saleStatus)))
          .filter((a) => (!TX_S || a.status === TX_S) && (!TX_M || (a.method || "").toLowerCase().includes(TX_M)) && (!q || [a.rno, a.code, a.name, a.by, a.method, a.svc].join(" ").toLowerCase().includes(q)))
          .sort((a, b) => String(b.paidAt).localeCompare(String(a.paidAt)) || key(b).localeCompare(key(a)));
        const pg = opage(L, "tx", 15);
        return `<div class="toolbar"><div class="toolbar-l">
          <input id="tx_q" type="search" placeholder="Search receipt, customer, staff…" value="${esc(TX_Q)}" oninput="liveInp('tx_q',v=>{TX_Q=v;OPAG.tx=1;})">
          <select onchange="TX_M=this.value;OPAG.tx=1;render()"><option value="">All methods</option><option value="cash" ${TX_M === "cash" ? "selected" : ""}>Cash</option><option value="gcash" ${TX_M === "gcash" ? "selected" : ""}>GCash</option></select>
          <select onchange="TX_S=this.value;OPAG.tx=1;render()"><option value="">All statuses</option><option value="completed" ${TX_S === "completed" ? "selected" : ""}>Completed</option><option value="voided" ${TX_S === "voided" ? "selected" : ""}>Voided</option></select>
          ${TX_Q || TX_M || TX_S ? '<button type="button" class="btn w sm" onclick="TX_Q=\'\';TX_M=\'\';TX_S=\'\';OPAG.tx=1;render()">Clear</button>' : ""}
          <small class="mute">${L.length} transaction${L.length === 1 ? "" : "s"}</small>
        </div></div>
        <div class="card"><div class="tbl"><table><tr><th>Date / Time</th><th>Receipt</th><th>Customer</th><th>Method</th><th>Total</th><th>Handled by</th><th>Status</th><th style="text-align:right">Actions</th></tr>${pg.items.map((a) => `<tr><td class="nowrap">${a.paidAt ? new Date(a.paidAt).toLocaleString("en-PH", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : a.date + " " + m2t(a.start)}</td><td class="nowrap">${esc(a.rno || a.code)}</td><td class="nowrap"><b>${esc(a.name)}</b>${a.standalone ? ' <small class="mute">(walk-in)</small>' : ""}</td><td class="nowrap">${esc(a.method || "-")}</td><td class="nowrap"><b>${oPhp(a.total)}</b></td><td class="nowrap">${esc(a.by || "-")}</td><td class="nowrap">${pill(a.status)}</td><td style="text-align:right">${a.saleId && (a.status === "completed" || a.saleStatus === "paid") ? `<button class="btn sm w" onclick="oRcpt('${a.saleId}')">Receipt</button>` : "—"}</td></tr>`).join("") || '<tr><td colspan="8" class="empty">No matching transactions.</td></tr>'}</table></div>${pg.html}<small>Newest first (scheduled appointments and walk-in sales).</small></div>`;
      }
      const stnName = (id, standalone) => {
        if (standalone) return "Counter POS";
        if (!id) return "—";
        const s = (DB.STN || []).find((x) => x.id == id);
        return s ? s.n : "Station " + id;
      };
      const custKeyOf = (name, phone) => String(name || "Walk-in").trim().toLowerCase() + "|" + String(phone || "").trim();
      function custWeekBounds(t0) {
        const d = new Date(t0 + "T00:00:00+08:00");
        const diff = (d.getDay() + 6) % 7; // Monday = 0
        const mon = new Date(d.getTime() - diff * 864e5);
        const sun = new Date(mon.getTime() + 6 * 864e5);
        return [fmt(mon), fmt(sun)];
      }
      function custPaidOf(a) {
        const paidSum = (a.pays || []).filter((p) => p.status === "paid").reduce((t, p) => t + (+p.amount || 0), 0);
        if (paidSum > 0) return paidSum;
        if (a.status === "completed" || a.saleStatus === "paid") return +(a.total ?? a.price ?? 0);
        return 0;
      }
      function custTechOf(a) {
        const ids = [...new Set([
          ...(a.lines || []).map((l) => l.tech).filter(Boolean),
          ...(a.staff ? [a.staff] : []),
        ])];
        if (!ids.length) return "Unassigned";
        return ids.map((id) => te(id)).join(", ");
      }
      function custAllRecords() {
        const mapRec = (a, isWalk) => {
          const isNs = a.status === "noshow";
          const isWalkin = !!(isWalk || a.standalone || a.walkin || a.bookMethod === "walkin");
          const dtObj = a.paidAt && isWalk ? new Date(a.paidAt) : null;
          const dateLabel = dtObj
            ? dtObj.toLocaleDateString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric" })
            : new Date(a.date + "T00:00:00+08:00").toLocaleDateString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric" });
          const timeLabel = dtObj
            ? dtObj.toLocaleTimeString("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" })
            : m2t(a.start);
          return {
            id: a.id,
            code: a.rno || a.code || "",
            standalone: !!isWalk,
            custKey: custKeyOf(a.name, a.phone),
            name: a.name || "Walk-in",
            phone: a.phone || "",
            email: a.email || "",
            svc: a.svc || "—",
            tech: custTechOf(a),
            station: stnName(a.station, isWalk),
            attStatus: isNs ? "noshow" : "attended",
            rawStatus: a.status,
            date: a.date,
            dateLabel,
            timeLabel,
            sortKey: String(a.paidAt || "") || (a.date + "T" + String(a.start).padStart(4, "0")),
            paid: custPaidOf(a),
            bookingType: isWalkin ? "walkin" : "appointment",
            bookMethod: a.bookMethod || (isWalkin ? "walkin" : "online"),
            items: a.items || [],
          };
        };
        const appts = DB.appts
          .filter((a) => ["completed", "service", "waiting", "noshow"].includes(a.status))
          .map((a) => mapRec(a, false));
        const walks = (DB.walkSales || [])
          .filter((w) => w.status === "completed" || w.saleStatus === "paid")
          .map((w) => mapRec(w, true));
        return [...appts, ...walks].sort((a, b) => b.date.localeCompare(a.date) || b.sortKey.localeCompare(a.sortKey));
      }
      function openCustDrawer(encKey) {
        const k = decodeURIComponent(encKey);
        const allRecs = custAllRecords().filter((r) => r.custKey === k);
        const allAppts = DB.appts.filter((a) => custKeyOf(a.name, a.phone) === k);
        const first = allRecs[0] || allAppts[0];
        if (!first) return;
        const name = first.name || "Walk-in";
        const phone = (allRecs.find((r) => r.phone) || allAppts.find((a) => a.phone) || {}).phone || "";
        const email = (allRecs.find((r) => r.email) || allAppts.find((a) => a.email) || {}).email || "";
        const init = esc(String(name).trim().split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase() || "C");
        const attended = allRecs.filter((r) => r.attStatus === "attended");
        const noshows = allRecs.filter((r) => r.attStatus === "noshow");
        const totalSpend = allRecs.reduce((t, r) => t + r.paid, 0);
        const upcoming = allAppts
          .filter((a) => ["confirmed", "waiting"].includes(a.status) && a.date >= today())
          .sort((a, b) => key(a).localeCompare(key(b)))[0];
        const svcFreq = {};
        attended.forEach((r) => r.items.forEach((id) => { svcFreq[id] = (svcFreq[id] || 0) + 1; }));
        const topSvcId = Object.entries(svcFreq).sort((a, b) => b[1] - a[1])[0];
        const topSvc = topSvcId ? (DB.SV.find((s) => s.id == topSvcId[0]) || { n: "—" }).n : (attended[0] ? attended[0].svc.split(",")[0] : "—");
        const rows = allRecs.map((r) => `<tr>
          <td class="nowrap"><b>${esc(r.dateLabel)}</b><br><small class="mute">${esc(r.timeLabel)}</small></td>
          <td class="svc-col">${esc(r.svc)}${r.code ? '<br><small class="mute">Ref: ' + esc(r.code) + "</small>" : ""}</td>
          <td class="nowrap">${esc(r.tech)}</td>
          <td class="nowrap"><span class="src-tag ${r.bookingType === "walkin" ? "walkin" : "online"}" style="margin-left:0">${r.bookingType === "walkin" ? "Walk-in" : "Appointment"}</span></td>
          <td class="nowrap"><span class="pill ${r.attStatus === "noshow" ? "noshow" : "completed"}">${r.attStatus === "noshow" ? "No-Show" : "Attended"}</span></td>
          <td class="nowrap" style="text-align:right"><b>${php(r.paid)}</b>${!r.standalone ? `<br><a class="pr" style="font-size:.74rem;cursor:pointer" onclick="showH('${r.id}')">Details</a>` : ""}</td>
        </tr>`).join("");
        modal(`<div class="drawer">
          <div class="drawer-head">
            <div class="drawer-id">
              <span class="av" style="width:48px;height:48px;flex:0 0 48px;font-size:1.05rem">${init}</span>
              <div>
                <h3>${esc(name)}</h3>
                <small class="mute">${phone ? esc(phone) : "No phone on file"}${email ? " · " + esc(email) : ""}${upcoming ? " · Next visit: " + esc(upcoming.date) : ""}</small>
              </div>
            </div>
            <button type="button" class="btn w sm" onclick="modal()" aria-label="Close profile">✕ Close</button>
          </div>
          <div class="rpt-grid" style="margin:0 0 1rem">
            <div class="rpt-box"><small>Total Visits</small><b>${attended.length}</b><small>Attended</small></div>
            <div class="rpt-box"><small>Total Spend</small><b>${php(totalSpend)}</b><small>All paid records</small></div>
            <div class="rpt-box"><small>No-Shows</small><b style="color:${noshows.length ? "var(--red)" : "var(--ink)"}">${noshows.length}</b><small>Missed bookings</small></div>
            <div class="rpt-box"><small>Most Availed</small><b style="font-size:.92rem;line-height:1.3">${esc(topSvc)}</b></div>
          </div>
          <div class="row" style="margin-bottom:.5rem"><h4 style="margin:0;font-size:.92rem">Personal Transaction &amp; Service History (${allRecs.length})</h4></div>
          <div class="tbl drawer-tbl">
            <table>
              <tr><th>Date &amp; Time</th><th>Services</th><th>Technician</th><th>Type</th><th>Status</th><th style="text-align:right">Amount Paid</th></tr>
              ${rows || '<tr><td colspan="6" class="empty">No attended or no-show transactions recorded for this customer yet.</td></tr>'}
            </table>
          </div>
        </div>`);
      }
      function ocust() {
        const t0 = today();
        const [wkStart, wkEnd] = custWeekBounds(t0);
        const allRecs = custAllRecords();
        const todayRecs = allRecs.filter((r) => r.date === t0);
        const weekRecs = allRecs.filter((r) => r.date >= wkStart && r.date <= wkEnd);

        const setCustTab = (k) => `CUST_TAB='${k}';OPAG.cust=1;OPAG.cust_log=1;try{sessionStorage.setItem('taurus_cust_tab','${k}')}catch(e){}render()`;
        const tabs = `<div class="subtabs">${[
          ["today", `Today (${todayRecs.length})`],
          ["week", `Weekly (${weekRecs.length})`],
          ["history", `History (${allRecs.length})`],
          ["profiles", "Customer Profiles"],
        ].map(([k, l]) => `<button type="button" class="subtab ${CUST_TAB === k ? "on" : ""}" onclick="${setCustTab(k)}">${l}</button>`).join("")}</div>`;

        if (CUST_TAB === "profiles") {
          const m = {};
          DB.appts.forEach((a) => {
            const k = custKeyOf(a.name, a.phone);
            const c = (m[k] = m[k] || { k, n: a.name || "Walk-in", p: a.phone || "—", s: {}, l: "", x: "", visits: 0, noshows: 0, spend: 0 });
            if (["completed", "service", "waiting"].includes(a.status)) {
              c.visits++;
              c.spend += custPaidOf(a);
              a.items.forEach((i) => (c.s[i] = (c.s[i] || 0) + 1));
              if (a.date > c.l) c.l = a.date;
            } else if (a.status === "noshow") {
              c.noshows++;
              c.spend += custPaidOf(a);
            }
            if (["confirmed", "waiting"].includes(a.status) && a.date >= t0 && (!c.x || a.date < c.x)) c.x = a.date;
          });
          (DB.walkSales || []).filter((w) => w.status === "completed" || w.saleStatus === "paid").forEach((w) => {
            const k = custKeyOf(w.name, w.phone);
            const c = (m[k] = m[k] || { k, n: w.name || "Walk-in", p: w.phone || "—", s: {}, l: "", x: "", visits: 0, noshows: 0, spend: 0 });
            c.visits++;
            c.spend += custPaidOf(w);
            (w.items || []).forEach((i) => (c.s[i] = (c.s[i] || 0) + 1));
            if (w.date > c.l) c.l = w.date;
          });
          const byName = (a, b) => a.n.trim().localeCompare(b.n.trim(), "en", { sensitivity: "base" });
          const SORTC = {
            az: ["Name (A-Z)", byName],
            za: ["Name (Z-A)", (a, b) => byName(b, a)],
            spend: ["Total spend (highest)", (a, b) => b.spend - a.spend || byName(a, b)],
            last: ["Last visit (newest first)", (a, b) => String(b.l).localeCompare(String(a.l)) || byName(a, b)],
            next: ["Next visit (soonest first)", (a, b) => (a.x || "9999").localeCompare(b.x || "9999") || byName(a, b)],
          };
          const q = F.c.trim().toLowerCase();
          const L = Object.values(m)
            .filter((c) => !q || (c.n + " " + c.p).toLowerCase().includes(q))
            .sort((SORTC[F.cs] || SORTC.az)[1]);
          const pg = opage(L, "cust", 15);
          return `${tabs}<div class="toolbar"><div class="toolbar-l"><input id="cu_q" type="search" placeholder="Search customer name or phone…" value="${esc(F.c)}" oninput="liveInp('cu_q',v=>{F.c=v;OPAG.cust=1;})"><label for="cs" style="margin:0">Sort by</label><select id="cs" onchange="F.cs=this.value;OPAG.cust=1;render()">${Object.entries(SORTC).map(([k, [l]]) => `<option value="${k}" ${F.cs === k ? "selected" : ""}>${l}</option>`).join("")}</select><small class="mute">${L.length} customer profile${L.length === 1 ? "" : "s"}</small></div></div>
          <div class="card"><div class="tbl"><table><tr><th>Customer</th><th>Phone</th><th>Visits</th><th>No-Shows</th><th>Total Spend</th><th>Most Availed</th><th>Last Visit</th><th>Next Visit</th></tr>${pg.items.length ? "" : `<tr><td colspan="8" class="empty">${q ? `No customers match “${esc(F.c)}”. <a class="pr" style="cursor:pointer" onclick="F.c='';OPAG.cust=1;render()">Clear the search</a>` : "No customer profiles yet."}</td></tr>`}${pg.items.map((c) => `<tr><td class="nowrap"><button type="button" class="cust-link" onclick="openCustDrawer('${encodeURIComponent(c.k)}')">${esc(c.n)}</button></td><td class="nowrap">${esc(c.p)}</td><td class="nowrap"><b>${c.visits}</b></td><td class="nowrap">${c.noshows ? `<span class="pill noshow">${c.noshows}</span>` : "0"}</td><td class="nowrap"><b>${php(c.spend)}</b></td><td class="svc-col">${Object.entries(c.s).sort((a, b) => b[1] - a[1]).slice(0, 2).map((e) => (DB.SV.find((s) => s.id == e[0]) || { n: "(removed)" }).n).join(", ") || "—"}</td><td class="nowrap">${c.l || "—"}</td><td class="nowrap">${c.x || "—"}</td></tr>`).join("")}</table></div>${pg.html}<small class="mute">Click any customer name to open their full profile and transaction history.</small></div>`;
        }

        const base = CUST_TAB === "today" ? todayRecs : CUST_TAB === "week" ? weekRecs : allRecs;
        const q = F.c.trim().toLowerCase();
        const L = base.filter((r) =>
          (!CUST_ST || r.attStatus === CUST_ST) &&
          (!CUST_TP || r.bookingType === CUST_TP) &&
          (!q || [r.name, r.phone, r.tech, r.svc, r.station, r.code].join(" ").toLowerCase().includes(q)),
        );
        const pg = opage(L, "cust_log", 15);

        const attList = L.filter((r) => r.attStatus === "attended");
        const nsList = L.filter((r) => r.attStatus === "noshow");
        const apptSales = attList.filter((r) => r.bookingType === "appointment");
        const walkSales = attList.filter((r) => r.bookingType === "walkin");
        const apptRev = apptSales.reduce((t, r) => t + r.paid, 0);
        const walkRev = walkSales.reduce((t, r) => t + r.paid, 0);
        const totRev = apptRev + walkRev;
        const viewSub = CUST_TAB === "today"
          ? `Today (${t0})`
          : CUST_TAB === "week"
            ? `This Week (${wkStart} to ${wkEnd})`
            : "All Historical Records";

        const rows = pg.items.map((r) => {
          const stHintTxt = r.rawStatus === "service" ? "In chair" : r.rawStatus === "waiting" ? "Checked in" : "";
          return `<tr>
            <td class="nowrap">
              <button type="button" class="cust-link" onclick="openCustDrawer('${encodeURIComponent(r.custKey)}')" data-tip="View profile &amp; full transaction history">${esc(r.name)}</button>
              <br><small class="mute">${r.phone ? esc(r.phone) : "No phone"}</small>
            </td>
            <td class="svc-col">${esc(r.svc)}${r.code ? '<br><small class="mute">Ref: ' + esc(r.code) + "</small>" : ""}</td>
            <td class="nowrap">${esc(r.tech)}</td>
            <td class="nowrap"><span class="pill ${r.attStatus === "noshow" ? "noshow" : "completed"}">${r.attStatus === "noshow" ? "No-Show" : "Attended"}</span>${stHintTxt ? `<span class="st-hint">${stHintTxt}</span>` : ""}</td>
            <td class="nowrap"><b>${esc(r.dateLabel)}</b><br><small class="mute">${esc(r.timeLabel)}</small></td>
            <td class="nowrap" style="text-align:right"><b>${php(r.paid)}</b></td>
            <td class="nowrap"><span class="src-tag ${r.bookingType === "walkin" ? "walkin" : "online"}" style="margin-left:0">${r.bookingType === "walkin" ? "Walk-in" : "Appointment"}</span></td>
          </tr>`;
        }).join("");

        const emptyMsg = q || CUST_ST || CUST_TP
          ? `No customer records match your filters. <a class="pr" style="cursor:pointer" onclick="F.c='';CUST_ST='';CUST_TP='';OPAG.cust_log=1;render()">Clear filters</a>`
          : CUST_TAB === "today"
            ? `No attended or no-show customer records logged today yet. <a class="pr" style="cursor:pointer" onclick="${setCustTab("week")}">View this week</a> · <a class="pr" style="cursor:pointer" onclick="${setCustTab("history")}">View full history</a>`
            : CUST_TAB === "week"
              ? `No customer records logged this week yet. <a class="pr" style="cursor:pointer" onclick="${setCustTab("history")}">View full history</a>`
              : "No customer service records yet.";

        return `${tabs}
        <div class="toolbar">
          <div class="toolbar-l">
            <input id="cu_q" type="search" placeholder="Search customer, phone, technician, service…" value="${esc(F.c)}" oninput="liveInp('cu_q',v=>{F.c=v;OPAG.cust_log=1;})">
            <select aria-label="Filter by status" onchange="CUST_ST=this.value;OPAG.cust_log=1;render()">
              <option value="">All statuses</option>
              <option value="attended" ${CUST_ST === "attended" ? "selected" : ""}>Attended</option>
              <option value="noshow" ${CUST_ST === "noshow" ? "selected" : ""}>No-Show</option>
            </select>
            <select aria-label="Filter by booking type" onchange="CUST_TP=this.value;OPAG.cust_log=1;render()">
              <option value="">All types</option>
              <option value="appointment" ${CUST_TP === "appointment" ? "selected" : ""}>Appointment</option>
              <option value="walkin" ${CUST_TP === "walkin" ? "selected" : ""}>Walk-in</option>
            </select>
            ${F.c || CUST_ST || CUST_TP ? '<button type="button" class="btn w sm" onclick="F.c=\'\';CUST_ST=\'\';CUST_TP=\'\';OPAG.cust_log=1;render()">Clear</button>' : ""}
            <small class="mute">${esc(viewSub)} · ${L.length} record${L.length === 1 ? "" : "s"}</small>
          </div>
        </div>
        <div class="card">
          <div class="tbl">
            <table>
              <tr><th>Customer</th><th>Services</th><th>Technician</th><th>Status</th><th>Date &amp; Time</th><th style="text-align:right">Amount Paid</th><th>Booking Type</th></tr>
              ${rows || `<tr><td colspan="7" class="empty">${emptyMsg}</td></tr>`}
            </table>
          </div>
          ${pg.html}
          <small class="mute">Click any customer name to inspect their profile summary and complete personal transaction history.</small>
        </div>
        <div class="cust-summary">
          <div class="cust-sum-box"><small>Attended (${esc(CUST_TAB === "today" ? "Today" : CUST_TAB === "week" ? "Weekly" : "History")})</small><b>${attList.length}</b><small>${apptSales.length} appt · ${walkSales.length} walk-in</small></div>
          <div class="cust-sum-box warn"><small>No-Shows</small><b style="color:${nsList.length ? "var(--red)" : "var(--ink)"}">${nsList.length}</b><small>Missed bookings in view</small></div>
          <div class="cust-sum-box"><small>Appointment Sales</small><b>${php(apptRev)}</b><small>${apptSales.length} attended booking${apptSales.length === 1 ? "" : "s"}</small></div>
          <div class="cust-sum-box gold"><small>Walk-in Sales</small><b>${php(walkRev)}</b><small>${walkSales.length} walk-in visit${walkSales.length === 1 ? "" : "s"}</small></div>
          <div class="cust-sum-box dk"><small>Completed Sales (${esc(CUST_TAB === "today" ? "Today" : CUST_TAB === "week" ? "Weekly" : "History")})</small><b>${php(totRev)}</b><small>${attList.length} attended total</small></div>
        </div>`;
      }
      const plHTML = () =>
        `<section class="sec"><div class="wrap" style="max-width:420px;text-align:center"><div class="lg" style="width:56px;height:56px;font-size:2rem;margin:0 auto 1rem">f</div><div class="card auth"><h2>Redirecting to sign in…</h2><p class="mute">All accounts sign in through the main Fairytale Nails login page.</p><p><a class="btn" style="width:100%" href="${FN.portalUrl("login")}">Go to login page</a></p></div></div></section>`;
      async function doSignOut() {
        try {
          if (unwatch) unwatch(); unwatch = null;
          await FN.signOut();
        } catch (e) { /* always continue redirect */ }
        OW = 0; OWNP = null; LAST_MOD = ""; DB.appts = [];
        if (window.Loader) Loader.begin("Signing you out…");
        location.replace(FN.portalUrl("login"));
      }
      const PG = () => ({
        dash: odash,
        daily: odaily,
        queue: oqueue,
        appts: oappts,
        walkins: owalkins,
        appr: () => apprHTML(),
        pay: () => pckHTML(),
        resched: () => rsqHTML(),
        cust: ocust,
        tx: otx,
        rep: orep,
        hs: ohs,
        gal: ogal,
        team: oteam,
        set: oset,
        comm: ocomm,
        bk: obk,
      });
      /* ---------- Gallery & Photos: what the owner sets here is exactly what customers see on the Gallery page ---------- */
      let GAL = [], GALERR = "";
      async function loadGal() {
        try { GAL = await FN.loadGallery(); GALERR = ""; }
        catch (e) { GAL = []; GALERR = e.message || "The gallery is not set up yet."; }
      }
      function ogal() {
        if (GALERR) return `<div class="card"><h3>The gallery isn't set up yet</h3><p class="mute">Run <b>database_gallery.sql</b> once in the Supabase SQL Editor, then reload this page.</p><small>${esc(GALERR)}</small></div>`;
        const visCnt = GAL.filter((g) => g.active).length;
        const cards = GAL.map((g, i) => `<div class="gcard${g.active ? "" : " is-hidden"}">
          <div class="gimg">
            <img src="${esc(g.url)}" alt="${esc(g.title)}" style="object-position:center ${g.focus}">
            <div class="gimg-top">
              <span class="gbadge-idx">#${i + 1}</span>
              <span class="gbadge-st ${g.active ? "on" : "off"}">${g.active ? "Visible" : "Hidden"}</span>
            </div>
            <button type="button" class="gimg-chg" onclick="galImgM(${g.id})">${ic("image")} Change image</button>
          </div>
          <div class="gbody">
            <input class="gtitle" value="${esc(g.title)}" maxlength="60" aria-label="Photo title" placeholder="Photo title" onchange="galSet(${g.id},{title:this.value.trim()||'Untitled'})">
            <div class="gfoot">
              <select class="gfocus" aria-label="Which part of the photo stays visible" onchange="galSet(${g.id},{focus:this.value})">${["top", "center", "bottom"].map((f) => `<option value="${f}" ${g.focus === f ? "selected" : ""}>Focus: ${f}</option>`).join("")}</select>
              <div class="gacts">
                <button type="button" class="btn w sm" ${i ? "" : "disabled"} onclick="galMove(${g.id},-1)" title="Move left" aria-label="Move earlier">${ic("chevron-left")}</button>
                <button type="button" class="btn w sm" ${i < GAL.length - 1 ? "" : "disabled"} onclick="galMove(${g.id},1)" title="Move right" aria-label="Move later">${ic("chevron-right")}</button>
                <button type="button" class="btn w sm" onclick="galSet(${g.id},{active:${!g.active}})">${g.active ? "Hide" : "Show"}</button>
              </div>
            </div>
          </div>
        </div>`).join("");
        return `<div class="gal-head"><div class="gal-head-l"><h3>Gallery photos <span class="gal-meta"><span class="pill completed">${visCnt} visible</span>${GAL.length - visCnt ? `<span class="pill pending">${GAL.length - visCnt} hidden</span>` : ""}</span></h3><p>These photos appear on the customer Gallery page in order. Click <b>Change image</b> on any card to swap or remove a picture, or adjust <b>Focus</b> to choose the crop area.</p></div><button class="btn" onclick="galAddM()">+ Add photo</button></div><div class="ggrid">${cards || '<div class="card"><p class="mute" style="margin:0">No photos yet. Click <b>+ Add photo</b> to upload your first nail photo.</p></div>'}</div>`;
      }
      function galImgM(id) {
        const g = GAL.find((x) => x.id === id);
        if (!g) return;
        modal(`<h3>Change image · ${esc(g.title)}</h3>
        <div class="gal-prev"><img src="${esc(g.url)}" alt="${esc(g.title)}" style="object-position:center ${g.focus}"></div>
        <div class="gal-choices">
          <label class="gal-choice">
            <b>Change picture</b>
            <small>Upload a new JPG, PNG or WebP</small>
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onchange="galReplace(${g.id},this)">
          </label>
          <button type="button" class="gal-choice danger" onclick="galDel(${g.id})">
            <b>Remove picture</b>
            <small>Delete this photo from gallery</small>
          </button>
        </div>
        ${MF('<button class="btn w" onclick="modal()">Cancel</button>')}`);
      }
      const galDo = async (fn, msg) => { try { await fn(); if (msg) toast(msg); await loadGal(); } catch (e) { fail(e); } render(); };
      const galSet = (id, patch) => galDo(() => FN.updateGalleryItem(id, patch)),
        galMove = (id, d) => galDo(() => FN.moveGalleryItem(id, d)),
        galReplace = (id, inp) => { const f = inp.files[0]; if (f) { modal(); galDo(() => FN.replaceGalleryPhoto(id, f), "Picture updated"); } },
        galDel = (id) => modal(`<h3>Remove this picture?</h3><p class="mute">It will be permanently removed from the customer gallery. (Use <b>Hide</b> on the card if you only want to pause it.)</p>${MF(`<button class="btn" onclick="modal()">Keep picture</button><button class="btn danger" onclick="modal();galDo(()=>FN.deleteGalleryItem(${id}),'Picture removed')">Remove picture</button>`)}`),
        // Show the chosen file name in the drop box (the modal is not re-rendered, so update it in place).
        galPicked = (el) => { const z = el.closest(".dz"), f = el.files && el.files[0]; if (!z || !f) return; z.classList.add("has"); z.querySelector(".dz-t").innerHTML = `<b>${esc(f.name)}</b><small>Click or drop another file to replace it</small>`; z.querySelector(".dz-ic").innerHTML = ic("image"); },
        galAddM = () => modal(`<h3>Add a photo</h3>${fld("gt", "Title (shown on the photo)")}<label for="gf">Photo</label>${dropZone({ id: "gf", accept: "image/jpeg,image/png,image/webp", onchange: "galPicked(this)", title: "Drop a photo here or <u>browse</u>", hint: "JPG, PNG or WebP" })}<label>Focus</label><select id="gx"><option value="center">center</option><option value="top">top</option><option value="bottom">bottom</option></select><div id="ge"></div>${MF('<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="galAdd()">Add photo</button>')}`);
      async function galAdd() {
        const t = $("#gt").value.trim(), f = $("#gf").files[0];
        if (!t || !f) return ($("#ge").innerHTML = '<div class="msg">Add a title and choose a photo.</div>');
        try { await FN.addGalleryPhoto(f, t, $("#gx").value); modal(); toast("Photo added"); await loadGal(); render(); }
        catch (e) { $("#ge").innerHTML = `<div class="msg">${esc(e.message)}</div>`; }
      }
      function render() {
        const logo =
          '<span class="logo" onclick="go(\'dash\')"><img class="portal-logo-img" src="/img/logo.png" alt="Fairytale Nails — Nail Art Studio"></span>';
        const o = V === "owner";
        if (o ? !OW : !ST) {
          $("#app").innerHTML = plHTML();
          return;
        }
        const nm = o ? OWNR().name || OWNR().user : ST.name,
          nmEsc = esc(nm),
          init = esc(String(nm || "O").trim().split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase()),
          pg = (PG()[P] || PG().dash)();
        let lastGrp = "";
        const navHtml = NAVS[V].map(([k, l, g]) => {
          const hdr = g && g !== lastGrp ? `<span class="nav-grp">${g}</span>` : "";
          if (g) lastGrp = g;
          return `${hdr}<div class="nv ${P === k ? "on" : ""}" onclick="go('${k}')">${l}${navCount(k)}</div>`;
        }).join("");
        const titleRow = NAVS[V].find((x) => x[0] === P) || NAVS[V][0];
        const meAv = o && OWNR() && OWNR().avatar ? `<img src="${esc(OWNR().avatar)}" alt="${nmEsc}">` : init;
        const meRole = o ? "Salon Owner" : "Receptionist-manager";
        const meEmail = o && OWNR() && OWNR().email ? OWNR().email : "";
        const profMenu = `<div class="prof"><button type="button" class="prof-b" aria-haspopup="true" onclick="event.stopPropagation();this.parentNode.classList.toggle('open')"><span class="av">${meAv}</span><span class="prof-n">${nmEsc}</span>${ic("chevron-down")}</button><div class="prof-m" role="menu"><div class="prof-h"><b>${nmEsc}</b><small>${meRole}${meEmail ? " · " + esc(meEmail) : ""}</small></div><a role="menuitem" onclick="go('set')">Owner Settings</a><a role="menuitem" class="prof-out" onclick="doSignOut()">Sign out</a></div></div>`;
        const animCls = MOD_ANIM || (LAST_MOD && LAST_MOD !== P) ? " mod-in" : "";
        MOD_ANIM = false; LAST_MOD = P;
        $("#app").innerHTML =
          `<div class="shell"><aside class="noprint">${logo}<button class="mnav" aria-label="Menu" onclick="this.closest('aside').classList.toggle('open')">${ic("menu")} Menu</button><div class="portal-badge"><span class="pb-ic">✦</span><div><b>${o ? "OWNER" : "STAFF"} PORTAL</b><small>${o ? "Management &amp; Analytics" : "Front Desk &amp; Floor"}</small></div></div>${navHtml}</aside><section><div class="bar noprint"><div><div class="bar-title"><span class="ttl" style="font-size:1.4rem">${titleRow[1]}</span><span class="bar-portal">✦ ${o ? "OWNER" : "STAFF"} PORTAL</span></div><small>${new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</small></div>${profMenu}</div><div class="pad${animCls}">${pg}</div></section></div>`;
      }
      if (!window.__ownerProfBound) {
        window.__ownerProfBound = true;
        document.addEventListener("click", () => document.querySelectorAll(".prof.open").forEach((x) => x.classList.remove("open")));
      }

      /* ================= Supabase data layer ================= */
      let FIN = null, FINK = "", unwatch = null;
      const manila = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
      function mapAppt(r, names) {
        const p = Object.fromEntries(manila.formatToParts(new Date(r.start_at)).map((x) => [x.type, x.value])),
          dur = Math.round((new Date(r.end_at) - new Date(r.start_at)) / 6e4),
          it = r.appointment_items || [],
          sale = Array.isArray(r.sales) ? r.sales[0] : r.sales,
          lines = sale ? (sale.sale_items || []).map((l) => ({ n: l.name, p: +l.unit_price * l.quantity, u: +l.unit_price, tech: l.technician_id, rate: +l.commission_rate, sid: l.service_id })) : [],
          paid = (r.payments || []).filter((x) => x.status === "paid"),
          lo = it.reduce((t, i) => t + +i.unit_price, 0);
        return {
          id: r.id, customerId: r.customer_id || null, code: r.code, name: r.customer_name, phone: r.customer_phone || "", email: r.customer_email,
          items: (lines.length ? lines.map((l) => l.sid) : it.map((i) => i.service_id)).filter((x) => x != null),
          rawItems: it.map((i) => ({ service_id: i.service_id, name: i.name, unit_price: +i.unit_price || 0 })),
          svc: (lines.length ? lines.map((l) => l.n) : it.map((i) => i.name)).join(", "),
          date: `${p.year}-${p.month}-${p.day}`, start: +p.hour * 60 + +p.minute, dur,
          booked: r.created_at ? (() => { const q = Object.fromEntries(manila.formatToParts(new Date(r.created_at)).map((x) => [x.type, x.value])); return `${q.year}-${q.month}-${q.day}`; })() : "",
          price: lo, sub: sale ? +sale.subtotal : undefined, total: sale ? +sale.total : undefined,
          status: r.status === "held" ? "pending" : r.status, staff: r.technician_id || 0, station: r.station_id || 0,
          lines, rno: sale ? sale.receipt_no : "", saleId: sale ? sale.id : null, saleStatus: sale ? sale.status : "",
          saleBalance: sale ? +sale.balance_due : 0, saleDeposit: sale ? +sale.deposit_applied : 0,
          saleDiscType: sale ? sale.discount_type : "", saleDiscReason: sale ? sale.discount_reason : "",
          paidAt: sale ? sale.paid_at || sale.created_at || "" : "",
          method: [...new Set(paid.map((x) => x.method))].join(", "), by: sale && names[sale.created_by] ? names[sale.created_by] : "",
          pays: r.payments || [], notes: r.notes || "", refs: (r.appointment_references || []).map((x) => x.storage_path).filter(Boolean), hist: [], walkin: r.is_walkin, bookMethod: r.book_method || (r.is_walkin ? "walkin" : "online"), depReq: +r.deposit_required || 0, byStaff: !!(r.created_by && r.created_by !== r.customer_id),
        };
      }
      function mapWalkSale(s, names) {
        const ts = s.paid_at || s.created_at,
          p = Object.fromEntries(manila.formatToParts(new Date(ts)).map((x) => [x.type, x.value])),
          lines = (s.sale_items || []).map((l) => ({ n: l.name, p: +l.unit_price * l.quantity, tech: l.technician_id, rate: +l.commission_rate, sid: l.service_id })),
          paid = (s.payments || []).filter((x) => x.status === "paid");
        return {
          id: s.id, code: s.receipt_no || "WALK-IN", name: s.customer_name || "Walk-in", phone: "", email: "",
          items: lines.map((l) => l.sid).filter((x) => x != null),
          svc: lines.map((l) => l.n).join(", "),
          date: `${p.year}-${p.month}-${p.day}`, start: +p.hour * 60 + +p.minute, dur: 0,
          booked: `${p.year}-${p.month}-${p.day}`,
          price: +s.subtotal, sub: +s.subtotal, total: +s.total,
          status: s.status === "paid" ? "completed" : s.status, staff: lines[0] ? lines[0].tech || 0 : 0, station: 0,
          lines, rno: s.receipt_no || "", saleId: s.id, saleStatus: s.status,
          paidAt: ts || "",
          method: [...new Set(paid.map((x) => x.method))].join(", "), by: names[s.created_by] || "",
          pays: s.payments || [], hist: [], walkin: true, standalone: true,
        };
      }
      async function loadAppts(quiet) {
        const api = quiet ? FN.raw || FN : FN;
        await Promise.all([
          (FN.raw || FN).autoMarkNoshows().catch(() => 0),
          (FN.raw || FN).sendDueReminders().catch(() => 0),
        ]);
        const from = dAgo(365), to = fmt(new Date(Date.now() + 90 * 864e5));
        const [rows, walks, closings, reviews, payouts] = await Promise.all([
          api.ownerAppointments(from, to),
          api.ownerWalkinSales(from, to).catch(() => []),
          api.listShiftClosings(90).catch(() => []),
          api.listReviews(100).catch(() => []),
          api.listCommissionPayouts(120).catch(() => []),
        ]);
        const ids = [...new Set([
          ...rows.map((r) => (Array.isArray(r.sales) ? r.sales[0] : r.sales)).filter(Boolean).map((x) => x.created_by),
          ...walks.map((s) => s.created_by),
          ...closings.map((c) => c.closed_by),
        ].filter(Boolean))];
        const names = await api.profileNames(ids);
        DB.appts = rows.map((r) => mapAppt(r, names));
        DB.walkSales = walks.map((s) => mapWalkSale(s, names));
        DB.closings = closings.map((c) => ({ ...c, by: names[c.closed_by] || "" }));
        DB.reviews = reviews || [];
        DB.payouts = payouts || [];
      }
      async function loadStaff() {
        DB.staff = (await FN.listStaff()).map((x) => ({ id: x.user_id, name: x.full_name || x.email, user: x.email, on: x.active ? 1 : 0 }));
      }
      async function loadCatalogData() {
        const c = await FN.loadCatalog();
        GR.splice(0, GR.length, ...c.GR);
        Object.keys(GN).forEach((k) => delete GN[k]);
        Object.assign(GN, c.GN);
        DB.SV = c.SV; DB.CATS = c.raw.cats;
        DB.STN = (c.raw.stations || []).map((s) => ({ id: s.id, n: s.name || "Station " + s.id }));
        TE.splice(0, TE.length, ...c.raw.techs.map((t) => ({ id: t.id, n: t.name, sp: t.specialty, off: t.day_off, rate: +t.commission_rate, on: t.active })));
        DB.hours = c.hours; DB.openDays = c.openDays; DB.off = c.off; DB.dep = +c.depositAmount || 200; DB.pay = c.pay || {}; DB.contact = c.contact || {};
        DB.noshowGrace = c.raw && c.raw.settings && c.raw.settings.noshow_grace_minutes != null ? +c.raw.settings.noshow_grace_minutes : 15;
        tab = GR[0];
      }
      async function afterLogin() {
        const p = await FN.myProfile();
        OWNP = {
          id: p.id,
          name: p.full_name || p.username || p.email,
          full_name: p.full_name || "",
          user: p.username || p.email,
          username: p.username || "",
          email: p.email || "",
          phone: p.phone || "",
          avatar: p.avatar_path && FN.avatarUrl ? FN.avatarUrl(p.avatar_path) : "",
        };
        OW = 1;
        await Promise.all([loadCatalogData(), loadAppts(), loadStaff(), loadGal(), countsLoad()]);
        if (unwatch) unwatch();
        unwatch = FN.watchOwnerBoard(async (table) => {
          const jobs = [loadAppts(true), countsLoad()];
          if (["services", "technicians", "business_settings", "days_off"].includes(table)) jobs.push(loadCatalogData());
          if (table === "gallery_images") jobs.push(loadGal());
          await Promise.all(jobs); // background refresh: no loading screen
          FINK = "";
          if (typeof pbRefreshSlots === "function") pbRefreshSlots(); // freed / taken times show up in an open phone-booking form
          if (P === "rep") { try { const k = RG.f + "|" + RG.t; FIN = await (FN.raw || FN).dashboard(RG.f, RG.t); FINK = k; } catch (e) {} }
          if (OW && !$("#md").innerHTML && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) render();
        });
        if (window.FN_SYNC && !window.__ownerSyncBound) {
          window.__ownerSyncBound = true;
          FN_SYNC.on(async (msg) => {
            if (!OW) return;
            if (msg.topic === "tech_status") { if (!$("#md").innerHTML) render(); return; }
            if (msg.topic === "catalog") await loadCatalogData().catch(() => {});
            else await Promise.all([loadAppts(true), countsLoad()]).catch(() => {});
            FINK = "";
            if (OW && !$("#md").innerHTML && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) render();
          });
        }
      }
      // New receipts, reschedule requests, and auto no-shows also update without a refresh, even if live updates are off.
      setInterval(async () => {
        if (!OW) return;
        const ns = await (FN.raw || FN).autoMarkNoshows().catch(() => 0);
        const chg = await countsLoad();
        if (ns > 0) await loadAppts(true);
        if ((chg || ns > 0) && !$("#md").innerHTML && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) render();
      }, 60000);
      async function boot() {
        $("#app").innerHTML = ""; // the loading screen is already covering the page
        const rec = await (FN.raw || FN).recoveryFromUrl().catch(() => "expired");
        if (rec) { render(); window.Loader && Loader.endInitial(); return pwrStart(rec, boot); }
        try {
          const u = await FN.currentUser();
          if (!u) { location.replace(FN.portalUrl("login")); return; }
          if (!(await FN.requirePortalRole("owner"))) {
            const dest = await FN.myHomePortal().catch(() => null);
            location.replace(FN.portalUrl(dest === "staff" ? "staff" : "customer"));
            return;
          }
          await afterLogin();
        } catch (e) {
          console.error(e);
          $("#app").innerHTML = '<p style="text-align:center;padding:5rem 1rem">Could not reach the salon system. <a class="pr" style="cursor:pointer" onclick="boot()">Try again</a></p>';
          window.Loader && Loader.endInitial();
          return;
        }
        render();
        window.Loader && Loader.endInitial(); // reveal only after the first screen is fully rendered
      }
      async function loadFin() {
        const k = RG.f + "|" + RG.t;
        try { const d = await FN.dashboard(RG.f, RG.t); if (FINK === k) FIN = d; } catch (e) { if (FINK === k) FIN = { error: e.message }; }
        if (FINK === k && P === "rep" && !$("#md").innerHTML) render();
      }
      function finReload() { FINK = ""; render(); }
      function finCard() {
        const k = RG.f + "|" + RG.t;
        if (FINK !== k) { FINK = k; FIN = null; loadFin(); }
        if (!FIN) return '<div class="card" style="margin-bottom:1rem"><small>Loading financial summary...</small></div>';
        if (FIN.error) return `<div class="card" style="margin-bottom:1rem"><div class="msg">${esc(FIN.error)}</div></div>`;
        const net = +FIN.deposits_received + +FIN.balance_payments,
          box = (l, v, n) => `<div class="card stat"><small>${l}</small><b>${php(v)}</b>${n ? `<small>${n}</small>` : ""}</div>`;
        const buckets = { "Cash": 0, "GCash (online)": 0, "GCash (counter)": 0 };
        Object.entries(FIN.by_method || {}).forEach(([m, v]) => {
          const k = String(m || "").toLowerCase();
          if (k === "cash") buckets["Cash"] += +v || 0;
          else if (k === "gcash" || k === "test_gcash") buckets["GCash (online)"] += +v || 0;
          else if (k === "gcash_counter") buckets["GCash (counter)"] += +v || 0;
        });
        const meth = Object.entries(buckets).filter(([, v]) => v > 0).map(([lbl, v]) => `<div class="row"><span>${esc(lbl)}</span><b>${php(v)}</b></div>`).join("") || '<small>No payments in this range.</small>';
        return `<div class="stats" style="margin-bottom:1rem">${box("Total cash & GCash collected", net, "deposits + balances (incl. upcoming & forfeited)")}${box("Completed sales revenue", FIN.sales_total, FIN.completed_sales + " completed paid sales")}${box("Deposits received", FIN.deposits_received, "online GCash deposits")}${box("Balance payments", FIN.balance_payments, "counter checkout collections")}${box("Outstanding balances", FIN.outstanding_balance, "unpaid open invoices")}${box("Forfeited deposits", FIN.forfeited_deposits, "cancelled / no-show")}</div><div class="card" style="margin-bottom:1rem"><b>Payments by method</b>${meth}</div>`;
      }
      FNready.then(boot);
    

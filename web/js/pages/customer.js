      const $ = (q) => document.querySelector(q),
        php = (n) => "₱" + Math.round(n).toLocaleString(),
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
      // "2 hrs 52 mins" instead of "2.86 hrs".
      const durT = (m) => {
        const h = Math.floor(m / 60), r = Math.round(m % 60);
        return h ? h + (h === 1 ? " hr" : " hrs") + (r ? " " + r + " mins" : "") : r + " mins";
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
      // Service pictures come from service-photos.js, shared with the Owner Portal so both show the same picture
      // (owner-uploaded image_url wins, otherwise a matching studio photo).
      const svImg = (s) => {
        return (window.svPictureFor && window.svPictureFor(s)) || svgArt(s);
      };
      function togglePassword(id, button) {
        const input = document.getElementById(id);
        if (!input) return;
        input.type = input.type === "password" ? "text" : "password";
        if (button) button.textContent = input.type === "password" ? "Show" : "Hide";
      }

      /* ================= validation helpers (shared by sign-up, booking and account) ================= */
      const PH_RE = /^09\d{9}$/, // Philippine mobile: exactly 11 digits, starts with 09
        NAME_RE = /^[\p{L}][\p{L} .'-]{1,59}$/u,
        USER_RE = /^[A-Za-z0-9._]{3,20}$/,
        EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/,
        fmtPhone = (p) => (PH_RE.test(p || "") ? p.slice(0, 4) + " " + p.slice(4, 7) + " " + p.slice(7) : p || "");
      const hint = (id, text, cls = "") => {
        const h = document.getElementById(id + "_h");
        if (h) { h.className = "fhint " + cls; h.textContent = text; }
        const i = document.getElementById(id);
        if (i) i.classList.toggle("bad", cls === "err");
      };
      const shake = (id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove("shake"); requestAnimationFrame(() => el.classList.add("shake"));
      };
      // Numbers-only inputs (mobile number, ZIP). Letters/symbols are blocked as you type AND stripped from pastes.
      const numFld = (id, l, v, max, ph, help) =>
        `<label for="${id}">${l}</label><div class="numwrap"><input id="${id}" type="text" inputmode="numeric" autocomplete="${max === 11 ? "tel-national" : "postal-code"}" maxlength="${max}" placeholder="${ph}" value="${esc(v)}" data-max="${max}" onkeydown="numKey(event)" oninput="numInput(this)"><small class="cnt" id="${id}_c">${String(v || "").length}/${max}</small></div><small class="fhint" id="${id}_h">${help}</small>`;
      const phoneFld = (id, l, v) => numFld(id, l, v, 11, "09XXXXXXXXX", "11 digits, starts with 09. Numbers only.");
      function numKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return; // allow shortcuts, arrows, backspace, tab
        if (!/\d/.test(e.key)) { e.preventDefault(); hint(e.target.id, "Numbers only. Letters and special characters are not allowed.", "err"); shake(e.target.id); }
      }
      function numInput(el) {
        const max = +el.dataset.max, raw = el.value, v = raw.replace(/\D/g, "").slice(0, max);
        if (raw !== v) el.value = v;
        const c = document.getElementById(el.id + "_c");
        if (c) { c.textContent = v.length + "/" + max; c.classList.toggle("full", v.length === max); }
        if (/\D/.test(raw)) { hint(el.id, "Numbers only. Letters and special characters were removed.", "err"); shake(el.id); return; }
        if (max === 11) {
          if (!v) hint(el.id, "11 digits, starts with 09. Numbers only.");
          else if (!/^0(9\d*)?$/.test(v.slice(0, 2))) hint(el.id, "Mobile numbers start with 09.", "err");
          else if (v.length < 11) hint(el.id, 11 - v.length + " more digit" + (v.length === 10 ? "" : "s") + " to go.");
          else hint(el.id, "✓ Valid mobile number", "good");
        } else {
          hint(el.id, v.length === max ? "✓" : "4-digit ZIP code", v.length === max ? "good" : "");
        }
      }

      // Password rules for new accounts.
      const PWR = [
        ["At least 8 characters", (p) => p.length >= 8],
        ["One uppercase letter (A-Z)", (p) => /[A-Z]/.test(p)],
        ["One lowercase letter (a-z)", (p) => /[a-z]/.test(p)],
        ["One number (0-9)", (p) => /\d/.test(p)],
        ["One special character (! @ # $ % & * ? ...)", (p) => /[^A-Za-z0-9\s]/.test(p)],
        ["No spaces", (p) => p.length > 0 && !/\s/.test(p)],
        ["Does not contain your name or email", (p, ctx) => p.length > 0 && !ctx.some((w) => w.length >= 3 && p.toLowerCase().includes(w))],
      ];
      const pwCtx = () => {
        const n = ($("#su_n") || {}).value || "", e = ($("#su_e") || {}).value || "";
        return [...n.toLowerCase().split(/\s+/), e.toLowerCase().split("@")[0]].filter(Boolean);
      };
      const pwResults = (p) => PWR.map(([t, f]) => [t, f(p, pwCtx())]);
      function pwCheck() {
        const p = ($("#su_w") || {}).value || "", p2 = ($("#su_w2") || {}).value || "", R = pwResults(p),
          passed = R.filter((r) => r[1]).length, score = p ? Math.min(4, Math.floor((passed / R.length) * 3 + (p.length >= 12 ? 1 : 0))) : 0,
          L = ["", "Weak", "Fair", "Good", "Strong"];
        const list = $("#pwl");
        if (list) list.innerHTML = R.map(([t, ok]) => `<li class="${ok ? "ok" : ""}">${ok ? "✓" : "•"} ${t}</li>`).join("");
        const m = $("#pwm");
        if (m) { m.dataset.s = passed === R.length ? Math.max(3, score) : Math.min(score, 2); m.querySelector("b").textContent = p ? L[m.dataset.s] : ""; }
        if ($("#su_w2_h")) {
          if (!p2) hint("su_w2", "Type the same password again.");
          else hint("su_w2", p2 === p ? "✓ Passwords match" : "Passwords do not match yet.", p2 === p ? "good" : "err");
        }
      }

      // Address: stored in profiles.address as "Street, Brgy. X, City, Province, 1234" and split back into fields.
      const PROVINCES = "Metro Manila,Abra,Agusan del Norte,Agusan del Sur,Aklan,Albay,Antique,Apayao,Aurora,Basilan,Bataan,Batanes,Batangas,Benguet,Biliran,Bohol,Bukidnon,Bulacan,Cagayan,Camarines Norte,Camarines Sur,Camiguin,Capiz,Catanduanes,Cavite,Cebu,Cotabato,Davao de Oro,Davao del Norte,Davao del Sur,Davao Occidental,Davao Oriental,Dinagat Islands,Eastern Samar,Guimaras,Ifugao,Ilocos Norte,Ilocos Sur,Iloilo,Isabela,Kalinga,La Union,Laguna,Lanao del Norte,Lanao del Sur,Leyte,Maguindanao del Norte,Maguindanao del Sur,Marinduque,Masbate,Misamis Occidental,Misamis Oriental,Mountain Province,Negros Occidental,Negros Oriental,Northern Samar,Nueva Ecija,Nueva Vizcaya,Occidental Mindoro,Oriental Mindoro,Palawan,Pampanga,Pangasinan,Quezon,Quirino,Rizal,Romblon,Samar,Sarangani,Siquijor,Sorsogon,South Cotabato,Southern Leyte,Sultan Kudarat,Sulu,Surigao del Norte,Surigao del Sur,Tarlac,Tawi-Tawi,Zambales,Zamboanga del Norte,Zamboanga del Sur,Zamboanga Sibugay".split(","),
        NCR = "Quezon City,Manila,Caloocan,Las Piñas,Makati,Malabon,Mandaluyong,Marikina,Muntinlupa,Navotas,Parañaque,Pasay,Pasig,Pateros,San Juan,Taguig,Valenzuela".split(",");
      const parseAddr = (s) => {
        s = (s || "").trim();
        const parts = s.split(",").map((x) => x.trim());
        if (parts.length >= 5 && /^\d{4}$/.test(parts[parts.length - 1])) {
          const zip = parts.pop(), prov = parts.pop(), city = parts.pop(), brgy = parts.pop().replace(/^(brgy\.?|barangay)\s*/i, "");
          return { street: parts.join(", "), brgy, city, prov, zip };
        }
        return { street: s, brgy: "", city: "", prov: "", zip: "" };
      };
      const fmtAddr = (a) => (a.street || a.brgy || a.city || a.prov || a.zip ? `${a.street}, Brgy. ${a.brgy}, ${a.city}, ${a.prov}, ${a.zip}` : "");
      const ADDR_CHECK = {
        street: (v) => (/^(?=.*\p{L})[\p{L}\d .,'#/()-]{5,120}$/u.test(v) ? "" : "Enter your house/unit number and street (at least 5 characters)."),
        brgy: (v) => (/^(?=.*[\p{L}\d])[\p{L}\d .'-]{1,60}$/u.test(v) ? "" : "Enter your barangay (letters and numbers only)."),
        city: (v) => (/^[\p{L}][\p{L} .'-]{2,59}$/u.test(v) ? "" : "Enter your city or municipality (letters only)."),
        prov: (v) => (/^[\p{L}][\p{L} .'-]{2,59}$/u.test(v) ? "" : "Enter your province (letters only)."),
        zip: (v) => (/^\d{4}$/.test(v) ? "" : "ZIP codes are exactly 4 numbers."),
      };

      // Confirmation dialog helper: every important action asks first.
      const ask = (title, body, yesLabel, yesCall, noLabel = "Cancel") =>
        modal(`<div class="dlg"><h3>${title}</h3>${body}${MF(`<button class="btn w" onclick="modal()">${noLabel}</button><button class="btn" id="dlg_yes" onclick="${yesCall}">${yesLabel}</button>`)}</div>`);
      const tick = '<svg class="tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg>';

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
      
      // In-memory view of server data (hydrated by boot()). Nothing is persisted in localStorage.
      let DB = {
        SV, TE: TE0, hours: { o: 600, c: 1110, ls: 720, le: 780 }, openDays: [1, 2, 3, 4, 5, 6],
        owner: null, sms: [], off: [], appts: [], q: [], users: [], staff: [], backup: null,
        deposit: 250, test: true, hold: 15, pay: {},
        contact: { address: "16 Holy Spirit Drive, Don Antonio, Quezon City", phone: "", email: "", facebook: "https://www.facebook.com/fairytalenailsph", instagram: "fairytalenails" },
      };
      const TE = DB.TE;
      const save = () => {};
      
      
      
      function sms(a, type, msg) {
        DB.sms = DB.sms || [];
        DB.sms.push({ t: Date.now(), to: a.phone, code: a.code, type, msg });
        if (DB.sms.length > 200) DB.sms.splice(0, DB.sms.length - 200);
        save();
      }
      const SVA = () => DB.SV.filter((s) => s.on !== false),
        DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      // The built-in hours are only a fallback; the banner and footer wait for the salon settings so they never show the wrong days.
      let HOURS_LIVE = false;
      const hoursLine = () => (HOURS_LIVE ? `Open ${openTxt()}, ${m2t(DB.hours.o)} to ${m2t(DB.hours.c)}` : "");
      const openTxt = () => {
        const d = [...new Set(DB.openDays)].sort((a, b) => a - b),
          r = [];
        if (d.length === 7) return "every day";
        d.forEach((x) => {
          const l = r[r.length - 1];
          if (l && l[1] === x - 1) l[1] = x;
          else r.push([x, x]);
        });
        return (
          r
            .map(([a, b]) =>
              a === b
                ? DN[a]
                : b === a + 1
                  ? DN[a] + " and " + DN[b]
                  : DN[a] + " to " + DN[b],
            )
            .join(", ") || "by appointment"
        );
      };
      
      
      const sess = () => null;

      
      let V = "customer",
        P = "home",
        U = null,
        ST = null,
        B = { step: 0 },
        tab = GR[0],
        MT = "Upcoming",
        F = { q: "", s: "", k: "time", c: "" };
      V = "customer";
      P = "home";
      /* ---------- page addresses (TC-20): every screen has its own #/… link, so Refresh, Back and shared links keep your place ---------- */
      const ROUTES = { home: "", services: "services", gallery: "gallery", about: "about", privacy: "privacy", terms: "terms", login: "login", signup: "signup", forgot: "forgot-password", reset: "reset-password", book: "book", mine: "appointments", acct: "account" };
      const PAGE_OF = { ...Object.fromEntries(Object.entries(ROUTES).map(([k, v]) => [v, k])), home: "home", mine: "mine", acct: "acct", forgot: "forgot" }; // older #mine / #acct links still work
      const STEPS = ["svc", "time", "tech", "review", "confirm"]; // booking steps, same order as bord()
      const DRAFT_KEY = "ft_booking_draft";
      let ROUTE_NOW = null, WANT = null, LOGIN_NEXT = null, ROUTE_REPLACE = false;
      // Reads an address like "#/book/time" or "#/bookings/FN-1234567/pay" into the page state. False for unknown links.
      function applyRoute(hash) {
        const h = String(hash || "").replace(/^#\/?/, "");
        if (/access_token=|error_description=|type=recovery/.test(h)) return false; // sign-in links are read by boot()
        const [a = "", b = "", c = ""] = h.split("/").map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });
        if (a === "bookings" && b && (c === "pay" || c === "reschedule")) { P = c === "pay" ? "book" : "mine"; WANT = { kind: c, code: b }; return true; }
        const p = PAGE_OF[a];
        if (!p) return false;
        P = p;
        if (p === "book") B.step = Math.max(0, STEPS.indexOf(b));
        return true;
      }
      try { const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null"); if (d && d.sel) B = { ...d, step: 0 }; } catch (e) { /* no saved booking */ }
      applyRoute(location.hash);
      const te = (id) => (TE.find((x) => x.id === id) || { n: "Unassigned" }).n,
        LB = {
          pending: "Awaiting payment",
          verifying: "Waiting for confirmation",
          expired: "Expired",
          confirmed: "Confirmed",
          waiting: "Waiting",
          service: "In service",
          completed: "Completed",
          cancelled: "Cancelled",
          noshow: "No-show",
          voided: "Voided",
        };
      const pill = (s) => `<span class="pill ${s}">${LB[s]}</span>`;
      const modal = (h) => {
        document.body.classList.remove("rcp");
        $("#md").innerHTML = h
          ? `<div class="mb" onclick="if(event.target===this)modal()"><div class="mc">${h}</div></div>`
          : "";
      };
      const MF = (c) =>
        `<p class="row" style="justify-content:flex-end;margin-bottom:0">${c}</p>`;
      // Set while the live catalog is still loading behind an already-visible public page (see boot()).
      const QUICK = ["home", "gallery", "about"];
      let BOOTED = false, BOOT_P = null, MOD_ANIM = false, LAST_MOD = "";
      function go(p) {
        if (!BOOTED && BOOT_P && !QUICK.includes(p)) { // this page needs live data: wait for it behind the loading screen
          const w = BOOT_P;
          (window.Loader ? Loader.run("Gathering services & prices…", () => w) : w).then(() => (BOOTED ? go(p) : ((P = p), boot())));
          return;
        }
        if (p === "login" && U) p = "mine";
        MOD_ANIM = p !== P;
        P = p;
        PAY = null; RSC = null; // leaving the payment or reschedule screen
        if (!["login", "signup", "forgot"].includes(p)) WANT = null;
        if (p === "book" && B.done) B = { step: 0 };
        render();
        scrollTo(0, 0);
        if (p === "gallery") refreshGallery();
      }
      const prs = (s) =>
          s.px ? php(s.p) + " to " + php(s.px) : s.p ? php(s.p) : "FREE",
        dus = (s) =>
          (s.dx ? durT(s.d) + " to " + durT(s.dx) : durT(s.d)) +
          (s.x ? " · " + s.x : "");
      const fld = (id, l, t = "text", v = "") =>
        `<label>${l}</label><input id="${id}" type="${t}" value="${esc(v)}">`;
      const IMG = {
        florals:
          "img/florals.jpg",
        dark: "img/dark.jpg",
        lace: "img/lace.jpg",
        emerald:
          "img/emerald.jpg",
        blue: "img/blue.jpg",
        fruit:
          "img/fruit.jpg",
        star: "img/star.jpg",
      };
      // Newer studio photos (Dec 2026). Every key has a .jpg and a smaller .webp in img/.
      const NEWPICS = [["mauve", "Mauve chrome"], ["seashell", "Seashell & pearls"], ["berry", "Berry chrome"], ["wine", "Wine marble & leaf"], ["goldflake", "Gold flake glitter"], ["candy", "Candy cane art"], ["cobalt", "Cobalt chrome"], ["french", "Classic French"], ["ombre", "Soft ombre"], ["milky", "Milky glazed"], ["hearts", "Tiny hearts"], ["holiday", "Holiday mix"]];
      NEWPICS.forEach(([k]) => (IMG[k] = `img/${k}.jpg`));
      // Photos come from the owner portal (FN.loadGallery). If that is unavailable, the bundled defaults keep the page working.
      const GAL_DEFAULT = [...NEWPICS, ["florals", "3D florals"], ["dark", "Dark embellished"], ["lace", "Lace & florals"], ["emerald", "Emerald & gold"], ["blue", "Deep blue"], ["fruit", "Fruit salad"], ["star", "Star nails"]]
        .map(([k, title]) => ({ url: IMG[k], title, focus: "center" }));
      let GAL = null;
      // Home-page collage keeps using the bundled photos directly.
      let phN = 0; // the first hero photos are the largest thing on screen: load them first, as small WebP files
      const ph = (k, l, c) =>
        `<div class="ph ${c}"><picture><source srcset="img/${k}.webp" type="image/webp"><img src="${IMG[k]}" alt="${l} nail art" width="271" height="${c === "t1" ? 320 : 230}" ${phN++ < 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture><span>${ic("camera")} ${l}</span></div>`;
      const TILE = ["a", "b", "a", "b", "c", "c", "c"]; // staggered tile shapes; any photo is cropped to fit its tile
      const galTile = (g, i) =>
        `<div class="ph ${TILE[i % TILE.length]}"><img src="${esc(g.url)}" alt="${esc(g.title)} nail art" loading="lazy" style="object-position:center ${g.focus || "center"}"><span>${ic("camera")} ${esc(g.title)}</span></div>`;
      // The home page already shows four photos up top, so its gallery strip skips those (TC-21).
      const HERO = ["florals", "lace", "dark", "emerald"].map((k) => IMG[k]);
      const galTiles = (home) => {
        const list = (GAL || GAL_DEFAULT).filter((g) => !home || !HERO.includes(g.url));
        return list.length ? list.map(galTile).join("") : '<p class="mute" style="grid-column:1/-1">New photos are coming soon.</p>';
      };
      async function refreshGallery() { // pick up photo changes made in the owner portal
        try { GAL = await FN.loadGallery(); if (P === "gallery" && !$("#md").innerHTML) render(); } catch (e) { /* keep what we have */ }
      }
      const gallery = (home) =>
        `<section class="sec" style="padding-bottom:1rem"><div class="wrap"><small style="letter-spacing:.14em;border-bottom:1px solid var(--ink)">GALLERY</small><h2 style="margin-top:.6rem">Recent nail art</h2><p class="mute" style="max-width:32rem;margin:0 0 1.4rem">Cat-eye, chrome, 3D florals, fruit sets and more, all hand-made, one set at a time.</p><div class="gal">${galTiles(home)}</div>${socialBtn()}</div></section>`;
      // Salon location and contact details, edited by the owner (TC-15, TC-21).
      const fbUrl = (f) => (/^https?:\/\//i.test(f) ? f : "https://www.facebook.com/" + String(f).replace(/^@/, ""));
      function contactHtml(cls = "") {
        const c = DB.contact || {}, L = [];
        if (c.address) L.push(`<a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent("Fairytale Nails Salon, " + c.address)}" target="_blank" rel="noopener">${ic("map-pin")} ${esc(c.address)}</a>`);
        if (c.phone) L.push(`<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${ic("phone")} ${esc(c.phone)}</a>`);
        if (c.email) L.push(`<a href="mailto:${esc(c.email)}">${ic("mail")} ${esc(c.email)}</a>`);
        if (c.instagram) L.push(`<a href="https://www.instagram.com/${encodeURIComponent(c.instagram)}/" target="_blank" rel="noopener">${ic("instagram")} @${esc(c.instagram)}</a>`);
        if (c.facebook) L.push(`<a href="${esc(fbUrl(c.facebook))}" target="_blank" rel="noopener">${ic("facebook")} Facebook</a>`);
        return L.length ? `<span class="contact ${cls}">${L.join("")}</span>` : "";
      }
      // Footer location: a live map of the salon plus a one-tap "Get directions" (the maps app routes from the
      // visitor's current GPS position). Uses the salon address from Settings, so it follows any address change.
      function locationHtml(cls = "") {
        const c = DB.contact || {}, q = "Fairytale Nails Salon, " + (c.address || "16 Holy Spirit Drive, Don Antonio, Quezon City"), e = encodeURIComponent(q);
        return `<div class="floc ${cls}"><div class="floc-map"><iframe title="Map showing Fairytale Nails Salon" src="https://maps.google.com/maps?q=${e}&amp;z=15&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div><div class="floc-t"><b>${ic("map-pin")} Find us</b><span>${esc(c.address || "16 Holy Spirit Drive, Don Antonio, Quezon City")}</span><span class="floc-b"><a class="btn sm" href="https://www.google.com/maps/dir/?api=1&amp;destination=${e}" target="_blank" rel="noopener">${ic("navigation")} Get directions</a><a class="btn sm o" href="https://www.google.com/maps/search/?api=1&amp;query=${e}" target="_blank" rel="noopener">${ic("external-link")} Open in Maps</a></span></div></div>`;
      }
      // "See more" opens the salon's own Facebook or Instagram page, never a generic link.
      const socialBtn = () => {
        const c = DB.contact || {}, url = c.facebook ? fbUrl(c.facebook) : c.instagram ? "https://www.instagram.com/" + encodeURIComponent(c.instagram) + "/" : "";
        return url ? `<p style="margin-top:1.6rem"><a class="btn o" style="display:inline-block;text-decoration:none" href="${esc(url)}" target="_blank" rel="noopener">See more on ${c.facebook ? "Facebook" : "Instagram"}</a></p>` : "";
      };
      // Home page (spa-style redesign): hero, our story, services, studio photos, why us, contact + how booking works.
      const LEAF = '<path d="M5 110C40 20 140 0 195 15 150 40 110 95 5 110z"/>';
      const pic = (k, l, hi) =>
        `<picture><source srcset="img/${k}.webp" type="image/webp"><img src="${IMG[k]}" alt="${l} nail art" ${hi ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
      const fromPrice = (test) => { const L = SVA().filter((s) => test(s.g) && s.p > 0).map((s) => s.p); return L.length ? "from " + php(Math.min(...L)) : ""; };
      // Home hero messages: arrows step through them; customer.motion.js also turns them every few seconds.
      function heroGo(d) {
        const L = [...document.querySelectorAll(".hslide")], G = [...document.querySelectorAll(".hbg")];
        if (!L.length) return;
        const i = L.findIndex((s) => s.classList.contains("on")), n = (i + d + L.length) % L.length;
        L.forEach((s, k) => { s.classList.toggle("on", k === n); s.setAttribute("aria-hidden", k === n ? "false" : "true"); });
        G.forEach((g, k) => g.classList.toggle("on", k === n));
        window.dispatchEvent(new Event("ft-hero"));
      }
      const home = () => {
        const c = DB.contact || {};
        const svc = [
          ["french", "Basic care", "Classic and regular manicures and pedicures, kids' sets and nail cleaning.", "Basic Care", (g) => /basic/i.test(g)],
          ["mauve", "Gel & extensions", "Long-lasting gel colour, BIAB overlays and soft-gel extensions in the shape you love.", "Gel Services", (g) => /gel|extension/i.test(g)],
          ["candy", "Nail art & add-ons", "Chrome, ombre, 3D florals, character designs and per-nail accents.", "Nail Art Add-Ons", (g) => /art|add-on/i.test(g)],
        ];
        const steps = [
          "Choose your services",
          "Pick a technician and a free time",
          `Pay by GCash: a ₱${DB.deposit} down payment for ₱${DP_MIN}+ bookings, the full amount below that`,
          "We confirm once we've checked your payment",
        ];
        const addr = c.address || "16 Holy Spirit Drive, Don Antonio, Quezon City";
        const fbLink = fbUrl(c.facebook || "https://www.facebook.com/fairytalenailsph");
        const igHandle = c.instagram || "fairytalenails";
        const info = [
          ["Location", `<a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent("Fairytale Nails Salon, " + addr)}" target="_blank" rel="noopener">${esc(addr)}</a>`],
          ["Studio hours", `${openTxt()}<br>${m2t(DB.hours.o)} to ${m2t(DB.hours.c)} (lunch break ${m2t(DB.hours.ls)} to ${m2t(DB.hours.le)})`],
        ];
        if (c.phone) info.push(["Phone", `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a>`]);
        if (c.email) info.push(["Email", `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`]);
        info.push(["Facebook", `<a href="${esc(fbLink)}" target="_blank" rel="noopener">facebook.com/fairytalenailsph</a>`]);
        info.push(["Instagram", `<a href="https://www.instagram.com/${encodeURIComponent(igHandle)}/" target="_blank" rel="noopener">@${esc(igHandle)}</a>`]);
        const HB = ["berry", "mauve", "wine"]; // one photo behind each hero message
        return `<section class="hero photo-hero">${HB.map((k, i) => `<picture class="hbg${i ? "" : " on"}"><source srcset="img/${k}.webp" type="image/webp"><img src="img/${k}.jpg" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></picture>`).join("")}<svg class="leaf" style="left:-40px;top:20px;width:260px;transform:rotate(-20deg)" viewBox="0 0 200 120" aria-hidden="true">${LEAF}</svg><svg class="leaf" style="right:-50px;top:90px;width:300px;transform:rotate(160deg)" viewBox="0 0 200 120" aria-hidden="true">${LEAF}</svg><svg class="leaf" style="left:12%;bottom:90px;width:150px;transform:rotate(25deg);opacity:.35" viewBox="0 0 200 120" aria-hidden="true">${LEAF}</svg><div class="hin"><div class="hslides" aria-live="polite">${[
          ["#Nails with a little magic", "Gel care, soft-gel extensions and hand-crafted nail art, done slowly and beautifully in a cozy studio made for you."],
          ["Your little luxury", "Take a quiet hour for yourself. We take our time with every set, so you leave feeling cared for."],
          ["Hand-made, just for you", "From clean classics to 3D florals and chrome, every design is painted and built by hand."],
        ].map(([t, d], i) => `<div class="hslide${i ? "" : " on"}"${i ? ' aria-hidden="true"' : ""}><h${i ? 2 : 1} class="script">${t}</h${i ? 2 : 1}><p>${d}</p></div>`).join("")}</div><button class="harr prev" aria-label="Previous message" onclick="heroGo(-1)">‹</button><button class="harr next" aria-label="Next message" onclick="heroGo(1)">›</button><div class="ctas"><button class="btn lt" onclick="B={step:0};clearDraft();go('book')">Book an appointment</button><button class="btn ghost" onclick="go('services')">See services &amp; prices</button></div></div><svg class="wave" viewBox="0 0 1440 110" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60C240 120 480 0 720 40s480 70 720 10v60H0z"/></svg></section>
<section class="hm about"><div class="wrap"><div class="photo">${pic("seashell", "Seashell and pearl")}</div><div><h2 class="h"><span class="script">Fairytale Nails,</span> Nail Art Studio in Quezon City</h2><p class="lead">Located at <b>${esc(c.address || "16 Holy Spirit Drive, Don Antonio, Quezon City")}</b>, Fairytale Nails is a cozy, botanical-inspired nail studio known for clean classic manicures, high-retention gel &amp; BIAB sets, 3D florals, and intricate hand-painted nail art.</p><p class="lead">Choose your services, pick your preferred nail artist, and reserve your slot online in just a few taps.</p><button class="btn" onclick="go('about')">About us &amp; FAQ</button></div></div></section>
<section class="hm svc"><div class="wrap"><h2 class="h center">Our services</h2><p class="sub center">From everyday care to statement nail art. See every service and price on the full menu.</p><div class="grid">${svc
          .map(([k, t, d, g, test]) => `<button class="card" onclick="svJump('${g}')">${pic(k, t)}<div><h3>${esc(t)}</h3><p>${d}</p>${fromPrice(test) ? `<b class="from">${fromPrice(test)}</b>` : ""}<span class="more">View prices ${ic("arrow-right")}</span></div></button>`)
          .join("")}</div><p class="center" style="margin:2rem 0 0"><button class="btn" onclick="go('services')">See all services &amp; prices</button></p></div></section>
<section class="hm feed"><div class="wrap"><h2 class="h">From our studio</h2><p class="sub" style="margin:0">Recent sets, hand-made one at a time. Swipe to see more.</p><div class="strip">${(GAL || GAL_DEFAULT)
          .map((g) => `<figure><img src="${esc(g.url)}" alt="${esc(g.title)} nail art" loading="lazy" style="object-position:center ${g.focus || "center"}"><figcaption>${esc(g.title)}</figcaption></figure>`)
          .join("")}</div><p style="margin:1.2rem 0 0"><button class="btn o" onclick="go('gallery')">Open the gallery</button></p>${socialBtn()}</div></section>
<section class="hm why"><div class="wrap"><h2 class="h center">The Fairytale experience</h2><div class="grid">${[
          ["sparkles", "Unhurried care", "Every set gets the time it needs, never rushed."],
          ["heart", "Skilled technicians", "Pick the technician who specializes in what you want."],
          ["brush", "Hand-made art", "Designs painted and built by hand, just for you."],
          ["calendar-check", "Easy online booking", "See real free times and reserve your slot in minutes."],
        ]
          .map(([i, t, d]) => `<div class="it"><div class="ic">${ic(i)}</div><h3>${t}</h3><p>${d}</p></div>`)
          .join("")}</div></div></section>
${reviewsSection()}
<section class="hm reach"><div class="wrap"><div><h2 class="h">We'd love to hear from you</h2><p class="lead">Questions about a design or a booking? Reach us here.</p><dl>${info.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join("")}</dl></div><div class="book-card"><h3>Book your visit online</h3><p class="mute" style="margin:0">It only takes a few minutes:</p><ol>${steps.map((s) => `<li>${s}</li>`).join("")}</ol><button class="btn" onclick="B={step:0};clearDraft();go('book')">Book an appointment</button></div></div></section>`;
      };
      // Page width: sign-in style forms stay narrow; content pages use more of the screen.
      const W = (x, w = 680) =>
        `<section class="sec"><div class="wrap" style="max-width:${w >= 600 ? Math.round(w * 1.4) : w}px">${x}</div></section>`;
      /* ---------- forgot password: email a reset link, then choose a new password ---------- */
      let FG = {}, RS = null; // FG: { sent, err, busy }  RS: "reset" | "expired" | "done"
      const forgot = () =>
        W(FG.sent
          ? `<div class="card auth"><h2>Check your email</h2><p>If an account uses <b>${esc(FG.email)}</b>, we've sent it a link to reset your password. The link works once and expires after about an hour.</p><p class="mute">Not there after a few minutes? Check your spam or promotions folder, or <a class="pr" style="cursor:pointer" onclick="FG={email:FG.email};render()">send it again</a>.</p><p><button class="btn" style="width:100%" onclick="go('login')">Back to log in</button></p></div>`
          : `<div class="card auth"><h2>Forgot your password?</h2><p class="mute">Enter the email (or username) on your account and we'll send you a link to set a new password.</p><label for="fg_e">Email or username</label><input id="fg_e" type="text" autocomplete="username" autocapitalize="none" placeholder="you@example.com" value="${esc(FG.email || "")}" onkeydown="if(event.key==='Enter')doForgot()">${FG.err ? `<div class="msg">${esc(FG.err)}</div>` : ""}<p><button class="btn" style="width:100%" ${FG.busy ? "disabled" : ""} onclick="doForgot()">${FG.busy ? "Sending..." : "Send reset link"}</button></p><small>Remembered it? <a class="pr" href="#/login" onclick="event.preventDefault();go('login')">Log in</a></small></div>`,
          460);
      async function doForgot() {
        const e = (($("#fg_e") || {}).value || "").trim();
        FG.email = e;
        if (!e) { FG.err = "Enter your email address."; return render(); }
        FG.busy = true; FG.err = ""; render();
        try { await FN.sendPasswordReset(e); FG.sent = true; }
        catch (x) { FG.err = x.message; }
        FG.busy = false; render();
      }
      const reset = () => {
        if (RS === "done")
          return W(`<div class="card auth"><h2>Password updated</h2><p>Your new password is saved and you're logged in.</p><p><button class="btn" style="width:100%" onclick="RS=null;go('mine')">Go to my appointments</button></p></div>`, 460);
        if (RS !== "reset")
          return W(`<div class="card auth"><h2>This link has expired</h2><p>Password reset links work only once and expire after about an hour. Please ask for a new one.</p><p><button class="btn" style="width:100%" onclick="RS=null;FG={};go('forgot')">Send a new link</button></p></div>`, 460);
        return W(`<div class="card auth"><h2>Choose a new password</h2><p class="mute">Pick a strong password you haven't used before.</p><label for="su_w">New password</label><div class="pwrow"><input id="su_w" type="password" autocomplete="new-password" placeholder="Create a strong password" maxlength="72" oninput="pwCheck()"><button class="eye" type="button" onclick="togglePassword('su_w',this)">Show</button></div><div class="pwm" id="pwm" data-s="0"><i></i><i></i><i></i><i></i><b></b></div><ul class="pwl" id="pwl">${PWR.map(([t]) => `<li>• ${t}</li>`).join("")}</ul><label for="su_w2">Confirm new password</label><div class="pwrow"><input id="su_w2" type="password" autocomplete="new-password" placeholder="Type it again" maxlength="72" oninput="pwCheck()" onkeydown="if(event.key==='Enter')doReset()"><button class="eye" type="button" onclick="togglePassword('su_w2',this)">Show</button></div><small class="fhint" id="su_w2_h">Type the same password again.</small><div id="ae"></div><p><button class="btn" style="width:100%" onclick="doReset()">Save new password</button></p></div>`, 460);
      };
      async function doReset() {
        const w = $("#su_w").value, w2 = $("#su_w2").value, failed = pwResults(w).filter((r) => !r[1]).map((r) => r[0]);
        if (failed.length) { err("Your password still needs: " + failed.map((t) => t[0].toLowerCase() + t.slice(1)).join(", ") + "."); shake("su_w"); pwCheck(); return; }
        if (w !== w2) { err("The two passwords do not match."); shake("su_w2"); return; }
        try {
          await FN.updatePassword(w);
          const dest = await FN.myHomePortal().catch(() => null);
          if (dest === "owner" || dest === "staff") {
            if (window.Loader) Loader.begin(dest === "owner" ? "Opening Owner Portal…" : "Opening Staff Portal…");
            location.replace(FN.portalUrl(dest));
            return;
          }
          RS = "done";
          if (!(await startSession())) { RS = null; return go("login"); }
          render();
        } catch (e) { err(e.message); }
      }
      const googleBtn = (label) => `<button type="button" class="btn-google" onclick="doGoogleLogin()"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>${label}</span></button><div class="auth-or"><span>or</span></div>`;
      /* ---------- email confirmation by code: after sign-up, or when an unconfirmed account tries to log in ---------- */
      let VF = null; // { email, err, info, busy, until (resend allowed after this time) }
      const VF_WAIT = 60; // seconds before another code can be sent
      const vfLeft = () => (VF && VF.until ? Math.max(0, Math.ceil((VF.until - Date.now()) / 1000)) : 0);
      const verifyScreen = () =>
        W(`<div class="card auth"><h2>Confirm your email</h2><p>We sent a 6-digit code to <b>${esc(VF.email)}</b>. Enter it below to finish setting up your account.</p>${VF.info ? `<div class="msg ok">${esc(VF.info)}</div>` : ""}<label for="vf_c">Verification code</label><input id="vf_c" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456" style="letter-spacing:.3em;font-size:1.2rem;text-align:center" oninput="this.value=this.value.replace(/\\D/g,'')" onkeydown="if(event.key==='Enter')doVerify()">${VF.err ? `<div class="msg">${esc(VF.err)}</div>` : ""}<p><button class="btn" style="width:100%" ${VF.busy ? "disabled" : ""} onclick="doVerify()">${VF.busy ? "Checking..." : "Confirm email"}</button></p><p class="mute" style="margin:.3rem 0"><small>No email after a few minutes? Check your spam or promotions folder.</small></p><p style="margin:.3rem 0"><button id="vf_rs" type="button" class="btn w sm" ${vfLeft() ? "disabled" : ""} onclick="doResendCode()">${vfLeft() ? `Send a new code in ${vfLeft()}s` : "Send a new code"}</button></p><small>Wrong email? <a class="pr" href="#/signup" onclick="event.preventDefault();VF=null;go('signup')">Sign up again</a> · <a class="pr" href="#/login" onclick="event.preventDefault();VF=null;go('login')">Back to log in</a></small></div>`, 460);
      let vfTimer = null;
      function vfTick() { // keeps the "Send a new code in Ns" button counting down
        clearInterval(vfTimer);
        vfTimer = setInterval(() => {
          const b = document.getElementById("vf_rs"), s = vfLeft();
          if (!VF || !b) { clearInterval(vfTimer); return; }
          b.disabled = s > 0; b.textContent = s > 0 ? `Send a new code in ${s}s` : "Send a new code";
          if (!s) clearInterval(vfTimer);
        }, 1000);
      }
      function startVerify(email, info) {
        VF = { email, info: info || "", err: "", busy: false, until: Date.now() + VF_WAIT * 1000 };
        go(P === "signup" ? "signup" : "login"); render(); vfTick();
        setTimeout(() => { const c = document.getElementById("vf_c"); if (c) c.focus(); }, 50);
      }
      async function doVerify() {
        if (!VF || VF.busy) return;
        const code = ((document.getElementById("vf_c") || {}).value || "").trim();
        if (!/^\d{6,10}$/.test(code)) { VF.err = "Enter the code from the email (numbers only)."; render(); return; }
        VF.busy = true; VF.err = ""; render();
        try {
          await FN.verifySignupCode(VF.email, code);
          VF = null;
          if (!(await startSession())) { await FN.signOut(); return go("login"); }
          notice("Your email is confirmed. Welcome to Fairytale Nails!", { title: "Account ready", tone: "ok" });
          afterLogin();
        } catch (e) {
          if (VF) { VF.busy = false; VF.err = (e && e.message) || "That code isn't right."; render(); }
        }
      }
      async function doResendCode() {
        if (!VF || vfLeft()) return;
        VF.err = ""; VF.info = "";
        try {
          await FN.resendSignupCode(VF.email);
          VF.info = "A new code is on its way. Use the code in the newest email.";
          VF.until = Date.now() + VF_WAIT * 1000;
        } catch (e) { VF.err = (e && e.message) || "We couldn't send a new code."; }
        render(); vfTick();
      }
      const login = () => VF ? verifyScreen() :
        W(
          `<div class="card auth"><h2>Welcome back</h2><p class="mute">Log in with your Fairytale Nails account or continue with Google.</p>${googleBtn("Continue with Google")}<label for="li_u">Email or username</label><input id="li_u" type="text" autocomplete="username" autocapitalize="none" placeholder="you@example.com"><label for="li_p">Password</label><div class="pwrow"><input id="li_p" type="password" autocomplete="current-password" placeholder="Enter your password" onkeydown="if(event.key==='Enter')doLogin()"><button class="eye" type="button" onclick="togglePassword('li_p',this)">Show</button></div><p style="margin:.4rem 0 0;text-align:right"><a class="pr" href="#/forgot-password" onclick="event.preventDefault();FG={};go('forgot')"><small>Forgot password?</small></a></p><div id="ae"></div><p><button class="btn" style="width:100%" onclick="doLogin()">Log in</button></p><small>New here? <a class="pr" href="#/signup" onclick="event.preventDefault();go('signup')">Create an account</a></small></div>`,
          460,
        );
      const gate = () =>
        W(
          `<h2>Log in to continue</h2><p class="mute">Create an account or log in to book and manage appointments.</p><button class="btn" onclick="LOGIN_NEXT=P;go('login')">Log in</button> <button class="btn w" onclick="LOGIN_NEXT=P;go('signup')">Sign up</button>`,
          420,
        );
      /* ---------- Services & Prices: regular services, packages, nail art and add-ons ---------- */
      let SVT = "All";
      const FAM = [
        ["Services", (g) => !/package|add-on|nail art/i.test(g), "Manicures, pedicures, gel, spa, extensions and removal"],
        ["Packages", (g) => /package/i.test(g), "Bundles at a better price than booking each one separately"],
        ["Nail Art & Add-Ons", (g) => /add-on|nail art/i.test(g), "Designs and extras added on top of a manicure or gel service"],
      ];
      const famOf = (g) => (FAM.find((f) => f[1](g)) || FAM[0])[0];
      const perNail = (s) => /per nail/i.test(s.g || "");
      const prs2 = (s) => prs(s) + (perNail(s) && s.p ? '<small class="unit"> / nail</small>' : "");
      // Services page: scroll to a service type, leaving room for the sticky header and the jump bar.
      function svTo(id) {
        const el = document.getElementById(id);
        if (!el) return;
        const off = (($(".top") || {}).offsetHeight || 0) + (($(".svnav") || {}).offsetHeight || 0) + 12;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
      // Highlights the jump button of the type currently on screen (Services & Prices page only).
      function svSpy() {
        if (P !== "services") return;
        const B = [...document.querySelectorAll(".svnav .jchip[data-g]")];
        if (!B.length) return;
        document.documentElement.style.setProperty("--hdr", (($(".top") || {}).offsetHeight || 0) + "px"); // jump bar sits right under the header
        const line = (($(".top") || {}).offsetHeight || 0) + (($(".svnav") || {}).offsetHeight || 0) + 40;
        let cur = B[0].dataset.g;
        B.forEach((b) => { const el = document.getElementById(b.dataset.g); if (el && el.getBoundingClientRect().top <= line) cur = b.dataset.g; });
        B.forEach((b) => b.classList.toggle("on", b.dataset.g === cur));
        const on = B.find((b) => b.dataset.g === cur), bar = on && on.parentElement;
        if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2, behavior: "auto" });
      }
      addEventListener("scroll", () => { if (P === "services") requestAnimationFrame(svSpy); }, { passive: true });
      function svJump(g) { SVT = famOf(g); go("services"); setTimeout(() => { const el = document.getElementById("g-" + g.replace(/\W+/g, "-")); el && el.scrollIntoView({ block: "start" }); }, 60); }
      function bookWith(id) {
        const s = DB.SV.find((x) => x.id === id);
        B = { step: 0, sel: [id], cat: s ? s.g : undefined };
        go("book");
      }
      // "Includes: A + B + C (save ₱101)" -> ["A","B","C"], "save ₱101"
      const pkgParts = (x) => {
        const save = ((x || "").match(/\(([^)]*save[^)]*)\)/i) || [])[1] || "";
        const inc = (x || "").replace(/\([^)]*\)/g, "").replace(/^\s*includes?:\s*/i, "");
        return { items: /\+/.test(inc) ? inc.split("+").map((t) => t.trim()).filter(Boolean) : inc.trim() ? [inc.trim()] : [], save };
      };
      const svcRow = (s) =>
        `<div class="svrow"><span class="svr"><img class="svt" src="${svImg(s)}" alt="${esc(s.n)} nail set" loading="lazy"><span><b>${esc(s.n)}</b>${s.x ? `<br><small>${esc(s.x)}</small>` : ""}<br><small class="dur">${ic("clock")} ${s.dx ? durT(s.d) + " to " + durT(s.dx) : durT(s.d)}</small></span></span><span class="svbuy"><b class="pr">${prs2(s)}</b><button class="btn sm w" onclick="bookWith(${s.id})">Book</button></span></div>`;
      const pkgCard = (s) => {
        const { items, save } = pkgParts(s.x);
        return `<div class="pkg"><div class="pkg-top"><span class="pkg-tag">PACKAGE</span>${save ? `<span class="pkg-save">${esc(save)}</span>` : ""}</div><img class="pkg-img" src="${svImg(s, true)}" alt="${esc(s.n)} nails" loading="lazy"><h3>${esc(s.n)}</h3>${items.length ? `<ul>${items.map((i) => `<li>✦ ${esc(i)}</li>`).join("")}</ul>` : ""}<div class="pkg-foot"><span><b class="pr big">${prs(s)}</b><br><small>${ic("clock")} ${s.dx ? durT(s.d) + " to " + durT(s.dx) : durT(s.d)}</small></span><button class="btn sm" onclick="bookWith(${s.id})">Book this package</button></div></div>`;
      };
      const artTile = (s) =>
        `<div class="art"><img class="svt" src="${svImg(s)}" alt="" loading="lazy"><div><b>${esc(s.n)}</b>${s.x ? `<small>${esc(s.x)}</small>` : ""}</div><div class="art-f"><b class="pr">${prs2(s)}</b><button class="btn sm w" onclick="bookWith(${s.id})">Add</button></div></div>`;
      const groupBlock = (g) => {
        const L = SVA().filter((s) => s.g === g);
        if (!L.length) return "";
        const fam = famOf(g), id = "g-" + g.replace(/\W+/g, "-");
        const body = fam === "Packages" ? `<div class="pkgs">${L.map(pkgCard).join("")}</div>`
          : fam === "Nail Art & Add-Ons" ? `<div class="arts">${L.map(artTile).join("")}</div>`
          : `<div class="card list">${L.map(svcRow).join("")}</div>`;
        return `<div class="grp" id="${id}"><div class="grp-h">${g.toLowerCase() === fam.toLowerCase() ? "<span></span>" : `<h3>${esc(g)}</h3>`}<small>${L.length} option${L.length > 1 ? "s" : ""} · from ${php(Math.min(...L.map((s) => s.p)))}${perNail(L[0]) ? " / nail" : ""}</small></div>${GN[g] ? `<p class="mute grp-note">${esc(GN[g])}</p>` : ""}${body}</div>`;
      };
      const services = () => {
        const fams = SVT === "All" ? FAM : FAM.filter((f) => f[0] === SVT);
        return W(
          `<h2>Services &amp; Prices</h2><p class="mute">Prices are in Philippine pesos. Bookings of ₱${DP_MIN} or more can be held with a ₱${DB.deposit} down payment; bookings under ₱${DP_MIN} are paid in full. Either way, your payment is deducted from your bill. Nail art prices are confirmed after the salon reviews your reference design.</p>
<div class="svnav"><div class="svfam" role="tablist">${["All", ...FAM.map((f) => f[0])].map((t) => `<button role="tab" class="chip ${SVT === t ? "on" : ""}" onclick="SVT='${t}';render()">${t}${t === "All" ? "" : ` <small>(${SVA().filter((s) => FAM.find((f) => f[0] === t)[1](s.g || "")).length})</small>`}</button>`).join("")}</div>${SVT === "Services" ? `<div class="svjump" aria-label="Jump to a type of service"><span class="mute">Jump to:</span>${fams.flatMap(([, test]) => GR.filter(test)).filter((g) => SVA().some((s) => s.g === g)).map((g) => `<button class="jchip" data-g="g-${g.replace(/\W+/g, "-")}" onclick="svTo(this.dataset.g)">${esc(g)}</button>`).join("")}</div>` : ""}</div>
${fams.map(([name, test, blurb]) => {
            const groups = GR.filter(test).map(groupBlock).join("");
            return `<section class="fam"><div class="fam-h"><h2>${name}</h2><small>${blurb}</small></div>${groups || `<div class="card mute">No ${name.toLowerCase()} are listed yet. Please check back soon.</div>`}</section>`;
          }).join("")}
`,
          900,
        );
      };
      // About us: studio story from Fairytale Nails Nail Art Studio (Don Antonio, QC), signature styles, FAQ, and contact/map.
      const about = () => {
        const addr = (DB.contact && DB.contact.address) || "16 Holy Spirit Drive, Don Antonio, Quezon City";
        const fbUrl = (DB.contact && DB.contact.facebook) || "https://www.facebook.com/fairytalenailsph";
        const faqs = [
          ["Where is Fairytale Nails located?", `We are at <b>${esc(addr)}</b>. You can scroll down to the map below and tap <b>Get directions</b> for turn-by-turn navigation.`],
          ["What are your operating hours?", `We are open <b>${openTxt()}, ${m2t(DB.hours.o)} to ${m2t(DB.hours.c)}</b> (lunch break ${m2t(DB.hours.ls)} to ${m2t(DB.hours.le)}). Holiday schedules and special closures are announced on our Facebook and Instagram pages.`],
          ["How do I book an appointment?", `Book directly online using our <b>Book</b> page to see real-time available slots, or message us on <a class="pr" href="${esc(fbUrl)}" target="_blank" rel="noopener">Facebook</a> / Instagram. Walk-ins are also welcome subject to technician availability.`],
          ["Do I need to pay a down payment?", `Bookings of <b>₱${DP_MIN} or more</b> can be reserved with a <b>₱${DB.deposit} down payment</b> via GCash (deducted from your final bill). Bookings under ₱${DP_MIN} are paid in full.`],
          ["How is custom or hand-painted nail art priced?", `Starting prices are shown on our <b>Services</b> page. For detailed hand-painted, character, or 3D designs, upload your reference photo while booking — our nail artists will review it and confirm the exact quote.`],
          ["Can I reschedule or cancel my booking?", `You can request a reschedule from <b>My Appointments</b> at least 2 hours before your slot. Please note that deposits are non-refundable and forfeited on cancellations or no-shows.`],
          ["What if I arrive late for my appointment?", `Confirmed slots have a short grace period (usually 15 minutes). If you're running late, please contact the salon right away so we can assist you before the system marks the slot as a no-show.`],
        ];
        const specs = [
          ["candy", "Hand-Painted Art", "Intricate character sets, floral motifs, seasonal themes, and custom editorial nail art painted by hand."],
          ["florals", "3D & Textured", "Sculpted 3D florals, pearl charms, gold & silver chrome frames, and delicate embossed accents."],
          ["milky", "High-Retention Gel & BIAB", "Sheer milky bases, soft-gel extensions, and builder gel crafted for long-lasting retention."],
          ["french", "Clean & Minimalist", "Classic & micro-French tips, velvet cat-eye shimmer, and polished everyday sets."],
        ];
        return `<section class="hero ab"><svg class="leaf" style="left:-30px;top:30px;width:240px;transform:rotate(-15deg)" viewBox="0 0 200 120" aria-hidden="true">${LEAF}</svg><svg class="leaf" style="right:-40px;top:60px;width:280px;transform:rotate(165deg)" viewBox="0 0 200 120" aria-hidden="true">${LEAF}</svg><svg class="leaf" style="left:30%;bottom:70px;width:140px;transform:rotate(30deg);opacity:.35" viewBox="0 0 200 120" aria-hidden="true">${LEAF}</svg><svg class="leaf" style="right:12%;bottom:110px;width:120px;transform:rotate(-140deg);opacity:.4" viewBox="0 0 200 120" aria-hidden="true">${LEAF}</svg><div class="hin"><p class="ab-q">Fairytale Nails — Nail Art Studio. Committed to making you feel cared for, with hand-crafted nails and lasting retention in a cozy, botanical studio.</p></div><svg class="wave" viewBox="0 0 1440 110" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30C360 -10 760 20 1000 60s320 40 440 30v20H0z"/></svg></section>
<section class="hm about ab-story"><div class="wrap"><div class="photo">${pic("goldflake", "Gold flake nail art at Fairytale Nails", true)}</div><div><h2 class="h"><span class="script">Fairytale Nails,</span> Nail Art Studio in Quezon City</h2><p class="lead">Located at <b>${esc(addr)}</b>, Fairytale Nails is a bright, cozy nail art studio designed as your calm little escape — complete with white-and-gold manicure stations, curated gel shades, and a friendly team of dedicated nail artists.</p><p class="lead">Whether you love sheer milky bases, micro-French tips, velvet cat-eye shimmer, 3D sculpted florals, or intricate hand-painted character and editorial nail art, every set is crafted unhurriedly for clean prep and long-lasting retention.</p><div class="ab-facts"><div><b>7</b><span>Stations</span></div><div><b>${TE.length || 8}</b><span>Nail Artists</span></div><div><b>${m2t(DB.hours.o)} – ${m2t(DB.hours.c)}</b><span>${openTxt()}</span></div></div></div></div></section>
<section class="hm ab-spec"><div class="wrap"><h2 class="h center">What we're known for</h2><p class="mute" style="text-align:center;max-width:560px;margin:0 auto 1.4rem">Inspired by our signature studio albums — from everyday dainty sets to custom hand-painted art.</p><div class="spec-grid">${specs.map(([img, t, d]) => `<div class="spec-card"><img src="img/${img}.webp" alt="${esc(t)}" loading="lazy"><div><h3>${t}</h3><p>${d}</p></div></div>`).join("")}</div></div></section>
<section class="hm why"><div class="wrap"><h2 class="h center">What we promise</h2><div class="grid">${[
          ["sparkles", "Unhurried care", "Every set gets the time it needs — clean cuticle prep and careful shaping, never rushed."],
          ["shield-check", "Clean and safe", "Sanitized tools and a bright, tidy station prepared fresh for every client."],
          ["brush", "Hand-made art", "Custom designs painted and sculpted by hand to match your inspiration."],
          ["coffee", "A relaxing visit", "A warm, welcoming studio in Don Antonio, QC where you can unwind."],
        ].map(([i, t, d]) => `<div class="it"><div class="ic">${ic(i)}</div><h3>${t}</h3><p>${d}</p></div>`).join("")}</div></div></section>
<section class="hm faq" id="faq"><div class="wrap" style="max-width:820px"><h2 class="h center">Frequently Asked Questions</h2><p class="mute" style="text-align:center;margin:0 0 1.4rem">Quick answers about booking, down payments, custom nail art, and visiting the studio.</p><div class="faq-list">${faqs.map(([q, a], idx) => `<details class="faq-item"${idx === 0 ? " open" : ""}><summary>${q}</summary><div class="faq-ans">${a}</div></details>`).join("")}</div></div></section>
${reviewsSection()}
<section class="hm reach"><div class="wrap"><div><h2 class="h">Visit or contact us</h2><p class="lead"><b>${esc(addr)}</b><br>Open ${openTxt()}, ${m2t(DB.hours.o)} to ${m2t(DB.hours.c)} (lunch break ${m2t(DB.hours.ls)} to ${m2t(DB.hours.le)}).</p>${contactHtml("stack") || `<p><a class="pr" href="${esc(fbUrl)}" target="_blank" rel="noopener">Facebook · Fairytale Nails PH</a></p>`}</div><div class="book-card"><h3>Ready for your next set?</h3><p class="mute" style="margin:0 0 1.2rem">See real-time open slots and reserve your appointment online in minutes.</p><button class="btn" onclick="B={step:0};clearDraft();go('book')">Book an appointment</button> <button class="btn o" onclick="go('services')">See services</button></div></div></section>
<section class="hm where"><div class="wrap"><h2 class="h">Where we are located</h2><p class="lead">Find us at <b>${esc(addr)}</b>, or tap <b>Get directions</b> for a route from where you are now.</p>${locationHtml("on-page")}</div></section>`;
      };
      const privacy = () => {
        const addr = (DB.contact && DB.contact.address) || "16 Holy Spirit Drive, Don Antonio, Quezon City";
        const email = (DB.contact && DB.contact.email) || "fairytalenailsph (via Facebook/Instagram)";
        return W(`<div class="card legal">
          <h2>Privacy Policy</h2>
          <p class="mute">Effective 2026 · Compliant with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173)</p>
          <h3>1. Information We Collect</h3>
          <p>When you create an account or book an appointment at Fairytale Nails Salon (${esc(addr)}), we collect only the information needed to schedule and deliver your salon visit: your full name, mobile number, email address, optional home address, booking notes, optional nail design reference photos, and GCash payment receipt screenshots with 13-digit reference numbers.</p>
          <h3>2. How We Use Your Data</h3>
          <ul>
            <li>To confirm, manage, reschedule, and remind you about your appointments.</li>
            <li>To verify GCash down payments or full payments and issue official sales receipts.</li>
            <li>To track your Fairytale Loyalty Card visits (5th visit 5% off, 10th visit 10% off) and verified reviews.</li>
          </ul>
          <h3>3. Data Security &amp; Storage</h3>
          <p>All personal information is stored securely in Supabase with Row Level Security (RLS). Uploaded payment receipts and nail reference photos are stored in private, access-controlled storage buckets accessible only to you and authorized salon staff.</p>
          <h3>4. Your Rights Under RA 10173</h3>
          <p>Under the Data Privacy Act of 2012, you have the right to be informed, to access and correct your personal data (anytime in <b>My Account</b>), to withdraw consent, and to request deletion of your account and records by contacting us at <b>${esc(email)}</b>.</p>
          <p style="margin-top:1.2rem"><button class="btn w sm" onclick="go('terms')">Read Terms of Service →</button> <button class="btn sm" onclick="go('home')">Back to Home</button></p>
        </div>`, 760);
      };
      const terms = () => W(`<div class="card legal">
        <h2>Terms &amp; Booking Policy</h2>
        <p class="mute">Fairytale Nails — Nail Art Studio · Effective 2026</p>
        <h3>1. Booking Holds &amp; Down Payments</h3>
        <p>When you reserve a time slot online, it is held for <b>${DB.hold} minutes</b> while you send payment and upload your GCash receipt. Bookings of <b>₱${DP_MIN} or more</b> require a <b>₱${DB.deposit} down payment</b> (or optional full payment); bookings under ₱${DP_MIN} are paid in full. All upfront payments are deducted from your final bill.</p>
        <h3>2. Non-Refundable Deposit Policy</h3>
        <p>Fairytale Nails does not offer refunds on verified deposits or completed services. Down payments are forfeited if you cancel or miss your confirmed appointment.</p>
        <h3>3. Rescheduling &amp; Late Arrivals</h3>
        <p>You may request a reschedule from <b>My Appointments</b> at least <b>2 hours</b> before your scheduled time, subject to slot availability and salon approval. Confirmed bookings that are not checked in past the salon's grace period are automatically marked as <b>No-show</b>.</p>
        <h3>4. Nail Art Pricing &amp; Loyalty Rewards</h3>
        <p>Final prices for custom, character, or 3D hand-painted nail art are confirmed after our nail artists review your reference photo. Registered loyalty card members earn <b>5% off on their 5th completed visit</b> and <b>10% off on their 10th completed visit</b> (repeating 10-visit cycle).</p>
        <p style="margin-top:1.2rem"><button class="btn w sm" onclick="go('privacy')">Read Privacy Policy →</button> <button class="btn sm" onclick="go('home')">Back to Home</button></p>
      </div>`, 760);
      /* ---------- sign-up: one form; the email gets a 6-digit code that must be entered before the account is made ---------- */
      let SU = { stage: "email" }; // stage: "email" (no code sent yet) | "code" (code sent to SU.email) | "done" (email verified)
      const suLeft = () => (SU.until ? Math.max(0, Math.ceil((SU.until - Date.now()) / 1000)) : 0);
      const suBtnTxt = () => (SU.busy ? "Sending..." : SU.stage === "code" ? (suLeft() ? `Resend (${suLeft()}s)` : "Resend code") : "Send code");
      const suEmailFld = () => SU.stage === "done"
        ? `<label for="su_e">Email address</label><div class="row" style="gap:.5rem;align-items:center;flex-wrap:nowrap"><input id="su_e" type="email" value="${esc(SU.email)}" disabled style="flex:1;min-width:0"><span class="pill completed" style="white-space:nowrap">✓ Verified</span></div><small class="fhint">Not your email? <a class="pr" href="#/signup" onclick="event.preventDefault();suRestart()">Use a different email</a></small>`
        : `<label for="su_e">Email address</label><div class="row" style="gap:.5rem;align-items:stretch;flex-wrap:nowrap"><input id="su_e" type="email" autocomplete="email" placeholder="you@example.com" value="${esc(SU.email || "")}" style="flex:1;min-width:0" oninput="suEmailEdited(this);pwCheck()"><button id="su_send" type="button" class="btn w sm" style="white-space:nowrap;flex:none" ${SU.busy || suLeft() ? "disabled" : ""} onclick="suSend()">${suBtnTxt()}</button></div><small class="fhint" id="su_e_h">We'll email you a 6-digit code to make sure this email is really yours.</small>`
          + `<label for="su_c">Verification code</label><input id="su_c" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="6-digit code" style="letter-spacing:.15em" oninput="this.value=this.value.replace(/\\D/g,'')"><small class="fhint" id="su_c_h">Click "Send code" first, then check your inbox (and spam folder).</small>`;
      const signup = () => VF ? verifyScreen() :
        W(
          `<div class="card auth"><h2>Create your account</h2><p class="mute">Sign up with Google (auto-fills your name &amp; username) or with email below.</p>${googleBtn("Sign up with Google")}<label for="su_n">Full name</label><input id="su_n" autocomplete="name" placeholder="e.g. Maria Santos" maxlength="60" oninput="pwCheck()">${suEmailFld()}${phoneFld("su_p", "Mobile number", "")}<label for="su_w">Password</label><div class="pwrow"><input id="su_w" type="password" autocomplete="new-password" placeholder="Create a strong password" maxlength="72" oninput="pwCheck()"><button class="eye" type="button" onclick="togglePassword('su_w',this)">Show</button></div><div class="pwm" id="pwm" data-s="0"><i></i><i></i><i></i><i></i><b></b></div><ul class="pwl" id="pwl">${PWR.map(([t]) => `<li>• ${t}</li>`).join("")}</ul><label for="su_w2">Confirm password</label><div class="pwrow"><input id="su_w2" type="password" autocomplete="new-password" placeholder="Type it again" maxlength="72" oninput="pwCheck()" onkeydown="if(event.key==='Enter')doSignup()"><button class="eye" type="button" onclick="togglePassword('su_w2',this)">Show</button></div><small class="fhint" id="su_w2_h">Type the same password again.</small><label class="agree" style="margin-top:.8rem"><input type="checkbox" id="su_ag"> I agree to the <a class="pr" href="#/privacy" onclick="event.preventDefault();go('privacy')">Privacy Policy (RA 10173)</a> and <a class="pr" href="#/terms" onclick="event.preventDefault();go('terms')">Terms of Service</a>.</label><div id="ae"></div><p><button class="btn" style="width:100%" onclick="doSignup()">Create account</button></p><small>Already have an account? <a class="pr" href="#/login" onclick="event.preventDefault();go('login')">Log in</a></small></div>`,
          480,
        );
      // Updates only the Send button and the hints, so nothing the customer already typed is cleared.
      function suPaint(msg, tone) {
        const b = document.getElementById("su_send");
        if (b) { b.disabled = !!(SU.busy || suLeft()); b.textContent = suBtnTxt(); }
        if (msg != null) hint("su_e", msg, tone);
      }
      let suTimer = null;
      function suTick() { // counts the Resend button down
        clearInterval(suTimer);
        suTimer = setInterval(() => {
          if (SU.stage !== "code" || !document.getElementById("su_send")) { clearInterval(suTimer); return; }
          suPaint();
          if (!suLeft()) clearInterval(suTimer);
        }, 1000);
      }
      function suEmailEdited(inp) { // a code belongs to one email: changing the email means sending a new code
        const v = inp.value.trim().toLowerCase();
        if (SU.stage === "code" && v !== SU.email) { SU = { stage: "email", email: v }; suPaint("We'll email you a 6-digit code to make sure this email is really yours."); hint("su_c", 'Click "Send code" first, then check your inbox (and spam folder).'); }
      }
      async function suSend() {
        if (SU.busy || suLeft()) return;
        const e = (($("#su_e") || {}).value || "").trim().toLowerCase();
        if (!EMAIL_RE.test(e)) { hint("su_e", "Enter a valid email address first, e.g. you@example.com.", "err"); shake("su_e"); return $("#su_e").focus(); }
        SU.busy = true; suPaint("Sending the code...");
        try {
          await FN.sendSignupCode(e);
          SU = { stage: "code", email: e, until: Date.now() + 60000 };
          suPaint(`✓ Code sent to ${e}. Check your inbox (and spam folder).`, "good");
          hint("su_c", "Type the 6-digit code from the newest email.");
          suTick();
          const c = $("#su_c"); if (c) c.focus();
        } catch (x) {
          SU.busy = false; suPaint((x && x.message) || "We couldn't send the code.", "err");
        }
      }
      async function suRestart() { // verified, but wants another email: leave the half-made account signed out
        try { await FN.signOut(); } catch (e) {}
        U = null; SU = { stage: "email" }; render();
      }
      /* booking */
      // Topics a service or a technician's specialty covers, used to recommend technicians.
      const TOPIC = { gel: /gel|biab/i, ext: /extension|biab|polygel|enhancement/i, pedi: /pedi/i, mani: /mani/i, spa: /spa|massage|paraffin|relax/i, art: /\bart\b|design|chrome|ombre|french|rhinestone|charm|sticker|decal|flower|floral|character|glitter|portrait|3d/i, basic: /basic|classic|regular|kids|cleaning/i, removal: /removal/i };
      const TW = { ext: 2, spa: 2, art: 2, removal: 2 }; // specialist skills count more than general ones
      const topics = (txt) => Object.keys(TOPIC).filter((k) => TOPIC[k].test(txt));
      function techFit(t, svcs) {
        const tt = topics(t.sp || "");
        let n = 0; const names = [];
        for (const s of svcs) { const hit = topics(s.n + " " + (s.g || "")).filter((k) => tt.includes(k)).reduce((x, k) => x + (TW[k] || 1), 0); if (hit) { n += hit; names.push(s.n); } }
        return { n, names };
      }
      const sel = () => DB.SV.filter((s) => (B.sel || []).includes(s.id)),
        sm = (k, k2) =>
          sel().reduce((t, s) => t + (k2 ? s[k2] || s[k] : s[k]), 0);
      const dmax = () => sm("d", "dx"),
        prr = () =>
          sm("p") === sm("p", "px")
            ? php(sm("p"))
            : php(sm("p")) + " to " + php(sm("p", "px")),
        dur = () =>
          sm("d") === dmax()
            ? durT(dmax())
            : durT(sm("d")) + " to " + durT(dmax());
      // TC-01: what the customer pays now. The down payment never exceeds the booking's estimated total.
      // Down payment threshold: bookings under ₱250 are paid in full (no down payment option); ₱250 and up may pay the down payment.
      // Must match submit_payment_receipt (migration 0042) and PB_DP_MIN in phonebook.js.
      const DP_MIN = 250, needsDown = (lo) => lo >= DP_MIN;
      // The payment choice that applies: under the threshold it is always the full amount, whatever was picked before.
      const payOptFor = (lo, opt) => (needsDown(lo) ? opt || "down" : "full");
      // A loyalty reward (5% / 10%) comes off a full online payment; the database works out the same amount.
      const loyCut = (lo, pct) => (lo > 0 && pct > 0 ? Math.round(lo * pct) / 100 : 0);
      const downFor = (lo) => (lo > 0 ? Math.min(DB.deposit, lo) : DB.deposit),
        fullFor = (lo, pct = 0) => (lo > 0 ? Math.round((lo - loyCut(lo, pct)) * 100) / 100 : DB.deposit);
      // The reward a new booking gets online: only when it is the customer's next visit, i.e. no other booking of
      // theirs is in progress (the same rule as the database).
      const bookLoy = () => {
        const pct = (U && LOY && +LOY.reward_percent) || 0;
        const busy = (DB.appts || []).some((a) => ["verifying", "confirmed", "waiting", "service"].includes(a.status)
          || (a.status === "pending" && a.exp && new Date(a.exp) > Date.now()));
        return pct > 0 && !busy ? pct : 0;
      };
      // "Includes your 5% loyalty reward (−₱20)." under a full payment, when there is one.
      const loyNote = (lo, pct) => (pct > 0 ? ` Includes your ${pct}% loyalty reward (−${php(loyCut(lo, pct))}).` : "");
      // TC-02: nail art and add-ons are done on top of a base service.
      const isAddOn = (s) => /add-on/i.test(s.g || ""),
        onlyAddOns = () => sel().length > 0 && sel().every(isAddOn);
      // The furthest booking step the current choices allow (after a refresh, a Back press, or only add-ons picked).
      function maxStep() {
        if (!sel().length || onlyAddOns()) return 0;
        if (B.slot == null || !B.date) return STEPS.indexOf("time");
        if (!(NAME_RE.test((B.name || "").trim()) && PH_RE.test(B.phone || "") && EMAIL_RE.test(B.email || ""))) return STEPS.indexOf("review");
        return STEPS.indexOf("confirm");
      }
      // Prevent customer double-booking: checks if the logged-in account already has a blocking booking overlapping [startMin, startMin + dur) on that date.
      function myConflict(date, startMin, dur, skipId = null) {
        if (!U || !date || !dur) return false;
        const active = ["pending", "verifying", "confirmed", "waiting", "service"];
        return (DB.appts || []).some((a) =>
          a.id !== skipId &&
          a.date === date &&
          active.includes(a.status) &&
          startMin < a.start + a.dur &&
          startMin + dur > a.start
        );
      }
      // Shift status helper: respects live Owner/Staff Off Duty & On Break overrides plus weekly day-off.
      function techShift(date, tid) {
        if (!date || !tid) return null;
        if (window.FN_SYNC && typeof window.FN_SYNC.getTechStatus === "function") return window.FN_SYNC.getTechStatus(date, tid);
        try {
          const all = JSON.parse(localStorage.getItem("taurus_tech_status_v1") || "{}");
          return (all && all[date] && all[date][String(tid)]) || null;
        } catch (e) { return null; }
      }
      function isTechOff(date, t) {
        if (!t || t.on === false) return true;
        const ov = techShift(date, t.id);
        if (ov === "off" || ov === "break") return true;
        if (ov === "on") return false;
        const dow = new Date(date + "T00:00").getDay();
        return t.off === dow;
      }
      // TC-05: why a day can't be picked, shown on the date and explained under the week.
      function dayInfo(iso, dur, tid, skipId = null) {
        const dow = new Date(iso + "T00:00").getDay(), t = tid ? TE.find((x) => x.id === tid) : null;
        if (!DB.openDays.includes(dow) || DB.off.includes(iso)) return { ok: false, tag: "Closed", why: "the salon is closed" };
        if (t && isTechOff(iso, t)) return { ok: false, tag: "Off duty", why: esc(t.n) + " is off duty" };
        if (!tid && TE.length && TE.every((x) => isTechOff(iso, x))) return { ok: false, tag: "Off duty", why: "no technicians on duty" };
        const raw = free(iso, dur, 0, tid);
        const avail = raw.filter((s) => !myConflict(iso, s, dur, skipId));
        if (avail.length) return { ok: true, tag: "", why: "" };
        const k = iso + "|" + dur + "|" + (tid || 0);
        if (SL[k] && SL[k].v === null) return { ok: false, tag: "", why: "" }; // still loading
        if (raw.length && !avail.length) return { ok: false, tag: "Booked", why: "you already have an appointment at the remaining times" };
        return iso === today() ? { ok: false, tag: "Full", why: "no times left today" } : { ok: false, tag: "Full", why: "fully booked" + (t ? " for " + esc(t.n) : "") };
      }
      // Every start time of the day; the ones that can't be booked are greyed out (already booked, customer conflict, lunch break, passed).
      function timeChips(date, dur, tid, cur, pick, skipId = null) {
        const raw = free(date, dur, 0, tid), k = date + "|" + dur + "|" + (tid || 0);
        if (SL[k] && SL[k].v === null) return '<p class="mute">Loading times…</p>';
        const f = raw.filter((t) => !myConflict(date, t, dur, skipId));
        if (!f.length) return raw.length ? '<div class="msg">You already have an appointment overlapping the remaining times on this day. Pick another day.</div>' : '<div class="msg">No times left that day. Pick another day.</div>';
        const h = DB.hours, all = [], n = new Date(), now = date === today() ? n.getHours() * 60 + n.getMinutes() : -1;
        // Every start time until closing is listed; a greyed-out time shows why it can't be picked.
        for (let t = h.o; t < h.c; t += 30) all.push(t);
        const why = (t) =>
          t <= now ? ["Passed", "This time has already passed"]
          : t + dur > h.c ? ["Past closing", `Your services would end after closing (${m2t(h.c)})`]
          : t >= h.ls && t < h.le ? ["Lunch break", `Services don't start during the lunch break (${m2t(h.ls)} to ${m2t(h.le)})`]
          : myConflict(date, t, dur, skipId) ? ["Your booking", "You already have an appointment at this time"]
          : ["Booked", "No technician is free for the whole service at this time"];
        const used = new Set(all.filter((t) => !f.includes(t)).map((t) => why(t)[0]));
        const grp = [["Morning", (x) => x < 720], ["Afternoon", (x) => x >= 720 && x < 1020], ["Evening", (x) => x >= 1020]];
        const reasons = [
          used.has("Booked") && "already booked",
          used.has("Your booking") && "overlap your existing appointment",
          used.has("Lunch break") && `fall in the lunch break (${m2t(h.ls)} to ${m2t(h.le)})`,
          used.has("Past closing") && `would end after closing (${m2t(h.c)})`,
          used.has("Passed") && "have already passed",
        ].filter(Boolean);
        const long = used.has("Past closing");
        return grp.map(([g, fn]) => {
          const L = all.filter(fn);
          return L.length ? `<h3 style="font-size:1rem;margin:.8rem 0 .2rem">${g}</h3><div class="chips" style="margin-top:0">${L.map((t) => f.includes(t)
            ? `<button class="chip ${cur === t ? "on" : ""}" onclick="${pick}${t};render()">${m2t(t)}</button>`
            : `<button class="chip taken" disabled title="${why(t)[1]}">${m2t(t)}<small class="why">${why(t)[0]}</small></button>`).join("")}</div>` : "";
        }).join("") + (reasons.length ? `<p class="daynote"><small>Greyed-out times ${reasons.join(", ").replace(/, ([^,]*)$/, " or $1")}.${long ? ` Your services take up to <b>${durT(dur)}</b> and have to finish by closing time.` : ""}</small></p>` : "");
      }
      function dayNote(days, dur, tid) {
        const L = days.map((d) => [d, dayInfo(fmt(d), dur, tid)]).filter(([, i]) => !i.ok && i.why);
        if (!L.length) return "";
        return `<p class="daynote"><small>Greyed-out days: ${L.map(([d, i]) => `<b>${bfl(fmt(d))}</b> ${i.why}`).join(" · ")}. ${tid ? "Pick another day, or choose “Any available technician” for more times." : "Please pick another day."}</small></p>`;
      }
      
      // What a service does to the customer's hands, feet or foot spa. A booking is for one person, so it can hold
      // one manicure (or extensions), one pedicure and one foot spa. Packages are read from their "Includes" text.
      // Add-ons, removals and relaxation extras (hand spa, massage, paraffin) don't take a part and can be combined freely.
      function svcParts(s) {
        if (!s || isAddOn(s) || /removal/i.test(s.g || "")) return [];
        const t = s.n + (/package/i.test(s.g || "") ? " " + (s.x || "") : ""), p = [];
        if (/\bmani(cure)?\b|extensions?\b|\bbiab\b|overlay|nail cleaning/i.test(t)) p.push("hands");
        if (/\bpedi(cure)?\b/i.test(t)) p.push("feet");
        if (/foot ?spa/i.test(t)) p.push("footspa");
        return p;
      }
      function tg(id) {
        B.sel = B.sel || [];
        if (B.sel.includes(id)) B.sel = B.sel.filter((x) => x !== id);
        else {
          // Picking a service that covers the same hands, feet or foot spa replaces the earlier pick (e.g. "Regular Mani + Pedi"
          // replaces a separate Regular Manicure and Regular Pedicure), so the same work is never booked or charged twice.
          const s = DB.SV.find((x) => x.id === id), mine = svcParts(s);
          const clash = mine.length ? sel().filter((o) => svcParts(o).some((k) => mine.includes(k))) : [];
          B.sel = [...B.sel.filter((x) => !clash.some((o) => o.id === x)), id];
          if (clash.length) {
            const names = clash.map((o) => o.n), list = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0];
            notice(`${s.n} replaced ${list}, so the same manicure, pedicure or foot spa isn't booked twice.`, { tone: "info" });
          }
        }
        B.slot = null;
        render();
      }
      function cal() {
        const n = new Date(),
          m = new Date(n.getFullYear(), n.getMonth() + (B.mo || 0), 1),
          dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(),
          t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate());
        let c = "<span></span>".repeat(m.getDay());
        for (let d = 1; d <= dim; d++) {
          const dt = new Date(m.getFullYear(), m.getMonth(), d),
            iso = fmt(dt);
          c += `<button ${dt < t0 || !DB.openDays.includes(dt.getDay()) || DB.off.includes(iso) ? "disabled" : ""} class="${B.date === iso ? "on" : ""}" onclick="B.date='${iso}';B.slot=null;render()">${d}</button>`;
        }
        return `<div class="row" style="max-width:360px"><button class="btn sm w" ${B.mo ? "" : "disabled"} onclick="B.mo=0;render()">‹</button><b>${m.toLocaleString("en", { month: "long", year: "numeric" })}</b><button class="btn sm w" onclick="B.mo=1;render()">›</button></div><div class="cal">${["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((x) => `<b>${x}</b>`).join("")}${c}</div>`;
      }
      const bfl = (d) =>
          new Date(d + "T00:00").toLocaleDateString("en", {
            weekday: "short",
            month: "short",
            day: "numeric",
          }),
        BLB = {
          svc: "Services",
          tech: "Tech",
          time: "Time",
          review: "Review",
          confirm: "Confirm",
        };
      // Services -> date & time -> available technician (only on-duty & free technicians appear).
      const bord = () => ["svc", "time", "tech", "review", "confirm"],
        bidx = (k) => bord().indexOf(k);
      const bsum = () =>
        `<div class="card"><b>Your booking</b>${
          sel().length
            ? sel()
                .map(
                  (s) =>
                    `<div class="row bkitem" style="padding:.35rem 0;border-bottom:1px solid var(--line)"><span>${s.n}<br><small>${dus(s)}</small></span><span class="bkr"><b class="pr">${prs(s)}</b>${!B.done && B.step <= bidx("review") ? `<button class="bkx" type="button" onclick="tg(${s.id})" aria-label="Remove ${esc(s.n)}" title="Remove">×</button>` : ""}</span></div>`,
                )
                .join("")
            : '<p class="mute">No services selected yet.</p>'
        }${B.tech || bidx("tech") < B.step ? `<p style="margin:.7rem 0 0"><small>Technician</small><br><b>${B.tech ? esc(te(B.tech)) : "Any available technician"}</b></p>` : ""}${B.slot != null ? `<p style="margin:.5rem 0 0"><small>Date and time</small><br><b>${bfl(B.date)} at ${m2t(B.slot)}</b></p>` : ""}${sel().length ? `<div class="row" style="margin-top:.8rem"><small>Estimated duration</small><b>${dur()}</b></div><div class="row"><small>Estimated total</small><b class="pr">${prr()}</b></div>` : ""}${sel().some(isAddOn) ? "<small>The salon confirms final nail art prices.</small>" : sel().some((s) => s.px > s.p) ? "<small>The final price within the range is confirmed at the salon.</small>" : ""}</div>`;
      function pickT(id) {
        B.warn = "";
        B.tech = id;
        render();
      }
      function book() {
        if (!U) return gate();
        if (PAY) return payView();
        if (B.done) {
          const a = B.done;
          return W(
            `<h2>${a.status === "confirmed" ? "Booking confirmed" : "Booking received"}</h2><div class="card"><p>Confirmation number <b>${a.code}</b></p><p>${a.svc}<br>${a.staff ? "with " + esc(te(a.staff)) + " · " : ""}${bfl(a.date)} at ${m2t(a.start)} · ${a.estD}<br>Estimated ${a.estP}</p><p><b>Status: ${a.status === "confirmed" ? "Confirmed" : "Awaiting deposit"}.</b> ${a.status === "confirmed" ? "Your ₱" + DB.deposit + " deposit was recorded and your time slot is reserved." : "Your time slot is held for a few minutes. Open My Appointments to pay the deposit."}</p></div><p><button class="btn" onclick="B={step:0};go(U?'mine':'home')">${U ? "View my appointments" : "Done"}</button></p>`,
          );
        }
        if (B.step > maxStep()) B.step = maxStep(); // e.g. after a refresh, or only add-ons picked
        const o = bord(),
          k = o[B.step],
          tm = true,
          tid = tm ? 0 : B.tech || 0,
          rs = tm ? "B.tech=0;" : "";
        const prog = `<div class="stepper" role="list">${o.map((x, i) => `<div class="stp ${i < B.step ? "done" : i === B.step ? "cur" : ""}" role="listitem"><span class="dot">${i < B.step ? "✓" : i + 1}</span><small>${BLB[x]}</small></div>${i < o.length - 1 ? `<i class="ln ${i < B.step ? "done" : ""}"></i>` : ""}`).join("")}</div>`;
        let h = "",
          ok = true,
          cont = true;
        if (k === "svc") {
          ok = !!sel().length && !onlyAddOns();
          const gs = GR.filter((g) => SVA().some((s) => s.g === g)),
            cat = gs.includes(B.cat) ? B.cat : gs[0];
          // Same layout as Services & Prices: pick a family first; under "Services", pills for each type.
          const fam = famOf(cat),
            famGs = (f) => gs.filter((g) => famOf(g) === f),
            picked = (L) => (B.sel || []).filter((id) => { const s = SVA().find((x) => x.id === id); return s && L.includes(s.g); }).length,
            opt = (s) => `<button class="opt ${(B.sel || []).includes(s.id) ? "on" : ""}" onclick="tg(${s.id})"><span class="svr"><img class="svt" src="${svImg(s)}" alt="" loading="lazy"><span><b>${esc(s.n)}</b><br><small>${dus(s)}</small></span></span><b class="pr">${prs(s)}</b></button>`,
            showGs = fam === "Services" ? [cat] : famGs(fam);
          h = `<h3>Select services</h3><small>You can pick more than one.</small><div class="bkfam svfam" role="tablist">${FAM.map((f) => f[0]).filter((f) => famGs(f).length).map((f) => { const n = picked(famGs(f)); return `<button role="tab" class="chip ${fam === f ? "on" : ""}" onclick="B.cat='${famGs(f)[0]}';render()">${f}${n ? ` <small>(${n} picked)</small>` : ""}</button>`; }).join("")}</div>${fam === "Services" ? `<div class="svjump bkjump">${famGs("Services").map((g) => { const n = picked([g]); return `<button class="jchip ${cat === g ? "on" : ""}" onclick="B.cat='${g}';render()">${esc(g)}${n ? ` · ${n}` : ""}</button>`; }).join("")}</div>` : ""}${showGs.map((g) => `${showGs.length > 1 ? `<h4 class="bkgh">${esc(g)}</h4>` : ""}${GN[g] ? `<small>${GN[g]}</small>` : ""}<div class="sg" style="margin-top:.6rem">${SVA().filter((s) => s.g === g).map(opt).join("")}</div>`).join("")}${sel().some((s) => /Add-Ons/.test(s.g)) ? `<div class="msg ok">The final nail art price is confirmed after the salon reviews your reference design.</div><b style="display:block;margin-top:.8rem;font-size:.9rem">Reference photo (optional)</b>${dropZone({ id: "bref", accept: "image/*", onchange: "B.refFile=this.files[0]||null;B.ref=this.files[0]?this.files[0].name:'';render()", file: B.refFile || (B.ref ? { name: B.ref } : null), title: "Drop your design photo here or <u>browse</u>", hint: "Any image of the nail art you want. It helps the salon confirm the price." })}` : ""}`;
          if (onlyAddOns()) {
            const base = gs.find((g) => !/add-on/i.test(g)) || gs[0];
            h += `<div class="msg">Nail art and add-ons are done on top of another service. Please add a base service first, such as a manicure, pedicure, gel or extensions.</div><p style="margin:.4rem 0 0"><button class="btn sm w" onclick="B.cat='${esc(base)}';render()">Choose a base service</button></p>`;
          }
        }
        if (k === "tech") {
          // Only include technicians who are on duty (not weekly day-off / Off Duty / On Break) AND actually free at B.date + B.slot.
          const onDuty = TE.filter((t) => !isTechOff(B.date, t));
          const durM = dmax();
          const L0 = onDuty.filter((t) => free(B.date, durM, 0, t.id).includes(B.slot));
          const loadingTechs = onDuty.some((t) => {
            const sk = B.date + "|" + durM + "|" + t.id;
            return SL[sk] && SL[sk].v === null;
          });
          if (B.tech && !L0.some((t) => t.id === B.tech)) B.tech = 0;
          // TC-01: technicians who can't take this time stay in the list, greyed out with the reason, and can't be picked.
          const offList = loadingTechs ? [] : TE.filter((t) => !L0.includes(t));
          const offCard = (t) => {
            const tag = isTechOff(B.date, t) ? "Not working this day" : `Booked at ${m2t(B.slot)}`;
            return `<button class="opt off" type="button" disabled aria-disabled="true" title="${esc(t.n)} can't take ${m2t(B.slot)} on ${bfl(B.date)}"><span class="tech-opt-in"><span class="tech-opt-av">${esc(initialsOf(t.n))}</span><span class="tech-opt-body"><span class="offTag">${tag}</span><br><b>${esc(t.n)}</b><br><small>${esc(t.sp)}</small></span></span></button>`;
          };
          const offHtml = offList.length ? `<h3 style="font-size:1rem;margin:1.1rem 0 .4rem">Not available at ${m2t(B.slot)}</h3><div class="sg">${offList.map(offCard).join("")}</div>` : "";
          if (loadingTechs && !L0.length) {
            ok = false;
            h = `<h3>Technicians available at ${m2t(B.slot)}</h3><p class="mute">Checking available technicians…</p>`;
          } else if (!L0.length) {
            ok = false;
            h = `<h3>Technicians available at ${m2t(B.slot)}</h3><div class="msg">No technicians are available for ${bfl(B.date)} at ${m2t(B.slot)}. Please go back and choose another date or time.</div>${offHtml}`;
          } else {
            // Rank only available technicians by how many of the chosen services match their specialty; off-duty and full technicians are excluded.
            const picked = sel(), sc = Object.fromEntries(L0.map((t) => [t.id, techFit(t, picked)]));
            const top = Math.max(0, ...Object.values(sc).map((x) => x.n));
            const L = [...L0].sort((x, y) => sc[y.id].n - sc[x.id].n);
            const best = L.filter((t) => top > 0 && sc[t.id].n === top), good = L.filter((t) => !best.includes(t) && sc[t.id].n > 0), rest = L.filter((t) => !sc[t.id].n);
            const card = (t, b) => {
              const tr = techRatingStats(t.id);
              const starLine = tr.cnt
                ? `<div class="tech-rate-row"><span class="tech-rate-pill">${starSvg(true, 13)} ${tr.avg} <small>(${tr.cnt} review${tr.cnt === 1 ? "" : "s"})</small></span><span class="tech-rev-link" onclick="event.stopPropagation();showTechReviews(${t.id})">Read reviews</span></div>`
                : `<div class="tech-rate-row"><small class="mute">${starSvg(false, 13)} No reviews yet</small></div>`;
              return `<button class="opt ${B.tech === t.id ? "on" : ""}${b === 2 ? " best" : ""}" onclick="pickT(${t.id})"><span class="tech-opt-in"><span class="tech-opt-av">${esc(initialsOf(t.n))}</span><span class="tech-opt-body">${b === 2 ? '<span class="bestTag">★ Best match</span><br>' : ""}<b>${esc(t.n)}</b><br><small>${esc(t.sp)}</small>${starLine}${b ? `<small class="bestWhy" style="display:block;margin-top:.2rem">${b === 2 ? "Great" : "Good"} for ${esc(sc[t.id].names.join(", "))}</small>` : ""}</span></span></button>`;
            };
            h = `<h3>Technicians available on ${bfl(B.date)} at ${m2t(B.slot)}</h3><small class="mute">Specialties are suggestions: every technician you can pick here can do your services. Technicians who are booked or not working are greyed out below.</small>${best.length ? `<p class="mute" style="margin:.4rem 0 .6rem">Recommended for your services</p><div class="sg">${best.map((t) => card(t, 2)).join("")}</div>${good.length ? `<h3 style="font-size:1rem;margin:1.1rem 0 .4rem">Also a good fit</h3><div class="sg">${good.map((t) => card(t, 1)).join("")}</div>` : ""}<h3 style="font-size:1rem;margin:1.1rem 0 .4rem">Other available technicians</h3>` : ""}<div class="sg" style="margin-top:.6rem"><button class="opt ${!B.tech ? "on" : ""}" onclick="pickT(0)"><span><b>Any available technician</b><br><small>We will assign the best fit</small></span></button>${(best.length ? rest : L).map((t) => card(t, 0)).join("")}</div>${offHtml}`;
          }
        }
        if (k === "time") {
          ok = B.slot != null;
          const t0 = new Date();
          t0.setHours(0, 0, 0, 0);
          const days = [...Array(7)].map((_, i) => {
              const d = new Date(t0);
              d.setDate(d.getDate() + (B.ds || 0) * 7 + i);
              return d;
            }),
            f = B.date ? free(B.date, dmax(), 0, tid) : [],
            grp = [
              ["Morning", (x) => x < 720],
              ["Afternoon", (x) => x >= 720 && x < 1020],
              ["Evening", (x) => x >= 1020],
            ];
          h = `<h3>Select date and time</h3><small>Estimated duration: ${dur()}${tid ? " · with " + esc(te(tid)) : ""}</small><div class="row" style="margin-top:.6rem"><button class="btn sm w" ${B.ds ? "" : "disabled"} onclick="B.ds--;render()" aria-label="Previous week">‹</button><b>${bfl(fmt(days[0]))} to ${bfl(fmt(days[6]))}</b><button class="btn sm w" ${(B.ds || 0) >= 7 ? "disabled" : ""} onclick="B.ds=(B.ds||0)+1;render()" aria-label="Next week">›</button></div><div class="dstrip">${days
            .map((d) => {
              const iso = fmt(d);
              const di = dayInfo(iso, dmax(), tid);
              return `<button class="chip ${B.date === iso ? "on" : ""}" ${di.ok ? "" : "disabled"} ${di.why ? `title="${di.why}"` : ""} onclick="${rs}B.date='${iso}';B.slot=null;render()"><small>${DN[d.getDay()]}</small><br><b>${d.getDate()}</b>${di.tag ? `<small class="why">${di.tag}</small>` : ""}</button>`;
            })
            .join(
              "",
            )}</div>${dayNote(days, dmax(), tid)}${B.warn ? `<div class="msg">${B.warn}</div>` : ""}${
            B.date
              ? `<p class="daypick" style="margin:.9rem 0 0;font-weight:600">Times on ${bfl(B.date)}</p>` + timeChips(B.date, dmax(), tid, B.slot, `${rs}B.warn='';B.slot=`)
              : '<p class="mute">Pick a day to see the available times.</p>'
          }`;
        }
        if (k === "review") {
          // The booking and contact details are shown as-is (read-only); only the note is typed here.
          // A field is asked for only when the account doesn't have a usable value yet.
          const n = B.name ?? (U ? U.name : ""), p = B.phone ?? (U ? U.phone : ""), e = B.email ?? (U ? U.email : ""),
            sN = !NAME_RE.test((n || "").trim()), sP = !PH_RE.test(p || ""), sE = !EMAIL_RE.test(e || ""),
            row = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
          h = `<h3>Review your booking</h3><small>Check the details below, then add a note for the salon if you need to.</small><div class="card" style="margin:.8rem 0"><dl class="sumlist" style="margin:0">${row("Services", sel().map((s) => esc(s.n)).join(", "))}${row("Technician", B.tech ? esc(te(B.tech)) : "Any available technician")}${row("Date &amp; time", B.date && B.slot != null ? `${bfl(B.date)} at ${m2t(B.slot)}` : "")}${row("Estimated duration", dur())}${row("Estimated total", prr())}${sN ? "" : row("Name", esc(n))}${sP ? "" : row("Mobile", esc(fmtPhone(p)))}${sE ? "" : row("Email", esc(e))}</dl><small class="mute">Your name and contact details come from your account. To change them, go to Account.</small></div>${sN && !(n || "").trim() ? `<div class="msg ok">We don't have your name on file yet. Enter it once and we will remember it for your next bookings.</div>` : ""}${p && sP ? `<div class="msg">Your saved mobile number "${esc(p)}" is not a complete 11-digit number. Please enter it again.</div>` : ""}${sN ? fld("b_n", "Name", "text", n) : ""}${sP ? phoneFld("b_p", "Mobile number", (p || "").replace(/\D/g, "").slice(0, 11)) : ""}${sE ? fld("b_e", "Email", "email", e) : ""}<label for="b_t">Note for the salon (optional)</label><textarea id="b_t" rows="3" maxlength="500" placeholder="e.g. design ideas, allergies, or anything the technician should know">${esc(B.notes || "")}</textarea>${B.err ? `<div class="msg">${B.err}</div>` : ""}`;
        }
        if (k === "confirm") {
          const lo = sm("p"), hi = sm("p", "px"), dn = needsDown(lo), opt = dn ? B.opt || "down" : (B.opt = "full"), bl = bookLoy();
          const fullTxt = (lo === hi ? "Pay the whole estimated amount now." : "Pay the starting price now. Any difference is settled at the salon.") + loyNote(lo, bl);
          // TC-04: when the total is at or below the down payment there is nothing to choose, so show a plain summary.
          h = (dn
            ? `<h3>How much would you like to pay now?</h3><small>You pay by GCash on the next screen.</small><div class="sg" style="margin-top:.6rem">${payOpt("down", opt, "Down payment", "Reserve your slot now and pay the rest at the salon." + (bl ? ` Your ${bl}% loyalty reward comes off the bill at the salon.` : ""), downFor(lo), "B.opt")}${payOpt("full", opt, "Full payment", fullTxt, fullFor(lo, bl), "B.opt")}</div>`
            : `<h3>Payment summary</h3><small>You pay by GCash on the next screen.</small><div class="card paysum" style="margin-top:.6rem"><div class="row"><span><b>Full payment</b><br><small>${lo === hi ? `Bookings under ₱${DP_MIN} don't need a down payment, so you pay the full amount now.` : `Bookings under ₱${DP_MIN} don't need a down payment. You pay the starting price now; any difference is settled at the salon.`}${loyNote(lo, bl)}</small></span><b class="pr">${php(fullFor(lo, bl))}</b></div></div>`)
            + `<div class="card" style="margin-top:.8rem"><p style="margin:0">After you confirm, we hold your slot for <b>${DB.hold} minutes</b> while you send the payment and upload your receipt. Your booking is confirmed once the salon has checked your payment.</p></div>${B.err ? `<div class="msg">${B.err}</div>` : ""}<p class="mute">${dn ? "The down payment is deducted from your final bill and may be forfeited if you cancel." : "Your payment is deducted from your final bill and may be forfeited if you cancel."}</p>`;
        }
        // Back / Continue sit under the floating "Your booking" card, so they stay in view while you scroll the list.
        const nav = `<p class="bknav">${B.step ? '<button class="btn w" onclick="B.step--;render();scrollTo(0,0)">Back</button>' : ""}${!cont ? "" : k === "review" ? '<button class="btn" onclick="det()">Continue</button>' : k === "confirm" ? `<button class="btn" ${B.busy ? "disabled" : ""} onclick="askSubmit()">${B.busy ? "Please wait..." : "Continue to payment"}</button>` : `<button class="btn" ${ok ? "" : "disabled"} onclick="B.step++;render();scrollTo(0,0)">Continue</button>`}</p>`;
        return `<section class="sec"><div class="wrap" style="max-width:1240px"><h2>Book an appointment</h2>${prog}<div class="bk"><div>${h}</div><div class="bkside">${bsum()}${nav}</div></div></div></section>`;
      }
      function det() {
        const val = (id, cur) => { const el = $("#" + id); return (el ? el.value : cur || "").trim(); };
        B.name = val("b_n", B.name ?? (U ? U.name : ""));
        B.phone = val("b_p", B.phone ?? (U ? U.phone : ""));
        B.email = val("b_e", B.email ?? (U ? U.email : ""));
        B.notes = val("b_t", "");
        const bad = !NAME_RE.test(B.name) ? ["b_n", "Enter your name (letters only, at least 2 characters)."]
          : !PH_RE.test(B.phone) ? ["b_p", B.phone.length < 11 ? `Your mobile number must be complete: 11 digits (you entered ${B.phone.length}).` : "Mobile numbers start with 09 and use numbers only."]
          : !EMAIL_RE.test(B.email) ? ["b_e", "Enter a valid email address."] : null;
        if (bad) {
          B.editC = 1; B.err = bad[1]; render(); shake(bad[0]);
          const el = document.getElementById(bad[0]); el && el.focus();
          return;
        }
        B.err = "";
        // Security check: the customer confirms every detail before the slot is reserved.
        ask("Please confirm your booking details",
          `<p class="mute" style="margin-top:0">Make sure everything below is correct before you continue.</p><dl class="sumlist"><dt>Name</dt><dd>${esc(B.name)}</dd><dt>Mobile</dt><dd>${esc(fmtPhone(B.phone))}</dd><dt>Email</dt><dd>${esc(B.email)}</dd><dt>Services</dt><dd>${sel().map((s) => esc(s.n)).join(", ")}</dd><dt>Date &amp; time</dt><dd>${bfl(B.date)} at ${m2t(B.slot)}</dd><dt>Technician</dt><dd>${B.tech ? esc(te(B.tech)) : "Any available technician"}</dd><dt>Estimate</dt><dd>${prr()} · ${dur()}</dd>${B.notes ? `<dt>Notes</dt><dd>${esc(B.notes)}</dd>` : ""}</dl>`,
          "Yes, details are correct", "detOk()", "Edit details");
      }
      function detOk() {
        modal();
        // Older accounts without a saved name/phone (or an invalid one): remember it so we never ask again.
        if (U && (!U.name || !PH_RE.test(U.phone || ""))) {
          const patch = {};
          if (!U.name) patch.full_name = B.name;
          if (!PH_RE.test(U.phone || "")) patch.phone = B.phone;
          FN.raw.saveProfile(patch).then((r) => Object.assign(U, { name: r.full_name || U.name, phone: r.phone || U.phone })).catch(() => {});
        }
        B.editC = 0;
        B.step = bidx("confirm");
        render();
      }
      function askSubmit() {
        if (B.busy) return;
        const lo = sm("p"), opt = payOptFor(lo, B.opt), amt = opt === "full" ? fullFor(lo, bookLoy()) : downFor(lo);
        B.opt = opt;
        ask("Reserve this appointment?",
          `<p>${sel().map((s) => esc(s.n)).join(", ")}<br><b>${bfl(B.date)} at ${m2t(B.slot)}</b></p><label class="agree"><input type="checkbox" id="agree" onchange="$('#dlg_yes').disabled=!this.checked"> I will send ${php(amt)} and upload the receipt within ${DB.hold} minutes. I understand ${needsDown(lo) ? "the down payment" : "this payment"} may be forfeited if I cancel.</label>`,
          "Reserve my slot", "modal();submitB()", "Not yet");
        $("#dlg_yes").disabled = true;
      }
      /* ---------- My Appointments: tabs + sort by date/time (or service, price, status) ---------- */
      let MS = ""; // chosen sort; "" = the natural order for the tab
      const SORTS = {
        "date-asc": ["Date & time: soonest first", (x, y) => key(x).localeCompare(key(y))],
        "date-desc": ["Date & time: latest first", (x, y) => key(y).localeCompare(key(x))],
        svc: ["Service name (A-Z)", (x, y) => x.svc.localeCompare(y.svc) || key(x).localeCompare(key(y))],
        "price-desc": ["Price: highest first", (x, y) => y.price - x.price || key(x).localeCompare(key(y))],
        "price-asc": ["Price: lowest first", (x, y) => x.price - y.price || key(x).localeCompare(key(y))],
        status: ["Status", (x, y) => (LB[x.status] || "").localeCompare(LB[y.status] || "") || key(x).localeCompare(key(y))],
      };
      const sortKey = () => MS || (MT === "Upcoming" ? "date-asc" : "date-desc");
      const dateBox = (a) => {
        const d = new Date(a.date + "T00:00");
        return `<div class="dbox"><small>${d.toLocaleDateString("en", { month: "short" }).toUpperCase()}</small><b>${d.getDate()}</b><small>${DN[d.getDay()]}</small></div>`;
      };
      function mine() {
        if (!U) return gate();
        if (RSC) return reschedView();
        const L = DB.appts.filter((a) => a.uid === U.id),
          T = {
            Upcoming: L.filter((a) => ["pending", "verifying", "confirmed", "waiting", "service"].includes(a.status)),
            Completed: L.filter((a) => a.status === "completed"),
            Cancelled: L.filter((a) => ["cancelled", "noshow", "expired", "voided"].includes(a.status)),
          },
          sk = sortKey(),
          list = [...T[MT]].sort(SORTS[sk][1]);
        const nx = DB.appts.filter((a) => a.uid === U.id && ["pending", "verifying", "confirmed", "waiting"].includes(a.status) && a.date >= today()).sort((x, y) => key(x).localeCompare(key(y)))[0];
        const unrated = T.Completed.find((a) => !MY_REV[a.id]);
        const ratePrompt = unrated
          ? `<div class="card rate-banner"><div class="row" style="justify-content:space-between;align-items:center;gap:.8rem;flex-wrap:wrap"><div class="row" style="gap:.75rem;align-items:center"><span class="tech-opt-av">${esc(initialsOf(unrated.staff ? te(unrated.staff) : "FN"))}</span><div><small class="loy-kicker">SHARE YOUR EXPERIENCE</small><h3 style="margin:.12rem 0 .15rem">How was your visit${unrated.staff ? " with " + esc(te(unrated.staff)) : ""}?</h3><small class="mute">${esc(unrated.svc)} · ${bfl(unrated.date)}</small></div></div><div class="row" style="gap:.25rem;align-items:center">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="rate-star-btn" onclick="openRate('${unrated.id}',${n})" aria-label="Rate ${n} out of 5 stars" title="Rate ${n}/5 stars">${starSvg(true, 22)}</button>`).join("")}<button type="button" class="btn sm" style="margin-left:.35rem" onclick="openRate('${unrated.id}')">Write feedback</button></div></div></div>`
          : "";
        return W(
          `<h2>Hello, ${esc(U.name || U.user)}</h2>${ratePrompt}${loyaltyCardHtml()}<div class="card next"><div class="next-b"><small>Next appointment</small>${nx ? `<h3 style="margin:.3rem 0">${esc(nx.svc)}</h3><p style="margin:0">${bfl(nx.date)} at ${m2t(nx.start)} ${pill(nx.status)}<br><small>Confirmation ${esc(nx.code)}</small></p>` : '<p class="mute" style="margin:.3rem 0 0">You have no upcoming appointments.</p>'}</div>${nx ? `<button class="btn sm w next-d" onclick="apptDetails('${nx.id}')">Show details ${ic("chevron-right")}</button>` : ""}</div><h2 style="margin-top:1.4rem">My Appointments</h2><div class="tabs">${Object.keys(T).map((t) => `<button class="${MT === t ? "on" : ""}" onclick="MT='${t}';MS='';render()">${t} (${T[t].length})</button>`).join("")}</div>
<div class="sortbar"><label for="msort">Sort by</label><select id="msort" onchange="MS=this.value;render()">${Object.entries(SORTS).map(([k, [l]]) => `<option value="${k}" ${k === sk ? "selected" : ""}>${l}</option>`).join("")}</select><small>${list.length} appointment${list.length === 1 ? "" : "s"}</small></div>
${list.map((a) => `<div class="card appt">${dateBox(a)}<div class="appt-b"><div class="row"><b>${esc(a.svc)}</b>${pill(a.status)}</div><small>${ic("clock")} ${m2t(a.start)} to ${m2t(a.start + a.dur)} · ${a.estD}${a.staff ? " · with " + esc(te(a.staff)) : ""}</small><br><small>${a.estP || php(a.price)} · Confirmation <b>${esc(a.code)}</b></small>${apptActs(a)}</div></div>`).join("") || '<p class="mute">Nothing here yet.</p>'}`,
          720,
        );
      }

      /* ---------- Account Information ---------- */
      const acctInfo = () => {
        const a = parseAddr(U.addr);
        return { name: U.name || "", username: U.username || "", phone: U.phone || "", email: U.email || "", ...a };
      };
      const ACCT_LABEL = { name: "Full name", username: "Username", phone: "Mobile number", email: "Email", address: "Address" };
      function acct() {
        if (!U) return gate();
        const v = acctInfo(), opt = (L) => L.map((x) => `<option value="${esc(x)}">`).join("");
        const f = (id, l, val, attrs = "", help = "") => `<label for="${id}">${l}</label><input id="${id}" value="${esc(val)}" ${attrs}><small class="fhint" id="${id}_h">${help}</small>`;
        return W(
          `<h2>Account Information</h2><p class="mute">Update your details below, then press <b>Save changes</b>. You'll be asked to confirm before anything is saved.</p>
<div class="card acct"><h3>Profile</h3>
<div class="avrow"><div id="avbig">${avHtml("avbig", initials())}</div><div class="avside"><b>Profile picture</b><small class="mute">Choose a photo from your device. JPG, PNG or WebP, up to 10 MB. It's cropped to a circle.</small>${dropZone({ id: "a_pic", accept: "image/jpeg,image/png,image/webp", onchange: "pickAvatar(this)", title: "Drop a photo here or <u>browse</u>", hint: "Saved right away" })}<span id="avrm">${U.avatar ? '<button class="btn w sm" type="button" onclick="askRemoveAvatar()">Remove photo</button>' : ""}</span><div id="avmsg"></div></div></div>
${f("a_n", "Full name", v.name, 'autocomplete="name" maxlength="60"', "Letters, spaces, dots, apostrophes and hyphens.")}
${f("a_u", v.username ? "Username" : 'Username <small class="mute">(optional)</small>', v.username, 'autocomplete="username" autocapitalize="none" maxlength="20" onblur="checkUser()"', "3-20 letters, numbers, dots or underscores. You can log in with it.")}
</div>
<div class="card acct"><h3>Contact</h3>
${phoneFld("a_p", "Mobile number", v.phone.replace(/\D/g, "").slice(0, 11))}${v.phone && !PH_RE.test(v.phone) ? `<div class="msg">Your saved number "${esc(v.phone)}" is not a complete 11-digit mobile number. Please correct it.</div>` : ""}
${f("a_e", "Email", v.email, 'type="email" autocomplete="email" maxlength="120"', "Changing it sends a confirmation link to the new address.")}
${U.pendingEmail ? `<div class="msg ok">Waiting for you to confirm <b>${esc(U.pendingEmail)}</b>. Open the link we emailed, then log in again.</div>` : ""}
</div>
<div class="card acct"><h3>Address</h3><small class="mute">Optional, but if you add one, fill in every line.</small>
${f("a_st", "House / unit no. and street", v.street, 'autocomplete="address-line1" maxlength="120" placeholder="e.g. 12 Sampaguita St., Unit 3B"')}
<div class="two-col"><div>${f("a_bg", "Barangay", v.brgy, 'maxlength="60" placeholder="e.g. Teachers Village East"')}</div><div>${f("a_ct", "City / municipality", v.city, 'list="dl_city" autocomplete="address-level2" maxlength="60" placeholder="e.g. Quezon City"')}</div></div>
<div class="two-col"><div>${f("a_pv", "Province / region", v.prov, 'list="dl_prov" autocomplete="address-level1" maxlength="60" placeholder="e.g. Metro Manila"')}</div><div>${numFld("a_zip", "ZIP code", v.zip, 4, "e.g. 1101", "4-digit ZIP code")}</div></div>
<datalist id="dl_city">${opt(NCR)}</datalist><datalist id="dl_prov">${opt(PROVINCES)}</datalist>
</div>
<div class="card acct"><h3>Password <small class="mute">(optional for Google accounts)</small></h3>
<small class="mute" style="display:block;margin-bottom:.5rem">Set or update your password so you can log in using your email/username and password anytime.</small>
<label for="a_pw">New password</label><div class="pwrow"><input id="a_pw" type="password" autocomplete="new-password" placeholder="At least 8 characters" maxlength="72"><button class="eye" type="button" onclick="togglePassword('a_pw',this)">Show</button></div>
<label for="a_pw2">Confirm new password</label><div class="pwrow"><input id="a_pw2" type="password" autocomplete="new-password" placeholder="Type it again" maxlength="72"><button class="eye" type="button" onclick="togglePassword('a_pw2',this)">Show</button></div>
<div id="apwmsg"></div>
<p style="margin:.7rem 0 0"><button class="btn w sm" type="button" onclick="saveAcctPassword()">Save password</button></p>
</div>
<div id="ae"></div><p class="savebar"><button class="btn" onclick="saveA()">Save changes</button> <button class="btn w" onclick="render()">Discard edits</button></p>`,
          560,
        );
      }
      async function saveAcctPassword() {
        const w = ($("#a_pw") || {}).value || "", w2 = ($("#a_pw2") || {}).value || "", msg = $("#apwmsg");
        const setMsg = (t, ok) => { if (msg) msg.innerHTML = `<div class="msg ${ok ? "ok" : ""}" style="margin-top:.5rem">${t}</div>`; };
        const failed = pwResults(w).filter((r) => !r[1]).map((r) => r[0]);
        if (failed.length) return setMsg("Your password still needs: " + failed.map((t) => t[0].toLowerCase() + t.slice(1)).join(", ") + ".", false);
        if (w !== w2) return setMsg("The two passwords do not match.", false);
        try {
          await FN.updatePassword(w);
          if ($("#a_pw")) $("#a_pw").value = "";
          if ($("#a_pw2")) $("#a_pw2").value = "";
          setMsg("✓ Password saved! You can now log in with your email/username and password.", true);
        } catch (e) { setMsg(esc(e.message || "Could not update password."), false); }
      }
      function avRefresh(msg, ok) {
        const big = document.getElementById("avbig"), rm = document.getElementById("avrm"), m = document.getElementById("avmsg"), hd = document.querySelector(".prof-b .av");
        if (big) big.innerHTML = avHtml("avbig", initials());
        if (hd) hd.outerHTML = avHtml("av", initials());
        if (rm) rm.innerHTML = U.avatar ? '<button class="btn w sm" type="button" onclick="askRemoveAvatar()">Remove photo</button>' : "";
        if (m) m.innerHTML = msg ? `<div class="msg ${ok ? "ok" : ""}">${msg}</div>` : "";
        const z = document.querySelector(".avside .dz");
        if (z) z.outerHTML = dropZone({ id: "a_pic", accept: "image/jpeg,image/png,image/webp", onchange: "pickAvatar(this)", title: "Drop a photo here or <u>browse</u>", hint: "Saved right away" });
      }
      async function pickAvatar(el) {
        const file = el.files && el.files[0];
        if (!file) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return avRefresh("That file type isn't accepted. Choose a JPG, PNG or WebP photo.");
        if (file.size > 10 * 1024 * 1024) return avRefresh(`That photo is ${(file.size / 1048576).toFixed(1)} MB. Choose one that is 10 MB or smaller.`);
        try {
          const p = await FN.setAvatar(file);
          U.avatar = FN.avatarUrl(p.avatar_path);
          avRefresh("✓ Profile picture updated.", true);
        } catch (e) { avRefresh(esc(e.message || "We couldn't upload your photo. Please try again.")); }
      }
      function askRemoveAvatar() {
        ask("Remove your profile picture?", '<p class="mute" style="margin-top:0">Your initials will show instead. You can add a new photo any time.</p>', "Remove photo", "modal();removeAvatarNow()", "Keep it");
      }
      async function removeAvatarNow() {
        try { await FN.removeAvatar(); U.avatar = ""; avRefresh("Profile picture removed.", true); }
        catch (e) { avRefresh(esc(e.message || "We couldn't remove your photo. Please try again.")); }
      }
      async function checkUser() {
        const u = ($("#a_u").value || "").trim();
        if (!u || u === (U.username || "")) return hint("a_u", "3-20 letters, numbers, dots or underscores. You can log in with it.");
        if (!USER_RE.test(u)) return hint("a_u", "Use 3-20 letters, numbers, dots or underscores (no spaces).", "err");
        try { const ok = await FN.raw.usernameAvailable(u); hint("a_u", ok ? "✓ Username is available" : "That username is already taken.", ok ? "good" : "err"); } catch (e) { /* checked again on save */ }
      }
      // Reads + validates the form. Returns { errors: [[fieldId, message]], next, changes }.
      function readAcct() {
        const g = (id) => ($("#" + id).value || "").trim().replace(/\s+/g, " ");
        const next = { name: g("a_n"), username: g("a_u"), phone: g("a_p"), email: g("a_e").toLowerCase(), street: g("a_st"), brgy: g("a_bg"), city: g("a_ct"), prov: g("a_pv"), zip: g("a_zip") };
        const cur = acctInfo(), errors = [];
        if (!NAME_RE.test(next.name)) errors.push(["a_n", "Enter your full name (letters only, at least 2 characters)."]);
        if (next.username ? !USER_RE.test(next.username) : cur.username) errors.push(["a_u", next.username ? "Use 3-20 letters, numbers, dots or underscores (no spaces)." : "Enter a username."]);
        if (!PH_RE.test(next.phone)) errors.push(["a_p", /\D/.test(next.phone) ? "Numbers only." : next.phone.length !== 11 ? `Enter all 11 digits (you have ${next.phone.length}).` : "Mobile numbers start with 09."]);
        if (!EMAIL_RE.test(next.email)) errors.push(["a_e", "Enter a valid email address, e.g. you@example.com."]);
        const anyAddr = next.street || next.brgy || next.city || next.prov || next.zip;
        if (anyAddr) [["street", "a_st"], ["brgy", "a_bg"], ["city", "a_ct"], ["prov", "a_pv"], ["zip", "a_zip"]].forEach(([k, id]) => { const m = ADDR_CHECK[k](next[k]); if (m) errors.push([id, m]); });
        const addrNext = anyAddr ? fmtAddr(next) : "", addrCur = (U.addr || "").trim();
        const changes = [];
        if (next.name !== cur.name) changes.push(["name", cur.name, next.name]);
        if (next.username !== cur.username) changes.push(["username", cur.username, next.username]);
        if (next.phone !== cur.phone) changes.push(["phone", fmtPhone(cur.phone), fmtPhone(next.phone)]);
        if (next.email !== cur.email.toLowerCase()) changes.push(["email", cur.email, next.email]);
        if (addrNext !== addrCur && !(anyAddr === "" && !addrCur)) changes.push(["address", addrCur, addrNext]);
        return { errors, next, changes, addrNext };
      }
      let PEND = null;
      function saveA() {
        $("#ae").innerHTML = "";
        document.querySelectorAll(".acct .bad").forEach((el) => el.classList.remove("bad"));
        const r = readAcct();
        if (r.errors.length) {
          r.errors.forEach(([id, m]) => { hint(id, m, "err"); shake(id); });
          document.getElementById(r.errors[0][0]).focus();
          const addrErr = r.errors.some(([id]) => ["a_st", "a_bg", "a_ct", "a_pv", "a_zip"].includes(id));
          return err(`Please fix ${r.errors.length === 1 ? "the highlighted field" : r.errors.length + " highlighted fields"} before saving.${addrErr ? " An address needs every line filled in (house and street, barangay, city, province and ZIP code), or leave all of them blank." : ""}`);
        }
        if (!r.changes.length)
          return modal(`<div class="dlg"><div class="dlg-ic">i</div><h3>No changes to save</h3><p>Everything is the same as what's already saved on your account.</p>${MF('<button class="btn" onclick="modal()">OK</button>')}</div>`);
        PEND = r;
        ask("Save these changes?",
          `<p class="mute" style="margin-top:0">Please review your changes:</p><dl class="sumlist chg">${r.changes.map(([k, o, n]) => `<dt>${ACCT_LABEL[k]}</dt><dd><s>${esc(o) || "<i>empty</i>"}</s><br>${esc(n) || "<i>removed</i>"}</dd>`).join("")}</dl>`,
          "Save changes", "doSaveA()", "Cancel");
      }
      async function doSaveA() {
        const r = PEND; PEND = null;
        modal();
        if (!r) return;
        const keys = r.changes.map((c) => c[0]), patch = {}, done = [], failed = [];
        let emailPending = false;
        try {
          // Uniqueness checks first, so nothing is half-saved.
          if (keys.includes("username") && r.next.username && !(await FN.usernameAvailable(r.next.username))) { hint("a_u", "That username is already taken.", "err"); shake("a_u"); return err("That username is already taken. Try another one."); }
          if (keys.includes("email") && (await FN.emailInUse(r.next.email)) === true) { hint("a_e", "That email is already used by another account.", "err"); shake("a_e"); return err("That email is already used by another account."); }
          if (keys.includes("name")) patch.full_name = r.next.name;
          if (keys.includes("username")) patch.username = r.next.username || null;
          if (keys.includes("phone")) patch.phone = r.next.phone;
          if (keys.includes("address")) patch.address = r.addrNext || null;
          if (Object.keys(patch).length) { await FN.saveProfile(patch); done.push(...keys.filter((k) => k !== "email")); }
        } catch (e) { failed.push(["Profile", e.message]); }
        if (keys.includes("email")) {
          try { emailPending = (await FN.changeEmail(r.next.email)).pending; done.push("email"); if (emailPending) U.pendingEmail = r.next.email; }
          catch (e) { failed.push(["Email", e.message]); }
        }
        // Re-read from the database so what you see is exactly what was stored (and what you'll see after a refresh).
        try { setU(await FN.myProfile()); } catch (e) { /* keep local copy */ }
        if (done.includes("phone") && U.phone !== r.next.phone) failed.push(["Mobile number", "We couldn't save your new number. Please try again."]);
        render();
        if (failed.length) {
          err(failed.map(([w, m]) => w + ": " + m).join(" "));
          if (!done.length) return;
        }
        const names = done.map((k) => ACCT_LABEL[k]);
        $("#ae").innerHTML += `<div class="msg ok">✓ Saved: ${names.join(", ")}.</div>`;
        modal(`<div class="dlg">${tick}<h3>Changes saved</h3><p>${names.join(", ")} ${names.length === 1 ? "was" : "were"} updated successfully.${emailPending ? `<br><br>We sent a confirmation link to <b>${esc(r.next.email)}</b>. Your login email changes after you open it.` : ""}</p>${MF('<button class="btn" onclick="modal()">Done</button>')}</div>`);
      }
      const PG = () => ({
        home,
        services,
        gallery: () => gallery(),
        about,
        privacy,
        terms,
        login,
        signup,
        forgot,
        reset,
        book,
        mine,
        acct,
      });
      function render() {
        const y = window.scrollY;
        const logo =
          '<a class="logo" href="#/" onclick="event.preventDefault();go(\'home\')" aria-label="Fairytale Nails, home"><img src="img/logo.png" alt="Fairytale Nails, nail art studio" width="448" height="168"></a>';
        const ct = DB.contact || {};
        const topbar = P !== "home" ? "" : `<div class="topbar noprint"><span>${ct.address ? ic("map-pin") + " " + esc(ct.address) + " · " : ""}${hoursLine()}</span>${ct.phone ? `<a href="tel:${esc(ct.phone.replace(/[^\d+]/g, ""))}">${ic("phone")} ${esc(ct.phone)}</a>` : ""}</div>`;
        const L = [
          ["home", "Home"],
          ["services", "Services & Prices"],
          ["gallery", "Gallery"],
          ["about", "About us"],
        ].concat(U ? [["mine", "My Appointments"]] : []);
        const animCls = MOD_ANIM || (LAST_MOD && LAST_MOD !== P) ? "mod-in" : "";
        MOD_ANIM = false; LAST_MOD = P;
        const app = $("#app"),
          shellKey = [P, U ? U.id : "", U ? U.name : "", U ? U.avatar : "", unreadN(), ct.address || "", ct.phone || "", hoursLine()].join("|"),
          pageHtml = (PG()[P] || home)(),
          existingMain = app && app._shell === shellKey ? app.querySelector(":scope > main") : null;
        if (existingMain) {
          const prevH = existingMain.offsetHeight;
          existingMain.style.minHeight = prevH + "px";
          existingMain.classList.remove("mod-in");
          existingMain.innerHTML = pageHtml;
          if (animCls) { void existingMain.offsetWidth; existingMain.classList.add("mod-in"); }
          if (y && Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
          existingMain.style.minHeight = "";
        } else {
          app.innerHTML =
            `${topbar}<header class="top noprint${y > 8 ? " scrolled" : ""}">${logo}<nav>${L.map(([k, l]) => `<a class="${P === k ? "on" : ""}" href="#/${ROUTES[k]}" onclick="event.preventDefault();go('${k}')">${l}</a>`).join("")}${U ? "" : `<a class="mo" href="#/login" onclick="event.preventDefault();go('login')">Log in</a><a class="mo" href="#/signup" onclick="event.preventDefault();go('signup')">Sign up</a>`}</nav>${U ? `<button class="bell" onclick="openNotes()" title="Updates" aria-label="Updates${unreadN() ? ", " + unreadN() + " new" : ""}">${ic("bell")}<span class="nbadge" id="bellN" ${unreadN() ? "" : "hidden"}>${unreadN() || ""}</span></button>` : ""}${U ? profileBtn() : `<span class="guestb"> <button class="btn w sm" onclick="go('login')">Log in</button> <button class="btn sm" onclick="go('signup')">Sign up</button></span>`}<button class="mnav" aria-label="Menu" aria-expanded="false" onclick="const h=this.closest('header');h.classList.toggle('open');this.setAttribute('aria-expanded',h.classList.contains('open'))">${ic("menu")}</button></header><main${animCls ? ` class="${animCls}"` : ""}>${pageHtml}</main>`;
          app._shell = shellKey;
        }
        // The footer lives outside #app and is only rewritten when its content changes, so the map does not reload on every click.
        const fh = `${locationHtml()}<div class="foot-in">${logo}<span class="mute">${hoursLine() ? hoursLine() + "<br>" : ""}Soft care, thoughtful details, and a little magic, every visit.</span>${contactHtml()}<small>© 2026 Fairytale Nails Salon · <a href="#/privacy" onclick="event.preventDefault();go('privacy')">Privacy Policy</a> · <a href="#/terms" onclick="event.preventDefault();go('terms')">Terms of Service</a></small></div>`, ft = document.getElementById("foot");
        if (ft && ft._h !== fh) { ft.innerHTML = fh; ft._h = fh; }
        if (ft) ft.classList.toggle("onhome", P === "home"); // the map + directions strip shows on the landing page only
        if (y && Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y); // same-page updates keep your place without jitter
        syncUrl();
        if (P === "services") requestAnimationFrame(svSpy);
      }

      // TC-20: keeps the address bar in step with the screen. New screens add a history entry; corrections replace it.
      function routeOf() {
        if (WANT) return "bookings/" + encodeURIComponent(WANT.code) + "/" + WANT.kind;
        if (P === "book" && PAY) { const a = DB.appts.find((x) => x.id === PAY.id); return a ? "bookings/" + encodeURIComponent(a.code) + "/pay" : "book"; }
        if (P === "mine" && RSC) { const a = DB.appts.find((x) => x.id === RSC.id); return a ? "bookings/" + encodeURIComponent(a.code) + "/reschedule" : "appointments"; }
        if (P === "book" && !B.done && B.step > 0) return "book/" + STEPS[B.step];
        return ROUTES[P] ?? "";
      }
      const cleanSearch = () => {
        const q = new URLSearchParams(location.search);
        ["fbclid", "gclid"].forEach((k) => q.delete(k)); // ad-click tags would make every page's address look the same
        const s = q.toString();
        return s ? "?" + s : "";
      };
      function syncUrl() {
        if (P === "book" && !PAY) saveDraft();
        if (PAY) { try { sessionStorage.setItem("ft_payopt_" + PAY.id, PAY.opt || "down"); } catch (e) { /* not kept across a refresh */ } }
        const r = routeOf();
        if (r === ROUTE_NOW && !/[?&](fbclid|gclid)=/.test(location.search)) return;
        const url = location.pathname + cleanSearch() + (r ? "#/" + r : "");
        try { history[ROUTE_NOW === null || ROUTE_REPLACE ? "replaceState" : "pushState"](null, "", url); } catch (e) { /* the page still works without addresses */ }
        ROUTE_NOW = r;
      }
      function saveDraft() {
        try {
          if (!B.sel || !B.sel.length || B.done) return sessionStorage.removeItem(DRAFT_KEY);
          const { sel, tech, date, slot, step, cat, ds, mo, opt, name, phone, email, notes } = B;
          sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ sel, tech, date, slot, step, cat, ds, mo, opt, name, phone, email, notes }));
        } catch (e) { /* private mode: the booking isn't kept across a refresh */ }
      }
      function clearDraft() { try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) { /* nothing saved */ } }
      // Opens the booking a #/bookings/<code>/… address points to, once your appointments are loaded.
      function resolveWant() {
        if (!WANT || !U) return;
        const w = WANT, a = DB.appts.find((x) => x.code === w.code);
        WANT = null;
        if (!a) { P = "mine"; return; }
        if (w.kind === "pay") {
          let o = "down";
          try { o = sessionStorage.getItem("ft_payopt_" + a.id) || "down"; } catch (e) { /* default */ }
          PAY = { id: a.id, opt: o, exp: a.exp, file: null, err: "" };
          P = "book";
        } else {
          P = "mine";
          RSC = canMove(a) ? { id: a.id, tech: a.staff || 0, date: null, slot: null, ds: 0, warn: "" } : null;
        }
      }
      function afterLogin() {
        if (WANT) { resolveWant(); render(); scrollTo(0, 0); return; }
        const nx = LOGIN_NEXT;
        LOGIN_NEXT = null;
        go(nx || (B.sel && B.sel.length ? "book" : "mine")); // continue where you were before logging in
      }
      // Browser Back / Forward: show the screen that address belongs to.
      addEventListener("popstate", () => {
        const was = P, keep = WANT;
        WANT = null;
        if (!applyRoute(location.hash)) { WANT = keep; return; } // e.g. an in-page #anchor: stay put
        if (!WANT) { PAY = null; RSC = null; }
        if (!BOOTED) return;
        if (P === "login" && U) P = "mine";
        modal();
        ROUTE_NOW = location.hash.replace(/^#\/?/, "");
        resolveWant();
        ROUTE_REPLACE = true;
        render();
        ROUTE_REPLACE = false;
        if (P !== was) scrollTo(0, 0);
      });

      /* ================= Supabase data layer ================= */
      const SL = {}, SL_TTL = 60000; // availability cache: "date|duration|tech" -> { v: minutes[], t: fetched at }
      function free(date, dur, skip, tid) {
        if (!date || !dur) return [];
        const k = date + "|" + dur + "|" + (tid || 0);
        const c = SL[k];
        if (c && (c.v === null || Date.now() - c.t < SL_TTL)) return c.v || [];
        SL[k] = { v: c ? c.v : null, t: Date.now() }; // stale list stays on screen while the fresh one loads
        (c ? FN.raw : FN).getSlots(date, dur, tid || null)
          .then((v) => { if (!SL[k]) return; const nv = inHours(date, dur, v), same = JSON.stringify(nv) === JSON.stringify(SL[k].v); SL[k].v = nv; SL[k].t = Date.now(); if (!same && !$("#md").innerHTML) render(); })
          .catch(() => { delete SL[k]; });
        return c ? c.v || [] : [];
      }
      // Opening hours guard: the whole service must fit between opening and closing time and must not start during lunch (it may run through it).
      function inHours(date, dur, list) {
        const h = DB.hours, d = new Date(date + "T00:00"), now = new Date(), nowMin = date === today() ? now.getHours() * 60 + now.getMinutes() : -1;
        if (!DB.openDays.includes(d.getDay()) || DB.off.includes(date)) return [];
        return (list || []).filter((t) => t >= h.o && t + dur <= h.c && !(t >= h.ls && t < h.le) && t > nowMin);
      }
      const clearSlots = () => Object.keys(SL).forEach((k) => delete SL[k]);
      const manila = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
      // The customer's latest GCash receipt payment with the given status.
      function latestPay(r, status) {
        const p = (r.payments || []).filter((x) => x.provider === "manual" && x.status === status).sort((x, y) => String(y.created_at || "").localeCompare(String(x.created_at || "")))[0];
        return p ? { amount: +p.amount, method: p.method, opt: p.pay_option, path: p.receipt_path || "", reason: p.reject_reason || "" } : null;
      }
      function mapAppt(r) {
        const p = Object.fromEntries(manila.formatToParts(new Date(r.start_at)).map((x) => [x.type, x.value]));
        const dur = Math.round((new Date(r.end_at) - new Date(r.start_at)) / 6e4),
          it = r.appointment_items || [],
          lo = it.reduce((t, i) => t + +i.unit_price, 0),
          hi = it.reduce((t, i) => t + +(i.price_max || i.unit_price), 0),
          sale = Array.isArray(r.sales) ? r.sales[0] : r.sales;
        return {
          id: r.id, code: r.code, uid: r.customer_id, name: r.customer_name,
          svc: it.map((i) => i.name).join(", "),
          date: `${p.year}-${p.month}-${p.day}`, start: +p.hour * 60 + +p.minute, dur,
          price: lo, loy: +r.loyalty_pct || 0, estP: sale && sale.status === "paid" ? php(sale.total) : lo === hi ? php(lo) : php(lo) + " to " + php(hi),
          estD: durT(dur), notes: r.notes || "", startISO: r.start_at,
          paid: (r.payments || []).filter((x) => x.status === "paid").reduce((t, x) => t + +x.amount, 0),
          req: reqOf(r),
          sent: (r.payments || []).filter((x) => x.provider === "manual" && x.status === "pending").reduce((t, x) => t + +x.amount, 0),
          sentPay: latestPay(r, "pending"), paidPay: latestPay(r, "paid"), rej: (latestPay(r, "failed") || {}).reason || "",
          sale: sale || null, pays: r.payments || [], rawItems: it,
          status: r.status === "held" ? (receiptSent(r) ? "verifying" : "pending") : r.status, exp: r.status === "held" && !receiptSent(r) ? r.hold_expires_at : null, staff: r.technician_id || 0, hist: [],
        };
      }
      // A held booking whose receipt is with staff: pending manual payment (or the old marker, an empty/endless expiry).
      const receiptSent = (r) => (r.payments || []).some((p) => p.provider === "manual" && p.status === "pending") || !r.hold_expires_at || r.hold_expires_at === "infinity";
      // The customer's latest reschedule request for a booking (pending, or the latest declined one to explain it).
      function reqOf(r) {
        const L = [...(r.reschedule_requests || [])].sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)));
        const q = L[0];
        if (!q || !["pending", "declined"].includes(q.status)) return null;
        const p = Object.fromEntries(manila.formatToParts(new Date(q.new_start)).map((x) => [x.type, x.value]));
        return { id: q.id, status: q.status, reason: q.reason || "", tech: q.new_tech || 0, date: `${p.year}-${p.month}-${p.day}`, start: +p.hour * 60 + +p.minute };
      }
      async function loadAppts(quiet) {
        if (!U) { DB.appts = []; return; }
        DB.appts = (await (quiet ? FN.raw || FN : FN).myAppointments()).map(mapAppt);
        watchOpenBookings();
      }
      let unwatch = null, unwatchIds = null, idsKey = "", liveBusy = false, liveAgain = false;
      const FINAL = ["completed", "cancelled", "noshow", "voided", "expired"];
      // Follow every open booking by its id (re-subscribing only when the set of open bookings changes).
      function watchOpenBookings() {
        if (!U || !FN.watchBookingIds) return;
        const ids = DB.appts.filter((a) => !FINAL.includes(a.status)).map((a) => a.id).sort();
        const k = ids.join(",");
        if (k === idsKey && unwatchIds) return;
        idsKey = k;
        if (unwatchIds) unwatchIds();
        unwatchIds = FN.watchBookingIds(ids, () => liveRefresh());
      }
      function stopWatching() {
        if (unwatch) unwatch();
        if (unwatchIds) unwatchIds();
        unwatch = unwatchIds = null; idsKey = "";
      }
      // One background refresh at a time; a request that comes in meanwhile makes it go round once more (never dropped).
      async function liveRefresh() {
        if (!U) return;
        if (liveBusy) { liveAgain = true; return; }
        liveBusy = true;
        try {
          do {
            liveAgain = false;
            clearSlots(); // an approved reschedule frees the old time: never show yesterday's availability
            await Promise.all([loadAppts(true), loadCustomerExtras()]); // background refresh: no loading screen
            await loadNotes();
          } while (liveAgain);
          if (!U) return;
          const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
          const detailsId = openDetailsId();
          if (detailsId) {
            // The booking details pop-up only shows data, so redraw it (and the page behind it) with the new status.
            if (P !== "book" && P !== "acct" && !typing) render();
            await apptDetails(detailsId, true);
          } else if (!$("#md").innerHTML && P !== "book" && P !== "acct" && !typing) render();
        } catch (e) { /* offline for a moment: the next update or check catches up */ }
        finally { liveBusy = false; }
      }
      // Safety net: while a receipt or reschedule request waits for the salon, check every 8 s even if no live update arrives.
      const waitingOnSalon = () => DB.appts.some((a) => a.status === "verifying" || (a.req && a.req.status === "pending"));
      setInterval(() => { if (U && !document.hidden && waitingOnSalon()) liveRefresh(); }, 8000);
      document.addEventListener("visibilitychange", () => { if (U && !document.hidden) liveRefresh(); });
      function setU(p) {
        const keep = U && U.id === p.id ? U.pendingEmail : null;
        U = { id: p.id, name: p.full_name || "", username: p.username || "", user: p.username || p.email, phone: p.phone || "", email: p.email || "", addr: p.address || "", avatar: p.avatar_path ? FN.avatarUrl(p.avatar_path) : "" };
        if (keep && keep.toLowerCase() !== U.email.toLowerCase()) U.pendingEmail = keep;
      }
      let LOY = { completed_visits: 0, cycle_stamps: 0, next_visit_no: 1, reward_percent: 0 }, MY_REV = {}, PUB_REV = [];
      function loyaltyCardHtml() {
        const done = LOY.completed_visits || 0, stamps = LOY.cycle_stamps || 0, next = LOY.next_visit_no || 1, pct = LOY.reward_percent || 0;
        const msg = pct && LOY.carried
          ? `Your <b>${pct}% OFF</b> reward from visit #${LOY.carried_from_visit} is saved for your next visit.`
          : pct === 10
          ? `Your next visit (#10) unlocks <b>10% OFF</b>!`
          : pct === 5
            ? `Your next visit (#5) unlocks <b>5% OFF</b>!`
            : next < 5
              ? `${5 - next} more visit${5 - next === 1 ? "" : "s"} until your <b>5% OFF</b> reward (5th visit).`
              : `${10 - next} more visit${10 - next === 1 ? "" : "s"} until your <b>10% OFF</b> reward (10th visit).`;
        const dots = [...Array(10)].map((_, i) => {
          const n = i + 1, filled = n <= stamps, mile = n === 5 ? "5%" : n === 10 ? "10%" : "";
          return `<div class="loy-dot ${filled ? "on" : ""} ${mile ? "mile" : ""}" title="${mile ? `Visit #${n}: ${mile} OFF` : `Visit #${n}`}"><span>${filled ? "✦" : mile || n}</span></div>`;
        }).join("");
        return `<div class="card loy-card"><div class="row" style="justify-content:space-between;align-items:flex-start;margin-bottom:.5rem"><div><small class="loy-kicker">FAIRYTALE LOYALTY CARD</small><h3 style="margin:.1rem 0 0">${stamps} / 10 stamps</h3></div><span class="pill ${pct ? "completed" : "confirmed"}">${pct ? pct + "% OFF next visit" : done + " total visit" + (done === 1 ? "" : "s")}</span></div><div class="loy-grid">${dots}</div><p class="mute" style="margin:.55rem 0 0;font-size:.84rem">${msg} <small>(5th visit: 5% off · 10th visit: 10% off)</small></p></div>`;
      }
      const initialsOf = (s) => String(s || "FN").trim().split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase() || "FN";
      const starSvg = (filled, sz = 16) =>
        `<svg width="${sz}" height="${sz}" viewBox="0 0 20 20" fill="${filled ? "#c6a66c" : "#e3dccb"}" aria-hidden="true" style="display:inline-block;vertical-align:-2px"><path d="M10 1.5l2.6 5.3 5.9.8-4.2 4.1 1 5.8L10 14.8l-5.3 2.7 1-5.8L1.5 7.6l5.9-.8L10 1.5z"/></svg>`;
      const starsSvg = (n, sz = 15) => `<span class="rev-stars-svg" aria-label="${n} out of 5 stars">${[1, 2, 3, 4, 5].map((i) => starSvg(i <= Math.round(n), sz)).join("")}</span>`;
      function ratingBarsHtml(list) {
        const tot = Math.max(list.length, 1);
        return [5, 4, 3].map((st) => {
          const pct = Math.round((list.filter((r) => Math.round(+r.rating) === st).length / tot) * 100);
          return `<div class="rev-brow"><b>${st}★</b><div class="rev-btrack"><div class="rev-bfill" style="width:${pct}%"></div></div><span class="rev-bpct">${pct}%</span></div>`;
        }).join("");
      }
      function techRatingStats(techId) {
        const rs = (PUB_REV || []).filter((r) => r.technician_id === techId);
        if (!rs.length) return { avg: 0, cnt: 0, list: [] };
        const avg = (rs.reduce((t, r) => t + +r.rating, 0) / rs.length).toFixed(1);
        return { avg, cnt: rs.length, list: rs };
      }
      function showTechReviews(techId) {
        const t = TE.find((x) => x.id === techId), tr = techRatingStats(techId);
        modal(`<div class="dlg">
          <div class="rate-head"><span class="tech-opt-av">${esc(initialsOf(t ? t.n : "FN"))}</span><div><h3>${esc(t ? t.n : "Technician")} · Reviews</h3><small class="mute">${t ? esc(t.sp) : "Nail Artist"}</small></div></div>
          <div class="tmodal-sum">
            <div class="rev-sum-left"><div class="rev-sum-num" style="font-size:1.95rem">${tr.avg}</div><div class="rev-sum-stars">${starsSvg(+tr.avg, 14)}</div><div class="rev-sum-cnt">${tr.cnt} verified review${tr.cnt === 1 ? "" : "s"}</div></div>
            <div class="rev-sum-bars" style="flex:1">${ratingBarsHtml(tr.list)}</div>
          </div>
          <div class="tmodal-list">${tr.list.map((r) => `<div class="tmodal-item"><div class="row" style="justify-content:space-between;align-items:center">${starsSvg(r.rating, 14)}<small class="mute">${new Date(r.created_at).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}</small></div><p>${r.comment ? "“" + esc(r.comment) + "”" : '<span class="mute">Verified visit at Fairytale Nails.</span>'}</p><small class="mute"><b>${esc(r.customer_name || "Verified Client")}</b> · Verified studio visit</small></div>`).join("") || '<p class="mute">No reviews yet.</p>'}</div>
          ${MF(`<button class="btn w" onclick="modal()">Close</button><button class="btn" onclick="modal();pickT(${techId})">Select ${esc(t ? t.n : "technician")}</button>`)}
        </div>`);
      }
      let REV_ALL = false;
      function reviewsSection() {
        if (!PUB_REV || !PUB_REV.length) return "";
        const avg = (PUB_REV.reduce((t, r) => t + +r.rating, 0) / PUB_REV.length).toFixed(1);
        const list = REV_ALL ? PUB_REV.slice(0, 18) : PUB_REV.slice(0, 6);
        const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "Verified visit";
        return `<section class="hm rev-sec"><div class="wrap">
          <div class="rev-head">
            <div>
              <span class="rev-kicker">Client Experiences</span>
              <h2 class="h">Loved by our studio guests</h2>
              <p>Every review comes from a real, completed appointment at Fairytale Nails.</p>
            </div>
            <div class="rev-sum">
              <div class="rev-sum-left">
                <div class="rev-sum-num">${avg}</div>
                <div class="rev-sum-stars">${starsSvg(+avg, 15)}</div>
                <div class="rev-sum-cnt">${PUB_REV.length} verified visit${PUB_REV.length === 1 ? "" : "s"}</div>
              </div>
              <div class="rev-sum-bars">${ratingBarsHtml(PUB_REV)}</div>
            </div>
          </div>
          <div class="rev-grid${list.length === 1 ? " n1" : list.length === 2 ? " n2" : ""}">${list.map((r) => {
            const nm = r.customer_name || "Verified Client";
            const badge = r.technician_id ? `with ${esc(te(r.technician_id))}` : "Studio Visit";
            return `<article class="rev-card">
              <div>
                <div class="rev-card-top">${starsSvg(r.rating, 15)}<span class="rev-tech-pill">${badge}</span></div>
                <p class="rev-quote">“${esc(r.comment || "Verified studio visit at Fairytale Nails.")}”</p>
              </div>
              <div class="rev-author">
                <span class="rev-av">${esc(initialsOf(nm))}</span>
                <div class="rev-author-meta"><b>${esc(nm)}</b><small>Verified Client · ${fmtDate(r.created_at)}</small></div>
              </div>
            </article>`;
          }).join("")}</div>
          ${PUB_REV.length > 6 ? `<p style="text-align:center;margin:1.5rem 0 0"><button type="button" class="btn w sm" onclick="REV_ALL=!REV_ALL;render()">${REV_ALL ? "Show fewer reviews" : "Read all " + PUB_REV.length + " reviews"}</button></p>` : ""}
        </div></section>`;
      }
      const STAR_LBL = { 1: "1 out of 5 stars — Needs improvement", 2: "2 out of 5 stars — Fair experience", 3: "3 out of 5 stars — Good visit", 4: "4 out of 5 stars — Very good!", 5: "5 out of 5 stars — Loved every detail!" };
      const RATE_TAGS = ["Gentle & Careful", "Clean Studio", "Stunning Nail Art", "Friendly Artist", "On Time"];
      let RATE_ST = { id: null, stars: 5, comment: "", tags: [] };
      function openRate(id, presetStars) {
        const a = DB.appts.find((x) => x.id === id), prev = MY_REV[id];
        if (!a) return;
        RATE_ST = { id, stars: presetStars || (prev ? prev.rating : 5), comment: prev ? prev.comment : "", tags: [] };
        drawRate(a);
      }
      function rateStarsHtml() {
        return [1, 2, 3, 4, 5].map((n) => `<button type="button" class="rate-star-btn" onclick="setRateStars(${n})" aria-label="${n} out of 5 stars">${starSvg(n <= RATE_ST.stars, 36)}</button>`).join("");
      }
      function rateTagsHtml() {
        return RATE_TAGS.map((t) => {
          const on = RATE_ST.tags.includes(t);
          return `<button type="button" class="rate-tag ${on ? "on" : ""}" onclick="toggleRateTag('${t}')">${on ? "✓ " : "+ "}${t}</button>`;
        }).join("");
      }
      function setRateStars(n) {
        RATE_ST.stars = n;
        const row = $("#rt_stars"), lbl = $("#rt_lbl");
        if (row) row.innerHTML = rateStarsHtml();
        if (lbl) lbl.textContent = STAR_LBL[n] || "";
      }
      function toggleRateTag(tag) {
        const i = RATE_ST.tags.indexOf(tag);
        if (i >= 0) RATE_ST.tags.splice(i, 1); else RATE_ST.tags.push(tag);
        const box = $("#rt_tags");
        if (box) box.innerHTML = rateTagsHtml();
      }
      function drawRate(a) {
        a = a || DB.appts.find((x) => x.id === RATE_ST.id);
        const hasTech = !!(a && a.staff), tName = hasTech ? te(a.staff) : "our salon team";
        modal(`<div class="rate-modal">
          <div class="rate-hero">
            <div class="rate-hero-l">
              <span class="rate-hero-av">${esc(initialsOf(hasTech ? tName : "FN"))}</span>
              <div style="min-width:0">
                <span class="rate-hero-kicker">Rate Your Visit</span>
                <h3>${hasTech ? "Service with " + esc(tName) : "Your Fairytale Nails Visit"}</h3>
                <span class="rate-hero-sub">${a ? esc(a.svc) + " · " + bfl(a.date) : ""}</span>
              </div>
            </div>
            <button type="button" class="nt-x" aria-label="Close" onclick="modal()">×</button>
          </div>
          <div class="rate-body">
            <div class="rate-open-stars">
              <div class="star-row" id="rt_stars">${rateStarsHtml()}</div>
              <p class="rate-star-lbl" id="rt_lbl">${STAR_LBL[RATE_ST.stars] || ""}</p>
            </div>
            <hr class="rate-sep">
            <span class="rate-sec-lbl">Highlights <span>(tap any)</span></span>
            <div class="rate-tags" id="rt_tags">${rateTagsHtml()}</div>
            <div class="rate-field-h">
              <label for="rt_c">Written feedback <span>(optional)</span></label>
              <span class="rate-cnt" id="rt_cnt">${(RATE_ST.comment || "").length} / 500</span>
            </div>
            <textarea id="rt_c" class="rate-ta" rows="3" maxlength="500" placeholder="Tell us about your nails, studio atmosphere, or ${esc(tName)}'s care..." oninput="RATE_ST.comment=this.value;const c=$('#rt_cnt');if(c)c.textContent=this.value.length+' / 500'">${esc(RATE_ST.comment)}</textarea>
            <small class="rate-trust">Verified studio reviews help other guests choose their nail artist.</small>
            ${MF('<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="saveRate()">Submit feedback</button>')}
          </div>
        </div>`);
      }
      async function saveRate() {
        const note = (RATE_ST.comment || "").trim();
        const tagLine = RATE_ST.tags.join(" · ");
        const finalComment = tagLine && note && !note.includes(tagLine) ? `${tagLine} — ${note}` : (note || tagLine);
        try {
          await FN.submitReview(RATE_ST.id, RATE_ST.stars, finalComment.slice(0, 500));
          MY_REV[RATE_ST.id] = { rating: RATE_ST.stars, comment: finalComment.slice(0, 500) };
          PUB_REV = await (FN.raw || FN).featuredReviews(100).catch(() => PUB_REV);
          modal(); notice("Thank you for rating your experience!", { title: "Review Submitted", tone: "ok" }); render();
        } catch (e) { notice((e && e.message) || "Could not save your review.", { title: "Could not save review", tone: "err" }); }
      }
      async function loadCustomerExtras() {
        if (!U) { LOY = { completed_visits: 0, cycle_stamps: 0, next_visit_no: 1, reward_percent: 0 }; MY_REV = {}; return; }
        const [loy, revs] = await Promise.all([
          (FN.raw || FN).myLoyaltyStatus().catch(() => null),
          (FN.raw || FN).myReviewedAppointmentIds().catch(() => []),
        ]);
        if (loy) LOY = loy;
        MY_REV = Object.fromEntries((revs || []).map((r) => [r.appointment_id, r]));
      }
      async function startSession() {
        await (FN.raw || FN).syncOAuthProfile().catch(() => null);
        const ok = await FN.requirePortalRole("customer");
        if (!ok) return false;
        setU(await FN.myProfile());
        await Promise.all([loadAppts(), loadCustomerExtras()]);
        await loadNotes(true);
        checkNearAppts();
        if (window.__nearTimer) clearInterval(window.__nearTimer);
        window.__nearTimer = setInterval(() => { if (U) checkNearAppts(); }, 5 * 60 * 1000);
        stopWatching();
        unwatch = FN.watchMyBookings(U.id, () => liveRefresh());
        watchOpenBookings();
        return true;
      }
      /* ---------- updates for the customer (#3): payment confirmed / rejected, reschedule answered, receipt ready ---------- */
      let NT = [], NT_SEEN = null; // this customer's notifications; ids already announced in this tab
      const unreadN = () => NT.filter((n) => !n.read_at).length;
      function fireBrowserNotif(title, body, tag) {
        if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
        try {
          const nf = new Notification(title, { body, icon: "/img/favicon.svg", tag: tag || ("fn-" + Date.now()) });
          nf.onclick = () => { try { window.focus(); go("mine"); nf.close(); } catch (e) {} };
        } catch (e) { /* ignore */ }
      }
      async function enableBrowserNotifs() {
        if (typeof Notification === "undefined") return notice("Your browser does not support desktop notifications.", { title: "Notifications", tone: "warn" });
        try {
          const perm = await Notification.requestPermission();
          if (perm === "granted") {
            notice("Chrome/browser notifications enabled! You'll be alerted when your schedule is near, cancelled, or rescheduled.", { title: "Notifications On", tone: "ok" });
            fireBrowserNotif("Fairytale Nails Notifications Enabled", "You'll receive alerts here when your appointment is near, cancelled, or rescheduled.", "fn-perm-ok");
            checkNearAppts();
          } else if (perm === "denied") {
            notice("Notifications are blocked in your browser settings. Allow notifications for this site in the address bar lock icon.", { title: "Notifications Blocked", tone: "warn" });
          }
          if ($("#md").innerHTML && $("#md .nt-head")) openNotes();
        } catch (e) {}
      }
      function checkNearAppts() {
        if (!U || !DB.appts || !DB.appts.length) return;
        const nowMs = Date.now();
        let sent = {};
        try { sent = JSON.parse(localStorage.getItem("ft_near_notif_v1") || "{}") || {}; } catch (e) { sent = {}; }
        let changed = false;
        DB.appts.forEach((a) => {
          if (a.status !== "confirmed" || !a.date || a.start == null) return;
          const startMs = new Date(`${a.date}T${String(Math.floor(a.start / 60)).padStart(2, "0")}:${String(a.start % 60).padStart(2, "0")}:00+08:00`).getTime();
          const diffMin = Math.round((startMs - nowMs) / 60000);
          if (diffMin <= 0 || diffMin > 24 * 60) return;
          const bucket = diffMin <= 120 ? "2h" : "24h";
          const key = `${a.id}:${bucket}`;
          if (sent[key]) return;
          sent[key] = nowMs;
          changed = true;
          const whenTxt = diffMin <= 60 ? `in ${diffMin} minute${diffMin === 1 ? "" : "s"}` : diffMin <= 120 ? "in less than 2 hours" : `on ${bfl(a.date)} at ${m2t(a.start)}`;
          const msg = `Reminder: your Fairytale Nails appointment (${a.code}) for ${a.svc} is coming up ${whenTxt}.`;
          notice(msg, { title: "Upcoming Appointment", tone: "warn", action: "View updates", dur: 10000 });
          fireBrowserNotif("Upcoming Fairytale Nails Appointment", msg, "fn-near-" + key);
        });
        if (changed) { try { localStorage.setItem("ft_near_notif_v1", JSON.stringify(sent)); } catch (e) {} }
      }
      async function loadNotes(first) {
        try { NT = await (FN.raw || FN).myNotifications(); } catch (e) { return; } // updates are extra: never block the page
        const unread = NT.filter((n) => !n.read_at);
        if (first || !NT_SEEN) {
          NT_SEEN = new Set(NT.map((n) => n.id));
          if (unread.length) {
            const topMsg = unread.length === 1 ? unread[0].message : `You have ${unread.length} new updates about your bookings.`;
            notice(topMsg, { title: "Booking Updates", tone: "ok", action: "View updates", dur: 9000 });
            if (unread.length === 1 && /cancel|resched|reminder|coming up/i.test(unread[0].message || "")) {
              const mt = ntMeta(unread[0].message);
              fireBrowserNotif(`Fairytale Nails · ${mt.lbl}`, unread[0].message, "fn-nt-" + unread[0].id);
            }
          }
          return;
        }
        const fresh = unread.filter((n) => !NT_SEEN.has(n.id));
        fresh.forEach((n) => NT_SEEN.add(n.id));
        if (fresh.length) {
          const topMsg = fresh.length === 1 ? fresh[0].message : `You have ${fresh.length} new updates about your bookings.`;
          notice(topMsg, { title: "New Update", tone: "ok", action: "View updates", dur: 9000 });
          fresh.slice(0, 2).forEach((n) => {
            const mt = ntMeta(n.message);
            fireBrowserNotif(`Fairytale Nails · ${mt.lbl}`, n.message, "fn-nt-" + n.id);
          });
        }
        const b = $("#bellN"); // keep the bell count right even on pages that don't redraw in the background
        if (b) { b.textContent = unreadN() || ""; b.hidden = !unreadN(); }
      }
      // Upgraded floating notification toast stack with tone badge, progress bar & dismiss.
      function notice(msg, opts = {}) {
        const text = String(msg || "");
        const tone = opts.tone || (/could not|error|failed|rejected|cancelled|invalid|expired|short/i.test(text) ? "err" : /wait|please|warn|re-upload|reminder/i.test(text) ? "warn" : /approved|confirmed|thank you|saved|updated|completed/i.test(text) ? "ok" : "info");
        const icon = { ok: "✓", info: "i", warn: "!", err: "×" }[tone] || "i";
        const title = opts.title || { ok: "Success", info: "Notice", warn: "Heads up", err: "Notice" }[tone];
        const dur = opts.dur || (opts.action ? 9000 : 4800);
        let stack = document.getElementById("nt-stack");
        if (!stack) { stack = document.createElement("div"); stack.id = "nt-stack"; stack.className = "nt-stack noprint"; document.body.appendChild(stack); }
        while (stack.children.length >= 4) stack.firstElementChild.remove();
        const el = document.createElement("div");
        el.className = `nt-toast ${tone}`;
        el.setAttribute("role", "status");
        el.style.setProperty("--dur", (dur / 1000) + "s");
        el.innerHTML = `<div class="nt-row"><span class="nt-ic">${icon}</span><div class="nt-body"><div class="nt-title">${esc(title)}</div><div class="nt-msg">${esc(text)}</div>${opts.action ? `<div class="nt-actions"><button type="button" class="btn sm" onclick="this.closest('.nt-toast').remove();openNotes()">${esc(opts.action)}</button><button type="button" class="btn sm w" onclick="this.closest('.nt-toast').remove()">Dismiss</button></div>` : ""}</div><button type="button" class="nt-x" aria-label="Dismiss" onclick="this.closest('.nt-toast').remove()">×</button></div><div class="nt-prog"><i></i></div>`;
        stack.appendChild(el);
        setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 220); }, dur);
      }
      function ntMeta(msg) {
        const m = String(msg || "");
        if (/reject|cancel|declin|re-upload|clearer|expired/i.test(m)) return { cls: "rose", ic: "!", lbl: "Action needed" };
        if (/resched|moved|new time/i.test(m)) return { cls: "info", ic: "↻", lbl: "Reschedule update" };
        if (/complet|rate|review|loyalty|receipt/i.test(m)) return { cls: "gold", ic: "★", lbl: "Visit update" };
        return { cls: "ok", ic: "✓", lbl: "Booking confirmed" };
      }
      function ntAgo(iso) {
        if (!iso) return "";
        const m = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
        if (m < 1) return "Just now";
        if (m < 60) return m + " min ago";
        const h = Math.floor(m / 60);
        if (h < 24) return h + (h === 1 ? " hr ago" : " hrs ago");
        return new Date(iso).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      }
      async function openNotes() {
        const unreadCnt = unreadN();
        const list = NT.length
          ? NT.map((n) => {
            const a = DB.appts.find((x) => x.id === n.appointment_id), mt = ntMeta(n.message);
            const canRate = a && a.status === "completed" && !MY_REV[a.id];
            return `<div class="nt-card ${n.read_at ? "" : "unread " + mt.cls}"><span class="nt-card-ic ${n.read_at ? "" : mt.cls}">${mt.ic}</span><div class="nt-card-body"><div class="nt-card-top"><b>${esc(mt.lbl)}</b>${n.read_at ? "" : '<span class="nt-dot" title="New"></span>'}</div><p class="nt-card-txt">${esc(n.message)}</p><div class="nt-card-foot"><small>${esc(ntAgo(n.created_at))}</small><span class="row" style="gap:.5rem">${canRate ? `<a class="pr" style="cursor:pointer;font-size:.78rem" onclick="modal();openRate('${a.id}')">Rate visit ★</a>` : ""}${a ? `<a class="pr" style="cursor:pointer;font-size:.78rem" onclick="modal();apptDetails('${a.id}')">View ${esc(a.code)} →</a>` : ""}</span></div></div></div>`;
          }).join("")
          : '<div class="nt-empty"><b>All caught up</b>You\'ll see updates here when the salon verifies your payment, answers a reschedule request, or completes your visit.</div>';
        const perm = typeof Notification !== "undefined" ? Notification.permission : "unsupported";
        const permBar = perm === "unsupported" ? ""
          : perm === "granted"
            ? `<div class="msg ok" style="margin:.2rem 0 .75rem;font-size:.82rem"><b>Chrome / Desktop Alerts: On ✓</b> — You'll be notified when your schedule is near, cancelled, or rescheduled.${U && U.email ? `<br><small>Account email: ${esc(U.email)}</small>` : ""}</div>`
            : `<div class="card" style="margin:.2rem 0 .75rem;padding:.7rem .85rem;background:var(--bg);display:flex;justify-content:space-between;align-items:center;gap:.65rem;flex-wrap:wrap"><div style="font-size:.82rem"><b>Get instant Chrome / Google alerts</b><br><small class="mute">${perm === "denied" ? "Blocked in browser settings — allow notifications in the address bar." : "Get notified when your appointment is near, cancelled, or rescheduled."}</small></div>${perm !== "denied" ? '<button type="button" class="btn sm" onclick="enableBrowserNotifs()">Enable alerts</button>' : ""}</div>`;
        modal(`<div class="nt-head"><div class="nt-head-l"><h3>Notifications</h3>${unreadCnt ? `<span class="pill completed">${unreadCnt} new</span>` : '<span class="pill">All read</span>'}</div><button type="button" class="nt-x" aria-label="Close" onclick="modal()">×</button></div>${permBar}<div class="nt-list">${list}</div>${MF('<button class="btn" onclick="modal()">Done</button>')}`);
        if (unreadCnt) {
          const now = new Date().toISOString();
          NT.forEach((n) => { if (!n.read_at) n.read_at = now; });
          render(); // clears the bell count; the pop-up stays open
          try { await (FN.raw || FN).markNotificationsRead(); } catch (e) { /* read here; the server catches up next time */ }
        }
      }
      async function boot() {
        // Public pages (home, gallery, about) work with the bundled defaults, so show them right away and
        // fetch the live catalog silently in the background. Pages that need live data keep the loading screen.
        let done;
        BOOT_P = new Promise((r) => (done = r));
        try {
          const rec = await (FN.raw || FN).recoveryFromUrl().catch(() => "expired");
          if (rec) { RS = rec; P = "reset"; }
          else {
            const oa = await (FN.raw || FN).oauthFromUrl().catch((e) => ({ error: (e && e.message) || "Google sign-in failed." }));
            if (oa && oa.confirmed) {
              // Came back from the link in the confirmation email.
              if (oa.error) { P = "login"; setTimeout(() => notice(oa.error, { title: "Email confirmation", tone: /confirmed/i.test(oa.error) ? "ok" : "warn" }), 250); }
              else setTimeout(() => notice("Your email is confirmed. Welcome to Fairytale Nails!", { title: "Account ready", tone: "ok" }), 250);
            } else if (oa && oa.error) {
              setTimeout(() => notice(oa.error, { title: "Google Sign-In", tone: "err" }), 250);
            } else if (oa === true) {
              if (window.Loader) Loader.setLabel("Finishing Google sign-in…");
            }
          }
          await loadStart();
        } finally { done(); }
      }
      async function loadStart() {
        const hasSession = P !== "reset" && !!(await (FN.raw || FN).currentUser().catch(() => null));
        // Keep the loading screen until session/profile finishes hydrating so signed-in users never see a "Log in / Sign up" flash.
        const quick = QUICK.includes(P) && !hasSession, api = quick && FN.raw ? FN.raw : FN;
        // Logged-in Owner / Staff accounts redirect straight to their portal before showing the customer site.
        if (hasSession) {
          const dest = await (FN.raw || FN).myHomePortal().catch(() => null);
          if (dest === "owner" || dest === "staff") {
            if (window.Loader) Loader.setLabel(dest === "owner" ? "Opening Owner Portal…" : "Opening Staff Portal…");
            location.replace(FN.portalUrl(dest));
            return;
          }
        }
        if (quick) { render(); window.Loader && Loader.endInitial(true); }
        else $("#app").innerHTML = ""; // the loading screen is already covering the page
        try {
          const c = await api.loadCatalog();
          GAL = await Promise.resolve().then(() => api.loadGallery()).catch(() => null); // never blocks the site if the gallery isn't set up
          GR.splice(0, GR.length, ...c.GR);
          Object.keys(GN).forEach((k) => delete GN[k]);
          Object.assign(GN, c.GN);
          DB.SV = c.SV; TE.splice(0, TE.length, ...c.TE);
          DB.hours = c.hours; DB.openDays = c.openDays; HOURS_LIVE = true; DB.off = c.off; DB.deposit = c.depositAmount; DB.test = c.testMode; DB.hold = c.holdMinutes || 15; DB.pay = c.pay || {}; if (c.contact) DB.contact = c.contact;
          tab = GR[0];
          PUB_REV = await api.featuredReviews(100).catch(() => []);
          if (P !== "reset" && (await api.currentUser())) {
            await startSession();
            resolveWant();
            if (U && P === "login") P = "mine";
            // Email verified but the sign-up was never finished (closed or refreshed): go back to step 2.
            const pend = await (FN.raw || FN).pendingSignupEmail().catch(() => null);
            if (pend) { SU = { stage: "done", email: pend }; P = "signup"; }
          }
        } catch (e) {
          console.error(e);
          if (quick) return; // the page is already showing the bundled defaults
          $("#app").innerHTML = '<p style="text-align:center;padding:5rem 1rem">Could not reach the salon system. <a class="pr" style="cursor:pointer" onclick="boot()">Try again</a></p>';
          window.Loader && Loader.endInitial();
          return;
        }
        BOOTED = true;
        render();
        window.Loader && Loader.endInitial(); // reveal only after the first screen is fully rendered
      }
      const err = (m) => ($("#ae").innerHTML = `<div class="msg">${esc(m)}</div>`);
      async function doGoogleLogin() {
        const end = window.Loader ? Loader.begin("Connecting to Google…") : () => {};
        const fallback = setTimeout(() => { if (window.Loader && Loader.reset) Loader.reset(); else end(); }, 8000);
        try {
          await (FN.raw || FN).signInWithGoogle();
        } catch (e) {
          clearTimeout(fallback);
          if (window.Loader && Loader.reset) Loader.reset(); else end();
          err(e.message);
        }
      }
      async function doLogin() {
        const u = $("#li_u").value.trim(), w = $("#li_p").value;
        if (!u || !w) return err("Enter your email (or username) and password.");
        try {
          await FN.signIn(u, w);
          const dest = await FN.myHomePortal();
          if (dest === "owner" || dest === "staff") {
            if (window.Loader) Loader.begin(dest === "owner" ? "Opening Owner Portal…" : "Opening Staff Portal…");
            location.replace(FN.portalUrl(dest));
            return;
          }
          if (!(await startSession())) {
            await FN.signOut();
            return err("This account does not have active access. Please contact the salon.");
          }
          afterLogin();
        } catch (e) {
          const m = String((e && e.message) || "");
          if (e && e.code === "EMAIL_NOT_CONFIRMED" && e.email) {
            // Send a fresh code (the first one may have expired) and show the code screen.
            let info = "Your email isn't confirmed yet. We sent you a new code.";
            try { await FN.resendSignupCode(e.email); } catch (x) { info = "Your email isn't confirmed yet. Enter the code from your email, or send a new one in a minute."; }
            return startVerify(e.email, info);
          }
          if (/invalid login credentials/i.test(m)) {
            err("Wrong email/username or password. If you created this account with Google, click “Continue with Google” above — you can then set a password in Account to log in with email & password too.");
          } else err(m);
        }
      }
      async function doSignup() {
        if (SU.busy) return;
        const g = (i) => (($("#" + i) || {}).value || "").trim(), n = g("su_n").replace(/\s+/g, " "), e = g("su_e").toLowerCase(),
          code = g("su_c"), p = g("su_p"), w = ($("#su_w") || {}).value || "", w2 = ($("#su_w2") || {}).value || "";
        const failed = pwResults(w).filter((r) => !r[1]).map((r) => r[0]);
        const agreed = $("#su_ag") && $("#su_ag").checked;
        const verified = SU.stage === "done";
        const bad = !NAME_RE.test(n) ? ["su_n", "Enter your full name (letters only, at least 2 characters)."]
          : !EMAIL_RE.test(e) ? ["su_e", "Enter a valid email address, e.g. you@example.com."]
          : !verified && SU.stage !== "code" ? ["su_e", 'Click "Send code" to get a verification code for this email.']
          : !verified && !/^\d{6,10}$/.test(code) ? ["su_c", "Enter the 6-digit code we emailed you."]
          : !PH_RE.test(p) ? ["su_p", p.length !== 11 ? `Enter your complete 11-digit mobile number (you have ${p.length}).` : "Mobile numbers start with 09."]
          : failed.length ? ["su_w", "Your password still needs: " + failed.map((t) => t[0].toLowerCase() + t.slice(1)).join(", ") + "."]
          : w !== w2 ? ["su_w2", "The two passwords do not match."]
          : !agreed ? ["su_ag", "Please agree to the Privacy Policy (RA 10173) and Terms of Service to continue."] : null;
        if (bad) { err(bad[1]); shake(bad[0]); document.getElementById(bad[0]).focus(); pwCheck(); return; }
        const btn = document.querySelector(".card.auth .btn[onclick='doSignup()']");
        SU.busy = true; if (btn) { btn.disabled = true; btn.textContent = "Creating account..."; }
        const stop = () => { SU.busy = false; if (btn) { btn.disabled = false; btn.textContent = "Create account"; } };
        try {
          if (!verified) {
            try { await FN.verifySignupCode(SU.email, code); }
            catch (x) { stop(); hint("su_c", (x && x.message) || "That code isn't right.", "err"); err((x && x.message) || "That code isn't right."); return $("#su_c").focus(); }
            const pending = await FN.pendingSignupEmail().catch(() => SU.email);
            if (!pending) {
              // This email already had a finished account: the code proved it's theirs, so log them in (the password is not changed).
              SU = { stage: "email" };
              const dest = await FN.myHomePortal().catch(() => null);
              if (dest === "owner" || dest === "staff") { location.replace(FN.portalUrl(dest)); return; }
              if (!(await startSession())) { await FN.signOut(); return go("login"); }
              notice("You already have an account with this email, so we logged you in. Your password was not changed.", { title: "Welcome back", tone: "ok" });
              return afterLogin();
            }
            SU = { stage: "done", email: SU.email, busy: true };
          }
          await FN.finishSignup({ fullName: n, phone: p, password: w });
          SU = { stage: "email" };
          if (!(await startSession())) { await FN.signOut(); return go("login"); }
          notice("Your account is ready. Welcome to Fairytale Nails!", { title: "Account created", tone: "ok" });
          afterLogin();
        } catch (x) {
          stop();
          err((x && x.message) || "We couldn't finish creating your account. Please try again.");
        }
      }
      // Profile menu in the top right: who's signed in, My Appointments, Account and Log out.
      // Round profile picture, or the initials when there is none.
      const avHtml = (cls, ini) => (U && U.avatar ? `<span class="${cls} has-img"><img src="${esc(U.avatar)}" alt=""></span>` : `<span class="${cls}">${esc(ini)}</span>`);
      const initials = () => (U.name || U.user || "Account").trim().split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase();
      function profileBtn() {
        const nm = (U.name || U.user || "Account").trim(), ini = nm.split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase();
        return `<div class="prof"><button class="prof-b" aria-haspopup="true" onclick="event.stopPropagation();this.parentNode.classList.toggle('open')">${avHtml("av", ini)}<span class="prof-n">${esc(nm.split(/\s+/)[0])}</span>${ic("chevron-down")}</button><div class="prof-m" role="menu"><div class="prof-h"><b>${esc(nm)}</b><br><small>${esc(U.email || "")}</small></div><a role="menuitem" href="#/appointments" onclick="event.preventDefault();go('mine')">My Appointments</a><a role="menuitem" href="#/account" onclick="event.preventDefault();go('acct')">Account</a><a role="menuitem" class="prof-out" href="#/" onclick="event.preventDefault();askLogout()">Log out</a></div></div>`;
      }
      document.addEventListener("click", () => document.querySelectorAll(".prof.open").forEach((x) => x.classList.remove("open")));
      // Log out sits away from "Book Appointment" and asks first, so it can't be hit by accident (TC-21).
      const askLogout = () => modal(`<h3>Log out?</h3><p>You'll need to log in again to book or to see your appointments.</p>${MF('<button class="btn w" onclick="modal()">Stay logged in</button><button class="btn danger" onclick="modal();doLogout()">Log out</button>')}`);
      async function doLogout() {
        stopWatching();
        await FN.signOut(); U = null; DB.appts = []; B = { step: 0 }; clearDraft();
        NT = []; NT_SEEN = null; const nt = document.getElementById("ntc"); if (nt) nt.remove();
        go("home");
      }

      async function submitB() {
        if (B.busy) return;
        if (!U) return go("login");
        B.busy = true; B.err = ""; render();
        try {
          const a = await FN.createHold({ serviceIds: [...B.sel], date: B.date, startMin: B.slot, techId: B.tech || 0, method: B.tech ? "tech" : "time", name: B.name, phone: B.phone, email: B.email, notes: B.notes });
          if (B.refFile) { try { await FN.uploadReference(B.refFile, a.id); } catch (x) { console.warn("reference upload failed", x); } }
          FN.resetAttempt(); clearSlots();
          await loadAppts();
          const opt = payOptFor(sm("p"), B.opt);
          B = { step: 0 };
          clearDraft();
          return openPay(a.id, opt);
        } catch (e) {
          B.busy = false;
          if (/SLOT_UNAVAILABLE|HOLD_EXPIRED|CUSTOMER_DOUBLE_BOOKING/.test(e.code || e.message)) {
            clearSlots(); FN.resetAttempt(); B.warn = e.message; B.slot = null; B.step = bidx("time");
          } else B.err = (e.message || "Something went wrong. Please try again.") + " If your slot was reserved, you can finish paying from My Appointments.";
        }
        render();
      }
      function payHold(id) {
        let o = "down"; // the choice made while booking (down or full), if this tab remembers it
        try { o = sessionStorage.getItem("ft_payopt_" + id) || "down"; } catch (e) { /* default */ }
        openPay(id, o);
      }
      /* ---------- pay & upload receipt: GCash outside the site, staff verify the screenshot ---------- */
      let PAY = null; // { id, opt, exp, file, err, busy, sent, expired }
      const payOpt = (v, cur, t, d, amt, target) =>
        `<button class="opt ${cur === v ? "on" : ""}" onclick="${target}='${v}';render()"><span><b>${t}</b><br><small>${d}</small></span><b class="pr">${php(amt)}</b></button>`;
      function openPay(id, opt) {
        const a = DB.appts.find((x) => x.id === id);
        PAY = { id, opt: opt || "down", exp: a && a.exp, file: null, err: "" };
        P = "book"; render(); scrollTo(0, 0);
      }
      const payAmt = (a) => (payOptFor(a.price, PAY.opt) === "full" ? fullFor(a.price, a.loy) : downFor(a.price));
      const RCPT = {}; // receipt file -> short-lived link for the preview
      // Preview of the receipt the customer sent: the file just picked, or the stored copy after a refresh (TC-15).
      function rcptHtml(sp) {
        const local = PAY && PAY.file ? PAY.file : null, path = (sp && sp.path) || "";
        const pdf = local ? local.type === "application/pdf" : /\.pdf$/i.test(path);
        let url = "";
        if (local) url = PAY.fileUrl || (PAY.fileUrl = URL.createObjectURL(local));
        else if (path) {
          if (!(path in RCPT)) {
            RCPT[path] = "";
            (FN.raw || FN).receiptUrl(path)
              .then((u) => (RCPT[path] = u), () => (RCPT[path] = null))
              .then(() => { if (P === "book" && PAY && !$("#md").innerHTML) render(); });
          }
          url = RCPT[path];
        }
        if (!url) return `<p class="mute">${url === "" && path ? "Loading your receipt…" : "The receipt preview isn't available right now."}</p>`;
        return pdf
          ? `<p><a class="btn w sm" href="${esc(url)}" target="_blank" rel="noopener">Open your receipt (PDF)</a></p>`
          : `<a href="${esc(url)}" target="_blank" rel="noopener"><img class="rcptimg" src="${esc(url)}" alt="Your payment receipt"></a>`;
      }
      // Preview of the receipt the customer just chose (before sending), so they can check it is the right one.
      function rcptPrev() {
        const fl = PAY && PAY.file;
        if (!fl) return "";
        const url = PAY.fileUrl || (PAY.fileUrl = URL.createObjectURL(fl)), img = /^image\/(jpeg|png|webp)$/.test(fl.type);
        return `<div class="rcpt-prev"><div class="rcpt-prev-h"><b>Preview</b><button class="btn w sm" type="button" onclick="clearRcpt()">${ic("x")} Remove</button></div>${img
          ? `<a href="${esc(url)}" target="_blank" rel="noopener" title="Open full size"><img src="${esc(url)}" alt="Preview of your receipt"></a><small class="mute">Check that the amount and reference number are easy to read.</small>`
          : `<p class="rcpt-file">${ic(/pdf$/i.test(fl.type) ? "file-text" : "image")} <a href="${esc(url)}" target="_blank" rel="noopener">${esc(fl.name)}</a> <small class="mute">(${(fl.size / 1048576).toFixed(1)} MB, opens in a new tab)</small></p>`}</div>`;
      }
      function clearRcpt() {
        if (!PAY) return;
        if (PAY.fileUrl) URL.revokeObjectURL(PAY.fileUrl);
        PAY.file = null; PAY.fileUrl = null; PAY.err = "";
        if (!PAY.refTyped) PAY.ref = "";
        render();
      }
      // TC-11 / TC-12: only JPG, PNG, WEBP, HEIC or PDF files up to 10 MB. "Send receipt" stays off until a good file is chosen.
      function pickRcpt(el) {
        const f = el.files && el.files[0];
        PAY.err = ""; PAY.file = null; PAY.fileUrl = null; PAY.ocr = "";
        if (f) {
          if (!/^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/.test(f.type)) PAY.err = "That file type isn't accepted. Upload a JPG, PNG or WEBP image, or a PDF.";
          else if (f.size > 10 * 1024 * 1024) PAY.err = `That file is ${(f.size / 1048576).toFixed(1)} MB. Receipts must be 10 MB or smaller.`;
          else PAY.file = f;
        }
        render();
        if (PAY.file && /^image\/(jpeg|png|webp)$/.test(PAY.file.type)) readRef(PAY.file); // PDFs and HEIC: typed by hand
      }
      /* ---------- reference number: 13-digit numeric only, OCR-assisted & always editable ---------- */
      const refClean = (v) => String(v || "").replace(/\D/g, "").slice(0, 13);
      const sendReady = () => !!(PAY && PAY.file && refClean(PAY.ref).length === 13);
      function refHint() {
        if (!PAY) return "";
        const n = refClean(PAY.ref).length;
        if (PAY.ocr === "reading") return "Reading the 13-digit reference number from your receipt…";
        if (PAY.ocr === "found" && !PAY.refTyped && n === 13) return "✓ 13 / 13 digits filled from your receipt. Check that it matches, and fix it if needed.";
        if (PAY.ocr === "none" && !n) return "We couldn't read it from the receipt. Please type the 13-digit reference number.";
        if (n > 0 && n < 13) return `${n} / 13 digits — enter all 13 numbers from your receipt (Ref No.).`;
        if (n === 13) return "✓ 13 / 13 digits entered. Double-check it matches your receipt.";
        return "Required. Enter the 13-digit numeric reference number from your receipt (Ref No.).";
      }
      // Updates the hint and the Send button without redrawing, so typing isn't interrupted.
      function refState() {
        const st = $("#prefst"), b = $("#psend"), r = $("#pready");
        if (st) st.textContent = refHint();
        if (b) b.disabled = !!PAY.busy || !sendReady();
        if (r) r.textContent = sendReady() ? "" : "Upload your receipt and enter the 13-digit reference number to turn on Send receipt.";
      }
      // GCash numeric Ref No.: extract exact 13 digits (repairing common OCR digit look-alikes O/0, I/1, S/5, B/8, Z/2).
      const MONTHS = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[.,]?$/i;
      function findRef(text) {
        const s = String(text || "").replace(/[|]/g, "1").replace(/[\u2014\u2013]/g, "-");
        const fixDigits = (t) => t.replace(/[Oo]/g, "0").replace(/[Il]/g, "1").replace(/S/g, "5").replace(/B/g, "8").replace(/Z/g, "2");
        // 1. After a "Ref No." / "Reference ID" / "Ref #" label: gather digits and check for 13-digit match.
        const re = /\bref(?:erence)?\.?\s*(?:n[o0a]\.?|num(?:ber)?\.?|id|#|code)?\s*[:#.]?\s*([\s\S]{0,60})/gi;
        let m;
        while ((m = re.exec(s))) {
          const toks = m[1].replace(/[:#]/g, " ").split(/\s+/).filter(Boolean), keep = [];
          for (const t0 of toks) {
            const t = t0.replace(/[^A-Za-z0-9]/g, "");
            if (!t || MONTHS.test(t0) || (/^[A-Za-z]+$/.test(t) && t.length > 3)) break;
            if (keep.join("").length >= 8 && MONTHS.test(t.replace(/\d+$/, ""))) break;
            keep.push(t);
            if (keep.join("").length >= 24) break;
          }
          const c = fixDigits(keep.join("")).replace(/\D/g, "");
          if (c.length >= 13) return c.slice(0, 13);
        }
        // 2. No label found: exact 13-digit GCash pattern ("9015 123 456789"), then any 13-digit run not starting with a phone prefix.
        const g = s.match(/\b\d{4}\s?\d{3}\s?\d{6}\b/);
        if (g) return g[0].replace(/\D/g, "").slice(0, 13);
        const runs = (s.match(/\b\d[\d ]{11,17}\d\b/g) || []).map((x) => x.replace(/\D/g, "")).filter((x) => x.length === 13 && !/^(09|639)/.test(x));
        return runs[0] || "";
      }
      let OCR_LIB = null;
      const loadOcr = () => OCR_LIB || (OCR_LIB = new Promise((res, rej) => {
        const sc = document.createElement("script");
        sc.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
        sc.onload = () => res(window.Tesseract);
        sc.onerror = () => { OCR_LIB = null; rej(new Error("ocr unavailable")); };
        document.head.appendChild(sc);
      }));
      // Makes a receipt easier to read: grey, dark text on light (dark-mode screenshots are flipped), strong contrast,
      // and small screenshots enlarged. Returns a PNG blob, or the original file if the browser can't do it.
      async function ocrPrep(file) {
        try {
          const bmp = await createImageBitmap(file), k = Math.min(3, Math.max(1, 1600 / bmp.width)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
          const c = document.createElement("canvas"); c.width = w; c.height = h;
          const g = c.getContext("2d", { willReadFrequently: true });
          g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, w, h);
          const d = g.getImageData(0, 0, w, h), p = d.data;
          let sum = 0, lo = 255, hi = 0;
          for (let i = 0; i < p.length; i += 4) { const y = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = y; sum += y; }
          const inv = sum / (p.length / 4) < 110; // mostly dark: a dark-mode receipt
          for (let i = 0; i < p.length; i += 4) { const y = inv ? 255 - p[i] : p[i]; p[i] = y; if (y < lo) lo = y; if (y > hi) hi = y; }
          const span = Math.max(1, hi - lo);
          for (let i = 0; i < p.length; i += 4) { const y = Math.max(0, Math.min(255, ((p[i] - lo) / span) * 255 * 1.15 - 15)); p[i] = p[i + 1] = p[i + 2] = y; }
          g.putImageData(d, 0, 0);
          return await new Promise((r) => c.toBlob((x) => r(x || file), "image/png"));
        } catch (e) { return file; }
      }
      async function readRef(file) {
        const id = (PAY.ocrId = (PAY.ocrId || 0) + 1);
        PAY.ocr = "reading"; refState();
        let ref = "";
        try {
          const T = await loadOcr();
          // Cleaned-up copy first; if nothing is found, try the photo exactly as it was sent.
          for (const img of [await ocrPrep(file), file]) {
            if (!PAY || PAY.ocrId !== id) return;
            const r = await T.recognize(img, "eng");
            ref = findRef(r && r.data && r.data.text);
            if (ref) break;
          }
        } catch (e) { console.warn("receipt reading failed", e); /* the customer types it */ }
        if (!PAY || PAY.ocrId !== id) return;
        PAY.ocr = ref ? "found" : "none";
        if (ref && !PAY.refTyped) { PAY.ref = ref; const el = $("#pref"); if (el) el.value = ref; }
        refState();
      }
      function payView() {
        const a = DB.appts.find((x) => x.id === PAY.id), done = () => "PAY=null;B={step:0};go('mine')";
        if (PAY.sent || (a && a.status === "verifying")) {
          const sp = (a && a.sentPay) || {}, help = contactHtml("stack");
          return W(`<h2>Receipt sent</h2><div class="card"><p style="margin-top:0">Thank you! We received your payment receipt.</p><dl class="sumlist"><dt>Booking number</dt><dd><b>${esc(a ? a.code : "")}</b></dd>${a ? `<dt>Services</dt><dd>${esc(a.svc)}</dd><dt>Date &amp; time</dt><dd>${bfl(a.date)} at ${m2t(a.start)}</dd><dt>Nail technician</dt><dd>${a.staff ? esc(te(a.staff)) : "Any available technician (the salon assigns one)"}</dd>` : ""}<dt>Amount sent</dt><dd><b>${php(sp.amount || (a ? payAmt(a) : 0))}</b> · ${(sp.opt || PAY.opt) === "full" ? "full payment" : "down payment"} via GCash</dd><dt>Status</dt><dd>${pill("verifying")}</dd></dl>
<h3 class="payh">Your receipt</h3>${rcptHtml(sp)}
<h3 class="payh">When will it be confirmed?</h3><p style="margin:0">The salon checks receipts during opening hours: ${openTxt()}, ${m2t(DB.hours.o)} to ${m2t(DB.hours.c)}. Receipts sent outside those hours are checked when the salon opens. You'll see the update in My Appointments.</p>${help ? `<h3 class="payh">Questions about your payment?</h3>${help}` : ""}</div><p><button class="btn" onclick="${done()}">View my appointments</button></p>`, 720);
        }
        if (a && ["confirmed", "waiting", "service", "completed"].includes(a.status))
          return W(`<h2>Payment confirmed</h2><div class="card"><p style="margin-top:0">The salon has checked your payment. Booking <b>${esc(a.code)}</b> is confirmed.</p><p style="margin:0">${esc(a.svc)}<br>${bfl(a.date)} at ${m2t(a.start)}${a.staff ? " with " + esc(te(a.staff)) : ""}</p></div><p><button class="btn" onclick="${done()}">View my appointments</button></p>`);
        if (a && a.status === "cancelled" && a.rej)
          return W(`<h2>Payment not accepted</h2><div class="card"><p style="margin-top:0">The salon couldn't confirm your payment for booking <b>${esc(a.code)}</b>: ${esc(a.rej)}.</p><p style="margin:0">The time slot was released. Please book again, or contact the salon if you think this is a mistake.</p>${contactHtml("stack")}</div><p><button class="btn" onclick="PAY=null;B={step:0};go('book')">Book again</button> <button class="btn w" onclick="${done()}">My appointments</button></p>`);
        if (!a || PAY.expired || a.status !== "pending")
          return W(`<h2>Your reserved time ran out</h2><div class="card"><p>We did not receive a receipt within ${DB.hold} minutes, so the time slot was released. Please book again. If you already sent money, contact the salon with your receipt.</p>${contactHtml("stack")}</div><p><button class="btn" onclick="PAY=null;B={step:0};go('book')">Book again</button> <button class="btn w" onclick="${done()}">My appointments</button></p>`);
        if (!needsDown(a.price)) PAY.opt = "full";
        PAY.method = "gcash";
        const pay = DB.pay || {}, amt = payAmt(a), hasPay = !!(pay.gcashNumber || pay.qrUrl),
          num = pay.gcashNumber, nm = pay.gcashName, qr = pay.qrUrl;
        return W(`<h2>Pay &amp; upload your GCash receipt</h2>
<div class="card"><div class="row"><span>Booking <b>${esc(a.code)}</b><br><small>${esc(a.svc)} · ${bfl(a.date)} at ${m2t(a.start)}${a.staff ? " · with " + esc(te(a.staff)) : ""}</small></span><span class="paytimer" aria-live="polite">Time left <b id="paycd">${cdText()}</b></span></div></div>
${a.rej ? `<div class="msg" style="margin:.7rem 0"><b>New receipt requested:</b> ${esc(a.rej)}. Your time slot is still held — please upload a clearer receipt before the timer runs out.</div>` : ""}
<h3 class="payh">1. Amount to pay</h3>${!needsDown(a.price)
  ? `<div class="card paysum"><div class="row"><span><b>Full payment</b><br><small>Bookings under ₱${DP_MIN} don't need a down payment, so you pay the full amount now.${loyNote(a.price, a.loy)}</small></span><b class="pr">${php(fullFor(a.price, a.loy))}</b></div></div>`
  : `<div class="sg">${payOpt("down", PAY.opt, "Down payment", "Pay the rest at the salon." + (a.loy ? ` Your ${a.loy}% loyalty reward comes off the bill at the salon.` : ""), downFor(a.price), "PAY.opt")}${payOpt("full", PAY.opt, "Full payment", "Pay the estimated total now." + loyNote(a.price, a.loy), fullFor(a.price, a.loy), "PAY.opt")}</div>`}
${hasPay ? `<h3 class="payh">2. Send ${php(amt)} via GCash</h3><div class="card payto">${qr ? `<figure class="payqrw"><img class="payqr" src="${esc(qr)}" alt="GCash payment QR code"><figcaption><span class="plogo sm gcash">GCash</span> Scan with GCash</figcaption></figure>` : ""}<div>${num ? `<div class="payacct"><span class="plogo sm gcash">GCash</span>${nm ? `<br><small>Account name: ${esc(nm)}</small>` : ""}<br><span class="paynum">${esc(fmtPhone(num))}</span> <button class="btn sm w" type="button" onclick="copyNum('${esc(num)}',this)">Copy number</button></div>` : '<p class="mute" style="margin:0">Scan the QR code with your GCash app.</p>'}${pay.note ? `<p class="mute" style="margin:.6rem 0 0">${esc(pay.note)}</p>` : ""}<p class="mute" style="margin:.6rem 0 0">Please put your booking number <b>${esc(a.code)}</b> in the message, if your app allows it.</p></div></div>` : `<h3 class="payh">2. Send ${php(amt)} via GCash</h3><div class="msg">The salon hasn't added its GCash details yet, so please don't send money yet. Contact the salon to arrange your payment.${contactHtml("stack")}</div>`}
<h3 class="payh">3. Upload your GCash receipt</h3><div class="card"><b style="font-size:.9rem">Screenshot, photo or PDF of your GCash receipt</b>${dropZone({ id: "pf", accept: "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf", onchange: "pickRcpt(this)", file: PAY.file, title: "Drop your receipt here or <u>browse</u>", hint: "Required. JPG, PNG, WEBP or PDF, up to 10 MB. Make sure the amount and 13-digit Ref No. are clearly visible." })}${rcptPrev()}
<label for="pref">GCash reference number (13 digits)</label><input id="pref" type="text" inputmode="numeric" pattern="[0-9]{13}" maxlength="13" autocomplete="off" spellcheck="false" placeholder="e.g. 9015123456789" value="${esc(refClean(PAY.ref || ""))}" oninput="const d=refClean(this.value);if(this.value!==d)this.value=d;PAY.ref=d;PAY.refTyped=true;refState()"><small class="fhint" id="prefst">${refHint()}</small>${PAY.err ? `<div class="msg">${esc(PAY.err)}</div>` : ""}<p style="margin-bottom:0"><button class="btn" id="psend" ${PAY.busy || !sendReady() ? "disabled" : ""} onclick="sendReceipt()">${PAY.busy ? "Sending..." : "Send receipt"}</button> <button class="btn w" onclick="${done()}">Pay later</button></p>${PAY.busy ? "" : `<small class="mute" id="pready">${sendReady() ? "" : "Upload your GCash receipt and enter the 13-digit reference number to turn on Send receipt."}</small>`}</div>`, 720);
      }
      // "m:ss" until a server-set expiry time (the clock survives a refresh because it comes from the database).
      const timeLeft = (iso) => {
        const ms = iso ? new Date(iso) - Date.now() : 0;
        if (!(ms > 0)) return "0:00";
        const t = Math.ceil(ms / 1000);
        return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
      };
      function cdText() { return timeLeft(PAY && PAY.exp); }
      let CD_REFRESH = false;
      setInterval(() => {
        // My Appointments: live "time left to pay" on bookings waiting for a receipt (TC-14)
        document.querySelectorAll(".cdx").forEach((el) => {
          el.textContent = timeLeft(el.dataset.exp);
          if (new Date(el.dataset.exp) - Date.now() <= 0 && !CD_REFRESH) {
            CD_REFRESH = true; // the server releases the slot within a minute, then the card shows the new status
            setTimeout(async () => { try { await loadAppts(true); } catch (e) { /* try again later */ } CD_REFRESH = false; if (P === "mine" && !$("#md").innerHTML) render(); }, 60000);
          }
        });
        if (!PAY || PAY.sent || PAY.expired || PAY.busy || !PAY.exp) return;
        const el = document.getElementById("paycd");
        if (el) el.textContent = cdText();
        if (new Date(PAY.exp) - Date.now() <= 0) { PAY.expired = true; if (P === "book") render(); }
      }, 1000);
      function copyNum(n, b) {
        const ok = () => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1500); };
        navigator.clipboard ? navigator.clipboard.writeText(n).then(ok, () => {}) : ok();
      }
      async function sendReceipt() {
        if (!PAY || PAY.busy) return;
        if (!PAY.file) { PAY.err = "Choose a screenshot or photo of your receipt first."; return render(); }
        const ref = refClean(PAY.ref);
        if (ref.length !== 13) { PAY.err = "Reference number must be exactly 13 digits (numbers only)."; return render(); }
        const method = "gcash";
        PAY.busy = true; PAY.err = ""; render();
        try {
          const ap = DB.appts.find((x) => x.id === PAY.id);
          if (ap) PAY.opt = payOptFor(ap.price, PAY.opt);
          await FN.submitReceipt(PAY.id, PAY.file, PAY.opt, method, ref);
          PAY.sent = true;
          await loadAppts(true);
          PAY.busy = false;
          return sentOverlay();
        } catch (e) {
          const m = e.message || "";
          if (/HOLD_EXPIRED/.test(m)) PAY.expired = true;
          else PAY.err = /NOT_FOUND|INVALID/.test(m) ? "Something went wrong. Please try again." : m;
        }
        PAY.busy = false; render();
      }
      // Receipt sent: a pop-up over the page with a confetti burst, then straight on to My Appointments.
      const SENT_SECS = 5;
      function sentOverlay() {
        const a = DB.appts.find((x) => x.id === PAY.id), sp = (a && a.sentPay) || {};
        const amt = php(sp.amount || (a ? payAmt(a) : 0)), kind = (sp.opt || PAY.opt) === "full" ? "full payment" : "down payment";
        let n = SENT_SECS;
        document.body.classList.remove("rcp");
        $("#md").innerHTML = `<div class="mb sent-ov" onclick="if(event.target===this)sentGo()" role="dialog" aria-modal="true" aria-labelledby="sent_h"><div class="mc sent-c">${tick}<h3 id="sent_h">Receipt sent!</h3><p>Thank you! We received your ${kind} of <b>${amt}</b>${a ? ` for booking <b>${esc(a.code)}</b>` : ""}. The salon will check it and confirm your appointment.</p><button class="btn" onclick="sentGo()">View booking details</button><small class="mute sent-n" id="sent_n">Opening your booking details in ${n}s…</small><div class="sent-bar"><i style="animation-duration:${SENT_SECS}s"></i></div></div></div>`;
        confetti();
        clearInterval(sentOverlay.t);
        sentOverlay.t = setInterval(() => {
          n--;
          const el = document.getElementById("sent_n");
          if (n <= 0 || !el) return sentGo();
          el.textContent = `Opening your booking details in ${n}s…`;
        }, 1000);
      }
      function sentGo() {
        clearInterval(sentOverlay.t);
        confetti();
        modal();
        const id = PAY && PAY.id;
        PAY = null; B = { step: 0 }; MT = "Upcoming"; MS = "";
        go("mine");
        if (id) apptDetails(id);
      }
      // A burst of hearts, sparkles and paper bits falling over the page (skipped for visitors who prefer less motion).
      function confetti() {
        if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const box = document.createElement("div"), cols = ["var(--red)", "var(--deep)", "var(--head)", "#f2b8c6", "#ffffff"];
        box.className = "confetti"; box.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 70; i++) {
          const p = document.createElement("span"), sq = i % 3 === 0, c = cols[i % cols.length];
          if (sq) p.className = "cf-sq"; else p.textContent = i % 2 ? "✦" : "♡";
          p.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;--x:${(Math.random() * 200 - 100).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;color:${c};${sq ? "background:" + c + ";" : ""}animation-delay:${(Math.random() * 0.6).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.4).toFixed(2)}s;font-size:${(0.8 + Math.random() * 1.1).toFixed(2)}rem`;
          box.appendChild(p);
        }
        document.body.appendChild(box);
        setTimeout(() => box.remove(), 4500);
      }
      /* ---------- My Appointments: details, reschedule ---------- */
      const canMove = (a) => ["confirmed", "verifying"].includes(a.status) && new Date(a.startISO) - Date.now() > 2 * 36e5 && !(a.req && a.req.status === "pending");
      const reqWhen = (q) => bfl(q.date) + " at " + m2t(q.start) + (q.tech ? " with " + te(q.tech) : "");
      function apptActs(a) {
        const b = [];
        if (a.status === "pending") b.push(`<button class="btn sm" onclick="payHold('${a.id}')">Pay &amp; upload receipt</button>`);
        b.push(`<button class="btn sm w" onclick="apptDetails('${a.id}')">View details</button>`);
        if (a.sale && a.sale.status === "paid") b.push(`<button class="btn sm w" onclick="viewOfficialReceipt('${a.id}')">Official receipt</button>`);
        if (a.status === "completed") {
          const rv = MY_REV[a.id];
          b.push(`<button class="btn sm ${rv ? "w" : ""}" onclick="openRate('${a.id}')">${rv ? "Rated ★ " + rv.rating + "/5" : "Rate visit ★"}</button>`);
        }
        if (canMove(a)) b.push(`<button class="btn sm w" onclick="openResched('${a.id}')">Reschedule</button>`);
        const live = a.req && ["confirmed", "verifying"].includes(a.status);
        if (live && a.req.status === "pending") b.push(`<button class="btn sm w" onclick="askWithdraw('${a.id}')">Withdraw request</button>`);
        const past = a.startISO && new Date(a.startISO) <= Date.now();
        if (["pending", "confirmed"].includes(a.status) && !past) b.push(`<button class="btn sm w" onclick="askCancel('${a.id}')">Cancel</button>`);
        const rq = !live ? "" : a.req.status === "pending"
          ? `<div class="msg ok" style="margin:.5rem 0 0">Reschedule requested: <b>${esc(reqWhen(a.req))}</b>. Waiting for the salon to approve. Your current time stays booked until then.</div>`
          : `<div class="msg" style="margin:.5rem 0 0">Your request to move to ${esc(reqWhen(a.req))} was declined${a.req.reason ? ": " + esc(a.req.reason) : ""}. Your original time is kept.</div>`;
        const note = a.status === "pending" ? (a.exp ? `<small>Pay and upload your receipt within <b class="cdx" data-exp="${esc(a.exp)}">${timeLeft(a.exp)}</b>, or the time slot is released.</small>` : "<small>Your time slot is held for a few minutes until you upload your payment receipt.</small>")
          : past && ["confirmed", "verifying", "waiting", "service"].includes(a.status) ? "<small>This appointment time has passed. It will move to Completed once the salon marks your visit as done.</small>"
          : a.status === "verifying" ? "<small>We received your receipt. The salon will confirm your booking once they have checked the payment.</small>" : "";
        const rej = a.status === "cancelled" && a.rej ? `<div class="msg" style="margin:.5rem 0 0">Payment not accepted: ${esc(a.rej)}. The time slot was released. Please book again or contact the salon.</div>`
          : a.status === "pending" && a.rej ? `<div class="msg" style="margin:.5rem 0 0"><b>New receipt requested:</b> ${esc(a.rej)}. Your slot is still held — please upload a clearer receipt before time runs out.</div>` : "";
        return `${rq}${rej}<p class="row" style="justify-content:flex-start;gap:.4rem;margin:.5rem 0 0">${b.join("")}</p>${note}`;
      }
      // The booking whose details pop-up is open right now (null when it is closed or another pop-up replaced it).
      const openDetailsId = () => { const mc = $("#md .mc[data-appt]"); return mc ? mc.dataset.appt : null; };
      // quiet = a live update is refreshing a pop-up that is already open: no loading screen, and give up if it was closed meanwhile.
      async function apptDetails(id, quiet) {
        const a = DB.appts.find((x) => x.id === id);
        if (!a) return;
        let H = [];
        try { H = await (quiet ? (FN.raw || FN) : FN).myAppointmentHistory(id); } catch (e) { /* details still show without the timeline */ }
        const rp = a.sentPay || a.paidPay, rpath = rp && rp.path;
        if (rpath && !RCPT[rpath]) { try { RCPT[rpath] = await (FN.raw || FN).receiptUrl(rpath); } catch (e) { RCPT[rpath] = null; } }
        if (quiet && openDetailsId() !== id) return;
        const row = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : "");
        const when = (iso) => new Date(iso).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
        const html = `<h3>Appointment details</h3><p style="margin-top:0">${pill(a.status)}</p><dl class="sumlist">${row("Booking number", "<b>" + esc(a.code) + "</b>")}${row("Services", esc(a.svc))}${row("Date & time", bfl(a.date) + " at " + m2t(a.start) + " to " + m2t(a.start + a.dur))}${row("Duration", a.estD)}${row("Technician", a.staff ? esc(te(a.staff)) : "Any available technician")}${row(a.status === "completed" ? "Total" : "Estimated price", a.estP || php(a.price))}${row("Paid", a.paid ? php(a.paid) : "")}${a.req && a.req.status === "pending" ? row("Requested new time", esc(reqWhen(a.req)) + " <small>(waiting for approval)</small>") : ""}${row("Waiting to be checked", a.sent ? php(a.sent) : "")}${row("Notes", esc(a.notes))}${a.status === "cancelled" && a.rej ? row("Payment not accepted", esc(a.rej)) : a.status === "pending" && a.rej ? row("New receipt requested", esc(a.rej)) : ""}</dl>${rpath ? `<h3 style="font-size:1rem;margin:1rem 0 .3rem">Your uploaded payment receipt</h3><p class="mute" style="margin:0 0 .4rem"><small>${php(rp.amount)} · ${rp.opt === "full" ? "full payment" : "down payment"} via GCash</small></p>${rcptHtml({ path: rpath })}` : ""}${["pending", "verifying", "confirmed"].includes(a.status) ? `<p class="mute policy"><small><b>Changes and cancellations:</b> ${POLICY}</small></p>` : ""}${H.length ? `<h3 style="font-size:1rem;margin:1rem 0 .3rem">History</h3>${H.map((h) => `<div style="border-top:1px solid var(--line);padding:.4rem 0"><small class="mute">${when(h.created_at)}</small><br>${esc(h.action)}</div>`).join("")}` : ""}${MF(`${a.sale && a.sale.status === "paid" ? `<button class="btn w" onclick="viewOfficialReceipt('${a.id}')">Official receipt</button>` : ""}${canMove(a) ? `<button class="btn w" onclick="modal();openResched('${a.id}')">Reschedule</button>` : ""}<button class="btn" onclick="modal()">Close</button>`)}`;
        // Live refresh: swap the contents in place, so the pop-up keeps its scroll position and does not fade in again.
        if (quiet) { $("#md .mc").innerHTML = html; return; }
        modal(html);
        const mc = $("#md .mc");
        if (mc) mc.dataset.appt = id;
      }
      function viewOfficialReceipt(id) {
        const a = DB.appts.find((x) => x.id === id);
        if (!a || !a.sale) return;
        const s = a.sale, cPhp = (n) => "₱" + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
        const cPayLbl = (m) => ({ cash: "Cash", gcash: "GCash", gcash_counter: "GCash" })[String(m || "").toLowerCase()] || String(m || "Paid");
        const items = (s.sale_items && s.sale_items.length) ? s.sale_items : (a.rawItems || []).map((i) => ({ name: i.name, quantity: 1, unit_price: i.unit_price }));
        const blankCount = Math.max(0, 5 - items.length), disc = +s.discount_amount > 0;
        const paidRows = (a.pays || []).filter((p) => p.status === "paid");
        const paidTot = paidRows.reduce((t, p) => t + +p.amount, 0) || Math.max(0, (+s.total || 0) - (+s.balance_due || 0));
        const methods = [...new Set(paidRows.map((p) => cPayLbl(p.method)))].join(", ") || "Paid";
        const whenTxt = new Date(s.paid_at || s.created_at || a.startISO).toLocaleString("en-PH", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
        const tulips = '<svg class="rcp-tulips" width="46" height="44" viewBox="0 0 48 46" fill="none" aria-hidden="true"><path d="M14 42V22" stroke="#85a170" stroke-width="2" stroke-linecap="round"/><path d="M14 35C9 33 7 29 7 26C10 27 13 30 14 35Z" fill="#99b484"/><path d="M14 37C19 35 21 31 21 28C18 29 15 32 14 37Z" fill="#85a170"/><path d="M9 13C9 20 11 23 14 23C17 23 19 20 19 13L16.5 16.5L14 11L11.5 16.5L9 13Z" fill="#ead089"/><path d="M33 42V25" stroke="#85a170" stroke-width="2" stroke-linecap="round"/><path d="M33 36C29 34 27 31 27 28C30 29 32 32 33 36Z" fill="#99b484"/><path d="M33 38C37 36 39 33 39 30C36 31 34 34 33 38Z" fill="#85a170"/><path d="M28.5 17C28.5 23 30.5 26 33 26C35.5 26 37.5 23 37.5 17L35.2 20L33 15L30.8 20L28.5 17Z" fill="#e9b9b9"/></svg>';
        const rowsHtml = items.map((l) => `<tr><td>${esc(l.name)}</td><td>${l.quantity || 1}</td><td>${cPhp(l.unit_price)}</td><td>${cPhp((+l.unit_price || 0) * (l.quantity || 1))}</td></tr>`).join("")
          + Array.from({ length: blankCount }).map(() => "<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>").join("");
        const cashTend = +s.cash_tendered || 0, cashChg = +s.change_given || 0, counterPaid = Math.max(0, paidTot - (+s.deposit_applied || 0));
        modal(`<div class="rcp-sheet">
          <div class="rcp-top">
            <div class="rcp-meta"><div><b>Date:</b> ${esc(whenTxt)}</div><div><b>Receipt No.:</b> ${esc(s.receipt_no || a.code)}</div><div><b>Customer:</b> ${esc(s.customer_name || a.name)}</div>${+s.balance_due <= 0 ? '<div><b>Payment Status:</b> <span style="color:var(--deep);font-weight:600">Fully Paid</span></div>' : ""}</div>
            <div class="rcp-brand"><h3>fairytale nails</h3><small>NAIL ART STUDIO</small></div>
          </div>
          <table class="rcp-tbl"><tr><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr>${rowsHtml}</table>
          <div class="rcp-foot">
            ${tulips}
            <div class="rcp-totals">
              <div class="rcp-trow"><span>Sub Total</span><span>${cPhp(s.subtotal ?? s.total)}</span></div>
              ${disc ? `<div class="rcp-trow"><span>Discount (${esc(s.discount_reason || s.discount_type)})</span><span style="color:var(--red)">−${cPhp(s.discount_amount)}</span></div>` : ""}
              <div class="rcp-trow sub"><span>Total</span><span>${cPhp(s.total)}</span></div>
              ${+s.deposit_applied > 0 ? `<div class="rcp-trow" style="color:var(--deep)"><span>${+s.deposit_applied >= +s.total && +s.total > 0 ? "Less: Full payment paid online" : "Less: Down payment paid"}</span><b>−${cPhp(s.deposit_applied)}</b></div>` : ""}
              <div class="rcp-trow pay"><span>Total Paid (${esc(methods)})</span><b>${cPhp(paidTot)}</b></div>
              ${cashTend > 0 ? `<div class="rcp-trow"><span>Cash Given</span><span>${cPhp(cashTend)}</span></div><div class="rcp-trow" style="color:var(--deep);font-weight:600"><span>Change (${cPhp(cashTend)} − ${cPhp(counterPaid)})</span><b>${cPhp(cashChg)}</b></div>` : ""}
            </div>
          </div>
          <p class="rcp-note">16 Holy Spirit Drive, Don Antonio, Quezon City · Thank you for visiting Fairytale Nails!</p>
        </div>
        ${MF('<button class="btn w noprint" onclick="modal()">Done</button><button class="btn noprint" onclick="document.body.classList.add(\'rcp\');print()">Print Receipt</button>')}`);
      }
      let RSC = null; // reschedule in progress: { id, tech, date, slot, ds, warn }
      function openResched(id) {
        const a = DB.appts.find((x) => x.id === id);
        if (!a) return;
        RSC = { id, tech: a.staff || 0, date: null, slot: null, ds: 0, warn: "" };
        P = "mine"; render(); scrollTo(0, 0);
      }
      function reschedView() {
        const a = DB.appts.find((x) => x.id === RSC.id);
        if (!a || !canMove(a)) { RSC = null; return mine(); }
        const t0 = new Date(); t0.setHours(0, 0, 0, 0);
        const days = [...Array(7)].map((_, i) => { const d = new Date(t0); d.setDate(d.getDate() + RSC.ds * 7 + i); return d; }),
          f = RSC.date ? free(RSC.date, a.dur, 0, RSC.tech) : [],
          grp = [["Morning", (x) => x < 720], ["Afternoon", (x) => x >= 720 && x < 1020], ["Evening", (x) => x >= 1020]];
        return W(`<h2>Reschedule appointment</h2><div class="card"><small>Current booking · ${esc(a.code)}</small><br><b>${esc(a.svc)}</b><br><small>${bfl(a.date)} at ${m2t(a.start)} · ${a.estD}${a.staff ? " · with " + esc(te(a.staff)) : ""}</small></div>
<label for="rs_t">Technician</label><select id="rs_t" onchange="RSC.tech=+this.value;RSC.slot=null;RSC.warn='';render()"><option value="0">Any available technician</option>${TE.map((t) => { const tr = techRatingStats(t.id); return `<option value="${t.id}" ${RSC.tech === t.id ? "selected" : ""}>${esc(t.n)} · ${esc(t.sp)}${tr.cnt ? ` (★ ${tr.avg})` : ""}</option>`; }).join("")}</select>
<h3 style="margin:1rem 0 .3rem">Pick a new date and time</h3><div class="row" style="margin-top:.6rem"><button class="btn sm w" ${RSC.ds ? "" : "disabled"} onclick="RSC.ds--;render()" aria-label="Previous week">‹</button><b>${bfl(fmt(days[0]))} to ${bfl(fmt(days[6]))}</b><button class="btn sm w" ${RSC.ds >= 7 ? "disabled" : ""} onclick="RSC.ds++;render()" aria-label="Next week">›</button></div><div class="dstrip">${days.map((d) => { const iso = fmt(d), di = dayInfo(iso, a.dur, RSC.tech, a.id); return `<button class="chip ${RSC.date === iso ? "on" : ""}" ${di.ok ? "" : "disabled"} ${di.why ? `title="${di.why}"` : ""} onclick="RSC.date='${iso}';RSC.slot=null;RSC.warn='';render()"><small>${DN[d.getDay()]}</small><br><b>${d.getDate()}</b>${di.tag ? `<small class="why">${di.tag}</small>` : ""}</button>`; }).join("")}</div>${dayNote(days, a.dur, RSC.tech)}${RSC.warn ? `<div class="msg">${esc(RSC.warn)}</div>` : ""}${RSC.date ? timeChips(RSC.date, a.dur, RSC.tech, RSC.slot, "RSC.warn='';RSC.slot=", a.id) : '<p class="mute">Pick a day to see the available times.</p>'}
<p class="mute">The salon will review your request. Your current time stays booked until they approve it, and your payment and booking number stay the same.</p><p class="row" style="justify-content:flex-start;gap:.6rem"><button class="btn w" onclick="RSC=null;render()">Back</button><button class="btn" ${RSC.slot == null ? 'disabled style="opacity:.4"' : ""} onclick="askResched()">Request new time</button></p>`, 720);
      }
      function askResched() {
        const a = DB.appts.find((x) => x.id === RSC.id);
        if (!a || RSC.slot == null) return;
        modal(`<h3>Request this new time?</h3><dl class="sumlist"><dt>From</dt><dd>${bfl(a.date)} at ${m2t(a.start)}</dd><dt>To</dt><dd><b>${bfl(RSC.date)} at ${m2t(RSC.slot)}</b></dd><dt>Technician</dt><dd>${RSC.tech ? esc(te(RSC.tech)) : "Any available technician"}</dd></dl>${MF(`<button class="btn w" onclick="modal()">Back</button><button class="btn" onclick="doResched()">Send request</button>`)}`);
      }
      async function doResched() {
        modal();
        try {
          await FN.rescheduleMyBooking(RSC.id, RSC.date, RSC.slot, RSC.tech);
          clearSlots(); await loadAppts(); RSC = null; render(); scrollTo(0, 0);
          modal(`<h3>Request sent</h3><p>The salon will review your request. Your current appointment stays booked until they approve the new time, and you'll see the update in My Appointments.</p>${MF('<button class="btn" onclick="modal()">OK</button>')}`);
        } catch (e) {
          clearSlots();
          if (RSC) { RSC.slot = null; RSC.warn = e.message || "Something went wrong. Please try again."; }
          render();
        }
      }
      // TC-16: the rules for changing a booking, shown wherever a customer can change one.
      const POLICY = "You can reschedule online up to 2 hours before your appointment (the salon approves the new time) and cancel online any time before it starts. While the salon is checking your payment, or within 2 hours of your appointment, please contact the salon instead.";
      const askCancel = (id) => {
        const a = DB.appts.find((x) => x.id === id);
        const money = !a || a.status === "pending" ? "You haven't sent a payment for this booking, so nothing is charged." : `Your ${php(a.paid || (needsDown(a.price) ? downFor(a.price) : fullFor(a.price, a.loy)))} payment may be forfeited if you cancel.`;
        modal(`<h3>Cancel this appointment?</h3><p>${money}</p><p class="mute"><small>${POLICY}</small></p>${MF(`<button class="btn" onclick="modal()">Keep appointment</button><button class="btn danger" onclick="askCancel2('${id}')">Cancel</button>`)}`);
      };
      // Second check so a booking is never cancelled by a stray tap.
      function askCancel2(id) {
        const a = DB.appts.find((x) => x.id === id);
        modal(`<h3>Are you sure?</h3><p>This will cancel your appointment${a ? ` for <b>${esc(a.svc)}</b> on <b>${bfl(a.date)} at ${m2t(a.start)}</b>` : ""}. Your time slot will be released and this can't be undone.</p>${MF(`<button class="btn" onclick="modal()">Keep appointment</button><button class="btn danger" onclick="cancelBk('${id}')">Cancel appointment</button>`)}`);
      }
      const askWithdraw = (id) =>
        modal(`<h3>Withdraw your reschedule request?</h3><p>Your appointment will stay at its current time.</p>${MF(`<button class="btn w" onclick="modal()">Keep request</button><button class="btn" onclick="doWithdraw('${id}')">Withdraw request</button>`)}`);
      async function doWithdraw(id) {
        const a = DB.appts.find((x) => x.id === id);
        try { if (a && a.req) await FN.cancelMyReschedule(a.req.id); clearSlots(); await loadAppts(); modal(); render(); }
        catch (e) { modal(`<h3>Could not withdraw</h3><p>${esc(e.message)}</p>${MF('<button class="btn w" onclick="modal()">Close</button>')}`); }
      }
      async function cancelBk(id) {
        try { await FN.cancelMyBooking(id); await loadAppts(); modal(); render(); }
        catch (e) { modal(`<h3>Could not cancel</h3><p>${esc(e.message)}</p>${MF('<button class="btn w" onclick="modal()">Close</button>')}`); }
      }
      FNready.then(boot);
    

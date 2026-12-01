/*
 * Landing page "extravagant" layer (decoration only). Pairs with css/customer.lux.css; load it AFTER customer.motion.js.
 * After each render of the home page it adds: an aurora glow, floating petals and sparkles, letter-by-letter headline
 * with a travelling gold shimmer, a pointer-depth effect and sparkle trail on the hero, 3D tilt on the service cards,
 * gold flourishes under headings and a slow auto-scroll of the studio strip. It never touches data, never runs on
 * other pages, and stays still for visitors who prefer reduced motion.
 */
(() => {
  if (typeof window.render !== "function") return;
  const still = () => !window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = () => window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let lastPage = "", io = null, stripRaf = 0;

  // Headline: wrap every letter (words stay unbroken) so CSS can animate them one by one.
  function splitHeads(hero) {
    hero.querySelectorAll(".hslide .script").forEach((h) => {
      if (h.dataset.lux) return;
      const text = h.textContent;
      h.dataset.lux = "1";
      h.setAttribute("aria-label", text);
      let i = 0;
      h.innerHTML = text.split(" ").map((w) =>
        `<span class="lux-w" aria-hidden="true">${[...w].map((ch) => `<span class="lux-c" style="--i:${i++}">${ch.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</span>`).join("")}</span>`
      ).join(" ");
    });
  }

  function sky(hero) {
    if (hero.querySelector(".lux-sky")) return;
    const aur = document.createElement("div");
    aur.className = "lux-aurora"; aur.setAttribute("aria-hidden", "true");
    const box = document.createElement("div");
    box.className = "lux-sky"; box.setAttribute("aria-hidden", "true");
    const n = innerWidth < 760 ? 16 : 30;
    for (let k = 0; k < n; k++) {
      const el = document.createElement("i"), kind = k % 3 === 0 ? "sp" : k % 3 === 1 ? "pt" : "dt";
      el.className = kind;
      el.style.cssText = `left:${rnd(0, 100).toFixed(1)}%;--s:${(kind === "pt" ? rnd(9, 18) : rnd(10, 20)).toFixed(0)}px;--d:${rnd(11, 22).toFixed(1)}s;--dl:${(-rnd(0, 22)).toFixed(1)}s;--x:${rnd(-120, 120).toFixed(0)}px;--r:${rnd(-540, 540).toFixed(0)}deg;--o:${rnd(.45, .95).toFixed(2)}`;
      box.appendChild(el);
    }
    hero.insertBefore(box, hero.querySelector(".hin"));
    hero.insertBefore(aur, box);
  }

  function cue(hero) {
    if (hero.querySelector(".lux-cue")) return;
    const b = document.createElement("button");
    b.className = "lux-cue"; b.type = "button"; b.setAttribute("aria-label", "Scroll to our story");
    b.innerHTML = '<span class="lux-mouse"></span><span>Scroll</span>';
    b.onclick = () => { const nx = hero.nextElementSibling; if (nx) nx.scrollIntoView({ behavior: still() ? "auto" : "smooth" }); };
    hero.appendChild(b);
  }

  // Pointer depth + sparkle trail on the hero (desktop mice only).
  function heroPointer(hero) {
    if (hero.dataset.luxPtr || still() || !fine()) return;
    hero.dataset.luxPtr = "1";
    let last = 0;
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      hero.style.setProperty("--hx", (px * 14).toFixed(1) + "px");
      hero.style.setProperty("--hy", (py * 10).toFixed(1) + "px");
      const now = performance.now();
      if (now - last < 45) return;
      last = now;
      const s = document.createElement("span");
      s.className = "lux-trail"; s.setAttribute("aria-hidden", "true");
      s.style.left = e.clientX - r.left + "px"; s.style.top = e.clientY - r.top + "px";
      s.style.setProperty("--s", rnd(8, 15).toFixed(0) + "px");
      hero.appendChild(s);
      setTimeout(() => s.remove(), 820);
    });
    hero.addEventListener("pointerleave", () => { hero.style.setProperty("--hx", "0px"); hero.style.setProperty("--hy", "0px"); });
  }

  // Service cards lean towards the pointer, with a glare that follows it.
  function tilt() {
    if (still() || !fine()) return;
    document.querySelectorAll("#app .svc .card").forEach((c) => {
      if (c.dataset.luxTilt) return;
      c.dataset.luxTilt = "1";
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.classList.add("lux-tilt");
        c.style.setProperty("--ry", ((x - 0.5) * 12).toFixed(2) + "deg");
        c.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
        c.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      c.addEventListener("pointerleave", () => { c.classList.remove("lux-tilt"); c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
  }

  // Gold flourish under each heading draws in when the heading scrolls into view.
  function flourish() {
    const hs = document.querySelectorAll("#app .hm .h");
    hs.forEach((h) => h.classList.add("lux-h"));
    if (still() || !("IntersectionObserver" in window)) { hs.forEach((h) => h.classList.add("lux-on")); return; }
    if (io) io.disconnect();
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("lux-on"); io.unobserve(e.target); } }), { threshold: 0.4 });
    hs.forEach((h) => io.observe(h));
  }

  // Studio strip glides slowly on its own; any touch, hover, focus or manual scroll pauses it for a while.
  function stripGlide() {
    cancelAnimationFrame(stripRaf);
    const st = document.querySelector("#app .strip");
    if (!st || still()) return;
    let pausedUntil = 0, pos = st.scrollLeft, visible = false;
    const pause = (ms = 6000) => { pausedUntil = performance.now() + ms; st.classList.remove("lux-auto"); };
    ["pointerenter", "pointerdown", "touchstart", "wheel", "focusin", "keydown"].forEach((ev) => st.addEventListener(ev, () => pause(), { passive: true }));
    st.addEventListener("pointerleave", () => pause(1200));
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(st);
    const step = (t) => {
      if (!st.isConnected) return;
      if (visible && t > pausedUntil && !document.hidden && st.scrollWidth > st.clientWidth + 4) {
        st.classList.add("lux-auto");
        if (Math.abs(st.scrollLeft - pos) > 2) pos = st.scrollLeft; // the visitor moved it: carry on from there
        pos += 0.35;
        if (pos >= st.scrollWidth - st.clientWidth - 1) { pos = 0; pause(1500); st.scrollTo({ left: 0, behavior: "smooth" }); }
        else st.scrollLeft = pos;
      }
      stripRaf = requestAnimationFrame(step);
    };
    stripRaf = requestAnimationFrame(step);
  }

  function lux() {
    let page = "";
    try { page = P; } catch (e) { return; }
    const nav = page !== lastPage;
    lastPage = page;
    if (page !== "home") { cancelAnimationFrame(stripRaf); return; }
    const hero = document.querySelector("#app .photo-hero");
    if (!hero) return;
    // A background refresh redraws the page: show the headline as it is instead of replaying the entrance.
    hero.classList.toggle("lux-quiet", !nav);
    splitHeads(hero);
    sky(hero);
    cue(hero);
    heroPointer(hero);
    tilt();
    flourish();
    stripGlide();
  }

  // Changing hero message: let the new headline play its entrance.
  addEventListener("ft-hero", () => { const h = document.querySelector("#app .photo-hero"); if (h) h.classList.remove("lux-quiet"); });

  const original = window.render;
  window.render = function () { const r = original.apply(this, arguments); try { lux(); } catch (e) { console.warn("lux", e); } return r; };
  try { lux(); } catch (e) { /* first render happens later */ }
})();

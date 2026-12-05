/*
 * Shared cross-portal state store & live sync bus for Owner (/owner) and Staff (/staff).
 * Uses BroadcastChannel + localStorage so mutations and technician shift toggles in one
 * portal immediately persist and reflect in the other portal (even across tabs/reloads).
 */
(() => {
  const SYNC_KEY = "taurus_portal_sync_v1";
  const TECH_KEY = "taurus_tech_status_v1";
  const TAB_ID = Math.random().toString(36).slice(2, 10);
  const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("taurus-portal-sync") : null;
  const listeners = new Set();

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch { /* quota / private mode */ }
  }

  // Per-day technician shift status overrides: { "YYYY-MM-DD": { "<techId>": "on" | "break" | "off" } }
  function getTechStatuses(day) {
    const all = readJson(TECH_KEY, {});
    return (all && all[day]) || {};
  }
  function getTechStatus(day, techId) {
    const m = getTechStatuses(day);
    return m[String(techId)] || null;
  }
  function setTechStatus(day, techId, status) {
    const all = readJson(TECH_KEY, {});
    const map = { ...(all[day] || {}) };
    if (!status) delete map[String(techId)];
    else map[String(techId)] = status;
    all[day] = map;
    // Prune entries older than 14 days to keep localStorage tiny.
    const keys = Object.keys(all).sort();
    while (keys.length > 14) delete all[keys.shift()];
    writeJson(TECH_KEY, all);
    emit("tech_status", { day, techId, status });
  }
  function cycleTechStatus(day, techId, defaultOff) {
    const cur = getTechStatus(day, techId) || (defaultOff ? "off" : "on");
    const next = cur === "on" ? "break" : cur === "break" ? "off" : "on";
    setTechStatus(day, techId, next);
    return next;
  }

  function dispatch(msg) {
    if (!msg || msg.from === TAB_ID) return;
    listeners.forEach((fn) => {
      try { fn(msg); } catch (e) { console.error(e); }
    });
  }

  function emit(topic, detail = {}) {
    const msg = { topic, detail, from: TAB_ID, ts: Date.now() };
    if (bc) {
      try { bc.postMessage(msg); } catch { /* ignore */ }
    }
    writeJson(SYNC_KEY, msg);
  }

  function on(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  if (bc) bc.onmessage = (ev) => dispatch(ev.data);
  window.addEventListener("storage", (ev) => {
    if (ev.key === SYNC_KEY && ev.newValue) {
      try { dispatch(JSON.parse(ev.newValue)); } catch { /* ignore */ }
    } else if (ev.key === TECH_KEY) {
      dispatch({ topic: "tech_status", detail: {}, from: "storage", ts: Date.now() });
    }
  });

  window.FN_SYNC = { emit, on, getTechStatuses, getTechStatus, setTechStatus, cycleTechStatus };
})();

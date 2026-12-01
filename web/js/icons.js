/*
 * Lucide icons (https://lucide.dev, ISC licence) inlined as SVG strings, so there is no extra download and no
 * flash of missing icons. Classic script: load it BEFORE the page scripts.
 *
 *   ic("bell")                 -> <svg class="lc">…</svg>   (inherits the text colour and size: 1.1em square)
 *   ic("map-pin", "lc-lg")     -> extra class on the <svg>
 *
 * Also provides the shared file drop zone:
 *   dropZone({ id, accept, onchange, title, hint, file })   -> HTML for a click-or-drop upload box
 * The <input type=file> inside keeps working exactly as before (same id, same onchange), so existing handlers
 * such as pickRcpt(this) need no change. Dropping a file fills the input and fires its change event.
 */
(function () {
  "use strict";
  var P = {
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    "map-pin": '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    navigation: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    instagram: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    "chevron-down": '<path d="m6 9 6 6 6-6"/>',
    "chevron-left": '<path d="m15 18-6-6 6-6"/>',
    "chevron-right": '<path d="m9 18 6-6-6-6"/>',
    "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    "cloud-upload": '<path d="M12 13v8"/><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="m8 17 4-4 4 4"/>',
    "file-text": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    "circle-check": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    "shield-check": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    brush: '<path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
    "calendar-check": '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    coffee: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    "external-link": '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3"/>'
  };
  function ic(name, cls) {
    return '<svg class="lc' + (cls ? " " + cls : "") + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || "") + "</svg>";
  }

  function escA(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // The file name is shown escaped; handlers are passed through as written by the page (trusted, not user text).
  function dropZone(o) {
    var f = o.file, pdf = f && /pdf$/i.test(f.type || f.name || "");
    return '<label class="dz' + (f ? " has" : "") + '"' + (o.id ? ' for="' + o.id + '"' : "") + '>' +
      '<input ' + (o.id ? 'id="' + o.id + '" ' : "") + 'type="file" accept="' + escA(o.accept || "") + '"' + (o.onchange ? ' onchange="' + o.onchange + '"' : "") + ">" +
      '<span class="dz-ic">' + ic(f ? (pdf ? "file-text" : "image") : "cloud-upload") + "</span>" +
      '<span class="dz-t">' + (f ? "<b>" + escA(f.name) + "</b><small>Click or drop another file to replace it</small>"
        : "<b>" + (o.title || "Drop a file here or <u>browse</u>") + "</b><small>" + (o.hint || "") + "</small>") + "</span>" +
      (f ? '<span class="dz-ok">' + ic("circle-check") + "</span>" : "") +
      "</label>";
  }

  // Drag-and-drop for every .dz on the page (delegated, so boxes drawn later by render() work too).
  function zoneOf(e) { return e.target && e.target.closest ? e.target.closest(".dz") : null; }
  document.addEventListener("dragover", function (e) {
    var z = zoneOf(e);
    if (!z) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    z.classList.add("over");
  });
  document.addEventListener("dragleave", function (e) {
    var z = zoneOf(e);
    if (z && !z.contains(e.relatedTarget)) z.classList.remove("over");
  });
  document.addEventListener("drop", function (e) {
    var z = zoneOf(e);
    if (!z) return;
    e.preventDefault();
    z.classList.remove("over");
    var inp = z.querySelector('input[type="file"]'), files = e.dataTransfer && e.dataTransfer.files;
    if (!inp || !files || !files.length) return;
    try {
      var dt = new DataTransfer();
      dt.items.add(files[0]);
      inp.files = dt.files;
    } catch (err) { return; }
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  });
  // A file dropped next to the box would otherwise open in the tab and leave the page.
  window.addEventListener("dragover", function (e) { if (!zoneOf(e)) e.preventDefault(); });
  window.addEventListener("drop", function (e) { if (!zoneOf(e)) e.preventDefault(); });

  var css = document.createElement("style");
  css.textContent =
    ".lc{width:1.1em;height:1.1em;display:inline-block;vertical-align:-.18em;flex:none}" +
    ".dz{position:relative;display:flex;align-items:center;gap:.9rem;padding:1rem 1.1rem;margin:.35rem 0 .2rem;border:1.5px dashed var(--line,#d9d4c4);border-radius:14px;background:color-mix(in srgb,var(--card,#fff) 70%,transparent);cursor:pointer;transition:border-color .15s ease,background-color .15s ease;font-weight:400}" +
    ".dz:hover,.dz:focus-within{border-color:var(--deep,#4e6240)}" +
    ".dz.over{border-color:var(--brand,#4e6240);border-style:solid;background:color-mix(in srgb,var(--brand,#4e6240) 9%,transparent)}" +
    ".dz.has{border-style:solid}" +
    ".dz input[type=file]{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}" +
    ".dz:focus-within{outline:2px solid color-mix(in srgb,var(--brand,#4e6240) 45%,transparent);outline-offset:2px}" +
    ".dz-ic{flex:none;width:2.6rem;height:2.6rem;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--brand,#4e6240) 12%,transparent);color:var(--deep,#4e6240)}" +
    ".dz-ic .lc{width:1.3rem;height:1.3rem}" +
    ".dz-t{display:flex;flex-direction:column;gap:.15rem;min-width:0;flex:1}" +
    ".dz-t b{font-size:.9rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".dz-t u{color:var(--deep,#4e6240);text-underline-offset:2px}" +
    ".dz-t small{font-size:.75rem;color:var(--mute,#6f7466)}" +
    ".dz-ok{flex:none;color:var(--deep,#4e6240)}.dz-ok .lc{width:1.3rem;height:1.3rem}";
  document.head.appendChild(css);

  window.ic = ic;
  window.dropZone = dropZone;
})();

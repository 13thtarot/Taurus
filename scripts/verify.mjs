// Automated smoke & integrity test suite for Taurus (zero dependencies).
// Run: node scripts/verify.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const WEB = path.join(ROOT, "web");
let passed = 0;
let failed = 0;

function check(name, cond, detail = "") {
  if (cond) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    console.error(`  FAIL  ${name}${detail ? " — " + detail : ""}`);
  }
}

function walk(dir, ext) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(p, ext));
    else if (!ext || p.endsWith(ext)) out.push(p);
  }
  return out;
}

console.log("\n1. JavaScript syntax checks");
const jsFiles = walk(path.join(WEB, "js"), ".js");
for (const f of jsFiles) {
  const rel = path.relative(ROOT, f);
  try {
    execFileSync(process.execPath, ["--check", f], { stdio: "pipe" });
    check(`Syntax OK: ${rel}`, true);
  } catch (e) {
    check(`Syntax OK: ${rel}`, false, String(e.stderr || e.message).trim());
  }
}

console.log("\n2. Config, security headers & cleanup checks");
check("Duplicate web/vercel.json removed", !fs.existsSync(path.join(WEB, "vercel.json")));
check("Unused redesign-preview removed", !fs.existsSync(path.join(ROOT, "redesign-preview")));
check("Legacy web/js/payments.js removed", !fs.existsSync(path.join(WEB, "js", "payments.js")));

const vcfg = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
check("vercel.json outputDirectory is 'web'", vcfg.outputDirectory === "web");
const cspHeader = (vcfg.headers || [])
  .flatMap((h) => h.headers || [])
  .find((h) => h.key.toLowerCase() === "content-security-policy");
check("Content-Security-Policy header configured", !!cspHeader && cspHeader.value.includes("supabase.co") && cspHeader.value.includes("cdn.jsdelivr.net") && cspHeader.value.includes("maps.google.com"));
check("Clean path redirects configured (/services, /about, /privacy, /terms)",
  ["/services", "/about", "/privacy", "/terms"].every((s) => (vcfg.redirects || []).some((r) => r.source === s)));

console.log("\n3. Regression guards (no PayMongo, no 'refunded' UI labels)");
let paymongoHits = [];
let refundHits = [];
for (const f of [...jsFiles, ...walk(WEB, ".html")]) {
  const txt = fs.readFileSync(f, "utf8");
  if (/paymongo|payments\.js|create-checkout|payDeposit|payBalanceOnline|startCheckout/i.test(txt)) {
    paymongoHits.push(path.relative(ROOT, f));
  }
  if (f.endsWith(".js") && /refunded/i.test(txt)) {
    refundHits.push(path.relative(ROOT, f));
  }
}
check("Zero PayMongo references in web/", paymongoHits.length === 0, paymongoHits.join(", "));
check("Zero 'refunded' UI labels in web/js/", refundHits.length === 0, refundHits.join(", "));
const staffPageTxt = fs.readFileSync(path.join(WEB, "js", "pages", "staff.js"), "utf8");
const ownerPageTxt = fs.readFileSync(path.join(WEB, "js", "pages", "owner.js"), "utf8");
const customerPageTxt = fs.readFileSync(path.join(WEB, "js", "pages", "customer.js"), "utf8");
const paychecksTxt = fs.readFileSync(path.join(WEB, "js", "pages", "paychecks.js"), "utf8");
check("Zero Senior Citizen / PWD discount options in Staff & Owner POS", !/Senior Citizen|PWD/i.test(staffPageTxt) && !/Senior Citizen|PWD/i.test(ownerPageTxt));
check("Owner Appointments bills directly in-portal (no redirect to Staff)", !/Bill at Front Desk/i.test(ownerPageTxt) && ownerPageTxt.includes("oInvoice("));
check("2-step No-Show confirmation enforced on Staff & Owner", staffPageTxt.includes("askNoshow2(") && ownerPageTxt.includes("oAskNoshowFinal("));
check("'I verify' checkbox gate required before approving payment receipts", paychecksTxt.includes('id="pck_vfy"') && paychecksTxt.includes('id="pck_ok" disabled'));
check("Reference number strictly limited to 13 digits", customerPageTxt.includes('maxlength="13"') && customerPageTxt.includes('replace(/\\D/g, "").slice(0, 13)'));
check("Zero Maya payment options in Customer, Staff & Owner UI",
  !/value="maya|Pay with Maya|GCash or Maya|GCash \/ Maya/i.test(customerPageTxt + "\n" + staffPageTxt + "\n" + ownerPageTxt + "\n" + paychecksTxt));
check("Owner Appointments supports direct Tech & Station assignment", ownerPageTxt.includes("oAssign("));
check("Customer Portal includes Official Receipt modal & fixed paid status lookup",
  customerPageTxt.includes("viewOfficialReceipt(") && customerPageTxt.includes('latestPay(r, "paid")'));
check("1-click auto-complete on full payment in Staff & Owner checkout",
  staffPageTxt.includes("INV.autoDone") && staffPageTxt.includes('id="p_done"') &&
  ownerPageTxt.includes("OINV.autoDone") && ownerPageTxt.includes('id="o_p_done"'));
check("Zero '+ Direct Counter Sale (POS)' button in Owner Transactions & Staff Billing",
  !ownerPageTxt.includes("+ Direct Counter Sale (POS)") && !staffPageTxt.includes("+ Direct Counter Sale (POS)"));
const phonebookPageTxt = fs.readFileSync(path.join(WEB, "js", "pages", "phonebook.js"), "utf8");
check("Scheduled appointments support Walk-in (no account) with downpayment / full payment",
  phonebookPageTxt.includes("Walk-in (no account)") && phonebookPageTxt.includes("4. Payment") && phonebookPageTxt.includes("pbPayOptFor("));
check("Unified Active Queue view present in Owner & Staff portals (no Station columns or gate)",
  ownerPageTxt.includes('["queue", "Active Queue"') && staffPageTxt.includes('["queue","Active Queue"') &&
  !ownerPageTxt.includes("<th>Station</th>") && !staffPageTxt.includes("<th>Station</th>") &&
  !ownerPageTxt.includes("Select a station first") && !staffPageTxt.includes("Select a station first"));
check("Walk-ins start immediately In-Service via Start Service (TC-01)",
  phonebookPageTxt.includes("Start Service") && phonebookPageTxt.includes("starts In Service immediately"));
check("Counter GCash checkout enforces 13-digit Reference Number & prints on Receipt",
  ownerPageTxt.includes('id="o_inv_ref"') && ownerPageTxt.includes("GCash Ref No.") &&
  staffPageTxt.includes('id="inv_ref"') && staffPageTxt.includes("GCash Ref No."));
check("Owner Portal includes End-of-Day Shift Closing modal", ownerPageTxt.includes("oOpenEod(") && ownerPageTxt.includes("oSaveEod("));
check("Customer scroll-spy scoped strictly to Services page (no false green booking chips)",
  customerPageTxt.includes('if (P !== "services") return;') && customerPageTxt.includes('.svnav .jchip[data-g]'));
check("Customer render preserves header shell & scroll position on same-page clicks",
  customerPageTxt.includes('existingMain.innerHTML = pageHtml'));
check("Unified single login page redirects Owner & Staff straight to their portals",
  customerPageTxt.includes("myHomePortal()") && customerPageTxt.includes('portalUrl(dest)') &&
  staffPageTxt.includes('portalUrl("login")') && ownerPageTxt.includes('portalUrl("login")'));
check("Google OAuth login & auto-profile sync wired in Login & Sign-up",
  customerPageTxt.includes("doGoogleLogin()") && customerPageTxt.includes("Continue with Google") &&
  fs.readFileSync(path.join(WEB, "js", "auth.js"), "utf8").includes("signInWithGoogle") &&
  fs.readFileSync(path.join(WEB, "js", "auth.js"), "utf8").includes("syncOAuthProfile"));
check("Chrome/browser notifications & near-schedule alerts wired for customers",
  customerPageTxt.includes("enableBrowserNotifs()") && customerPageTxt.includes("checkNearAppts()") &&
  customerPageTxt.includes("QUICK.includes(P) && !hasSession"));

console.log("\n4. SQL migrations check");
const migs = fs.readdirSync(path.join(ROOT, "supabase", "migrations")).sort();
for (const m of [
  "20260101000026_priority1_salon_flow.sql",
  "20260101000027_priority2_pos_eod.sql",
  "20260101000028_walkin_now_booking.sql",
  "20260101000029_auto_noshow.sql",
  "20260101000030_facebook_studio_info.sql",
  "20260101000031_reviews_loyalty_payouts.sql",
  "20260101000032_appointment_reminders.sql",
  "20260101000033_logic_integrity_fixes.sql",
  "20260101000034_gcash_only_and_flow_fixes.sql",
  "20260101000035_phone_loyalty_and_counter_gcash_ref.sql",
  "20260101000036_google_oauth_profile_sync.sql",
  "20260101000037_no_double_booking_no_vat.sql",
  "20260101000038_billing_loyalty_receipt_fixes.sql",
  "20260101000039_realtime_settings_catalog.sql",
  "20260101000040_two_hour_reminders.sql",
  "20260101000041_services_through_lunch.sql",
  "20260101000042_downpayment_from_250.sql",
]) {
  check(`Migration present: ${m}`, migs.includes(m));
}
{
  const m38 = fs.readFileSync(path.join(ROOT, "supabase/migrations/20260101000038_billing_loyalty_receipt_fixes.sql"), "utf8");
  check("0038: billing checks restored (price range, technician, lock after a counter payment, history line)",
    ["PRICE_OUT_OF_RANGE", "TECHNICIAN_REQUIRED", "INVOICE_LOCKED", "Invoice generated"].every((k) => m38.includes(k)));
  check("0038: billing a Confirmed / Waiting booking moves it to In Service", m38.includes("update appointments set status = 'service'"));
  check("0038: billed bookings never become auto no-shows; receipts still waiting are not expired",
    m38.includes("not exists (select 1 from sales s where s.appointment_id = ap.id") && m38.includes("if a.has_receipt then"));
  check("0038: loyalty reward on full online payments and kept after a prepaid visit",
    m38.includes("loyalty_pct") && m38.includes("'carried', v_carry"));
  check("0038: phone-number auto-link removed", m38.includes("drop trigger if exists trg_profiles_link_walkin_history"));
  const stTxt = fs.readFileSync(path.join(ROOT, "web/js/pages/staff.js"), "utf8");
  const owTxt = fs.readFileSync(path.join(ROOT, "web/js/pages/owner.js"), "utf8");
  check("Staff & Owner billing no longer hide 'mark as completed' errors",
    !/completeAppointment\([^)]*\)\.catch\(\(\)\s*=>\s*\{\s*\}\)/.test(stTxt + owTxt) && stTxt.includes("doneNote(") && owTxt.includes("doneNote("));
  check("Staff & Owner billing check the price range before saving", stTxt.includes("must be between") && owTxt.includes("must be between"));
}
for (const f of ["web/js/pages/customer.js", "web/js/pages/staff.js", "web/js/pages/owner.js"]) {
  const txt = fs.readFileSync(path.join(ROOT, f), "utf8");
  check(`${f} has no VAT UI labels`, !/\bVAT\b/.test(txt));
}
check("client.js maps CUSTOMER_DOUBLE_BOOKING", fs.readFileSync(path.join(ROOT, "web/js/client.js"), "utf8").includes("CUSTOMER_DOUBLE_BOOKING"));
{
  const custTxt = fs.readFileSync(path.join(ROOT, "web/js/pages/customer.js"), "utf8");
  check("customer.js blocks overlapping customer slots (myConflict)", custTxt.includes("function myConflict("));
  check("customer.js excludes off-duty/full technicians from booking (isTechOff)", custTxt.includes("function isTechOff("));
}
{
  const rt = fs.readFileSync(path.join(ROOT, "web/js/realtime.js"), "utf8");
  const m39 = fs.readFileSync(path.join(ROOT, "supabase/migrations/20260101000039_realtime_settings_catalog.sql"), "utf8");
  check("Live updates watch the real tables (business_settings, gallery_images), not salon_settings / gallery_items",
    rt.includes("business_settings") && rt.includes("gallery_images") && !/salon_settings|gallery_items/.test(rt));
  check("0039 switches on live updates for services, technicians, settings, days off, gallery, closings and reviews",
    ["services", "technicians", "business_settings", "days_off", "gallery_images", "shift_closings", "reviews"].every((t) => m39.includes(`'${t}'`)));
}

console.log("\n5. Routing, HTML metadata & asset integrity checks");
const REWRITES = Object.fromEntries((vcfg.rewrites || []).map((r) => [r.source, r.destination + ".html"]));
const REDIRECTS = Object.fromEntries((vcfg.redirects || []).map((r) => [r.source, r.destination]));

// Verify clean-path redirects
for (const p of ["/services", "/about", "/gallery", "/book", "/privacy", "/terms"]) {
  check(`Redirect ${p} -> /#${p}`, REDIRECTS[p] === `/#${p}`);
}

// Verify robots.txt and 404.html
const robPath = path.join(WEB, "robots.txt");
const robTxt = fs.existsSync(robPath) ? fs.readFileSync(robPath, "utf8") : "";
check("/robots.txt exists and disallows /staff & /owner", robTxt.includes("Disallow: /staff") && robTxt.includes("Disallow: /owner"));

const nfPath = path.join(WEB, "404.html");
const nfTxt = fs.existsSync(nfPath) ? fs.readFileSync(nfPath, "utf8") : "";
check("Branded /404.html exists", nfTxt.includes("Page not found") && nfTxt.includes("Fairytale Nails"));

// Verify each portal HTML and every local src/href asset resolves to a real file
const portals = [
  { path: "/", must: ['property="og:title"', 'property="og:image"', 'rel="icon"'] },
  { path: "/staff", must: ['name="robots" content="noindex, nofollow"', 'rel="icon"', 'name="theme-color"'] },
  { path: "/owner", must: ['name="robots" content="noindex, nofollow"', 'rel="icon"', 'name="theme-color"'] },
];

for (const portal of portals) {
  const relFile = REWRITES[portal.path];
  const fullHtml = relFile ? path.resolve(WEB, "." + relFile) : "";
  const exists = !!fullHtml && fs.existsSync(fullHtml);
  check(`Portal ${portal.path} maps to ${relFile}`, exists);
  if (!exists) continue;
  const html = fs.readFileSync(fullHtml, "utf8");
  for (const needle of portal.must) {
    check(`Portal ${portal.path} contains ${needle}`, html.includes(needle));
  }
  const refs = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1].replace(/^\./, ""));
  for (const ref of refs) {
    const assetFull = path.resolve(WEB, "." + ref);
    check(`Asset exists (${portal.path}): ${ref}`, assetFull.startsWith(WEB) && fs.existsSync(assetFull));
  }
}

// Verify every photo in customer.js SVPOOL exists on disk
const photoJs = fs.readFileSync(path.join(WEB, "js", "pages", "service-photos.js"), "utf8");
const poolMatch = photoJs.match(/var SVPOOL = \[([^\]]+)\]/);
for (const [page, script] of [["customer-ui-enhanced.html", "customer.js"], ["owner-ui-enhanced.html", "owner.js"]]) {
  const html = fs.readFileSync(path.join(WEB, page), "utf8");
  const a = html.indexOf("js/pages/service-photos.js"), b = html.indexOf(`js/pages/${script}`);
  check(`${page} loads service-photos.js before ${script} (same service pictures in both)`, a > -1 && a < b);
}
const keys = poolMatch ? [...poolMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
check("SVPOOL photo keys parsed (19 photos)", keys.length === 19, `found ${keys.length}`);
for (const k of keys) {
  check(`Service photo exists: /img/${k}.webp`, fs.existsSync(path.join(WEB, "img", `${k}.webp`)));
}

console.log(`\nResult: ${passed} passed, ${failed} failed.\n`);
process.exit(failed ? 1 : 0);

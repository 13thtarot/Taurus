import { sb, must, portalUrl } from "./client.js";
export { portalUrl };

export async function signUp({ email, password, username, phone, fullName = "" }) {
  const { data, error } = await sb.auth.signUp({
    email, password,
    // The confirmation email's link comes back to this page (it also carries the 6-digit code).
    options: { data: { username, phone, full_name: fullName }, emailRedirectTo: location.origin + location.pathname + "?confirmed=1" },
  });
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("already registered") || m.includes("already exists")) throw new Error("An account with this email already exists. Log in instead.");
    if (m.includes("rate limit") || m.includes("too many")) throw new Error("Too many attempts. Please wait a few minutes and try again.");
    if (m.includes("password")) throw new Error("Please choose a stronger password.");
    if (m.includes("email")) throw new Error("Please enter a valid email address.");
    throw new Error("We couldn't create your account right now. Please try again.");
  }
  // With email confirmation on, Supabase answers a sign-up for an already confirmed email with an empty user.
  if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error("An account with this email already exists. Log in instead.");
  }
  return data;            // { user, session } (session is null when email confirmation is required)
}

/**
 * Sign-up step 1: emails a 6-digit code to prove the address is real and belongs to this person.
 * The account is created (without a password yet) when the code is sent; it is finished by finishSignup().
 */
export async function sendSignupCode(email) {
  const { error } = await sb.auth.signInWithOtp({
    email: String(email || "").trim().toLowerCase(),
    options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname + "?confirmed=1" },
  });
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("rate limit") || m.includes("too many") || m.includes("seconds")) throw new Error("Please wait a minute before asking for another code.");
    if (m.includes("signups not allowed") || m.includes("signup")) throw new Error("New sign-ups are turned off right now. Please contact the salon.");
    if (m.includes("email")) throw new Error("Please enter a valid email address.");
    throw new Error("We couldn't send the code right now. Please try again.");
  }
}

/** Sign-up step 3: after the email is verified, saves the name, mobile and password on the new account. */
export async function finishSignup({ fullName, phone, password }) {
  const { error } = await sb.auth.updateUser({ password, data: { full_name: fullName, phone, signup_done: true } });
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("session") || m.includes("jwt") || m.includes("expired")) throw new Error("Your verification has expired. Please verify your email again.");
    if (m.includes("weak") || m.includes("password")) throw new Error("Please choose a stronger password.");
    throw new Error("We couldn't finish creating your account. Please try again.");
  }
  await saveProfile({ full_name: fullName, phone });
}

/** The email of a signed-in account whose sign-up was verified but never finished (no name yet), else null. */
export async function pendingSignupEmail() {
  const u = await currentUser();
  if (!u) return null;
  const meta = u.user_metadata || {};
  const isOAuth = (u.app_metadata && u.app_metadata.provider && u.app_metadata.provider !== "email")
    || (Array.isArray(u.identities) && u.identities.some((i) => i.provider && i.provider !== "email"));
  if (isOAuth || meta.signup_done) return null;
  const { data } = await sb.from("profiles").select("full_name").eq("id", u.id).maybeSingle();
  return data && String(data.full_name || "").trim() ? null : (u.email || null);
}

/** Confirms a new account with the 6-digit code from the confirmation email, then signs the customer in. */
export async function verifySignupCode(email, code) {
  const token = String(code || "").replace(/\D/g, "");
  if (token.length < 6) throw new Error("Enter the full code from the email.");
  let { data, error } = await sb.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    const retry = await sb.auth.verifyOtp({ email, token, type: "signup" });
    if (!retry.error) ({ data, error } = retry);
  }
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("expired")) throw new Error("That code has expired. Send a new code and try again.");
    if (m.includes("rate limit") || m.includes("too many")) throw new Error("Too many tries. Please wait a few minutes and try again.");
    if (m.includes("invalid") || m.includes("token") || m.includes("otp")) throw new Error("That code isn't right. Check the latest email and try again.");
    throw new Error("We couldn't check the code right now. Please try again.");
  }
  return data;
}

/** Sends the confirmation email (code and link) again. */
export async function resendSignupCode(email) {
  const { error } = await sb.auth.resend({ type: "signup", email, options: { emailRedirectTo: location.origin + location.pathname + "?confirmed=1" } });
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("rate limit") || m.includes("too many") || m.includes("seconds")) throw new Error("Please wait a minute before asking for another code.");
    throw new Error("We couldn't send a new code right now. Please try again.");
  }
}

/** Accepts email OR username, like the existing portals. */
export async function signIn(identifier, password) {
  let email = identifier.trim();
  if (!email.includes("@")) {
    const { data } = await sb.rpc("email_for_username", { p_username: email });
    email = data || "";
  }
  if (!email) throw new Error("No account uses that username. Try your email address instead.");
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("not confirmed")) {
      // The page shows the code screen for this email instead of a plain error.
      const e = new Error("Please confirm your email first. Enter the code we emailed you.");
      e.code = "EMAIL_NOT_CONFIRMED"; e.email = email;
      throw e;
    }
    if (m.includes("invalid login")) throw new Error("Incorrect email, username or password. Please try again.");
    if (m.includes("rate limit") || m.includes("too many")) throw new Error("Too many attempts. Please wait a few minutes and try again.");
    throw new Error("We couldn't log you in right now. Please try again.");
  }
  return data.user;
}

/** Starts Google OAuth sign-in / sign-up via Supabase Auth (uses Google nickname & username automatically). */
export async function signInWithGoogle() {
  const redirectTo = location.origin + location.pathname;
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("provider is not enabled") || m.includes("unsupported provider")) {
      throw new Error("Google sign-in is not enabled yet. Enable Google in Supabase Auth → Providers.");
    }
    throw new Error(error.message || "Could not start Google sign-in. Please try again.");
  }
  return data;
}

/**
 * After Google OAuth sign-in, automatically populate missing full_name (Google nickname/name),
 * username (derived from Google email/name), and avatar_url from Google user_metadata.
 */
export async function syncOAuthProfile() {
  const u = await currentUser();
  if (!u) return null;
  const meta = u.user_metadata || {};
  const isOAuth = (u.app_metadata && u.app_metadata.provider && u.app_metadata.provider !== "email")
    || (Array.isArray(u.identities) && u.identities.some((i) => i.provider && i.provider !== "email"));
  if (!isOAuth) return null;
  const gName = String(meta.full_name || meta.name || meta.given_name || "").trim().replace(/\s+/g, " ").slice(0, 60);
  const gEmail = String(u.email || meta.email || "").trim().toLowerCase();
  const baseUser = (gEmail.split("@")[0] || gName || "guest").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 24) || "guest";
  const gAvatar = String(meta.avatar_url || meta.picture || "").trim();
  // Ensure profile + customer role exist via RPC if migration 0036 is installed
  try { await sb.rpc("ensure_oauth_profile", { p_full_name: gName, p_username: baseUser, p_avatar: gAvatar }); } catch (e) { /* fallback below */ }
  let prof = null;
  try { prof = must(await sb.from("profiles").select("*").eq("id", u.id).single()); } catch (e) { return null; }
  const patch = {};
  if (!prof.full_name && gName) patch.full_name = gName;
  if (!prof.username && baseUser) patch.username = baseUser;
  if (!prof.email && gEmail) patch.email = gEmail;
  if ("avatar_url" in prof && !prof.avatar_url && gAvatar) patch.avatar_url = gAvatar;
  if (!Object.keys(patch).length) return prof;
  const r = await sb.from("profiles").update(patch).eq("id", u.id).select().single();
  if (r.error && (r.error.code === "23505" || /duplicate key/i.test(r.error.message)) && patch.username) {
    patch.username = baseUser.slice(0, 18) + "_" + Math.random().toString(36).slice(2, 6);
    const r2 = await sb.from("profiles").update(patch).eq("id", u.id).select().single();
    return r2.error ? prof : r2.data;
  }
  return r.error ? prof : r.data;
}

export async function signOut() {
  try { await sb.auth.signOut({ scope: "local" }); } catch (e) { /* ignore */ }
  try {
    localStorage.removeItem("ft-owner-auth");
    localStorage.removeItem("ft-staff-auth");
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && /^sb-.*-auth-token/i.test(k)) localStorage.removeItem(k);
    }
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && /^sb-.*-auth-token/i.test(k)) sessionStorage.removeItem(k);
    }
  } catch (e) { /* ignore */ }
  return true;
}
export const currentUser = async () => (await sb.auth.getSession()).data.session?.user ?? null;

export async function myRoles() {
  const u = await currentUser();
  if (!u) return [];
  return must(await sb.from("user_roles").select("role").eq("user_id", u.id)).map((r) => r.role);
}

/** Primary portal destination for a role list: owner -> 'owner', staff -> 'staff', customer -> 'customer'. */
export function homePortalForRoles(roles = []) {
  if (roles.includes("owner")) return "owner";
  if (roles.includes("staff")) return "staff";
  if (roles.includes("customer")) return "customer";
  return null;
}
export const myHomePortal = async () => homePortalForRoles(await myRoles());

/**
 * Portal gate. customer -> 'customer', staff -> 'staff' (owners may also enter), owner -> 'owner'.
 * Roles are enforced again by RLS and by every RPC; this only checks whether the current session may enter.
 */
export async function requirePortalRole(portal) {
  const roles = await myRoles();
  const ok = portal === "customer" ? roles.includes("customer") && !roles.includes("staff") && !roles.includes("owner")
           : portal === "staff"    ? roles.includes("staff") || roles.includes("owner")
           : roles.includes("owner");
  if (!ok) return null;
  return currentUser();
}

export async function myProfile() {
  const u = await currentUser();
  return u ? must(await sb.from("profiles").select("*").eq("id", u.id).single()) : null;
}
/** Saves ONLY the columns passed in (so one field the database rejects can never block the others). */
export async function saveProfile(patch) {
  const u = await currentUser();
  if (!u) throw new Error("Please log in again.");
  const r = await sb.from("profiles").update(patch).eq("id", u.id).select().single();
  if (r.error && (r.error.code === "23505" || /duplicate key/i.test(r.error.message))) throw new Error("That username is already taken. Try another one.");
  return must(r);
}

const missingFn = (e) => e && (e.code === "PGRST202" || /could not find the function|does not exist/i.test(e.message || ""));

/** true when ANOTHER account already uses this email. null = could not check (database add-on not installed). */
export async function emailInUse(email) {
  const { data, error } = await sb.rpc("email_in_use", { p_email: email });
  if (error) { if (missingFn(error)) return null; throw new Error(error.message); }
  return !!data;
}

/** true when no OTHER account uses this username. */
export async function usernameAvailable(username) {
  const { data, error } = await sb.rpc("username_available", { p_username: username });
  if (!error) return !!data;
  if (!missingFn(error)) throw new Error(error.message);
  // Fallback for projects without database_customer_updates.sql: the login lookup tells us who owns a username.
  const owner = (await sb.rpc("email_for_username", { p_username: username })).data;
  const me = (await currentUser())?.email || "";
  return !owner || owner.toLowerCase() === me.toLowerCase();
}

/**
 * Changes the login email through Supabase Auth (the only safe place to change it).
 * Returns { pending: true } when Supabase sent a confirmation link first ("Secure email change" / "Confirm email" on).
 */
export async function changeEmail(email) {
  const { data, error } = await sb.auth.updateUser({ email }, { emailRedirectTo: location.origin + location.pathname });
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("already") && (m.includes("registered") || m.includes("exists") || m.includes("use"))) throw new Error("That email is already used by another account.");
    if (m.includes("rate") || m.includes("security purposes")) throw new Error("Too many email changes in a short time. Please wait a minute and try again.");
    throw new Error(error.message);
  }
  const user = data.user || {};
  const done = (user.email || "").toLowerCase() === email.toLowerCase();
  if (done) { try { await sb.from("profiles").update({ email }).eq("id", user.id); } catch (e) { /* the sync trigger handles it */ } }
  return { pending: !done };
}

/* ---------- forgot password ---------- */

/**
 * Emails a reset link that brings the person back to THIS page (customer, staff or owner).
 * Never reveals whether an account exists: unknown emails/usernames succeed silently.
 */
export async function sendPasswordReset(identifier) {
  let email = (identifier || "").trim().toLowerCase();
  if (!email) throw new Error("Enter your email address.");
  if (!email.includes("@")) {
    const { data } = await sb.rpc("email_for_username", { p_username: email });
    if (!data) return true;
    email = data;
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a valid email address.");
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("rate limit") || m.includes("too many") || m.includes("seconds")) throw new Error("Please wait a minute before asking for another link.");
    throw new Error("We couldn't send the email right now. Please try again in a few minutes.");
  }
  return true;
}

/**
 * Call once at start-up. If the page was opened from a reset email, signs the person in for the reset and
 * cleans the address bar. Returns "reset" (show the new-password form), "expired" (link used or too old) or null.
 */
export async function recoveryFromUrl() {
  const h = new URLSearchParams(location.hash.replace(/^#/, ""));
  const clean = () => history.replaceState(null, "", location.pathname + location.search);
  if (h.get("type") === "recovery" && (h.get("error_code") || (h.get("error") && h.get("error_description")))) { clean(); return "expired"; }
  if (h.get("type") !== "recovery" || !h.get("access_token")) return null;
  const { error } = await sb.auth.setSession({ access_token: h.get("access_token"), refresh_token: h.get("refresh_token") || "" });
  clean();
  return error ? "expired" : "reset";
}

/**
 * Completes a Google OAuth redirect when detectSessionInUrl is false.
 * Handles both implicit (#access_token=...) and PKCE (?code=...) callbacks, then cleans the URL.
 */
export async function oauthFromUrl() {
  const q = new URLSearchParams(location.search);
  const h = new URLSearchParams(location.hash.replace(/^#/, ""));
  if (h.get("type") === "recovery") return null;

  // A link from the "confirm your email" message (not Google): ?confirmed=1 is added by signUp / resendSignupCode.
  const fromEmail = q.get("confirmed") === "1" || h.get("type") === "signup";
  if (q.has("confirmed")) {
    q.delete("confirmed");
    const qs = q.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  const errDesc = q.get("error_description") || h.get("error_description") || q.get("error") || h.get("error");
  if (errDesc) {
    history.replaceState(null, "", location.pathname);
    if (fromEmail) return { confirmed: true, error: "This confirmation link has expired or was already used. Log in, or enter the code from the email." };
    return { error: String(errDesc).replace(/\+/g, " ") };
  }

  // PKCE flow (?code=...)
  const code = q.get("code");
  if (code) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    q.delete("code");
    const qs = q.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    // A confirmation link opened in another browser: the email is confirmed, but this browser can't sign in by itself.
    if (error && fromEmail) return { confirmed: true, error: "Your email is confirmed. Please log in to continue." };
    if (error) return { error: error.message || "Google sign-in could not be completed. Please try again." };
    return fromEmail ? { confirmed: true } : true;
  }

  // Implicit flow (#access_token=...&refresh_token=...)
  const at = h.get("access_token");
  if (at) {
    const { error } = await sb.auth.setSession({ access_token: at, refresh_token: h.get("refresh_token") || "" });
    history.replaceState(null, "", location.pathname + location.search);
    if (error && fromEmail) return { confirmed: true, error: "Your email is confirmed. Please log in to continue." };
    if (error) return { error: error.message || "Google sign-in could not be completed. Please try again." };
    return fromEmail ? { confirmed: true } : true;
  }

  return null;
}

/** Saves the new password for the signed-in (recovering) user. */
export async function updatePassword(password) {
  const { error } = await sb.auth.updateUser({ password });
  if (error) {
    const m = (error.message || "").toLowerCase();
    if (m.includes("different from the old")) throw new Error("Choose a password you haven't used before.");
    if (m.includes("session") || m.includes("jwt") || m.includes("expired")) throw new Error("This reset link has expired. Please ask for a new one.");
    if (m.includes("weak") || m.includes("password")) throw new Error("Please choose a stronger password.");
    throw new Error("We couldn't save your new password. Please try again.");
  }
  return true;
}

/* ---------------------------------------------------------------- profile picture */
const AVATARS = "avatars";
/** Public link for a stored profile picture ("" when there is none). */
export const avatarUrl = (path) => (path ? sb.storage.from(AVATARS).getPublicUrl(path).data.publicUrl : "");
/** Centre-crops any photo to a 400x400 JPEG so the upload is small and always fits the round frame. */
async function squareJpeg(file, size = 400) {
  const bmp = await createImageBitmap(file), s = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d").drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("We couldn't read that photo. Try another one."))), "image/jpeg", 0.88));
}
/** Uploads a new profile picture from the device, saves it on the profile and deletes the old file. */
export async function setAvatar(file) {
  const u = await currentUser();
  if (!u) throw new Error("Please log in again.");
  if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Please choose a JPG, PNG or WebP photo.");
  const blob = await squareJpeg(file), path = `${u.id}/${crypto.randomUUID()}.jpg`;
  const up = await sb.storage.from(AVATARS).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
  if (up.error) throw new Error("We couldn't upload your photo. Please try again.");
  const old = must(await sb.from("profiles").select("avatar_path").eq("id", u.id).single()).avatar_path;
  const r = await sb.from("profiles").update({ avatar_path: path }).eq("id", u.id).select().single();
  if (r.error) { sb.storage.from(AVATARS).remove([path]).catch(() => {}); throw new Error("We couldn't save your photo. Please try again."); }
  if (old && old !== path) sb.storage.from(AVATARS).remove([old]).catch(() => {});
  return r.data;
}
/** Removes the profile picture (the initials show again). */
export async function removeAvatar() {
  const u = await currentUser();
  if (!u) throw new Error("Please log in again.");
  const old = must(await sb.from("profiles").select("avatar_path").eq("id", u.id).single()).avatar_path;
  const p = must(await sb.from("profiles").update({ avatar_path: null }).eq("id", u.id).select().single());
  if (old) sb.storage.from(AVATARS).remove([old]).catch(() => {});
  return p;
}

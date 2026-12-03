import "server-only";

// Cloudflare-ovi zvanični test ključevi (uvek prolaze) – koriste se dok pravi ključevi nisu postavljeni.
export const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";
const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA";

/** Provera Turnstile tokena sa forme (zaštita od botova, SPEC K4). */
export async function verifyTurnstile(token: string | undefined, ip?: string): Promise<boolean> {
  // Samo za lokalne automatske testove (browser bez pristupa Cloudflare-u). Nikad na Railway-u.
  if (process.env.TURNSTILE_DISABLED === "1") return true;
  const secret = process.env.TURNSTILE_SECRET_KEY || TURNSTILE_TEST_SECRET;
  if (!process.env.TURNSTILE_SECRET_KEY && process.env.NODE_ENV === "production") {
    console.warn("[turnstile] TURNSTILE_SECRET_KEY nije postavljen – koristi se test ključ.");
  }
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip && ip !== "unknown") body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch (e) {
    console.error("[turnstile] Provera nije uspela:", e);
    return false;
  }
}

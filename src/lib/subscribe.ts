// Server only: reads BUTTONDOWN_API_KEY. Kept apart from ./waitlist, which the form (a client
// component) imports, so none of this ships to the browser.
import type { WaitlistResult } from "./waitlist";

/** "jane.doe@example.com" -> "ja***@example.com", so logs never hold a full address. */
function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return "***";
  return `${email.slice(0, Math.min(2, at))}***${email.slice(at)}`;
}

// Buttondown answers a refused create with a 400 whose `code` says why. Both "already" codes are
// listed for this endpoint and neither is described, so either one counts as already on the list.
const ALREADY_CODES = new Set(["email_already_exists", "subscriber_already_exists"]);
const INVALID_CODES = new Set(["email_invalid", "email_empty"]);

/**
 * Adds `email` (already trimmed, lowercased and checked with isEmail) to the Buttondown list,
 * tagged `waitlist`. Server only: it reads BUTTONDOWN_API_KEY.
 *
 * Per Buttondown's "Create Subscriber" docs (https://docs.buttondown.com/api-subscribers-create,
 * error body shape from https://docs.buttondown.com/api-error-codes, both read 2026-12-11):
 * POST {base}/v1/subscribers, header `Authorization: Token <key>`, JSON body
 * `{ email_address, tags }`. 201 means created. Without an X-Buttondown-Collision-Behavior header,
 * an address that already exists is rejected with a 400 (`{code, detail, metadata}`); an invalid one
 * is a 400 with code `email_invalid`, and a body that fails schema validation is a 422 whose
 * `detail` is a list of `{type, loc, msg}`. `type` is left out so Buttondown's double opt-in applies.
 */
export async function subscribe(email: string): Promise<WaitlistResult> {
  const key = process.env.BUTTONDOWN_API_KEY;
  if (!key) {
    console.error("[waitlist] BUTTONDOWN_API_KEY is not set");
    return "error";
  }
  const base = (process.env.BUTTONDOWN_API_BASE ?? "https://api.buttondown.com").replace(/\/+$/, "");
  const who = maskEmail(email);

  let res: Response;
  try {
    res = await fetch(`${base}/v1/subscribers`, {
      method: "POST",
      headers: {
        Authorization: `Token ${key}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email_address: email, tags: ["waitlist"] }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
  } catch (err) {
    const reason = err instanceof Error ? err.name : "unknown";
    console.error(`[waitlist] Buttondown request failed (${reason}) for ${who}`);
    return "error";
  }

  if (res.ok) return "ok"; // 201 Created

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Not JSON; fall through with no code.
  }
  const code = typeof (body as { code?: unknown } | null)?.code === "string" ? (body as { code: string }).code : "";

  if (res.status === 400 && ALREADY_CODES.has(code)) return "already";
  if (res.status === 400 && INVALID_CODES.has(code)) return "invalid";
  if (res.status === 422 && touchesEmailField(body)) return "invalid";

  console.error(`[waitlist] Buttondown answered ${res.status}${code ? ` ${code}` : ""} for ${who}`);
  return "error";
}

/** A 422 whose validation errors point at `email_address`. */
function touchesEmailField(body: unknown): boolean {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (!Array.isArray(detail)) return false;
  return detail.some((d) => Array.isArray((d as { loc?: unknown })?.loc) && (d as { loc: unknown[] }).loc.includes("email_address"));
}

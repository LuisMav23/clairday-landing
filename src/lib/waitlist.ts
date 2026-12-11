/** What joining the waitlist came to. Shared by the route (src/app/api/waitlist/route.ts) and the form; the Buttondown call itself is in ./subscribe (server only). */
export type WaitlistResult = "ok" | "already" | "invalid" | "error";

export const WAITLIST_RESULTS: readonly WaitlistResult[] = ["ok", "already", "invalid", "error"];

/**
 * A plausible email address: something@domain.tld, no spaces, at most 254 characters.
 * Deliberately loose; Buttondown does the real check and answers `email_invalid`.
 */
export function isEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

import { subscribe } from "@/lib/subscribe";
import { isEmail, type WaitlistResult } from "@/lib/waitlist";

/**
 * Joins the launch waitlist. Takes JSON `{email, website}` (the form with JavaScript on) or a plain
 * form post with the same fields (JavaScript off). `website` is a honeypot people never see: when
 * it is filled in, the answer is "ok" and nothing is sent to Buttondown.
 *
 * JSON in, JSON out: always 200 with `{result}`, so the client only reads `result`.
 * Form in: a 303 back to `/?waitlist=<result>#waitlist`, which the page shows as the outcome.
 */
export async function POST(request: Request) {
  const type = request.headers.get("content-type")?.toLowerCase() ?? "";
  const isForm = type.startsWith("application/x-www-form-urlencoded") || type.startsWith("multipart/form-data");

  const result = await handle(request, isForm);

  if (isForm) {
    const url = new URL(`/?waitlist=${result}#waitlist`, new URL(request.url).origin);
    return Response.redirect(url, 303);
  }
  return Response.json({ result });
}

async function handle(request: Request, isForm: boolean): Promise<WaitlistResult> {
  let email: unknown;
  let website: unknown;
  try {
    if (isForm) {
      const data = await request.formData();
      email = data.get("email");
      website = data.get("website");
    } else {
      const body = (await request.json()) as { email?: unknown; website?: unknown } | null;
      email = body?.email;
      website = body?.website;
    }
  } catch {
    return "invalid"; // a body that can't be read as JSON or a form
  }

  if (typeof website === "string" && website.trim() !== "") return "ok";

  const address = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!isEmail(address)) return "invalid";

  return subscribe(address);
}

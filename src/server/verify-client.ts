import {randomInt} from "node:crypto";
import {z} from "zod";

// Server only: imported inside server-function handlers. Never expose the key
// or forward provider errors (which can contain request details) to a browser.
const BASE = "https://api.verify.mn/sessions";
const CHARS = "BCDFGHJKLMNPQRSTVWXZ23456789";
const timestamp = z.iso.datetime({offset: true});
const Session = z.object({
  sessionId: z.string().min(1).max(200).regex(/^[a-zA-Z0-9_-]+$/),
  phone: z.string().regex(/^\d{8}$/),
  shortcode: z.string().regex(/^\d{4,8}$/),
  text: z.string().min(2).max(120),
  displayInstruction: z.string().max(2000),
  expiresAt: timestamp,
});
const Status = z.object({
  sessionId: Session.shape.sessionId,
  sessionStatus: z.enum(["PENDING", "VERIFIED", "EXPIRED"]),
  verifiedAt: timestamp.nullable(),
  expiresAt: timestamp,
});

export type VerifySession = z.infer<typeof Session> & {smsUri: string};
export type VerifyStatus = z.infer<typeof Status>;

export function normalizeVerifyPhone(value: string): string {
  const phone = value.trim().replace(/[\s()-]/g, "")
    .replace(/^(?:\+976|00976|976)(?=\d{8}$)/, "")
    .replace(/^0(?=\d{8}$)/, "");
  if (!/^[5-9]\d{7}$/.test(phone))
    throw new Error("Enter an 8-digit Mongolian mobile number.");
  return phone;
}

export const verifyAvailable = () => Boolean(process.env.API_KEY?.trim());

function apiKey(): string {
  const key = process.env.API_KEY?.trim();
  if (!key) throw new Error("Phone verification is not available yet.");
  return key;
}

function providerError(status: number): Error {
  if (status === 429)
    return new Error("Too many verification requests. Please wait and try again.");
  return new Error("Phone verification is temporarily unavailable. Please try again.");
}

async function request(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, {
      ...init, redirect: "error", cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw providerError(503);
  }
}

async function json(response: Response): Promise<unknown> {
  try { return await response.json(); }
  catch { throw providerError(503); }
}

export async function createVerifySession(value: string): Promise<VerifySession> {
  const phone = normalizeVerifyPhone(value);
  const key = apiKey();
  for (let attempt = 0; attempt < 3; attempt++) {
    const text = Array.from({length: 6}, () => CHARS[randomInt(CHARS.length)]).join("");
    const response = await request(BASE, {
      method: "POST",
      headers: {Authorization: `Bearer ${key}`, "Content-Type": "application/json"},
      body: JSON.stringify({phone, text}),
    });
    // Only a text collision is retriable; other 409s require provider settings.
    if (response.status === 409) {
      const body = await json(response);
      if (typeof body === "object" && body && "code" in body && body.code === "Conflict") continue;
    }
    if (!response.ok) throw providerError(response.status);
    const result = Session.safeParse(await json(response));
    if (!result.success || result.data.phone !== phone || result.data.text !== text ||
        Date.parse(result.data.expiresAt) <= Date.now()) throw providerError(503);
    const session = result.data;
    // Build the link from validated fields; never trust a provider-supplied URL.
    return {...session, smsUri: `sms:${session.shortcode}?body=${encodeURIComponent(session.text)}`};
  }
  throw providerError(409);
}

/** Check only an ID the app created and stored with the intended phone.
 * Before granting access, the caller must also enforce ownership, expiry,
 * and single use in a database transaction; a client-supplied ID is no proof.
 */
export async function getVerifyStatus(sessionId: string): Promise<VerifyStatus> {
  if (!Session.shape.sessionId.safeParse(sessionId).success) throw providerError(404);
  const response = await request(`${BASE}/${encodeURIComponent(sessionId)}`);
  if (!response.ok) throw providerError(response.status);
  const result = Status.safeParse(await json(response));
  if (!result.success || result.data.sessionId !== sessionId ||
      (result.data.sessionStatus === "VERIFIED" && !result.data.verifiedAt)) throw providerError(503);
  return result.data;
}

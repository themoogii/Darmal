import {randomUUID} from "node:crypto";
import type {Knex} from "knex";
import type {DownloadState} from "../lib/download-types";
import {publicLink} from "../lib/admin-font";
import {storedFontUrl} from "./font-upload";
import {createVerifySession, getVerifyStatus, normalizeVerifyPhone, verifyAvailable} from "./verify-client";

interface VerificationRow {
  id: string; browser_hash: string; font_id: number; font_revision: number;
  phone: string; session_id: string | null; shortcode: string | null; message: string | null;
  created_at: Date; expires_at: Date; closed_at: Date | null; verified_at: Date | null;
  redeemed_at: Date | null; grant_expires_at: Date | null;
}
interface DownloadFont {
  id: number; revision: number; source_url: string; preview_path: string | null; published: boolean; font_group: string | null;
  uploaded_faces?: {path: string; name: string; weights: number[]}[];
}
const MISSING = "This font is no longer available for download.";
const EXPIRED = "Verification expired. Please start again.";
const HOUR = 3_600_000;
const GRANT = 600_000;
const time = (date: Date | string) => new Date(date).getTime();

async function fontForDownload(db: Knex, fontId: number): Promise<DownloadFont> {
  const font = await db<DownloadFont>("fonts").where({id: fontId, published: true}).whereNotNull("font_group").first();
  if (!font || (!font.source_url && !font.preview_path)) throw new Error(MISSING);
  return font;
}
function destination(font: DownloadFont): string {
  const url = font.source_url || (font.preview_path ? storedFontUrl(font.preview_path) : "");
  if (!publicLink(url)) throw new Error(MISSING);
  return url;
}
async function latest(db: Knex, browser: string, fontId: number) {
  return db<VerificationRow>("download_verifications").where({browser_hash: browser, font_id: fontId})
    .whereNull("closed_at").orderBy("created_at", "desc").first();
}
function shown(row: VerificationRow | undefined, font: DownloadFont): DownloadState {
  const available = verifyAvailable();
  if (!row || row.font_revision !== font.revision) return {status: "IDLE", available};
  if (row.redeemed_at) {
    if (row.grant_expires_at && time(row.grant_expires_at) > Date.now())
      return {status: "READY", available, url: destination(font), files: !font.source_url && font.uploaded_faces?.length ? font.uploaded_faces.map(f => ({name: `${f.name} · ${f.weights.join(", ")}`, url: storedFontUrl(f.path)})) : undefined, expiresAt: new Date(row.grant_expires_at).toISOString()};
    return {status: "IDLE", available};
  }
  if (!row.session_id || !row.shortcode || !row.message)
    return time(row.created_at) + 30_000 > Date.now() ? {status: "STARTING", available} : {status: "IDLE", available};
  return {
    status: time(row.expires_at) > Date.now() ? "PENDING" : "EXPIRED", available,
    session: {sessionId: row.session_id, phone: row.phone, shortcode: row.shortcode, text: row.message,
      smsUri: `sms:${row.shortcode}?body=${encodeURIComponent(row.message)}`,
      expiresAt: new Date(row.expires_at).toISOString()},
  };
}

export async function downloadState(db: Knex, browser: string | null, fontId: number): Promise<DownloadState> {
  const font = await fontForDownload(db, fontId);
  return shown(browser ? await latest(db, browser, fontId) : undefined, font);
}

export async function beginDownload(db: Knex, browser: string, fontId: number, inputPhone: string): Promise<DownloadState> {
  const phone = normalizeVerifyPhone(inputPhone);
  if (!verifyAvailable()) throw new Error("Phone verification is not available yet.");
  const font = await fontForDownload(db, fontId);
  destination(font);
  const reservation = await db.transaction(async trx => {
    // Serialize only the short reservation transaction, never the provider call.
    await trx.raw("select pg_advisory_xact_lock(hashtext(?))", ["darmal:download-verification"]);
    const current = await latest(trx, browser, fontId);
    const state = shown(current, font);
    if (current?.phone === phone && ["PENDING", "STARTING", "READY"].includes(state.status)) return {state};
    const recent = trx<VerificationRow>("download_verifications").where("created_at", ">", new Date(Date.now() - HOUR));
    const [{n: phoneCount}] = await recent.clone().where({phone}).count<{n: string}[]>("* as n");
    const [{n: browserCount}] = await recent.clone().where({browser_hash: browser}).count<{n: string}[]>("* as n");
    const [{n: total}] = await recent.clone().count<{n: string}[]>("* as n");
    const last = await recent.clone().where(q => q.where({phone}).orWhere({browser_hash: browser})).orderBy("created_at", "desc").first();
    if (last && time(last.created_at) + 60_000 > Date.now())
      throw new Error("Please wait one minute before starting another verification.");
    if (Number(phoneCount) >= 5 || Number(browserCount) >= 10 || Number(total) >= 1000)
      throw new Error("Too many verification requests. Please try again in an hour.");
    await trx("download_verifications").where({browser_hash: browser, font_id: fontId}).whereNull("closed_at").update({closed_at: new Date()});
    // Retain recent attempts for rate limits; discard old personal data.
    await trx("download_verifications").where("created_at", "<", new Date(Date.now() - 24 * HOUR)).delete();
    const id = randomUUID();
    await trx("download_verifications").insert({id, browser_hash: browser, font_id: fontId,
      font_revision: font.revision, phone, expires_at: new Date(Date.now() + 300_000)});
    return {id};
  });
  if (reservation.state) return reservation.state;
  try {
    const session = await createVerifySession(phone);
    await db("download_verifications").where({id: reservation.id}).update({session_id: session.sessionId,
      shortcode: session.shortcode, message: session.text, expires_at: new Date(session.expiresAt)});
  } catch (error) {
    await db("download_verifications").where({id: reservation.id}).update({closed_at: new Date()});
    throw error;
  }
  return downloadState(db, browser, fontId);
}

export async function redeemDownload(db: Knex, browser: string | null, fontId: number): Promise<DownloadState> {
  if (!browser) throw new Error("Please start phone verification in this browser first.");
  return db.transaction(async trx => {
    const row = await trx<VerificationRow>("download_verifications").where({browser_hash: browser, font_id: fontId})
      .whereNull("closed_at").orderBy("created_at", "desc").forUpdate().first();
    if (!row?.session_id) throw new Error("Please start phone verification first.");
    // Lock the catalogue record as well so publication/source cannot change
    // between the final access check and the grant.
    const font = await trx<DownloadFont>("fonts").where({id: fontId, published: true})
      .whereNotNull("font_group").forShare().first();
    if (!font || font.revision !== row.font_revision) throw new Error(MISSING);
    destination(font);
    if (row.redeemed_at) {
      if (!row.grant_expires_at || time(row.grant_expires_at) <= Date.now()) throw new Error(EXPIRED);
      return shown(row, font); // Idempotent recovery of this same grant, never another font.
    }
    if (time(row.expires_at) + 60_000 <= Date.now()) throw new Error(EXPIRED);
    const status = await getVerifyStatus(row.session_id);
    if (status.sessionStatus === "EXPIRED") throw new Error(EXPIRED);
    if (status.sessionStatus !== "VERIFIED") return shown(row, font);
    const verifiedAt = time(status.verifiedAt!);
    if (verifiedAt > time(row.expires_at) || verifiedAt < time(row.created_at) - 10_000 ||
        verifiedAt > Date.now() + 10_000) throw new Error(EXPIRED);
    const [saved] = await trx<VerificationRow>("download_verifications").where({id: row.id}).whereNull("redeemed_at")
      .update({verified_at: new Date(verifiedAt), redeemed_at: new Date(), grant_expires_at: new Date(Date.now() + GRANT)})
      .returning("*");
    return shown(saved, font);
  });
}

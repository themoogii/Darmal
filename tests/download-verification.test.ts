import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {after, test} from "node:test";
import {db} from "../src/server/db";
import {beginDownload, downloadState, redeemDownload} from "../src/server/download-data";

// Run against this project's staging DB after pnpm migrate. The fixture and
// every challenge roll back, even when assertions fail. No real SMS is sent.
after(async () => {await db().destroy();});
test("font downloads require an owned, verified, single-use, font-bound session", {
  skip: !process.env.DB_NAME,
}, async () => {
  const nativeFetch = globalThis.fetch;
  const previousKey = process.env.API_KEY;
  const trx = await db().transaction();
  process.env.API_KEY = "test-only-key";
  try {
    const [font] = await trx("fonts").insert({slug: `download-test-${randomUUID()}`, name: "Download test",
      category: "grotesk", font_group: "mongolian", weights: "[400]", display_weight: 400,
      license: "Test", source_url: "https://example.com/font-download", published: true}).returning("id");
    const fontId = Number(font.id);
    const browser = randomUUID();
    let status = "PENDING", postCount = 0, statusCount = 0;
    let sessionId = "fixture-session", verifiedAt = new Date().toISOString();
    globalThis.fetch = async (url, init) => {
      if (init?.method === "POST") {
        postCount++;
        const body = JSON.parse(String(init.body));
        return Response.json({...body, sessionId, shortcode: "144773", displayInstruction: "Send SMS",
          expiresAt: new Date(Date.now() + 300_000).toISOString()}, {status: 201});
      }
      statusCount++;
      assert.equal(String(url), `https://api.verify.mn/sessions/${sessionId}`);
      return Response.json({sessionId, sessionStatus: status, verifiedAt: status === "VERIFIED" ? verifiedAt : null,
        expiresAt: new Date(Date.now() + 300_000).toISOString()});
    };
    assert.equal((await downloadState(trx, null, fontId)).status, "IDLE");
    assert.equal((await beginDownload(trx, browser, fontId, "99112233")).status, "PENDING");
    assert.equal((await beginDownload(trx, browser, fontId, "99112233")).status, "PENDING");
    assert.equal(postCount, 1, "duplicate starts must reuse the pending challenge");
    await assert.rejects(redeemDownload(trx, "another-browser", fontId), /start phone verification/);
    assert.equal(statusCount, 0, "foreign browsers must not even check the provider");
    const [other] = await trx("fonts").insert({slug: `download-other-${randomUUID()}`, name: "Other download test",
      category: "grotesk", font_group: "mongolian", weights: "[400]", display_weight: 400,
      license: "Test", source_url: "https://example.com/other-font", published: true}).returning("id");
    await assert.rejects(redeemDownload(trx, browser, Number(other.id)), /start phone verification/);
    const pending = await redeemDownload(trx, browser, fontId);
    assert.equal(pending.status, "PENDING");
    assert.equal("url" in pending, false);
    const owner = await trx("download_verifications").where({font_id: fontId}).first();
    assert.equal(owner.redeemed_at, null);
    status = "VERIFIED"; verifiedAt = new Date().toISOString();
    const ready = await redeemDownload(trx, browser, fontId);
    assert.equal(ready.status, "READY");
    assert.equal(ready.status === "READY" && ready.url, "https://example.com/font-download");
    const checks = statusCount;
    assert.equal((await redeemDownload(trx, browser, fontId)).status, "READY");
    assert.equal(statusCount, checks, "recovery reuses the consumed grant without redeeming again");
    assert.equal((await downloadState(trx, browser, fontId)).status, "READY", "reload retains grant");
    assert.equal((await downloadState(trx, "another-browser", fontId)).status, "IDLE");
    await trx("fonts").where({id: fontId}).increment("revision", 1);
    await assert.rejects(redeemDownload(trx, browser, fontId), /no longer available/);
    await trx("fonts").where({id: fontId}).decrement("revision", 1);
    await trx("download_verifications").where({id: owner.id}).update({grant_expires_at: new Date(Date.now() - 1)});
    assert.equal((await downloadState(trx, browser, fontId)).status, "IDLE");
    await assert.rejects(redeemDownload(trx, browser, fontId), /expired/);

    // New attempts are rate-limited and their pending session cannot unlock
    // another font, even when the browser claims success.
    await assert.rejects(beginDownload(trx, browser, fontId, "88112233"), /one minute/);
    await trx("download_verifications").where({id: owner.id}).update({created_at: new Date(Date.now() - 120_000)});
    sessionId = "second-fixture-session";
    await beginDownload(trx, browser, fontId, "88112233");
    verifiedAt = new Date(Date.now() + 600_000).toISOString();
    await assert.rejects(redeemDownload(trx, browser, fontId), /expired/, "future verification cannot grant access");
    await trx("download_verifications").where({session_id: sessionId}).update({expires_at: new Date(Date.now() - 61_000)});
    await assert.rejects(redeemDownload(trx, browser, fontId), /expired/);
    assert.equal((await downloadState(trx, browser, fontId)).status, "EXPIRED");
    await trx("fonts").where({id: fontId}).update({published: false});
    await assert.rejects(downloadState(trx, browser, fontId), /no longer available/);
  } finally {
    globalThis.fetch = nativeFetch;
    if (previousKey === undefined) delete process.env.API_KEY; else process.env.API_KEY = previousKey;
    await trx.rollback();
  }
});

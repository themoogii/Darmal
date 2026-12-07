import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {chromium, type Browser, type Page} from "playwright";
import type {DownloadState} from "../src/lib/download-types";

const BASE = "https://aaf7cf17.dev.sea.maestroliving.app";
let browser: Browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});

// TanStack Start's JSON transport. Only mocked download RPCs use this; the
// catalogue and the actual route/component/CSS are served by the preview.
function transport(result: DownloadState) {
  let id = 0;
  function encode(v: unknown): unknown {
    if (v === undefined) return {t: 2, s: 1};
    if (v === true) return {t: 2, s: 2};
    if (v === false) return {t: 2, s: 3};
    if (typeof v === "string") return {t: 1, s: v};
    const obj = v as Record<string, unknown>;
    const index = id++;
    return {t: 10, i: index, p: {k: Object.keys(obj), v: Object.values(obj).map(encode)}, o: 0};
  }
  return JSON.stringify(encode({result, error: undefined, context: {}}));
}

async function fixture(page: Page, initial?: DownloadState) {
  let state: DownloadState = initial ?? {status: "IDLE", available: true};
  let provider = "PENDING", starts = 0, finishes = 0, polls = 0;
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/_serverFn/**", async route => {
    const token = new URL(route.request().url()).pathname.split("/").pop()!;
    let name = "";
    try {name = JSON.parse(Buffer.from(token, "base64").toString()).export ?? "";} catch {}
    if (!name.includes("Download")) return route.continue();
    if (name.startsWith("startDownloadVerification")) {
      starts++;
      state = {status: "PENDING", available: true, session: {sessionId: "browser-fixture", phone: "99000000",
        shortcode: "144773", text: "B7K2XZ", smsUri: "sms:144773?body=B7K2XZ", expiresAt: new Date(Date.now() + 300_000).toISOString()}};
    } else if (name.startsWith("finishDownloadVerification")) {
      finishes++;
      assert.equal(provider, "VERIFIED");
      state = {status: "READY", available: true, url: "https://example.com/verified-font", expiresAt: new Date(Date.now() + 600_000).toISOString()};
    }
    await route.fulfill({contentType: "application/json", headers: {"x-tss-serialized": "true"}, body: transport(state)});
  });
  await page.route("https://api.verify.mn/sessions/browser-fixture", async route => {
    polls++;
    assert.equal(route.request().headers().authorization, undefined);
    await route.fulfill({json: {sessionId: "browser-fixture", sessionStatus: provider}});
  });
  return {verify: () => {provider = "VERIFIED";}, counts: () => ({starts, finishes, polls}), errors};
}

test("download flow checks status, unlocks automatically, and restores URL and grant after reload", async () => {
  const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
  try {
    const mock = await fixture(page);
    await page.goto(`${BASE}/font/inter`);
    const download = page.getByRole("button", {name: "Inter татах", exact: true});
    await download.waitFor();
    assert.equal(await page.locator('#font-download-panel').count(), 0);
    await download.click();
    await page.getByLabel("Phone number", {exact: true}).fill("99000000");
    assert.equal(new URL(page.url()).searchParams.get("download"), "on");
    await page.getByRole("button", {name: "Continue", exact: true}).click();
    await page.getByText("Waiting for your message", {exact: false}).waitFor();
    await page.waitForFunction(() => {
      const c = document.querySelector<HTMLCanvasElement>(".download-qr canvas");
      return c && c.width > 100 && c.getContext("2d")?.getImageData(0, 0, c.width, c.height).data.some(v => v > 0);
    });
    assert.equal(await page.getByRole("link", {name: "Open messaging app"}).getAttribute("href"), "sms:144773?body=B7K2XZ");
    assert.equal(await page.locator('a[href="https://example.com/verified-font"]').count(), 0);
    assert.ok(!page.url().includes("99000000") && !page.url().includes("browser-fixture"));
    mock.verify();
    await page.getByRole("button", {name: "Check", exact: true}).click();
    const source = page.getByRole("link", {name: "Open Inter download ↗", exact: true});
    await source.waitFor();
    assert.equal(await source.getAttribute("href"), "https://example.com/verified-font");
    assert.equal(mock.counts().finishes, 1);
    const polls = mock.counts().polls;
    await page.waitForTimeout(3200);
    assert.equal(mock.counts().polls, polls, "polling stops after success");
    await page.reload();
    await source.waitFor();
    assert.equal(mock.counts().starts, 1, "refresh must not create a new provider session");
    await page.getByRole("button", {name: "Close", exact: true}).click();
    await page.waitForURL(url => !url.searchParams.has("download"));
    await page.goBack();
    await source.waitFor();
    assert.deepEqual(mock.errors, []);
  } finally {await page.close();}
});

for (const width of [320, 390, 1440]) {
  test(`pending verification fits ${width}px, with readable values and touch targets`, async () => {
    const page = await browser.newPage({viewport: {width, height: 900}});
    try {
      await fixture(page, {status: "PENDING", available: true, session: {sessionId: "browser-fixture", phone: "99000000",
        shortcode: "144773", text: "B7K2XZ", smsUri: "sms:144773?body=B7K2XZ", expiresAt: new Date(Date.now() + 300_000).toISOString()}});
      await page.goto(`${BASE}/font/inter?download=on`);
      await page.getByText("Waiting for your message", {exact: false}).waitFor();
      const size = await page.evaluate(() => ({overflow: document.documentElement.scrollWidth > innerWidth,
        values: [...document.querySelectorAll(".download-sms dd")].map(e => getComputedStyle(e).fontSize)}));
      assert.equal(size.overflow, false);
      assert.deepEqual(size.values, ["24px", "24px", "24px"]);
      for (const button of await page.locator(".download-panel .pill").all()) {
        const box = await button.boundingBox();
        assert.ok(box && box.height >= 44, "controls must remain usable by touch");
      }
      assert.equal(await page.locator(".download-qr").isVisible(), width > 760);
    } finally {await page.close();}
  });
}

test("expired verification offers a new session without a download link", async () => {
  const page = await browser.newPage();
  try {
    await fixture(page, {status: "EXPIRED", available: true, session: {sessionId: "browser-fixture", phone: "99000000",
      shortcode: "144773", text: "B7K2XZ", smsUri: "sms:144773?body=B7K2XZ", expiresAt: new Date(Date.now() - 120_000).toISOString()}});
    await page.goto(`${BASE}/font/inter?download=on`);
    await page.getByText("The session has expired.", {exact: false}).waitFor();
    assert.equal(await page.getByLabel("Phone number", {exact: true}).isVisible(), true);
    assert.equal(await page.getByRole("link", {name: "Open Inter download ↗", exact: true}).count(), 0);
  } finally {await page.close();}
});

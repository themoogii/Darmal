// Run after `pnpm exec playwright install chromium`: pnpm test:loader
import {after, before, test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {chromium} from "playwright";
import type {Browser, BrowserContextOptions, Page} from "playwright";
import {MetaballLoader} from "../src/components/MetaballLoader";

let browser: Browser;
let css: string;
before(async () => {
  browser = await chromium.launch({headless: true});
  css = (await Promise.all(["tokens", "app"].map(name => readFile(new URL(`../src/styles/${name}.css`, import.meta.url), "utf8")))).join("\n");
});
after(async () => {await browser?.close();});

async function fixture(options: BrowserContextOptions = {}, speed = 1) {
  const context = await browser.newContext({javaScriptEnabled: false, ...options});
  const page = await context.newPage();
  // Exactly the component markup available before React and its effects load.
  await page.setContent(`<style>${css}</style>${renderToStaticMarkup(createElement(MetaballLoader, {speed}))}`);
  return {context, page};
}
async function frame(page: Page) {
  return page.locator(".metaball-loader").screenshot({animations: "allow"});
}
async function moves(page: Page) {
  const first = await frame(page);
  await page.waitForTimeout(250);
  return !first.equals(await frame(page));
}

test("startup fallback animates before application JavaScript runs", async () => {
  const {context, page} = await fixture();
  try {
    assert.equal(await page.locator(".metaball-loader").getAttribute("data-renderer"), null);
    assert.equal(await page.locator(".metaball-loader").getAttribute("data-running"), null);
    assert.ok(await moves(page), "startup loader pixels must change without React effects");
    // Mounted visibility handlers can still pause and resume the CSS renderer.
    await page.locator(".metaball-loader").evaluate(el => {el.dataset.running = "false";});
    assert.equal(await moves(page), false);
    await page.locator(".metaball-loader").evaluate(el => {el.dataset.running = "true";});
    assert.ok(await moves(page));
  } finally {await context.close();}
});
test("speed zero stays static before application JavaScript runs", async () => {
  const {context, page} = await fixture({}, 0);
  try {assert.equal(await moves(page), false);} finally {await context.close();}
});
for (const options of [{reducedMotion: "reduce"}, {forcedColors: "active"}] as const) {
  test(`startup fallback respects ${JSON.stringify(options)}`, async () => {
    const {context, page} = await fixture(options);
    try {assert.equal(await moves(page), false);} finally {await context.close();}
  });
}

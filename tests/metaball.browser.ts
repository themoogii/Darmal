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
let runtime: string;
before(async () => {
  browser = await chromium.launch({headless: true, args: ["--enable-unsafe-swiftshader"]});
  css = (await Promise.all(["tokens", "app"].map(name => readFile(new URL(`../src/styles/${name}.css`, import.meta.url), "utf8")))).join("\n");
  runtime = await readFile(new URL("../src/lib/metaball-runtime.js", import.meta.url), "utf8");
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

test("the standalone startup script renders the original shader without React", async () => {
  const {context, page} = await fixture({javaScriptEnabled: true});
  try {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addScriptTag({type: "module", content: runtime});
    await page.waitForSelector('.metaball-loader[data-renderer="webgl"]');
    assert.ok(await moves(page), "the actual shader must animate in the startup shell");
    assert.equal(await page.locator(".metaball-loader > svg").isVisible(), false);
    // Re-loading the runtime as part of the application must reuse the canvas.
    await page.addScriptTag({type: "module", content: runtime});
    assert.equal(await page.locator(".metaball-loader").getAttribute("data-renderer"), "webgl");
    await page.locator(".metaball-loader").evaluate(el => {el.dataset.speed = "0";});
    await page.waitForSelector('.metaball-loader[data-running="false"]');
    assert.equal(await moves(page), false);
    await page.locator(".metaball-loader").evaluate(el => {el.dataset.speed = "2";});
    await page.waitForSelector('.metaball-loader[data-renderer="webgl"]');
    assert.ok(await moves(page));
    const canvas = await page.locator(".metaball-loader > canvas").elementHandle();
    await page.locator(".metaball-loader").evaluate(el => el.remove());
    await page.waitForFunction(el => el?.getContext("webgl")?.isContextLost(), canvas);
    assert.deepEqual(errors, []);
  } finally {await context.close();}
});

test("the startup script retains the SVG when WebGL is unavailable", async () => {
  const {context, page} = await fixture({javaScriptEnabled: true});
  try {
    await page.evaluate(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (type === "webgl") return null;
        return Reflect.apply(getContext, this, [type, ...args]);
      } as typeof getContext;
    });
    await page.addScriptTag({type: "module", content: runtime});
    await page.waitForSelector('.metaball-loader[data-running="true"][data-renderer="svg"]');
    assert.ok(await moves(page));
  } finally {await context.close();}
});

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
  test(`the standalone runtime respects ${JSON.stringify(options)}`, async () => {
    const {context, page} = await fixture({javaScriptEnabled: true, ...options});
    try {
      await page.addScriptTag({type: "module", content: runtime});
      await page.waitForSelector('.metaball-loader[data-running="false"][data-renderer="svg"]');
      assert.equal(await moves(page), false);
    } finally {await context.close();}
  });
}

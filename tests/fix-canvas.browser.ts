import {after, before, test} from "node:test";
import assert from "node:assert/strict";
import {chromium, type Browser, type Page} from "playwright";

const URL = "https://aaf7cf17.dev.sea.maestroliving.app/fix";
let browser: Browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});
async function open(width = 1440, height = 1000, search = "?fixGlyph=Ө") {
  const page = await browser.newPage({viewport: {width, height}});
  await page.addInitScript("window.__name = (fn) => fn");
  await page.goto(URL + search);await page.locator(".vector-board").waitFor();
  await page.waitForTimeout(150);return page;
}
async function centered(page: Page) {
  const delta = await page.locator(".vector-board").evaluate(el => {
    const svg = el as SVGSVGElement, rect = svg.parentElement!.getBoundingClientRect();
    const boxes = [...svg.querySelectorAll<SVGGraphicsElement>(".vector-layer")].map(g => g.getBBox());
    const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
    const right = Math.max(...boxes.map(b => b.x + b.width)), bottom = Math.max(...boxes.map(b => b.y + b.height));
    const p = new DOMPoint((x + right) / 2, (y + bottom) / 2).matrixTransform(svg.getScreenCTM()!);
    return {x: p.x - rect.left - rect.width / 2, y: p.y - rect.top - rect.height / 2};
  });
  assert.ok(Math.abs(delta.x) < 2, `horizontal offset ${delta.x}`);
  assert.ok(Math.abs(delta.y) < 2, `vertical offset ${delta.y}`);
}
async function pinch(page: Page, deltaY: number, inside = true) {
  return page.locator(inside ? ".vector-board" : ".font-fix-intro").evaluate((el, deltaY) => {
    const rect = el.getBoundingClientRect(), event = new WheelEvent("wheel", {ctrlKey: true, deltaY,
      clientX: rect.left + (el.parentElement!.clientWidth * .6), clientY: rect.top + 80,
      bubbles: true, cancelable: true});
    el.dispatchEvent(event);return event.defaultPrevented;
  }, deltaY);
}

test("source outlines start centered on desktop and phones, including custom text and inspector resizing", async () => {
  for (const [width, height, search] of [[1440, 1000, "?fixGlyph=Ө"], [390, 844, "?fixGlyph=Ү"],
    [320, 844, "?fixGlyph=ө"], [1440, 1000, ""], [1440, 1000, "?ug=АБВГДЕ"]] as const) {
    const page = await open(width, height, search);
    try {
      await centered(page);
      if (width === 1440) {
        await page.getByRole("button", {name: "Close properties", exact: true}).click();
        await page.waitForTimeout(100);await centered(page);
      }
    } finally {await page.close();}
  }
});

test("real Ctrl+wheel zooms the canvas around the cursor without changing page scale or geometry", async () => {
  const page = await open();
  try {
    const path = await page.locator(".vector-hit").getAttribute("d");
    const rect = await page.locator(".vector-canvas-scroll").boundingBox();assert.ok(rect);
    const pointer = {x: rect.x + rect.width * .6, y: rect.y + rect.height * .4};
    const world = () => page.locator(".vector-board").evaluate((el, p) => {
      const point = new DOMPoint(p.x, p.y).matrixTransform((el as SVGSVGElement).getScreenCTM()!.inverse());
      return {x: point.x, y: point.y};
    }, pointer);
    const before = await world(), pageMetrics = await page.evaluate(() => [innerWidth, devicePixelRatio, visualViewport!.scale]);
    await page.mouse.move(pointer.x, pointer.y);await page.keyboard.down("Control");
    await page.mouse.wheel(0, -30);await page.keyboard.up("Control");
    await page.waitForURL(/zoom=135/);
    await page.waitForTimeout(100);const after = await world();
    assert.ok(Math.abs(after.x - before.x) < 2);assert.ok(Math.abs(after.y - before.y) < 2);
    assert.deepEqual(await page.evaluate(() => [innerWidth, devicePixelRatio, visualViewport!.scale]), pageMetrics);
    assert.equal(await page.locator(".vector-hit").getAttribute("d"), path);
    assert.equal(await page.getByRole("slider", {name: "Томруулах", exact: true}).inputValue(), "135");
    await page.reload();await page.locator(".vector-board").waitFor();await page.waitForTimeout(100);
    assert.equal(await page.getByRole("slider", {name: "Томруулах", exact: true}).inputValue(), "135");await centered(page);
    assert.equal(await pinch(page, -10, false), false, "page zoom outside the whiteboard must stay available");
  } finally {await page.close();}
});

test("Safari gesture zoom and bounds cancel browser zoom while normal wheel scrolling remains available", async () => {
  const page = await open();
  try {
    const cancelled = await page.locator(".vector-board").evaluate(el => {
      const rect = el.parentElement!.getBoundingClientRect();
      return ["gesturestart", "gesturechange", "gestureend"].map(type => {
        const event = new Event(type, {bubbles: true, cancelable: true});
        Object.assign(event, {scale: type === "gesturestart" ? 1 : 1.5, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2});
        el.dispatchEvent(event);return event.defaultPrevented;
      });
    });
    assert.ok(cancelled.every(Boolean));await page.waitForURL(/zoom=150/);
    assert.equal(await pinch(page, -1000), true);await page.waitForURL(/zoom=200/);
    assert.equal(await pinch(page, -1000), true);assert.equal(await pinch(page, 1000), true);await page.waitForURL(/zoom=50/);
    assert.equal(await pinch(page, 1000), true);
    assert.equal(await page.locator(".vector-board").evaluate(el => {
      const event = new WheelEvent("wheel", {deltaY: 50, bubbles: true, cancelable: true});el.dispatchEvent(event);return event.defaultPrevented;
    }), false);
  } finally {await page.close();}
});

test("small fractional trackpad deltas accumulate into a zoom change", async () => {
  const page = await open();
  try {
    for (let i = 0; i < 10; i++) assert.equal(await pinch(page, -.1), true);
    await page.waitForURL(/zoom=101/);
    assert.equal(await page.getByRole("slider", {name: "Томруулах", exact: true}).inputValue(), "101");
  } finally {await page.close();}
});

test("camera zoom preserves edits, undo, and pointer coordinates", async () => {
  const page = await open();
  try {
    const original = await page.locator(".vector-hit").getAttribute("d");
    await page.locator(".vector-board").focus();await page.keyboard.press("ArrowRight");
    const edited = await page.locator(".vector-hit").getAttribute("d");assert.notEqual(edited, original);
    await pinch(page, -30);await page.waitForURL(/zoom=135/);
    assert.equal(await page.locator(".vector-hit").getAttribute("d"), edited);
    await page.getByRole("button", {name: "Undo", exact: true}).click();
    assert.equal(await page.locator(".vector-hit").getAttribute("d"), original);
    await page.getByRole("button", {name: "Redo", exact: true}).click();
    assert.equal(await page.locator(".vector-hit").getAttribute("d"), edited);
    const at = await page.locator(".vector-board").evaluate(el => {
      const svg = el as SVGSVGElement, box = svg.querySelector<SVGGraphicsElement>(".vector-hit")!.getBBox();
      const p = new DOMPoint(box.x + box.width * .07, box.y + box.height / 2).matrixTransform(svg.getScreenCTM()!);
      return {x: p.x, y: p.y};
    });
    await page.mouse.move(at.x, at.y);await page.mouse.down();await page.mouse.move(at.x + 24, at.y + 16, {steps: 5});await page.mouse.up();
    assert.notEqual(await page.locator(".vector-hit").getAttribute("d"), edited);
    await page.getByRole("button", {name: "Undo", exact: true}).click();
    assert.equal(await page.locator(".vector-hit").getAttribute("d"), edited);
  } finally {await page.close();}
});

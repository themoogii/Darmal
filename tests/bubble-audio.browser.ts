import {after, before, test} from "node:test";
import assert from "node:assert/strict";
import {chromium, type Browser} from "playwright";

const URL = "https://aaf7cf17.dev.sea.maestroliving.app/play";
let browser: Browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});
async function open(muted = false) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.addInitScript(`
    window.__name = fn => fn;
    ${muted ? 'if (!sessionStorage.getItem("pop-audio-initialized")) {localStorage.setItem("darmal.sound", "off");sessionStorage.setItem("pop-audio-initialized", "yes");}' : ''}
    window.__popAudio = {decoded: [], starts: [], immediateStops: 0};
    const ids = new WeakMap();
    const decode = OfflineAudioContext.prototype.decodeAudioData;
    OfflineAudioContext.prototype.decodeAudioData = function (...args) {
      return decode.apply(this, args).then(buffer => {
        const data = buffer.getChannelData(0);
        let peak = 0; for (const x of data) peak = Math.max(peak, Math.abs(x));
        const id = window.__popAudio.decoded.length; ids.set(buffer, id);
        window.__popAudio.decoded.push({duration: buffer.duration, peak, channels: buffer.numberOfChannels});
        return buffer;
      });
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.__popAudio.starts.push({id: ids.get(this.buffer) ?? -1, at: args[0] ?? 0, duration: this.buffer?.duration});
      return start.apply(this, args);
    };
    const stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.stop = function (...args) {
      if (!args.length || args[0] === 0) window.__popAudio.immediateStops++;
      return stop.apply(this, args);
    };
  `);
  const errors: string[] = [];page.on("pageerror", e => errors.push(e.message));
  return {page, errors};
}

test("five real clips preload silently and each shuffled set varies without adjacent repeats", async () => {
  const {page, errors} = await open();
  try {
    await page.goto(URL);await page.waitForFunction("window.__popAudio.decoded.length === 5");
    const decoded = await page.evaluate("window.__popAudio.decoded") as {duration: number; peak: number; channels: number}[];
    assert.equal(new Set(decoded.map(b => b.duration)).size, 5);
    assert.ok(decoded.every(b => b.channels === 1 && b.duration > .1 && b.duration < .25 && b.peak > .7 && b.peak <= .851));
    assert.equal(await page.evaluate("window.__popAudio.starts.length"), 0);
    for (let i = 0; i < 15; i++) await page.locator('.bubble-cell[aria-pressed="false"]').first().click();
    await page.waitForFunction("window.__popAudio.starts.length === 15");
    const starts = await page.evaluate("window.__popAudio.starts") as {id: number}[];
    assert.ok(starts.every(s => s.id >= 0), "every bubble must use a decoded recording");
    for (let i = 0; i < 15; i += 5) assert.equal(new Set(starts.slice(i, i + 5).map(s => s.id)).size, 5);
    for (let i = 1; i < starts.length; i++) assert.notEqual(starts[i].id, starts[i - 1].id);
    await page.locator('.bubble-cell[aria-pressed="true"]').first().click();
    assert.equal(await page.evaluate("window.__popAudio.starts.length"), 15);
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("mute survives reload and enabling sound restores recorded keyboard pops", async () => {
  const {page, errors} = await open(true);
  try {
    await page.goto(URL);await page.waitForFunction("window.__popAudio.decoded.length === 5");
    await page.locator('.bubble-cell[aria-pressed="false"]').first().click();
    assert.equal(await page.evaluate("window.__popAudio.starts.length"), 0);
    await page.getByRole("button", {name: "Дуу нээх", exact: true}).click();
    const bubble = page.locator('.bubble-cell[aria-pressed="false"]').first();await bubble.focus();await page.keyboard.press("Enter");
    await page.waitForFunction("window.__popAudio.starts.length === 1");
    await page.getByRole("button", {name: "Дуу хаах", exact: true}).click();
    await page.locator('.bubble-cell[aria-pressed="false"]').first().click();
    assert.equal(await page.evaluate("window.__popAudio.starts.length"), 1);
    await page.reload();await page.locator(".bubble-cell").first().waitFor();
    await page.locator('.bubble-cell[aria-pressed="false"]').first().click();
    assert.equal(await page.evaluate("window.__popAudio.starts.length"), 0);
    await page.getByRole("button", {name: "Дуу нээх", exact: true}).waitFor();assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("rapid sweeps schedule every pop and mute cancels the queued voices", async () => {
  const {page, errors} = await open();
  try {
    await page.goto(URL);await page.waitForFunction("window.__popAudio.decoded.length === 5");
    const cells = page.locator(".bubble-cell"), a = await cells.nth(0).boundingBox(), b = await cells.nth(9).boundingBox();assert.ok(a && b);
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);await page.mouse.down();
    await page.waitForFunction("window.__popAudio.starts.length === 1");
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, {steps: 3});await page.mouse.up();
    const popped = await page.locator('.bubble-cell[aria-pressed="true"]').count();assert.ok(popped >= 10);
    await page.waitForFunction(n => (window as any).__popAudio.starts.length === n, popped);
    const starts = await page.evaluate("window.__popAudio.starts") as {at: number; id: number}[];
    assert.ok(starts.every(s => s.id >= 0));
    for (let i = 1; i < starts.length; i++) assert.ok(starts[i].at - starts[i - 1].at >= .0279);
    // Schedule a fresh burst and mute in the same frame so the queue is live.
    const scheduled = await page.evaluate(() => {
      const before = (window as any).__popAudio.starts.length;
      for (const cell of [...document.querySelectorAll<HTMLButtonElement>('.bubble-cell[aria-pressed="false"]')].slice(0, 20)) cell.click();
      document.querySelector<HTMLButtonElement>(".sound-toggle")!.click();
      return (window as any).__popAudio.starts.length - before;
    });
    assert.ok(scheduled > 0);
    assert.ok(await page.evaluate(n => (window as any).__popAudio.immediateStops >= n, scheduled));assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("unavailable recordings keep a short synthesized fallback", async () => {
  const {page, errors} = await open();
  await page.route("**/bubble-pop-*.wav", route => route.abort());
  try {
    await page.goto(URL);await page.locator(".bubble-cell").first().click();
    await page.waitForFunction("window.__popAudio.starts.length === 1");
    const source = await page.evaluate("window.__popAudio.starts[0]") as {id: number; duration: number};
    assert.equal(source.id, -1);assert.ok(source.duration < .06);assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("a sample load finishing after mute cannot replay an old pop after re-enabling sound", async () => {
  const {page} = await open();
  let release!: () => void;const held = new Promise<void>(resolve => {release = resolve;});
  await page.route("**/bubble-pop-*.wav", async route => {await held;await route.continue();});
  try {
    await page.goto(URL);await page.locator(".bubble-cell").first().click();
    await page.getByRole("button", {name: "Дуу хаах", exact: true}).click();
    await page.getByRole("button", {name: "Дуу нээх", exact: true}).click();
    release();await page.waitForFunction("window.__popAudio.decoded.length === 5");
    assert.equal(await page.evaluate("window.__popAudio.starts.length"), 0);
    await page.locator('.bubble-cell[aria-pressed="false"]').first().click();
    await page.waitForFunction("window.__popAudio.starts.length === 1");
  } finally {release();await page.close();}
});

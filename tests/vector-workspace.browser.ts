import {after, before, test} from "node:test";
import assert from "node:assert/strict";
import {chromium, type Browser, type Page} from "playwright";

const URL = "https://aaf7cf17.dev.sea.maestroliving.app/fix?vectorTool=nodes";
const BOXES = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect id="Red" x="40" y="40" width="100" height="100" fill="red"/><rect id="Blue" x="90" y="40" width="100" height="100" fill="blue"/></svg>';
const LINE = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><path id="Line" d="M40 160L240 160" fill="none" stroke="green" stroke-width="8" stroke-linecap="butt"/></svg>';
let browser: Browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});
async function open(width = 1440, height = 1000) {
  const page = await browser.newPage({viewport: {width, height}});
  // tsx preserves names on nested evaluation helpers using this metadata hook.
  await page.addInitScript("window.__name = (fn) => fn");
  const errors: string[] = [];page.on("pageerror", e => errors.push(e.message));
  await page.goto(URL);await page.locator(".vector-board").waitFor();return {page, errors};
}
async function load(page: Page, content: string) {
  await page.locator('input[aria-label="Import SVG file"]').setInputFiles({name: "vectors.svg", mimeType: "image/svg+xml", buffer: Buffer.from(content)});
  await page.getByText(/Imported \d+ vector layers\./).waitFor();
  assert.equal(await page.locator(".vector-board").getAttribute("data-document-width"), "600");
  assert.equal(await page.locator(".vector-board").getAttribute("data-document-height"), "400");
}
async function world(page: Page, x: number, y: number) {
  return page.locator(".vector-board").evaluate((el, p) => {const at = new DOMPoint(p.x, p.y).matrixTransform((el as SVGSVGElement).getScreenCTM()!);return {x: at.x, y: at.y};}, {x, y});
}
async function drag(page: Page, from: {x: number; y: number}, to: {x: number; y: number}, steps = 10) {
  const a = await world(page, from.x, from.y), b = await world(page, to.x, to.y);
  await page.mouse.move(a.x, a.y);await page.mouse.down();await page.mouse.move(b.x, b.y, {steps});await page.mouse.up();
}
async function details(page: Page, name: string) {
  const summary = page.locator(".vector-properties summary").filter({hasText: new RegExp(`^${name}$`)});
  if (!(await summary.evaluate(el => (el.parentElement as HTMLDetailsElement).open))) await summary.click();
}
async function area(page: Page, index = 0) {
  const d = await page.locator(`.vector-layer[data-glyph="${index}"] .vector-hit`).getAttribute("d");
  return page.evaluate(async d => {
    const engine = await import("/src/lib/vector-engine.ts");
    const scene = engine.importVectorSvg(`<svg width="600" height="400"><path d="${d}"/></svg>`);return engine.geometryArea(scene.glyphs[0]);
  }, d);
}
async function selectAll(page: Page) {await page.locator(".vector-board").focus();await page.keyboard.press("v");await page.keyboard.press("Control+a");}

test("all four toolbar Booleans change actual geometry and share undo/redo", async () => {
  const {page, errors} = await open();
  try {
    await load(page, BOXES);await details(page, "Path operations");
    for (const [operation, expected] of [["Union", 15000], ["Subtract", 5000], ["Intersect", 5000], ["Exclude", 10000]] as const) {
      await selectAll(page);await page.getByRole("button", {name: operation, exact: true}).click();
      assert.equal(await page.locator(".vector-layer").count(), 1);assert.ok(Math.abs(await area(page) - expected) < .1);
      await page.getByRole("button", {name: "Undo", exact: true}).click();assert.equal(await page.locator(".vector-layer").count(), 2);
      await page.getByRole("button", {name: "Redo", exact: true}).click();assert.equal(await page.locator(".vector-layer").count(), 1);
      await page.getByRole("button", {name: "Undo", exact: true}).click();
    }
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("Pen dragging creates editable handles; lasso multi-selection and keyboard edits undo precisely", async () => {
  const {page, errors} = await open();
  try {
    await load(page, BOXES);await page.locator(".vector-board").focus();await page.keyboard.press("p");
    await drag(page, {x: 280, y: 240}, {x: 320, y: 200});
    const second = await world(page, 440, 240);await page.mouse.click(second.x, second.y);
    await page.keyboard.press("Enter");
    assert.equal(await page.locator(".vector-layer").count(), 3);
    const pen = page.locator('.vector-layer[data-glyph="2"] .vector-hit');
    const original = await pen.getAttribute("d");assert.match(original!, /C/);
    assert.ok(await page.locator('.vector-point[data-kind="handle"]').count() >= 2);
    await page.keyboard.press("q");
    const polygon = [{x: 265, y: 225}, {x: 295, y: 225}, {x: 295, y: 255}, {x: 265, y: 255}, {x: 265, y: 225}];
    const first = await world(page, polygon[0].x, polygon[0].y);await page.mouse.move(first.x, first.y);await page.mouse.down();
    for (const p of polygon.slice(1)) {const at = await world(page, p.x, p.y);await page.mouse.move(at.x, at.y, {steps: 3});}await page.mouse.up();
    await page.keyboard.press("Shift+ArrowRight");assert.notEqual(await pen.getAttribute("d"), original);
    await page.keyboard.press("Control+z");assert.equal(await pen.getAttribute("d"), original);
    await page.keyboard.press("Delete");assert.equal(await page.locator(".vector-layer").count(), 2);
    await page.keyboard.press("Control+z");assert.equal(await page.locator(".vector-layer").count(), 3);
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("Bend, variable width, outline stroke, undo and cut operate on the same path", async () => {
  const {page, errors} = await open();
  try {
    await load(page, LINE);await page.getByRole("button", {name: "Bend", exact: true}).click();
    await drag(page, {x: 140, y: 160}, {x: 140, y: 200});
    assert.match((await page.locator(".vector-hit").getAttribute("d"))!, /C/);
    await page.getByRole("button", {name: "Width", exact: true}).click();await drag(page, {x: 140, y: 200}, {x: 140, y: 230});
    assert.equal(await page.locator('.vector-overlay circle[data-kind="handle"]').count(), 2);
    await details(page, "Path operations");await page.getByRole("button", {name: "Outline stroke", exact: true}).click();
    assert.ok(await area(page) > 2000);assert.match((await page.locator(".vector-hit").getAttribute("d"))!, /Z/);
    await page.getByRole("button", {name: "Undo", exact: true}).click();await page.locator(".vector-board").focus();await page.keyboard.press("x");
    const at = await world(page, 140, 200);await page.mouse.click(at.x, at.y);
    assert.equal(((await page.locator(".vector-hit").getAttribute("d"))!.match(/M/g) ?? []).length, 2);
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("Shape builder removes overlap and Eraser cuts real filled geometry", async () => {
  const {page, errors} = await open();
  try {
    await load(page, BOXES);await selectAll(page);await page.getByRole("button", {name: "Shape builder", exact: true}).click();
    const at = await world(page, 110, 90);await page.keyboard.down("Alt");await page.mouse.click(at.x, at.y);await page.keyboard.up("Alt");
    assert.equal(await page.locator(".vector-layer").count(), 2);assert.ok(Math.abs(await area(page, 0) + await area(page, 1) - 10000) < .1);
    await page.getByRole("button", {name: "Undo", exact: true}).click();await selectAll(page);await page.getByRole("button", {name: "Eraser", exact: true}).click();
    const erase = await world(page, 60, 90);await page.mouse.click(erase.x, erase.y);
    assert.ok(await area(page, 0) < 10000);assert.ok(Math.abs(await area(page, 1) - 10000) < .1);
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("cleanup previews are non-destructive; properties, SVG export/import and zoom preserve editable geometry", async () => {
  const {page, errors} = await open();
  try {
    const points = Array.from({length: 51}, (_, i) => `${i ? "L" : "M"}${40 + i * 4} ${160 + Math.sin(i / 50 * Math.PI) * 20}`).join(" ");
    await load(page, `<svg width="600" height="400"><path id="Dense" d="${points}" fill="none" stroke="black" stroke-width="5"/></svg>`);
    const original = await page.locator(".vector-hit").getAttribute("d");await details(page, "Path cleanup");
    await page.getByRole("button", {name: "Preview simplify", exact: true}).click();
    assert.ok(await page.locator(".vector-original-preview").count());
    await page.getByRole("button", {name: "Cancel preview", exact: true}).click();assert.equal(await page.locator(".vector-hit").getAttribute("d"), original);
    await details(page, "Path cleanup");await page.getByRole("button", {name: "Preview simplify", exact: true}).click();await page.getByRole("button", {name: "Apply simplify", exact: true}).click();
    const simplified = await page.locator(".vector-hit").getAttribute("d");assert.ok(simplified!.length < original!.length);
    await page.getByLabel("Opacity %", {exact: true}).fill("50");await page.getByLabel("Opacity %", {exact: true}).press("Enter");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", {name: "SVG татах", exact: true}).click()]);
    const stream = await download.createReadStream();let output = "";for await (const chunk of stream) output += chunk.toString();
    assert.match(output, /opacity="0.5"/);assert.match(output, /stroke-width="5"/);assert.ok(!/<script|vector-overlay|vector-point|<image/.test(output));
    const zoom = page.getByRole("slider", {name: "Томруулах", exact: true});await zoom.focus();await zoom.press("End");
    assert.equal(await page.locator(".vector-hit").getAttribute("d"), simplified);
    const roundtrip = await page.evaluate(async svg => {const engine = await import("/src/lib/vector-engine.ts");return engine.importVectorSvg(svg).glyphs.length;}, output);
    assert.equal(roundtrip, 1);assert.deepEqual(errors, []);
  } finally {await page.close();}
});

for (const width of [320, 390]) test(`vector tools fit ${width}px and preserve touch targets`, async () => {
  const {page, errors} = await open(width, 844);
  try {
    const result = await page.evaluate(() => ({overflow: document.documentElement.scrollWidth > innerWidth,
      actions: document.querySelector(".relax-actions")!.getBoundingClientRect().bottom, height: innerHeight,
      canvas: document.querySelector(".vector-canvas-scroll")!.getBoundingClientRect().height}));
    assert.equal(result.overflow, false);assert.ok(result.canvas >= 160);assert.ok(result.actions <= result.height - 60);
    for (const button of await page.locator(".vector-tools button").all()) assert.ok((await button.boundingBox())!.height >= 44);
    await page.locator(".vector-board").focus();await page.keyboard.press("p");assert.equal(new globalThis.URL(page.url()).searchParams.get("vectorTool"), "pen");
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("SVG import normalizes arcs and transforms, preserves holes, and rejects external or executable content", async () => {
  const {page} = await open();
  try {
    const result = await page.evaluate(async () => {
      const e = await import("/src/lib/vector-engine.ts");
      const scene = e.importVectorSvg('<svg width="600" height="400"><g transform="translate(10 20) scale(2)"><path d="M0 0 h10 v10 h-10z" fill="red"/></g><path d="M50 50 A10 10 0 1 0 70 50 A10 10 0 1 0 50 50Z"/></svg>');
      const rejected = ['<svg><script>alert(1)</script></svg>', '<svg><image href="https://example.com/image.png"/></svg>', '<svg><path d="M0 0L1 1" fill="url(https://example.com/x)"/></svg>'].map(svg => {try {e.importVectorSvg(svg);return false;}catch {return true;}});
      return {box: e.geometryBounds(scene.glyphs[0]), area: e.geometryArea(scene.glyphs[1]), rejected};
    });
    assert.deepEqual(result.box, {x: 10, y: 20, width: 20, height: 20});assert.ok(Math.abs(result.area - Math.PI * 100) < .2);assert.ok(result.rejected.every(Boolean));
  } finally {await page.close();}
});

test("nested opacity groups and transformed strokes retain their rendered result through import, flatten and export", async () => {
  const {page} = await open();
  try {
    const result = await page.evaluate(async () => {
      const engine = await import("/src/lib/vector-engine.ts");
      const editor = await import("/src/lib/vector-editor.ts");
      const source = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><g opacity=".5"><rect x="20" y="20" width="140" height="100" fill="red"/><g opacity=".4"><rect x="80" y="20" width="140" height="100" fill="blue"/><rect x="140" y="20" width="140" height="100" fill="green"/></g><path d="M20 150L200 150" fill="none" stroke="black" stroke-width="10" stroke-linecap="round"/></g><g transform="translate(20 200) scale(2 1)"><path d="M0 0L100 0L100 40" fill="none" stroke="black" stroke-width="10" stroke-linecap="round" stroke-linejoin="bevel"/></g></svg>';
      const scene = engine.importVectorSvg(source), flat = engine.flattenGlyphs(scene.glyphs);
      const exported = editor.sceneSvg({...scene, glyphs: [engine.outlineObject(flat)]}, "Flattened test");
      async function pixels(svg: string) {
        const url = URL.createObjectURL(new Blob([svg], {type: "image/svg+xml"})), image = new Image();
        await new Promise<void>((resolve, reject) => {image.onload = () => resolve();image.onerror = reject;image.src = url;});
        const canvas = document.createElement("canvas");canvas.width = 600;canvas.height = 400;const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "white";ctx.fillRect(0, 0, 600, 400);ctx.drawImage(image, 0, 0);URL.revokeObjectURL(url);
        return [[40, 40], [100, 40], [150, 40], [200, 40], [60, 150], [20, 200], [100, 200], [220, 225]].map(([x, y]) => [...ctx.getImageData(x, y, 1, 1).data]);
      }
      return {before: await pixels(source), after: await pixels(exported), groups: flat.groups?.length ?? 0};
    });
    assert.ok(result.groups > 0);
    for (let i = 0; i < result.before.length; i++) for (let j = 0; j < 4; j++) assert.ok(Math.abs(result.before[i][j] - result.after[i][j]) <= 2, `pixel ${i}/${j} changed during flatten`);
  } finally {await page.close();}
});

test("touch dragging edits an anchor and records one undoable gesture", async () => {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const page = await context.newPage();
  try {
    await page.goto(URL);await page.locator('.vector-board').waitFor();await load(page, BOXES);
    const path = page.locator('.vector-layer[data-glyph="0"] .vector-hit'), original = await path.getAttribute('d');
    const from = await world(page, 40, 40), to = await world(page, 56, 56), client = await context.newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: from.x, y: from.y, id: 1}]});
    await client.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: to.x, y: to.y, id: 1}]});
    await client.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    assert.notEqual(await path.getAttribute('d'), original);assert.match((await path.getAttribute('d'))!, /[ML]56 56/);
    await page.getByRole('button', {name: 'Undo', exact: true}).click();assert.equal(await path.getAttribute('d'), original);
  } finally {await context.close();}
});

test("drawing surface fills the viewport at every zoom without Blend controls or geometry changes", async () => {
  const {page, errors} = await open();
  try {
    await load(page, BOXES);
    const original = await page.locator('.vector-hit').evaluateAll(paths => paths.map(p => p.getAttribute('d')));
    assert.equal(await page.getByRole('group', {name: 'Blend', exact: true}).count(), 0);
    for (const width of [1440, 390]) {
      await page.setViewportSize({width, height: 1000});
      for (const level of ['Home', 'End'] as const) {
        const zoom = page.getByRole('slider', {name: 'Томруулах', exact: true});await zoom.focus();await zoom.press(level);
        for (let toggle = 0; toggle < 2; toggle++) {
          await page.getByRole('button', {name: 'Properties', exact: true}).click();
          await page.waitForFunction(() => {
            const scroll = document.querySelector('.vector-canvas-scroll')!, canvas = scroll.querySelector('svg')!;
            const bounds = canvas.getBoundingClientRect();
            return bounds.width + 1 >= scroll.clientWidth && bounds.height + 1 >= scroll.clientHeight;
          });
          const canvas = page.locator('.vector-board');
          assert.equal(await canvas.getAttribute('data-document-width'), '600');
          assert.equal(await canvas.getAttribute('data-document-height'), '400');
          assert.deepEqual(await page.locator('.vector-hit').evaluateAll(paths => paths.map(p => p.getAttribute('d'))), original);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        }
      }
    }
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

for (const width of [1440, 390, 320]) test(`corner close dismisses properties without losing layers, edits or history at ${width}px`, async () => {
  const {page, errors} = await open(width, 844);
  try {
    await load(page, BOXES);
    const original = await page.locator('.vector-hit').evaluateAll(paths => paths.map(p => p.getAttribute('d')));
    await selectAll(page);await page.keyboard.press('ArrowRight');
    const edited = await page.locator('.vector-hit').evaluateAll(paths => paths.map(p => p.getAttribute('d')));
    assert.notDeepEqual(edited, original);
    const trigger = page.getByRole('button', {name: 'Properties', exact: true});
    if (await trigger.getAttribute('aria-expanded') === 'false') await trigger.click();
    const panel = page.getByRole('complementary', {name: 'Vector properties', exact: true});
    const close = panel.getByRole('button', {name: 'Close properties', exact: true});
    assert.ok((await close.boundingBox())!.height >= 44);
    assert.ok((await panel.boundingBox())!.height >= 160);
    if (width <= 760) {
      assert.equal(await page.locator('.vector-canvas-scroll').getAttribute('aria-hidden'), 'true');
      assert.equal(await page.locator('.vector-canvas-scroll').evaluate(el => (el as HTMLElement).inert), true);
    }
    await close.click();
    assert.equal(await panel.count(), 0);
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('.vector-layer').count(), 2);
    assert.deepEqual(await page.locator('.vector-hit').evaluateAll(paths => paths.map(p => p.getAttribute('d'))), edited);
    await page.getByRole('button', {name: 'Undo', exact: true}).click();
    assert.deepEqual(await page.locator('.vector-hit').evaluateAll(paths => paths.map(p => p.getAttribute('d'))), original);
    await trigger.focus();await page.keyboard.press('Space');
    assert.equal(await panel.count(), 1);
    await page.getByRole('button', {name: 'Redo', exact: true}).click();
    assert.deepEqual(await page.locator('.vector-hit').evaluateAll(paths => paths.map(p => p.getAttribute('d'))), edited);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

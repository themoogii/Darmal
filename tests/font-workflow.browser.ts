import {after, before, test} from "node:test";
import assert from "node:assert/strict";
import {chromium, type Browser} from "playwright";
const ORIGIN = "https://aaf7cf17.dev.sea.maestroliving.app";
let browser: Browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});

for (const width of [1440, 390]) test(`navigation and bubble-only Stress at ${width}px`, async () => {
  const page = await browser.newPage({viewport: {width, height: 1000}});
  try {
    await page.goto(`${ORIGIN}/play`);await page.locator('.bubble-cell').first().waitFor();
    const nav = page.getByRole('navigation', {name: 'Үндсэн цэс', exact: true});
    for (const name of ['Фонтын сан', 'Турших', 'Үсэг засах']) assert.equal(await nav.getByRole('link', {name, exact: true}).isVisible(), true);
    assert.equal(await nav.getByRole('link', {name: /^Харьцуулах/}).count(), 0);
    assert.equal(await page.locator('.stress-dropdown, .relax-letter, .vector-board').count(), 0);
    await page.locator('.bubble-cell').first().click();
    assert.equal(await page.locator('.bubble-cell[aria-pressed="true"]').count(), 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await nav.getByRole('link', {name: 'Үсэг засах', exact: true}).click();await page.locator('.vector-board').waitFor();
    assert.equal(new URL(page.url()).pathname, '/fix');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  } finally {await page.close();}
});

test('old editor links preserve source, font, zoom and tool on the dedicated page', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(`${ORIGIN}/play?activity=letters&vector=on&vectorTool=nodes&font=pt-sans&ug=О&zoom=50`);
    await page.locator('.vector-board').waitFor();
    const url = new URL(page.url());assert.equal(url.pathname, '/fix');assert.equal(url.searchParams.get('font'), 'pt-sans');
    assert.equal(await page.getByLabel('Эх үсэг', {exact: true}).inputValue(), 'О');
    assert.equal(await page.locator('.vector-board').getAttribute('data-tool'), 'nodes');
    assert.equal(await page.getByRole('slider', {name: 'Томруулах', exact: true}).inputValue(), '50');
    assert.equal(await page.getByRole('button', {name: 'Үсэг рүү буцах', exact: true}).count(), 0);
  } finally {await page.close();}
});

test('comparison and testing share URL state, reload, Back and old comparison links', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(`${ORIGIN}/compare?f=pt-sans,pt-serif,pt-sans&ug=Тест&font=pt-sans`);
    await page.locator('.cmp-row').nth(1).waitFor();
    assert.equal(new URL(page.url()).pathname, '/try');assert.equal(new URL(page.url()).searchParams.get('mode'), 'compare');
    assert.equal(await page.locator('.cmp-row').count(), 2);
    await page.getByRole('button', {name: 'Нэг фонт', exact: true}).click();await page.locator('.tester-page').waitFor();
    assert.equal(await page.locator('#ug').inputValue(), 'Тест');
    await page.reload();await page.locator('.tester-page').waitFor();assert.equal(await page.locator('#ug').inputValue(), 'Тест');
    await page.goBack();await page.locator('.cmp-row').nth(1).waitFor();
    await page.getByRole('button', {name: 'PT Sans хасах', exact: true}).click();assert.equal(await page.locator('.cmp-row').count(), 1);
    assert.equal(new URL(page.url()).searchParams.get('cmp'), 'pt-serif');
    await page.goto(`${ORIGIN}/compare?f=&cmp=pt-sans,pt-serif`);
    await page.getByRole('heading', {name: 'Харьцуулах', exact: true}).waitFor();assert.equal(await page.locator('.cmp-row').count(), 0);
    assert.equal(new URL(page.url()).searchParams.get('cmp'), null);
  } finally {await page.close();}
});

test('glyph presets use source outlines, preserve edits through zoom and export SVG', async () => {
  const page = await browser.newPage();
  const errors: string[] = [];page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(`${ORIGIN}/fix?font=pt-sans&fixGlyph=Ө`);await page.locator('.vector-board').waitFor();
    assert.equal(await page.getByLabel('Эх үсэг', {exact: true}).inputValue(), 'О');
    assert.equal(await page.locator('.vector-layer').count(), 1);
    assert.equal(await page.locator('.vector-layer').getAttribute('aria-label'), 'Ө vector 1');
    await page.locator('.vector-board').focus();await page.keyboard.press('Control+a');await page.keyboard.press('ArrowRight');
    const edited = await page.locator('.vector-hit').getAttribute('d');
    await page.getByRole('slider', {name: 'Томруулах', exact: true}).focus();await page.keyboard.press('End');
    assert.equal(await page.locator('.vector-hit').getAttribute('d'), edited);
    await page.getByRole('button', {name: 'Move (V)', exact: true}).click();assert.equal(await page.locator('.vector-board').getAttribute('data-tool'), 'move');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', {name: 'SVG татах', exact: true}).click()]);
    let svg = '';const stream = await download.createReadStream();for await (const part of stream) svg += part.toString();
    assert.match(svg, /<path/);assert.ok(!/<text|vector-overlay/.test(svg));
    await page.getByRole('button', {name: 'Ү ← У', exact: true}).click();await page.locator('.vector-layer[aria-label="Ү vector 1"]').waitFor();
    assert.equal(await page.getByLabel('Эх үсэг', {exact: true}).inputValue(), 'У');
    await page.reload();await page.locator('.vector-board').waitFor();assert.equal(await page.getByLabel('Эх үсэг', {exact: true}).inputValue(), 'У');
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

for (const width of [1440, 390]) test(`Try accepts free multiline text without layout choices at ${width}px`, async () => {
  const page = await browser.newPage({viewport: {width, height: 1000}, reducedMotion: 'reduce'});
  const text = 'Өөрийн хүссэн үг, тоо, өгүүлбэрээ бичиж туршина.\n\n0123456789 · ₮ № «Монгол үг»';
  try {
    await page.goto(`${ORIGIN}/try?font=literata&zoom=86&cmp=pt-sans,pt-serif`);
    const editor = page.getByRole('textbox', {name: 'Өөрийн үгээ бич', exact: true});
    await editor.waitFor();assert.equal(await page.locator('.sample-layout-picker').count(), 0);
    const wheelPanel = (await page.locator('.tester-font-wheel').boundingBox())!;
    const editorPanel = (await page.locator('.tester-input-row > .sample-editor').boundingBox())!;
    if (width > 760) {
      assert.ok(Math.abs(wheelPanel.y - editorPanel.y) < 1);
      assert.ok(editorPanel.x >= wheelPanel.x + wheelPanel.width);
      assert.ok(Math.abs(wheelPanel.height - editorPanel.height) < 1);
    } else assert.ok(editorPanel.y >= wheelPanel.y + wheelPanel.height);
    await editor.fill(text);
    assert.equal(await page.locator('.sample-content').innerText(), text);
    assert.equal(new URL(page.url()).searchParams.get('ug'), text);
    await page.reload();await editor.waitFor();assert.equal(await editor.inputValue(), text);
    await page.getByRole('listbox', {name: 'Фонт сонгох', exact: true}).focus();await page.keyboard.press('ArrowUp');
    assert.equal(await editor.inputValue(), text);
    assert.equal(new URL(page.url()).searchParams.get('zoom'), '86');
    await page.getByRole('button', {name: /^Харьцуулах/, exact: false}).first().click();
    await page.locator('.cmp-row').nth(1).waitFor();
    assert.equal(await editor.inputValue(), text);
    assert.deepEqual(await page.locator('.cmp-row .sample-content').allTextContents(), [text, text]);
    await page.goBack();await page.locator('.option-wheel').waitFor();assert.equal(await editor.inputValue(), text);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  } finally {await page.close();}
});

test('old sample links retain saved copy and transition to the unified editor on typing', async () => {
  const page = await browser.newPage();
  try {
    const old = 'Өмнө хадгалсан\nөөрийн бичвэр';
    await page.goto(`${ORIGIN}/try?font=pt-sans&sample=paragraph&body=${encodeURIComponent(old)}&ug=Хуучин`);
    const editor = page.locator('#ug');await editor.waitFor();assert.equal(await editor.inputValue(), old);
    await editor.fill('Шинэ\nбичвэр');
    assert.equal(new URL(page.url()).searchParams.get('sample'), null);
    await page.reload();await editor.waitFor();assert.equal(await editor.inputValue(), 'Шинэ\nбичвэр');
  } finally {await page.close();}
});

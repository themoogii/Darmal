import {after, before, test} from "node:test";
import assert from "node:assert/strict";
import {chromium, type Browser, type Page} from "playwright";
const ORIGIN = "https://aaf7cf17.dev.sea.maestroliving.app";
let browser: Browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});
async function open(width = 1440) {
  const page = await browser.newPage({viewport: {width, height: 1000}});
  await page.addInitScript('window.__name = fn => fn');
  const errors: string[] = [];page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${ORIGIN}/try?font=pt-sans&ug=Тест&cmp=inter,pt-sans&tnum=on`);
  await page.getByRole('option', {name: 'PT Sans', exact: true}).waitFor();
  return {page, errors, wheel: page.getByRole('listbox', {name: 'Фонт сонгох', exact: true})};
}
async function selected(page: Page, name: string) {
  await page.waitForFunction(label => document.querySelector('.option-wheel-item[aria-selected="true"]')?.textContent === label, name);
  await page.waitForFunction(() => document.querySelector('.option-wheel')?.getAttribute('data-running') === 'false');
  const active = await page.locator('.option-wheel').getAttribute('aria-activedescendant');
  assert.equal(await page.locator(`[id="${active}"]`).innerText(), name);
}

async function watchWheelAudio(page: Page) {
  await page.addInitScript(`
    window.__wheelTicks = [];
    // AudioParam.value may still be 440 until the next audio render quantum.
    const scheduled = new WeakMap();
    const set = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (value, time) {
      scheduled.set(this, value);
      return set.call(this, value, time);
    };
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      if (this.type === 'triangle' && scheduled.get(this.frequency) === 1300) window.__wheelTicks.push(1300);
      return start.apply(this, args);
    };
  `);
}

test('keyboard selection, boundaries and typeahead change the real font while keeping specimen context', async () => {
  const {page, wheel, errors} = await open();
  try {
    await wheel.focus();await page.keyboard.press('ArrowDown');await selected(page, 'PT Serif');
    assert.equal(new URL(page.url()).searchParams.get('font'), 'pt-serif');
    assert.match(await page.locator('.tester-page > .word').evaluate(el => getComputedStyle(el).fontFamily), /PT Serif/);
    assert.equal(await page.locator('#ug').inputValue(), 'Тест');
    assert.equal(new URL(page.url()).searchParams.get('cmp'), 'inter,pt-sans');
    assert.equal(new URL(page.url()).searchParams.get('tnum'), 'on');
    await page.keyboard.press('Home');await selected(page, 'Inter');
    await page.keyboard.press('ArrowUp');await selected(page, 'Inter');
    await page.keyboard.press('End');await selected(page, 'PT Mono');
    await page.keyboard.press('ArrowDown');await selected(page, 'PT Mono');
    await page.keyboard.type('Noto');await selected(page, 'Noto Sans');
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test('click and scroll select catalogue names; each scroll gesture is one Back step and survives reload', async () => {
  const {page, wheel, errors} = await open();
  try {
    await selected(page, 'PT Sans');await page.getByRole('option', {name: 'PT Serif', exact: true}).click();await selected(page, 'PT Serif');
    await wheel.hover();await page.mouse.wheel(0, 50);await selected(page, 'Noto Serif');
    assert.equal(new URL(page.url()).searchParams.get('font'), 'noto-serif');
    await page.goBack();await selected(page, 'PT Serif');
    await page.reload();await selected(page, 'PT Serif');
    assert.equal(await page.locator('#ug').inputValue(), 'Тест');
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test('phone touch drag changes the font and the curved wheel remains within the page', async () => {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const page = await context.newPage();
  try {
    await page.goto(`${ORIGIN}/try?font=pt-sans`);await selected(page, 'PT Sans');
    const wheel = page.getByRole('listbox', {name: 'Фонт сонгох', exact: true});
    await wheel.scrollIntoViewIfNeeded();const box = (await wheel.boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
    const client = await context.newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y, id: 1}]});
    await client.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x, y: y - 44, id: 1}]});
    await client.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});await selected(page, 'PT Serif');
    assert.equal(new URL(page.url()).searchParams.get('font'), 'pt-serif');
    for (const width of [390, 320]) {
      await page.setViewportSize({width, height: 844});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      assert.ok((await page.locator('.option-wheel-item[aria-selected=true]').boundingBox())!.height >= 44);
    }
  } finally {await context.close();}
});

test('reduced motion and forced colors retain accessible selection without animation or blur', async () => {
  const {page, wheel} = await open(390);
  try {
    await page.emulateMedia({reducedMotion: 'reduce', forcedColors: 'active'});
    await wheel.focus();await page.keyboard.press('ArrowDown');await selected(page, 'PT Serif');
    const style = await page.locator('.option-wheel-item[aria-selected=true]').evaluate(el => ({filter: getComputedStyle(el).filter, opacity: getComputedStyle(el).opacity}));
    assert.deepEqual(style, {filter: 'none', opacity: '1'});
    const transform = await page.locator('.option-wheel-item[aria-selected=true]').getAttribute('style');
    await page.waitForTimeout(100);assert.equal(await page.locator('.option-wheel-item[aria-selected=true]').getAttribute('style'), transform);
  } finally {await page.close();}
});

test('unknown family can be recovered by selecting a real wheel option', async () => {
  const {page, wheel, errors} = await open();
  try {
    await page.goto(`${ORIGIN}/try?font=not-in-catalogue`);await page.getByRole('option', {name: 'Inter', exact: true}).waitFor();
    assert.equal(await page.locator('.option-wheel-item[aria-selected=true]').count(), 0);
    await wheel.focus();await page.keyboard.press('Home');await selected(page, 'Inter');
    await page.locator('.tester-page > .word').waitFor();assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test('wheel audio follows user row changes, stays silent on settling/Back, and obeys persisted mute', async () => {
  const {page, wheel, errors} = await open();
  try {
    await watchWheelAudio(page);await page.reload();await selected(page, 'PT Sans');
    const ticks = () => page.evaluate(() => (window as any).__wheelTicks.length as number);
    assert.equal(await ticks(), 0);
    await page.getByRole('option', {name: 'PT Sans', exact: true}).click();
    await page.getByRole('button', {name: 'Дуу хаах', exact: true}).waitFor();
    assert.equal(await ticks(), 0);
    await wheel.focus();await page.keyboard.press('ArrowDown');await selected(page, 'PT Serif');
    await page.waitForFunction(() => (window as any).__wheelTicks.length === 1);
    await page.getByRole('option', {name: 'PT Serif', exact: true}).click();
    await wheel.hover();await page.mouse.wheel(0, .1);await page.waitForTimeout(250);
    assert.equal(await ticks(), 1);
    await page.mouse.wheel(0, 50);await selected(page, 'Noto Serif');
    assert.equal(await ticks(), 2);
    await page.goBack();await selected(page, 'PT Serif');assert.equal(await ticks(), 2);
    await wheel.focus();await page.keyboard.press('Home');await selected(page, 'Inter');
    const atStart = await ticks();assert.equal(atStart, 3);
    await page.keyboard.press('ArrowUp');await page.keyboard.press('Home');assert.equal(await ticks(), atStart);
    await page.getByRole('button', {name: 'Дуу хаах', exact: true}).click();
    await wheel.focus();await page.keyboard.press('ArrowDown');await selected(page, 'Roboto');assert.equal(await ticks(), atStart);
    await page.reload();await selected(page, 'Roboto');
    await wheel.focus();await page.keyboard.press('ArrowDown');await selected(page, 'Noto Sans');assert.equal(await ticks(), 0);
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test('trusted touch dragging produces a wheel tick when it crosses a font row', async () => {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const page = await context.newPage();
  try {
    await watchWheelAudio(page);await page.goto(`${ORIGIN}/try?font=pt-sans`);await selected(page, 'PT Sans');
    const wheel = page.getByRole('listbox', {name: 'Фонт сонгох', exact: true});
    await wheel.scrollIntoViewIfNeeded();const box = (await wheel.boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
    const client = await context.newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y, id: 1}]});
    await page.getByRole('button', {name: 'Дуу хаах', exact: true}).waitFor();
    await client.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x, y: y - 44, id: 1}]});
    await client.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});await selected(page, 'PT Serif');
    assert.equal(await page.evaluate(() => (window as any).__wheelTicks.length), 1);
  } finally {await context.close();}
});

for (const width of [1440, 390, 320]) test(`wheel stays compact, centers selection and paints only complete readable rows at ${width}px`, async () => {
  const {page, wheel, errors} = await open(width);
  try {
    await wheel.focus();
    for (const [key, name] of [['Home', 'Inter'], ['PageDown', 'PT Serif'], ['End', 'PT Mono']]) {
      await page.keyboard.press(key);await selected(page, name);
      const layout = await wheel.evaluate(el => {
        const box = el.getBoundingClientRect();
        const panel = el.closest('.tester-font-wheel')!.getBoundingClientRect();
        const active = el.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
        return {width: box.width, centerOffset: Math.abs(box.x + box.width / 2 - panel.x - panel.width / 2),
          selectedX: Math.abs(active.x + active.width / 2 - box.x - box.width / 2),
          selectedY: Math.abs(active.y + active.height / 2 - box.y - box.height / 2),
          bandHeight: parseFloat(getComputedStyle(el, '::before').height),
          rows: [...el.children].map(row => {
            const style = getComputedStyle(row), rect = row.getBoundingClientRect();
            return {opacity: Number(style.opacity), pointer: style.pointerEvents,
              inside: rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1 && rect.left >= box.left - 1 && rect.right <= box.right + 1,
              blur: style.filter === 'none' ? 0 : parseFloat(style.filter.slice(5))};
          })};
      });
      assert.ok(layout.width <= 480);
      assert.ok(layout.centerOffset < 1);
      assert.ok(layout.selectedX < 1 && layout.selectedY < 1);
      assert.ok(layout.bandHeight >= 44);
      assert.ok(layout.rows.filter(row => row.opacity > 0).length >= 2);
      for (const row of layout.rows) {
        if (row.opacity > 0) {assert.ok(row.inside);assert.ok(row.blur <= .5);}
        else assert.equal(row.pointer, 'none');
      }
    }
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

for (const width of [1440, 390]) test(`visible scrollbar supports thumb dragging, keyboard, history and wheel synchronization at ${width}px`, async () => {
  const {page, wheel, errors} = await open(width);
  try {
    const bar = page.getByRole('scrollbar', {name: 'Фонтын жагсаалтыг гүйлгэх', exact: true});
    await selected(page, 'PT Sans');
    assert.equal(await bar.getAttribute('aria-controls'), await wheel.getAttribute('id'));
    await bar.focus();await page.keyboard.press('End');await selected(page, 'PT Mono');
    assert.equal(await bar.getAttribute('aria-valuenow'), '9');
    await bar.scrollIntoViewIfNeeded();
    const box = (await bar.boundingBox())!;
    const thumb = (await bar.locator('.option-wheel-scrollbar-thumb').boundingBox())!;
    assert.ok(box.width >= 44 && thumb.height >= 44);
    assert.ok(thumb.width <= 12);
    await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2);
    await page.mouse.down();await page.mouse.move(thumb.x + thumb.width / 2, box.y, {steps: 12});await page.mouse.up();
    await selected(page, 'Inter');
    assert.equal(await bar.getAttribute('aria-valuenow'), '0');
    await page.goBack();await selected(page, 'PT Mono');
    assert.equal(await bar.getAttribute('aria-valuenow'), '9');
    await bar.focus();await page.keyboard.press('Home');await selected(page, 'Inter');
    await bar.hover();await page.mouse.wheel(0, 80);await selected(page, 'Roboto');
    await page.reload();await selected(page, 'Roboto');
    assert.equal(await bar.getAttribute('aria-valuenow'), '1');
    assert.equal(await page.locator('#ug').inputValue(), 'Тест');
    assert.equal(new URL(page.url()).searchParams.get('cmp'), 'inter,pt-sans');
    assert.equal(new URL(page.url()).searchParams.get('tnum'), 'on');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test('scrollbar thumb supports a touch drag as one undoable font selection', async () => {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const page = await context.newPage();
  try {
    await page.goto(`${ORIGIN}/try?font=pt-mono&ug=Тест&zoom=86`);await selected(page, 'PT Mono');
    const bar = page.getByRole('scrollbar');await bar.scrollIntoViewIfNeeded();
    const box = (await bar.boundingBox())!, mark = (await bar.locator('.option-wheel-scrollbar-thumb').boundingBox())!;
    const x = mark.x + mark.width / 2, client = await context.newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y: mark.y + mark.height / 2, id: 1}]});
    await client.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x, y: box.y, id: 1}]});
    await client.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});await selected(page, 'Inter');
    assert.equal(new URL(page.url()).searchParams.get('ug'), 'Тест');
    assert.equal(new URL(page.url()).searchParams.get('zoom'), '86');
    await page.goBack();await selected(page, 'PT Mono');
    assert.equal(await bar.getAttribute('aria-valuenow'), '9');
  } finally {await context.close();}
});

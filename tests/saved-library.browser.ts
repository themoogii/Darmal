import {after, before, test} from "node:test";
import assert from "node:assert/strict";
import {randomBytes, createHash, randomUUID} from "node:crypto";
import {chromium, type Browser} from "playwright";
import {db} from "../src/server/db";
const ORIGIN = "https://aaf7cf17.dev.sea.maestroliving.app";
let browser: Browser;
const users: number[] = [];
let token: string;
before(async () => {
  browser = await chromium.launch();
  const [user] = await db()("users").insert({email: `saved-browser-${randomUUID()}@example.com`, name: "Library browser test", password_hash: "unusable-fixture", role: "user"}).returning("id");
  users.push(Number(user.id));token = randomBytes(32).toString("base64url");
  await db()("sessions").insert({user_id: user.id, token_hash: createHash("sha256").update(token).digest("hex"), expires_at: new Date(Date.now() + 600000)});
});
after(async () => {await browser?.close();if (users.length) await db()("users").whereIn("id", users).delete();await db().destroy();});
for (const width of [1440, 390, 320]) test(`saved favourites and collection workflow at ${width}px`, async () => {
  const context = await browser.newContext({viewport: {width, height: 1000}, reducedMotion: "reduce"});
  token = randomBytes(32).toString("base64url");
  await db()("sessions").insert({user_id: users[0], token_hash: createHash("sha256").update(token).digest("hex"), expires_at: new Date(Date.now() + 600000)});
  await context.addCookies([{name: "session", value: token, url: ORIGIN, httpOnly: true, secure: true}]);
  const page = await context.newPage();const errors: string[] = [];page.on("pageerror", e => errors.push(e.message));
  const name = `Editorial ${width}`;
  try {
    await page.goto(`${ORIGIN}/fonts`);
    if (width === 1440) {
      const denied = await page.evaluate(async () => {
        const api = await import('/src/server/bulk-fonts.ts');
        const results = [];
        for (const fn of [api.inspectUpload, api.importFontFamily]) {
          try {await fn({data: new FormData()});results.push(false);} catch (e) {results.push(e instanceof Error && /Administrator access/.test(e.message));}
        }
        return results;
      });
      assert.deepEqual(denied, [true, true]);
    }
    const row = page.locator('.fnt').filter({has: page.locator('.library-font-name', {hasText: /^Inter$/})});
    if (width === 1440) {await page.getByRole('button', {name: 'Тор', exact: true}).click();await page.locator('.is-grid .fnt').first().waitFor();}
    const favourite = row.getByRole('button', {name: 'Favourite Inter', exact: true});await favourite.waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await favourite.click();await row.getByRole('button', {name: 'Unfavourite Inter', exact: true}).waitFor();
    await page.getByRole('button', {name: 'Favourites', exact: true}).click();
    await page.reload();await row.waitFor();assert.equal(await page.locator('.fnt').count(), 1);
    assert.equal(new URL(page.url()).searchParams.get('saved'), 'favourites');
    await page.getByRole('button', {name: 'Collections', exact: true}).click();
    await page.getByLabel('New collection', {exact: true}).fill(name);
    await page.getByRole('button', {name: 'Create collection', exact: true}).click();
    await page.getByLabel('Collection name', {exact: true}).waitFor();
    const collectionId = new URL(page.url()).searchParams.get('collection');assert.ok(collectionId);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.getByRole('button', {name: 'All fonts', exact: true}).click();await row.waitFor();
    await row.locator('summary').click();await row.getByRole('button', {name: `+ ${name}`, exact: true}).click();
    await row.getByRole('button', {name: `✓ ${name}`, exact: true}).waitFor();
    await page.getByRole('button', {name: 'Collections', exact: true}).click();
    await page.getByRole('button', {name: `${name} · 1`, exact: true}).click();await row.waitFor();
    await page.reload();await row.waitFor();assert.equal(await page.locator('.fnt').count(), 1);
    assert.equal(new URL(page.url()).searchParams.get('collection'), collectionId);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.getByLabel('Collection name', {exact: true}).fill(`${name} renamed`);
    await page.getByRole('button', {name: 'Rename', exact: true}).click();
    await page.getByRole('button', {name: `${name} renamed · 1`, exact: true}).waitFor();
    await row.locator('summary').click();await row.getByRole('button', {name: `✓ ${name} renamed`, exact: true}).click();
    await page.getByText('No fonts here yet.', {exact: false}).waitFor();assert.equal(await page.locator('.fnt').count(), 0);
    await page.getByRole('button', {name: 'Delete collection', exact: true}).click();
    await page.getByRole('button', {name: 'Delete permanently', exact: true}).click();
    await page.getByLabel('Collection name', {exact: true}).waitFor({state: 'detached'});
    await page.getByRole('button', {name: 'Favourites', exact: true}).click();await row.waitFor();
    await row.getByRole('button', {name: 'Unfavourite Inter', exact: true}).click();
    await page.getByText('No fonts here yet.', {exact: false}).waitFor();
    await page.getByRole('button', {name: 'Sign out', exact: true}).click();
    await page.getByRole('link', {name: 'Sign in', exact: true}).waitFor();
    assert.equal(await page.getByRole('button', {name: 'Favourite Inter', exact: true}).count(), 0);
    if (width === 1440) {
      assert.equal(await page.evaluate(async () => {
        const api = await import('/src/server/saved-fonts.ts');
        try {await api.listSavedFonts();return false;} catch {return true;}
      }), true);
    }
    await page.getByRole('link', {name: 'Sign in', exact: true}).click();
    assert.equal(new URL(page.url()).searchParams.get('next'), 'library');
    assert.deepEqual(errors, []);
  } finally {await context.close();}
});

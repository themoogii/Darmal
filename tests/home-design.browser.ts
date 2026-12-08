import {after, before, test} from "node:test";
import assert from "node:assert/strict";
import {chromium, type Browser} from "playwright";

const ORIGIN = "https://aaf7cf17.dev.sea.maestroliving.app";
let browser: Browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});

for (const width of [1440, 800]) test(`native gallery, keyboard links and filtered destinations remain usable at ${width}px`, async () => {
  const page = await browser.newPage({viewport: {width, height: 1000}, reducedMotion: "reduce"});
  const errors: string[] = [];page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(`${ORIGIN}/?ug=Тест&cmp=pt-sans,pt-serif`);
    const track = page.getByRole("region", {name: "Фонтын жишээний галерей", exact: true});
    await track.locator(".home-font").nth(2).waitFor();
    const next = page.getByRole("button", {name: "Дараах →", exact: true});
    const previous = page.getByRole("button", {name: "← Өмнөх", exact: true});
    await page.waitForFunction(() => !(document.querySelector('.home-gallery-controls button:last-child') as HTMLButtonElement)?.disabled);
    assert.equal(await previous.isDisabled(), true);
    await next.click();
    assert.ok(await track.evaluate(el => el.scrollLeft > 0));
    await next.click();
    await page.waitForFunction(() => (document.querySelector('.home-gallery-controls button:last-child') as HTMLButtonElement).disabled);
    await previous.click();
    await page.waitForFunction(() => !(document.querySelector('.home-gallery-controls button:last-child') as HTMLButtonElement).disabled);
    await previous.click();
    await page.waitForFunction(() => (document.querySelector('.home-gallery-controls button:first-child') as HTMLButtonElement).disabled);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    const link = track.locator(".home-font").nth(2).getByRole("link");
    const target = new URL((await link.getAttribute("href"))!, ORIGIN);
    await link.focus();await page.keyboard.press("Enter");
    await page.locator(".reference-page").waitFor();
    assert.equal(new URL(page.url()).pathname, target.pathname);
    assert.equal(new URL(page.url()).searchParams.get("ug"), "Тест");
    assert.equal(new URL(page.url()).searchParams.get("cmp"), "pt-sans,pt-serif");
    await page.goBack();await page.locator(".home-project").first().waitFor();
    await page.locator(".home-project").first().click();
    await page.locator(".catalogue-page").waitFor();
    assert.equal(new URL(page.url()).searchParams.get("needs"), "tugrik,numero");
    assert.equal(new URL(page.url()).searchParams.get("tnum"), "on");
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

test("motion preferences restore a complete static homepage and route changes leave tools untouched", async () => {
  const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
  const errors: string[] = [];page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(ORIGIN);await page.locator(".home-font").nth(2).waitFor();
    await page.emulateMedia({reducedMotion: "reduce"});
    await page.waitForFunction(() => [...document.querySelectorAll('.home-font, .home-title .vfc-word')].every(el => getComputedStyle(el).transform === 'none' && getComputedStyle(el).clipPath === 'none'));
    await page.emulateMedia({forcedColors: "active"});
    assert.equal(await page.getByRole("heading", {level: 1}).innerText().then(text => text.includes("Монгол кирилл фонт.")), true);
    await page.getByRole("navigation", {name: "Үндсэн цэс", exact: true}).getByRole("link", {name: "Турших", exact: true}).click();
    await page.locator(".option-wheel").waitFor();
    assert.equal(await page.locator(".home-page, .pin-spacer, #smooth-wrapper").count(), 0);
    await page.locator("#ug").fill("Хэвээр");
    await page.reload();await page.locator("#ug").waitFor();assert.equal(await page.locator("#ug").inputValue(), "Хэвээр");
    assert.deepEqual(errors, []);
  } finally {await page.close();}
});

for (const width of [390, 320]) test(`phone font browsing keeps text, controls and reduced motion at ${width}px`, async () => {
  const page = await browser.newPage({viewport: {width, height: 844}, reducedMotion: "reduce"});
  try {
    await page.goto(`${ORIGIN}/?ug=Урлал`);await page.locator(".phone-feed-name").waitFor();
    const original = await page.locator(".phone-feed-name").innerText();
    await page.getByRole("button", {name: "Дараагийн фонт", exact: true}).click();
    assert.notEqual(await page.locator(".phone-feed-name").innerText(), original);
    assert.equal(await page.getByRole("textbox", {name: "Өөрийн үгээ бич", exact: true}).inputValue(), "Урлал");
    assert.equal(await page.locator(".phone-feed-specimen").evaluate(el => getComputedStyle(el).animationName), "none");
    assert.equal(await page.getByRole("slider", {name: "Сорьцын хэмжээ", exact: true}).isVisible(), true);
    assert.equal(await page.getByRole("slider", {name: "Сорьцын үсгийн зай", exact: true}).isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  } finally {await page.close();}
});

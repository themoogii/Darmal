import {after, before, test} from "node:test";
import assert from "node:assert/strict";
import {randomBytes, createHash, randomUUID} from "node:crypto";
import {chromium, type Browser} from "playwright";
import {db} from "../src/server/db";
import {googleFontBytes} from "../src/server/font-inspection";
import {fileMetadata} from "../src/server/admin-catalogue-data";
import {importFamily} from "../src/server/bulk-font-data";
import {readStoredFont, removeStoredFont} from "../src/server/font-upload";
const ORIGIN = "https://aaf7cf17.dev.sea.maestroliving.app";
let browser: Browser, token: string;
let userId: number;
let fixture: {name: string; mimeType: string; buffer: Buffer}[] = [];
let importedId: number | undefined;
before(async () => {
  browser = await chromium.launch();
  const [user] = await db()("users").insert({email: `bulk-browser-${randomUUID()}@example.com`, name: "Bulk browser test", password_hash: "unusable-fixture", role: "admin"}).returning("id");userId = Number(user.id);
  token = randomBytes(32).toString("base64url");
  await db()("sessions").insert({user_id: userId, token_hash: createHash("sha256").update(token).digest("hex"), expires_at: new Date(Date.now() + 600000)});
  for (const weight of [400, 700]) fixture.push({name: `PTSerif-${weight}.ttf`, mimeType: 'font/ttf', buffer: await googleFontBytes('PT Serif', weight)});
  const css = await (await fetch('https://fonts.googleapis.com/css2?family=PT+Serif:ital,wght@1,400')).text();
  const url = /url\((https:\/\/fonts.gstatic.com\/[^)]+)\)/.exec(css)?.[1];assert.ok(url);
  fixture.push({name: 'PTSerif-Italic.ttf', mimeType: 'font/ttf', buffer: Buffer.from(await (await fetch(url)).arrayBuffer())});
});
after(async () => {
  await browser?.close();
  if (importedId) {
    const font = await db()('fonts').where({id: importedId}).first();
    await db()('fonts').where({id: importedId}).delete();
    for (const face of font?.uploaded_faces ?? []) await removeStoredFont(face.path);
  }
  if (userId) await db()('users').where({id: userId}).delete();
  await db().destroy();
});
test('metadata reads actual static weights and italic style; failed storage rolls back every uploaded face', async () => {
  const regular = await fileMetadata(fixture[0]!.buffer), bold = await fileMetadata(fixture[1]!.buffer), italic = await fileMetadata(fixture[2]!.buffer);
  assert.equal(regular.familyName, 'PT Serif');assert.equal(bold.familyName, regular.familyName);assert.equal(italic.familyName, regular.familyName);
  assert.deepEqual(regular.weights, [400]);assert.deepEqual(bold.weights, [700]);assert.equal(italic.style, 'italic');
  await assert.rejects(importFamily(new FormData()), /Choose 1–40/);
  const oversized = new FormData();for (let i=0;i<41;i++) oversized.append('files',new File(['x'],'one.ttf'));
  await assert.rejects(importFamily(oversized), /Choose 1–40/);
  const variableCss = await (await fetch('https://fonts.googleapis.com/css2?family=Inter:wght@100..900', {headers: {'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'}})).text();
  const variableUrl = /url\((https:\/\/fonts.gstatic.com\/[^)]+)\)/.exec(variableCss)?.[1];assert.ok(variableUrl);
  const variable = await fileMetadata(Buffer.from(await (await fetch(variableUrl)).arrayBuffer()));
  assert.equal(variable.familyName, 'Inter');assert.ok(variable.weights.includes(100));assert.ok(variable.weights.includes(900));
  const existing = await db()('fonts').where({import_key: 'pt serif'}).first('id');
  assert.equal(existing, undefined, 'The fixture family must not already be imported; no existing data is modified.');
  const nativeFetch = globalThis.fetch;
  const environment = Object.fromEntries(['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','SUPABASE_STORAGE_BUCKET','FILES_URL','FILES_APP','FILES_KEY'].map(k => [k, process.env[k]]));
  let uploads = 0, deleted = 0;
  try {
    delete process.env.SUPABASE_URL;delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.FILES_URL='https://storage.example';process.env.FILES_APP='test';process.env.FILES_KEY='test-only';
    globalThis.fetch = async (_url, init) => {
      if (init?.method === 'POST') {uploads++;return uploads === 1 ? Response.json({path:'fixture/one.ttf'}) : Response.json({error:'failed'}, {status:500});}
      if (init?.method === 'DELETE') {deleted++;return Response.json({ok:true});}
      throw new Error('Unexpected request');
    };
    const form = new FormData();for (const f of fixture.slice(0,2)) form.append('files', new File([new Uint8Array(f.buffer)],f.name));
    await assert.rejects(importFamily(form), /could not be imported/);assert.equal(uploads,2);assert.equal(deleted,1);
    assert.equal(await db()('fonts').where({import_key:'pt serif'}).first('id'),undefined);
  } finally {
    globalThis.fetch=nativeFetch;
    for (const [k,v] of Object.entries(environment)) {if (v===undefined) delete process.env[k];else process.env[k]=v;}
  }
});
test('bulk review, duplicate/invalid files, draft import, publish, real face rendering and retry', async () => {
  const context = await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  await context.addCookies([{name:'session',value:token,url:ORIGIN,httpOnly:true,secure:true}]);
  const page = await context.newPage();const errors: string[]=[];page.on('pageerror',e=>errors.push(e.message));
  try {
    await page.goto(`${ORIGIN}/admin?tab=catalogue&bulk=on`);await page.getByRole('heading',{name:'Bulk font upload',exact:true}).waitFor();
    await page.getByLabel('Bulk font files',{exact:true}).setInputFiles([...fixture, {...fixture[0]!,name:'Duplicate.ttf'}, {name:'Broken.ttf',mimeType:'font/ttf',buffer:Buffer.from('not a font')}]);
    await page.getByText('Detection complete.',{exact:false}).waitFor();
    assert.equal(await page.locator('.bulk-file input:checked').count(),3);
    assert.equal(await page.locator('.bulk-file').count(),5);
    await page.getByRole('button',{name:'Import selected families',exact:true}).click();
    await page.getByRole('button',{name:'Review PT Serif',exact:true}).waitFor();
    const draft = await db()('fonts').where({import_key:'pt serif'}).first();assert.ok(draft);importedId=Number(draft.id);
    assert.equal(draft.published,false);assert.deepEqual(draft.weights,[400,700]);assert.equal(draft.uploaded_faces.length,3);
    for (let i=0;i<3;i++) assert.deepEqual(await readStoredFont(draft.uploaded_faces[i].path),fixture[i]!.buffer);
    await page.getByRole('button',{name:'Review PT Serif',exact:true}).click();
    await page.getByLabel('Лицензийн нэр',{exact:true}).fill('SIL Open Font License 1.1');
    await page.getByRole('button',{name:'Нийтлэх',exact:true}).click();await page.getByRole('button',{name:'Хадгалах',exact:true}).click();
    await page.getByText('Фонтын мэдээлэл хадгалагдлаа.',{exact:true}).waitFor();
    const published = await db()('fonts').where({id:importedId}).first();assert.deepEqual(published.weights,[400,700]);assert.equal(published.uploaded_faces.length,3);
    await page.goto(`${ORIGIN}/font/${published.slug}`);await page.locator('.wrow').nth(2).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const faces=await page.evaluate(id=>Array.from(document.fonts).filter(f=>f.family===`Darmal-${id}`).map(f=>({weight:f.weight,style:f.style,status:f.status})),importedId);
    assert.equal(faces.length,3);assert.ok(faces.every(f=>f.status==='loaded'));assert.ok(faces.some(f=>f.weight==='700'&&f.style==='normal'));assert.ok(faces.some(f=>f.weight==='400'&&f.style==='italic'));
    const form=new FormData();for (const f of fixture) form.append('files',new File([new Uint8Array(f.buffer)],f.name));
    assert.deepEqual(await importFamily(form),{id:importedId,existing:true});
    for (const width of [390,320]) {
      await page.setViewportSize({width,height:1000});await page.goto(`${ORIGIN}/admin?tab=catalogue&bulk=on`);
      await page.getByRole('heading',{name:'Bulk font upload',exact:true}).waitFor();
      await page.getByLabel('Bulk font files',{exact:true}).setInputFiles([fixture[0]!]);await page.getByText('Detection complete.',{exact:false}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    }
    assert.deepEqual(errors,[]);
  } finally {await context.close();}
});

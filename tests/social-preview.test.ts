import {test} from "node:test";
import assert from "node:assert/strict";
import {previewFontSlug, previewTags, socialPreview} from "../src/lib/social-preview";
import {enrichPreviewResponse, withPreviewHead} from "../src/server/social-preview";

const origin = "https://darmal.example";
test("mobile discovery links retain their selected family, text, size and spacing", () => {
  const preview = socialPreview(new URL("/?font=inter&ug=Монгол&size=96&tracking=0.12&cmp=inter,pt-serif", origin));
  const shared = new URL(preview.url);
  assert.equal(shared.searchParams.get("font"), "inter");
  assert.equal(shared.searchParams.get("ug"), "Монгол");
  assert.equal(shared.searchParams.get("size"), "96");
  assert.equal(shared.searchParams.get("tracking"), "0.12");
  assert.equal(shared.searchParams.get("cmp"), "inter,pt-serif");
});
test("shared URLs retain comparison and editor context while omitting unrelated parameters", () => {
  const url = new URL('/compare?f=inter,roboto&ug=Өгөөж&lang=mn&token=private&email=hidden#glyphs',origin);
  const preview = socialPreview(url);
  const canonical = new URL(preview.url);
  assert.equal(canonical.searchParams.get('f'),'inter,roboto');
  assert.equal(canonical.searchParams.get('ug'),'Өгөөж');
  assert.equal(canonical.searchParams.has('token'),false);
  assert.equal(canonical.searchParams.has('email'),false);
  assert.equal(canonical.hash,'');
  assert.equal(preview.image,origin+'/share-card.png');
  assert.equal(preview.indexable,true);
});

test("font previews use public credits and descriptions; unavailable or private locations are not indexed", () => {
  const font = {name:'Example Serif',description:'A public description.',designerName:'Designer',license:'SIL OFL'};
  const preview = socialPreview(new URL('/font/example-serif',origin),font);
  assert.equal(preview.title,'Example Serif — Дармал (Darmal)');
  assert.equal(preview.description,'A public description.');
  assert.equal(previewFontSlug('/font/example-serif'),'example-serif');
  assert.equal(previewFontSlug('/font/../../admin'),undefined);
  for(const path of ['/admin','/login','/font/not-published','/missing']) {
    const privatePreview = socialPreview(new URL(path,origin),null);
    assert.equal(privatePreview.indexable,false);
    assert.deepEqual(previewTags(privatePreview),[{name:'robots',content:'noindex, nofollow'}]);
  }
});

test("initial HTML metadata is escaped, unique and does not change the application shell", () => {
  const preview = socialPreview(new URL('/font/test',origin),{name:'A "font" <script>',description:'</head><script>alert(1)</script>',license:'',designerName:''});
  const original = '<html><head><title>Old</title><meta property="og:title" content="Old"/><meta name="description" content="Old"/><link rel="icon" href="/favicon.svg"/></head><body><script src="/app.js"></script></body></html>';
  const output = withPreviewHead(withPreviewHead(original,preview),preview);
  assert.equal((output.match(/property="og:title"/g)??[]).length,1);
  assert.equal((output.match(/<title>/g)??[]).length,1);
  assert.ok(output.includes('&lt;script&gt;'));
  assert.ok(!output.includes('<script>alert(1)'));
  assert.ok(output.includes('<link rel="icon" href="/favicon.svg"/>'));
  assert.ok(output.endsWith('<body><script src="/app.js"></script></body></html>'));
  assert.ok(output.includes('name="twitter:card" content="summary_large_image"'));
});

test("non-page responses and redirects are untouched", async () => {
  const api = new Response('{"ok":true}',{headers:{'content-type':'application/json'}});
  assert.equal(await enrichPreviewResponse(new Request(origin),api),api);
  const redirect = Response.redirect(origin,302);
  assert.equal(await enrichPreviewResponse(new Request(origin),redirect),redirect);
});

test("proxy headers preserve the public origin for absolute sharing assets", async () => {
  const request = new Request('http://placeholder.example/fonts',{headers:{'x-forwarded-host':'darmal.example','x-forwarded-proto':'https'}});
  const response = await enrichPreviewResponse(request,new Response('<html><head></head><body></body></html>',{headers:{'content-type':'text/html'}}));
  const html = await response.text();
  assert.ok(html.includes('content="https://darmal.example/share-card.png"'));
  assert.ok(html.includes('href="https://darmal.example/fonts"'));
});

import assert from "node:assert/strict";
import {test, type TestContext} from "node:test";
import {createVerifySession, getVerifyStatus, normalizeVerifyPhone, verifyAvailable} from "../src/server/verify-client";

const future = () => new Date(Date.now() + 300_000).toISOString();
function setup(t: TestContext, fetcher: typeof fetch) {
  const previous = process.env.API_KEY;
  const nativeFetch = globalThis.fetch;
  process.env.API_KEY = "test-only-verify-key";
  globalThis.fetch = fetcher;
  t.after(() => {
    globalThis.fetch = nativeFetch;
    if (previous === undefined) delete process.env.API_KEY;
    else process.env.API_KEY = previous;
  });
}

test("Mongolian phone numbers normalize prefixes and reject invalid input", () => {
  for (const value of ["99112233", "+976 9911 2233", "0097699112233", "97699112233", "099112233"])
    assert.equal(normalizeVerifyPhone(value), "99112233");
  for (const value of ["", "9911223", "991122334", "+199112233", "99xxxxxx", "12345678"])
    assert.throws(() => normalizeVerifyPhone(value), /8-digit/);
});

test("session creation keeps credentials server-side and validates SMS destinations", async (t) => {
  setup(t, async (url, init) => {
    assert.equal(String(url), "https://api.verify.mn/sessions");
    assert.equal(init?.method, "POST");
    assert.equal(init?.redirect, "error");
    assert.equal(init?.cache, "no-store");
    assert.ok(init?.signal);
    assert.deepEqual(init?.headers, {Authorization: "Bearer test-only-verify-key", "Content-Type": "application/json"});
    const body = JSON.parse(String(init?.body));
    assert.deepEqual(Object.keys(body).sort(), ["phone", "text"]);
    assert.equal(body.phone, "99112233");
    assert.match(body.text, /^[BCDFGHJKLMNPQRSTVWXZ23456789]{6}$/);
    return Response.json({sessionId: "own-session", ...body, shortcode: "144773",
      displayInstruction: "Send the code.", expiresAt: future(), smsUri: "javascript:bad()",
      apiKey: "should-not-leak"}, {status: 201});
  });
  const result = await createVerifySession("+976 99112233");
  assert.equal(result.smsUri, `sms:144773?body=${result.text}`);
  assert.equal("apiKey" in result, false);
});

test("a collision generates a fresh code and retries at most three times", async (t) => {
  const texts: string[] = [];
  setup(t, async (_url, init) => {
    texts.push(JSON.parse(String(init?.body)).text);
    return Response.json({code: "Conflict"}, {status: 409});
  });
  await assert.rejects(createVerifySession("99112233"), /temporarily unavailable/);
  assert.equal(texts.length, 3);
  assert.equal(new Set(texts).size, 3);
});

test("provider configuration conflicts are not retried and details stay private", async (t) => {
  let calls = 0;
  setup(t, async () => {
    calls++;
    return Response.json({code: "SHORTCODE_NOT_LIVE", message: "private provider detail"}, {status: 409});
  });
  await assert.rejects(createVerifySession("99112233"), /temporarily unavailable/);
  assert.equal(calls, 1);
});

test("missing configuration never makes a request", async (t) => {
  setup(t, async () => { throw new Error("must not call"); });
  delete process.env.API_KEY;
  assert.equal(verifyAvailable(), false);
  await assert.rejects(createVerifySession("99112233"), /not available yet/);
});

test("untrusted, expired, and mismatched provider responses are rejected", async (t) => {
  setup(t, async () => { throw new Error("replace below"); });
  for (const override of [{phone: "88112233"}, {text: "DIFFERENT"}, {shortcode: "x:evil"},
    {sessionId: "../other"}, {expiresAt: new Date(0).toISOString()}]) {
    globalThis.fetch = async (_url, init) => Response.json({sessionId: "session-1",
      ...JSON.parse(String(init?.body)), shortcode: "144773", displayInstruction: "Send SMS",
      expiresAt: future(), ...override});
    await assert.rejects(createVerifySession("99112233"), /temporarily unavailable/);
  }
});

test("status checks require the requested session and never send the API key", async (t) => {
  setup(t, async (url, init) => {
    assert.equal(String(url), "https://api.verify.mn/sessions/session-1");
    assert.equal(init?.headers, undefined);
    return Response.json({sessionId: "session-1", sessionStatus: "VERIFIED",
      verifiedAt: new Date().toISOString(), expiresAt: future()});
  });
  assert.equal((await getVerifyStatus("session-1")).sessionStatus, "VERIFIED");
  for (const override of [{sessionId: "other"}, {sessionStatus: "UNKNOWN"}, {verifiedAt: null}]) {
    globalThis.fetch = async () => Response.json({sessionId: "session-1", sessionStatus: "VERIFIED",
      verifiedAt: new Date().toISOString(), expiresAt: future(), ...override});
    await assert.rejects(getVerifyStatus("session-1"), /temporarily unavailable/);
  }
});

test("network, rate-limit, and malformed responses produce safe errors", async (t) => {
  setup(t, async () => { throw new Error("contains private credentials"); });
  await assert.rejects(createVerifySession("99112233"), /temporarily unavailable/);
  globalThis.fetch = async () => new Response("private message", {status: 429});
  await assert.rejects(createVerifySession("99112233"), /Too many/);
  globalThis.fetch = async () => new Response("not JSON", {status: 201});
  await assert.rejects(createVerifySession("99112233"), /temporarily unavailable/);
});

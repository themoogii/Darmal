import {test} from "node:test";
import assert from "node:assert/strict";
import {TRY_TEXT_LIMIT, tryText, tryTextLayout} from "../src/lib/try-text";

test("free text keeps long content and line breaks, including the active text in old layout links", () => {
  const text = "Хэрэглэгч өөрөө юу хүссэнээ бичнэ.\n\n0123456789 · ₮ № « »";
  assert.equal(tryText({}, text), text);
  assert.equal(tryText({sample: "paragraph", body: text}, "Хуучин үг"), text);
  assert.equal(tryText({}, "Ө".repeat(2000)).length, TRY_TEXT_LIMIT);
  assert.equal(tryText({}, ""), "");
  assert.equal(tryTextLayout("Өгөөж"), "word");
  assert.equal(tryTextLayout("Нэг\nХоёр"), "headline");
  assert.equal(tryTextLayout(text.repeat(5)), "paragraph");
});

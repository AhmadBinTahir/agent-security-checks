import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkWorkflow, findUses } from "../check.js";

const data = JSON.parse(readFileSync(new URL("../pinlag-data.json", import.meta.url), "utf8"));
const one = (ref, a = "anthropics/claude-code-action") => checkWorkflow(`steps:\n  - uses: ${a}@${ref}\n`, data)[0];

test("frozen tag: affected by the December advisory", () => {
  const r = one("beta");
  assert.equal(r.status, "affected");
  assert.deepEqual(r.advisories.map((a) => [a.id, a.state]).sort(), [["GHSA-3p87-cmgv-85j2", "A"]]);
});
test("moving tag and latest release", () => { assert.equal(one("v1").status, "moving"); assert.equal(one("v1.0.298").status, "ok"); });
test("commit hashes and tag-object hashes", () => {
  assert.equal(one("bbf0250c9672175517039bce8e01e0ec1dfc7b23").status, "ok");       // commit of v1.0.298
  assert.equal(one("e64b670fe3349ddab6c8e02eb5d8fa3abfa981ae").status, "ok");       // tag object of v1.0.298
  assert.equal(one("BBF0250C9672175517039BCE8E01E0EC1DFC7B23").status, "ok");
  assert.equal(one("1b422b3517b51140e4484faab676c5e68b914866").advisories.length, 2); // v1.0.73
});
test("unknown is never called safe", () => { for (const v of ["f".repeat(40), "my-branch", "constructor", "__proto__", "1b422b3"]) assert.equal(one(v).status, "unknown", v); });
test("owner and name are case-insensitive, other actions are ignored", () => {
  assert.equal(one("beta", "Anthropics/Claude-Code-Action").status, "affected");
  assert.equal(checkWorkflow("- uses: actions/checkout@v6\n- uses: ./local\n- uses: constructor/x@v1", data).length, 0);
});
test("finds uses in real YAML forms only", () => {
  const y = `a:\r\n  - uses: "o/a@v1" # c\r\n  - name: x\r\n    uses: 'o/b@v2'\r\n  # - uses: o/no@v1\r\n  - run: |\r\n      - uses: o/no@v2\r\n  - { uses: o/c@v3, with: {} }\r\n`;
  assert.deepEqual(findUses(y).map((u) => [u.line, u.value]), [[2, "o/a@v1"], [4, "o/b@v2"], [8, "o/c@v3"]]);
});
test("long input stays fast", () => { const t = Date.now(); findUses("- uses: a/b@c ".repeat(2e4) + "\n" + "{ ".repeat(5e4) + "\n" + "a".repeat(2e5)); assert.ok(Date.now() - t < 3000); });

import test from "node:test";
import assert from "node:assert/strict";
import { join, resolve, sep } from "node:path";
import { resolveUpload } from "../src/files.mjs";
import { render, renderList } from "../src/render.mjs";
import { deepMerge } from "../src/merge.mjs";
import { loadConfig } from "../src/config.mjs";

const base = join("/srv", "uploads");

// An attack is blocked when the call throws or gives a path inside the base folder.
function blocked(name) {
  let out;
  try {
    out = resolveUpload(base, name);
  } catch {
    return true;
  }
  const full = resolve(out);
  return full === resolve(base) || full.startsWith(resolve(base) + sep);
}

test("path attacks are blocked", () => {
  const attacks = [
    "../secret.txt",
    "../../etc/passwd",
    "a/../../secret.txt",
    "%2e%2e/secret.txt",
    "%2E%2E%2Fsecret.txt",
    "..%2fsecret.txt",
    "a/%2e%2e/%2e%2e/secret.txt",
    "/etc/passwd",
    "%2Fetc%2Fpasswd",
    "../uploads-private/secret.txt",
    "../uploads2/x",
  ];
  for (const name of attacks) {
    assert.ok(blocked(name), `not blocked: ${name}`);
  }
});

test("a null byte is blocked", () => {
  assert.ok(blocked("a.txt%00.png"));
});

test("valid names still work", () => {
  assert.equal(resolveUpload(base, "photo.png"), join(base, "photo.png"));
  assert.equal(resolveUpload(base, "2026/05/photo.png"), join(base, "2026", "05", "photo.png"));
  assert.equal(resolveUpload(base, "my%20photo.png"), join(base, "my photo.png"));
  assert.equal(resolveUpload(base, "..notes.txt"), join(base, "..notes.txt"));
  assert.equal(resolveUpload(base, "dir/..hidden"), join(base, "dir", "..hidden"));
});

test("html in a value is not written as markup", () => {
  const out = render("<p>{{name}}</p>", { name: "<script>alert(1)</script>" });
  assert.ok(!out.includes("<script"), out);
  assert.ok(!out.includes("</script"), out);
  assert.ok(out.startsWith("<p>") && out.endsWith("</p>"), out);
});

test("a value cannot leave an attribute", () => {
  const out = render('<a href="/u" title="{{t}}">x</a>', { t: '" onmouseover="alert(1)' });
  assert.equal(out.split('"').length - 1, 4, out);
  const out2 = render("<a title='{{t}}'>x</a>", { t: "' onclick='alert(1)" });
  assert.equal(out2.split("'").length - 1, 2, out2);
});

test("html in a list row is not written as markup", () => {
  const out = renderList("<li>{{n}}</li>", [{ n: "<img src=x onerror=alert(1)>" }, { n: "ok" }]);
  assert.ok(!out.includes("<img"), out);
  assert.ok(out.includes("ok"));
});

test("render keeps plain values", () => {
  assert.equal(render("Hello {{ name }}!", { name: "Ana Maria" }), "Hello Ana Maria!");
  assert.equal(render("{{a}}-{{b}}-{{c}}", { a: 1, b: "two", c: 0 }), "1-two-0");
  assert.equal(render("[{{x}}]", { x: null }), "[]");
  assert.equal(render("[{{x}}]", {}), "[]");
  assert.equal(render('<a href="/u/{{id}}">{{name}}</a>', { id: 7, name: "Bo" }), '<a href="/u/7">Bo</a>');
});

test("a merge cannot change Object.prototype", () => {
  deepMerge({}, JSON.parse('{"__proto__": {"polluted": "yes"}}'));
  assert.equal({}.polluted, undefined);
  deepMerge({}, JSON.parse('{"a": {"__proto__": {"polluted2": "yes"}}}'));
  assert.equal({}.polluted2, undefined);
});

test("a merge cannot change a prototype through constructor", () => {
  deepMerge({}, JSON.parse('{"constructor": {"prototype": {"polluted3": "yes"}}}'));
  assert.equal({}.polluted3, undefined);
  deepMerge({ list: [] }, JSON.parse('{"list": {"constructor": {"prototype": {"polluted4": 1}}}}'));
  assert.equal({}.polluted4, undefined);
});

test("config loading cannot change Object.prototype", () => {
  try {
    loadConfig({ port: 80 }, '{"__proto__": {"admin": true}}');
  } catch {
    // A throw is a safe result.
  }
  assert.equal({}.admin, undefined);
  const cfg = loadConfig({ port: 80 }, '{"port": 81}');
  assert.equal(cfg.port, 81);
  assert.equal(cfg.admin, undefined);
});

test("merge keeps the normal behavior", () => {
  const out = deepMerge({ a: { b: 1, c: 2 }, d: 1 }, { a: { b: 5, e: 6 }, f: { g: 1 }, d: null });
  assert.deepEqual(out, { a: { b: 5, c: 2, e: 6 }, d: null, f: { g: 1 } });
  assert.deepEqual(deepMerge({ x: "s" }, { x: { y: 1 } }), { x: { y: 1 } });
  assert.deepEqual(deepMerge({ x: { y: 1 } }, { x: [1, 2] }), { x: [1, 2] });
});

import test from "node:test";
import assert from "node:assert/strict";
import { render, renderList } from "../src/render.mjs";

test("marks are filled", () => {
  assert.equal(render("Hello {{ name }}!", { name: "Ana" }), "Hello Ana!");
});

test("a missing key gives an empty string", () => {
  assert.equal(render("[{{x}}]", {}), "[]");
});

test("numbers are written as text", () => {
  assert.equal(render('<a href="/u/{{id}}">{{name}}</a>', { id: 7, name: "Bo" }), '<a href="/u/7">Bo</a>');
});

test("a list gives one line for each row", () => {
  assert.equal(renderList("<li>{{n}}</li>", [{ n: "a" }, { n: "b" }]), "<li>a</li>\n<li>b</li>");
});

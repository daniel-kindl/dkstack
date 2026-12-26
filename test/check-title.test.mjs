import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { checkTitle, titleWarnings } from "../scripts/check-title.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(repoRoot, "scripts", "check-title.mjs");

test("conventional commit titles pass", () => {
  for (const title of [
    "feat: add user login",
    "fix(skills): use the SKILL.md folder layout",
    "fix(skills): use the SKILL.md folder layout (#18)",
    "docs(security): extend the secrets rule to chat",
    "ci: add the validate workflow",
    "ci: bump actions/checkout from 7.0.1 to 7.1.0",
    "feat(api)!: remove the v0 endpoints",
    "refactor!: drop Node 18",
    "chore(deps-dev): update a tool",
    "build: pin Node",
    "perf: cache the parse result",
    "revert: feat: add user login",
    "style: format the scripts",
    "test: cover the 64 character name",
  ]) {
    assert.deepEqual(checkTitle(title), [], title);
  }
});

test("titles that are not conventional commits fail with the reason", () => {
  const cases = {
    "update stuff": "the title must start with a type, as in \"fix: ...\"",
    wip: "the title must start with a type, as in \"fix: ...\"",
    "Fix: crash on empty input": "the title must start with a type, as in \"fix: ...\"",
    "feature: add login": "the type is not allowed. Use one of: feat, fix, docs, refactor, test, chore, build, ci, perf, style, revert",
    "fix crash": "the title must start with a type, as in \"fix: ...\"",
    "fix:crash": "put one space after the colon, then a description",
    "fix: ": "put one space after the colon, then a description",
    "fix:  crash": "put one space after the colon, then a description",
    "fix(): crash": "the scope must use only a-z, 0-9 and single hyphens",
    "fix(Skills): crash": "the scope must use only a-z, 0-9 and single hyphens",
    "fix(a b): crash": "the scope must use only a-z, 0-9 and single hyphens",
    "": "the title is empty",
    "   ": "the title is empty",
  };
  for (const [title, reason] of Object.entries(cases)) {
    assert.deepEqual(checkTitle(title), [reason], JSON.stringify(title));
  }
});

test("a title with a line break or trailing space fails", () => {
  assert.deepEqual(checkTitle("fix: a\nb"), ["the title must be one line"]);
  assert.deepEqual(checkTitle("fix: crash "), ["the title must not end with a space"]);
});

test("a title with an em dash or an en dash fails", () => {
  assert.deepEqual(checkTitle("fix: a \u2014 b"), [
    "the title must not have an em dash (U+2014). Use a comma or a new sentence",
  ]);
  assert.deepEqual(checkTitle("fix: a \u2013 b"), [
    "the title must not have an en dash (U+2013). Use a comma or a new sentence",
  ]);
  assert.deepEqual(checkTitle("fix: a - b"), []);
});

test("the CLI exits 1 for a bad title and 0 for a good title", () => {
  const failRun = spawnSync(process.execPath, [script, "update stuff"], { encoding: "utf8" });
  assert.equal(failRun.status, 1);
  assert.equal(
    failRun.stderr,
    'Title is not a conventional commit: the title must start with a type, as in "fix: ..."\n',
  );
  const passRun = spawnSync(process.execPath, [script, "ci: add the validate workflow"], {
    encoding: "utf8",
  });
  assert.equal(passRun.stderr, "");
  assert.equal(passRun.status, 0);
  assert.equal(passRun.stdout, 'Title is a conventional commit.\n');
});

test("the CLI fails when no title is given", () => {
  const run = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.equal(run.stderr, 'Title is not a conventional commit: the title is empty\n');
});

// Each title below has exactly the given number of code points.
const title80 = "fix: " + "a".repeat(75);
const title81 = "fix: " + "a".repeat(76);

test("a title of 80 characters passes and a title of 81 fails", () => {
  assert.equal([...title80].length, 80);
  assert.deepEqual(checkTitle(title80), []);
  assert.deepEqual(checkTitle(title81), [
    "the title must have 80 characters or fewer, without the (#NN) suffix",
  ]);
  // Dependabot titles fit. With the old limit of 50, each of these failed.
  assert.deepEqual(checkTitle("ci: bump actions/create-github-app-token from 3.4.0 to 3.5.0"), []);
  assert.deepEqual(checkTitle("ci: bump platformdirs from 4.14.10 to 4.16.0 in /.github"), []);
  assert.deepEqual(checkTitle("build: bump the website group in /website with 12 updates"), []);
});

test("the limit counts characters, not bytes or UTF-16 units", () => {
  const emoji = "fix: " + "a".repeat(74) + "\u{1F600}";
  const accent = "fix: " + "a".repeat(74) + "\u00e9";
  assert.equal([...emoji].length, 80);
  assert.ok(emoji.length > 80 && Buffer.byteLength(emoji) > 80);
  assert.ok(Buffer.byteLength(accent) > 80);
  assert.deepEqual(checkTitle(emoji), []);
  assert.deepEqual(checkTitle(accent), []);
});

test("the (#NN) squash suffix does not count toward the limit", () => {
  assert.deepEqual(checkTitle(title80 + " (#123)"), []);
  assert.deepEqual(checkTitle(title81 + " (#123)"), [
    "the title must have 80 characters or fewer, without the (#NN) suffix",
  ]);
});

test("a double ! fails and a single ! passes", () => {
  const reason = 'the title must start with a type, as in "fix: ..."';
  assert.deepEqual(checkTitle("feat!!: add login"), [reason]);
  assert.deepEqual(checkTitle("feat(x)!!: add login"), [reason]);
  assert.deepEqual(checkTitle("feat!: add login"), []);
  assert.deepEqual(checkTitle("feat(x)!: add login"), []);
});

test("a title with only the (#NN) suffix as description fails", () => {
  const reason = "put one space after the colon, then a description";
  for (const title of ["fix: (#12)", "fix:  (#12)", "feat(x)!: (#3)"]) {
    assert.deepEqual(checkTitle(title), [reason], title);
  }
  assert.deepEqual(checkTitle("fix: a (#12)"), []);
});

const MOOD_WARNING =
  'the description should start with a verb in imperative mood, as in "add", not "added", "adding" or "adds"';

test("a first word that ends in -ed, -ing or -s gives a warning", () => {
  for (const title of ["feat: added login", "fix(x): fixing the parser", "docs: updates the guide",
    "feat!: Removed the v0 endpoints", "feat: ADDS login", "fix: added login (#12)"]) {
    assert.deepEqual(titleWarnings(title), [MOOD_WARNING], title);
    assert.deepEqual(checkTitle(title), [], title);
  }
});

test("an imperative first word gives no warning", () => {
  for (const title of ["feat: add user login", "fix: pass the token", "fix: focus the input",
    "feat: embed the font", "fix: bring back the flag", "revert: feat: add user login",
    "fix: seed the data", "test: cover the 64 character name", "fix: 2fa codes", "fix: `npm` scripts"]) {
    assert.deepEqual(titleWarnings(title), [], title);
  }
});

test("a title that fails the check gives no warning", () => {
  for (const title of ["", "added login", "feat:added", "wip: added login"]) {
    assert.deepEqual(titleWarnings(title), [], JSON.stringify(title));
  }
});

test("the CLI prints the warning and keeps exit code 0", () => {
  const result = spawnSync(process.execPath, [script, "feat: added login"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, `title warning: ${MOOD_WARNING}\n`);
  const clean = spawnSync(process.execPath, [script, "feat: add login"], { encoding: "utf8" });
  assert.equal(clean.status, 0);
  assert.equal(clean.stderr, "");
});

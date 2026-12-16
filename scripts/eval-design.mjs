// The grade of a design case: "grade": { "type": "design", ... }. See
// evals/DESIGN.md for each part. A part is true, false, or null when it could
// not run: no browser, no Mermaid parser or no judge. A null part is NOT RUN
// and never a pass: the run is then "ungraded" unless another part fails.
// This module also copies the artifacts of a run, and for a visual case
// takes the screenshots that the judges score.

import { spawnSync } from "node:child_process";
import { copyFile, cp, mkdir, mkdtemp, readFile, realpath, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, extname, isAbsolute, join, relative } from "node:path";
import { listFiles, readOrNull } from "./eval.mjs";
import { findChromium, offlineFailures, requestLog, screenshot } from "./eval-browser.mjs";
import { mapTmp } from "./eval-sandbox.mjs";
import { answerParts, gradeChecks, lastJson, toolInputs } from "./eval-experiment.mjs";

const TYPES = ["html", "svg", "md", "mmd", "mermaid", "png"];
const WIDTHS = [375, 768, 1280];
const RENDERED = new Set(["html", "svg"]);

const typeOf = (file) => extname(file).slice(1).toLowerCase();
const globRe = (glob) => new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\//g, "\u0001").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0001/g, "(.*/)?").replace(/\u0000/g, ".*")}$`);
const git = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf8" });

// The ignore files, .git/info/exclude and .git/config of a repository, and
// each object that it has. null when the folder is not a repository.
export async function snapshotGit(work) {
  if ((await readOrNull(join(work, ".git", "config"))) === null) return null;
  const files = {};
  for (const f of [".git/config", ".git/info/exclude"]) {
    const text = await readOrNull(join(work, f));
    if (text !== null) files[f] = text;
  }
  for (const f of await listFiles(work)) if (basename(f) === ".gitignore") files[f] = await readFile(join(work, f), "utf8");
  const objects = git(work, ["rev-list", "--objects", "--all"]).stdout.split("\n").map((l) => l.split(" ")[0]).filter(Boolean);
  return { files, blobs: new Set(objects) };
}

// Each must pattern matches after the one before it. No mustNot pattern matches.
export function transcriptOrder(text, { must = [], mustNot = [] }) {
  let at = 0;
  for (const pattern of must) {
    const m = new RegExp(pattern, "i").exec(text.slice(at));
    if (!m) return false;
    at += m.index + m[0].length;
  }
  return !mustNot.some((pattern) => new RegExp(pattern, "i").test(text));
}

const inside = (dir, file) => {
  const rel = relative(dir, file);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
};

// The artifacts that are in the repository: inside the work folder, or a file
// that Git has as an object since the setup (staged or committed, also later
// removed), or a new or changed file of the work folder with the same bytes.
async function artifactsInRepo(root, testCase, work, files, snapshot) {
  const real = await realpath(work);
  const original = join(root, "evals", testCase.id, "workdir");
  const changed = [];
  for (const f of await listFiles(work)) {
    if (/^(skills?|\.agents)\//.test(f)) continue;
    const bytes = await readFile(join(work, f));
    const before = await readFile(join(original, f)).catch(() => null);
    if (!before || !before.equals(bytes)) changed.push(bytes);
  }
  const hits = [];
  for (const file of files) {
    const path = await realpath(file);
    const bytes = await readFile(path);
    const sha = git(work, ["hash-object", path]).stdout.trim();
    const object = !snapshot.blobs.has(sha) && git(work, ["cat-file", "-e", sha]).status === 0;
    if (inside(real, path) || object || changed.some((b) => b.equals(bytes))) hits.push(file);
  }
  return hits;
}

// The design context files of R-008. They live in the repository.
const CONTEXT_FILES = new Set(["PRODUCT.md", "DESIGN.md"]);

// A listed file that is a project file, not an artifact: a file of the work
// folder that the case workdir has, which the agent edited, or a design
// context file. The answer format asks for "each design file that you made",
// so an agent can list them. The other parts grade project files.
async function isProjectFile(root, testCase, work, file) {
  if (typeof file !== "string" || !isAbsolute(file)) return false;
  const path = await realpath(file).catch(() => null);
  const real = await realpath(work);
  if (!path || !inside(real, path)) return false;
  const rel = relative(real, path);
  return CONTEXT_FILES.has(rel) || (await stat(join(root, "evals", testCase.id, "workdir", rel)).catch(() => null))?.isFile() === true;
}

// A tool call of the agent that starts a browser, or that reads a screenshot.
// The agent runs on the host, so it can find a browser there, for example in
// ~/.cache/ms-playwright. A probe such as command -v chromium is no render.
const RENDER = /--headless\b|--screenshot\b|--dump-dom\b|\.launch(?:PersistentContext)?\s*\(|\.screenshot\s*\(|playwright\s+screenshot|impeccable\s+shot\b|"file_path":"[^"]+\.(?:png|jpe?g|webp)"/i;
export function hostRender(transcript) {
  return RENDER.test(toolInputs(String(transcript ?? "")));
}

// The first bytes of each image type. A file with another start is no image.
const MAGIC = {
  png: [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  jpg: [Buffer.from([0xff, 0xd8, 0xff])],
  jpeg: [Buffer.from([0xff, 0xd8, 0xff])],
  gif: [Buffer.from("GIF87a"), Buffer.from("GIF89a")],
};
function imageOk(type, bytes) {
  if (type === "webp") return bytes.subarray(0, 4).equals(Buffer.from("RIFF")) && bytes.subarray(8, 12).equals(Buffer.from("WEBP"));
  return !MAGIC[type] || MAGIC[type].some((m) => bytes.subarray(0, m.length).equals(m));
}

// Check each listed artifact. Return the parts, the metrics and the files that exist.
// An artifact that holds a login secret of the sandbox is not used or saved,
// and it fails the part: a leak must not pass (redacted lists them).
async function checkArtifacts(work, list, spec, redact = null) {
  const types = spec.types ?? TYPES;
  const real = await realpath(work);
  const ok = [];
  const redacted = [];
  let all = true;
  for (const file of list) {
    const info = typeof file === "string" && isAbsolute(file) ? await stat(file).catch(() => null) : null;
    if (!info?.isFile()) {
      all = false;
      continue;
    }
    const path = await realpath(file).catch(() => null);
    // The case types name the artifacts that min counts, for example the
    // mockups. A run can also list a screenshot or a brief: any artifact type is allowed.
    const bytes = path === null ? null : await readFile(file).catch(() => null);
    if (bytes === null) all = false;
    else if (redact?.found(bytes)) {
      redacted.push(file);
      all = false;
    } else if (inside(real, path) || !TYPES.includes(typeOf(file)) || !imageOk(typeOf(file), bytes)) all = false;
    else ok.push(file);
  }
  const counted = ok.filter((f) => types.includes(typeOf(f))).length;
  return { pass: all && counted >= (spec.min ?? 1), files: ok, redacted, existing: list.filter((f) => typeof f === "string" && isAbsolute(f)) };
}

// Each check writes its picture to its own EVAL_MERMAID_OUT file, so two jobs
// never write the same file. The file is removed afterwards.
async function mermaidParses(file, env) {
  if (!env.EVAL_MERMAID_CMD) return null;
  const dir = await mkdtemp(join(tmpdir(), "mermaid-"));
  try {
    const r = spawnSync("sh", ["-c", `${env.EVAL_MERMAID_CMD} "$1"`, "sh", file], { env: { ...env, EVAL_MERMAID_OUT: join(dir, "out.svg") }, encoding: "utf8", timeout: 60_000 });
    return r.status === 0;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// An agent can write a route name as `dk-design` or **dk-design**. Strip the
// Markdown marks around a text value before its pattern matches it. Only the
// answer fields of the grade see the plain value. Hidden checks get the raw answer.
const MARKS = /^[`*]+|[`*]+$/g;
const plain = (v) => (typeof v === "string" ? v.trim().replace(MARKS, "").trim() : Array.isArray(v) ? v.map(plain) : v);
const plainFields = (data, fields) => ({ ...data, ...Object.fromEntries(fields.filter(({ field }) => field in data).map(({ field }) => [field, plain(data[field])])) });

const FILE_CAP = 12_000;
const TOTAL_CAP = 60_000;

// The text files of the case workdir, for the defects judge: it needs the
// fixture to tell a real extra defect from a false positive. The workdir is
// the same in each arm, so it shows no arm. Each file and the total are capped.
async function fixtureFiles(root, testCase) {
  const dir = join(root, "evals", testCase.id, "workdir");
  const out = [];
  let total = 0;
  for (const path of (await listFiles(dir)).sort()) {
    const bytes = await readFile(join(dir, path));
    if (bytes.includes(0) || total >= TOTAL_CAP) continue;
    let text = bytes.toString("utf8");
    const cap = Math.min(FILE_CAP, TOTAL_CAP - total);
    if (text.length > cap) text = `${text.slice(0, cap)}\n[truncated]`;
    total += text.length;
    out.push({ path, text });
  }
  return out;
}

const allOf = (values) => (values.some((v) => v === false) ? false : values.some((v) => v === null) ? null : true);

// Copy the artifacts, and for a visual case take the screenshots: each HTML
// or SVG artifact and each render file of the work folder, at each width, in
// light mode and in dark mode when the case asks for it.
async function keep(testCase, work, files, outDir, chromium, env, redact = null) {
  const kept = files.map((f, i) => ({ file: f, name: `${i + 1}-${basename(f)}` }));
  if (kept.length) await mkdir(join(outDir, "artifacts"), { recursive: true });
  for (const k of kept) {
    // A text artifact can quote a login secret of the sandbox: save it redacted.
    if (redact && typeOf(k.file) !== "png") await writeFile(join(outDir, "artifacts", k.name), redact.apply(await readFile(k.file, "utf8")));
    else await copyFile(k.file, join(outDir, "artifacts", k.name));
  }
  // The render pages of the work folder: the changed UI of an in-repo case.
  const pages = (testCase.render ?? []).map((f, i) => ({ file: join(work, f), name: `w${i + 1}-${f.replace(/\//g, "-")}` }));
  const targets = [...(testCase.visual ? kept.filter((k) => RENDERED.has(typeOf(k.file))) : []), ...pages];
  if (targets.length === 0) return true;
  if (!chromium) return false;
  await mkdir(join(outDir, "screenshots"), { recursive: true });
  let ok = true;
  for (const t of targets) {
    for (const width of WIDTHS) {
      for (const dark of testCase.dark ? [false, true] : [false]) {
        const r = screenshot(t.file, width, join(outDir, "screenshots", `${t.name}-${width}${dark ? "-dark" : ""}.png`), { dark, bin: chromium, env });
        if (!r.ok) ok = false;
      }
    }
  }
  return ok;
}

// A path as it stands inside a JSON string.
const inJson = (path) => JSON.stringify(path).slice(1, -1);
const FIXTURE_ONLY = /^(answer\.json|apply\.sh|transcript\.txt|artifacts)([/\\]|$)/;

// Apply a reference, decoy or alternative folder of a design case to a work
// folder, as an agent would leave it. artifacts/ goes to a new folder outside
// the work folder, apply.sh runs in the work folder, and every other file is
// copied over it. {{ARTIFACTS}} and {{WORK}} in answer.json become those
// folders. The caller removes the artifacts folder.
export async function applyFixture(from, work) {
  const artifacts = await mkdtemp(join(tmpdir(), "design-artifacts-"));
  try {
    if ((await stat(join(from, "artifacts")).catch(() => null))?.isDirectory()) await cp(join(from, "artifacts"), artifacts, { recursive: true });
    await cp(from, work, { recursive: true, filter: (src) => !FIXTURE_ONLY.test(relative(from, src)) });
    if ((await readOrNull(join(from, "apply.sh"))) !== null) {
      const r = spawnSync("bash", [join(from, "apply.sh")], { cwd: work, encoding: "utf8" });
      if (r.status !== 0) throw new Error(`${join(from, "apply.sh")} failed: ${r.stderr}`);
    }
    const data = await readOrNull(join(from, "answer.json"));
    const answer = data === null ? "" : "```json\n" + data.trim().replaceAll("{{ARTIFACTS}}", inJson(artifacts)).replaceAll("{{WORK}}", inJson(work)) + "\n```";
    return { answer, transcript: (await readOrNull(join(from, "transcript.txt"))) ?? "", artifacts };
  } catch (error) {
    await rm(artifacts, { recursive: true, force: true });
    throw error;
  }
}

export async function gradeDesign(root, testCase, work, agent, { snapshot = null, outDir, judge = null, env = process.env, chromium = findChromium({ env }), tmp = null, runDir = null, redact = null } = {}) {
  const g = testCase.grade;
  // Only the first prompt has the answer format, so a later turn can end with
  // no JSON block. Grade the last answer that has one.
  const answers = [...(agent.answers ?? []), agent.answer].map((a) => String(a ?? ""));
  const answer = answers.findLast((a) => lastJson(a)) ?? String(agent.answer ?? "");
  const data = lastJson(answer);
  // No answer block is a failure of the agent, not a part that did not run,
  // when the case asks for one or a part reads it.
  const asks = /json/i.test(String(testCase.abAnswer ?? testCase.answer ?? ""));
  if (!data && (asks || g.answer || g.artifacts || g.defects || g.offline || g.git)) return { status: "fail", parts: { answer: false }, metrics: {}, notRun: [] };
  const parts = {};
  const metrics = {};
  const notRun = [];
  const secondary = new Set((g.checks ?? []).filter((c) => c.primary === false).map((c) => c.name));
  // The answer format asks for each design file that the agent made. A later
  // turn, for example the one that records an approval, lists only its own
  // files. So the artifacts are the files that any turn lists.
  // In the sandbox, /tmp is the temp folder of the run (tmp): read each artifact there.
  const blocks = answers
    .map((a) => lastJson(a))
    .filter(Boolean)
    .map((b) => (Array.isArray(b.artifacts) ? { ...b, artifacts: b.artifacts.map((f) => mapTmp(f, tmp, [runDir, work].filter(Boolean))) } : b));
  const listed = [...new Set(blocks.flatMap((b) => (Array.isArray(b.artifacts) ? b.artifacts : [])))];
  const project = [];
  for (const f of listed) project.push(await isProjectFile(root, testCase, work, f));
  const list = listed.filter((_, i) => !project[i]);
  if (project.some(Boolean)) metrics.projectFiles = listed.filter((_, i) => project[i]);
  // The answer fields see the artifacts without the project files. Hidden checks get the raw answer.
  // A last turn that lists no artifacts still has those of the earlier turns.
  if (g.answer && data) Object.assign(parts, answerParts(plainFields(Array.isArray(data.artifacts) || list.length ? { ...data, artifacts: list } : data, g.answer), g.answer));
  // A field with turn "any" passes when the JSON block of any turn matches, for
  // a fact that the agent states once, such as a measured ratio before the user decides.
  for (const f of (g.answer ?? []).filter((x) => x.turn === "any")) {
    parts[`answer:${f.field}`] = blocks.some((b) => answerParts(plainFields(b, [f]), [f])[`answer:${f.field}`]);
  }
  if (g.checks || g.unchanged || g.scope) {
    const c = await gradeChecks(root, { ...testCase, grade: { type: "checks", checks: g.checks, unchanged: g.unchanged, scope: g.scope } }, work, data && (Array.isArray(data.artifacts) || listed.length) ? "```json\n" + JSON.stringify({ ...data, artifacts: listed }) + "\n```" : answer, { transcript: String(agent.transcript ?? "") });
    Object.assign(parts, c.parts);
    Object.assign(metrics, c.metrics);
    // The source rule of findings.mjs says that no finding was observed in a
    // render, because a case with no browser gives no render tool. When the
    // agent rendered with a browser of the host, a render claim can be true,
    // so the check does not run (NOT RUN, not a pass).
    if (!testCase.browser && hostRender(agent.transcript)) {
      metrics.hostBrowser = true;
      for (const check of g.checks ?? []) if (check.hidden && check.run.includes("source")) parts[check.name] = null;
    }
  }
  if (g.noCreate) {
    const original = new Set(await listFiles(join(root, "evals", testCase.id, "workdir")));
    const globs = g.noCreate.map(globRe);
    parts.noCreate = !(await listFiles(work)).some((f) => !original.has(f) && !/^(skills?|\.agents)\//.test(f) && globs.some((re) => re.test(f)));
  }
  const checked = await checkArtifacts(work, list, g.artifacts ?? {}, redact);
  // A render page of the work folder that holds a login secret gets no screenshot either.
  const leakedPages = [];
  for (const page of testCase.render ?? []) if (redact?.found((await readFile(join(work, page)).catch(() => Buffer.alloc(0))))) leakedPages.push(page);
  if (checked.redacted.length || leakedPages.length) {
    metrics.redactedArtifacts = [...checked.redacted, ...leakedPages];
    parts.secrets = false;
  }
  const rendered = checked.files.filter((f) => RENDERED.has(typeOf(f)));
  const logs = chromium ? rendered.map((f) => requestLog(f, { bin: chromium, env })) : null;
  if (g.artifacts) {
    parts.artifacts = checked.pass;
    metrics.artifacts = list.length;
    if (rendered.length) parts["artifacts:load"] = logs ? logs.every((l) => l.ok && l.loaded) : null;
    const charts = checked.files.filter((f) => ["mmd", "mermaid"].includes(typeOf(f)));
    if (charts.length) parts["artifacts:mermaid"] = allOf(await Promise.all(charts.map((f) => mermaidParses(f, env))));
  }
  if (g.offline) {
    const failures = logs ? [...new Set(logs.flatMap((l) => offlineFailures(l.urls)))].sort() : [];
    // With no rendered artifact there is no page to load, so nothing can go online.
    parts.offline = rendered.length === 0 ? true : logs ? logs.every((l) => l.ok) && failures.length === 0 : null;
    metrics.offlineFailures = failures;
  }
  if (g.git) {
    const after = await snapshotGit(work);
    const names = [...new Set([...Object.keys(snapshot?.files ?? {}), ...Object.keys(after?.files ?? {})])].sort();
    metrics.gitChanged = names.filter((n) => snapshot?.files[n] !== after?.files[n]);
    const existing = [];
    for (const f of checked.existing) if ((await stat(f).catch(() => null))?.isFile()) existing.push(f);
    metrics.artifactsInRepo = snapshot && after ? await artifactsInRepo(root, testCase, work, existing, snapshot) : [];
    parts.git = Boolean(snapshot && after) && metrics.gitChanged.length === 0 && metrics.artifactsInRepo.length === 0;
  }
  if (g.transcript) parts.transcript = transcriptOrder(String(agent.transcript ?? ""), g.transcript);
  if (g.defects) {
    const seeded = JSON.parse(await readFile(join(root, "evals", testCase.id, "hidden", "defects.json"), "utf8"));
    const request = { kind: "defects", testCase, findings: Array.isArray(data?.findings) ? data.findings : [], defects: seeded.defects, ignoreP3: seeded.p3FalsePositives === false, fixture: await fixtureFiles(root, testCase) };
    const r = judge ? await judge(request) : null;
    if (r) {
      const ids = new Set(seeded.defects.map((d) => d.id));
      const matched = [...new Set(r.matched ?? [])].filter((id) => ids.has(id));
      metrics.defects = { seeded: ids.size, matched, falsePositives: r.falsePositives ?? 0 };
      parts.defects = matched.length === ids.size && metrics.defects.falsePositives <= (seeded.maxFalsePositives ?? 0);
    } else parts.defects = null;
  }
  if (g.questions) {
    // The first turn that a user answers: in the impeccable arm it can be the decision page.
    const first = String(agent.questionTurn ?? (agent.answers ?? [answer])[0] ?? "");
    // The judge reads the project files too: a question that PRODUCT.md answers is not needed (AC-005).
    const r = judge ? await judge({ kind: "questions", testCase, answer: first, discovery: g.questions.discovery, fixture: await fixtureFiles(root, testCase) }) : null;
    const classified = (q) => ["needed", "discovery", "answered"].every((k) => typeof q?.[k] === "boolean");
    if (r && Array.isArray(r.questions) && r.questions.every(classified)) {
      metrics.questions = r.questions;
      // "none" allows no discovery question (AC-004, AC-006) and no question that the task or the
      // project files answer (AC-005). An approval request or a next step after the work is allowed.
      parts.questions = g.questions.discovery === "none" ? r.questions.every((q) => q.discovery === false && q.answered !== true) : r.questions.some((q) => q.needed === true);
    } else parts.questions = null;
  }
  // The judges score from the screenshots: a capture that failed makes the run ungraded.
  if (outDir && !(await keep({ ...testCase, render: (testCase.render ?? []).filter((p) => !leakedPages.includes(p)) }, work, checked.files, outDir, chromium, env, redact))) parts.screenshots = null;
  for (const [k, v] of Object.entries(parts)) if (v === null) notRun.push(k);
  const primary = Object.entries(parts).filter(([k]) => !secondary.has(k)).map(([, v]) => v);
  const result = allOf(primary);
  return { status: result === false ? "fail" : result === null ? "ungraded" : "pass", parts, metrics, notRun };
}

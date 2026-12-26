#!/usr/bin/env node
// Check the GitHub Actions workflows in .github/workflows:
// - Each action is pinned to a full 40-character commit SHA, with the
//   version in a comment. A tag or a branch can move to other code.
// - The workflow sets top-level permissions, so the token has least privilege.
//   "write-all" is not permitted. A top-level permission cannot be "write".
//   Give a write permission to the one job that needs it.
// - The workflow does not use secrets. The settings file
//   .github/check-workflows.json can allow a secret. Each entry of its
//   "allowedSecrets" list names a workflow file, the environment of the job,
//   the action of the step and the "with:" keys with their secret names.
//   That step may pass "key: ${{ secrets.NAME }}" in its "with:" block only,
//   one key per line. With no settings file, no secret is allowed.
// - The workflow does not pass all secrets: no "secrets: inherit" and no
//   whole "secrets" context in an expression, as in "toJSON(secrets)".
// - The workflow does not use the pull_request_target or workflow_run
//   trigger. Both can run untrusted code with secrets or a write token.
// - A "run:" script has no "${{ github.event.* }}" or "${{ inputs.* }}". The
//   value goes through "env:", so it cannot inject shell code.
// - Each actions/checkout step sets "persist-credentials: false", so the
//   token is not left in .git/config for later steps.
// - Each job sets "timeout-minutes". A job that calls a reusable workflow
//   with "uses:" cannot set it, so the check skips that job.
// - A release or deploy job has an "environment:" key, or a line that
//   RELEASE_MARKERS names, such as "npm publish", a tag push or a release
//   action. That job needs an "environment:". RELEASE_MARKERS is a list, so a
//   deploy job that it does not name must set "environment:" to be checked.
//   DEPLOY_MARKERS names the actions that deploy but do not release.
//   The workflow starts only by "workflow_dispatch" and sets "concurrency"
//   at the top level or on each such job. An "if:" expression or a "run:"
//   script line compares "github.ref" or "GITHUB_REF" with
//   "refs/heads/main". The check cannot prove that the comparison stops
//   the run.
// - The "pushDeploys" list of the settings file can let a push start a deploy
//   workflow. Each entry names a workflow file and its environment. The push
//   must have "branches: [main]", a "paths:" list and no other key. Each
//   deploy job has the line "environment: <name>" with exactly that name, and
//   no deploy job has a line of RELEASE_MARKERS.
// The check reads lines. It does not parse YAML. Job names must be at 2
// spaces under "jobs:" and job keys at 4 spaces. Triggers must be on the
// "on:" line or at 2 spaces under it. Another form fails, so that no job or
// trigger is missed.

import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const DIR = ".github/workflows";
const SETTINGS = ".github/check-workflows.json";
const USES = /^\s*(?:-\s+)?uses\s*:\s*(["']?)([^"'\s#]+)\1(?:\s+#\s*(.*?))?\s*$/;
const PINNED = /^\S+@[0-9a-f]{40}$/;
const VERSION_COMMENT = /^v?[0-9]+(\.[0-9]+)*\b/;
const PERMISSIONS = /^permissions\s*:/m;
const WRITE_ALL = /^\s*permissions\s*:\s*(["']?)write-all\1\s*(#.*)?$/;
const WRITE = /:\s*(["']?)write\1\s*(?:[,}#]|$)/;
const SECRETS = /\bsecrets\s*[.[]/;
const SETTINGS_MESSAGE =
  'write "allowedSecrets" as a list of entries with the strings "file", "environment" and "action", and a "with" map of key to secret name';
const PUSH_DEPLOYS_MESSAGE =
  'write "pushDeploys" as a list of entries with the strings "file" and "environment"';
const SECRETS_INHERIT = /^\s*secrets\s*:\s*(["']?)inherit\1\s*(#.*)?$/;
const EXPRESSION = /\$\{\{(.*?)\}\}/g;
const WHOLE_SECRETS = /\bsecrets\b(?!\s*[.[])/;
const TRIGGER = /(?:^|[\s[{,])(pull_request_target|workflow_run)\s*(?=[:,\]}]|$)/g;
const RUN_KEY = /^(\s*)(-\s+)?run\s*:\s*(.*)$/;
const UNSAFE_IN_RUN = /\$\{\{[^}]*\b(?:github\.event\.|inputs\.)/;
const RUN_MESSAGE =
  'do not put "${{ github.event.* }}" or "${{ inputs.* }}" in "run:". Pass the value through "env:"';
const CHECKOUT_ACTION = "actions/checkout@";
const PERSIST_FALSE = /^\s+persist-credentials\s*:\s*(["']?)false\1\s*(#.*)?$/;
const PERSIST_MESSAGE = 'set "persist-credentials: false" in the "with:" block of the checkout step';
const TOP_KEY = /^(["']?)([^"':\s]+)\1\s*:\s*(.*)$/;
const TRIGGER_ITEM = /^ {2}(?:-\s+)?(["']?)([A-Za-z_]+)\1\s*(?::|$)/;
const ON_MESSAGE = 'write "on:" on one line, or as a block with one trigger at 2 spaces on each line';
const JOB = /^ {2}(["']?)([A-Za-z_][\w-]*)\1\s*:\s*(?:#.*)?$/;
const JOB_MESSAGE = 'write each job as "name:" at 2 spaces under "jobs:", with its keys at 4 spaces';
const JOB_KEY = /^ {4}(timeout-minutes|environment|uses|concurrency)\s*:\s*(["']?)([^"'\s#]*)\2/;
const ENVIRONMENT = /^ {4}environment: ([\w-]+)$/;
// The actions that mark a deploy job. A push may start such a job, see "pushDeploys".
const DEPLOY_MARKERS = [/\buses\s*:\s*["']?actions\/deploy-pages@/];
// The commands and actions that mark a release or deploy job.
// OPTIONS matches the options before the verb, each with or without a value.
const OPTIONS = String.raw`(?:\s+[-+]\S+(?:\s+[^\s-]\S*)?)*\s+`;
const RELEASE_MARKERS = [
  new RegExp(String.raw`\bgh${OPTIONS}release\s+(?!view\b|list\b|download\b)\S`),
  new RegExp(String.raw`\b(?:npm|pnpm|cargo)${OPTIONS}publish(?![\w./-])`),
  new RegExp(String.raw`\byarn${OPTIONS}(?:workspace\s+\S+\s+)?(?:npm\s+)?publish(?![\w./-])`),
  new RegExp(String.raw`\bgit${OPTIONS}push\b.*(?:--tags\b|--follow-tags\b|refs\/tags\/|\s["']?v[\d$])`),
  new RegExp(String.raw`\bdocker${OPTIONS}(?:(?:image|compose)${OPTIONS})?push\b`),
  new RegExp(String.raw`\bdocker${OPTIONS}(?:buildx${OPTIONS})?build\b.*\s--push(?![\w-]|=false)`),
  /\buses\s*:\s*["']?(?:softprops\/action-gh-release|ncipollo\/release-action)@/,
];
const QUOTED = /"[^"]*"|'[^']*'/g;
const IF_KEY = /^\s*(?:-\s+)?if\s*:/;
const REF = /\bgithub\.ref\b|\bGITHUB_REF\b/;
const MAIN_REF = /refs\/heads\/main(?![\w/.-])/;
const COMPARE = /==|!=|\s=\s/;

const isMap = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value !== "";
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Return the allowed secrets of the settings file, as { allowed, error }.
// With no settings file, no secret is allowed. A file that is not valid
// allows no secret and gives an error.
async function readSettings(root) {
  let text;
  try {
    text = await readFile(join(root, SETTINGS), "utf8");
  } catch {
    return { allowed: [], pushDeploys: [], error: null };
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  const list = isMap(data) ? (data.allowedSecrets ?? []) : null;
  const valid =
    Array.isArray(list) &&
    list.every(
      (entry) =>
        isMap(entry) &&
        ["file", "environment", "action"].every((key) => isText(entry[key])) &&
        isMap(entry.with) &&
        Object.keys(entry.with).length > 0 &&
        Object.entries(entry.with).every(([key, secret]) => isText(key) && isText(secret)),
    );
  if (!valid) return { allowed: [], pushDeploys: [], error: `${SETTINGS}: ${SETTINGS_MESSAGE}` };
  const pushDeploys = data.pushDeploys ?? [];
  const validDeploys =
    Array.isArray(pushDeploys) &&
    pushDeploys.every((entry) => isMap(entry) && isText(entry.file) && isText(entry.environment));
  if (!validDeploys) return { allowed: [], pushDeploys: [], error: `${SETTINGS}: ${PUSH_DEPLOYS_MESSAGE}` };
  const allowed = list.map((entry) => ({
    file: entry.file,
    environment: entry.environment,
    action: `${entry.action}@`,
    lines: Object.entries(entry.with).map(
      ([key, secret]) => new RegExp(`^\\s+${escape(key)}: \\$\\{\\{ secrets\\.${escape(secret)} \\}\\}$`),
    ),
  }));
  return { allowed, pushDeploys, error: null };
}

// Return the command of a "run:" key up to this line, or null outside a command.
// YAML joins the lines of a folded or plain value with a space. The shell joins
// a line that ends with a backslash with the next one.
function nextCommand(command, line, indent) {
  const text = line.trim();
  if (command && (indent === -1 || indent > command.indent)) {
    const joined = command.folded ? command.text : /\\$/.test(command.text) ? command.text.slice(0, -1) : "";
    return { ...command, text: text === "" ? "" : `${joined} ${text}` };
  }
  const run = RUN_KEY.exec(line);
  if (!run) return null;
  const block = /^[|>]/.test(run[3]);
  return {
    indent: run[1].length + (run[2]?.length ?? 0),
    folded: !run[3].startsWith("|"),
    text: block ? "" : run[3],
  };
}

// Return true when the text has a release command. A GitHub expression and a
// quoted value can have spaces, so each becomes one word. The text with its
// quotes is tested too, because the quotes can hold the whole command.
function hasRelease(text) {
  const plain = text.replace(EXPRESSION, "$$X");
  const joined = plain.replace(QUOTED, (value) => value.replace(/\s+/g, "_"));
  return RELEASE_MARKERS.some((re) => re.test(plain) || re.test(joined));
}

// Return { checked, errors }, or null when the folder does not exist.
export async function checkWorkflows(root) {
  let names;
  try {
    names = await readdir(join(root, DIR));
  } catch {
    return null;
  }
  const files = names.filter((n) => /\.ya?ml$/.test(n)).sort();
  const errors = [];
  const settings = await readSettings(root);
  if (settings.error) errors.push(settings.error);
  for (const name of files) {
    const rel = `${DIR}/${name}`;
    const text = await readFile(join(root, DIR, name), "utf8");
    if (!PERMISSIONS.test(text)) {
      errors.push(`${rel}: set top-level permissions, as in "permissions: contents: read"`);
    }
    let inTopPermissions = false;
    // The current top-level key, the triggers and the jobs, for the
    // timeout and the release rules.
    let topKey = "";
    const triggers = [];
    // The keys under "push:" in the "on:" block, without the lines below them.
    const pushKeys = [];
    let pushPaths = 0;
    // The command of a "run:" key so far, when it has more than one line.
    let command = null;
    let topConcurrency = false;
    let refCheck = false;
    const jobs = [];
    let job = null;
    // The indent of the first trigger under "on:", or -1.
    let onIndent = -1;
    // True when the check reported a line under "jobs:" that is not in a job.
    let jobReported = false;
    // The environment name of the current job, for the allowed secrets.
    let jobEnvironment = "";
    // The state of the current step: its action and its "with:" block.
    let stepUses = "";
    let withIndent = -1;
    // The indent of the "run:" key of the current block script, or -1.
    let runIndent = -1;
    // The current "steps:" list and its current step, for the checkout rule.
    let stepsIndent = -1;
    let step = null;
    const checkWholeSecrets = (line, where) => {
      for (const m of line.matchAll(EXPRESSION)) {
        if (WHOLE_SECRETS.test(m[1])) {
          errors.push(`${where}: do not use the whole secrets context. Name one secret`);
        }
      }
    };
    const endStep = () => {
      if (step && step.uses.startsWith(CHECKOUT_ACTION) && !step.persistFalse) {
        errors.push(`${rel}:${step.usesLine}: ${PERSIST_MESSAGE}`);
      }
      step = null;
    };
    text.split(/\r?\n/).forEach((line, i) => {
      const where = `${rel}:${i + 1}`;
      const lineIndent = line.search(/\S/);
      const comment = line.trimStart().startsWith("#");
      // A line in a block script ("run: |" or "run: >") is shell code, not YAML.
      const inRunBlock = runIndent !== -1 && (lineIndent === -1 || lineIndent > runIndent);
      if (!comment) {
        if (job && hasRelease(line)) job.releases = true;
        if (job && DEPLOY_MARKERS.some((re) => re.test(line))) job.deploys = true;
        command = nextCommand(command, line, lineIndent);
        if (job && command && hasRelease(command.text)) job.releases = true;
        const refLine = inRunBlock || RUN_KEY.test(line) || IF_KEY.test(line);
        if (refLine && REF.test(line) && MAIN_REF.test(line) && COMPARE.test(line)) refCheck = true;
      }
      if (inRunBlock) {
        if (UNSAFE_IN_RUN.test(line)) errors.push(`${where}: ${RUN_MESSAGE}`);
        if (SECRETS.test(line)) errors.push(`${where}: do not use secrets in a workflow`);
        checkWholeSecrets(line, where);
        return;
      }
      runIndent = -1;
      const run = RUN_KEY.exec(line);
      if (run) {
        if (/^[|>]/.test(run[3])) runIndent = run[1].length + (run[2]?.length ?? 0);
        else if (UNSAFE_IN_RUN.test(run[3])) errors.push(`${where}: ${RUN_MESSAGE}`);
      }
      if (lineIndent !== -1 && !line.trimStart().startsWith("#")) {
        if (stepsIndent !== -1 && lineIndent <= stepsIndent) {
          endStep();
          stepsIndent = -1;
        }
        if (stepsIndent !== -1 && /^\s+- /.test(line) && (!step || lineIndent <= step.indent)) {
          endStep();
          step = { indent: lineIndent, uses: "", usesLine: 0, persistFalse: false };
        }
        if (/^\s+steps\s*:\s*$/.test(line)) {
          endStep();
          stepsIndent = lineIndent;
        }
        if (step && PERSIST_FALSE.test(line)) step.persistFalse = true;
        const code = line.replace(/(^|\s)#.*$/, "");
        for (const m of code.matchAll(TRIGGER)) {
          errors.push(`${where}: do not use the "${m[1]}" trigger`);
        }
      }
      if (SECRETS_INHERIT.test(line)) {
        errors.push(`${where}: do not use "secrets: inherit". Pass only the secret that the job needs`);
      }
      checkWholeSecrets(line, where);
      if (/^\S/.test(line) && !line.startsWith("#")) {
        inTopPermissions = /^permissions\s*:/.test(line);
        const top = TOP_KEY.exec(line);
        topKey = top?.[2] ?? "";
        job = null;
        jobEnvironment = "";
        onIndent = -1;
        const value = (top?.[3] ?? "").replace(/(^|\s)#.*$/, "").trim();
        if (topKey === "concurrency") topConcurrency = true;
        if (topKey === "on") {
          // A flow list or map that goes on to the next line can hide a trigger.
          if (/^[[{]/.test(value) && !/[\]}]$/.test(value)) {
            errors.push(`${where}: ${ON_MESSAGE}`);
            triggers.push("?");
          }
          for (const m of value.matchAll(/[A-Za-z_]+/g)) triggers.push(m[0]);
        }
        if (topKey === "jobs" && value !== "" && value !== "{}") errors.push(`${where}: ${JOB_MESSAGE}`);
      } else if (lineIndent > 0 && !comment && topKey === "on") {
        if (onIndent === -1) onIndent = lineIndent;
        const item = lineIndent === 2 ? TRIGGER_ITEM.exec(line) : null;
        if (item) triggers.push(item[2]);
        else if (lineIndent === 4 && triggers.at(-1) === "push") pushKeys.push(line.trim());
        else if (lineIndent === 6 && pushKeys.at(-1) === "paths:" && /^\s+- \S/.test(line)) pushPaths += 1;
        else if (lineIndent <= onIndent) {
          errors.push(`${where}: ${ON_MESSAGE}`);
          triggers.push("?");
        }
      } else if (lineIndent > 0 && !comment && topKey === "jobs") {
        // Each line at job indent ends the job before it. A line there that
        // is not a job start fails, so that it cannot keep the job state.
        if (lineIndent <= 2) {
          job = null;
          jobEnvironment = "";
          const jobStart = lineIndent === 2 ? JOB.exec(line) : null;
          if (jobStart) {
            job = {
              name: jobStart[2],
              line: i + 1,
              keyIndent: -1,
              timeout: false,
              environment: false,
              calls: false,
              concurrency: false,
              releases: false,
              deploys: false,
            };
            jobs.push(job);
          } else {
            errors.push(`${where}: ${JOB_MESSAGE}`);
          }
          jobReported = !jobStart;
        } else if (!job) {
          if (!jobReported) errors.push(`${where}: ${JOB_MESSAGE}`);
          jobReported = true;
        } else if (job.keyIndent === -1) {
          job.keyIndent = lineIndent;
          if (lineIndent !== 4) errors.push(`${where}: ${JOB_MESSAGE}`);
        }
      }
      // YAML joins a deeper line to the value of the key before it.
      if (job?.environmentOpen && lineIndent !== -1 && !comment) {
        if (lineIndent > 4) job.environmentName = "";
        job.environmentOpen = false;
      }
      const jobKey = job ? JOB_KEY.exec(line) : null;
      if (jobKey) {
        const key = { "timeout-minutes": "timeout", uses: "calls" }[jobKey[1]] ?? jobKey[1];
        job[key] = true;
        if (key === "environment") {
          jobEnvironment = jobKey[3];
          job.environmentName = ENVIRONMENT.exec(line)?.[1] ?? "";
          job.environmentOpen = true;
        }
      }
      const indent = line.search(/\S/);
      if (/^  \S/.test(line)) stepUses = "";
      // A step starts at "- ". A line at the indent of "with:" or less ends
      // the "with:" block.
      if (/^\s+- /.test(line)) stepUses = "";
      if (withIndent !== -1 && indent !== -1 && indent <= withIndent) withIndent = -1;
      if (/^\s+with:\s*$/.test(line)) withIndent = indent;
      if (WRITE_ALL.test(line)) {
        errors.push(`${where}: do not use "permissions: write-all"`);
      } else if (inTopPermissions && WRITE.test(line)) {
        errors.push(`${where}: do not give "write" at the top level; give it to one job`);
      }
      const uses = USES.exec(line);
      if (uses) stepUses = uses[2];
      if (uses && step && !step.uses) {
        step.uses = uses[2];
        step.usesLine = i + 1;
      }
      if (uses && !uses[2].startsWith("./")) {
        if (!PINNED.test(uses[2])) {
          errors.push(`${where}: pin "${uses[2]}" to a full 40-character commit SHA`);
        } else if (!VERSION_COMMENT.test(uses[3] ?? "")) {
          errors.push(`${where}: add the version after the SHA, as in "# v1.2.3"`);
        }
      }
      const appSecret =
        withIndent !== -1 &&
        indent === withIndent + 2 &&
        settings.allowed.some(
          (allow) =>
            allow.file === name &&
            allow.environment === jobEnvironment &&
            stepUses.startsWith(allow.action) &&
            allow.lines.some((re) => re.test(line)),
        );
      if (SECRETS.test(line) && !appSecret) errors.push(`${where}: do not use secrets in a workflow`);
    });
    endStep();
    for (const j of jobs) {
      if (!j.timeout && !j.calls) errors.push(`${rel}:${j.line}: set "timeout-minutes" on the job "${j.name}"`);
    }
    const releaseJobs = jobs.filter((j) => j.environment || j.releases || j.deploys);
    for (const j of releaseJobs) {
      if (!j.environment) {
        errors.push(`${rel}:${j.line}: give the release or deploy job "${j.name}" an "environment:"`);
      }
    }
    if (releaseJobs.length > 0) {
      const pushDeploy =
        pushKeys.includes("branches: [main]") &&
        pushPaths > 0 &&
        pushKeys.every((key) => key === "branches: [main]" || key === "paths:") &&
        settings.pushDeploys.some(
          (allow) =>
            allow.file === name && releaseJobs.every((j) => !j.releases && j.environmentName === allow.environment),
        );
      const permitted = pushDeploy ? ["workflow_dispatch", "push"] : ["workflow_dispatch"];
      if (triggers.length === 0 || triggers.some((t) => !permitted.includes(t))) {
        errors.push(`${rel}: start a release or deploy workflow only by "workflow_dispatch"`);
      }
      if (!topConcurrency && !releaseJobs.every((j) => j.concurrency)) {
        errors.push(`${rel}: set "concurrency" in a release or deploy workflow, so that two runs do not overlap`);
      }
      if (!refCheck) {
        errors.push(
          `${rel}: check that the ref is "refs/heads/main" in a release or deploy workflow, and stop on a different ref`,
        );
      }
    }
  }
  return { checked: files.length, errors };
}

async function main() {
  const root = resolve(process.argv[2] ?? ".");
  const result = await checkWorkflows(root);
  if (result === null) {
    console.error(`${DIR}: the folder does not exist.`);
    process.exitCode = 1;
    return;
  }
  if (result.errors.length > 0) {
    for (const message of result.errors) console.error(message);
    process.exitCode = 1;
    return;
  }
  console.log(
    `${result.checked} workflow(s) pass the CI workflow rules. ` +
      `Only the steps that ${SETTINGS} allows use secrets.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

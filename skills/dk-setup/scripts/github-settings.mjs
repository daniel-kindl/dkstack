#!/usr/bin/env node
// Read and apply the dkstack labels and repository settings on GitHub.
//
//   node github-settings.mjs plan <owner/repo> [options]
//   node github-settings.mjs apply <owner/repo> <id>... [options]
//
// plan only reads. It lists one item for each label and setting, with an id.
// apply changes only the items that you name, then reads them back.
// It needs the GitHub CLI (gh), logged in with admin rights on the repository.
//
// Options:
//   --approvals <0-10>    required approvals on the default branch (default 0)
//   --checks <a,b>        required checks (default: the checks that ran on
//                         the last commit of the default branch)
//   --tag-pattern <glob>  release tags to protect (default v*)

import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const LABELS = [
  { name: "type:bug", color: "d73a4a", description: "Something does not work as specified." },
  { name: "type:feature", color: "a2eeef", description: "New behavior for users." },
  { name: "type:chore", color: "cfd3d7", description: "Maintenance with no change in behavior." },
  { name: "type:refactor", color: "c5def5", description: "A change in structure with no change in behavior." },
  { name: "type:docs", color: "0075ca", description: "Documentation only." },
  { name: "type:research", color: "d4c5f9", description: "A question to answer before work starts." },
  { name: "priority:p0", color: "b60205", description: "Most urgent. Stop other work." },
  { name: "priority:p1", color: "d93f0b", description: "Urgent. Do next." },
  { name: "priority:p2", color: "fbca04", description: "Normal priority." },
  { name: "priority:p3", color: "0e8a16", description: "Low priority." },
];

// GitHub default labels with the same job as a dkstack label.
const SIMILAR = { bug: "type:bug", enhancement: "type:feature", documentation: "type:docs" };

const BRANCH_RULESET = "dkstack: default branch";
const TAG_RULESET = "dkstack: release tags";

const USAGE =
  "Usage: github-settings.mjs plan <owner/repo> [options]\n" +
  "       github-settings.mjs apply <owner/repo> <id>... [options]\n" +
  "Options: --approvals <0-10>, --checks <a,b>, --tag-pattern <glob>\n";

class UsageError extends Error {}

export function parseOptions(argv) {
  const options = { approvals: 0, checks: null, tagPattern: "v*", rest: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      options.rest.push(arg);
      continue;
    }
    if (!["--approvals", "--checks", "--tag-pattern"].includes(arg)) throw new UsageError(`unknown option ${arg}`);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) throw new UsageError(`${arg} needs a value`);
    i += 1;
    if (arg === "--approvals") {
      if (!/^\d+$/.test(value) || Number(value) > 10) throw new UsageError("--approvals must be a number from 0 to 10");
      options.approvals = Number(value);
    } else if (arg === "--checks") {
      options.checks = value.split(",").map((c) => c.trim()).filter(Boolean);
    } else {
      options.tagPattern = value;
    }
  }
  return options;
}

// Return a gh function: ({ method, path, body }) => { status, data }.
export function makeGh(spawn = spawnSync) {
  return async ({ method = "GET", path, body }) => {
    const args = ["api", "-X", method, path];
    if (body !== undefined) args.push("--input", "-");
    const result = spawn("gh", args, {
      encoding: "utf8",
      input: body === undefined ? undefined : JSON.stringify(body),
    });
    if (result.error) {
      throw new Error(`gh did not start (${result.error.message}). Install the GitHub CLI and run gh auth login.`);
    }
    const parse = (text) => (text && text.trim() ? JSON.parse(text) : null);
    if (result.status === 0) return { status: 200, data: parse(result.stdout) };
    const http = /HTTP (\d{3})/.exec(result.stderr ?? "");
    if (!http) throw new Error((result.stderr ?? "").trim() || "gh failed");
    return { status: Number(http[1]), data: parse(result.stdout) };
  };
}

function failure(request, response) {
  const message = response.data?.message ?? "no message";
  return `${request.method ?? "GET"} ${request.path}: ${response.status} ${message}`;
}

async function get(gh, path) {
  const request = { method: "GET", path };
  const response = await gh(request);
  if (response.status < 300) return response;
  throw new Error(failure(request, response));
}

export async function readState(gh, repo) {
  const base = `repos/${repo}`;
  const repoData = (await get(gh, base)).data;
  const labels = [];
  for (let page = 1; ; page += 1) {
    const batch = (await get(gh, `${base}/labels?per_page=100&page=${page}`)).data;
    labels.push(...batch);
    if (batch.length < 100) break;
  }
  const rulesets = (await get(gh, `${base}/rulesets?per_page=100`)).data;
  // A token without admin rights cannot read some settings. Such a value is
  // null, and the plan shows a note in place of an item.
  const reporting = await gh({ path: `${base}/private-vulnerability-reporting` });
  const alerts = await gh({ path: `${base}/vulnerability-alerts` });
  const branch = encodeURIComponent(repoData.default_branch);
  const protection = await gh({ path: `${base}/branches/${branch}/protection` });
  return {
    repo: repoData,
    labels,
    rulesets,
    vulnerabilityReporting: reporting.status < 300 ? reporting.data?.enabled === true : null,
    dependabotAlerts: alerts.status < 300 ? true : alerts.status === 404 ? false : null,
    checks: await readChecks(gh, base),
    classicProtection: protection.status < 300 ? true : protection.status === 404 ? false : null,
  };
}

// The checks that ran on the last merged pull request. A check that runs only
// on the default branch must not be required, or it blocks each pull request.
async function readChecks(gh, base) {
  const pulls = await gh({ path: `${base}/pulls?state=closed&per_page=20` });
  if (pulls.status >= 300) return null;
  const merged = pulls.data.find((p) => p.merged_at);
  if (!merged) return [];
  const runs = await gh({ path: `${base}/commits/${merged.head.sha}/check-runs?per_page=100` });
  if (runs.status >= 300) return null;
  return [...new Set(runs.data.check_runs.map((r) => r.name))].sort();
}

const UNREADABLE = "The script cannot read this setting. It needs admin rights.";

// done is true, false, or null when the script cannot read the setting.
function item(id, done, text, request) {
  if (done === null) return { id, status: "note", text: `${text} ${UNREADABLE}`, request };
  return { id, status: done ? "ok" : "add", text, request };
}

function branchRuleset(state, options) {
  const checks = [...new Set(options.checks ?? state.checks ?? [])].sort();
  const rules = [
    { type: "deletion" },
    { type: "non_fast_forward" },
    { type: "required_linear_history" },
    {
      type: "pull_request",
      parameters: {
        required_approving_review_count: options.approvals,
        dismiss_stale_reviews_on_push: true,
        require_code_owner_review: false,
        require_last_push_approval: false,
        required_review_thread_resolution: false,
        allowed_merge_methods: ["squash"],
      },
    },
  ];
  if (checks.length > 0) {
    rules.push({
      type: "required_status_checks",
      parameters: {
        strict_required_status_checks_policy: false,
        required_status_checks: checks.map((context) => ({ context })),
      },
    });
  }
  const checkText =
    checks.length > 0
      ? `Required checks: ${checks.join(", ")}.`
      : state.checks === null && options.checks === null
        ? "The script cannot read the checks. Name them with --checks."
        : "No check ran on the last merged pull request, so no check is required.";
  const text =
    `Create the ruleset "${BRANCH_RULESET}": a pull request for each change, squash merge only, ` +
    `linear history, no force-push or deletion, no bypass, ${options.approvals} required approvals. ${checkText}`;
  return {
    text,
    body: {
      name: BRANCH_RULESET,
      target: "branch",
      enforcement: "active",
      bypass_actors: [],
      conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
      rules,
    },
  };
}

function tagRuleset(options) {
  return {
    text: `Create the ruleset "${TAG_RULESET}": tags ${options.tagPattern} cannot be moved or deleted.`,
    body: {
      name: TAG_RULESET,
      target: "tag",
      enforcement: "active",
      bypass_actors: [],
      conditions: { ref_name: { include: [`refs/tags/${options.tagPattern}`], exclude: [] } },
      rules: [{ type: "update" }, { type: "deletion" }, { type: "non_fast_forward" }],
    },
  };
}

function securityItem(state, id, key, text) {
  const base = `repos/${state.repoName}`;
  const request = { method: "PATCH", path: base, body: { security_and_analysis: { [key]: { status: "enabled" } } } };
  const sa = state.repo.security_and_analysis;
  return item(id, sa ? sa[key]?.status === "enabled" : null, text, request);
}

// Return one item for each label and setting, in a fixed order.
export function planSettings(state, options) {
  const repo = state.repoName ?? "OWNER/REPO";
  const base = `repos/${repo}`;
  const s = { ...state, repoName: repo };
  const have = new Map(state.labels.map((l) => [l.name.toLowerCase(), l.name]));
  const items = [];
  for (const label of LABELS) {
    const exists = have.has(label.name);
    items.push(
      item(`label:${label.name}`, exists, `Create the label ${label.name}.`, {
        method: "POST",
        path: `${base}/labels`,
        body: label,
      }),
    );
    if (exists) continue;
    for (const [old, target] of Object.entries(SIMILAR)) {
      if (target !== label.name || !have.has(old)) continue;
      const name = have.get(old);
      items.push(
        item(`rename:${old}`, false, `Rename ${name} to ${target}. Use this or label:${target}, not both.`, {
          method: "PATCH",
          path: `${base}/labels/${encodeURIComponent(name)}`,
          body: { new_name: target, color: label.color, description: label.description },
          replaces: `label:${target}`,
        }),
      );
    }
  }
  const r = state.repo;
  items.push(
    item(
      "merge:squash-only",
      r.allow_squash_merge === true &&
        r.allow_merge_commit === false &&
        r.allow_rebase_merge === false &&
        r.squash_merge_commit_title === "PR_TITLE",
      "Allow squash merge only. The pull request title is the commit title.",
      {
        method: "PATCH",
        path: base,
        body: {
          allow_squash_merge: true,
          allow_merge_commit: false,
          allow_rebase_merge: false,
          squash_merge_commit_title: "PR_TITLE",
          squash_merge_commit_message: "PR_BODY",
        },
      },
    ),
    item("merge:delete-branch", r.delete_branch_on_merge === true, "Delete the branch after the merge.", {
      method: "PATCH",
      path: base,
      body: { delete_branch_on_merge: true },
    }),
    securityItem(s, "security:secret-scanning", "secret_scanning", "Turn on secret scanning."),
    securityItem(s, "security:push-protection", "secret_scanning_push_protection", "Turn on push protection for secrets."),
    item("security:vulnerability-reporting", state.vulnerabilityReporting, "Turn on private vulnerability reporting.", {
      method: "PUT",
      path: `${base}/private-vulnerability-reporting`,
    }),
    item("security:dependabot-alerts", state.dependabotAlerts, "Turn on Dependabot alerts.", {
      method: "PUT",
      path: `${base}/vulnerability-alerts`,
    }),
  );
  const branch = branchRuleset(state, options);
  const classic = state.classicProtection ? ["classic branch protection"] : [];
  items.push(rulesetItem(state, "ruleset:default-branch", BRANCH_RULESET, "branch", classic, branch, base));
  items.push(rulesetItem(state, "ruleset:release-tags", TAG_RULESET, "tag", [], tagRuleset(options), base));
  return items;
}

// A repository with its own rules keeps them. The item is then a note, so
// that the owner compares the rules and does not get a second set.
function rulesetItem(state, id, name, target, extra, ruleset, base) {
  const request = { method: "POST", path: `${base}/rulesets`, body: ruleset.body };
  if (state.rulesets.some((rs) => rs.name === name)) return item(id, true, ruleset.text, request);
  const others = [...state.rulesets.filter((rs) => rs.target === target).map((rs) => rs.name), ...extra];
  if (others.length === 0) return item(id, false, ruleset.text, request);
  const text =
    `${ruleset.text} Already protected by: ${others.join(", ")}. ` +
    "The script does not change these rules. Compare them, and apply this item only if a rule is missing.";
  return { id, status: "note", text, request };
}

function line(status, id, text) {
  return `${status.padEnd(4)} ${id}${text ? `  ${text}` : ""}\n`;
}

async function plan(gh, repo, options) {
  const state = { ...(await readState(gh, repo)), repoName: repo };
  return planSettings(state, options);
}

export async function run(argv, gh, out, err = out) {
  let options;
  try {
    options = parseOptions(argv);
  } catch (error) {
    err(`${error.message}\n${USAGE}`);
    return 2;
  }
  const [command, repo, ...ids] = options.rest;
  const valid =
    ["plan", "apply"].includes(command) &&
    /^[\w.-]+\/[\w.-]+$/.test(repo ?? "") &&
    (command === "plan" ? ids.length === 0 : ids.length > 0);
  if (!valid) {
    err(USAGE);
    return 2;
  }
  try {
    return await runCommand(command, repo, ids, options, gh, out, err);
  } catch (error) {
    err(`${error.message}\n`);
    return 1;
  }
}

async function runCommand(command, repo, ids, options, gh, out, err) {
  const items = await plan(gh, repo, options);
  if (command === "plan") {
    for (const i of items) out(line(i.status, i.id, i.status === "ok" ? "Already set." : i.text));
    out(`Nothing is changed. To apply items, run: github-settings.mjs apply ${repo} <id>...\n`);
    return 0;
  }
  const byId = new Map(items.map((i) => [i.id, i]));
  const problems = [];
  for (const id of ids) {
    const found = byId.get(id);
    if (!found) problems.push(`unknown id ${id}. Run plan to see the ids.`);
    else if (found.request.replaces && ids.includes(found.request.replaces)) {
      problems.push(`${id} and ${found.request.replaces} change the same label. Name only one.`);
    }
  }
  if (problems.length > 0) {
    err(`${problems.join("\n")}\nNothing is changed.\n`);
    return 2;
  }
  let code = 0;
  const done = [];
  for (const id of ids) {
    const { status, request } = byId.get(id);
    if (status === "ok") {
      out(`${line("ok", `${id}: already set`, "")}`);
      continue;
    }
    const { replaces, ...call } = request;
    const response = await gh(call);
    if (response.status >= 300) {
      out(line("fail", `${id}: ${response.status} ${response.data?.message ?? "no message"}`, ""));
      code = 1;
      continue;
    }
    done.push(id);
  }
  const after = new Map((await plan(gh, repo, options)).map((i) => [i.id, i]));
  for (const id of done) {
    if (after.get(id)?.status === "add") {
      out(line("fail", `${id}: not set after the change`, ""));
      code = 1;
    } else {
      out(line("done", id, ""));
    }
  }
  return code;
}

// A skill folder can be a symlink, so compare the real paths. An import
// from "node -e" can have an argument that is not a file in process.argv[1].
function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (isMain()) {
  process.exitCode = await run(
    process.argv.slice(2),
    makeGh(),
    (s) => process.stdout.write(s),
    (s) => process.stderr.write(s),
  );
}

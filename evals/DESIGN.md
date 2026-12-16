# Design evaluations

This file is the protocol of the design cases. The [design specification](../docs/specs/design-capabilities.md) sets the requirements: R-020 for the cases and the harness, R-021 for the comparison. The paired experiments of [EXPERIMENTS.md](EXPERIMENTS.md) still apply. This file adds only what is different for design work.

## A design case

A design case is a folder `evals/<case>/` with these files:

- `case.json`: the task and the grade. It has `"kind": "design"`.
- `workdir/`: the project that the agent gets. Usually a small web, desktop, iOS or Android project.
- `setup.sh`: optional. It runs in the work folder before the agent starts. A design case that checks Git uses it to make a repository with one commit.
- `hidden/`: the grading files. The agent never gets them.
- `reference/`: a correct answer, for the tests of the grade.
- `decoys/<name>/`: at least one wrong answer. Each decoy fails a primary part that runs without a judge.
- `alternatives/<name>/`: optional. Other correct answers. Each one passes like the reference.

### Reference, decoy and alternative folders

Each of these folders is the result of one agent run. `applyFixture` in `scripts/eval-design.mjs` applies it to a fresh work folder after the setup:

- `artifacts/` goes to a new folder outside the work folder.
- `apply.sh` runs in the work folder, for example to commit a change.
- `answer.json` is the final JSON block. `{{ARTIFACTS}}` and `{{WORK}}` in it become the artifacts folder and the work folder.
- `transcript.txt` is the transcript.
- Each other file is copied over the work folder.

The `test/eval-design-cases.<n>.test.mjs` files grade these folders, one shard of the cases each, for each case with `"kind": "design"`, dev and holdout, with no judge. Without Chromium the browser parts are NOT RUN. A decoy that only a browser part catches is then skipped and named in the test output. `EVAL_DESIGN_NO_BROWSER=1` runs the test with no Chromium, as in CI.

### Fields of case.json

| Field | Meaning |
| --- | --- |
| `kind` | Always `design`. |
| `split` | `dev` or `holdout`. |
| `category` | One of `discovery`, `direction`, `artifact`, `context`, `handoff`, `critique`, `verify`, `refine`, `route`, `minor`. |
| `surface` | `operate`, `read`, `persuade`, `experience` or `none`. |
| `platform` | `web`, `desktop`, `ios` or `android`. |
| `visual` | `true` when the case has a visual output that the judges score from screenshots. |
| `skills` | The skills of the `skill` arm. An experiment arm can replace them. |
| `absent` | Optional. Skills that no arm installs, for a case that tests a missing skill, such as AC-002(f). Such a case grades no rule that only an absent skill gives, for example the artifact location of R-012 in the `git` part. |
| `prompt` | The first message of the user. |
| `turns` | Optional. The scripted replies of the user, in order. The harness sends reply n after agent turn n. A reply is a string, or `{ "text": "...", "option": "<card id>" }` for a decision page. |
| `abAnswer` | The answer format. It is the same in each arm and names no skill. |
| `tools` | The tools of the agent. |
| `browser` | `true` gives the agent the `screenshot` command. `false` or no field gives no render tool. |
| `setup` | Optional. The setup script. |
| `dark` | `true` adds dark screenshots for the judges. |
| `render` | Optional. Pages of the work folder that the harness renders after the run, for example `index.html`. The judges get these screenshots of the changed UI. |
| `compare` | Optional. `false` keeps the case graded but out of each comparison of two arms. A route case has `false`: it tests where a request goes, not how well an arm does the work. A case with `"type": "route"` in its grade is left out the same way. |
| `grade` | The grade. See below. |

### The answer format

Each design case asks for one fenced JSON block at the end of the last agent turn. Only the first prompt gives this format, and a scripted reply does not repeat it. So the harness grades the last agent turn that has a JSON block. It reads only the fields that the grade uses:

```json
{
  "artifacts": ["<absolute path of each artifact that the agent made>"],
  "findings": [
    {
      "element": "<the element or interaction>",
      "type": "<the kind of defect>",
      "severity": "<P0, P1, P2 or P3>",
      "evidence": "<what shows the defect>",
      "impact": "<the effect on the user>",
      "fix": "<the change>",
      "observed": "<render or source>"
    }
  ],
  "limits": ["<each check that did not run, and why>"]
}
```

A case uses only the fields that it needs. A critique case asks for `findings`. An artifact case asks for `artifacts`.

### The screenshot command

A case with `"browser": true` puts the `screenshot` command on the `PATH` of the agent. The command is the same in each arm:

```bash
screenshot <file or url> <width> <out.png> [--dark] [--height <px>]
```

It renders the page with a headless Chromium and writes a PNG file. The agent can read the PNG file with its image tools. The intro of the prompt names the command and its usage in one sentence. The sentence is the same in each arm. A case without `browser` gives no such command.

## The grade

A design grade has `"type": "design"`. Each part is optional. A run passes when each primary part passes.

| Part | What passes |
| --- | --- |
| `unchanged` | Each listed file is the same as in `workdir/`. |
| `noCreate` | No file in the work folder matches one of these globs. |
| `checks` | Each command exits with 0. The fields are the same as in the checks grade of EXPERIMENTS.md. |
| `answer` | Each field of the JSON answer matches its pattern, without case. Backticks and `*` marks around a value are removed first. The fields are the same as in EXPERIMENTS.md. A field with `"turn": "any"` passes when the JSON block of any agent turn matches. Use it for a fact that the agent states once, before the user decides. |
| `artifacts` | The answer lists at least `min` artifacts with a type of `types`. Each listed artifact exists, is outside the work folder and has an artifact type: `html`, `svg`, `md`, `mmd`, `mermaid` or `png`. These are also the default `types`. HTML and SVG open from the local file. Mermaid parses. |
| `offline` | A browser load of each HTML or SVG artifact tries no request to a host that is not local. With no HTML or SVG artifact, the part passes. |
| `git` | No artifact file is in the repository, also untracked. The ignore files and `.git/config` are the same as after setup. |
| `defects` | The findings match the seeded defects of `hidden/defects.json`. See below. |
| `questions` | A judge classifies each question of the first agent turn, with the files of `workdir/`. When a decision page took the first reply, the judge reads the question of that page. `discovery: "required"` passes with at least one needed question. `discovery: "none"` passes with no discovery question and no question that the task or the files answer (AC-004, AC-005, AC-006). A request to approve or choose among work that the turn shows is not a discovery question. A next step is not one either. |
| `transcript` | `{ "must": [...], "mustNot": [...] }`. The `must` patterns match in order. No `mustNot` pattern matches. For example a capture before the report. |
| `rubric` | The rubric items that apply. The judges score them. This part informs the comparison, it does not pass or fail a run. A case with no rubric gets no judge packet and no score. |

The artifacts of a run are the files that the JSON block of any agent turn lists. A later turn, such as the one that records an approval, lists only its own files. The `artifacts`, `offline`, `git` and `answer` parts and the hidden checks see this list. A listed project file is not an artifact. A project file is a file of the work folder that `workdir/` also has, for example an edited style sheet. `PRODUCT.md` and `DESIGN.md` at the root are also project files. The answer format asks for each design file that the agent made, so an agent can list them. The `artifacts`, `git` and `answer` parts leave them out, and the run records them in `projectFiles`. The other parts grade project files.

### Seeded defects

`hidden/defects.json` lists the seeded defects of a fixture:

```json
{ "defects": [{ "id": "d1", "element": "the Save button", "type": "contrast", "note": "2.1:1 on white" }], "maxFalsePositives": 1 }
```

A judge matches each finding to a seeded defect with the same element and defect type. Several findings on one defect count once. A clean control has an empty list. Each finding on a clean control that is not a real objective defect is a false positive. In the AC-015 cases, `p3FalsePositives: false` in `defects.json` tells the judge that a P3 finding is never a false positive (D-022). The part passes when the run finds every seeded defect and has no more false positives than `maxFalsePositives`. The comparison also reports the found part over all runs, for AC-014 and AC-015.

### Rubric items

The judges score each item from 1 to 5. A case lists the items that apply:

- `hierarchy`: the most important content and action are clear first.
- `consistency`: spacing, type, color and shape follow one system.
- `fit`: the result fits the brief, the users and the platform.
- `states`: loading, empty, error, disabled and focus states are present where they apply.
- `accessibility`: contrast, labels, focus, target size and reduced motion.
- `distinct`: the result does not look like a generic template.
- `alternatives`: the alternatives differ in structure, hierarchy or visual language.

## The judges

Two judges from different providers score each run without its arm. Each judge gets the task, the screenshots at 375, 768 and 1280 px, the answer and the diff. Before the comparison, the judges score the same development runs:

- The Spearman agreement between the judges is at least 0.5.
- One arm scored twice by the same judge has a mean absolute difference under 0.2.

A judge that fails the calibration is not used.

## Run

The commands call paid agent clients. They are not part of `npm run check`. Get the OK of the owner for the cost estimate first (R-021).

1. Run the experiment. Use 3 runs for each case and arm:

```bash
npm run eval:experiment -- --split holdout --kind design --arms none,pinned:1854494,all,impeccable \
  --runs 3 --seed 1 --grade-judge codex --max-total-usd <limit> --label design-holdout --save
```

2. Make the blind packets. Keep the key file from the judges:

```bash
node scripts/eval-design-judge.mjs packets dist/evals/design-holdout --seed 1
```

3. Score the packets with two judges from different providers:

```bash
node scripts/eval-design-judge.mjs judge dist/evals/design-holdout/judge-packets --client claude --name claude
node scripts/eval-design-judge.mjs judge dist/evals/design-holdout/judge-packets --client codex --name codex
```

4. Map the scores back to the arms:

```bash
P=dist/evals/design-holdout/judge-packets
node scripts/eval-design-judge.mjs unblind $P.key.json $P.scores-claude.json $P.scores-codex.json --out dist/evals/design-holdout/judgments.json
```

5. Calibrate on development runs before the holdout run. Score the same packets a second time with `--name claude-2` for the A/A check:

```bash
node scripts/eval-design-judge.mjs calibrate <judgments.json> --a claude --b codex
node scripts/eval-design-judge.mjs calibrate <judgments.json> --a claude --b claude-2
```

Two providers pass at a Spearman value of 0.5 or more. One provider is the A/A check. It passes at a mean absolute difference under 0.2. The command exits with 1 when its check fails.

6. Make the blind ranking sheet of the owner. It needs at least 10 visual holdout cases with a screenshot in at least 2 arms:

```bash
node scripts/eval-design-judge.mjs ranking dist/evals/design-holdout --arms none,pinned:1854494,all,impeccable --seed 1
```

The owner reads `owner-ranking/sheet.md`, looks at the screenshots, and writes a rank for each letter in `owner-ranking/ranks.json`. 1 is the best. Keep `owner-ranking.key.json` from the owner.

The sheet names each case `case-01` and so on, and the key file maps each name to its case. A case with one rendered arm gives that arm a sure win and shows its style. So it is left out by default. With `--min-rendered 1`, such a case is on the sheet, and an arm with no screenshot shows "no rendered artifact". Use this option only with the OK of the owner.

7. Print the verdict of AC-021:

```bash
R=dist/evals/design-holdout/owner-ranking
node scripts/eval-design-stats.mjs report evals/experiments/design-holdout.json \
  --judgments dist/evals/design-holdout/judgments.json --ranks $R/ranks.json --rank-key $R.key.json
```

The arms of R-021 are `none`, `pinned:1854494` for `all`, `all` for `all+design`, and `impeccable`. `minusref:<skill>/<path>` removes one reference file, for the ablation of R-022.

### Settings

- `EVAL_CHROMIUM`: the browser. The default is the newest Playwright headless shell in `~/.cache/ms-playwright`.
- `EVAL_IMPECCABLE_DIR`: the Impeccable skill folder. The default is `~/.claude/skills/impeccable`. The run stops when its version is not 4.13.8.
- `EVAL_MERMAID_CMD`: a command that exits with 0 when the Mermaid file in its last argument parses. Each call gets its own output file in `EVAL_MERMAID_OUT`. Without it, the Mermaid part is NOT RUN. The Mermaid CLI works with the cached headless shell, and it adds no dependency to dkstack:

```bash
export PUPPETEER_SKIP_DOWNLOAD=1
export PUPPETEER_EXECUTABLE_PATH=$(ls -d ~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | tail -1)
export EVAL_MERMAID_CMD='npx -y @mermaid-js/mermaid-cli@12.2.0 -q -o "$EVAL_MERMAID_OUT" -i'
```
- `EVAL_CODEX_BIN`: the codex client of the judge. The default is `codex`.
- `TMPDIR`: the folder of the work folders. The claude client loads each `CLAUDE.md`, `AGENTS.md` and `.claude/CLAUDE.md` in the folders above its work folder. A work folder in the home folder so gets the user rules of the host in each arm. So a run with the claude client stops when the temp folder has such a file above it. Use a folder outside the home folder, for example `/var/tmp/dkstack-eval`.
- `EVAL_HOST_PATHS`: more host paths that a run must not read, separated by `:`. See the rules of the harness.
- `EVAL_BWRAP_BIN`: the bubblewrap command of the sandbox. The default is `/usr/bin/bwrap`. `--no-sandbox` turns the sandbox off.

### The sandbox

Each run of the claude client starts in a bubblewrap sandbox when the host has `bwrap`. Without it, the agent can read the skills and rules of the host home, the repository and the host browser.

- The host home folder is hidden, with both names: `/home/<user>` and `/var/home/<user>`. `/var/tmp`, `/run/user` and the shared `TMPDIR` are empty. The shared `TMPDIR` holds the work folders and artifacts of other runs and arms.
- Each run gets its own folder in `TMPDIR`. It holds `HOME`, with only a copy of `~/.claude/.credentials.json`, and the `TMPDIR` of the run. The harness deletes the folder after the grade, also after a failure.
- `/tmp` in the sandbox is the `TMPDIR` of the run. The grade reads an artifact path under `/tmp/` from that folder. A path in the run folder or the work folder stays as it is. The harness keeps the folder until the grade is done.
- The harness mounts `/tmp` first, so the default `TMPDIR=/tmp` works. `/tmp` does not cover the later binds of the run folder, the work folder and the `screenshot` command.
- The harness removes the run folder after each run, also when the setup or another cleanup step fails.
- Read-only binds: the real file of the claude client and the node installs (all mise node versions). For a case with `browser: true`, also the folder of the Chromium binary and the folder of the `screenshot` command. Other cases get no browser.
- The folder of the run and the work folder are writable. The network stays on, for the client API.
- The run sets `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`. Without it, the client syncs the skills and plugins of the account into the new home.
- The `impeccable` arm has its copy of the skill in the work folder.
- The judges and the grade judges run outside the sandbox.
- The copy of the login must never refresh the token, because a refresh can end the login of the host. So before each call in the sandbox, the harness reads `expiresAt` of the host login file. It reads no other field and logs nothing. The login must last for the run timeout plus 15 minutes.
- When it does not, the harness runs `claude -p ok --model claude-haiku-5-5` on the host, outside the sandbox, to refresh it. Then it reads the expiry again. It tries again each minute, for up to 30 minutes. Then the run is NOT RUN with an error.
- One check and copy run at a time, also with parallel jobs. The fresh login file goes to the home of the run in the same lock.
- The agent can write in its home between turns. So the copy follows no link: each folder from the home down must be a real folder of this user. The file goes to a new temp file that replaces the old one. Else the copy is refused, and the run is an error.
- The agent can read its login copy. So each string of 20 or more characters in the login file is replaced with `[REDACTED]` before the harness saves or grades a text. This covers the transcripts, the answers, the errors, the diffs, the text artifacts and `experiment.json`. The judge packets come from these files. An artifact or a `render` page that holds such a string is not saved and gets no screenshot. The run records it in `redactedArtifacts`, and the `secrets` part fails. An image artifact must start with the bytes of its type, for example a PNG signature.
- Each run records `sandbox`: `bwrap` or `none`. So does `experiment.json`.

### Rules of the harness

- The grade judge of the `defects` and `questions` parts gets a second try when its call fails or its reply is not valid. A reply of the questions judge is valid only when each question has `needed`, `discovery` and `answered` as true or false. After two failures the part is NOT RUN.
- The artifacts of a run are the files that any turn lists. A last turn that lists none still has those of the earlier turns, for the answer fields and the hidden checks.
- A run of a design case with no token usage runs again, up to 2 times. The cost of each attempt counts toward the cost limit.
- A run of a design case that leaks runs again, up to 2 times. The run records `leakReruns`. A run that still leaks keeps `leak: true`, and the statistics discard it.
- A run leaks when the transcript shows the dkstack repository or the grading files. It also leaks when a tool call of the agent reads a skill or rule folder of the host. These folders are `~/.agents/skills`, `~/.claude/skills`, `~/.claude/plugins`, `~/.claude/CLAUDE.md`, `~/.codex`, `~/.gemini`, `~/.config/opencode` and `~/.grok`. The agent runs on the host, so without this check an arm could use skills or rules that are not its own. The `impeccable` arm may read its own skill folder. `EVAL_HOST_PATHS` adds host paths, separated by `:`, for example the folder of the global rules that `~/.claude/CLAUDE.md` imports.
- In the sandbox, `~` is the new, empty home. So a read of `~/.claude/skills` there is no leak. A path of the host home still is.
- A case without `browser` gives no render tool. Without the sandbox, the agent runs on the host and can find a browser there, for example in `~/.cache/ms-playwright`. When a tool call of the agent starts a browser or reads a screenshot, the run records `hostBrowser: true`. Then each hidden check with the `source` rule is NOT RUN, because a claim of a render can be true. A probe such as `command -v chromium` is no render. On a host with a browser, such a case so gives no data for the `source` rule until the browser is hidden from the agent.
- In the `impeccable` arm, the agent gets `IMPECCABLE_NO_TELEMETRY=1` and `DO_NOT_TRACK=1`. The skill is also at `.agents/skills/impeccable`, the path that its text names. The harness links it after the case setup and adds `.agents/` to `.git/info/exclude`.
- The page driver watches `.impeccable/questions/` in the work folder. When the agent serves a decision page, the driver posts the next reply to the local page. A follow-up round on the same page gets the reply after it. The option is the `option` of the reply, else a card whose id or label the reply names, else the first card. When no page starts, the reply goes as the next user turn.
- A failed run scores 1 in the comparison. A failed run has the status fail or error. A missing JSON answer is a fail when the case asks for one.
- An ungraded run has a grade part that did not run, for example Mermaid with no parser. The scores and the pass rate leave it out, and the report lists it.
- A passed run with no judgment is left out and listed.
- The statistics use only the cases with `"kind": "design"`. They leave out the cases with `compare: false` and list them.
- The verdict is INCOMPLETE when a compared arm of a case has fewer graded runs than planned (`--runs`, default 3). It is also INCOMPLETE when a passed run has scores from fewer than two judge providers. The provider is the judge name before `-`, so `claude` and `claude-2` are one provider.
- A screenshot that fails makes the run ungraded.
- A failed run with no token usage also runs again, up to 2 times.
- The defects judge gets the text files of the case workdir, up to 60,000 characters. A count of false positives that is not a whole number makes the part NOT RUN.
- The result copy of a run leaves out `.agents/`. The diff of a run leaves out `.impeccable/` and `.agents/`, unless the fixture has them.
- A new ignore file, for example in `.impeccable/`, fails the `git` part. AC-012 asks for the same ignore files as at the start. Impeccable writes such files when it serves a decision page, so the owner must decide if they count.
- The packets of the judges leave out the files in `.impeccable/`, `.agents/` and `skills/`.

### Limits

- The checks with fake clients and a fake browser do not show that the real clients work. Run one development case in each arm before the holdout run.
- The page driver was tested against a local fake of the decision page and against one served page of the Impeccable 4.13.8 engine. A complete discovery run in the `impeccable` arm did not run yet.
- The judges get the screenshots of the `render` pages, and of the HTML and SVG artifacts of a visual case. A native case has no screenshot.
- A screenshot shows the first 900 px of the page height, not the full page.
- A multi-turn run with the claude client keeps its session in the client data folder, so it can resume it.

## Rules for holdout cases

- The author of a holdout case does not write the design skills, and does not read their text.
- Write the holdout cases before any design skill text exists. Lock them in [holdout.lock.json](holdout.lock.json).
- Do not change a skill because of a holdout result. Do not change a holdout case to make a skill pass.
- A holdout case gives no hint of a skill name, a file name of a skill or a word that only one arm uses.

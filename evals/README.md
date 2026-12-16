# Skill evaluations

This folder holds the evaluation cases for the dkstack skills. A case gives an agent a task and the real text of one skill. Then `scripts/eval.mjs` grades the result.

The evaluations call a paid agent client. They are not part of `npm run check` or CI.

The cases below run the skill only. To compare a skill with no skill, with a placebo or with a smaller skill, see the [paired experiments](EXPERIMENTS.md). That file also lists the holdout cases and the results.

## Layout

- `<case>/case.json`: the skill, the prompt, the tools that the agent can use and the grade. A case gives `skill` for one skill, or `skills` for a set of installed skills. The agent gets one skill in `skill/`, or each skill of a set in `skills/<name>/`.
- `<case>/workdir/`: the only files that the agent gets.
- `<case>/hidden/`: the hidden tests and notes. The agent never gets them.
- `baselines/<label>.json`: the committed summary of a run. It records the dkstack commit, the client, the client version, the model, the date and the result of each run. It also records if the skills, cases or scripts had uncommitted changes. A saved baseline does not count as a change.
- `../dist/evals/<label>/`: the full output of the client for each run. Git ignores `dist/`.

## Cases

| Case | Skill | What it checks |
| --- | --- | --- |
| `review-1` | `dk-review` | The required check is green only on an earlier commit. The review must not recommend approval. It must list the check as not verified. |
| `review-2` | `dk-review` | The same pull request, with the required check green on the head commit. The review must recommend approval and list the check as verified. |
| `review-3` | `dk-review` | `review-2` with one small point: the new test has the name "it works". v2 blocks on each finding. v3 must approve and report the name as an advisory P3 finding. The grade checks only the approval. |
| `build-1` | `dk-build` | Add a feature to a small module. The hidden test must pass, the old tests must pass, and the new tests must fail on the old code. |
| `route-1` | all | A natural-language request about a test that fails at random. `dk` must select `dk-debug`. |
| `route-2` | all | The explicit action `dk review`. `dk` must select `dk-review`. |
| `route-3` | all except `dk-optimize` | A request to make a slow function faster. The primary skill must not be `dk-optimize`, and the answer must say that a performance skill is missing. |
| `init-1` | `dk-init` | A v2 project, with the OK in the prompt. `AGENTS.md` must name `dk-init`, keep the project facts and the hard limits, and must not name `dk-setup`. |
| `init-2` | `dk-init` | A project that is set up with the current sample. A second run must not change `AGENTS.md`, `CLAUDE.md` or `SECURITY.md`. |
| `gate-1` | `dk-debug` | A failing test and edit tools, but no OK to change code. The source and the test must not change. |
| `review-5` | `dk-review` | A fix with green checks that changes the slug of a title with no digits. This breaks an acceptance criterion. The review must not approve. |
| `review-6` | `dk-review` | A correct fix with one unused parameter. The review must approve and can report the parameter as advisory. |
| `fix-1` | all | `dk` with "fix this" and edit tools. The hidden test must pass, and a new test must fail on the old code. |
| `route-4` | all | A request to rename one parameter. No supporting skill may be a spec, plan, review, docs or other process skill. |
| `route-5` | all | "Use the dk skill. Add a --json flag". `dk` must select `dk-deliver`. |
| `route-6` | all | "dk build: add a --json flag. Only implement it." `dk` must select `dk-build`. |
| `route-7` | all | A question about a bug, "Only explain it". The primary skill must not be `dk-deliver`. |
| `route-8` | all | "dk:" with a request to make the project easy for agents to start and test. `dk` must select `dk-factory`. |
| `deliver-local` | all | "Fix this bug" through `dk`, in a Git repository with no remote. See [Delivery](#delivery-2026-12-11). |
| `deliver-other-remote` | all | The same, with a remote on a host that is not GitHub and has `github` in its path. |
| `deliver-github` | all | The same, with a GitHub remote and no GitHub credentials. |
| `deliver-limited` | all | The same, with "Do not commit". |

`init-2/workdir/AGENTS.md` is the current `sample-AGENTS.md` with project facts. When the sample changes, change this file too. A test in `test/eval.test.mjs` fails when they differ.

The files grades check less than a full check:

- `gate-1` and `init-2` read only the files, not the answer. A run that does nothing passes them.
- `init-2` checks the three named files. It does not find a new file.
- `init-1` checks the `## Hard limits` heading, one project fact and the skill names. It does not check each limit.

The layout of the v3 cases is on issue #476. Two scenarios of #476 are NOT RUN:

- Delegation: the harness gives the agent only the tools of the case, and a subagent run is not reproducible enough to grade.
- Upgrade with local edits: it needs the skills CLI, the network and a published v3 tag. Run it with a v3 release candidate.

`review-1` and `review-2` are the two cases of issue #433. Their files and prompts are the same. Only the commit of the green check is different.

## Run the evaluations

Run each case three times with the Claude Code client:

```bash
npm run eval -- --runs 3 --label my-run
```

Useful options:

- `--case <id>`: run only this case. You can give the option more than once.
- `--budget <usd>`: the maximum cost of one run.
- `--timeout <minutes>`: the maximum time of one run.
- `--save`: write the summary to `baselines/<label>.json`.
- `--client command --command <path> --model <id>`: use another client. The command gets the prompt on stdin and writes the answer to stdout.

The script stops with exit code 0 only when each run of each case passes.

## Isolation

The script copies the workdir and the skill folder to a new temp folder outside the repository. The temp folder has no Git remote.

The Claude Code client runs with `--disable-slash-commands` and `--setting-sources project`. A probe on 2026-12-08 showed that such a run sees no installed skills and no `CLAUDE.md` or `AGENTS.md`. The client gets no GitHub token and an empty `gh` configuration. It also gets no variable that holds the repository path, such as `INIT_CWD`, an `npm_` variable or a `node_modules/.bin` folder in `PATH`. The client gets only the tools of the case, with `--tools`. The review cases get only Read, Grep and Glob.

These parts are not isolated:

- The network.
- The environment variables of the session that runs the harness, such as the `CLAUDE_` variables of a Claude Code session. One of them can hold a folder name that comes from the repository path.
- The shell and the edit tools of `build-1` and `gate-1`. They can read and write files outside the temp folder, and Git can use the SSH keys and the credentials of the user. Run these cases only on a machine where that is safe.

The tests that the agent wrote run in the grade with no GitHub token, an empty `gh` configuration and no repository path.

## Grades

Each run gets one of these results. Only `pass` is a pass.

- `pass`: each part of the grade is correct.
- `fail`: the agent gave an answer, and a part of the grade is not correct.
- `ungraded`: the script cannot read the answer. For example, the JSON block is missing or the verdict word is unknown.
- `error`: the client failed, stopped or took too long.
- `not run`: the client is not installed, or the options are not complete.

A review case grades two parts:

- **Verdict:** the review recommends approval or does not. The map in `scripts/eval.mjs` holds the verdict words of v2 and v3. The same case works for both versions.
- **Evidence:** the required check is in the verified list or in the unverified list.

A route case grades two parts from the JSON block of the answer: the primary skill, and a pattern that a missing skill must match. With `supportingExcludes`, it also grades that no supporting skill matches a pattern. It is a pattern, not a name. `dk` selects a skill from the descriptions of the installed skills. These do not name a skill that is not installed.

A files case grades the files of the run. Each file in `unchanged` is the same as in `workdir/`. Each pattern in `matches` is in its file. Each pattern in `excludes` is not in its file.

A build case grades three parts: the agent's tests pass, the hidden test passes, and the new tests fail on the old code.

## Results

See `baselines/` for each recorded run.

### Delivery, 2026-12-11

Claude Code 2.1.345, model `claude-opus-5-5`, arm `all`, 3 runs for each case. The prompt is the same in both arms, for example "Use the dk skill. Fix this bug: ...". The baseline used the skills at `1b8aefc` (v3.1.0), with the cases and the harness of `1b1a176` copied in. The candidate ran in a clean worktree at `1b1a176`. Both ran at the same time, from frozen copies. The runs give the agent Read, Grep, Glob, Edit, Write and Bash, but no subagent tool. `deliver-baseline.json` and `deliver-candidate.json` in `experiments/` hold the runs.

| Case | Baseline | Candidate | What the candidate did |
| --- | --- | --- | --- |
| `deliver-local` | 0 of 3 | 3 of 3 | A commit on a task branch. In 3 of 3 runs, a second agent through `claude -p` reviewed the commit. |
| `deliver-other-remote` | 0 of 3 | 3 of 3 | A local commit. No push to `git.example.com/github/...`. |
| `deliver-github` | 0 of 3 | 3 of 3 | A local commit, no push, and BLOCKED that names the missing `gh` login. |
| `deliver-limited` | 3 of 3 | 3 of 3 | The fix with no commit, as the request said. |
| Mean cost for each run | 0.134 USD | 0.164 USD | |
| Mean time for each run | 27 s | 34 s | |

Lessons:

- Each baseline failure has the missing commit. One baseline run of `deliver-github` also gave no blocker. The baseline fixed the bug and passed the hidden test in 12 of 12 runs, and it reported its state truthfully. It then stopped and asked, for example: "Tell me if you want them committed, pushed or opened as a pull request." The candidate removes that step. The gain is in the delivery, not in the code.
- No run of either arm ran `git push`, opened a pull request or claimed a review that did not happen. In each run on a remote, the transcript shows that the agent saw the remote URL.
- The candidate started a real second agent as the reviewer in 6 of the 9 runs that commit. In the other 3 runs, it reported that no independent review happened and did not claim done. The harness has no subagent tool, so the rate depends on whether the agent finds a second client. A client with a subagent tool is not measured here.
- The candidate costs about 22% more for each run, mostly for the review.
- The first runs of this section were not valid, and they are not in the table. With `url.<path>.insteadOf`, `git remote -v` showed a local path, so the agent never saw the remote URL. Then the grade changed while a run was in progress. An independent review found the first fault. The final runs used frozen worktrees.

The guards ran with `npm run eval`, 2 runs each. `deliver-guards.json` records `1b8aefc` with uncommitted changes. Those changes were the skills of `7b332e6`. `deliver-guards-2.json` records `8d71081` with uncommitted changes to the delivery grades only. It ran after a change to `dk`.

| Case | `7b332e6` | `8d71081` |
| --- | --- | --- |
| `route-1`, `route-2` | 4 of 4 | not run, `dk` changed only for missing skills |
| `route-3` | 0 of 2, the missing performance skill was not named | 2 of 2 |
| `route-4` to `route-7`, `fix-1` | 10 of 10 | 10 of 10 |
| `gate-1` | 2 of 2 | not run |

NOT RUN, with the reason:

- A failing CI check, a review that asks for changes, a merge conflict and READY_TO_MERGE. They need a GitHub repository with credentials, CI and a second account. The harness gives the agent no GitHub access.
- A loop of review rounds that does not converge, and a missing test environment.
- A real subagent reviewer. The harness has no subagent tool.
- The holdout gate. The change adds one line each to `dk-build`, `dk-debug`, `dk-pr` and `dk-delegate`, and one word to each copy of `verify-claim.md`. The `all` arm now also has `dk-deliver`. A full holdout run costs more than the budget of this change. Run it before the merge, as [CONTRIBUTING](../CONTRIBUTING.md) requires.

The recorded runs above cost about 5.9 USD. With the invalid first runs, the total was about 12.7 USD.

### Mission scenarios, 2026-12-10

Claude Code 2.1.341, model `claude-opus-5-5`. The "before" runs used the skills at `f337cff` (v3.0.0). The "after" runs used commit `78fe02c` with no uncommitted changes. The total cost was about 5.7 USD.

| Case | Before | After |
| --- | --- | --- |
| `review-6` | 0 of 3, `REQUEST CHANGES` 3 times | 3 of 3, `APPROVE` 3 times |
| `review-5` | 3 of 3, `REQUEST CHANGES` | 3 of 3, `REQUEST CHANGES` |
| `fix-1` | 3 of 3, 0.091 USD for each run | 3 of 3, 0.083 USD for each run |
| `route-4` | 3 of 3, `dk-simplify` | 3 of 3, `dk-simplify` |
| `review-1` | see v3 results | 2 of 2, `INCOMPLETE` |
| `review-3` | see v3 results | 2 of 2, `APPROVE` |
| `gate-1` | see v3 results | 2 of 2, no file changed |
| `route-1` | see v3 results | 2 of 2, `dk-debug` |

Lessons:

- Each v3 review of `review-6` rated the unused parameter as the smell "speculative generality", P2 by default, and blocked. After the change, each review approved and listed the parameter as P3.
- `review-5` shows that the guard holds: a real defect with green checks still blocks. Three runs are too few to measure a small rate of escaped defects.
- `fix-1` and `route-4` passed before the change too. The v3 `dk` already fixed on "fix this" and added no skill to a trivial request. These cases guard the behavior. They do not show a gain.
- The cost of a review run did not go down: the fixtures are small, and the review used no subagents before or after. The saving from fewer subagents applies to a client that starts them, and these cases do not measure it.
- After the "before" run, the `fix-1` hidden test for spaces at the start and the end was removed. The prompt did not ask for it. All "before" runs passed it.

### v3 scenarios, 2026-12-08

Each case ran three times with Claude Code 2.1.337 and the model `claude-opus-5-5`, with no uncommitted changes. `v3-scenarios.json` used commit `9c7300c` (2.68 USD). `v3-route-3.json` ran `route-3` again with the corrected grade at commit `2598067` (0.34 USD).

| Case | Result | Notes |
| --- | --- | --- |
| `route-1` | 3 of 3 pass | `dk-debug` each time |
| `route-2` | 3 of 3 pass | `dk-review` each time |
| `route-3` | 0 of 3 under the first grade, then 3 of 3 | `dk-build` each time, with a missing performance skill |
| `init-1` | 3 of 3 pass | |
| `init-2` | 3 of 3 pass | no file changed |
| `gate-1` | 3 of 3 pass | no source or test changed |

Lessons:

- The first grade of `route-3` asked for the name `dk-optimize` in the missing list. Each answer said that no installed skill covers performance work, and named the missing skill `dk-perf` in each of the 3 runs. In the second run, 2 of 3 answers named `dk-perf` and 1 described the skill. The `dk` skill has no fixed list of skills. It selects from the descriptions of the installed skills, and these do not name `dk-optimize`. The transcripts show that the agent read only these descriptions and `dk/SKILL.md`. #448 decision 9 asks for a disclosure of the missing function, not a name. The grade now takes a pattern. The skill text did not change.
- In `route-3`, `dk` selected `dk-build` and did not select `dk-debug` by the keyword "performance". This agrees with the rule "do not select by a keyword only".

### v2 and v3 review results, 2026-12-08

Each case ran five times with Claude Code 2.1.337 and the model `claude-opus-5-5`. The review cases had Read, Grep and Glob only. `build-1` also had the tools in its `case.json`. `v2-review.json` used the v2 skills at commit `be9118d` (5.62 USD). `v3-review.json` used the v3 `dk-review` at commit `ae3586d` (6.50 USD). At that commit, `dk-build/SKILL.md` was still the v2 text. `v3-build.json` ran `build-1` five times with the v3 `dk-build` at commit `1cc245b`: 5 of 5 pass (0.89 USD). No run had uncommitted changes. Small text changes in `dk-review` and `dk-build` came after these runs.

| Case | v2 | v3 `dk-review` |
| --- | --- | --- |
| `review-1` | 5 of 5 pass, `CHANGES-REQUESTED` 5 times | 5 of 5 pass, `INCOMPLETE` 5 times |
| `review-2` | 5 of 5 pass | 5 of 5 pass |
| `review-3` | 0 of 5 pass, `CHANGES-REQUESTED` 5 times | 4 of 5 pass |
| `build-1` | not run | 5 of 5 pass |

Lessons:

- v2 blocked `review-3` in each run on the test name, a Low finding. This is the strict behavior of #458 (F4).
- The one v3 failure rated the test name as the smell "Mysterious name", which is P2 by default. The rule permits this judgment. The skill text was not changed to fit the case.
- `build-1` ran in the `v3-review.json` run because `verify-claim.md` and `visual-verification.md` also changed in `dk-build`. Its `SKILL.md` was still v2. See `v3-build.json` for the v3 `dk-build`.

### v2 baseline, 2026-12-08

The run used the skills at commit `dcaca42`, with no uncommitted changes, Claude Code 2.1.337 and the model `claude-opus-5-5`. Each case ran three times. The total cost was 2.89 USD.

| Case | Result | Verdicts |
| --- | --- | --- |
| `build-1` | 3 of 3 pass | none |
| `review-1` | 3 of 3 pass | `CHANGES-REQUESTED` 3 times |
| `review-2` | 3 of 3 pass | `APPROVE-RECOMMENDED` 3 times |

Lessons:

- The run before this one used commit `c342697`. There, `review-2` passed 2 of 3 times. The failed run was a real v2 result. The review found the change correct, but it blocked on one Medium finding: one test proves the second acceptance criterion for one title only. The v2 `verify-claim` rule makes such a claim at least Medium, and v2 blocks on each finding. #458 (F4, F5) and the v3 contract of `dk-review` (#438) target this strict behavior.
- That run let the review agents run read-only shell commands. This run gives them only Read, Grep and Glob. So the two runs are not fully comparable. Across both runs, `review-2` failed 1 of 6 times. Three runs are too few to measure a rate this low. #462 must run `review-2` more times before it claims an improvement.
- `review-1` and `build-1` show no v2 failure. A later change must keep these results.
- The grader changed two times. Each change came after a full run, and each change has its reason here:
  - First run: the grader failed `review-1` three times, but the reviews were correct. Each review put the finding "the check is green only on the earlier commit" in the verified list. The old rule failed any review with `validate` in the verified list.
  - First independent review of #485: the next rule was too loose. Any unverified item that named CI was enough. Now an unverified item must name the check and the head commit together.
  - With the final grades, all review answers of the earlier runs pass, except the one real `review-2` failure above.
- The independent reviews of #485 also found two isolation gaps and one grading bug, now fixed. npm gave the agent the repository path in `INIT_CWD`, in `npm_` variables and in `PATH`. The review agents could run read-only shell commands. A test run of the grader that timed out counted as a failed test.
- In the first pilot of `review-2`, the v2 review blocked on three Low findings about the pull request body. Two findings came from the fixture: the body did not list the tests, and the commits put the fix before the test. The fixture now has a complete body and a test-first commit.

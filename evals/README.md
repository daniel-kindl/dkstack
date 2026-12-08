# Skill evaluations

This folder holds the evaluation cases for the dkstack skills. A case gives an agent a task and the real text of one skill. Then `scripts/eval.mjs` grades the result.

The evaluations call a paid agent client. They are not part of `npm run check` or CI.

## Layout

- `<case>/case.json`: the skill, the prompt, the tools that the agent can use and the grade.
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
- The shell of the build case. It can read files outside the temp folder.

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

A build case grades three parts: the agent's tests pass, the hidden test passes, and the new tests fail on the old code.

## Results

See `baselines/` for each recorded run.

### v2 and v3 review results, 2026-12-08

Each case ran five times with Claude Code 2.1.337 and the model `claude-opus-5-5`. The review cases had Read, Grep and Glob only. `build-1` also had the tools in its `case.json`. `v2-review.json` used the v2 skills at commit `be9118d` (5.62 USD). `v3-review.json` used the v3 `dk-review` at commit `ae3586d` (6.50 USD). Neither run had uncommitted changes.

| Case | v2 | v3 |
| --- | --- | --- |
| `review-1` | 5 of 5 pass, `CHANGES-REQUESTED` 5 times | 5 of 5 pass, `INCOMPLETE` 5 times |
| `review-2` | 5 of 5 pass | 5 of 5 pass |
| `review-3` | 0 of 5 pass, `CHANGES-REQUESTED` 5 times | 4 of 5 pass |
| `build-1` | not run | 5 of 5 pass |

Lessons:

- v2 blocked `review-3` in each run on the test name, a Low finding. This is the strict behavior of #458 (F4).
- The one v3 failure rated the test name as the smell "Mysterious name", which is P2 by default. The rule permits this judgment. The skill text was not changed to fit the case.
- `build-1` ran with v3 because `verify-claim.md` and `visual-verification.md` also changed in `dk-build`.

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

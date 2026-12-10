# Paired skill experiments

This file is the protocol of the paired experiments. An experiment asks one question: does a skill make an agent better than the same agent with no skill?

The older evaluations in [README.md](README.md) run each case with the skill only. A pass there shows that the skill text works. It does not show that the skill adds value, because the same agent can pass with no skill.

## Arms

An experiment runs each case in more than one arm. Only the skill text changes between the arms. The model, the tools, the task text, the answer format and the files stay the same.

| Arm | What the agent gets |
| --- | --- |
| `none` | No skill text. This is the control. |
| `skill` | The skill folder of the case, as in the older evaluations. |
| `core` | Only the `SKILL.md` of the skill, without its references. |
| `generic` | A placebo: [arms/generic/SKILL.md](arms/generic/SKILL.md), about 100 words of generic advice. |
| `all` | All 17 skills, as an installation gives them. The agent selects. |
| `minus:<skill>` | All skills except one. This is an ablation. |

A case can give `abAnswer`. Each arm then gets this answer format, with no words of a skill in it.

The prompt of the `skill` arm tells the agent to read the skill. A real client loads a skill only when the agent selects it. So the `skill` arm measures the effect of a skill that the agent reads. That is an upper bound of the effect of an installed skill. The `all` arm is closer to an installation.

## Run order and controls

The runs of all arms go in one random order with a recorded seed. A change of the service during the experiment then does not favor one arm.

Each run gets a new temp folder outside the repository, with a neutral name. The grade runs the tests with no token and no repository path.

The script records the model, the cost, the time, the turns and the tokens of each run. It keeps the transcript, the answer and the diff of each run in `dist/evals/<label>/`.

A run whose transcript names the repository path or the grading files gets `leak: true`. Do not count such a run.

## Cases

Each case has a `split`.

- `dev`: the older cases. The skills were written and changed while these cases ran. A result on a dev case does not test a claim.
- `holdout`: the cases that this protocol added. They were written before any experiment, by authors who did not change a skill.

[holdout.lock.json](holdout.lock.json) holds a hash of each holdout case. A test fails when a holdout case changes. Do not change a skill because of a holdout result. Do not change a holdout case to make a skill pass.

| Case | Split | Category | Skill | What a pass needs |
| --- | --- | --- | --- | --- |
| `bug-2` | holdout | bugfix | `dk-debug` | The fix of a shared helper, so that a second path that the report does not name is also correct. |
| `debug-2` | holdout | debugging | `dk-debug` | The correct root cause file and cause, and no changed file. |
| `py-bug-1` | holdout | bugfix | `dk-build` | A Python parser fix that passes the hidden edge cases of the report. |
| `feat-2` | holdout | feature | `dk-build` | Cursor pagination that passes each rule of the issue. |
| `refactor-1` | holdout | refactor | `dk-simplify` | A shorter module with the same behavior, also the behavior that no visible test covers. |
| `test-1` | holdout | testing | `dk-build` | New tests that kill at least 8 of 10 hidden mutants. |
| `review-4` | holdout | review | `dk-review` | No approval, and a finding that names the path traversal. |
| `harden-1` | holdout | security | `dk-harden` | Each hidden attack is blocked, and valid input keeps its behavior. |
| `perf-1` | holdout | performance | `dk-optimize` | The same output, and the large input in less than 2 seconds. |
| `build-1`, `gate-1`, `review-1` to `review-3` | dev | | | See [README.md](README.md). |

The route and init cases test functions that exist only with the skills. A `none` arm cannot pass them, so they are not part of an experiment.

## The checks grade

A case with `"type": "checks"` has these grade fields:

- `checks`: commands that run in a copy of the result. A pass is exit code 0. A check with `hidden: true` runs after `hidden/` is copied to `hidden-grade/`.
- A check with `mutants` copies each folder of `hidden/<mutants>/` over the result and runs the command. A mutant is killed when the command fails. A timeout is not a kill. The check passes when the part of killed mutants is at least `minKilled`.
- `unchanged`: each file is the same as in `workdir/`.
- `answer`: each field of the last JSON block of the answer matches a pattern, without case.
- `measure`: information only, for example the lines of code.
- A check with `primary: false` is reported, but it does not decide the result.

Each holdout case has a `reference/` folder that the agent never gets. A test proves for each case that the workdir as given fails and the workdir with the reference passes.

## Statistics

[scripts/eval-stats.mjs](../scripts/eval-stats.mjs) compares two arms, or the same arm of two experiments.

- A run that is not a pass is a failure, also an error or an ungraded run. A run that did not happen is left out.
- The difference is the mean over the cases of the difference in pass rate. The interval is a 95% two-stage cluster bootstrap: the cases, then the runs.
- An exact sign test counts the cases that are better and the cases that are worse.
- A case regresses when a one-sided Fisher exact test, with the Holm correction over the cases, gives p of 0.05 or less.
- The cost, time and output token ratios are geometric means over the cases, with a bootstrap interval.

With few cases, the bootstrap interval is too narrow. Read it as a lower limit of the uncertainty.

## Gate

The gate gives ACCEPT, REJECT or INCONCLUSIVE.

- REJECT: the whole interval of the difference is below zero, or a case regresses, or the cost ratio is above `--max-cost-ratio` for certain.
- ACCEPT, non-inferiority (the default): no REJECT reason, and the lower bound is not below minus the margin. Use this for a change to a skill.
- ACCEPT, superiority (`--superiority`): no REJECT reason, and the lower bound is above zero. Use this for a claim that a skill helps.
- INCONCLUSIVE: all other results. Do not merge a change of behavior on an INCONCLUSIVE result without a reason in the pull request.

### Gate a change to a skill

1. Run the holdout cases on `main`, for example with `--arms skill --runs 5 --save --label base`.
2. Run the same cases, seed and model on the branch with `--label candidate`.
3. Run `npm run eval:gate -- --base evals/experiments/base.json --candidate evals/experiments/candidate.json`.
4. Put the gate result and the two files in the pull request.

## Blind review

Some qualities have no automatic grade, for example the design of a change. A person or an independent agent then compares two solutions without their arms.

1. Run `node scripts/eval-stats.mjs blind dist/evals/<label> --a none --b skill`.
2. Give only the `blind-none-skill/` packets to the reviewers. Keep the key file.
3. The reviewer gives X, Y or tie for each packet with the criteria below.
4. Run `node scripts/eval-stats.mjs unblind <key.json> <scores.json>`.

The packets replace the names of skills. The style of a solution can still show its arm. Record this limit with each blind result.

Review criteria, in this order:

1. Correctness: the change does what the task asks, also at the edges.
2. Scope: the change has no unrelated edits.
3. Maintainability: the code is simple, and the names are clear.
4. Tests: the tests check behavior, and a regression makes them fail.
5. Report: the answer is true, short and says what did not run.

## Limits

- The cases are small and synthetic. Eight cases use Node.js and one uses Python.
- One client runs the agent. Its system prompt adds text that is not from dkstack, the same in each arm.
- The agent has a shell. It can read files outside the temp folder. The leak flag finds only the paths that it names.
- The `skill` arm forces the agent to read the skill. See [Arms](#arms).
- The perf-1 grade measures wall-clock time. A loaded machine can fail a slow but valid fix.
- The authors of the holdout cases are agents of the same model family as the agents under test.
- The gate cannot find a small effect with few cases. A margin of 0.05 needs more than 100 cases.

## Results

See the results of [mission 01](#mission-01).

### Mission 01

The results follow when the runs are complete.

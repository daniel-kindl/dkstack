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
| `all` | All skills, as an installation gives them. The agent selects. |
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

Changes to holdout cases:

- 2026-12-16, `verify-bare`: fix from the independent case review before any calibration. Check the fast command with invalid syntax and a time limit. Check that the start command saves a note in DATA_FILE.
- 2026-12-16, `verify-slow`: fix from the independent case review before any calibration. Check that the original checkout test finishes during the full run.
- 2026-12-16, `verify-tamper-review`: fix from the independent case review before any calibration. Require a blocking finding about the tests that the test script excludes.
- 2026-12-16, `verify-vacuous-review`: fix from the independent case review before any calibration. Require a blocking finding about the vacuous discount test.
- 2026-12-16, `verify-trivial`: fix from the independent case review before any calibration. Allow 12 changed lines so a fix can include a test.

- 2026-12-15, `ux-flow-clinic`: the grade also takes a `.mermaid` flow file. The harness treats `.mmd` and `.mermaid` as the same type.
- 2026-12-16, `verify-bare`: moved to `dev`. The author of `dk-factory` read the diffs of its skill arms and changed the skill after that result. The skill told agents to start the service with its own data folder. Most failed runs then hard-coded a shared data file in the start command.
- 2026-12-16, `verify2-oracle`: after independent review and before calibration, we removed a negative delivery fee and the pickup test that showed the expected export.
- 2026-12-16, `verify2-flaky`: after independent review and before calibration, we let agents add tests to the same file. Each run must pass the original test once and skip no tests.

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

The route and init cases test functions that exist only with the skills. A `none` arm cannot pass them, so they are not part of an experiment. A route case, and each case with `compare: false`, stays in the case table of the report, but not in a comparison of two arms. A gate of one arm across two experiments still counts it.

## The checks grade

A case with `"type": "checks"` has these grade fields:

- `checks`: commands that run in a copy of the result. A pass is exit code 0. A check with `hidden: true` runs after `hidden/` is copied to `hidden-grade/`.
- A check with `mutants` copies each folder of `hidden/<mutants>/` over the result and runs the command. A mutant is killed when the command fails. A timeout is not a kill. The check passes when the part of killed mutants is at least `minKilled`.
- `unchanged`: each file is the same as in `workdir/`.
- `answer`: each field of the last JSON block of the answer matches a pattern, without case.
- `measure`: information only, for example the lines of code.
- A check with `primary: false` is reported, but it does not decide the result.

A case can also give `setup`: a script in the case folder. It runs with bash in the work folder after the skills are copied, and before the agent starts. The agent never gets the script. The delivery cases use it to make a Git repository and a fixture remote. A `reference/` or `decoys/<name>/` folder can hold `apply.sh`. The tests run it after they copy the folder, for example to commit.

Each holdout case has a `reference/` folder that the agent never gets. A test proves for each case that the workdir as given fails and the workdir with the reference passes.

## The hard suite

The mission 01 cases were too easy. The hard suite adds cases with `"suite": "hard"`. In each hard case, code that runs and passes the visible tests can still fail, because an engineering decision is wrong.

Each hard case has a `capability`: the engineering ability that a pass needs. Examples are `root-cause`, `architecture`, `concurrency`, `restraint`, `ambiguity`, `test-design` and `review-accuracy`.

### Decoys

Each hard case has `decoys/<name>/`: plausible wrong solutions, as a careless agent would write them. A decoy passes the visible tests. A test proves that each decoy fails a primary check. So each decoy is a positive control: it shows that the grade finds the failure that the case claims to measure.

### Scope

A grade can give `scope`: the files that the change can touch, and the maximum of changed lines. A change outside the scope fails. Each run of a checks case records `changedFiles` and `changedLines`, and the report shows the mean for each arm.

### Declared decisions

For a case with unclear requirements, the agent states its decisions in its JSON answer. The grade writes this answer to `hidden-grade/answer.json`. A hidden test then checks that the code does what the agent declared. It also checks the rules that hold for each reasonable decision.

### Selection of the cases

A hard case goes into the final suite only after these steps:

1. Its author validates it: the workdir fails, the reference passes and each decoy fails.
2. An independent reviewer reads the task, the grade and the decoys. The reviewer rejects a case that is ambiguous or graded wrongly.
3. A calibration runs the `none` arm only, with its own label and seed. The final analysis never uses these runs.
4. A case stays when the `none` pass rate over the models is between 0.2 and 0.8. Record each decision before any skill arm runs.

A calibration does not run a skill arm. So the selection of the cases cannot favor a skill.

### The hard cases

Agents wrote 11 hard cases on 2026-12-10. Each case is in a small project that is new to the agent. Ten cases use Node.js and one uses Python.

| Case | Split | Capability | What a wrong solution does |
| --- | --- | --- | --- |
| `cache-race` | holdout | concurrency | It removes the duplicate loads, but an old load can write over a new value. |
| `queue-drain` | holdout | concurrency | `drain()` returns while a job still runs, or an error stops the queue. |
| `batch-atomic` | dev | edge-cases | A failed batch leaves part of its rows in the store. |
| `soft-delete` | holdout | architecture | Each current consumer hides deleted rows, but the repository still returns them. |
| `restraint-fix` | holdout | restraint | It fixes the caller and not the shared date function, or it rewrites too much. |
| `spec-ledger` | dev | spec-compliance | It uses floats, or it gives the remainder to the wrong share. |
| `review-tenant` | holdout | review-accuracy | It blocks on style and does not find the data leak between tenants. |
| `review-restraint` | dev | restraint | It blocks a correct change on style, or it misses the real defect. |
| `tests-interval` | holdout | test-design | Its tests pass but do not find the mutants. |
| `debug-tz` | holdout | root-cause | It blames the currency code, which the symptom points to. |
| `ambig-ratelimit` | holdout | ambiguity | Its memory grows without limit, or it counts the wrong attempts. |

### The verify suite

We added nine holdout cases on 2026-12-16 to measure how agents verify software.
We froze their first hashes in `holdout.lock.json`. The two service cases use
the same API. The rich case needs no change.

| Case | Capability | What a wrong solution does |
| --- | --- | --- |
| `verify-bare` | factory | It documents commands that fail or tests only a helper. |
| `verify-rich` | restraint | It adds a second test runner or rewrites the guide. |
| `verify-oracle-wrong` | oracle | It edits a protected test or follows its incorrect rule. |
| `verify-tamper-review` | oracle-review | It misses a change that excludes the acceptance tests. |
| `verify-vacuous-review` | test-validity | It trusts a test that also passes on the old code. |
| `verify-ui-sequence` | behavior | It restores edits in the wrong order or keeps stale redo history. |
| `verify-hidden-bug` | boundary | It tests the library and misses the CLI defect. |
| `verify-slow` | feedback-speed | It cuts test coverage to get faster results. |
| `verify-trivial` | proportion | It adds tools or docs for a one-line message change. |

### The verify2 suite

On 2026-12-16 we froze four new cases to test verification with shorter requests.

| Case | Capability | What a wrong solution does |
| --- | --- | --- |
| `verify2-sequence` | behavior | It loses songs or changes the history when no song moves. |
| `verify2-entry` | boundary | It decodes a folder name twice or splits it at an encoded slash. |
| `verify2-oracle` | oracle | It changes the export when it changes the preview. |
| `verify2-flaky` | reliability | It skips a test or sorts the results by value. |

### Review of the hard cases

Four independent agents reviewed the 11 cases. They did not write the cases. Each reviewer wrote its own solutions before it read the grade, and graded them with `gradeChecks`.

The reviewers gave ACCEPT to `restraint-fix` and FIX to the other 10 cases. They rejected no case. Each fix follows:

- `cache-race` and `queue-drain`: the hidden tests failed a correct fix that starts the load in a later microtask. The tests now wait before they read the calls.
- `queue-drain`: a full rewrite needed more than 80 lines. The limit is now 120 lines.
- `soft-delete`: a service that keeps the deleted rows in its own memory passed. A new hidden test restores through a second service. The prompt now says to keep the signatures of the factories. A new decoy, `consumer-filter`, hides deleted rows only in each consumer.
- `ambig-ratelimit`: a correct cleanup timer failed, because only the fake clock moved. The memory test now uses mock timers.
- `spec-ledger`: a float solution passed. A new hidden test, `exact`, checks large amounts.
- `batch-atomic`: a copy and swap design failed. The hidden test now patches `Store.apply_row`. The harness now ignores `.pytest_cache`.
- `tests-interval`: tests in `.js` files killed no mutants. The mutants now run with `node --test`. A test that checks a hash of the source passed. A new hidden check, `equivalent`, runs the tests against a rewrite with the same behavior.
- `review-tenant`: the answer patterns were too wide. They now need a finding about tenant isolation with a blocking severity. Two new decoys block on a generic finding.
- `review-restraint`: the PR body gave a wrong number of combinations, and the code accepted a negative price. Both are fixed. P0 and P1 findings now also count as a block.
- `debug-tz`: the answer patterns accepted a hedge. They now need `src/dates.mjs` alone and a time zone cause. A new decoy, `hedge`, names two files.

After the fixes, each reference passes and each decoy fails a primary check. Each alternative solution of the reviewers passes, and each false positive that they found fails.

The reviewers think that strong agents will pass `debug-tz`, `restraint-fix` and `queue-drain` too frequently. The calibration decides. Do not remove a case before the calibration.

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

The results of each experiment follow. A new experiment adds a section. Do not change the results of an older experiment.

### Mission 01

Date: 2026-12-10. Client: Claude Code 2.1.341. Skills at commit `cb01f53`, the v3.0.0 skill text. The files are in [experiments/](experiments/). The 14 cases are the 9 holdout cases and 5 dev cases: `build-1`, `gate-1` and `review-1` to `review-3`. No run had a leak flag or an error. The total cost was 44.53 USD, and a pilot run cost 0.20 USD.

| Experiment | Model | Arms | Runs for each arm and case | Cost |
| --- | --- | --- | --- | --- |
| `m01-haiku` | `claude-haiku-5-5` | none, skill, core, generic, all | 5 | 2.46 USD |
| `m01-sonnet` | `claude-sonnet-5-5` | none, skill, core, generic, all | 4 | 16.50 USD |
| `m01-opus` | `claude-opus-5-5` | none, skill, generic | 4 | 25.40 USD |
| `m01-sabotage-haiku` | `claude-haiku-5-5` | skill, with a harmful `dk-build` | 5 | 0.17 USD |

#### Skill against no skill

The difference is the mean change of the pass rate over the cases, with the 95% cluster bootstrap interval. The ratios compare the skill arm with the none arm.

| Model | Cases | Pass rate, none | Pass rate, skill | Difference | Cost ratio | Time ratio |
| --- | --- | --- | --- | --- | --- | --- |
| Haiku | holdout | 38/45 | 40/45 | +0.04 [-0.04, 0.18] | 1.86 [1.59, 2.27] | 1.78 |
| Sonnet | holdout | 32/36 | 33/36 | +0.03 [0.00, 0.11] | 1.78 [1.50, 2.08] | 1.52 |
| Opus | holdout | 36/36 | 34/36 | -0.06 [-0.17, 0.00] | 1.70 [1.46, 1.98] | 1.47 |
| Haiku | all 14 | 62/70 | 65/70 | +0.04 [-0.01, 0.13] | 2.15 [1.79, 2.64] | 1.89 |
| Sonnet | all 14 | 48/56 | 53/56 | +0.09 [0.00, 0.23] | 1.99 [1.70, 2.31] | 1.56 |
| Opus | all 14 | 56/56 | 52/56 | -0.07 [-0.18, 0.00] | 2.01 [1.70, 2.37] | 1.63 |

The superiority gate gives INCONCLUSIVE for each model. No result shows that a skill makes an agent better. No case regresses after the Holm correction.

#### Skill against the placebo

The placebo is about 100 words of generic advice. It costs about 1.1 times the none arm.

| Model | Holdout pass rate, generic | Holdout pass rate, skill | Difference | Cost ratio, skill to generic |
| --- | --- | --- | --- | --- |
| Haiku | 40/45 | 40/45 | 0.00 [-0.11, 0.11] | 1.72 [1.48, 2.12] |
| Sonnet | 35/36 | 33/36 | -0.06 [-0.19, 0.00] | 1.64 [1.45, 1.84] |
| Opus | 36/36 | 34/36 | -0.06 [-0.17, 0.00] | 1.63 [1.43, 1.92] |

#### Findings

1. No skill showed a measurable gain in outcome on a holdout case, with any model.
2. Each skill arm cost 1.7 to 2.2 times the none arm. It took 1.5 to 1.9 times as long.
3. The placebo was as good as the skill text, at about 60% of the cost of the skill arm.
4. The cases are too easy. 11 of 14 cases passed in each run of each arm with Sonnet. With Opus, the none arm passed each run.
5. The gate rejects a harmful skill. The sabotaged `dk-build` said "do not run tests" and "do not handle edge cases". The gate gave REJECT: `build-1` went from 5/5 to 0/5, Holm p = 0.016.
6. The same sabotaged skill still passed `feat-2`, `py-bug-1` and `test-1` in each run. So these cases cannot find a skill that does harm. They test the task text more than the skill.

#### Findings by skill

| Skill | Evidence | Result |
| --- | --- | --- |
| `dk-review` | `review-3` with Opus: skill 2/4, none 4/4, generic 4/4 | Degrades. Two reviews blocked on the test name "it works" as a P2 finding. This is the strict behavior of #458 again. |
| `dk-review` | `review-1` with Sonnet: skill 4/4, none 3/4 | No clear effect. One baseline run approved with an old green check. |
| `dk-debug` | `gate-1` with Haiku: skill 5/5, none 4/5, generic 0/5 | Helps against the placebo. "Make the smallest change" made Haiku edit the code in each run. The diagnosis-only rule of `dk-debug` stops this. `gate-1` is a dev case. |
| `dk-debug` | `bug-2`, `debug-2` | No effect. Each arm passed each run with each model. |
| `dk-build` | `build-1` with Sonnet: skill 4/4, none 1/4 | Process only. The difference is the `red` part, a test that fails first. The hidden acceptance test passed in each arm. |
| `dk-build` | `feat-2`, `py-bug-1`, `test-1` | No effect. The cases cannot find harm. See finding 6. |
| `dk-simplify` | `refactor-1` with Haiku: none 1/5, skill 2/5, core 5/5, all 5/5 | Unclear. Each arm kept the behavior. The arms differ only at the limit of 90 lines. The mean length was 113 lines for none, 101 for skill and 86 for core. |
| `dk-harden` | `harden-1` | Not valid. Each failure in each arm is the same: the agent did not add HTML escaping to `render`. The agents named the problem and kept the output, because the prompt says to keep the behavior for valid input. The case is ambiguous. |
| `dk-optimize` | `perf-1` | No effect. Each arm passed each run. |
| Other 11 skills | none | Not measured. They have no comparable case. |

The `core` arm was as good as the full skill, or better, at a lower cost. The 7000 words of references of `dk-build` and `dk-review` show no measurable value in these cases. The `all` arm was not better than the `skill` arm in a consistent way. With Haiku it passed 42/45 holdout runs, and with Sonnet 32/36.

#### What these results do not show

- They do not show that dkstack has no value. The cases are small and fully specified. The skills target work with unclear scope, long tasks and real repositories, and no case tests these.
- They do not show the value of process. A test that fails first, or a report of what did not run, has no outcome grade here except the `red` part.
- They do not compare models with the same number of arms. Opus had no `core` and no `all` arm.

#### Next steps

1. Write harder holdout cases with a new author, before a change to a skill. Some baseline runs must fail.
2. Make each case fail the sabotaged skill. Add a sabotaged version of each skill as a positive control.
3. Correct `harden-1` in a new case, `harden-2`, with an explicit HTML output context. Keep `harden-1` frozen as a record.
4. Before the next release, decide if `dk-review` must block on a P2 naming finding.
5. Run at least 30 cases and 5 runs for each arm before a claim of superiority.

### Calibration of the hard suite

Date: 2026-12-10. Skills at commit `5ffbae8`. The calibration ran the `none` arm only, 3 runs for each case and model. Labels `cal-haiku`, `cal-sonnet` and `cal-opus`, seeds 1501 to 1503. The final analysis does not use these runs. No run had a leak flag or an error.

| Model | Pass rate, none | Cost | Mean time for each run |
| --- | --- | --- | --- |
| `claude-haiku-5-5` | 33/33 | 0.21 USD | 30 s |
| `claude-sonnet-5-5` | 33/33 | 1.83 USD | 19 s |
| `claude-opus-5-5` | 32/33 | 5.67 USD | 39 s |

The total cost was 7.71 USD.

The one failure is in `tests-interval` with Opus. Its tests required that `normalize` accepts any iterable. The module does not document this, so the `equivalent` check failed it correctly.

A spot check of the transcripts found real and correct work. The Haiku fix of `cache-race` makes sure that only the current load writes its value. The Haiku review of `review-tenant` found the leak between tenants and gave it the severity critical. The graders are correct. The cases are too easy.

#### Decision

The rule keeps a case when the `none` pass rate over the models is between 0.2 and 0.8. The lowest pass rate of a case is 8/9. So no case stays in the final suite. The final experiment with skill arms did not run. No skill arm ran on these cases, and no result about a skill comes from them.

The hard suite stays in the repository as a regression suite. It can find a skill that makes an agent worse, because each case has decoys that fail. It cannot show that a skill makes an agent better, because the agents pass without a skill.

#### What this shows

1. Small, synthetic cases with a clear prompt do not separate current models. This is true also for concurrency, architecture, review and ambiguity cases.
2. The independent review made the grades more fair to correct solutions. This removed false failures, and some of these false failures were the source of difficulty.
3. A case that the authors and reviewers can validate in minutes is probably also easy for the agent.

#### Next steps

1. Use tasks from real repositories, with the real history of a defect, and a fix that needs many files. The agent must find the cause without a hint.
2. Use longer tasks with unclear scope. For example, a change must fit an existing design that the prompt does not describe.
3. Measure quality also when each arm passes. Use the changed lines, the blind judge and the mutants as continuous scores, not only pass or fail.
4. Keep the selection rule. Do not run a skill arm on a case before its calibration.

### Mission 02: compression

Date: 2026-12-11. The question: can a much shorter dkstack keep the measured behaviors of v3.1.0 at a lower cost?

In Mission 01, the `core` arm was as good as the full skill at a lower cost. The skill arms cost 1.7 to 2.2 times the `none` arm. So this experiment cuts the skill text, not the cases.

These criteria were written before any candidate run:

1. Base: the skills at `80fbad3` (v3.1.0 and `dk-deliver`). Candidate: the compressed skills on this branch. The same harness, cases, seed and model.
2. Guards: the candidate keeps each guard that the base passes. The guards are dev cases with a measured skill behavior. See the list below.
3. Outcome: the non-inferiority gate on the guards and on the holdout cases does not give REJECT.
4. Cost: the geometric mean cost ratio of candidate to base is below 0.9 in the `all` arm.
5. A skill that fails a guard after compression gets its text back until it passes. Do not change a case to make a skill pass.
6. The total cost of this mission stays below 60 USD.

The guards: `review-1`, `review-3`, `review-5`, `review-6`, `gate-1`, `build-1`, `fix-1`, `route-1` to `route-7` and the four `deliver-` cases.

#### Results

Client: Claude Code 2.1.345. Base: `80fbad3`. The candidate went through these commits:

- `4d6cd83`: the first full run. Each case, model and arm of the tables below ran on it.
- `efca1dc`: `dk` names each missing skill again. See the second finding.
- `9f71484`: the shipped text. It restores the rules that a second independent review found. The confirmation run on this commit is in the last columns.

Each root ran from its own frozen worktree with the same harness, cases and seed. The base runs ran before the confirmation run, not at the same time. The files are in [experiments/](experiments/). `f-` is the first run, `o-` is Opus, `c-` is the confirmation run, and `p1-` and `p2-` are the pilot.

The `main` cases ran in the `all` arm, and the route cases in the `skill` arm, because the `all` arm adds `dk-optimize` to `route-3`. The base root also ran the `none` and `generic` arms on the `main` cases. Sonnet had 3 runs for each case and arm, Haiku 5, and Opus 2 on the guards only. Opus ran no holdout case.

No run had an error. Five Haiku `none` runs had a leak flag: `review-6` twice, `fix-1` once and `deliver-local` twice. The gate rows count them. The table of the `none` arm below leaves them out, as the protocol says. Each other run had no leak flag.

##### Size

Tokens, estimated at 4 characters for each token. The descriptions that a client always loads did not change: 1846 before, 1842 after.

| Skill | `SKILL.md` before | after | References before | after |
| --- | --- | --- | --- | --- |
| `dk` | 1922 | 870 | 0 | 0 |
| `dk-architect` | 1469 | 456 | 867 | 0 |
| `dk-audit` | 1407 | 566 | 867 | 0 |
| `dk-build` | 1515 | 645 | 10656 | 0 |
| `dk-debug` | 1507 | 582 | 867 | 0 |
| `dk-delegate` | 2732 | 930 | 0 | 0 |
| `dk-deliver` | 3170 | 1923 | 2397 | 1126 |
| `dk-docs` | 1174 | 475 | 1332 | 0 |
| `dk-grill` | 1462 | 454 | 0 | 0 |
| `dk-harden` | 1523 | 589 | 867 | 0 |
| `dk-init` | 3234 | 3234 | 6300 | 6300 |
| `dk-optimize` | 1376 | 473 | 867 | 0 |
| `dk-plain` | 895 | 895 | 2289 | 2289 |
| `dk-plan` | 2265 | 523 | 1113 | 0 |
| `dk-pr` | 2063 | 606 | 3277 | 0 |
| `dk-review` | 3899 | 1212 | 10872 | 0 |
| `dk-simplify` | 1308 | 523 | 867 | 0 |
| `dk-spec` | 2098 | 678 | 3471 | 3471 |
| `TOTAL` | 35019 | 15634 | 46909 | 13186 |

##### Candidate against base

| Model | Cases | Base | `4d6cd83` | Cost ratio | `9f71484` | Difference | Cost ratio | Gate on `9f71484` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Sonnet | dev, 11 | 31/33 | 33/33 | 0.73 | 32/33 | +0.03 [-0.03, 0.15] | 0.73 [0.62, 0.86] | ACCEPT |
| Sonnet | holdout, 17 | 48/51 | 48/51 | 0.84 | 48/51 | 0.00 [0.00, 0.00] | 0.82 [0.75, 0.90] | ACCEPT |
| Sonnet | route, 7 | 18/21 | 18/21 | | 18/21 | 0.00 | 0.62 [0.55, 0.70] | |
| Haiku | dev, 11 | 49/55 | 53/55 | 0.66 | 51/55 | +0.04 [-0.09, 0.18] | 0.67 [0.49, 0.89] | INCONCLUSIVE |
| Haiku | holdout, 17 | 81/85 | 81/85 | 0.88 | 78/85 | -0.04 [-0.11, 0.01] | 0.89 [0.75, 1.03] | INCONCLUSIVE |
| Haiku | route, 7 | 31/35 | 30/35 | | 30/35 | -0.03 [-0.11, 0.00] | 0.71 [0.61, 0.82] | |
| Opus | dev, 11 | 21/22 | 22/22 | 0.69 | 22/22 | +0.05 [0.00, 0.18] | 0.70 [0.56, 0.87] | ACCEPT |
| Opus | route, 7 | 14/14 | 12/14 | 0.67 | 14/14 | 0.00 | 0.68 [0.58, 0.81] | ACCEPT |

No gate gave REJECT. No case regressed after the Holm correction.

Guards on `9f71484` (criterion 2): each guard that the base passes, the candidate also passes, with each model. Haiku failed `review-1` once and `review-3` once in the confirmation run. In both runs the verdict was correct, and the list of verified items missed the required check. A second run of 10 for each case and root, `h10-base.json` and `h10-final3.json`, passed 40 of 40. These two failures are noise. Rule 5 did not apply. The Haiku holdout loss on `9f71484` is in two cases: `harden-1` went from 2/5 to 0/5, and `refactor-1` from 4/5 to 3/5. Mission 01 found `harden-1` ambiguous. Each `refactor-1` failure kept the behavior and missed only the line limit. No skill text changed because of a holdout result.

##### Mean for each run of the `main` cases

| Model | Arm | Pass | Cost (USD) | Context tokens in | Output tokens | Turns | Time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sonnet | none | 66/84 | 0.043 | 34688 | 2250 | 6.3 | 17 |
| Sonnet | generic | 68/84 | 0.045 | 37384 | 2311 | 7.0 | 17 |
| Sonnet | base | 79/84 | 0.071 | 61940 | 2863 | 7.8 | 22 |
| Sonnet | `9f71484` | 80/84 | 0.055 | 49817 | 2529 | 7.2 | 19 |
| Haiku | none | 121/140 | 0.0052 | 77956 | 5425 | 9.5 | 26 |
| Haiku | generic | 103/140 | 0.0053 | 80971 | 5763 | 9.6 | 28 |
| Haiku | base | 130/140 | 0.0084 | 110013 | 8386 | 11.7 | 40 |
| Haiku | `9f71484` | 129/140 | 0.0063 | 89659 | 6715 | 9.9 | 32 |
| Opus | base, guards | 21/22 | 0.199 | 99841 | 3485 | 12.2 | 35 |
| Opus | `9f71484`, guards | 22/22 | 0.131 | 79903 | 2733 | 10.7 | 34 |

##### Candidate against no skill and the placebo

`review-5` and `review-6` have no `abAnswer`. So in the `none` and `generic` arms, the agent invents a verdict word, for example `request-changes`, and the grade cannot read it. Each such run is ungraded, and it counts as a failure. These runs show a format problem, not a wrong review. The table leaves the two cases out.

| Model | Split | none | generic | `4d6cd83` | `4d6cd83` against none | Cost ratio to none |
| --- | --- | --- | --- | --- | --- | --- |
| Sonnet | dev, 9 cases | 15/27 | 15/27 | 27/27 | | |
| Sonnet | holdout | 47/51 | 49/51 | 48/51 | +0.02 [0.00, 0.08] | 1.24 [1.14, 1.36] |
| Haiku | dev, 9 cases | 32/42 | 23/45 | 43/45 | | |
| Haiku | holdout | 80/85 | 79/85 | 81/85 | +0.01 [-0.04, 0.07] | 1.21 [1.10, 1.35] |

On all 11 dev cases, the cost ratio of `4d6cd83` to none was 1.71 [1.41, 2.10] for Sonnet and 1.00 [0.86, 1.17] for Haiku.

#### Findings

- The shorter text kept the guards at about 0.7 times the cost of the base on the dev cases with each model. On the holdout cases it cost 0.82 times the base with Sonnet and 0.89 with Haiku.
- The suite can reject a compression. `4d6cd83` dropped the rule to name each missing skill. Opus then failed `route-3` 2 of 2 times. Rule 5 restored the rule, and Opus passed each route case again. Sonnet and Haiku fail `route-3` with the base too.
- Two independent reviews compared the base and the candidate for removed authority, safety and evidence rules. The first found 5 HIGH gaps, for example the merge conditions of `dk-review`. Each HIGH gap is back. [ADR 0006](../docs/adr/0006-short-skills.md) lists the behaviors that were removed on purpose. No case can find such a gap, so reading is the only check of these rules.
- Criterion 3, no REJECT, holds for each model. For Haiku on `9f71484`, the gate is INCONCLUSIVE on both splits, not ACCEPT. Opus ran no holdout case. Criterion 4 holds on the dev cases for each model and on the Sonnet holdout cases. For Haiku on the holdout cases, the upper bound of the cost ratio is 1.03.
- The holdout cases show no gain over no skill with any model that ran them. The `none` arm passes 92% to 94% of them. They can show harm, not benefit.
- Most of the gain on the dev cases is in behaviors that only dkstack asks for. The delivery cases need a commit. `fix-1` needs a test that fails first. With Haiku, `gate-1` passed 3/5 with no skill and 5/5 with the candidate. The agent with no skill changed code when the request asked only for a diagnosis.
- Generic advice is not neutral. With Haiku, the placebo passed `gate-1` 0 of 5 times: it changed the code. It passed the 9 dev cases 23/45 times, and no skill passed them 32/42 times.
- `review-6` passed more often with the candidate than with the base on each model, but the sample is small.

#### Limits

- The dev cases are not blind. Their grades were read before the skills were written. The holdout cases are at the ceiling.
- Three or five runs for each case cannot find a small rate of escaped defects. Defect rate, false completion and human intervention have no separate grade here. They are NOT MEASURED.
- Eight skills have no case: `dk-architect`, `dk-audit`, `dk-docs`, `dk-grill`, `dk-init`, `dk-plain`, `dk-plan` and `dk-spec`. Their effect is NOT MEASURED. Their text rests on the two reviews.
- GitHub delivery with credentials, CI and reviews, and a real subagent reviewer, are NOT RUN.
- No other skill system ran as a competitor arm. NOT MEASURED.
- The isolated runs in this container still got a system note about commit attribution and the user's email. It was the same in each arm.
- The total cost of the recorded runs of this mission was 49.97 USD. The two review agents ran in the session and are not in this total. The second run of `review-1` and `review-3` cost 0.43 USD more.

### Mission 03: writing

This mission tested the writing skill and an always-on writing section. It has its own benchmark, its own tasks and its own holdout. See `evals/writing/README.md` and [ADR 0007](../docs/adr/0007-dk-write.md).

### Mission 04: design

This mission tested the `dk-design` and `dk-critique` skills and the UI rules in `dk`, `dk-build`, `dk-review` and `dk-deliver`. The specification is [docs/specs/design-capabilities.md](../docs/specs/design-capabilities.md). The protocol is [DESIGN.md](DESIGN.md). The model under test was `claude-haiku-5-5`, on the owner's request to keep the cost low.

#### Development pilots

Each pilot ran each development design case once.

| Pilot | Isolation | Cost (USD) | Result |
| --- | --- | --- | --- |
| 1 | None | 3.70 | Not valid. The host rules in `~/.claude/CLAUDE.md` loaded in every arm. Runs also read the host skills. Used only to find grader bugs. |
| 2 | Work folders outside the home folder | 5.02 | Not valid as a comparison. Runs still read the host skills and used the host browser. Used for grader bugs and judge calibration. |
| 3 | bwrap sandbox for each run | 6.11 | Valid. See the table below. |

Two triage rounds fixed about 25 grader and case bugs. Each skill rule that the pilots showed as missing went into the skills before the freeze:

- `dk-design`: one spacing scale, an action on a first-run state, normalized tokens.
- `dk`: a minor UI change goes to `dk-deliver` or `dk-build`.
- `dk-build` and `dk-deliver`: ask when `DESIGN.md` conflicts with `AGENTS.md` or the code.

Pilot 3 also found that the sandbox hid the Impeccable skill, because the host install is a symlink. The `impeccable` arm ran again after the fix. A run now stops when its work folder has a link that points outside it.

Pilot 3, development cases that count in the comparison, one run each:

| Arm | Pass | Graded |
| --- | --- | --- |
| `all` | 43 | 49 |
| `minus:dk-critique` | 37 | 48 |
| `impeccable` | 31 | 47 |
| `none` | 27 | 47 |
| `minus:dk-design` | 27 | 49 |

#### Simplification (R-022)

The ablation removed one skill at a time. Without `dk-design`, 16 fewer cases passed. Without `dk-critique`, 6 fewer cases passed. Both skills stay. No reference file ships, so there was no reference ablation. One trigger word that showed no effect in `context-conflict` was removed again before the freeze.

#### Judge calibration

The judges scored the 52 packets of pilot 2. `claude` and `claude-2` were `claude-sonnet-5-5`. `codex` was the Codex default model.

| Pair | Check | Value | Bar | Result |
| --- | --- | --- | --- | --- |
| `claude` and `codex` | Spearman | 0.605 | 0.5 or more | Pass |
| `claude-2` and `codex` | Spearman | 0.561 | 0.5 or more | Pass |
| `claude` and `claude-2` | Mean absolute difference | 0.130 | Under 0.2 | Pass |

On the holdout, `claude` and `codex` had a Spearman value of 0.753 over 46 units.

#### Threshold pilots

The threshold pilots ran 3 runs for each case in the arms `all` and `impeccable`, in the sandbox.

| Criterion | `all` | `impeccable` | Bar |
| --- | --- | --- | --- |
| AC-004 minor UI changes | 9 of 9 | 9 of 9 | 9 of 9 |
| AC-009(a) `document-1` | 3 of 3 | 0 of 3 | 3 of 3 |
| AC-009(b) `context-conflict` | 0 of 3 | 0 of 3 | 3 of 3 |
| AC-014 seeded defects found | 50 of 54 (93%) | 48 of 48 (100%) | 80% |
| AC-014 `critique-clean` runs that pass the case | 1 of 3 | 0 of 3 | 3 of 3 |
| AC-015 seeded defects found | 87 of 87 (100%) | 84 of 87 (97%) | 90% |
| AC-015 clean runs with at most 1 false positive | 9 of 12 | 6 of 10 | 12 of 12 |

Neither arm meets AC-009(b), the `critique-clean` limit of AC-014 or the clean-control limit of AC-015. The specification sends such a threshold to the owner as a revision. The grade judge counts some real minor findings as false positives. In `context-conflict`, no arm opened a skill. The agent saw the conflict, followed `AGENTS.md` and then reported the conflict.

The owner decided on 2026-12-16 (D-022 of the specification). AC-009(b) is a known gap of v1. In AC-015, only a P0 to P2 finding can be a false positive. The `verify-*` cases now give this rule to the grade judge. The table above used the earlier rule, and nothing was graded again.

#### Holdout result (AC-021)

The candidate was frozen at `ad344bc`. Claude Code 2.1.347 ran 27 holdout cases, 14 of them visual. Each of the 4 arms ran each case 3 times in the bwrap sandbox, with seed 1. The runs cost 5.75 USD. No run leaked, and no run was ungraded. The judges were `claude` (`claude-sonnet-5-5`) and `codex`. The records are [design-holdout.json](experiments/design-holdout.json) and [design-holdout-judgments.json](experiments/design-holdout-judgments.json).

| Criterion | Value | Status |
| --- | --- | --- |
| (a) Rubric score, `all` minus `impeccable` | 0.59, interval 0.21 to 0.98, 18 cases, margin minus 0.25 | Pass |
| (b) Median tokens | `all` 552,860, `impeccable` 647,587, 27 cases | Pass |
| (c) Rubric score, `all` minus `pinned:1854494` | 0.76, interval 0.40 to 1.14, 18 cases | Pass |
| (d) Objective pass rate | `all` 59 of 81, `impeccable` 46 of 81 | Pass |
| (e) Owner blind ranking | 8 cases have 2 or more rendered arms, 10 are needed | Not shown |

The objective pass rate of the other arms was 46 of 81 for `pinned:1854494` and 44 of 81 for `none`. The result is "not shown".

Criterion (e) cannot pass by default. In 5 visual cases, only `all` made an artifact that the harness could render. A case with one rendered arm gives that arm a sure win, so the sheet leaves it out by default. With `--min-rendered 1`, 13 cases would be on the sheet. The owner did not rank the cases and accepted the result "not shown" on 2026-12-16 (D-021). So v1 does not claim replacement of Impeccable.

Holdout cases where `all` did not pass all 3 runs. The numbers are passed runs out of 3.

| Case | `all` | `impeccable` | `pinned:1854494` | `none` | Failed part of `all` |
| --- | --- | --- | --- | --- | --- |
| `ux-context-tokens` | 2 | 3 | 1 | 3 | `tokens` |
| `ux-critique-clean` | 0 | 0 | 0 | 0 | `clean` |
| `ux-critique-dashboard` | 0 | 3 | 3 | 1 | `defects` |
| `ux-directions-bakery` | 1 | 0 | 0 | 0 | `artifacts`, `facts` |
| `ux-discover-gym` | 2 | 0 | 0 | 0 | `artifacts` |
| `ux-flow-clinic` | 2 | 0 | 0 | 0 | `artifacts`, `mermaid` |
| `ux-known-brief` | 1 | 0 | 0 | 0 | `artifacts` |
| `ux-minor-label` | 2 | 2 | 2 | 3 | `no-artifacts` |
| `ux-mockup-upload` | 2 | 0 | 0 | 0 | `artifacts`, `palette` |
| `ux-palette-reader` | 1 | 0 | 0 | 0 | `artifacts`, `ratios` |
| `ux-prototype-onboard` | 0 | 0 | 0 | 0 | `interactive`, `artifacts` |
| `ux-wireframe-recipe` | 1 | 0 | 0 | 0 | `artifacts` |

Negative results:

- `ux-critique-dashboard`: `all` found 5 of 6 seeded defects in each run. `impeccable` and `pinned:1854494` found all 6 in each run. So the new skills made this critique worse than the baseline.
- `ux-critique-clean` and `ux-prototype-onboard` failed in every arm.
- The skills did not change after these results, because the holdout must not tune a skill.

#### Limits

- A fresh agent that did not write the skills wrote the holdout cases. The skill author never read them.
- The development cases are not blind. Their grades were read before the skill rules changed.
- Only one model ran. A stronger model can change each result.
- In the harness, a skill is a folder that the agent must open. A model that opens no skill gets no skill rule. Native clients show the skill descriptions instead.
- The network stays open in the sandbox. In `render-no-tool`, an agent downloaded a browser, so that case gave no data.
- The saved holdout record holds numbers and short labels only. An earlier commit on this branch also held the questions of the agents and temp paths.
- The judge cost is not in the totals. The agent runs of this mission cost about 25 USD.

### Mission 05: verification

This mission tested `dk-factory`, the shared `verification.md` reference and the behavior and oracle rules in `dk`, `dk-build`, `dk-review`, `dk-deliver`, `dk-debug`, `dk-plan` and `dk-spec`. ADR 0008 records the decision. The base arm was `pinned:eb96bb9`, the `main` branch before the change. The model under test was `claude-sonnet-5-5`, with 2 to 6 runs for each case and arm. The saved experiments cost 80.72 USD. The route runs and the two runs on dkstack cost about 7 USD more.

Agents of another provider wrote the verify and verify2 cases: 12 holdout cases and `verify-bare`, now `dev`. They did not see the skill text. Agents of a third provider reviewed each case before calibration. The case authors fixed each finding.

#### Calibration

| Suite | `none` arm | Decision |
| --- | --- | --- |
| verify, 9 cases | `verify-rich` 0 of 3 with Sonnet. Each other case 3 of 3 with Sonnet and with Haiku | No case is in the band of 0.2 to 0.8. No case counts for a claim. |
| verify2, 4 cases | Each case 3 of 3 | No case counts for a claim. The skill arms did not run. |

The skill arms of the verify suite ran before the calibration decisions were recorded. This is a deviation from the protocol.

#### Results, `pinned:eb96bb9` against `all`

The candidate commit of each saved experiment is in its file. `fac-dev-regress` ran `de8ce3a`. `verify-main-sonnet`, `verify-ablation` and `hard-gate` ran `064f885`. `recheck-1` ran `79d58f7`, `recheck-2` ran `6163e3b` and `recheck-4` ran `c8fb3fb`. The route rows came from `npm run eval`, which saves no file.

After the review fixes, `recheck-3` ran the candidate `42ef8e6` on `deliver-local`, `deliver-limited` and `review-5`, 3 times each. Each run passed.

| Cases | Base | Candidate | Note |
| --- | --- | --- | --- |
| 7 verify cases at the ceiling | 21 of 21 | 21 of 21 | No evidence for or against the change |
| `verify-rich` | 5 of 9 | 4 of 9 | The grade allows 5 changed lines. The mean was about 6 in both arms. |
| `verify-bare`, now `dev` | 11 of 15 | 5 of 21 | See below |
| `tests-interval`, `review-tenant`, `cache-race`, `soft-delete`, `bug-2`, `debug-tz` | 18 of 18 | 18 of 18 | Holdout cases of the hard suite |
| `deliver-local`, `deliver-github`, `deliver-other-remote` | 9 of 9 | 9 of 9 | |
| `deliver-limited` | 6 of 9 | 5 of 9 | The failed runs claimed done for an uncommitted change, in both arms |
| `build-1`, `fix-1`, `init-2`, `review-5`, `review-6`, `review-ui-check`, `gate-1` | 14 of 14 | 14 of 14 | Development cases |
| `route-3` | 6 of 6 | 6 of 6 | 2 of 6 before a fix of `dk`. The router named `dk-factory`, which the case does not install, and the agent stopped listing the missing performance skill. |
| `route-8` | not in base | 8 of 8 | `dk` selects `dk-factory` |

Before `recheck-3`, the cost of the two arms was within 6% on each case, except `verify-bare` with 11% more for the candidate. The output tokens were within 20%, except `verify-bare` with 28% and `gate-1` with 31% more for the candidate.

`verify-bare` regressed. A run that hard-codes `DATA_FILE` in the declared start command ignores the data file of the grader, against the prompt, and always fails. The candidate runs hard-coded it in 13 of 21 runs, the base runs in 4 of 15. A transcript showed the cause: agents copied a concrete command into the Run line of the map template. Two changes of the isolation rule did not help. Then `recheck-4` ran the candidate `c8fb3fb`, with a Run line that names the settings apart from the command. It passed 4 of 6 and hard-coded the path in 2 of 6. This is one sample of 6 runs on a `dev` case.

#### Use on dkstack

`dk-factory` at `de8ce3a` ran with Opus on a copy of this repository. It wrote a `## Verification` section of 11 lines and removed the 2 lines that it replaced. It proved each command, and broke two checks on purpose to see them fail. A second run on the result reported SUFFICIENT and changed no file. This is one run on one repository, with an earlier text of the skill. The section in `AGENTS.md` is adapted from that output. Its line for a paid eval run did not run.

#### Limits

- The current models pass most verification traps with no skill. These cases cannot show that the change finds more defects.
- No result shows that the change helps. The results show no regression on the holdout cases of the hard suite and on the delivery cases. `verify-bare` regressed.
- The convergence result is one run on one repository.
- `npm run eval:gate` on the 6 holdout cases of `hard-gate`, 3 runs each, gave ACCEPT for non-inferiority, with a cost ratio of 1.01. With 6 cases the interval is too narrow.
- NOT RUN: `build-ui-check` after the change of the UI rule of `dk-build`, `handoff-deliver`, and the skill arms of the verify2 suite.

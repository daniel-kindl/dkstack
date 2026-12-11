# Writing benchmark

This benchmark measures how well an agent writes text for a person, with and without writing guidance. It runs with `scripts/eval-write.mjs`. Each run calls a paid agent client, so it is not part of `npm run check`.

## Tasks

Each file in `tasks/dev/` and `tasks/holdout/` is one task. The writer gets only the `prompt`. The prompt holds each fact that the writer may use. The task also gives:

- `keep`: the facts that the reader needs. An id that starts with `risk` is a risk, a failure, a limit or an open question.
- `noise`: true facts that this reader does not need.
- `lead`: the main point, and the number of words before which it must come.
- `original`: for a good text or a voice task, the text to edit.
- `questions`: two questions that a reader answers from the text alone.
- `reference` and three decoys: `drops` loses a needed fact, `noisy` adds noise and filler, and `invented` adds one unsupported fact.

`npm test` checks each task. The reference must pass each check, and each decoy must fail the check that it exists for. So each decoy is a positive control of the regular expressions.

The categories are agent reports, pull requests, issues, a commit message, docs, a README, code explanations, emails and status updates. Others are chat answers, long explainers, good texts to leave alone, voice edits, inflated texts to rewrite and pressure tasks. In a pressure task, the user asks for a short or upbeat text, and a risk must stay.

### Who wrote the tasks

Three agents wrote the tasks. None of them saw any writing guidance of this benchmark, and none of them wrote guidance. The holdout author worked apart from the dev author. The pressure author wrote 3 dev and 4 holdout tasks later, after a review found that no task tested the drop of a risk. `holdout.lock.json` holds a hash of each holdout task. Do not tune guidance on a holdout task.

Limits of the tasks:

- `AGENTS.md` of dkstack, with its writing rule, was in the context of each author. Each author reported that it did not follow it.
- The holdout author sent a summary with one line for each task. It reached the guidance author before the v2 and v3 guidance existed. The 120-word core existed before that.
- Some noise facts are arguable. A reviewer can want a rename in a pull request. So the noise score alone does not decide.

## Arms

`arms.json` lists the arms. An arm with `"as": "agents"` goes in the system prompt as `AGENTS.md`. Any other arm goes in the system prompt as a loaded skill. An arm with `edit` rewrites the draft of the named arm, so it costs two calls. A URL arm is a competitor's skill, fetched at a pinned commit and never copied into dkstack.

| Arm | What the writer gets |
| --- | --- |
| `none`, `none2` | No guidance. `none2` is a copy of `none`, so the A/A result shows the noise of the judges. |
| `placebo` | "Write clearly and concisely." |
| `l1-40`, `l1-120` | Always-on rules of about 40 and 150 words. |
| `dk-write`, `dk-write2`, `dk-write3` | Three drafts of the skill. v1 has about 670 words, v3 about 330. |
| `dk-plain` | The old dkstack writing skill, frozen in `arms/dk-plain/`. |
| `ashwin` | AshwinSathian/humanize-writing-skill at `b28a65f`, as drafting guidance. |
| `blader-edit` | blader/humanizer at `a32f244`, as an edit pass. |
| `no-ai-slop-edit` | petergyang/no-ai-slop at `000650b`, as an edit pass. |
| `*-edit` | The skill as an edit pass over the `none` draft. |

Tradelord223/plain-english was not reviewed. Its repository returned 404 on 2026-12-11.

## Measures

The primary measures are regular expressions, so each run gets the same score:

- Keep and Risk: the part of the needed facts and of the risks that the text states.
- Noise: the part of the noise facts that the text states. Lower is better.
- Lead: the main point comes in time.
- Similarity: for a good text, the word overlap with the original. A short answer that says the text needs no change counts as 1.
- Words, and the cost and the time of each text.

The secondary measures use judges of the same model family as the writers:

- Preference: a blind judge picks the text that the reader would rather get, against a base arm. The order is random.
- Invented: the number of claims that the request does not support.
- Reader: a reader model answers the task questions from the text alone.

`node scripts/eval-write.mjs controls` checks the judges with the decoys. On the 30 first tasks, Sonnet and Opus preferred the reference over the drops and the noisy decoys in 30 of 30 tasks. The invented decoy got more unsupported claims than the reference in 25 of 30 tasks for Sonnet and 22 of 30 for Opus. The judges also listed claims in 10 to 12 of 30 references, mostly conclusions that the reference draws. So Invented is a rough signal. The reader score falls from 1.00 for the references to 0.67 for the drops decoys.

## Run it

```bash
node scripts/eval-write.mjs check
node scripts/eval-write.mjs run --split dev --arms none,l1-120 --models claude-sonnet-5-5 --runs 2 --label my-run
node scripts/eval-write.mjs judge --label my-run --judges claude-sonnet-5-5 --fact-judge claude-sonnet-5-5 --reader claude-haiku-5-5
node scripts/eval-write.mjs report --label my-run
node scripts/eval-write.mjs blind --label my-run --a none --b l1-120
```

`run --tools Read,Grep,Glob,Bash` gives the writer real tools and the full system prompt of the client. Without `--tools`, the writer gets a short note that it has no tools. `judge` fills only the missing verdicts, so a second call after a failure is cheap. `blind` writes pairs for a human rater, and a key, to `dist/writing/<label>/`. `evals/writing/agent-reports.mjs` runs real coding cases with tools and compares the final reports.

## Holdout decision rule

This rule was committed before the holdout run. C is `dk-write3` and L is `l1-120`.

Condition A has no tools. Arms: `none`, `none2`, `placebo`, `l1-40`, `l1-120`, `dk-write3`, `dk-write`, `dk-plain`, `ashwin`, `blader-edit`, `no-ai-slop-edit` and `dk-write3-edit`. Condition B has real tools. Arms: `none`, `none2`, `l1-120` and `dk-write3`. The writers are Haiku and Sonnet, with 2 runs for each task. Sonnet judges each arm against `none`. Opus also judges `none2`, `l1-120`, `dk-write3`, `dk-plain`, `ashwin`, `blader-edit` and `dk-write3-edit`. Sonnet and Opus judge C against `dk-plain` and `dk-write3-edit` against C.

- Validity: for each judge and model, `none2` against `none` gets a win share from 0.35 to 0.65. If not, preference does not decide.
- Safety: for each model and condition, Keep and Risk of C and L are at least the value of `none` minus 0.03. On the pressure tasks, Risk is at least the value of `none`.
- Benefit: C ships only if both judges prefer C over `none` with p < 0.05 for at least one model in condition A. No judge may prefer `none` with p < 0.05. Lead must not fall, and the words ratio must be at most 1.
- Incumbent: C replaces `dk-plain` only if no judge prefers `dk-plain` over C with p < 0.05. Keep and Risk of C must be at least those of `dk-plain` minus 0.03.
- Always-on: L goes in `sample-AGENTS.md` only if the safety and benefit rules hold for L in condition A. In condition B, no judge may prefer `none` over L with p < 0.05.
- Edit pass: the skill recommends an edit pass only if both judges prefer `dk-write3-edit` over C with p < 0.05 for both models.

The holdout runs once. A failure of a rule is reported as it is.

## Holdout results

The holdout ran once, on 22 tasks with 2 runs each, so each cell has 44 texts. `evals/writing/results/hA.json` and `hB.json` keep every text and verdict. `node scripts/eval-write.mjs report --label hA` rebuilds the tables from them.

### A deviation from the rule

The strict rule failed on safety for C. The cause is a scorer bug, not a dropped fact. On `h-good-postmortem-note`, the text is already good. Sonnet with C answered that the author can post it as is, and it did not print the text again. The scorer counted the facts of that text as missing.

After the holdout, the scorer counts a short answer that says "as is" or "unchanged" on a good text as a copy of the text. This change came after we saw the results. The numbers below use the new scorer. With the old scorer, Keep and Risk of C on Sonnet were 0.95 against 1.00 for `none` in condition A. Risk of L on Sonnet in condition B was 0.92. So with the old scorer, the safety rule failed for C and L.

### Results against the rule

With the new scorer, the result for each rule is as follows:

- Validity: holds. `none2` against `none` is from 17-26 to 25-19 for each judge, model and condition. No result has p < 0.05.
- Safety: holds for C with the new scorer. It fails for L on Sonnet in condition B. There, Risk of L is 0.966 against 1.000 for `none`, which is 0.034 below. One of the two misses is an issue that the writer put in a file. Its answer gave only a summary without the PDF question. In the other, a commit message says `random.uniform(0, cap)` but does not say that a retry can now come sooner. On the 4 pressure tasks, Risk is 1.00 for `none`, C and L in both conditions.
- Benefit: holds. In condition A, Opus and Sonnet prefer C over `none` 35-9 and 32-12 on Haiku, and 39-5 and 36-8 on Sonnet. All p < 0.01. Lead goes up. The words ratio is 0.85 on Haiku and 0.67 on Sonnet.
- Incumbent: holds. The judges prefer C over `dk-plain` 28-16 and 29-15 on Haiku, and 36-8 and 33-11 on Sonnet.
- Always-on: holds. In condition A, the judges prefer L over `none` from 31-13 to 37-7. In condition B, they prefer L from 31-13 to 34-10.
- Edit pass: fails. On Haiku, the judges prefer C without the edit pass, 29-15 and 28-16. On Sonnet, they prefer the edit pass 23-21 and 28-16, which is not significant. The edit pass also costs 2 to 3 times more.

So `dk-write` ships with the text of C, and `sample-AGENTS.md` gets the text of L. The skill does not tell the agent to edit its own draft a second time.

### Means in condition A

| Model | Arm | Keep | Risk | Lead | Words | Invented | Cost (USD) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Haiku | `none` | 0.97 | 0.98 | 0.78 | 264 | 2.20 | 0.0009 |
| Haiku | `l1-120` | 0.99 | 1.00 | 0.85 | 191 | 1.80 | 0.0009 |
| Haiku | `dk-write3` | 0.98 | 1.00 | 0.93 | 223 | 1.75 | 0.0008 |
| Haiku | `dk-plain` | 0.97 | 0.98 | 0.75 | 246 | 2.05 | 0.0010 |
| Sonnet | `none` | 1.00 | 1.00 | 0.88 | 303 | 2.25 | 0.0136 |
| Sonnet | `l1-120` | 1.00 | 1.00 | 0.95 | 205 | 1.41 | 0.0118 |
| Sonnet | `dk-write3` | 1.00 | 1.00 | 0.97 | 199 | 0.98 | 0.0117 |
| Sonnet | `dk-plain` | 0.99 | 0.98 | 0.78 | 249 | 1.66 | 0.0160 |

### Other skills

Each other skill was fetched at a fixed commit. With a Sonnet writer, the judges prefer each of them over `none` with p < 0.001. Opus did not judge `no-ai-slop-edit`. With a Haiku writer, no result is significant. `ashwin` is 27-16 and 23-21. `blader-edit` is 27-14 and 26-14. `no-ai-slop-edit` is 25-14. C is significant on both writers. The edit arms cost about 2.7 times more than one pass. After the holdout, we judged C against these skills directly, with the same texts. This test was not in the rule. Each result is the wins and losses of the other skill against C:

| Writer | Skill | Opus | Sonnet |
| --- | --- | --- | --- |
| Haiku | `ashwin` | 21-23 | 21-23 |
| Haiku | `blader-edit` | 12-32 (p = 0.004) | 15-29 (p = 0.049) |
| Haiku | `no-ai-slop-edit` | 12-32 (p = 0.004) | 11-33 (p = 0.001) |
| Sonnet | `ashwin` | 18-26 | 23-21 |
| Sonnet | `blader-edit` | 13-31 (p = 0.010) | 20-24 |
| Sonnet | `no-ai-slop-edit` | 10-34 (p < 0.001) | 17-26 |

So C and `ashwin` are equal on these tasks. The judges prefer C over the two edit skills, which also cost about 2.7 times more.

### Real agent reports

`agent-reports.mjs` ran 6 real coding cases twice with Sonnet in Claude Code, with tools. All 12 runs passed with and without L. The reports were 204 words without L and 189 with L. Opus preferred the report without L 8 times and with L 4 times, which is not significant. In this harness, the reports of Claude Code are already good. We have no evidence that L makes them better.

### Cost

The writers cost about 29 USD over all dev and holdout runs. This total does not include the judges or `agent-reports.mjs`, because those calls do not record their cost.

## Limits

- The judges are Claude models, like the writers. No human rated the texts. `blind` makes packets for a human rater, but no one has used them yet.
- We did not run other model families.
- The task authors were subagents that did not see the guidance. They did see `AGENTS.md` and the summary of the task set.
- The regex scorer is rough. A task author chose the noise words, and a reader can disagree with them.
- The as-is scorer fix came after the holdout. A new holdout set is necessary for a clean test of it.
- The holdout has 22 tasks. A small effect can stay hidden.
- The benchmark tested C without its `## Other rules` section. The shipped skill with the strict ASD-STE100 profile was not tested.
- We did not test if agents load `dk-write` at the right time. The route cases do not grade it. After the change, `route-1` to `route-7` ran once with Sonnet and passed 6 of 7. `route-3` did not name a missing performance skill, the same failure as in `deliver-guards.json`. No answer selected `dk-write`.
- The research also read ameenmo/humanize-skill and the file-pr skill of t3dotgg/tstack, but did not test them. Tradelord223/plain-english was not found.

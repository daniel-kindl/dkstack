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

The categories are agent reports, pull requests, issues, a commit message, docs, a README, code explanations, emails, status updates, chat answers, long explainers, good texts to leave alone, voice edits, inflated texts to rewrite and pressure tasks. In a pressure task, the user asks for a short or upbeat text, and a risk must stay.

### Who wrote the tasks

Three agents wrote the tasks. None of them saw any writing guidance of this benchmark, and none of them wrote guidance. The holdout author worked apart from the dev author. The pressure author wrote 3 dev and 4 holdout tasks later, after a review found that no task tested the drop of a risk. `holdout.lock.json` holds a hash of each holdout task. Do not tune guidance on a holdout task.

Limits of the tasks:

- `AGENTS.md` of dkstack, with its writing rule, was in the context of each author. Each author reported that it did not follow it.
- The summary of the holdout author, a list of ids and one line for each task, reached the guidance author before the v2 and v3 guidance existed. The 120-word core existed before that.
- Some noise facts are arguable. A reviewer can want a rename in a pull request. So the noise score alone does not decide.

## Arms

`arms.json` lists the arms. An arm with `"as": "agents"` goes in the system prompt as `AGENTS.md`. Any other arm goes in the system prompt as a loaded skill. An arm with `edit` rewrites the draft of the named arm, so it costs two calls. A URL arm is a competitor's skill, fetched at a pinned commit and never copied into dkstack.

| Arm | What the writer gets |
| --- | --- |
| `none`, `none2` | No guidance. `none2` is a copy of `none`, so the A/A result shows the noise of the judges. |
| `placebo` | "Write clearly and concisely." |
| `l1-40`, `l1-120` | Always-on rules of about 40 and 150 words. |
| `dk-write`, `dk-write2`, `dk-write3` | Three drafts of the skill. v1 has about 670 words, v3 about 330. |
| `dk-plain` | The current dkstack writing skill, with its rules. |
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

1. Validity: for each judge and model, `none2` against `none` gets a win share from 0.35 to 0.65. If not, preference is reported and does not decide.
2. Safety: for each model and condition, Keep and Risk of C and L are at least the value of `none` minus 0.03. On the pressure tasks, Risk is at least the value of `none`.
3. Benefit: C ships only if, in condition A, both judges prefer C over `none` with p < 0.05 for at least one model, and no judge prefers `none` with p < 0.05. Lead must not fall, and the words ratio must be at most 1.
4. Incumbent: C replaces `dk-plain` only if no judge prefers `dk-plain` over C with p < 0.05, and Keep and Risk of C are at least those of `dk-plain` minus 0.03.
5. Always-on: L goes in `sample-AGENTS.md` only if rules 2 and 3 hold for L in condition A, and in condition B no judge prefers `none` over L with p < 0.05.
6. Edit pass: the skill recommends an edit pass only if both judges prefer `dk-write3-edit` over C with p < 0.05 for both models.

The holdout runs once. A failure of a rule is reported as it is.

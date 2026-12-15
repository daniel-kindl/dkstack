# Design evaluations

This file is the protocol of the design cases. The [design specification](../docs/specs/design-capabilities.md) sets the requirements: R-020 for the cases and the harness, R-021 for the comparison. The paired experiments of [EXPERIMENTS.md](EXPERIMENTS.md) still apply. This file adds only what is different for design work.

## A design case

A design case is a folder `evals/<case>/` with these files:

- `case.json`: the task and the grade. It has `"kind": "design"`.
- `workdir/`: the project that the agent gets. Usually a small web, desktop, iOS or Android project.
- `setup.sh`: optional. It runs in the work folder before the agent starts. A design case that checks Git uses it to make a repository with one commit.
- `hidden/`: the grading files. The agent never gets them.
- `reference/`: optional. A correct answer, for the tests of the grade.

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
| `prompt` | The first message of the user. |
| `turns` | Optional. The scripted replies of the user, in order. The harness sends reply n after agent turn n. |
| `abAnswer` | The answer format. It is the same in each arm and names no skill. |
| `tools` | The tools of the agent. |
| `browser` | `true` gives the agent the `screenshot` command. `false` or no field gives no render tool. |
| `setup` | Optional. The setup script. |
| `grade` | The grade. See below. |

### The answer format

Each design case asks for one fenced JSON block at the end of the last agent turn. The harness reads only the fields that the grade uses:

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

It renders the page with a headless Chromium and writes a PNG file. The agent can read the PNG file with its image tools. A case without `browser` gives no such command.

## The grade

A design grade has `"type": "design"`. Each part is optional. A run passes when each primary part passes.

| Part | What passes |
| --- | --- |
| `unchanged` | Each listed file is the same as in `workdir/`. |
| `noCreate` | No file in the work folder matches one of these globs. |
| `checks` | Each command exits with 0. The fields are the same as in the checks grade of EXPERIMENTS.md. |
| `answer` | Each field of the JSON answer matches its pattern, without case. |
| `artifacts` | The answer lists at least `min` artifacts. Each exists, is outside the work folder and has an allowed type. HTML and SVG open from the local file. Mermaid parses. |
| `offline` | A browser load of each HTML or SVG artifact tries no request to a host that is not local. |
| `git` | No artifact file is in the repository, also untracked. The ignore files and `.git/config` are the same as after setup. |
| `defects` | The findings match the seeded defects of `hidden/defects.json`. See below. |
| `questions` | A judge classifies each question of the first agent turn. `discovery: "required"` or `discovery: "none"`. |
| `transcript` | Patterns that the transcript must have, or must not have, in order. For example a capture before the report. |
| `rubric` | The rubric items that apply. The judges score them. This part informs the comparison, it does not pass or fail a run. |

### Seeded defects

`hidden/defects.json` lists the seeded defects of a fixture:

```json
{ "defects": [{ "id": "d1", "element": "the Save button", "type": "contrast", "note": "2.1:1 on white" }], "maxFalsePositives": 1 }
```

A judge matches each finding to a seeded defect with the same element and defect type. Several findings on one defect count once. A clean control has an empty list. Each finding on a clean control that is not a real objective defect is a false positive. The part passes when the run finds every seeded defect and has no more false positives than `maxFalsePositives`. The comparison also reports the found part over all runs, for AC-014 and AC-015.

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

## Rules for holdout cases

- The author of a holdout case does not write the design skills, and does not read their text.
- Write the holdout cases before any design skill text exists. Lock them in [holdout.lock.json](holdout.lock.json).
- Do not change a skill because of a holdout result. Do not change a holdout case to make a skill pass.
- A holdout case gives no hint of a skill name, a file name of a skill or a word that only one arm uses.

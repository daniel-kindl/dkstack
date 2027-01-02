# Contributing

This file tells you how a change gets into dkstack.

## Change flow

1. Open an issue, or ask the owner. The owner is Daniel Kindl ([@daniel-kindl](https://github.com/daniel-kindl)).
2. Make the change on a branch. Use the dkstack skills that the change needs, for example `plan-slices`, `build-change`, `review-change` and `write-pr`.
3. Open a pull request to `main`. The title is a conventional commit of 80 characters or fewer.
4. Get an independent review. The author does not review or merge their own pull request.
5. Merge with squash merge only, when the review passes and every required check is green.

Do not change dkstack from another project. Propose the change in an issue.

## Write a skill

dkstack prescribes the workflow, protects the invariants and trusts the implementation. A capable model already knows how to write code. A skill gives it what it does not do by default. That is the order of the work and the decisions on the way. It is also what to do when a step fails, and when the work is done.

Test each sentence with one question: would a capable agent act differently because it read this? If not, delete it. Do not move it to a reference.

- Keep: authority and permission, evidence for a claim, independent review, the done states, failure paths, and non-obvious techniques that change a decision.
- Cut: generic advice such as "write clean code", repeated explanations, motivation and summaries.
- Start with what the skill owns. Make the workflow visible in the order of the sections. End with the report.
- Do not force one structure on each skill. A short skill can be excellent.
- Put a long procedure that only some runs need in a reference, and say in `SKILL.md` when to read it.
- When you remove a behavior on purpose, name it in the pull request and in `CHANGELOG.md`.

## Add or change a skill

- Put the skill in `skills/<name>/SKILL.md`. The `name` in the frontmatter is the folder name.
- Keep `SKILL.md` short. Put a long rule that only some tasks need in `skills/<name>/references/`, and say in `SKILL.md` when to read it.
- Link only to files in the same skill folder. Name another skill in text.
- When two skills need the same reference, put the same file in each `references/` folder. Change every copy in the same pull request.
- A file in a root `references/` folder, when one exists, is the source of each skill copy with the same name. Change the root file, then copy it to each skill that has a copy. `npm run check:skills` fails when a copy differs from the root file.
- `set-up-dkstack` has a copy of `sample-AGENTS.md`. When you change `sample-AGENTS.md`, copy it to `skills/set-up-dkstack/references/`.
- Test each script in a skill folder. The coverage gate includes `skills/*/scripts/`.
- Add the skill to the catalog in [check-catalog.mjs](scripts/check-catalog.mjs), to the skill tables in [README.md](README.md) and to [sample-AGENTS.md](sample-AGENTS.md). Add it to the [website list](website/src/skills.ts) too, with a headline and an example request.
- Add one line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md).

## Run the checks

Use Node 24 or later. Run all checks before you open a pull request:

```bash
npm run check
```

Check the pull request title with:

```bash
npm run check:title -- "<title>"
```

The [validate workflow](.github/workflows/validate.yml) runs the same checks on each pull request and each push to `main`:

- The pull request title, or each commit title of a push, is a conventional commit.
- Each skill has the correct folder and frontmatter. Each shared reference is the same in each skill.
- `skills/` has exactly the 22 skills of the catalog.
- Each skill passes the pinned Agent Skills reference validator. pip-audit finds no known vulnerability in the pinned Python packages.
- Each link resolves, with its anchor. A link in a skill stays in the skill folder.
- Markdown has no em dash or en dash.
- The workflows pin actions, set permissions and set a timeout on each job. actionlint and shellcheck find no fault.
- Markdown has no long step, no long sentence and no semicolon.
- The unit tests pass, and they cover at least 95% of the lines and 90% of the branches in `scripts/` and `skills/*/scripts/`.

The reference check needs Python 3 and the pinned skills-ref. See the [interoperability guide](docs/agent-skills-compatibility.md). Run it with `npm run validate:skills-ref`.

The [website workflow](.github/workflows/website.yml) audits, builds and tests the website. It runs when the website, a skill, the README or the logo changes.

## Update bot pull requests

An update bot can open a pull request with a title over 80 characters. The title check then fails. With an explicit OK for that edit, the reviewer edits the title before the merge, for example to `ci: bump create-github-app-token to 3.4.0`. Without the OK, the reviewer reports the title as a finding.

## Exceptions

- The skills and the scripts have no npm dependencies, so the root has no lockfile and no dependency audit. Add both with the first dependency. The website has its own packages, lockfile and audit in `website/`.
- The scripts are plain JavaScript with no type check. A type check needs `typescript`, and the root has no npm dependencies.

## Deploy the website

A merge to `main` that changes the website or a skill deploys the website. The [deploy workflow](.github/workflows/deploy-website.yml) runs the website checks first. If a check fails, the old website stays online.

To deploy again with no change, the owner starts the workflow by hand:

1. In Actions, select `Deploy website`, then "Run workflow". Select the branch `main`.
2. When the run is done, open <https://daniel-kindl.github.io/dkstack/>.

## Release

Only the owner releases dkstack. No agent starts the `Release` workflow or approves the `release` environment.

The [Release workflow](.github/workflows/release.yml) does the full release. Its `plan` job is read-only and shows the version in the run summary. Its `release` job does all the writes. It waits until the owner approves the `release` environment, because the secrets of the release app are in that environment.

### Start a release

1. In Actions, select `Release`, then "Run workflow". Select the branch `main`.
2. Keep `bump` at `auto`, or select `patch`, `minor` or `major`.
3. Select `major` for a breaking change. With another bump, a breaking change stops the run.
4. When the `plan` job is done, read the version and the commits in the run summary.
5. If the version is correct, approve the `release` environment. If it is not correct, reject it.

The `release` job then does these steps:

1. It moves the `[Unreleased]` notes in `CHANGELOG.md` to the new version and sets the version in `package.json`.
2. It runs `npm run check` and opens the release pull request with the token of the release app.
3. It waits for `validate`, squash-merges the pull request and tags the merge commit `vX.Y.Z`.
4. It publishes the GitHub release.

The workflow never moves the frozen `v1` branch. See [ADR 0002](docs/adr/0002-installable-skills.md).

### If validate waits for approval

The `validate` run of the release pull request can wait for approval, because the app is a first-time contributor. Then the job writes this message with a link to the run: "Daniel: approve this workflow run yourself. No agent approves it."

1. Open the link. Make sure that it is the run of the release pull request.
2. In "Files changed", make sure that the pull request changes only `CHANGELOG.md` and `package.json`.
3. Click "Approve workflows to run".

The job waits up to 15 minutes. If nobody approves the run, the job closes the pull request, and nothing is merged or tagged.

### If a run fails

- A failure before the merge leaves `main` and the tags as they were. The job closes the release pull request. Fix the cause, then start `Release` again.
- A failure after the merge leaves the release commit on `main`. Finish the release by hand.

### Finish a release

The owner only. Set `V` to the version, for example `V=2.0.0`. Set `SHA` to the merge commit of the release pull request:

```bash
SHA=$(git log -1 --format=%H --grep "^chore(release): prepare v$V" origin/main)
```

1. If the tag `v$V` does not exist, create it with `git tag -a "v$V" "$SHA" -m "v$V"` and push it with `git push origin "v$V"`.
2. If the GitHub release does not exist, write the notes with `node scripts/release.mjs notes "$V" > notes.md`.
3. Then create the release with `gh release create "v$V" --verify-tag --title "v$V" --notes-file notes.md`.

### One-time setup

The release app has these repository permissions: Contents, Pull requests and Workflows, all "Read and write". It is installed on dkstack only and is in no bypass list. The `release` environment has these settings:

- Required reviewers: `daniel-kindl`. "Prevent self-review" is off.
- Deployment branches: only `main`.
- Environment secrets: `RELEASE_APP_ID` and `RELEASE_APP_PRIVATE_KEY`.

The `plan` job stops if the environment does not have the reviewer and the branch rule.

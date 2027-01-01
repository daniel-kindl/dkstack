# AGENTS.md

Instructions for AI coding agents that work on dkstack itself.

dkstack is a set of installable [Agent Skills](https://agentskills.io/specification). Each skill is a folder in `skills/`. See [README.md](README.md) for the skills and [CONTRIBUTING.md](CONTRIBUTING.md) for the change flow and the checks.

## Hard limits

The hard limits in [sample-AGENTS.md](sample-AGENTS.md#hard-limits) apply to this repository too.

## Rules for skills

- Use the dkstack skills that the task needs for work on dkstack. Each skill works alone, and no order is required.
- `scripts/check-catalog.mjs` lists the 22 skills. Change the list when you add or remove a skill. Change `website/src/skills.ts` too. It has the headline and the example request of each skill page.
- Keep each skill folder complete. The skills CLI copies only the skill folder.
- Each skill works alone. A skill uses the output of another skill when it exists. It does not stop when that output is missing.
- Link only to files in the same skill folder, or to a site outside dkstack.
- Name another skill in text, for example "the `build-change` skill". Do not link to it.
- When two skills need the same reference, put a copy in each skill. Each copy must be the same. `npm run check:skills` fails when the copies differ.
- A file in a root `references/` folder, when one exists, is the source of each skill copy with the same name. Change the root file first, then each copy.
- Keep each skill short. Write only rules that change what an agent does. Do not teach what a capable model already knows. See "Write a skill" in [CONTRIBUTING.md](CONTRIBUTING.md#write-a-skill).
- `skills/set-up-dkstack/references/sample-AGENTS.md` is a copy of `sample-AGENTS.md`. Change both in the same commit.
- Write all text in ASD-STE100. Use the `write-clearly` skill with its strict profile. The pages of the website are the exception: they follow [the voice of the website](website/DESIGN.md#voice).
- Write each commit title as a conventional commit of 80 characters or fewer. This replaces the usual limit of 50, because the titles of Dependabot are longer.
- Write a failing test before you change a script in `scripts/`.

## Website

The website is an Astro project in `website/`, with its own packages. Follow [its design](website/DESIGN.md). Run its commands from `website/`:

- Setup: `npm ci`, then `npx playwright install chromium` one time.
- See the page: `npm run dev`
- Full check: `npm run check`. It checks the types, the lint and the format, builds the page and tests it in a browser.
- Use the commit type `build` with the scope `website`. A `feat` commit makes a minor release of the skills.
- A push to `main` that changes the website or a skill deploys the website. So such a change always goes through a pull request. Only the owner starts the `Deploy website` workflow by hand.

## Verification

dkstack has no server. Run each command from the root with Node 24 or later.

- Fast check: `npm run check:skills && npm run check:catalog && npm run check:links && npm run check:dashes && npm run check:workflows && npm run check:writing` (about 1 s)
- Focused check: `node --test test/<name>.test.mjs` (under 1 s for most files)
- Full check: `npm run check` (about 3 s). Run it before each handoff. When you set `TMPDIR`, also run it once with the default `TMPDIR`. CI uses the default, and a test can depend on the temp path.
- CI also runs `npm run validate:skills-ref`, pip-audit, actionlint, shellcheck and `npm run check:title -- "<title>"`. `npm run check` does not run them. `validate:skills-ref` gives NOT RUN when the pinned skills-ref is not installed.
- Reproduce: `node --test --test-name-pattern "<test name>" test/<name>.test.mjs`
- Oracle: `test/`, the `scripts` of `package.json` and `.github/workflows/`. Add new checks freely. Do not change or remove an existing expectation, skip or runner setting without the owner's decision.

## Owner

The owner of dkstack is Daniel Kindl (GitHub: `daniel-kindl`). Only the owner approves a change and starts a release.

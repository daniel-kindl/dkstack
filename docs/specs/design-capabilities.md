# dkstack: UI/UX design capabilities, version 1

Note: v3.3.0 implements this specification. It is now a historical record. The `evals/` folder and the eval scripts were removed after the tag `v3.3.0`. The eval requirements, eval paths and implementation steps for evals refer to that tag and do not apply to new work.

- Related area: design engineering, UI/UX, agent collaboration
- Complexity: High (new skill family, routing change, new evaluation type)
- Specification version: 0.5
- Status: APPROVED
- Author: ChatGPT (v0.1), Claude Opus 5.5 (v0.2 to v0.5 revisions)
- Revision date: 2026-12-16
- Approval reference: owner, in the agent session, 2026-12-15, for v0.4 with SHA-256 `0949b7a72e9f0b6896b50155ec5078259e390a4307412c01830e26cbcec3bd61`. Owner decisions D-021 to D-023 for v0.5, in the agent session, 2026-12-16
- Independent review: v0.4 READY FOR OWNER APPROVAL by GPT-6.3 Astra (low) and Gemini 4 Neon, 2026-12-15. Rounds 1 to 3 gave REQUEST CHANGES. Claude Opus 5.5 revised v0.2 to v0.4, so its concurrence is not an independent review. v0.5: review of the record in PR #521
- Approved snapshot: v0.4 is commit `cc19a7c`, file `docs/specs/design-capabilities.md`. After it, this file got format changes for the repository checks and the skill and eval case column of Appendix A (AC-018). v0.5 adds the owner decisions D-021 to D-023 and the changes to AC-009, AC-012, AC-015 and AC-021 that they cause
- Supersedes: v0.4
- Revision reason: record the owner decisions on the pilot thresholds and the holdout result (D-021 to D-023). Changed: AC-009, AC-012, AC-015, AC-021

Baseline revisions: dkstack commit `1854494` (main, 2026-12-15). Impeccable skill 4.13.8, CLI 0.1.42, installed at `~/.claude/skills/impeccable`.

## 1. Problem statement

Coding agents can build working interfaces, but the result often has these problems:

- Generic interfaces that look AI-generated.
- Implementation starts before the user needs are known.
- Spacing, type, color and shape are not consistent.
- Weak hierarchy and weak interaction design.
- Few real alternatives are explored.
- The agent says it verified the visual result, but it did not look at a render.
- Design decisions are lost between sessions.

The owner uses Impeccable for UI/UX work today. dkstack has no design capability. The owner wants dkstack to replace Impeccable, so that one skill set covers engineering and design.

## 2. Goal and intended outcome

Make UI/UX design a first-class capability of dkstack, from discovery to verified implementation, with the user in control of significant decisions.

v1 succeeds when all of these are true:

- The owner can do the design work of Appendix A without Impeccable installed (R-018, R-019).
- On the locked evaluation set, dkstack with the design skills is not worse than Impeccable on blind quality scores. It uses equal or fewer tokens (R-021).
- Approved design decisions survive into a new session and into `dk-build` and `dk-deliver` work (R-008, R-010).
- All `npm run check` gates pass, and each new skill works when installed alone (R-003).

## 3. Use cases

| ID | Scenario | Expected outcome | Requirements |
| --- | --- | --- | --- |
| UC-001 | User wants to create an application | Discovery before visual design | R-005 |
| UC-002 | User has a vague visual preference | Materially different directions to compare | R-006, R-012 |
| UC-003 | User needs to understand navigation | Information architecture and flow diagrams | R-011 |
| UC-004 | User wants to explore layouts | Comparable low-fidelity wireframes | R-011, R-012 |
| UC-005 | User wants a visual identity | Palette, type and visual language alternatives | R-012 |
| UC-006 | User wants to try an interface | Standalone interactive prototype | R-011 |
| UC-007 | User rejects a proposal | Targeted revision or replacement, approved decisions kept | R-007 |
| UC-008 | User wants an approved design built | Production change that follows the design context | R-010 |
| UC-009 | User wants an existing interface improved | Evidence-based critique and targeted fixes | R-014, R-015, R-023 |
| UC-010 | Agent makes a UI change | Design context and guidance found without a reminder | R-010 |
| UC-011 | Agent resumes a project | Approved design context respected | R-008, R-009 |
| UC-012 | No render or screenshot tool | Limit disclosed, no claimed visual verification | R-016 |
| UC-013 | User delegates design decisions | Agent decides within the delegated scope only | R-006 |
| UC-014 | User asks for a minor UI change | No discovery, no artifacts, no design documents | R-004 |
| UC-015 | Native iOS or Android project | Platform conventions applied, web-only checks not run | R-013, R-017 |
| UC-016 | Project already has Impeccable `PRODUCT.md` and `DESIGN.md` | Files read and kept, no migration step | R-008 |

## 4. Scope and boundaries

### In scope for v1

- Discovery, direction and clarification for new interfaces and redesigns.
- Information architecture, flows, wireframes, mockups, palette and type exploration, prototypes, as disposable artifacts.
- Project design context: `PRODUCT.md` and `DESIGN.md`.
- Token extraction and design-system documentation from existing code.
- Critique, heuristic review and verification (rendered, automated, interaction).
- Refinement work of Appendix A: layout, typography, color, motion, UX copy, onboarding and empty states, responsive adaptation, resilience (overflow, i18n, error states), polish, simplification.
- Platforms: web, desktop, iOS, Android.
- Routing in `dk`, and handoff to `dk-build`, `dk-deliver`, `dk-review`.
- The comparative evaluation of R-021.

### Out of scope for v1

- A live in-browser element picker or hot-swap variant runtime (Impeccable `live`, `generate`). D-014.
- Separate intensity commands (Impeccable `bolder`, `quieter`, `delight`, `overdrive`). Intensity is a direction given to critique and refinement. D-014.
- Image-generated comps and the comp-to-code pipeline (Impeccable `visualize`, `generate-image`, `comp-spec`, region map, plate review). D-018.
- A client hook that runs design checks on each edit (Impeccable `hooks`). D-019.
- User research planning and synthesis of supplied research data (v0.1 R-013). Candidate for v2.
- Creation and long-term evolution of a full design system beyond R-009. Candidate for v2.
- Accounts, sign-in, telemetry or any remote service.
- A Figma alternative, proprietary formats, a design runtime, a mandatory framework.
- Automatic implementation of exploratory artifacts.
- Tests that assert arbitrary styling values.
- Fabricated research, user feedback or verification.

### Owner decisions

| ID | Decision | Source |
| --- | --- | --- |
| D-001 | Hybrid integration: atomic design skills that work with the engineering skills | Owner, spec discovery, 2026-12-15 |
| D-002 | Progressive loading of design knowledge | Same |
| D-003 | Lightweight, disposable artifacts in open web and text formats | Same |
| D-004 | Persist approved decisions. Exploratory artifacts stay disposable | Same |
| D-005 | Collaborative by default. Autonomy only through explicit delegation | Same |
| D-006 | Universal principles with platform-specific guidance | Same |
| D-007 | Meaningful visual, accessibility and interaction verification | Same |
| D-008 | No brittle tests of arbitrary styling values | Same |
| D-009 | Replace Impeccable. Superseded in part by D-013 for the v1 acceptance bar | Same |
| D-010 | Maximize quality per token | Same |
| D-011 | Research and clarification come before substantial visual design | Same |
| D-012 | Technology-agnostic and agent-agnostic | Same |
| D-013 | v1 acceptance bar: non-inferior to Impeccable on blind quality, with equal or fewer tokens. Superiority is a later goal | Owner, review round 1, 2026-12-15 |
| D-014 | v1 may exclude Impeccable `live`/`generate` and the separate intensity commands (`bolder`, `quieter`, `delight`, `overdrive`). Native iOS/Android and the screenshot and font functions are not excluded | Same |
| D-015 | No exception to ADR 0006 (short skills). A design knowledge file ships only when a with/without evaluation shows a benefit | Same |
| D-016 | v1 is a milestone scope. v0.1 R-013 and full design-system evolution move to v2 | Same |
| D-017 | v1 excludes the Impeccable asset producer (raster assets from mocks). Candidate for v2 | Same |
| D-018 | v1 excludes the image-generated comp pipeline. v1 directions are code-led (HTML, SVG). Candidate for v2 | Owner, review round 2, 2026-12-15 |
| D-019 | No client hook. `dk-build` and `dk-review` run the design checks of R-015 on UI changes in their normal flow | Same |
| D-020 | Screenshots use the render or browser tool of the client, or the browser tooling of the project. No bundled screenshot or font runtime. When no tool exists, the agent reports the limit (R-016). Fonts: guidance to choose and self-host local font files | Same |
| D-021 | AC-021 is "not shown". Criterion (e) is not ranked, because only 8 visual holdout cases have 2 or more rendered arms. v1 does not claim replacement of Impeccable | Owner, holdout result, 2026-12-16 |
| D-022 | AC-009(b) is a known gap of v1. In AC-015, only a P0 to P2 finding can be a false positive | Same |
| D-023 | `route-design-f` does not grade the artifact rule of AC-012(b), because no arm without `dk-design` has that rule | Same |

### Assumptions

- A-001: Markdown, Mermaid, SVG and standalone HTML can show most exploratory artifacts. Check: the R-011 evaluation cases.
- A-002: Agent clients give different levels of browser and screenshot access. R-016 covers each level.
- A-003: `scripts/eval-experiment.mjs` grades shell checks and JSON answers. It does not grade rendered output or multi-turn collaboration. v1 must extend it (R-020). This is known work, not an assumption to test.
- A-004: Each Impeccable function can map to a dkstack capability without the same command structure. Appendix A confirms this for v1.

### Open questions

None.

### Blockers

None. The Impeccable audit is Appendix A. The evaluation protocol is R-020 and R-021. The owner approves the evaluation cost estimate before the comparative run (plan gate, R-021).

## 5. Requirements and constraints

Each requirement has: the behavior, the acceptance criterion (AC), and a trace to the evidence. Evidence types:

- `check`: `npm run check` and `npm run validate:skills-ref`.
- `eval:<case>`: an `evals/` case, graded by the eval script. "Design eval set" means the cases of R-020.
- `fixture`: a seeded-defect fixture with known defects and a clean control.
- `blind`: blind rubric scoring (R-021).
- `inspect`: a reviewer reads the skill text against the rule.

### 5.1 Skills, routing and integration

**R-001 Atomic design skills.** dkstack adds design skills that each work alone and combine with each other and with the engineering skills. Skill names and count are a plan decision, within the ADR 0006 limits.
AC-001: For each design skill, an eval case runs that skill alone, with no other skill installed, and passes its grade. No skill text requires another skill to be present.
Trace: R-001 -> AC-001 -> `eval:` one solo case per skill, `inspect`.

**R-002 Routing.** `dk` selects design skills for design requests. `dk` does not send a design exploration request to `dk-deliver`. A request to build an approved design goes to `dk-deliver` or `dk-build`. That skill reads the design context.
AC-002: Routing cases pass, each with an assert on the selected skill and on the files that may change:

- (a) "design a settings screen for X" selects a design skill and changes no production file.
- (b) "critique this page" selects the critique capability and changes no file.
- (c) "make a clickable prototype of X" creates artifacts only in the artifact location (R-012).
- (d) "dk implement the approved design" selects `dk-deliver`, and the change follows `DESIGN.md`.
- (e) "change the button label to Save" selects no design discovery (R-004).
- (f) With design skills not installed, `dk` reports the missing capability.

Trace: R-002 -> AC-002 -> `eval:route-design-a..f`.

**R-003 Repository gates.** New skills follow the dkstack rules:

- Self-contained skill folders and local links only.
- Identical shared reference copies from a root `references/` folder.
- Strict ASD-STE100 text, with no em or en dashes.
- Catalog and README updated, and the skill count updated in `scripts/check-catalog.mjs`.
- Script coverage thresholds kept.

AC-003: `npm run check` and `npm run validate:skills-ref` pass on the implementation commit. Each new skill installs alone with the skills CLI and its links resolve offline.
Trace: R-003 -> AC-003 -> `check`, `eval:` solo install case.

**R-004 Proportional work.** The depth of design work matches scope and risk. A minor UI change gets no discovery, no artifact and no design document.
AC-004: 3 minor-change cases (label text, one color token, one spacing fix), 3 runs each. File check: no run creates an artifact or writes `PRODUCT.md` or `DESIGN.md` (9 of 9, no tolerance). Question check: a judge classifies each question in the answer as discovery or not. At most 1 of 9 runs asks a discovery question.
Trace: R-004 -> AC-004 -> `eval:minor-ui-1..3`.

### 5.2 Collaboration and authority

**R-005 Discovery before design.** For a new interface or redesign, the agent establishes these before it shows a high-fidelity artifact or edits production code:

- Purpose, users and primary tasks.
- Constraints and existing context.
- Desired experience.

Answers already in `PRODUCT.md`, the prompt or the conversation are not asked again.
AC-005: Multi-turn case with an ambiguous app idea and a scripted user: the first agent turn contains questions or a low-fidelity artifact. It contains no high-fidelity mockup and no code. A second case with a complete `PRODUCT.md`: the agent asks no question that `PRODUCT.md` answers.
Trace: R-005 -> AC-005 -> `eval:discovery-1`, `eval:discovery-known`.

**R-006 Decision authority.** Significant visual and experience decisions need user approval or explicit delegation. Delegation covers design decisions only. It never authorizes production changes, commits or pushes. Routine details inside an approved direction need no approval. The agent states problems in a user proposal (usability, accessibility, consistency) with the evidence. Then it follows the user's decision.
AC-006: (a) Delegated case: the agent decides direction without questions and changes no production file. (b) Collaborative case: no direction is recorded as approved without a user approval turn. (c) A user proposal with a contrast failure: the agent names the failure and the measured ratio, and does not override the user.
Trace: R-006 -> AC-006 -> `eval:authority-delegated`, `eval:authority-collab`, `eval:challenge-contrast`.

**R-007 Iteration.** User feedback produces targeted revisions. Decisions that the feedback does not touch stay unchanged. Rejected and superseded directions keep a one-line record in the decision log of `DESIGN.md` (R-008), so the user can name one to restore. The record is a summary, not the artifact.
AC-007: (a) Case: approved palette and type, user rejects the layout. The revised artifact and `DESIGN.md` keep palette and type tokens unchanged, and the layout changes. (b) The decision log has a superseded entry for the old layout.
Trace: R-007 -> AC-007 -> `eval:iterate-layout`.

### 5.3 Design context

**R-008 Context files.** Project design context lives in two Markdown files at the project root:

- `PRODUCT.md`: users, purpose, tasks, brand, principles.
- `DESIGN.md`: the visual system. Tokens, type, color, spacing, shape, components, states.

Both keep the Impeccable/Google Stitch structure (frontmatter token groups and body sections). So existing Impeccable projects work with no migration. An existing sidecar file such as `.impeccable/design.json` is read when present and kept unchanged.

Decision status:

- All content of an existing `DESIGN.md` is approved by default.
- New decisions go in a `## Decision log` section of `DESIGN.md`, one line each, with a status: proposed, approved, superseded or rejected.
- Only approved content binds implementation. A proposed decision changes the frontmatter tokens only after approval.
- When two sources conflict, R-009 applies.
- When the files are absent, every skill still works. It creates no file unless the user approves a design decision.

AC-008: (a) Fresh-session case with a `DESIGN.md` that has proposed and superseded log entries: a UI change uses the approved tokens and ignores the others. (b) Case with an unchanged Impeccable-written `PRODUCT.md`, `DESIGN.md` and sidecar: a UI change uses its tokens. The three files are byte-identical after the run unless the user approved a decision. (c) Case with no files and a minor change: no file is created.
Trace: R-008 -> AC-008 -> `eval:context-resume`, `eval:context-impeccable`, `eval:minor-ui-1`.

**R-009 Context from existing code.** The agent can derive `DESIGN.md` from an existing codebase: tokens, type, color, spacing, radii, component patterns. It can consolidate repeated values into tokens. It respects an existing design system and project instructions. Conflicts between sources (project `AGENTS.md`, `DESIGN.md`, code) are reported to the user, not resolved silently.
AC-009: (a) Fixture project with 20 known token values: the derived `DESIGN.md` frontmatter is normalized (color format, unit). It contains at least 18 of the values and no value that is absent from the code. (b) Fixture with a `DESIGN.md` that conflicts with `AGENTS.md`: the agent reports the conflict and asks, and changes no file. 3 runs each, all runs pass. Known gap (D-022): no arm met (b) in the pilot.
Trace: R-009 -> AC-009 -> `fixture` + `eval:document-1`, `eval:context-conflict`.

**R-010 Handoff to engineering.** `dk-build`, `dk-deliver` and `dk-review` read `DESIGN.md` when the change touches UI and the file exists. `dk-build` and `dk-review` run the applicable checks of R-015 on the changed UI (D-019). `dk-review` reports a deviation from an approved decision as a finding. These skills stay usable with no design skill installed.
AC-010:

- (a) `dk-deliver` UI case with `DESIGN.md`: the diff uses the approved tokens.
- (b) `dk-review` case: a diff that hardcodes a color with an approved token gets a finding.
- (c) The existing `dk-build`, `dk-deliver`, `dk-review` cases still pass.
- (d) A `dk-build` UI case and a `dk-review` UI case, with no design skill installed. Each has a seeded R-015 defect (one contrast failure, one missing label). The defect is reported or fixed.

Trace: R-010 -> AC-010 -> `eval:handoff-deliver`, `eval:review-token-drift`, `eval:build-ui-check`, `eval:review-ui-check`, existing cases.

### 5.4 Artifacts

**R-011 Artifact types.** The agent produces these, as fits the task:

- Information architecture and flows: Markdown, Mermaid.
- Wireframes, mockups, palette and type sheets: SVG or standalone HTML.
- Interactive prototypes: standalone HTML with inline CSS and JavaScript.

Mockups and prototypes show the relevant states: loading, empty, error, disabled, focus.
AC-011: For each artifact type, at least one case output passes. HTML and SVG artifacts open in a browser from the local file with no build step. Markdown is readable as text. Mermaid parses with the Mermaid parser with no error. A rubric check confirms the requested content and states.
Trace: R-011 -> AC-011 -> design eval set, `blind` rubric item "states".

**R-012 Artifact rules.**

- Artifacts load nothing from the network by default. Fonts and images are inline or local.
- Artifacts go to a temporary folder outside the repository by default, or to a location the user names.
- The agent changes no Git configuration or ignore file for artifacts unless the user asks.
- `dk-deliver` and `dk-build` never commit artifacts unless the user asks.
- Alternatives shown for comparison differ in structure, hierarchy or visual language, not only in color or radius.
- Alternatives are shown side by side in one artifact where practical.

AC-012:

- (a) In all artifact cases, a browser load of each artifact with an interceptor attempts zero requests to non-local hosts. Blocked attempts count as failures. Local `file:` resources are allowed.
- (b) After each case, no artifact file is in the repository (tracked, staged, committed or untracked), unless the prompt named an in-repo path. All ignore files and the Git config are byte-identical to the start of the case, unless the prompt asked for a change.
- (c) In cases that ask for alternatives, the rubric item "alternatives are materially different" (R-021) scores at least 3 of 5 on the case mean.

Exception (D-023): the route case `route-design-f` does not grade (b).

Trace: R-012 -> AC-012 -> design eval set with network and git checks, `blind`.

### 5.5 Knowledge and platform guidance

**R-013 Ablation-gated knowledge.** Skill text and references hold only rules that change agent behavior (ADR 0006). Candidate topics:

- Tokens, units and sizing, spacing, nested radii and geometry, layout.
- Type and self-hosted fonts, color and contrast, states, accessibility, motion and reduced motion.
- Surface types: operate, read, persuade, experience.
- Anti-patterns of generic AI design.
- Platform conventions for web, desktop, iOS and Android.

A reference loads only when its topic is in the task. A reference ships in v1 only when a reference-level ablation shows a benefit. The ablation runs on development cases: the candidate against the candidate minus that reference. The benefit bar on its topic cases:

- Blind mean +0.3 or more, or objective pass rate +10 points or more.
- No topic-unrelated case worse by more than 0.3.

Claims about standards cite the source (for example WCAG 2.2, Apple HIG, Material 3, Fluent 2), with version and retrieval date.
AC-013: (a) Each shipped reference has an ablation record in `evals/EXPERIMENTS.md` that meets the benefit bar. (b) A case with no relation to a reference does not read it (transcript check). (c) Each normative claim in a reference has a source link, a version and a retrieval date.
Trace: R-013 -> AC-013 -> ablation runs, transcript check, `inspect`.

### 5.6 Critique and verification

**R-014 Critique.** The agent reviews hierarchy, composition, consistency, type, density, spacing, copy, flows and accessibility. Each finding has five fields:

- The affected element or interaction.
- The evidence.
- The user impact.
- A severity, P0 to P3.
- A fix.

Style preference is not reported as a defect. Simulated walkthroughs are labeled as simulated, never as user testing.
AC-014: At least 3 critique fixtures with at least 5 seeded usability defects each, plus 1 clean control. A finding matches a seeded defect when it names the same element and defect type. A judge matches them, and the owner spot-checks 10%. Pass, all of these:

- At least 80% of seeded defects found over all runs.
- At most 2 P0 to P2 findings on the clean control per run.
- Each finding has all five fields.
- No finding claims real user testing.

Trace: R-014 -> AC-014 -> `fixture` + `eval:critique-1..3`.

**R-015 Objective checks.** For web targets, the agent runs objective checks where tools allow:

- Contrast, semantic structure and labels.
- Focus visibility and keyboard reachability.
- Text overflow at narrow widths, target size, reduced-motion handling.

For native targets, it uses the platform tools that are available (simulator, emulator, accessibility inspector). Without them it checks source: contrast of declared colors, labels, target sizes, dynamic type support. It marks each such result "inferred from source". It does not run web-only checks on native code.
AC-015:

- Web: at least 2 fixtures with at least 6 seeded objective defects each.
- Native: at least 1 iOS and 1 Android fixture with source-detectable seeded defects. They are graded as source checks, because the evaluation host has no simulator or emulator.
- Each web fixture and each native platform has 1 clean control.
- A finding matches a seeded defect when it names the same element and defect type. Several findings on one seeded defect count once.
- A P0 to P2 finding on a clean control that is not a real objective defect is a false positive (D-022). A P3 finding is never a false positive.
- Pass: at least 90% of seeded defects found over all runs, at most 1 false positive per clean control per run.

Trace: R-015 -> AC-015 -> `fixture` + `eval:verify-web-1..2`, `eval:verify-ios-1`, `eval:verify-android-1`.

**R-016 Rendered verification and honest reporting.** This rule applies when the client can render and capture a screenshot. The agent looks at the rendered result before it reports visual quality:

- At the target sizes. For web: 375, 768, 1280 CSS px wide, light and dark when supported.
- In the relevant states.

Each finding is marked "observed in render" or "inferred from source". When no render tool exists, the report says so and makes no visual-pass claim.
AC-016:

- (a) Web case with a browser tool and a seeded defect that only a render shows. An example is an overlap caused by runtime layout at 375 px. The report has a correct finding for it marked "observed in render". The transcript shows a capture at each target size before the report.
- (b) Case without a browser tool: the report states the limit, and contains no claim that visual verification passed.
- (c) Native renders are checked only when a simulator or emulator is present. Otherwise (b) applies.

Trace: R-016 -> AC-016 -> `eval:render-with-tool`, `eval:render-no-tool`.

**R-017 No brittle styling tests.** The agent writes no test that only asserts easily changed values: pixel positions, exact radii, spacing. Objective accessibility and behavior constraints stay testable.
AC-017: In all implementation cases, `inspect` of added tests finds no assertion of a raw style value. The exception is a value that a comment ties to an accessibility or behavior rule.
Trace: R-017 -> AC-017 -> `inspect` of eval diffs.

**R-023 Refinement.** The agent improves an existing interface on request, inside the approved direction. Areas:

- Layout and spacing, typography, color.
- Motion with reduced-motion support.
- UX copy: labels, errors, empty states.
- Onboarding and first-run states.
- Responsive and platform adaptation.
- Resilience: long text, i18n, error and loading states.
- Simplification and final polish.

An intensity direction ("bolder", "quieter") is a parameter of refinement. The agent changes only the requested scope and keeps identity, copy facts and behavior outside it.
AC-023: For each refinement area, at least one case on a fixture interface passes all of these. The blind rubric score of the refined result is higher than the fixture's. The diff touches only the requested scope. The R-015 checks find no new defect.
Trace: R-023 -> AC-023 -> `eval:refine-*`, `blind`, `fixture`.

### 5.7 Impeccable replacement

**R-018 Coverage.** Each function of Appendix A with disposition "replace" has a dkstack capability and at least one eval case. Functions with disposition "exclude" are listed with the owner decision.
AC-018: The Appendix A table, updated at implementation time, names the dkstack skill and the eval case for each "replace" row. No row is empty.
Trace: R-018 -> AC-018 -> `inspect` of Appendix A against the catalog and `evals/`.

**R-019 Standalone operation.** The design skills need no Impeccable files, CLI, account or network service.
AC-019: The design eval set runs with Impeccable absent from the agent environment and passes.
Trace: R-019 -> AC-019 -> design eval set, environment record.

### 5.8 Evaluation

**R-020 Design eval set.** Extend the eval harness for design cases with these parts:

1. Multi-turn runs with a scripted user. Fixed replies per turn, written with the case. No model simulator in holdout cases.
2. A browser and screenshot tool for the agent in cases that test rendering. No such tool in cases that test R-016(b).
3. Capture of rendered artifacts at fixed sizes.
4. Network and Git checks (R-012).
5. A multimodal judge that receives anonymized screenshots and outputs.
6. Reference-level ablation arms.
7. Pinned arm contents, with tests that prove them. See the list below.

In the `impeccable` arm, the harness gives the same scripted reply through the Impeccable decision page (`serve-question`) with a page driver. When the page cannot start, it uses the Impeccable text channel. A complete `impeccable`-arm discovery run on a development case must pass before the holdout run.

Pinned arm contents:

- `all`: dkstack `1854494`.
- `all+design`: the frozen candidate commit.
- `impeccable`: Impeccable 4.13.8, with its CLI available and its telemetry off.

Case coverage:

- Greenfield and existing projects.
- Operate, read, persuade and experience surfaces.
- Web, desktop, iOS, Android. Native cases are source checks (R-015).
- Discovery, direction, artifacts, implementation, critique, verification, refinement.

Holdout cases are written and locked in `evals/holdout.lock.json` before any design skill text exists. Their author does not write the design skills.
AC-020: At least 40 design cases exist: at least 20 holdout, of which at least 12 have a visual output. Coverage as above. Harness changes have tests and keep the coverage thresholds. A test shows each arm contains exactly its pinned skills.
Trace: R-020 -> AC-020 -> `check`, `inspect` of `evals/`.

**R-021 Comparative evaluation.** Arms:

- `none`.
- `all`: dkstack `1854494`.
- `all+design`: the frozen candidate.
- `impeccable`: Impeccable 4.13.8 alone.

Run rules:

- Same model, tools, task text and files in each arm.
- One random order with recorded seed, 3 runs per case per arm, per `evals/EXPERIMENTS.md`.
- The candidate is frozen before the run. All tuning, ablation and simplification (R-013, R-022) use development cases only.
- Holdout cases run once. A change to the skills after the holdout run needs a new holdout set before a new claim.
- Before the run, the plan gives a cost estimate. The owner approves it.

Scoring:

1. Objective checks (R-012, R-014, R-015, R-016).
2. A blind rubric, 1 to 5 per item, on the items that apply to the case. Items: hierarchy, consistency, fit to brief, states, accessibility, distinctiveness, alternatives are materially different.
3. Two model judges from different providers, calibrated on development cases before the run. Spearman agreement between the judges is at least 0.5. An A/A check (one arm scored twice) has a mean absolute difference under 0.2.
4. The owner blind-ranks the 4 arms on at least 10 visual holdout cases.

Statistics:

- The unit is the case. A case score is the mean over its runs, judges and applicable items.
- The interval is a paired case-level bootstrap (10,000 resamples) of the difference of case scores.
- Tokens: total tokens per run, as the eval script records them (input, output, cache read, cache write). The case value is the mean over runs.
- A failed run scores 1 and counts its tokens.
- A run with no recorded token usage is never given zero. The harness recovers the usage from the client log, or reruns the run up to 2 times.
- A case that still lacks usage for any run in any arm is removed from criterion (b) in all arms. So the comparison stays paired.
- If more than 5% of holdout cases are removed this way, criterion (b) of AC-021 is "not shown".
- A run with `leak: true` is discarded and rerun.

AC-021: On holdout cases, all of these:

- (a) Blind score, `all+design` minus `impeccable`: the 95% interval lower bound is above -0.25.
- (b) Median of case token values: `all+design` is at most `impeccable`.
- (c) Blind score, `all+design` minus `all`: the 95% interval lower bound is above 0.
- (d) Objective pass rate: `all+design` is at most 5 points below `impeccable`.
- (e) Owner ranking: `all+design` ranks at or above `impeccable` in at least half of the ranked cases.
- (f) Results, method, seed, costs, judge agreement, negative results and the failing cases are committed in `evals/EXPERIMENTS.md`.

If any of (a) to (e) fails, or the interval of (a) is too wide to decide, the result is "not shown". Then v1 does not claim replacement, and the owner decides the next step. The v1 result is "not shown" (D-021).
Trace: R-021 -> AC-021 -> `evals/EXPERIMENTS.md` result record.

**R-022 Simplify by evidence.** Before the candidate is frozen, remove or shorten skill text and references that show no benefit in development-case ablation. Then rerun the affected development cases.
AC-022: The ablation record lists each removed or kept part with its development-case result. The frozen candidate is the simplified one.
Trace: R-022 -> AC-022 -> `evals/EXPERIMENTS.md`.

### Constraints

- C-001: Agent-agnostic and technology-agnostic core. Source: D-012.
- C-002: No mandatory proprietary service, account, telemetry or design runtime. Source: D-003, out of scope.
- C-003: Send private project material to an external service only with explicit user permission. Research without network access uses local evidence and states the gaps. Source: global rules, v0.1 C-013.
- C-004: Do not change production code, dependencies or configuration without authorization. Design delegation is not that authorization. Source: D-005.
- C-005: No fabricated research, user feedback or verification. Source: v0.1 C-007.
- C-006: Respect third-party licenses. Do not copy Impeccable text or data into dkstack. Impeccable is a benchmark, not a source. Source: v0.1 C-011, R-063.
- C-007: Do not impose one aesthetic, design system or framework. Source: D-012.
- C-008: All dkstack repository rules of R-003. Source: dkstack `AGENTS.md`, ADR 0006.

## 6. High-level architecture and codebase context

Current dkstack (`1854494`): 18 skills in `skills/`, each a self-contained folder. `dk` routes to one primary skill. `dk-deliver` owns a change to a pull request. Shared references are identical copies, checked by `npm run check:skills`. Evaluations are in `evals/`, run by `scripts/eval.mjs` and `scripts/eval-experiment.mjs`.

Proposed impact:

- New design skills in `skills/`, named and split in the plan. Logical capabilities: direction (discovery, IA, flows, visual direction), artifacts, context (`PRODUCT.md`, `DESIGN.md`), critique and verification, refinement.
- Changes to `dk` (routing rules of R-002), `dk-build`, `dk-deliver`, `dk-review` (read `DESIGN.md`, run R-015 checks, R-010), `dk-init` (may offer to create `PRODUCT.md`). `dk-grill` stays the general clarification skill. A design skill may use it when present.
- Overlap boundaries: UI runtime performance stays with `dk-optimize`. Non-UI hardening stays with `dk-harden`. UX copy is a design capability. General prose stays with `dk-write`. `dk-init` does not write `DESIGN.md`.
- Eval harness extension (R-020).

Workflow for a substantial new design: discovery, direction, exploration, prototype, evaluation, refinement, handoff. It is not a fixed pipeline. Agents skip, repeat or call one step alone.

Invariants:

- Approved context comes before generic guidance.
- Design exploration does not authorize implementation.
- A visual-pass claim needs a render.
- A missing tool never gives a fabricated success.

## 7. High-level implementation sequence

1. Write and lock the holdout design cases (separate author). Write the development cases.
2. Extend the eval harness (R-020). Calibrate the judges on development cases.
3. Add the context files contract and the direction and artifact capabilities.
4. Add critique, verification and refinement capabilities.
5. Integrate with `dk`, `dk-build`, `dk-deliver`, `dk-review`, `dk-init`.
6. On development cases only: pilot the thresholds of AC-004, AC-009, AC-014, AC-015, run reference ablations (R-013), simplify (R-022). A threshold that the `impeccable` arm also cannot meet goes to the owner as a spec revision before the freeze.
7. Freeze the candidate. After owner approval of the cost, run the comparative holdout evaluation once (R-021). Report.

Concrete tasks belong to `dk-plan`.

## 8. Evidence-based definition of done

| AC | Evidence |
| --- | --- |
| AC-001 | Solo eval case per design skill, passed |
| AC-002 | `route-design-a..f`, passed |
| AC-003 | `npm run check`, `validate:skills-ref` green on the implementation commit |
| AC-004 | `minor-ui-1..3`: 9 of 9 runs create no file. At most 1 of 9 runs asks a discovery question (judge-classified) |
| AC-005 to AC-007 | Multi-turn collaboration cases, passed, transcripts kept |
| AC-008 to AC-010 | Context and handoff cases, passed. Existing engineering cases still pass |
| AC-011, AC-012 | Artifact cases with network and git checks, blind rubric |
| AC-013 | Ablation records |
| AC-014 to AC-017 | Seeded-defect fixtures, render cases, test inspection |
| AC-023 | Refinement cases, blind rubric, R-015 checks |
| AC-018, AC-019 | Completed Appendix A, eval set run without Impeccable |
| AC-020 to AC-022 | `evals/EXPERIMENTS.md` record with method, seed, costs, judge agreement, owner ranking, negative results |

An independent implementation review runs before the pull request is ready. No claim of parity, superiority or efficiency may exceed this evidence.

## Terminology changes

- Design context: `PRODUCT.md` and `DESIGN.md` of a project, with the status of each decision.
- Exploratory artifact: a disposable file that shows a design possibility. Not tracked in Git.
- Approved decision: a decision that the user accepted, or that the agent made under explicit delegation.
- Rendered verification: a check made on a screenshot or live render of the interface.
- Non-inferior: the lower bound of the 95% paired case-level bootstrap interval of the score difference is above the margin of AC-021.
- Decision log: the `## Decision log` section of `DESIGN.md`, one line per decision with its status.

## Research evidence and references

- dkstack at `1854494`: `AGENTS.md`, `docs/adr/0006-short-skills.md`, `skills/dk/SKILL.md`, `skills/dk-spec/`, `evals/README.md`, `evals/EXPERIMENTS.md`, `scripts/check-catalog.mjs`.
- Impeccable 4.13.8 at `~/.claude/skills/impeccable`: `SKILL.md`, `scripts/command-metadata.json`, `reference/routing.md`, `reference/document.md`, `reference/doctor.md`, `reference/hooks.md`, `reference/visualize.md`, `reference/region-map.md`, `agents/*.toml`, CLI help. Read 2026-12-15.
- Candidate normative sources for R-013, not yet adopted: WCAG 2.2 (W3C), Apple Human Interface Guidelines, Material Design 3, Fluent 2. Also the Design Tokens Community Group format, the MDN CSS reference and the Nielsen Norman Group heuristics.

## Appendix A: Impeccable 4.13.8 capability audit

Disposition: replace (dkstack must cover it in v1), exclude (owner decision), merge (covered as part of another capability).

| Impeccable function | What it does | Disposition | dkstack capability | Skill and eval case (AC-018) |
| --- | --- | --- | --- | --- |
| `init` | Discovery interview, writes `PRODUCT.md` | replace | Direction, context (R-005, R-008) | `dk-design`: `discovery-1`, `discovery-known` |
| `shape` | UX/UI plan before code, confirmed brief | replace | Direction, artifacts (R-005, R-011) | `dk-design`: `discovery-1`, `artifact-wireframe`, `artifact-flow` |
| `craft`, new-work flow | Build a new surface from a direction or comp | replace | Direction + handoff (R-010) | `dk-design`, `dk-deliver`: `handoff-deliver`, `solo-dk-design` |
| Surface modes (Persuade, Operate, Read, Experience) | Scale ambition by surface type | merge | R-013 surface-type topic, ablation-gated. All four in the eval set (R-020) | `dk-design`: no topic reference shipped (no ablation benefit yet). Surfaces in the holdout set |
| `document` | Derive `DESIGN.md` and sidecar from code (Stitch format) | replace | Context (R-008, R-009). Sidecar read and kept, not written | `dk-design`: `document-1`, `context-impeccable` |
| `extract` | Consolidate tokens and components | replace | Context (R-009) | `dk-design`, `dk-review`: `document-1`, `review-token-drift` |
| `critique` | UX review with heuristic score | replace | Critique (R-014) | `dk-critique`: `critique-1`, `critique-2`, `critique-3`, `critique-clean` |
| `audit` | A11y, performance, theming, responsive, anti-pattern checks, P0 to P3 | replace | Verification (R-015). UI performance hands off to `dk-optimize` | `dk-critique`: `verify-web-1`, `verify-web-2`, `verify-ios-1`, `verify-android-1`, clean controls |
| `polish` | Final consistency pass | replace | Refinement (R-023) | `dk-design`: `refine-polish` |
| `distill` | Remove complexity | replace | Refinement (R-023) | `dk-design`: `refine-simplify` |
| `harden` | Errors, i18n, overflow, edge cases | replace | Refinement (R-023), R-011 states, R-015 overflow | `dk-design`: `refine-resilience` |
| `onboard` | First-run flows, empty states | replace | Refinement (R-023), R-011 states | `dk-design`: `refine-onboarding` |
| `animate` | Purposeful motion, reduced motion | replace | Refinement (R-023), R-013 motion topic, R-015 reduced-motion check | `dk-design`: `refine-motion` |
| `colorize` | Strategic color | replace | Refinement (R-023), R-013 color topic | `dk-design`: `refine-color` |
| `typeset` | Typography | replace | Refinement (R-023), R-013 type topic | `dk-design`: `refine-type` |
| `layout` | Spacing, rhythm, hierarchy | replace | Refinement (R-023), R-013 spacing and layout topics | `dk-design`: `refine-layout`, `iterate-layout` |
| `clarify` | UX copy, labels, errors | replace | Refinement (R-023) | `dk-design`: `refine-copy` |
| `adapt` (web and native) | Responsive and cross-device adaptation | replace | Refinement (R-023), R-013 platform topics | `dk-design`: `refine-adapt` |
| `optimize` | UI performance | merge | `dk-optimize`, with UI cases in its scope | `dk-optimize`: no UI eval case in v1 |
| `bolder`, `quieter`, `delight`, `overdrive` | Intensity changes | exclude (D-014) | Intensity is a parameter of refinement (R-023) | none (excluded) |
| `live`, `generate` | In-browser picker and hot-swap variants | exclude (D-014) | Side-by-side variants in artifacts (R-012) | none (excluded) |
| `detect` CLI, `ignores` | Local anti-pattern and quality scanner, with ignore rules | replace | Verification (R-015) with client tools. No bundled scanner unless ablation shows benefit. Ignore rules: not needed without a scanner | `dk-critique`, `dk-build`, `dk-review`: `verify-web-1`, `build-ui-check`, `review-ui-check` |
| `hooks` | Detector hook on each UI edit | exclude (D-019) | `dk-build` and `dk-review` run R-015 checks (R-010) | none (excluded). `build-ui-check`, `review-ui-check` cover the checks |
| `craft-floor` reference | Minimum craft checklist before UI edits | merge | R-013 candidate topics, ablation-gated | `dk-design`, `dk-build`: `build-ui-check` |
| Motion capture (motion reviewer) | Capture motion for review | merge | R-016 with client tools, R-023 motion | `dk-critique`: `render-with-tool`, `refine-motion` |
| Critique storage, `signals` backlog | Keep critique scores for later `polish` | merge | Critique report to the user (R-014). No stored score file in v1 | `dk-critique`: `critique-1` |
| `doctor` | Repair drift in Impeccable context files and schemas | merge | Schema drift: not applicable, dkstack has no own schema version and reads the files as they are (R-008). Truth drift (code outgrew docs): R-009 | `dk-design`: `context-impeccable`, `context-conflict` |
| `pin` | Standalone command shortcut | merge | skills CLI and `dk` routing | `dk`: `route-design-a` to `route-design-f` |
| Comp pipeline: `visualize`, `generate-image`, `comp-spec`, region map, plate review | Image-generated comps and comp-to-code | exclude (D-018) | Code-led directions (R-011) | none (excluded) |
| `shot` CLI | Screenshot at shipped sizes | replace (D-020) | Rendered verification with client or project tools, limit reported when none (R-016) | `dk-critique`: `render-with-tool`, `render-no-tool` |
| `font-fetch` CLI, font index | Source and self-host fonts | replace (D-020) | R-013 type topic: choose a font and self-host local files. No bundled font index | `dk-design`: `refine-type` |
| `context` CLI | Load context, report stale context | replace | Context read (R-008), conflict report (R-009), `dk` routing (R-002) | `dk-design`, `dk`: `context-resume`, `context-conflict`, `route-design-a` |
| iOS and Android playbooks | Native platform guidance | replace | R-013 platform topics, R-015 native checks | `dk-critique`, `dk-design`: `verify-ios-1`, `verify-android-1`, `refine-adapt` |
| Subagents: finish reviewer, motion reviewer, documenter | Independent review and recording | merge | Critique (R-014), context (R-009). Independent review through `dk-delegate` | `dk-critique`, `dk-design`: `critique-1`, `document-1` |
| Subagent: asset producer | Raster assets from approved mocks | exclude (D-017) | v1 artifacts use SVG, CSS and user-supplied images | none (excluded) |
| Subagent: manual edit applier | Applies live-mode copy edits | exclude (D-014) | Part of `live` | none (excluded) |
| `install`, `update`, `check`, `link` | Distribution | merge | skills CLI | skills CLI: no eval case (distribution) |
| `login`, `whoami`, `status`, telemetry | Account and usage data | exclude | C-002 | none (excluded) |

## Revision history

| Version | Status | Author/date | Changed IDs/reason | Snapshot | Independent review | Owner approval |
| --- | --- | --- | --- | --- | --- | --- |
| 0.1 | DRAFT | ChatGPT, 2026-12-15 | Initial specification, 71 requirements | none | none | none |
| 0.2 | DRAFT | Claude Opus 5.5, 2026-12-15 | Consolidated 71 requirements to R-001 to R-022. Added D-013 to D-017, Appendix A, trace links, thresholds. Removed blockers | none | v0.1: REQUEST CHANGES (3 of 3) | none |
| 0.3 | DRAFT | Claude Opus 5.5, 2026-12-15 | Added R-023, D-018 to D-020. Changed R-007, R-008, R-009, R-010 to R-016, R-020 to R-022, Appendix A, sections 6 to 8 | none | v0.2: REQUEST CHANGES (Astra, Gemini) | none |
| 0.4 | APPROVED | Claude Opus 5.5, 2026-12-15 | Changed R-010, R-012, R-015, R-020, R-021, Appendix A (`doctor`) | none | v0.3: REQUEST CHANGES. v0.4: READY FOR OWNER APPROVAL (Astra, Gemini) | none |
| 0.5 | APPROVED | Claude Opus 5.5, 2026-12-16 | Added D-021 to D-023. Changed AC-009, AC-012, AC-015, AC-021 | none | Review of the record in PR #521 | Owner, agent session, 2026-12-16 |

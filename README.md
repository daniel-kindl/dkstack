# dkstack

Skills for the day your agent says it is done, and it is not.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/header-dark.svg">
  <img src="assets/brand/header-light.svg" alt="dkstack: skills for AI coding agents." width="1280">
</picture>

[![Release: read the latest version and notes](https://img.shields.io/github/v/release/daniel-kindl/dkstack?style=flat-square&labelColor=1e2833&color=1e2833&logo=github&logoColor=f6a623)](https://github.com/daniel-kindl/dkstack/releases/latest)
[![Checks: read the latest result for pushes to main](https://img.shields.io/github/actions/workflow/status/daniel-kindl/dkstack/validate.yml?branch=main&event=push&label=checks&style=flat-square&labelColor=1e2833&color=1e2833)](https://github.com/daniel-kindl/dkstack/actions/workflows/validate.yml?query=branch%3Amain+event%3Apush)
[![Website: read the latest result of its deployment](https://img.shields.io/github/actions/workflow/status/daniel-kindl/dkstack/deploy-website.yml?branch=main&label=website&style=flat-square&labelColor=1e2833&color=1e2833)](https://github.com/daniel-kindl/dkstack/actions/workflows/deploy-website.yml)
[![Skills: 22](https://img.shields.io/badge/skills-22-f6a623?style=flat-square&labelColor=1e2833)](#skills)
[![Format: Agent Skills](https://img.shields.io/badge/format-Agent_Skills-1e2833?style=flat-square&labelColor=1e2833)](https://agentskills.io/specification)
[![License: MIT](https://img.shields.io/github/license/daniel-kindl/dkstack?style=flat-square&labelColor=1e2833&color=1e2833)](LICENSE)
[![Last commit: read the history of main](https://img.shields.io/github/last-commit/daniel-kindl/dkstack/main?style=flat-square&labelColor=1e2833&color=1e2833)](https://github.com/daniel-kindl/dkstack/commits/main)
[![Stars: see who starred dkstack](https://img.shields.io/github/stars/daniel-kindl/dkstack?style=flat-square&labelColor=1e2833&color=1e2833&logo=github&logoColor=f6a623)](https://github.com/daniel-kindl/dkstack/stargazers)

Your agent can write code. dkstack is a set of 22 [Agent Skills](https://agentskills.io/specification) for the rest of the job. With them, it finds the cause, proves the fix, gets a review from another agent and tells you what it did not test.

```bash
npx skills add daniel-kindl/dkstack
```

[Website](https://daniel-kindl.github.io/dkstack/) · [One real bug](#one-real-bug-start-to-finish) · [Install](#install) · [Skills](#skills) · [Update](#update) · [Get help](#get-help)

## One real bug, start to finish

> everytime I try to install update for folium it fails

That was the whole request. From the first finding to [the merge](https://github.com/daniel-kindl/folium/pull/84), it took 34 minutes. Some messages are shorter here.

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="assets/brand/run/cause.svg" width="260" alt="A cube that is open at the front. A lens shows the block with the bug."><br>
      <b>First it finds the cause.</b><br>
      "Android logged 'Continuing with installation', then 'Session was abandoned' 1 ms later."<br>
      <sub>16:28&nbsp;·&nbsp;<a href="skills/debug-failure/SKILL.md">debug&#8209;failure</a></sub>
    </td>
    <td width="33%" valign="top">
      <img src="assets/brand/run/red.svg" width="260" alt="24 blocks. Two of them are down, each with a cross."><br>
      <b>Then it writes tests that fail.</b><br>
      "Both fail for the right reason."<br>
      <sub>16:30&nbsp;·&nbsp;<a href="skills/deliver-change/SKILL.md">deliver&#8209;change</a></sub>
    </td>
    <td width="33%" valign="top">
      <img src="assets/brand/run/green.svg" width="260" alt="24 blocks, and all of them stand up."><br>
      <b>Now it fixes the bug.</b><br>
      "Green, 24 of 24."<br>
      <sub>16:31&nbsp;·&nbsp;<a href="skills/deliver-change/SKILL.md">deliver&#8209;change</a></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <img src="assets/brand/run/review.svg" width="260" alt="An agent with a lens in front of a sheet with four check marks."><br>
      <b>A second agent reviews the fix.</b><br>
      "The implementation meets all four acceptance criteria."<br>
      <sub>16:41&nbsp;·&nbsp;<a href="skills/review-change/SKILL.md">review&#8209;change</a></sub>
    </td>
    <td width="33%" valign="top">
      <img src="assets/brand/run/limits.svg" width="260" alt="A cube with one part that is only a dashed outline with a question mark."><br>
      <b>It says what it did not test.</b><br>
      "NOT RUN: a real Play Protect dialog on the fixed code."<br>
      <sub>16:47&nbsp;·&nbsp;<a href="skills/deliver-change/SKILL.md">deliver&#8209;change</a></sub>
    </td>
    <td width="33%" valign="top">
      <img src="assets/brand/run/merge.svg" width="260" alt="A cube without its last block. The block waits above the gap, under a pointer."><br>
      <b>You decide when to merge.</b><br>
      "test it on the A14 then merge it"<br>
      <sub>17:02&nbsp;·&nbsp;you&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</sub>
    </td>
  </tr>
</table>

## What you can count on

- **You merge.** No skill merges a pull request, pushes to your default branch or makes a release.
- **A question gets an answer, not a change.** The skills that can change code only analyze until you ask for the change.
- **A test fails first.** The agent shows you the failure before the change and the pass after it. It does not change an acceptance test to make it pass.
- **The author does not do the review.** With `deliver-change`, an agent that did not write the change reviews the exact commit that you get.
- **"Done" is one of four states.** `deliver-change` ends with `READY_TO_MERGE`, `LOCAL_COMPLETE`, `AWAITING_REVIEW` or `BLOCKED`.
- **A check that did not run has the label `NOT RUN`**, with the reason.
- **Each skill works alone.** Install one or all of them. A small fix stays small.

## Install

The [skills CLI](https://github.com/vercel-labs/skills) needs Node.js. Run the command above in your project. It asks which skills you want and which agents you use.

Then say "set up dkstack" to your agent, one time. It shows you an `AGENTS.md` with the hard limits and the facts of your project, and writes it only after your OK. You can read [the template](sample-AGENTS.md) first.

| To | Run |
| --- | --- |
| See the skills first | `npx skills add daniel-kindl/dkstack --list` |
| Install one skill | `npx skills add daniel-kindl/dkstack --skill debug-failure` |
| Install all, with no questions | `npx skills add daniel-kindl/dkstack --skill '*' -y` |
| Install one release | `npx skills add https://github.com/daniel-kindl/dkstack/tree/<tag>` |

Without a tag, you get `main`, which can have changes that are not in [a release](https://github.com/daniel-kindl/dkstack/releases) yet.

## Skills

You do not need to know the names. Say what you want, and your agent finds the skill. Start with `dk` to make sure that it uses one, or name a skill, for example `/review-change`.

Select a picture to see how the skill works. Select a name to read its `SKILL.md`.

### Decide

Each of these skills ends with no open question.

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | You say, and you get |
| :---: | --- |
| <a href="https://daniel-kindl.github.io/dkstack/skills/clarify-idea/"><img src="assets/brand/icons/clarify-idea.svg" width="96" alt="The page of clarify-idea"></a> | **[clarify-idea](skills/clarify-idea/SKILL.md)**<br>"grill me about this idea"<br>It reads the project to find the facts, then asks you only what you must decide. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/write-spec/"><img src="assets/brand/icons/write-spec.svg" width="96" alt="The page of write-spec"></a> | **[write-spec](skills/write-spec/SKILL.md)**<br>"write a spec for the CSV export"<br>Requirements that another agent can build and test, with an independent review before you approve them. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/plan-slices/"><img src="assets/brand/icons/plan-slices.svg" width="96" alt="The page of plan-slices"></a> | **[plan-slices](skills/plan-slices/SKILL.md)**<br>"break this feature down"<br>A large feature in small parts. Each part works by itself, and the part with the most risk comes early. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/choose-architecture/"><img src="assets/brand/icons/choose-architecture.svg" width="96" alt="The page of choose-architecture"></a> | **[choose-architecture](skills/choose-architecture/SKILL.md)**<br>"which approach should we use for sync?"<br>The realistic options with what each one costs, and one recommendation. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/audit-codebase/"><img src="assets/brand/icons/audit-codebase.svg" width="96" alt="The page of audit-codebase"></a> | **[audit-codebase](skills/audit-codebase/SKILL.md)**<br>"audit this codebase"<br>The risks in your codebase, with the worst one first. It changes nothing. |

### Build and fix

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | You say, and you get |
| :---: | --- |
| <a href="https://daniel-kindl.github.io/dkstack/skills/build-change/"><img src="assets/brand/icons/build-change.svg" width="96" alt="The page of build-change"></a> | **[build-change](skills/build-change/SKILL.md)**<br>"implement the CSV export, do not commit"<br>The change, a test that failed before it, and a check in the real software. No commits. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/debug-failure/"><img src="assets/brand/icons/debug-failure.svg" width="96" alt="The page of debug-failure"></a> | **[debug-failure](skills/debug-failure/SKILL.md)**<br>"why does the March report show the wrong total?"<br>The cause of a failure, and a command that shows it. It fixes the bug if you ask. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/simplify-code/"><img src="assets/brand/icons/simplify-code.svg" width="96" alt="The page of simplify-code"></a> | **[simplify-code](skills/simplify-code/SKILL.md)**<br>"clean up this code"<br>Less code with the same behavior. The same tests pass before and after. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/optimize-performance/"><img src="assets/brand/icons/optimize-performance.svg" width="96" alt="The page of optimize-performance"></a> | **[optimize-performance](skills/optimize-performance/SKILL.md)**<br>"make this page load faster"<br>It measures, changes one thing and measures again. It keeps only real gains. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/fix-risks/"><img src="assets/brand/icons/fix-risks.svg" width="96" alt="The page of fix-risks"></a> | **[fix-risks](skills/fix-risks/SKILL.md)**<br>"make the login robust"<br>Fixes for the security and reliability problems that matter most, each with a test. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/set-up-checks/"><img src="assets/brand/icons/set-up-checks.svg" width="96" alt="The page of set-up-checks"></a> | **[set-up-checks](skills/set-up-checks/SKILL.md)**<br>"make the tests faster for agents"<br>Commands with which an agent can run and test your project. If they exist already, it changes nothing. |

### Design

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | You say, and you get |
| :---: | --- |
| <a href="https://daniel-kindl.github.io/dkstack/skills/design-ui/"><img src="assets/brand/icons/design-ui.svg" width="96" alt="The page of design-ui"></a> | **[design-ui](skills/design-ui/SKILL.md)**<br>"make the settings page look better"<br>Some versions of a screen. You choose, and it continues with the one that you like. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/review-ui/"><img src="assets/brand/icons/review-ui.svg" width="96" alt="The page of review-ui"></a> | **[review-ui](skills/review-ui/SKILL.md)**<br>"does this page look right?"<br>It uses your screen and shows you what is wrong, with a picture when it can make one. |

### Check and explain

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | You say, and you get |
| :---: | --- |
| <a href="https://daniel-kindl.github.io/dkstack/skills/review-change/"><img src="assets/brand/icons/review-change.svg" width="96" alt="The page of review-change"></a> | **[review-change](skills/review-change/SKILL.md)**<br>"review this branch"<br>One clear answer for one exact commit: `APPROVE`, `REQUEST CHANGES` or `INCOMPLETE`. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/update-docs/"><img src="assets/brand/icons/update-docs.svg" width="96" alt="The page of update-docs"></a> | **[update-docs](skills/update-docs/SKILL.md)**<br>"update the README"<br>It finds the docs that your change made wrong, and corrects them. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/write-clearly/"><img src="assets/brand/icons/write-clearly.svg" width="96" alt="The page of write-clearly"></a> | **[write-clearly](skills/write-clearly/SKILL.md)**<br>"shorten this status update"<br>Your text with the point first, and with each risk still in it. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/write-pr/"><img src="assets/brand/icons/write-pr.svg" width="96" alt="The page of write-pr"></a> | **[write-pr](skills/write-pr/SKILL.md)**<br>"write the PR"<br>A pull request text from the real diff. It says which checks did not run. |

### Hand over the whole job

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | You say, and you get |
| :---: | --- |
| <a href="https://daniel-kindl.github.io/dkstack/skills/pick-skill/"><img src="assets/brand/icons/pick-skill.svg" width="96" alt="The page of pick-skill"></a> | **[pick-skill](skills/pick-skill/SKILL.md)**<br>"dk make this faster"<br>Say what you want. It selects the skill. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/deliver-change/"><img src="assets/brand/icons/deliver-change.svg" width="96" alt="The page of deliver-change"></a> | **[deliver-change](skills/deliver-change/SKILL.md)**<br>"dk fix the negative price bug"<br>The whole path from your request to a pull request that is ready to merge. It never merges. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/delegate-work/"><img src="assets/brand/icons/delegate-work.svg" width="96" alt="The page of delegate-work"></a> | **[delegate-work](skills/delegate-work/SKILL.md)**<br>"get a second opinion on this"<br>It gives work to other agents and checks what comes back. |
| <a href="https://daniel-kindl.github.io/dkstack/skills/set-up-dkstack/"><img src="assets/brand/icons/set-up-dkstack.svg" width="96" alt="The page of set-up-dkstack"></a> | **[set-up-dkstack](skills/set-up-dkstack/SKILL.md)**<br>"set up dkstack"<br>One set of rules for all agents in your project. |

### Get better yourself

No agent starts this skill. Only you can.

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | You say, and you get |
| :---: | --- |
| <a href="https://daniel-kindl.github.io/dkstack/skills/teach-me/"><img src="assets/brand/icons/teach-me.svg" width="96" alt="The page of teach-me"></a> | **[teach-me](skills/teach-me/SKILL.md)**<br>"/teach-me make me defend this PR"<br>It asks you to explain your code before it explains anything. Then you solve a new problem alone. |

## Update

```bash
npx skills update
```

This updates only the skills that you have. Add `--discover` to also get new skills. In a project, add `--prune` to remove the skills that a release deleted. Read the [release notes](https://github.com/daniel-kindl/dkstack/releases) before a new major version.

<details>
<summary><b>Your skills have names with <code>dk-</code></b></summary>

Each skill now has a plain name, and the old names have no alias. `dk-grill` is now `clarify-idea`, for example. The [migration table](skills/set-up-dkstack/references/migration.md) has all of them.

1. Install the new skills.
2. Say "set up dkstack" to your agent. It finds the old names and proposes the new ones.

To remove an old skill from a global installation, run `npx skills remove -g <skill>`.

</details>

<details>
<summary><b>You use version 1 or 2</b></summary>

- **Version 2:** follow [ADR 0003](docs/adr/0003-v3-skill-catalog.md#migration). `dk-setup` is now `set-up-dkstack`.
- **Version 1:** agents read its rules online from the `v1` branch. That branch still works, but it gets no more changes. Follow [ADR 0002](docs/adr/0002-installable-skills.md#migration), and use `set-up-dkstack` in place of `dk-setup` in step 2.

</details>

## Get help

[Open an issue](https://github.com/daniel-kindl/dkstack/issues) for a question, a problem or an idea. Name your agent, the dkstack version and what you expected. For a security problem, use the [security policy](SECURITY.md).

To change something, start with an issue and the [contribution guide](CONTRIBUTING.md). [@daniel-kindl](https://github.com/daniel-kindl) owns dkstack and approves each change.

## License

[MIT](LICENSE). The [asset guide](assets/brand/README.md#license-and-sources) has the sources of the font and the artwork.

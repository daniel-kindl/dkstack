# Review and merge

Every change reaches `main` through a reviewed pull request. No change reaches `main` without review.

The author writes the pull request body with the `dk-pr` skill. This page
keeps the review and merge rules.

## Rules

- State the scope and the acceptance criteria of the change, for example in an issue, a
  specification, a plan or the pull request body. Reason: the review checks the change against
  them. A pull request from a bot needs none. See [pull requests from bots](#pull-requests-from-bots).
- When the project uses issues, link each issue that the pull request covers. Follow the
  project's convention for how many issues, branches and pull requests a task has. Reason: each
  change stays traceable.
- The author must not review, approve or merge their own pull request. One agent can do many
  tasks, but not the review of its own work. Reason: a second agent finds errors that the author
  does not see.
- The pull request body lists the tests that prove the behavior. It names each check that did not
  run as NOT RUN. Reason: the reviewer must know what was tested.
- The review gives one outcome for the exact head: APPROVE or REQUEST CHANGES. INCOMPLETE is a
  status, not a third verdict. It says that the evidence is not sufficient for a decision. Reason:
  one outcome tells the author the next step.
- The author starts an independent reviewer after completing the change and self-review.
  Supply the scope and the acceptance criteria, diff, rules, head SHA and check evidence. The reviewer must not have
  implemented the change. See the `dk-delegate` skill.
- After an outcome that is not APPROVE, the author fixes each P0 to P2 finding with the `dk-build`
  skill, or supplies the missing evidence. A P3 finding is advisory. Then the author gets a new independent review of
  the new head. Repeat until the outcome is APPROVE. Do not ask the owner whether to
  fix a finding. Ask the owner only for a decision that only the owner can make. If you think
  that a finding is wrong, give the evidence to the next reviewer. Post it on the pull request
  only with an explicit OK for that comment. The next review decides.
  The author starts each subsequent reviewer without waiting for routine owner instructions. A new
  commit invalidates a prior passing verdict for the old head. If review cannot proceed or successive
  rounds make no progress, report the blocker instead of claiming approval.
  Reason: a finding that is not fixed reaches `main`, and a question about each fix stops the
  work.
- The reviewer merges only with an explicit OK from the owner for that merge. The reviewer
  merges only the head that they reviewed. The reviewer merges only when the review
  passes and all required checks are green. The reviewer also merges only when the code host shows
  the pull request as ready to merge with no rule bypassed. The author never merges. The
  owner may also merge, including a pull request that they
  authored, after the same checks pass. Reason: a later push, a failed check, an open finding or a bypassed rule
  must not reach `main`.
- Use squash merge only and keep history linear. Reason: each pull request becomes one commit on
  `main`.
- The pull request title is the commit message. It must be a
  conventional commit. Reason: squash merge uses the title as the
  commit title.
- To update a branch, merge `main` into it. Do not rebase a pushed branch. Reason: a rebase of a
  pushed branch needs a force-push.

To merge only the reviewed head on GitHub, give the head SHA of the review to `gh`:

```bash
gh pr merge --squash --match-head-commit <sha> <number>
```

The command fails if the head of the pull request is not `<sha>`. Reason: a push after the review
must not reach `main` without a new review.

## Pull requests from bots

A bot can open a pull request, for example a dependency update from Renovate or Dependabot. On
GitHub, the login of a bot account ends in `[bot]`. A bot pull request uses these rules:

- It needs no issue link. Reason: a dependency update has no issue.
- Its body needs no `dk-pr` sections and no `Observability:` line. Reason: the bot writes the body.
- Its body needs no list of tests and no NOT RUN lines. The reviewer records the result of each
  required check in the review. Reason: the bot does not run the tests, and the reviewer must
  still know what was tested.
- It needs the other rules on this page: an independent review, one outcome, green required
  checks, a conventional commit title and a squash merge. Reason: a dependency update can break
  the build or bring a vulnerability.
- With an explicit OK for that edit, the reviewer can make the title a conventional commit of
  50 characters or fewer. Example: `chore(deps): bump node to 24.3.0`. Without the
  OK, report the title as a finding. Reason: squash merge uses the title as the commit title, and
  an edit on the code host is an external action.
- If an agent pushes a commit to a bot pull request, the agent is an author of the pull request.
  The agent adds a Summary and Evidence for its commit to the body. The issue link stays optional.
  Reason: the reviewer must know what the agent changed.

A project can have a stricter rule for bots in its `AGENTS.md`. The project rule applies.

## After the merge

The agent that merged cleans the local clone that it used for the merge. When the owner
merges, the owner can ask an agent to do these steps.

The author also cleans up after the merge. When an agent other than the author merged, the
author removes each worktree that it or its subagents made for the pull request. It also
deletes the local branch. The author uses the steps below, with the same checks. Reason: the
agent that merged does not know the worktrees of the author. They stay, and the next agent can
start on old code.

A worktree of a subagent can have its own branch, or no branch. Treat it as the worktree of the
merged branch only when its tip is the merged head or an ancestor of it. Keep each other
worktree, and name it in your report.

- Switch to `main` and update it with a fast-forward only. Reason: the next task starts from the
  merged state, and a fast-forward never makes a merge commit on `main`.
- Remove the worktree of the merged branch. Then delete the local branch. Reason: a stale
  worktree or branch can make the next agent start on old code.
- Remove a worktree only when it has the merged branch checked out and
  `git status --short --ignored` shows no file that you cannot make again. If it shows such a
  file, stop and tell the owner. A build output or `node_modules/` can be made again. Reason:
  `git worktree remove` also deletes ignored files, for example `.env`. A worktree with no
  branch checked out can hold commits that are on no branch.
- A branch is stale only when its pull request is merged into `main` and its tip is the
  merged head or an ancestor of it. Delete only stale branches. Reason: a squash merge does not
  make the branch an ancestor of `main`, so `git branch -d` refuses it. The check on the merged
  head proves that the branch has no commit that is not merged.
- Keep each other branch and worktree, and name it in your report. Reason: it can hold work that
  is not merged, for example from a pull request that was closed without a merge.
- Never discard uncommitted changes or a commit that is not merged. Stop and tell the owner.
  Reason: the work can be lost. Do not delete a branch with unmerged work.
- Prune the stale remote-tracking refs and worktree records. Reason: a pruned clone shows which
  remote branches were deleted.

On GitHub, use `git` and `gh`. These commands were verified with `git` 2.55.0 and `gh` 2.97.0:

```bash
# Go to the main worktree. Update the remote refs and remove the deleted ones.
git fetch --prune
git switch main
git pull --ff-only

# Remove the worktree of the merged branch. The first command must print the merged
# branch. The second must print no file that you cannot make again. If not, stop and tell
# the owner. The remove also fails for a tracked change or an untracked file.
git worktree list
git -C <path> branch --show-current
git -C <path> status --short --ignored
git worktree remove <path>
git worktree prune

# Delete each local branch whose remote branch is gone, but only when its pull request is
# merged into main and its tip is the merged head or an ancestor of it.
for b in $(git for-each-ref --format='%(refname:short) %(upstream:track)' refs/heads \
    | awk '$2 == "[gone]" {print $1}'); do
  merged=$(gh pr list --state merged --base main --head "$b" --json headRefOid -q '.[0].headRefOid')
  [ -n "$merged" ] && git merge-base --is-ancestor "$b" "$merged" && git branch -D "$b" \
    || echo "kept: $b"
done

# Name each branch that is left in your report.
git branch --format='%(refname:short)' | grep -vx main
```

A branch that is checked out in a worktree is not deleted. Remove its worktree first.

## Good example

The pull request title is `docs(workflow): write the team operating rules`. The body says
`Closes #8`.

## Bad example

The pull request title is `update docs`. The body does not state the scope or link the issue that the project uses.

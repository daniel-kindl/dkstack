# GitHub delivery

The commands for GitHub delivery in the `deliver-change` skill. Read this file only in GitHub delivery.

The commands use the REST API through `gh api`, because some clients block the GraphQL API. Replace `<owner>`, `<repo>`, `<n>`, `<sha>`, `<base>` and `<remote>` with the values of the task. `<remote>` is the remote that you selected for delivery. For a host other than `github.com`, add `--hostname <host>` to each `gh api` command. A `gh pr` command is also correct when it works in your client.

## Check the access

```bash
gh auth status --hostname <host>
gh api repos/<owner>/<repo> --jq '{push: .permissions.push, default: .default_branch}'
```

Use GitHub delivery only when `push` is `true`. The default branch is the usual target.

## Open or update the pull request

```bash
git push -u <remote> <task-branch>
gh api repos/<owner>/<repo>/pulls -f title='<title>' -f head='<task-branch>' -f base='<base>' -F body=@<body-file>
gh api -X PATCH repos/<owner>/<repo>/pulls/<n> -F body=@<body-file>
```

Write `<body-file>` outside the working tree, so that no commit adds it. Before you open a new pull request, look for an open one from the same branch:

```bash
gh api "repos/<owner>/<repo>/pulls?head=<owner>:<task-branch>&state=open" --jq '.[].number'
```

## Read the state

```bash
# The head, the merge state, the draft flag and auto-merge.
gh api repos/<owner>/<repo>/pulls/<n> \
  --jq '{state, draft, merged, head: .head.sha, mergeable, mergeable_state, auto_merge}'
# The checks and the statuses of the head.
gh api "repos/<owner>/<repo>/commits/<sha>/check-runs?per_page=100" \
  --jq '.check_runs[] | {name, status, conclusion, details_url}'
gh api repos/<owner>/<repo>/commits/<sha>/status --jq '.statuses[] | {context, state}'
# The required checks of the base branch, from the rulesets and the branch protection.
gh api repos/<owner>/<repo>/rules/branches/<base>
gh api repos/<owner>/<repo>/branches/<base>/protection/required_status_checks
# The reviews and the comments.
gh api "repos/<owner>/<repo>/pulls/<n>/reviews?per_page=100" --jq '.[] | {user: .user.login, state, commit_id}'
gh api "repos/<owner>/<repo>/pulls/<n>/comments?per_page=100"
gh api "repos/<owner>/<repo>/issues/<n>/comments?per_page=100"
```

A request for the branch protection can fail with 404 when you are not an admin. Then use the rulesets, and treat each check that runs on the pull request as required.

The `mergeable_state` field has these values:

| Value | Meaning | Next step |
| --- | --- | --- |
| `clean` | GitHub can merge. | Check the other facts of the gate. |
| `unstable` | A check that is not required failed. | Find out if the change caused it. |
| `blocked` | A required check or a required review is missing. | Wait, fix the check, or report AWAITING_REVIEW. |
| `behind` | The base has new commits, and the rule asks for an up-to-date branch. | Merge the base into the task branch. |
| `dirty` | A conflict. | Merge the base and resolve the conflict. |
| `draft` | The pull request is a draft. | Mark it ready for review only when the work is complete. |
| `unknown` | GitHub has not computed it yet. | Read the state again after the next event. |

## Wait for events

Use the first mechanism that your client has:

1. A native event for the pull request, for example a subscription to its activity. End your turn, and act when an event comes.
2. A tool that wakes you when a background command prints a line or ends.
3. One blocking command with a time limit, for example `timeout 1800 gh run watch <run-id> --exit-status`. Find the run IDs of the head with `gh api "repos/<owner>/<repo>/actions/runs?head_sha=<sha>" --jq '.workflow_runs[].id'`.

Do not write your own loop with `sleep`. Do not post a comment only to say that you wait. Stop the subscription or the watch before your final report.

## Act on a result

- A failed check: read the log with `gh run view <run-id> --log-failed`. Find out if the change caused the failure.
- A flake: show that the failure is not related to the change. Then run the failed jobs again once with `gh api -X POST repos/<owner>/<repo>/actions/runs/<run-id>/rerun-failed-jobs`.
- A review comment: check it against the code. Fix it, or reply in its thread with the evidence.

```bash
gh api repos/<owner>/<repo>/pulls/<n>/comments/<comment-id>/replies -f body='<reply>'
```

## The gate

Read the state again just before the report. Report READY_TO_MERGE only when the head SHA in each result is the head of the task branch.

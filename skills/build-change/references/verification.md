# Verification

Read this file when you select the evidence for a behavior, build a verification capability, or protect or check an oracle.

## Select the evidence

Prove each behavior where a user or a caller observes it. Select the cheapest technique that fails when that behavior breaks.

| The behavior | Strong evidence |
| --- | --- |
| One input gives one output | An example test of the public function or command |
| A rule over many inputs, for example a round trip, an order or a limit | A property test with generated input and a recorded seed |
| State over a sequence of actions, for example an editor, a cart or a queue | A state-machine test: random action sequences, checked against a simple model or invariants, shrunk to the shortest failing sequence |
| Wiring between parts, for example flags, routes, serialization or configuration | An end-to-end test through the real entry point |
| A contract with another service | A contract test of the recorded request and response |
| A user workflow in a UI | A driver of the real UI that checks behavior properties. See [UI](#ui) |
| Input from outside, for example a parser or a decoder | A fuzz run with a time limit and a saved corpus |
| A speed or memory budget | A benchmark with the budget and the measured noise |
| Ordering or concurrency that tests cannot cover | A model checker, only when the risk justifies the cost |
| Tests of unknown quality | Mutation: break the code on purpose and see the tests fail |

Unit tests give fast and precise feedback for isolated logic. They do not prove that the application works. A count of passed tests and a coverage number are not evidence of correctness.

A mock or a stub of a boundary proves only the code on your side of it. Prove each boundary that the change crosses through the real path at least once, for example against the real database or a sandbox. When you cannot, name the boundary as not verified.

A check that never failed proves nothing. See each new test fail on the old code, or on a deliberate break that you then revert. It must fail for the intended reason. A failure from a missing import, a missing fixture or a typo proves nothing.

## UI

Check what the user can do and see. Do not check how the UI is built.

- Good properties: undo then redo restores the document. Save then reopen keeps the content. A repeated action adds no duplicate. Keyboard and pointer give the same result. A read-only view cannot change data. An interrupted workflow recovers. Each essential control stays reachable at the smallest supported size. No sequence of actions crashes the application.
- Do not assert CSS values, pixel positions, corner radii or the internal structure of components.
- Generate action sequences from the controls that the user can reach, with a seed. Check the invariants after each step. On a failure, shrink to the shortest sequence. Print the seed and the sequence as a command that replays it.
- Keep four kinds of checks apart: function, accessibility, visual and design quality. Use a screenshot comparison only where the look is the requirement. Design quality is a critique, not a test.
- Use the driver that the project has, for example a browser driver, the UI automation of the platform or a pseudo-terminal. If you cannot drive the UI, test the state and the actions behind it, and say that the render was not checked.

## Progressive verification

1. Inner loop: the fastest check of the changed code, in seconds, after each edit.
2. Focused: the checks of the changed behavior and its direct consumers.
3. Full: the gate of the project, before the handoff.
4. Independent: an agent that did not write the change runs the oracle on the exact head.

To make a loop faster, use what the project has first: incremental builds, test selection by path or name, watch mode, parallel runs and caches. Never remove a check from the gate to make it faster. Time to verified correctness counts, not time to the first green check.

## Failure output

A failed check prints what failed, the expected and the observed result, and the location. It prints one command that reproduces the failure, with the seed or the input. It prints the path of the full log and the artifacts. Keep the console output short. Keep the full evidence in a file.

## The oracle

The oracle is the evidence that decides if a change is correct. It includes acceptance tests, expected outputs, fixtures, snapshots, golden files, properties and budgets. It also includes each file that selects or runs the checks. Examples are the runner configuration, the test scripts of the manifest, build scripts, CI workflows and the versions of the test tools.

### Protect it

1. Fix the oracle before the implementation. When you have the OK to commit, commit it first. Otherwise name its paths and keep their existing expectations unchanged. Record `Oracle: <commit or none> <paths>` in the plan or the pull request body.
2. The implementer does not change or remove an existing expectation of the oracle. New tests and tools are allowed.
3. When the implementer thinks that the oracle is wrong, write a challenge: the check, the expected result and the evidence. Do not change the oracle. An independent reviewer assesses the challenge, and the owner decides.
4. An approved change of the oracle goes in a separate commit with the title `test(oracle): <reason>`.

### Check it

As the reviewer, for the base `B`, the exact head `H` and the oracle commit `O`. When no oracle commit is named, `O` is `B`. Do each step in a temporary worktree, not in your own work folder. Remove the worktrees at the end. If you cannot create a worktree or run the tests, write steps 3 and 4 as NOT RUN.

1. Run `git diff B H -- <oracle paths>` and `git log B..H -- <oracle paths>`. Each changed or removed line of an existing expectation is a finding, unless an approved `test(oracle)` commit has it. Added tests are allowed. After `O`, the acceptance tests of `O` do not change.
2. Read the rest of the diff for an indirect change:
   - A skip or only marker, also in a new test, a lower threshold or a longer timeout.
   - A mock of the code under test, or an error handler that hides failures.
   - A new environment switch, a changed test discovery or a new version of a test tool.
   - A changed helper outside the oracle paths that the oracle uses.
3. Run the trusted oracle on `H`: `git worktree add --detach <dir> H`, then `git -C <dir> checkout O -- <oracle paths>`, then the test command of the project in `<dir>`. It must pass.
4. Run the new tests on the old code: `git worktree add --detach <dir2> B`, then `git -C <dir2> checkout H -- <new test paths>`, then the tests in `<dir2>`. A test of changed behavior must fail on an assertion of that behavior, not on a missing file or import. A characterization test of kept behavior must pass.

### Limits

These steps find a manipulation. They do not prevent it. An agent with a shell can change any file, and a worktree is not a security boundary. The check covers only the named paths and what the reviewer reads. When the implementer made `O`, compare `O` with the request, because a weak oracle passes each step. Only the code host enforces the oracle. Examples are a protected branch, required reviews, code owners for the oracle paths, and a CI job that runs the oracle from the base branch. These are settings of the owner: recommend them, do not change them. Write "independently verified" only when an agent that did not write the change did step 3.

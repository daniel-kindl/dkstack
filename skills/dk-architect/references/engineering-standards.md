# Engineering standards

These are the default engineering standards of dkstack. Apply them in proportion to the risk of the change. They are not rigid metrics.

## Precedence

- A stricter rule of the project stays. A dkstack default does not replace it, unless the owner of the project changes the rule.
- Follow the conventions of the project. If a convention causes harm, say so. Do not change it without the owner's OK.

## Proportion

Set the risk of the change from its highest signal. Spend effort and verification in proportion to it.

- Low: a local change that is easy to revert, for example docs, tests, a pure function or a private helper. Run the focused checks. Do not plan or specify only because a skill exists. A pull request still gets the review that the project requires.
- Normal: changed behavior in one component. Run the checks of the changed components and their direct consumers.
- High: security, permissions, money, stored data, migrations, concurrency, a public API or format, CI, release or deploy paths, or many components. Run the full checks that the project requires. Get an independent review.

Keep these apart:

- A hard limit or a permission rule is mandatory at each risk level.
- A project rule is mandatory for that project.
- A default of a skill is a strong recommendation. Do not follow it when it gives a worse result, and say why.
- A technique is optional. Use it when it helps.

## Design

- Make the simplest design that does the job. Add no abstraction, option or feature that nobody asked for.
- Start with one deployable unit. Distribute a system only for a real need.
- Apply DRY to knowledge, not to text. Two pieces of code that look the same but change for different reasons can stay separate.
- Keep clear boundaries between modules. Give each state one owner.
- State the contract of each interface: inputs, outputs, errors and limits. Check the contract where data comes into the system.

## Errors and resources

- Handle each error at the boundary that can act on it. Do not hide an error.
- Keep the meaning of validation, cancellation, cleanup and failure when you change code.
- Release each resource that you open, also on the error path.
- Make concurrent code safe, or keep it out of the design.

## Security, privacy and data

- Give each part the least access that it needs.
- Validate input from outside the trust boundary.
- Keep secrets and personal data out of code, logs and test data.
- Protect the integrity of stored data. Plan how to recover it after a failed change.

## Verification

- Test the behavior that changed, at the level that shows the risk. Also test the failure paths, not only the normal path.
- Use real dependencies where it is practical. Use a test double at a boundary that is not deterministic or that is outside the system.
- Do not make a test weaker to make it pass.
- Run the checks of the components that the change affects and of their consumers. Do not run unrelated suites by default.
- Fix each error, warning and hint that the change adds. Investigate a relevant old one, but do not let it grow the scope.
- Report only the checks that ran. Say which checks passed, failed, are pending, were skipped or were not available.
- Keep a failure that the change causes apart from an old failure that is not related to the change.

## Root causes

- Fix the cause of a defect, not only its symptom.
- Use evidence to find the cause. Do not rely on a checklist alone.

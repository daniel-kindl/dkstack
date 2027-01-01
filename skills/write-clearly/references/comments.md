# Code comments

A comment explains why, not what. Delete commented-out code and vague TODOs. Update or remove a comment when the code changes.

## A comment as a signal

Some comments show a problem in the code. Do not keep such a comment as the fix.

- A comment that explains a workaround or a surprise in your own code shows a design problem. Fix the cause, then delete the comment. If the cause is out of scope, keep the comment and propose an issue to the person. With an explicit OK, open the issue and link it in the comment. A temporary warning suppression uses the same model.
- A comment that guards a constraint, for example "do not remove" or "do not change the order", is a rule that nothing enforces. Encode the constraint as a type, a runtime check, a test or a lint rule. Write the failing test first. Then delete the comment.
- A reviewer reports each such comment as a finding. The author fixes it in the same pull request.

Example: replace `// Do not sort here. Sorting broke the export last time.` with a test that fails when the order changes.

## Comments that stay

Code cannot hold this information:

- A license header.
- A link to an external specification, for example an RFC.
- A doc comment on a public API.
- A fact that the project cannot change, for example a bug in a third-party tool, a protocol rule or a law. Link the source, for example `// The payment API returns HTTP 200 for a declined card. Read the status field.`

---
name: dk-plain
description: "Use when the main output of a task is text that people or agents will read, such as docs, specifications, reviews, pull request bodies, error messages or product copy, or when you rewrite, proofread or assess such text. Also use for all text when a project rule requires ASD-STE100. Applies clear writing rules from ASD-STE100 and keeps the meaning."
---

# Clear writing

Use when you write, rewrite or proofread text that people or agents will read, or when you assess how clear it is.

Apply the [writing rules](references/rules.md) to each kind of text in its [scope](references/rules.md#scope). Other skills, such as `dk-docs`, `dk-spec`, `dk-review` and `dk-pr`, can use this skill for their text. This skill owns how the text says something. It does not decide what the text says.

## Steps

1. Find the project rules for text, the approved terms and the readers. A stricter project rule stays. See [precedence](references/rules.md#precedence). Select the words, the context and the detail that these readers need.
2. Read the text.
3. Check the text against each [writing rule](references/rules.md#rules), and against the [AI prose patterns](references/rules.md#ai-prose-patterns). If a project rule or the person requires it, also use the [strict profile](references/rules.md#strict-asd-ste100-profile).
4. Rewrite each sentence that breaks a rule. Keep the technical meaning, the facts, the requirements and the limits. Keep the difference between must, should and may.
5. Remove words that do not add meaning. Do not remove necessary context.
6. Compare the new text with the old text. Check the facts, the terms and the completeness. Make sure that no sentence has a new second meaning.

To assess text only, do steps 1 to 3 and report the problems. Do not change the files.

## Subagents

If you can start subagents, use one as a new reader. A new reader finds unclear text that the author does not see. Do step 2 yourself. Then start one subagent that has not seen your draft or your context. Give it a brief that is complete without your context before it reads:

- The full text to check, or its file path.
- Who the readers are, for example agents or people with limited English.
- This task: "Read the text as a new reader. List each sentence that is unclear, that you must read two times, or that can have two meanings. Quote the sentence and say why."
- What to report, and a word limit, for example 300 words.
- This line: "Report to me only. Do not edit the text, post, approve or merge."

Start each subagent with the setting below. The `dk-delegate` skill maps each tier to a model.

- New reader: tier medium, effort medium.

Do step 3 yourself while the subagent reads. Then do steps 4 to 6 yourself. Use the report in step 4. The report is the opinion of one reader. Read each quoted sentence again yourself before you change it. Do not change the meaning to satisfy the report.

If you cannot start subagents, do the steps one at a time in the order of this skill. In step 2, read the full text once from start to end, as a new reader would, before you check it against the rules.

## Rules

- Keep the original meaning. A clearer sentence must not change an approved specification or a code contract.
- Change only the text that you have permission to change.
- Prefer deletion over explanation.
- Do not add generic introductions or conclusions.

## Output

Give the new text, or a short list of the problems with a fix for each. Explain only the changes that matter, and each ambiguity that you could not resolve.

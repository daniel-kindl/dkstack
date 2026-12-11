# Writing

Write clear technical text that a reader with limited English or a non-native speaker can understand without ambiguity. The rules come from Simplified Technical English (ASD-STE100). Keep the meaning and the necessary detail.

## Precedence

- A stricter project rule stays. Example: a project `AGENTS.md` that requires ASD-STE100 turns on the [strict profile](#strict-asd-ste100-profile).
- Follow the voice, the documentation conventions and the approved terms of the project. Do not force a universal style on it.
- To differ from a project rule or from a rule of this skill, get the OK of the owner of that rule. Record the exception where the project records decisions.

## Scope

The rules apply to all text that people or agents read:

- Documentation, specifications, reviews, code comments, commit messages, pull request text and agent instructions.
- Product copy: UI text, error messages, landing pages, product READMEs, release notes, announcements and emails.
- The text that an agent writes to a person.

Do not change code, identifiers, API names, commands, quotes or formatting that has a meaning. Change only the text that you have permission to change.

## Rules

- Write one idea per sentence. Prefer short sentences. Do not remove necessary context only to make a sentence shorter.
- Use active voice. Use passive voice when the actor is not important, or when it makes the text clearer.
- Use common words. Keep the technical terms and the terms of the project.
- Use one word for one meaning. Do not use synonyms for the same concept.
- In a procedure, give the prerequisites first. Write each step in imperative form. Say what the reader sees when the step is complete.
- Keep each requirement word as it is: must, must not, should, may and optional. Do not make a requirement stronger or weaker.
- In an error message, say what failed, why, and what the reader can do. Do not show secrets or personal data.
- In UI text, write clear labels and accessible, inclusive words. Do not use jargon that the users do not know. Do not give a direction that depends only on a position or a color, for example "click the button on the left".
- Use headings, lists, tables, code examples and emphasis only when they help the reader.
- Give a short, real example when it makes a rule clearer. Do not invent facts for an example.
- Do not use idioms or cultural references that are hard to translate.
- Do not use marketing language or filler.
- Do not imitate common AI prose patterns.
- Do not add generic introductions or conclusions.
- Remove words that do not add meaning.

## Strict ASD-STE100 profile

Use these limits too when a project rule requires ASD-STE100, or when the person asks for it:

- A step has at most 20 words. A sentence in a description has at most 25 words. A step is an
  instruction in a procedure, such as a numbered step or a checklist item.
- Do not use a semicolon. Write two sentences.
- Do not use an em dash or en dash.
- Use the simplest word that has the meaning.

## AI prose patterns

Do not write these patterns. Each one adds words and no facts.

- A summary of what you are about to say: "In this section, we will explore...".
- Praise of the question or the reader: "Great question!".
- An inflated adjective: "a robust, seamless and powerful solution".
- A triple for rhythm, not for facts: "fast, simple and reliable".
- A contrast with nothing: "This is not just a check. It is a guarantee."
- An empty conclusion: "In conclusion, following these steps ensures success."

## Code comments

- [comments.md](comments.md): When and how to write code comments.

## User-facing copy

- [user-facing-copy.md](user-facing-copy.md): Product READMEs, landing pages, release notes, announcements, emails, CLI messages and app store text.

## Good example

```
Check the input. If the input is empty, stop.
```

Short. Active. Clear.

## Bad example

```
It is important to note that one should carefully verify the input data, and in the event that it happens to be empty, it would be advisable to halt processing.
```

Long. Passive. Extra words. Ambiguous.

## Another good example

```
Create a branch. Make the change. Open a pull request.
```

## Another bad example

```
You might want to consider creating a new branch in order to implement the desired modifications before subsequently opening a pull request for review.
```

## Application

Apply these rules to each kind of text in [Scope](#scope).

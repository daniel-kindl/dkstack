# ADR 0012: Plain skill names, and descriptions that are triggers

- Status: Accepted
- Affects: skills/**, scripts/check-catalog.mjs, sample-AGENTS.md, README.md, website/**
- Date: 2027-01-01
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session
- Amends: [ADR 0003](0003-v3-skill-catalog.md)

## Context

Each skill name has the prefix `dk-`, which says who made the skill and not what it does. Some names, for example `dk-grill`, need an explanation. Each description tells what the skill does, its limits and its triggers, in up to 100 words. A client reads each description in each session to select a skill.

The owner asked for names that say clearly and shortly what a skill does, with no prefix. The owner also asked for descriptions that only trigger the skill, as in [tstack](https://github.com/t3dotgg/tstack).

## Decision

1. A name is an action in one to three words, for example `clarify-idea`. It has no prefix.
2. A name is not one general word. Such a name can be equal to a command of a client.
3. A description says only when to use the skill: the words of the person and the situation. What the skill does stays in its text.
4. A limit stays in the description only when it prevents a wrong selection.
5. An old name gets no alias. Its words can stay as a trigger, for example "grill me".
6. The skills change one at a time. They ship in one major release.

## Options

1. Keep the prefix and change only unclear names. Rejected by the owner.
2. Names of one word, for example `clarify`. Rejected: point 2 of the decision.
3. An alias skill for each old name. Rejected: each alias costs a description in each session.
4. The decision above.

## Consequences

- Each consumer installs the new names, removes the old folders and changes `AGENTS.md`.
- Without the prefix, the skills do not stand together in a list, and a name can still be equal to a skill of another set.
- A shorter description can select the skill less often. The checks of the repository do not measure this.

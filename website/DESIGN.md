# Design of the website

This file is only for the website. Its values come from `src/styles/global.css`. The logo and the brand colors follow the [brand guide](../assets/brand/README.md).

## The run

- The page tells one real run: [Folium #84](https://github.com/daniel-kindl/folium/pull/84). Never invent a value, a message or an output.
- A message can be shorter than its source. It never says more than its source.
- Each panel has one very large value, one headline and the session at that time.
- The session stays in one place while the panels change behind it. On a phone, that starts at the second panel, because the first one has the install command.

## Skill pages

- The first panel has the name of the skill, one headline, a request that starts the skill and the install command.
- The rest is the full text of `SKILL.md`, or its pictures. The build reads it from `skills/`, so never copy it.
- The last panel has the other skills of the group.

## Pictures of a skill

- A skill can have pictures in place of the text. The groups Decide, Build and fix, Design, Check and explain, and Hand over the whole job have them. A link then goes to its `SKILL.md`.
- The pictures keep the parts of `SKILL.md`, in the same order and with the same headings. Each part has one picture idea.
- A picture shows only what `SKILL.md` says. Each rule has a few words at most.
- A picture makes sense without an explanation. A box has a name or a real example in it, not only a number or a line.
- `test/output.test.ts` names the rules that the pictures show. It fails when a rule changes in `SKILL.md`.
- The colors keep their jobs: lime is settled and red is a conflict. The color of the group is a question or a decision for the person.
- Nothing needs a click. Each picture plays once when it comes into view, and is still after five seconds at the most.
- A picture shows a thing, such as a door, a receipt or a scale, and not a box with a word in it. Its motion tells what happens to the thing.
- A page has one example or one figure that comes back in its parts, such as the coupon or the bug.
- The styles are the finished picture. The motion only leads to it, so the page is complete without scripts and with less motion.

## Color

| Token    | Hex       | Use                                  |
| -------- | --------- | ------------------------------------ |
| graphite | `#111814` | Text, the first and the last panel   |
| chalk    | `#F3F1E8` | Limits, the skills, text on graphite |
| lime     | `#C7F36B` | A pass, the installation             |
| red      | `#FF5B49` | A failing test                       |
| violet   | `#A594FF` | The cause                            |
| sky      | `#7FC8FF` | The review                           |
| session  | `#0B100D` | The session                          |
| raised   | `#1A231E` | Output in the session                |
| bubble   | `#2A342E` | A message from the person            |
| line     | `#333A36` | The lines of the session             |

- Each color has one job in the run.
- On a skill page, the group of the skill gives the color. `src/skills.ts` has the color of each group.
- Text is graphite on each color. It is chalk on graphite.
- The mark in the logo is lime on graphite only.

## Type

- Manrope is the only font for text. A headline has weight 800 and text has weight 500.
- A headline stands alone, with no supporting sentence. It says what the reader gets.
- Commit Mono is only for commands and output.

## Motion

- The scroll position is the time of the run. Each panel is wiped over the last one, then holds still.
- The panels are a plain stack when scripts are off or the visitor asks for less motion. They are also a stack when a panel does not fit in the window.

## Share image

`public/social.png` shows the first headline and the logo at 1200 by 630. Make it again when the headline changes.

## Decision log

- 2027-01-01, approved: on `clarify-idea`, which was `dk-grill`, pictures of each part replace the text of `SKILL.md`, with a link to the file.
- 2027-01-01, approved: the same kind of pictures on `write-spec` and `audit-codebase`.
- 2027-01-01, approved: the same kind of pictures on `design-ui` and `review-ui`. One is about an app for shared costs, the other about a page to book a table.
- 2027-01-01, approved: the same kind of pictures on `review-change`, `update-docs`, `write-clearly` and `write-pr`. They show a diff under a lens, a wrong signpost, a long letter and a parcel with a label.
- 2027-01-01, proposed: the same kind of pictures on `pick-skill`, `deliver-change`, `delegate-work` and `set-up-dkstack`. They show a railway switch, a relay race, a kitchen and a house.
- 2027-01-01, approved: the same kind of pictures on the six skills of the Build and fix group.
- 2027-01-01, approved: the first pictures of `plan-slices` and `choose-architecture`, with a real example plan in the output of `plan-slices`.
- 2027-01-01, rejected: the first pictures of `build-change`, about an empty cart. The owner also asked for more polish on the other five.
- 2027-01-01, rejected by the agent: tables of text in place of drawings on the Build and fix pages.
- 2027-01-01, rejected: a layer cake on `plan-slices` and bridges on `choose-architecture`.
- 2027-01-01, rejected: one scene for the skill, such as a session, a map, a grill, cards or a 3D model.
- 2027-01-01, rejected: a scene that needs clicks.
- 2026-12-26, proposed: a page for each skill, with a color for each group and the full `SKILL.md`.
- 2026-12-26, approved: one real run in panels of one color, in the spirit of the Ocho, Kynex and Folium websites.
- 2026-12-26, rejected: pages about the parts of the logo or a list of the skills. They did not show what the reader gets.
- 2026-12-26, rejected: pages built on one visual effect, such as a broken page, a stone or a night scene.

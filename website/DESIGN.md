# Design of the website

This file is only for the website. Its values come from `src/styles/global.css` and `src/styles/blocks.css`. The logo and the brand colors follow the [brand guide](../assets/brand/README.md).

## Blocks

- Each picture is a scene of blocks in one isometric view, and flat things can stand with them. There is no perspective and no second style.
- The key block is orange. It is the part that the picture is about, so a picture has one idea and little orange.
- A dashed block is a part that is not there: not clear yet, not tested, ruled out or missing.
- A dark block is a ground, a tool or an agent. An agent has two eyes.
- A picture tells its line without the line. Plain blocks over a caption do not do that. Put a word, a number or a sign on a face. Or add a thing: a lens, a clock, a pointer, a flag, a badge or a message.
- `src/signs.ts` has the signs and the things. `src/parts/kit.ts` has the pictures that come back: a file, a terminal, a question, an agent and a test.
- A badge with a check mark passed. A badge with a cross failed or is ruled out. A white message is from the agent, and a pale orange one is from the person.
- An icon has no words, because it has no font.
- The light comes from the left. The top is the lightest face, and the right face is the darkest.
- Each face has the same dark line. Nothing has a gradient or a blur.
- `src/scenes.ts` has the scenes as data, and `src/blocks.ts` draws them. Never draw a block by hand.
- A number in a picture is true. The pictures of the tests have 24 blocks, and two of them are down, as in the run.

## The run

- The home page tells one real run: [Folium #84](https://github.com/daniel-kindl/folium/pull/84). Never invent a value, a message or an output.
- A message can be shorter than its source. It never says more than its source.
- Each moment has one picture, one headline, one message, its time and its skill.

## Skills

- Each skill has its own picture in `plates`. The home page, its own page and its icon use the same one.
- The first view of a skill page has the name, one headline, a request that starts the skill, the install command and its picture.
- The page then shows the parts of `SKILL.md` as pictures, in the same order and with the same headings. A link goes to the file.
- A page has one example that comes back in its parts, such as the coupon or the bug. It shows only what `SKILL.md` says.
- `test/output.test.ts` names the rules that the pictures show. It fails when a rule changes in `SKILL.md`.
- The end has the other skills of the group.

## Layout

- The content is a column of 1120 px at most. A window shows more than one part of a page at a time.
- On a wide screen, a part of a skill has its heading at the side and its pictures beside it. On a phone, small pictures are in two columns, or in one below 360 px.
- The parts of a skill are in turn on the floor color and on paper. A line separates them.
- `src/parts/` has the parts of each skill as data: the heading, one short line, and the pictures with a few words. A new page needs no new component.
- The output of a skill is a stack of plates. Each plate has a name and a real example. A phone has its own stack, with smaller plates and shorter lines.

## One scale

All pages use these sizes. A picture is shown at its own size and never scaled up, so a line, a word and a sign look the same everywhere. A phone can show a smaller picture, but its words have at least 12 px at a width of 390 px.

| What                                | Size   |
| ----------------------------------- | ------ |
| The edge of a block, wide picture   | 40 px  |
| The edge of a block, small picture  | 32 px  |
| The line of a drawing               | 2.5 px |
| The line of a box, a tile or a part | 3 px   |
| Words on a block                    | 15 px  |
| Code on a block                     | 14 px  |
| A label or a message in a picture   | 17 px  |
| A sign on a block                   | 30 px  |
| The corner of a box or a tile       | 14 px  |

- The constants are in `src/blocks.ts`, and the tokens are in `src/styles/global.css`. Never set one of these sizes in a scene.
- Make the block larger when its words do not fit. The build stops when words or a sign are larger than their face, or a drawing is larger than its frame.
- An icon fills its frame of 240 by 190, so its blocks have their own size. All icons have the same frame, the same line and the same tile.

## Color

| Token     | Hex                             | Use                                          |
| --------- | ------------------------------- | -------------------------------------------- |
| ink       | `#1E2833`                       | Text, lines and the footer                   |
| paper     | `#FFFFFF`                       | The page and the top of a block              |
| floor     | `#EDF1F1`                       | Each second part, and the ground on paper    |
| grey-2    | `#D3DADC`                       | The left face of a block                     |
| grey-3    | `#AEB9BD`                       | The right face of a block                    |
| dark      | `#7F8D94`, `#465462`, `#323F4C` | The top, left and right face of a dark block |
| key       | `#F6A623`                       | The key block, the buttons and the install   |
| key-light | `#FFC465`                       | The top of the key block                     |
| key-dark  | `#D98208`                       | The right face of the key block              |
| key-pale  | `#FFE3B3`                       | A message from the person                    |

Text is ink on each color, and paper on ink. Never put paper on orange, because the contrast is too low.

## Type

- Bricolage Grotesque at weight 800 is for headlines. Atkinson Hyperlegible Next is for text.
- A headline stands alone, with no supporting sentence. It says what the reader gets.
- A sentence ends with a period. A heading, a label or a short example does not.
- Commit Mono is only for commands, code and the names of files.
- There are five sizes. `--size-1` is for the name of a page, and `--size-2` is for the heading of a part. The heading of a picture or a group has 20 px, text has 17 px and small text has 15 px.

## Voice

The pages sound like one developer who tells another what a skill does. They do not use ASD-STE100, which is for the skills and the docs.

- Say what happens, in a full sentence, with "you", "it" and contractions: "If a test breaks, it goes back a step."
- Do not write slogans or clipped pairs, such as "The point, not the page." or "It looks. It changes nothing."
- Do not start each line of a group the same way, and do not give each line the same length.
- Prefer the detail to the claim: "March should say 1,024. It says 812." and not "It finds the cause."
- Promise only what `SKILL.md` says. The headings of the parts are the headings of `SKILL.md`.
- Read the page aloud before you commit it. Rewrite each line that you would not say to a colleague.

## Look at each picture

- A picture with words, a message or a badge has a description for people who do not see it. It gives the example, not the look. A test fails without it.
- Check that it shows what its words say, that nothing touches, hides or gets cut off, and that it has the weight of its neighbors.
- When the words change, look at the picture again.

## Motion

- A block comes in from the place where it belongs, goes a little too far and settles. The key block comes last.
- Each picture plays once when it comes into view, and is still after five seconds at the most.
- Nothing needs a click. The plate of a skill lifts under the pointer.
- The page is complete without scripts and with less motion.

## Share image

`public/social.png` shows the first headline, the logo and the cube at 1200 by 630. Make it again from `assets/brand/banner.svg` when the headline changes.

## Decision log

- 2027-01-01, approved: a new design of the whole website and the brand. It has blocks in place of pictures of things, and a cube in place of the K.
- 2027-01-01, approved: the home page, the page of `debug-failure` and the brand files in blocks.
- 2027-01-01, approved: a smaller layout, so that one part does not fill the window.
- 2027-01-01, approved: the five skills of the Decide group in blocks.
- 2027-01-01, approved: new words on all pages in the voice above, with a new first headline.
- 2027-01-01, approved: signs, words and things with the blocks. They are on the home page, in the icons and on the pages of Decide and of Build and fix.
- 2027-01-01, approved: one scale for all pages, and the last 11 skill pages in blocks. The owner asked for the same style on the whole site.
- 2027-01-01, superseded: the flat pictures of each skill, such as the kitchen, the relay race and the signpost. Blocks replace them.
- 2027-01-01, rejected: plain blocks over a caption. They did not tell the story of their line.
- 2027-01-01, rejected: the earlier words. They were clipped slogans and sounded like a machine.
- 2027-01-01, rejected: a beaver, logs and a heron as characters. The owner asked for more abstract pictures.
- 2027-01-01, rejected: flat circles, lines and squares in place of blocks.
- 2027-01-01, superseded: one color for each panel and for each group, the K, Manrope, and a run that is pinned to the scroll position.
- 2027-01-01, approved: on `clarify-idea`, which was `dk-grill`, pictures of each part replace the text of `SKILL.md`, with a link to the file.
- 2027-01-01, approved: the same kind of pictures on `write-spec` and `audit-codebase`.
- 2027-01-01, approved: the same kind of pictures on `design-ui` and `review-ui`. One is about an app for shared costs, the other about a page to book a table.
- 2027-01-01, approved: the same kind of pictures on `review-change`, `update-docs`, `write-clearly` and `write-pr`. They show a diff under a lens, a wrong signpost, a long letter and a parcel with a label.
- 2027-01-01, approved: the same kind of pictures on `pick-skill`, `deliver-change`, `delegate-work` and `set-up-dkstack`. They show a railway switch, a relay race, a kitchen and a house.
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

# Design of the website

This file is only for the website. Its values come from `src/styles/global.css` and `src/styles/blocks.css`. The logo and the brand colors follow the [brand guide](../assets/brand/README.md).

## The Cube

The Cube is the mascot and the logo: one green block with a face on its left side. It is the agent of the person.

- The face is only on the left side. It is two eyes, and nothing else.
- It has six moods: `rest`, `thinking`, `working`, `stuck`, `done` and `asking`. Only `stuck` is orange.
- It stands beside what it says: a message of the run, the headline of a skill and the link to `SKILL.md`. `src/skills.ts` has the mood of each skill page.
- Another agent, such as a helper or a reviewer, has the same face on a dark block.
- It moves for five seconds at the most. After that, only its eyes follow the pointer, and only on the home page.
- `src/cube.ts` draws it, and `src/styles/cube.css` moves it. The files for the README come from the same two files.

## Blocks

- Each picture is a scene of blocks in one isometric view, and flat things can stand with them. There is no perspective and no second style.
- The key block is green. It is the part that the picture is about, so a picture has one idea and little green.
- An orange block is broken: a bug, a failed test, two things that conflict or the worst risk. Nothing else is orange.
- A dashed block is a part that is not there: not clear yet, not tested, ruled out or missing.
- A dark block is a ground, a tool or another agent. The green block with two eyes is the Cube.
- A picture tells its line without the line. Plain blocks over a caption do not do that. Put a word, a number or a sign on a face. Or add a thing: a lens, a clock, a pointer, a flag, a badge or a message.
- `src/signs.ts` has the signs and the things. `src/parts/kit.ts` has the pictures that come back: a file, a terminal, a question, an agent and a test.
- A badge with a check mark passed. An orange badge with a cross failed. A white badge with a cross is ruled out or refused. A dark message is from the agent, and a pale green one is from the person.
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
- The name of the group is over the name of the skill. It goes back to the group on the home page.
- The end has the other skills of the group and a link to all skills.
- A tile has the picture of a skill, its name and what it does. The home page and the skill pages use the same tile.

## Layout

- The content is a column of 1120 px at most. A window shows more than one part of a page at a time.
- On a wide screen, a part of a skill has its heading at the side and its pictures beside it. On a phone, small pictures are in two columns, or in one below 360 px.
- The parts of a skill are in turn on the band and on the page color. A line separates them.
- `src/parts/` has the parts of each skill as data: the heading, one short line, and the pictures with a few words. A new page needs no new component.
- The output of a skill is a stack of plates. Each plate has a name and a real example. A phone has its own stack, with smaller plates and shorter lines.

## Links and icons

- The header has the same links on all pages. "GitHub" always goes to the repository, and "Read SKILL.md" goes to the file.
- A link in a page is bold, with a green line. Use the classes `link` and `links`. The large link to `SKILL.md` at the end of a skill page and the links of the header and the footer have their own styles.
- `src/components/Icon.astro` has all icons. An icon stands beside a word and has the line of the drawings.
- An arrow to the right goes to another page. An arrow down stays on the page. A link to GitHub, a pull request or a file has the icon of its target. The footer has an icon only for the repository.
- Only the `Copy` button is a filled button, because the install command is the first thing to do.

## One scale

All pages use these sizes. A picture is shown at its own size and never scaled up, so a line, a word and a sign look the same everywhere. A phone can show a smaller picture, but its words have at least 12 px at a width of 390 px.

| What                                | Size   |
| ----------------------------------- | ------ |
| The edge of a block, wide picture   | 40 px  |
| The edge of a block, small picture  | 32 px  |
| The line of a drawing               | 2.5 px |
| The line of a box, a tile or a part | 2 px   |
| Words on a block                    | 15 px  |
| Code on a block                     | 14 px  |
| A label or a message in a picture   | 17 px  |
| A sign on a block                   | 30 px  |
| The corner of a box or a tile       | 14 px  |

- The constants are in `src/blocks.ts`, and the tokens are in `src/styles/global.css`. Never set one of these sizes in a scene.
- Make the block larger when its words do not fit. The build stops when words or a sign are larger than their face, or a drawing is larger than its frame.
- An icon fills its frame of 240 by 190, so its blocks have their own size. All icons have the same frame, the same line and the same tile.

## Color

The website is dark, and it has no light version.

| Token     | Hex                             | Use                                                     |
| --------- | ------------------------------- | ------------------------------------------------------- |
| page      | `#141B23`                       | The page                                                |
| band      | `#1B242E`                       | Each second part, and the tiles                         |
| raised    | `#24303C`                       | The install command, and a message in a picture         |
| ground    | `#2B3744`                       | The ground under the blocks, and a message of the agent |
| edge-line | `#3A4856`                       | The line of a box, a tile or a part                     |
| text      | `#F3F6F7`                       | Text                                                    |
| ink       | `#10161D`                       | The lines of a drawing, text on green, and the footer   |
| white     | `#FFFFFF`                       | The top of a block                                      |
| grey-2    | `#D3DADC`                       | The left face of a block                                |
| grey-3    | `#AEB9BD`                       | The right face of a block, and dashed lines             |
| dark      | `#7F8D94`, `#465462`, `#323F4C` | The top, left and right face of a dark block            |
| key       | `#8FF0B4`, `#3DD68C`, `#1FA565` | The top, left and right face of the key block           |
| wrong     | `#FFC465`, `#F6A623`, `#D98208` | The top, left and right face of a broken block          |
| key-pale  | `#C9F8DA`                       | A message from the person                               |

Text on green, pale green or orange is ink. Never put white on green, because the contrast is too low.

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
- Nothing needs a click. The tile of a skill lifts under the pointer.
- The page is complete without scripts and with less motion.

## Share image

`public/social.png` shows the first headline, the logo and the Cube at 1200 by 630. Make it again from `assets/brand/banner.svg` when the headline changes.

## Decision log

- 2027-01-02, proposed: the headline "Make your coding agent prove it’s done." It replaces "For when your agent says it’s done and it isn’t.", which did not say what dkstack is for.
- 2027-01-02, proposed: tiles that say what each skill does, with the groups at the side, one style of link and one set of icons. The owner asked for a better hierarchy.
- 2027-01-01, approved: the Cube as the mascot, as a green block with its face on one side. It replaces the cube with an orange corner as the logo, and it is in all assets that show the agent.
- 2027-01-01, approved: a dark website with a green accent. It replaces the white pages and the orange accent.
- 2027-01-01, proposed: orange is only for what is broken, and the website has no light version.
- 2027-01-01, rejected: a face with one eye on each side of the front edge.
- 2027-01-01, rejected: a light or a dark cube with the last block on its head.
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

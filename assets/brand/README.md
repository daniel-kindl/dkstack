# Brand assets

The mark of dkstack is the Cube: one green block with a face on its left side.
The name beside it is the wordmark.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="header-dark.svg">
  <img src="header-light.svg" alt="dkstack: skills for AI coding agents." width="1280">
</picture>

## Logos and marks

Logos and marks have transparent backgrounds.
The SVG files need no font download, script, or external image.

| Asset                            | Use                                           |
| -------------------------------- | --------------------------------------------- |
| [Light logo](logo-light.svg)     | Dark wordmark, on a light surface.            |
| [Dark logo](logo-dark.svg)       | White wordmark, on a dark surface.            |
| [One-color logo](logo-mono.svg)  | One dark color, on a light surface.           |
| [Mark](mark.svg)                 | The Cube alone, on a light or a dark surface. |
| [Favicon](favicon.svg)           | The Cube with thicker lines, for small sizes. |
| [Light header](header-light.svg) | README header on white, 1280 by 360.          |
| [Dark header](header-dark.svg)   | README header on dark, 1280 by 360.           |
| [Social banner](banner.svg)      | Banner on dark, 1280 by 640.                  |

Keep the proportions of the Cube, and keep its face on the left side.
Leave clear space around each logo, as wide as half of the Cube.
Use the mark alone when the full logo would be less than 120 px wide.
Use the favicon below 32 px.

## The Cube

The Cube is also the mascot. The folder `cube/` has it in six moods.

<p>
  <img src="cube/rest.svg" width="120" alt="At rest.">
  <img src="cube/thinking.svg" width="120" alt="Thinking: its eyes look up.">
  <img src="cube/working.svg" width="120" alt="Working: it hops.">
  <img src="cube/stuck.svg" width="120" alt="Stuck: it is orange and its eyes are shut.">
  <img src="cube/done.svg" width="120" alt="Done: its eyes are happy.">
  <img src="cube/asking.svg" width="120" alt="Asking: it waits for you.">
</p>

Each file moves for five seconds at the most, then it is still. With less motion in the system settings, it does not move.
The Cube is the agent of the person. Another agent has the same face on a dark block.

## Icons

Each skill has an icon, with the name of the skill as its file name.
An icon is a scene of blocks. The green block is the part that the skill is about. An orange block is broken.

![The icon of each skill.](icon-sheet.svg)

Show each icon at 64 px or more, with the name of the skill beside it.
Use empty alt text for an icon beside that name.

## Pictures of the run

The README tells one real run with the six pictures in `run/`. Each one has a dark tile, so that it looks the same on a light and on a dark page.
Keep the facts of the README equal to the run on the home page of the website. The words can be shorter.

## Make the files again

The website draws the same pictures from `website/src/scenes.ts`.
After a change there, run `npm run brand` in `website/`. It writes all SVG files in this folder.
A test fails when a file is old. The script keeps the lettering of the logos, the headers and the banner.

## Colors

| Color      | Hex       | Use                                                                                |
| ---------- | --------- | ---------------------------------------------------------------------------------- |
| Green      | `#3DD68C` | The Cube and the key block. The top is `#8FF0B4`, and the right face is `#1FA565`. |
| Dark       | `#141B23` | The website, the dark header and the banner.                                       |
| Ink        | `#10161D` | Lines, and text on a light or green surface.                                       |
| White      | `#FFFFFF` | Light surfaces, the top of a block and text on dark.                               |
| Orange     | `#F6A623` | Only what is broken. The top is `#FFC465`, and the right face is `#D98208`.        |
| Light grey | `#D3DADC` | The left face of a block.                                                          |
| Grey       | `#AEB9BD` | The right face of a block.                                                         |

Use ink text on green and on orange. Do not use white text on them.
Use white badge text on dark for readable contrast.
The checks and website badges keep the live result text supplied by Shields.io.

## Type

In the SVG assets, the wordmark and the headlines use Bricolage Grotesque at weight 800.
All lettering in the SVG assets is outlined, so it renders without an installed font.
Keep normal README text as Markdown so it can reflow and resize.

To change lettering, set new text in Bricolage Grotesque and convert it to paths in a vector editor.
Keep the SVG title accurate after a change.
The source font is [Bricolage Grotesque in Google Fonts](https://github.com/google/fonts/tree/main/ofl/bricolagegrotesque).

## Banners

The headers fit the README. The larger banner fits a social preview or announcement.

![dkstack banner: make your coding agent prove it’s done.](banner.svg)

The README selects its header with a picture element and a dark-theme media query.
Its fallback is the light header. Text above the header states the purpose of the project.
Use relative asset paths inside this repository so a branch preview shows that branch's files.

## Badges

The README uses linked [Shields.io](https://shields.io/) badges, all with a dark label. Only the number of skills is green.

| Badge       | Source                                                             | Destination                            |
| ----------- | ------------------------------------------------------------------ | -------------------------------------- |
| Release     | Latest published GitHub release, excluding prereleases.            | Latest release.                        |
| Checks      | The validate workflow, restricted to pushes on main.               | Workflow runs for pushes on main.      |
| Website     | The workflow that deploys the website, on main.                    | Runs of that workflow.                 |
| Skills      | The number is in the address. Change it with the number of skills. | The skills in the README.              |
| Format      | Fixed text.                                                        | The Agent Skills specification.        |
| License     | GitHub license metadata.                                           | Repository license.                    |
| Last commit | The last commit on main.                                           | The history of main.                   |
| Stars       | GitHub stars.                                                      | The people who starred the repository. |

The badges need a network connection.
Shields.io and GitHub cache badge images, so a badge can show an older value.
The checks and website badges report the remote workflow result. They do not report a local check result.

## License and sources

The brand artwork uses the repository's [MIT license](../../LICENSE).
Bricolage Grotesque uses the [SIL Open Font License 1.1](licenses/BricolageGrotesque-OFL.txt).
The font file is not in this folder. The license copy records the source of the outlined lettering.

Return to the [project README](../../README.md).

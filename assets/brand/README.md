# Brand assets

The mark of dkstack is a cube with one orange block in its corner. The orange block is the last one, the one that finishes the job.
The name beside the cube is the wordmark.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="header-dark.svg">
  <img src="header-light.svg" alt="dkstack: skills for AI coding agents." width="1280">
</picture>

## Logos and marks

Logos and marks have transparent backgrounds.
The SVG files need no font download, script, or external image.

| Asset | Use |
| --- | --- |
| [Light logo](logo-light.svg) | Dark wordmark, on a light surface. |
| [Dark logo](logo-dark.svg) | White wordmark, on a dark surface. |
| [One-color logo](logo-mono.svg) | One dark color, on a light surface. |
| [Mark](mark.svg) | The cube alone, on a light or a dark surface. |
| [Favicon](favicon.svg) | The cube with thicker lines, for small sizes. |
| [Light header](header-light.svg) | README header on white, 1280 by 360. |
| [Dark header](header-dark.svg) | README header on ink, 1280 by 360. |
| [Social banner](banner.svg) | Banner on orange, 1280 by 640. |

Keep the proportions of the cube and the place of its orange block.
Leave clear space around each logo, as wide as the orange block.
Use the mark alone when the full logo would be less than 120 px wide.
Use the favicon below 32 px.

## Icons

Each skill has an icon, with the name of the skill as its file name.
An icon is a scene of blocks. The orange block is the part that the skill is about.

![The icon of each skill.](icon-sheet.svg)

Show each icon at 64 px or more, with the name of the skill beside it.
Use empty alt text for an icon beside that name.

The website draws the same icons from `website/src/scenes.ts`.
After a change there, run `npm run brand` in `website/`. It writes the mark, the favicon and the icons.
A test fails when a file is old. The logos, the headers, the banner and the icon sheet need a change by hand.

## Colors

| Color | Hex | Use |
| --- | --- | --- |
| Ink | `#1E2833` | Lines, text and dark surfaces. |
| Paper | `#FFFFFF` | Light surfaces, the top of a block and text on ink. |
| Orange | `#F6A623` | The key block. Its top is `#FFC465`, and its right face is `#D98208`. |
| Light grey | `#D3DADC` | The left face of a block. |
| Grey | `#AEB9BD` | The right face of a block. |

Use ink text on orange. Do not use white text on orange.
Use white badge text on ink for readable contrast.
The checks badge keeps the live result text supplied by Shields.io.

## Type

In the SVG assets, the wordmark and the headlines use Bricolage Grotesque at weight 800.
All lettering in the SVG assets is outlined, so it renders without an installed font.
Keep normal README text as Markdown so it can reflow and resize.

To change lettering, set new text in Bricolage Grotesque and convert it to paths in a vector editor.
Keep the SVG title accurate after a change.
The source font is [Bricolage Grotesque in Google Fonts](https://github.com/google/fonts/tree/main/ofl/bricolagegrotesque).

## Banners

The headers fit the README. The larger banner fits a social preview or announcement.

![dkstack banner: for when your agent says it’s done and it isn’t.](banner.svg)

The README selects its header with a picture element and a dark-theme media query.
Its fallback is the light header. Text above the header states the purpose of the project.
Use relative asset paths inside this repository so a branch preview shows that branch's files.

## Badges

The README uses three linked [Shields.io](https://shields.io/) badges.

| Badge | Source | Destination |
| --- | --- | --- |
| Release | Latest published GitHub release, excluding prereleases. | Latest release. |
| License | GitHub license metadata. | Repository license. |
| Checks | The validate workflow, restricted to pushes on main. | Workflow runs for pushes on main. |

The badges need a network connection.
Shields.io and GitHub cache badge images, so a badge can show an older value.
The checks badge reports the remote workflow result. It does not report a local check result.

## License and sources

The brand artwork uses the repository's [MIT license](../../LICENSE).
Bricolage Grotesque uses the [SIL Open Font License 1.1](licenses/BricolageGrotesque-OFL.txt).
The font file is not in this folder. The license copy records the source of the outlined lettering.

Return to the [project README](../../README.md).

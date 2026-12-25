# Portfolio redesign: design and engineering plan

## The idea

Hongpeng runs Bit by Bit Coding. The site's one memorable object is a **pin board**, the desk toy that takes
an impression of whatever is pressed into it, with 9,000 pins (4,400 on a phone) and each pin one bit.

- On load, the pins rise to spell "Hongpeng".
- The pointer raises the pins under it. A press sends a ripple through the board.
- As you scroll to the work, the pins turn silver, fly into a disc, and rise in colour in the shape of each project's emblem.

The pins have pale caps and vividly coloured shafts. A flat board is silver; **colour appears only where something
has been raised**. That is the whole colour system: a quiet page, and colour that comes from the work.

Everything else stays plain: one typeface, no cards, no gradients behind text, no decorative labels.

## Tokens

| Token        | Light     | Dark      | Use                                       |
| ------------ | --------- | --------- | ----------------------------------------- |
| `--ground`   | `#E2E6E9` | `#20252D` | Page                                      |
| `--cap`      | `#F6F8F9` | `#3A424E` | Pin caps, form fields                     |
| `--ink`      | `#141A22` | `#EDF1F4` | Text                                      |
| `--ink-soft` | `#48525E` | `#A9B4C0` | Secondary text (at least 4.5:1 on ground) |
| `--line`     | `#BCC5CC` | `#424B57` | List rules, field borders                 |
| `--shaft-a`  | `#D9123F` | `#D9123F` | Base of a shaft (hero)                    |
| `--shaft-b`  | `#FF8A1E` | `#FF8A1E` | Top of a shaft (hero)                     |

Each project supplies its own shaft pair, taken from its own interface.

**Type:** Mona Sans Variable, self-hosted, one family. The width axis does the work a second typeface would:
expanded for display, normal for text. Active project titles widen, the way a pin rises.
Scale: 1.0625rem text, 1.375rem lead, clamp(1.6rem, min(3.1vw, 4.8svh), 3.1rem) project titles, clamp(2.5rem, 6vw, 5.5rem) headings.
Sentence case everywhere. Left-aligned.

## Layout

```
Hero (100svh)                          Work
+------------------------------------+ +------------------------------------+
| Hongpeng Wei      Work About ... ◐ | | Work                               |
| ::::::::::::::::::::::::::::::::::: | | BbB Playground            .:::::.  |
| :::: H o n g p e n g (pins) ::::::: | | Ruby Phoenixes          .:::::::::.|
| ::::::::::::::::::::::::::::::::::: | |  > description, image   ::(emblem)::|
| I build software people can         | | Echoes of Wisdom        ':::::::::'|
| pick up and use.      short intro   | | ...11 rows, one screen    ':::::'  |
+------------------------------------+ +------------------------------------+
About: large photo beside prose.  Contact: heading and links beside the form.
```

On phones the disc is sticky at the top of the work section and the list scrolls beneath it.

## Quality floor

- All content is real HTML. Without WebGL the name is set in type and the disc is replaced by the project's screenshot.
- `prefers-reduced-motion`: no load sweep, no ripple; the board jumps to each state.
- On a machine too slow to animate the board (under about 14 frames a second), it switches to that same calm mode.
- The board draws only while something is moving. An idle page uses no GPU.
- Keyboard: focusing a project does what hovering does; Enter opens it. Visible focus throughout.
- Budgets (gzip): JavaScript 95 kB, CSS 12 kB. First load without opening a project under 500 kB.
- No runtime third-party requests except the contact form (Formspree).

## Delivery

React 19, Vite, strict TypeScript, plain CSS, raw WebGL2 (one instanced mesh does not justify a 3D library).
Checks: ESLint, Prettier, `tsc`, Vitest, bundle budgets, Playwright with axe on desktop and mobile.
`ci.yml` runs on pull requests, and `deploy.yml` calls the same workflow, so `master` cannot deploy unless it passes.

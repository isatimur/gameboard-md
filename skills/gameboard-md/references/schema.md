# Game file

One game is one YAML file (JSON works too, if the name ends in `.json`). The JSON Schema is in [../schema.json](../schema.json). Any other field is an error.

| Field | Required | What it holds |
| --- | --- | --- |
| `title` | yes | The game name. Up to 80 characters. |
| `shape` | yes | `loop`, `winding`, `spiral` or `grid`. See below. |
| `spaces` | yes | The spaces in path order, 6 to 100 (a loop needs 8). The first is the start, the last is the finish. |
| `subtitle` | no | A line under the title. 120 characters. |
| `lang` | no | Language tag. `en`, `es`, `fr`, `de`, `pt` have printed words built in. Default `en`. |
| `theme` | no | `parlour`, `jungle`, `neon`, `classroom` or `minimal`. Default `parlour`. |
| `paper` | no | `a4` (default), `letter`, `a3` or `a2`. |
| `sheets` | no | Columns x rows on A4 or Letter, from `1x1` to `4x4`, such as `3x2`. Default: 2x2 up to 24 spaces, 3x2 up to 48, then 3x3. Ignored on A3 and A2. |
| `players`, `time`, `age` | no | Short text for the facts shown on the rules sheet, such as `2 to 4`. |
| `dice` | no | `1` (default) or `2`. Changes the turn rule. |
| `exactFinish` | no | `true`: the player must roll the exact number to finish. Default `false`. |
| `goal` | no | One or two sentences. Up to 300 characters. |
| `tokens` | no | A number from 1 to 8, or a list of names. Default 4. |
| `rules` | no | A list of up to 14 short rules (260 characters each). |
| `shortcuts` | no | Forward links. See below. |
| `hazards` | no | Backward links. See below. |
| `cards` | no | Up to 36 chance cards. See below. |
| `$schema` | no | Lets editors check the file. |

## Spaces

A space is a bare label, or a map:

| Field | What it holds |
| --- | --- |
| `label` | The name on the board. Up to 40 characters. Optional on the first and last space (they print Start and Finish). |
| `action` | What happens. Up to 90 characters. Printed on the board when it fits, and always on the rules sheet. |
| `colour` | `red`, `orange`, `yellow`, `green`, `teal`, `blue`, `purple`, `pink`, `grey`, or a `#rrggbb` code. Default: the theme's two path colours. |
| `kind` | `normal` (default) or `chance`. A chance space shows a `?` and sends the player to the card deck. |
| `id` | A name for links, such as `pond`. Letters, digits, `-` and `_`. Not only digits. |

## Links: shortcuts and hazards

Each link has `from`, `to` and an optional `label` (30 characters). `from` and `to` name a space by its number (from 1) or by its `id`. `validate` checks that:

- Both ends are real spaces, and they differ.
- A shortcut goes forward and a hazard goes back.
- The finish does not start a link.
- A space starts at most one link, and no link ends on a space that starts another.

## Shapes

- `loop`: a ring of spaces around the board. The middle holds the facts and the chance pile. With an odd number of spaces the finish takes two cells.
- `winding`: round stepping stones on a road with turns at the ends.
- `spiral`: a square spiral that winds inward from a corner.
- `grid`: a tight grid that snakes upward from the bottom left.

Every space has its own cell, so the path never overlaps itself.

## Cards

A card is a string, or a map with `text` (150 characters) and an optional `title` (40). Nine cards fit one page, and a page of backs prints after the fronts.

## Example

```yaml
title: Orbit Rush
shape: spiral
theme: neon
dice: 1
tokens: [Comet, Rocket]
spaces:
  - Launch pad
  - {label: Red planet, action: Which planet is called the red planet?, colour: red}
  - {id: boost, label: Booster}
  - {label: Chance, kind: chance}
  - Dust cloud
  - Landing
  - The Moon
shortcuts:
  - {from: boost, to: 6, label: Boost}
hazards:
  - {from: 5, to: 2}
cards:
  - Mission control cheers. Roll again.
```

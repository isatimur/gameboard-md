# gameboard-md

[![CI](https://github.com/isatimur/gameboard-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/gameboard-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/gameboard-md)](https://github.com/isatimur/gameboard-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-17181b)](https://isatimur.github.io/gameboard-md/)

Design a printable board game from a list of spaces and rules.

![The Garden Gang: a jungle-theme board with a winding sandy path of 29 round spaces, shortcuts and hazards](site/shots/board-jungle.jpg)

gameboard-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/gameboard-md/

## What it does

- Reads a short YAML file: a shape, the spaces, shortcuts, hazards, rules and optional chance cards.
- Lays out the path for you. Four shapes: loop, winding, spiral, grid. The path never overlaps itself.
- Tiles a big board over A4 or US Letter sheets, with overlap strips, crop marks and alignment crosses. Or prints it on one A3 or A2 sheet.
- Adds a rules sheet, cut-out tokens, a paper die and a deck of chance cards with backs.
- Checks that every shortcut and hazard points at a real space and goes the right way.
- Ships five themes, each with its own type and board ornaments. Escapes all user text, and handles right-to-left and non-Latin text.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/gameboard-md
/plugin install gameboard-md@gameboard-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/gameboard-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/gameboard-md render game.yaml --out game.html
```

## Ask your agent

> Make a board game for my class to revise times tables. Twenty-four spaces, a few shortcuts, and chance cards.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small YAML file next to your notes.
3. Validate it and fix every problem it finds.
4. Show your game in three themes, so you can pick one.
5. Render the pages and open them for you to print.

The skill designs original games only. It never recreates a commercial board game.

## Themes

| | |
| --- | --- |
| ![Parlour theme: parchment with an oxblood and gold frame](site/shots/board-parlour.jpg) **parlour**: aged parchment, oxblood and gold | ![Neon theme: a night sky with cyan and magenta light lines](site/shots/board-neon.jpg) **neon**: a navy night sky, light lines |
| ![Classroom theme: graph paper with highlighter-coloured spaces](site/shots/board-classroom.jpg) **classroom**: graph paper, handwriting | ![Minimal theme: cool white with one vermilion accent](site/shots/board-minimal.jpg) **minimal**: cool white, one accent |
| ![Jungle theme: leaf green with a wooden sign](site/shots/board-jungle.jpg) **jungle**: leaf green, chunky round spaces | |

More in [skills/gameboard-md/references/themes.md](skills/gameboard-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/gameboard-md.mjs <command>`.

```text
gameboard-md validate <game.yaml>
gameboard-md render   <game.yaml> [--theme parlour|jungle|neon|classroom|minimal] [--paper a4|letter|a3|a2] [--sheets 3x2] [--out game.html]
gameboard-md preview  <game.yaml> [--themes a,b,c] [--out previews.html]
gameboard-md pdf      <game.html> [--out game.pdf]    # only when Playwright is installed
gameboard-md themes
```

The input format is in [skills/gameboard-md/references/schema.md](skills/gameboard-md/references/schema.md) and [schema/gameboard-md.schema.json](schema/gameboard-md.schema.json). The five games in [examples/](examples/) are fictional.

## Develop

```bash
npm test             # engine, layout, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints on the expected pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.

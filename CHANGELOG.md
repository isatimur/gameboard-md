# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-05

First release.

### Added

- Agent skill `gameboard-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a YAML game file, validates it, shows theme previews and renders the pages.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `pdf` and `themes`.
- Four board shapes (loop, winding, spiral, grid). The layout is automatic, and a check refuses any layout where two spaces touch.
- A big board tiled across A4 or US Letter sheets with overlap strips, crop marks and register crosses, or on one A3 or A2 sheet.
- A rules sheet built from the file, cut-out tokens and a paper die, and an optional deck of chance cards with backs.
- `validate` checks that every shortcut and hazard points at a real space and goes the right way.
- Five themes: `parlour`, `jungle`, `neon`, `classroom` and `minimal`. Built-in printed words in English, Spanish, French, German and Portuguese.
- Right-to-left and non-Latin text. All user text is escaped.
- Website on GitHub Pages, built from real engine output, with five fictional example games.

[Unreleased]: https://github.com/isatimur/gameboard-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/gameboard-md/releases/tag/v0.1.0

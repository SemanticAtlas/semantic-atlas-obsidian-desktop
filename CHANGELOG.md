# Changelog

All notable changes are documented here according to [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). This project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-04

First preview, a GitHub pre-release for testers (install with BRAT). Needs the Semantic Atlas plugin 0.1.0 or later in the same vault, on a computer, and the unpublished experimental Clipstral runtime of Semantic Atlas core with its Python environment and model, installed separately. Not yet in the community directory.

### Added

- Desktop provider of the experimental Clipstral embedding backend for Semantic Atlas: after explicit consent, starts the user-selected standalone Node and the core runtime's host, which runs the user-selected Python and model, and exchanges notes and vectors with it over standard input and output.
- Consent dialog in English and French, with absolute paths and the device (CPU, Apple MPS or CUDA) kept in local storage for this vault and device, not in synced settings.
- Strict checks of the host's responses (types, vector sizes, finite values).

[Unreleased]: https://github.com/SemanticAtlas/semantic-atlas-obsidian-desktop/compare/0.1.0...HEAD
[0.1.0]: https://github.com/SemanticAtlas/semantic-atlas-obsidian-desktop/releases/tag/0.1.0

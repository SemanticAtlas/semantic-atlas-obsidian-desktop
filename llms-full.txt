# Semantic Atlas Desktop

Optional desktop-only companion to [Semantic Atlas](https://github.com/SemanticAtlas/semantic-atlas-obsidian). It supplies the experimental Clipstral embedding backend; the main plugin owns the index and views. Both plugins must be installed and enabled in the same vault. This is not yet a community release.

Clipstral requires the separately installed **unpublished experimental** Semantic Atlas core runtime, its Python environment and pinned model files. See the core runtime's `src/embed/clipstral-runtime/README.md` on the `main` branch of [semantic-atlas-core](https://github.com/SemanticAtlas/semantic-atlas-core). Select Clipstral in the main plugin and configure absolute paths to standalone Node, Python, the runtime's `host.mjs`, and the model directory. Choose CPU, MPS or CUDA.

## Install

**Preview versions** (starting with `0.1.0`) are GitHub pre-releases, for testers, on computers only:

- **With [BRAT](https://github.com/TfTHacker/obsidian42-brat)**: run **BRAT: Add a beta plugin for testing** for `SemanticAtlas/semantic-atlas-obsidian` (Semantic Atlas), then for `SemanticAtlas/semantic-atlas-obsidian-desktop` (this companion), and enable both in **Settings → Community plugins**.
- **By hand**: download `main.js` and `manifest.json` from the [release](https://github.com/SemanticAtlas/semantic-atlas-obsidian-desktop/releases) into `<vault>/<config folder>/plugins/semantic-atlas-desktop/`, then enable the plugin.
- **From source**: `npm ci && npm run build`, then copy the same two files.

A preview may change or break: try it in a test vault first. Without the separately installed runtime and model, Clipstral cannot index: the main plugin lists it among its models on computers, and this companion asks for the runtime's paths when you choose it. Report problems in the [issues](https://github.com/SemanticAtlas/semantic-atlas-obsidian-desktop/issues).

## Trust and privacy

Only approve trusted executables and model code: they run with your permissions and receive note text. Nothing is downloaded automatically. Paths and consent are stored locally per device and vault. Disabling this companion stops Clipstral indexing without deleting the index; re-enabling it resumes from the local index. Removing downloaded models in the main plugin also forgets these paths, but does not delete the separately installed runtime or model.

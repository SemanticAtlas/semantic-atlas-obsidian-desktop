# Semantic Atlas Desktop

Optional desktop-only companion to [Semantic Atlas](https://github.com/SemanticAtlas/semantic-atlas-obsidian). It supplies the experimental Clipstral embedding backend; the main plugin owns the index and views. Both plugins must be installed and enabled in the same vault. This is not yet a community release.

Clipstral requires the separately installed **unpublished experimental** Semantic Atlas core runtime, its Python environment and pinned model files. See the core runtime's `src/embed/clipstral-runtime/README.md`. Build this plugin with `npm ci && npm run build` and install `main.js` and `manifest.json` under `.obsidian/plugins/semantic-atlas-desktop/`. Select Clipstral in the main plugin and configure absolute paths to standalone Node, Python, the runtime's `host.mjs`, and the model directory. Choose CPU, MPS or CUDA.

Only approve trusted executables and model code: they run with your permissions and receive note text. Nothing is downloaded automatically. Paths and consent are stored locally per device and vault. Disabling this companion stops Clipstral indexing without deleting the index; re-enabling it resumes from the local index. Removing downloaded models in the main plugin also forgets these paths, but does not delete the separately installed runtime or model.

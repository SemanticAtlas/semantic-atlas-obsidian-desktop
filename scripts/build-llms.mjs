import { readFile, writeFile } from 'node:fs/promises';
const readme = await readFile('README.md', 'utf8');
await writeFile('llms.txt', '# Semantic Atlas Desktop\n\nOptional desktop-only companion of Semantic Atlas: the experimental Clipstral embedding backend.\n\n- [README](README.md)\n- [Changelog](CHANGELOG.md)\n');
await writeFile('llms-full.txt', readme);

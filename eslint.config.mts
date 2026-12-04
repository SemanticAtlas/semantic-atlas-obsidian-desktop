import obsidianmd from 'eslint-plugin-obsidianmd';
import globals from 'globals';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig(
	globalIgnores(['node_modules', 'main.js', 'esbuild.config.mjs', 'scripts', 'package.json', 'package-lock.json', 'tsconfig.json', 'versions.json']),
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
			parserOptions: {
				projectService: { allowDefaultProject: ['eslint.config.mts', 'vitest.config.ts', 'manifest.json', 'tests/fixtures/*.mjs'] },
				tsconfigRootDir: decodeURIComponent(new URL('.', import.meta.url).pathname),
				extraFileExtensions: ['.json'],
			},
		},
	},
	...obsidianmd.configs.recommended,
);

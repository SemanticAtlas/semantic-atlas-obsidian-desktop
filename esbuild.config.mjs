import esbuild from 'esbuild';
import { builtinModules } from 'node:module';

await esbuild.build({
	entryPoints: ['src/main.ts'],
	bundle: true,
	external: ['obsidian', 'electron', ...builtinModules],
	format: 'cjs',
	target: 'es2021',
	minify: true,
	legalComments: 'eof',
	outfile: 'main.js',
});

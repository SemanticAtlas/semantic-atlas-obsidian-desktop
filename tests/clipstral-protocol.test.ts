import { describe, expect, it, vi } from 'vitest';
import { join } from 'node:path';
import { EmbeddingClient, type SessionConfig } from '@semanticatlas/core';
import { ClipstralWorker, decodeClipstralResponse } from '../src/clipstral-process';
import { readClipstralConfig } from '../src/config';

vi.mock('obsidian', () => ({ Platform: { isDesktop: true } }));
if (typeof ErrorEvent === 'undefined') {
	vi.stubGlobal('ErrorEvent', class extends Event {
		message: string;
		constructor(type: string, init: ErrorEventInit) { super(type); this.message = init.message ?? ''; }
	});
}

const config: SessionConfig = {
	embedWasm: new Uint8Array(), weights: new Uint8Array(), tokenizerJson: '',
	prefix: { query: '', passage: '' }, chunk: { maxTokens: 128, overlapTokens: 0, minTokens: 1 }, titleWeight: 0.2,
};
const fixture = join(process.cwd(), 'tests/fixtures/clipstral-host.mjs');
const hostConfig = (mode: string) => ({ node: process.execPath, host: fixture, python: mode, modelDir: '/model', device: 'cpu' as const });

describe('Clipstral desktop protocol', () => {
	it('requires absolute, per-device paths and a known device', () => {
		const config = { node: '/node', python: '/python', host: '/host.mjs', modelDir: '/model', device: 'mps' };
		expect(readClipstralConfig(config)).toEqual(config);
		expect(readClipstralConfig({ ...config, host: 'relative.mjs' })).toBeNull();
		expect(readClipstralConfig({ ...config, device: 'other' })).toBeNull();
	});

	it('validates and reconstructs vectors sent by the host', () => {
		const vector = Array.from({ length: 1024 }, (_, i) => i === 0 ? 1 : 0);
		const query = decodeClipstralResponse({ id: 1, type: 'query', vector });
		expect(query.type).toBe('query');
		if (query.type === 'query') expect(query.vector).toBeInstanceOf(Float32Array);
		expect(() => decodeClipstralResponse({ id: 1, type: 'query', vector: [1] })).toThrow(/vector/i);
		expect(() => decodeClipstralResponse({ id: 1, type: 'query', vector: vector.map(() => NaN) })).toThrow(/vector/i);
		expect(() => decodeClipstralResponse({ id: 1, type: 'invalid' })).toThrow(/response/i);
	});

	it('reports malformed replies and rejects pending requests on termination', async () => {
		const bad = new EmbeddingClient(await ClipstralWorker.start(hostConfig('/invalid')));
		await expect(bad.init(config)).rejects.toThrow();
		bad.terminate();
		const client = new EmbeddingClient(await ClipstralWorker.start(hostConfig('/wait')));
		expect((await client.init(config)).dims).toBe(1024);
		const pending = client.embedQuery('test');
		client.terminate();
		await expect(pending).rejects.toThrow(/stopped/i);
	});

	it('reports a missing Node executable', async () => {
		const client = new EmbeddingClient(await ClipstralWorker.start({ ...hostConfig('/wait'), node: '/missing-node-executable' }));
		await expect(client.init(config)).rejects.toThrow();
		client.terminate();
	});
});

const modelDir = process.env.SEMANTIC_ATLAS_CLIPSTRAL_MODEL;
const python = process.env.SEMANTIC_ATLAS_CLIPSTRAL_PYTHON;
const host = process.env.SEMANTIC_ATLAS_CLIPSTRAL_HOST;
describe.skipIf(!modelDir || !python || !host)('Clipstral Obsidian bridge with the real local model', () => {
	it('embeds a note and a query through the plugin worker protocol', async () => {
		const client = new EmbeddingClient(await ClipstralWorker.start({ node: process.execPath, host: host!, python: python!, modelDir: modelDir!, device: 'cpu' }));
		try {
			expect((await client.init(config)).dims).toBe(1024);
			const text = 'Plants use sunlight to produce energy.';
			const notes: Float32Array[] = [];
			await client.embedNotes([{ id: 'public.md', title: 'Photosynthesis', aliases: [], folder: '', tags: [], dates: {}, properties: {}, text,
				sections: [{ kind: 'paragraph', start: 0, end: text.length }], linkSpans: [] }], (note) => notes.push(note.vector));
			expect(notes).toHaveLength(1);
			expect(notes[0]).toHaveLength(1024);
			expect(await client.embedQuery('plants and sunlight')).toHaveLength(1024);
		} finally {
			client.terminate();
		}
	}, 180_000);
});

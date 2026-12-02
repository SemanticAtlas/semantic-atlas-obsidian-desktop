import type { WorkerLike, WorkerRequest, WorkerResponse } from '@semanticatlas/core';
import { Platform } from 'obsidian';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import type { ClipstralConfig } from './config';

function object(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Clipstral response');
	return value as Record<string, unknown>;
}

function vector(value: unknown): Float32Array {
	if (!Array.isArray(value) || value.length !== 1024 || !value.every((n: unknown) => typeof n === 'number' && Number.isFinite(n))) {
		throw new Error('Invalid Clipstral vector');
	}
	const result = Float32Array.from(value as number[]);
	if (!result.every(Number.isFinite) || !result.some((n) => n !== 0)) throw new Error('Invalid Clipstral vector');
	return result;
}

export function decodeClipstralResponse(value: unknown): WorkerResponse {
	const response = object(value);
	const id = response.id;
	if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) throw new Error('Invalid Clipstral response ID');
	switch (response.type) {
		case 'ready':
			if (response.dims !== 1024 || response.maxTokens !== 512 || !Number.isSafeInteger(response.threads) || response.threads !== 1) throw new Error('Invalid Clipstral response');
			return { id, type: 'ready', dims: response.dims, maxTokens: response.maxTokens, threads: response.threads };
		case 'query':
			return { id, type: 'query', vector: vector(response.vector) };
		case 'done':
			return { id, type: 'done' };
		case 'error':
			if (typeof response.message !== 'string') throw new Error('Invalid Clipstral response');
			return { id, type: 'error', message: response.message };
		case 'noteError':
			if (typeof response.noteId !== 'string' || typeof response.message !== 'string') throw new Error('Invalid Clipstral response');
			return { id, type: 'noteError', noteId: response.noteId, message: response.message };
		case 'note': {
			const note = object(response.note);
			if (typeof note.id !== 'string' || typeof note.truncatedChunks !== 'number' || !Array.isArray(note.chunks)) throw new Error('Invalid Clipstral note');
			const chunks = note.chunks.map((value: unknown) => {
				const chunk = object(value);
				if (typeof chunk.start !== 'number' || typeof chunk.end !== 'number' || typeof chunk.tokens !== 'number' ||
					!Array.isArray(chunk.headings) || !chunk.headings.every((heading: unknown) => typeof heading === 'string')) throw new Error('Invalid Clipstral passage');
				return { start: chunk.start, end: chunk.end, tokens: chunk.tokens, headings: chunk.headings, vector: vector(chunk.vector) };
			});
			return { id, type: 'note', note: { id: note.id, vector: vector(note.vector), chunks, truncatedChunks: note.truncatedChunks } };
		}
		default:
			throw new Error('Invalid Clipstral response type');
	}
}

/** Bridges the core's worker protocol to the explicitly configured local Clipstral host. */
export class ClipstralWorker implements WorkerLike {
	private readonly messages: ((event: MessageEvent<WorkerResponse>) => void)[] = [];
	private readonly errors: ((event: ErrorEvent) => void)[] = [];
	private stderr = '';
	private closed = false;

	private constructor(private readonly child: ChildProcessWithoutNullStreams) {
		child.stderr.setEncoding('utf8');
		child.stderr.on('data', (text: string) => { this.stderr = (this.stderr + text).slice(-4096); });
		child.on('error', (error) => this.fail(error.message));
		child.stdin.on('error', (error) => this.fail(error.message));
		child.on('close', (code, signal) => {
			if (!this.closed) this.fail(`Clipstral host stopped (${signal ?? code})${this.stderr ? `: ${this.stderr}` : ''}`);
		});
	}

	static async start(config: ClipstralConfig): Promise<ClipstralWorker> {
		if (!Platform.isDesktop) throw new Error('Clipstral requires Obsidian desktop');
		// Electron's renderer cannot resolve Node built-ins through native dynamic import.
		const { spawn } = require('child_process') as typeof import('node:child_process');
		const { createInterface } = require('readline') as typeof import('node:readline');
		const child = spawn(config.node, [config.host, config.python, config.modelDir, config.device], { stdio: ['pipe', 'pipe', 'pipe'] });
		const worker = new ClipstralWorker(child);
		createInterface({ input: child.stdout }).on('line', (line) => {
			try {
				const response = decodeClipstralResponse(JSON.parse(line) as unknown);
				for (const listener of worker.messages) listener(new MessageEvent('message', { data: response }));
			} catch (error) {
				worker.fail(error instanceof Error ? error.message : String(error));
			}
		});
		return worker;
	}

	postMessage(message: WorkerRequest): void {
		if (this.closed) throw new Error('Clipstral host stopped');
		this.child.stdin.write(`${JSON.stringify(message)}\n`);
	}

	addEventListener(type: 'message', listener: (event: MessageEvent<WorkerResponse>) => void): void;
	addEventListener(type: 'error', listener: (event: ErrorEvent) => void): void;
	addEventListener(type: 'message' | 'error', listener: ((event: MessageEvent<WorkerResponse>) => void) | ((event: ErrorEvent) => void)): void {
		if (type === 'message') this.messages.push(listener as (event: MessageEvent<WorkerResponse>) => void);
		else this.errors.push(listener as (event: ErrorEvent) => void);
	}

	terminate(): void {
		if (this.closed) return;
		this.closed = true;
		this.child.kill();
	}

	private fail(message: string): void {
		if (this.closed) return;
		this.closed = true;
		this.child.kill();
		for (const listener of this.errors) listener(new ErrorEvent('error', { message }));
	}
}

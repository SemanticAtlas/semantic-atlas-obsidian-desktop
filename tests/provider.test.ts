import { describe, expect, it, vi } from 'vitest';
import type { App, PluginManifest } from 'obsidian';

vi.mock('obsidian', () => ({
	Platform: { isDesktop: true },
	Plugin: class {
		constructor(public app: App) {}
		registerEvent(): void {}
	},
	Modal: class {},
	Setting: class {},
	Notice: class {},
	getLanguage: () => 'en',
}));

import SemanticAtlasDesktop from '../src/main';

const OFFER = 'semantic-atlas:desktop-provider-v1:offer';
const DISCOVER = 'semantic-atlas:desktop-provider-v1:discover';
const WITHDRAW = 'semantic-atlas:desktop-provider-v1:withdraw';

function harness() {
	const listeners = new Map<string, ((value: unknown) => void)[]>();
	const local = new Map<string, unknown>();
	const workspace = {
		on(name: string, callback: (value: unknown) => void) {
			const handlers = listeners.get(name) ?? [];
			handlers.push(callback);
			listeners.set(name, handlers);
			return {};
		},
		trigger(name: string, value?: unknown) {
			for (const callback of listeners.get(name) ?? []) callback(value);
		},
	};
	const app = { workspace, loadLocalStorage: (key: string) => local.get(key), saveLocalStorage: (key: string, value: unknown) => local.set(key, value) };
	const plugin = new SemanticAtlasDesktop(app as unknown as App, {} as PluginManifest);
	return { plugin, workspace, local };
}

describe('desktop provider handshake', () => {
	it('offers itself when loaded after the main plugin and withdraws the same provider', async () => {
		const { plugin, workspace, local } = harness();
		const offered = vi.fn<(value: unknown) => void>();
		const withdrawn = vi.fn<(value: unknown) => void>();
		workspace.on(OFFER, offered);
		workspace.on(WITHDRAW, withdrawn);
		plugin.onload();
		expect(offered).toHaveBeenCalledOnce();
		const provider = offered.mock.calls[0]![0] as { configured(): boolean; start(): Promise<unknown> };
		expect(provider).toMatchObject({ version: 1, id: 'clipstral-1b-bfdaf7bd' });
		expect(provider.configured()).toBe(false);
		local.set('semantic-atlas-clipstral', { node: '/node', python: '/python', host: '/host', modelDir: '/model', device: 'cpu' });
		expect(provider.configured()).toBe(true);
		plugin.onunload();
		expect(withdrawn).toHaveBeenCalledWith(provider);
		await expect(provider.start()).rejects.toThrow(/unavailable/i);
	});

	it('responds to discovery when loaded before the main plugin', () => {
		const { plugin, workspace } = harness();
		plugin.onload();
		const offered = vi.fn();
		workspace.on(OFFER, offered);
		workspace.trigger(DISCOVER);
		expect(offered).toHaveBeenCalledOnce();
		plugin.onunload();
	});
});

export interface ClipstralConfig {
	node: string;
	python: string;
	host: string;
	modelDir: string;
	device: 'cpu' | 'mps' | 'cuda';
}

export const CLIPSTRAL_KEY = 'semantic-atlas-clipstral';

export function readClipstralConfig(value: unknown): ClipstralConfig | null {
	if (!value || typeof value !== 'object') return null;
	const v = value as Record<string, unknown>;
	const absolute = (path: unknown): path is string =>
		typeof path === 'string' && (path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path) || path.startsWith('\\\\'));
	if (!absolute(v.node) || !absolute(v.python) || !absolute(v.host) || !absolute(v.modelDir)) return null;
	if (v.device !== 'cpu' && v.device !== 'mps' && v.device !== 'cuda') return null;
	return { node: v.node, python: v.python, host: v.host, modelDir: v.modelDir, device: v.device };
}

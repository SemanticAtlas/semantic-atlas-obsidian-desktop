import { getLanguage, Modal, Notice, Platform, Plugin, Setting, type App, type Events } from 'obsidian';
import { CLIPSTRAL_KEY, readClipstralConfig } from './config';
import { ClipstralWorker } from './clipstral-process';

const ID = 'clipstral-1b-bfdaf7bd';
const OFFER = 'semantic-atlas:desktop-provider-v1:offer';
const DISCOVER = 'semantic-atlas:desktop-provider-v1:discover';
const WITHDRAW = 'semantic-atlas:desktop-provider-v1:withdraw';

class ClipstralModal extends Modal {
	private active = true;

	constructor(app: App, private readonly accepted: () => Promise<void>) {
		super(app);
	}

	override onOpen(): void {
		const fr = getLanguage().startsWith('fr');
		const label = (en: string, french: string): string => fr ? french : en;
		const { contentEl } = this;
		contentEl.createEl('h2', { text: label('Configure local Clipstral', 'Configurer Clipstral local') });
		contentEl.createEl('p', { text: label(
			'Install the experimental Semantic Atlas core runtime, Python environment and pinned model (about 2.5 GB) separately. Nothing is downloaded automatically.',
			'Installez séparément le runtime expérimental Semantic Atlas core, son environnement Python et le modèle épinglé (environ 2,5 Go). Aucun téléchargement automatique.',
		) });
		contentEl.createEl('p', { text: label(
			'Only trust files you have verified: the selected executables, host script and model code will run locally with your permissions and receive your notes. Continuing starts indexing.',
			'Utilisez uniquement des fichiers fiables : les exécutables, le script hôte et le code du modèle seront exécutés localement avec vos droits et recevront vos notes. Continuer démarre l’indexation.',
		) });
		contentEl.createEl('p', { text: label(
			'Paths and consent are stored locally for this vault and device, not in synced plugin settings.',
			'Les chemins et le consentement sont conservés localement pour ce coffre et cet appareil, hors des réglages synchronisés.',
		) });
		const previous = readClipstralConfig(this.app.loadLocalStorage(CLIPSTRAL_KEY));
		const values = { node: previous?.node ?? '', python: previous?.python ?? '', host: previous?.host ?? '', modelDir: previous?.modelDir ?? '', device: previous?.device ?? 'cpu' };
		const fields = [
			['node', 'Absolute path to standalone Node', 'Chemin absolu vers Node autonome'],
			['python', 'Absolute path to Python', 'Chemin absolu vers Python'],
			['host', 'Absolute path to core host.mjs', 'Chemin absolu vers host.mjs du core'],
			['modelDir', 'Absolute path to model directory', 'Chemin absolu vers le répertoire du modèle'],
		] as const;
		for (const [key, en, french] of fields) {
			new Setting(contentEl).setName(label(en, french)).addText((text) =>
				text.setValue(values[key]).onChange((value) => { values[key] = value.trim(); }));
		}
		new Setting(contentEl).setName(label('Inference device', 'Périphérique de calcul')).addDropdown((dropdown) =>
			dropdown.addOptions({ cpu: 'CPU', mps: 'Apple MPS', cuda: 'CUDA' }).setValue(values.device)
				.onChange((value) => { if (value === 'cpu' || value === 'mps' || value === 'cuda') values.device = value; }));
		const status = contentEl.createEl('p', { attr: { 'aria-live': 'polite' } });
		new Setting(contentEl).addButton((button) => button.setCta()
			.setButtonText(label('Trust these files and start indexing', 'Faire confiance à ces fichiers et démarrer l’indexation'))
			.onClick(async () => {
				const config = readClipstralConfig(values);
				if (!config) {
					status.setText(label('Enter absolute paths for all four fields.', 'Indiquez des chemins absolus pour les quatre champs.'));
					return;
				}
				button.setDisabled(true);
				this.app.saveLocalStorage(CLIPSTRAL_KEY, config);
				try {
					await this.accepted();
					if (this.active) this.close();
				} catch (error) {
					if (this.active) {
						status.setText(error instanceof Error ? error.message : String(error));
						button.setDisabled(false);
					}
				}
			}));
	}

	override onClose(): void {
		this.active = false;
		this.contentEl.empty();
	}
}

export default class SemanticAtlasDesktop extends Plugin {
	private modal: ClipstralModal | null = null;
	private active = false;
	private readonly provider = {
		version: 1 as const,
		id: ID,
		configured: (): boolean => readClipstralConfig(this.app.loadLocalStorage(CLIPSTRAL_KEY)) !== null,
		start: async (): Promise<ClipstralWorker> => {
			const config = readClipstralConfig(this.app.loadLocalStorage(CLIPSTRAL_KEY));
			if (!this.active || !config) throw new Error('Clipstral desktop provider is unavailable or not configured');
			return ClipstralWorker.start(config);
		},
		configure: (accepted: () => Promise<void>): void => {
			if (!this.active) throw new Error('Clipstral desktop provider is unavailable');
			this.modal?.close();
			this.modal = new ClipstralModal(this.app, accepted);
			this.modal.open();
		},
	};

	override onload(): void {
		if (!Platform.isDesktop) {
			new Notice('Semantic Atlas desktop requires Obsidian desktop.');
			return;
		}
		this.active = true;
		const events: Events = this.app.workspace;
		this.registerEvent(events.on(DISCOVER, () => events.trigger(OFFER, this.provider)));
		events.trigger(OFFER, this.provider);
	}

	override onunload(): void {
		this.active = false;
		this.modal?.close();
		const events: Events = this.app.workspace;
		events.trigger(WITHDRAW, this.provider);
	}
}

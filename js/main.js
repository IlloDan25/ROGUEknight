import { Game } from './game.js';
import { createLanMultiplayer } from './lan-multiplayer.js';
import {
	getDialogueSettings,
	setDialogueSetting,
	setKeyBinding,
} from './dialogue-settings.js';

const titleScreen = document.getElementById('title-screen');
const welcomePanel = document.getElementById('welcome-panel');
const difficultyPanel = document.getElementById('difficulty-panel');
const gameRoot = document.getElementById('c');
const difficultyOpenButton = document.getElementById('difficulty-open');
const difficultyBackButton = document.getElementById('difficulty-back');
const characterButtons = [...document.querySelectorAll('.class-option[data-character]')];
const characterCarousel = document.querySelector('.class-options');
const characterDetails = {
	solaris: {
		name: 'Solaris',
		role: 'Caballero',
		description: 'Va de frente y aguanta el golpe. Su armadura y su vitalidad le dan margen para resistir mientras responde con acero.',
		stats: 'Alta defensa · Mucha vida',
		sprite: './sprites/knight-detail.png',
	},
	jeanne: {
		name: 'Jeanne',
		role: 'Bruja',
		description: 'Domina la magia elemental y arcana. Recupera 3 puntos de maná al terminar cada turno.',
		stats: 'Magia · Regeneración de maná',
		sprite: './sprites/witch-detail.png',
	},
	vanitas: {
		name: 'Vanitas',
		role: 'Bardo',
		description: 'Pelea con la bachi de su shamisen y escribe magia en las páginas de su libro. Cada conjuro le acerca un poco más al frenesí.',
		stats: 'Alcance · Corrupción',
		sprite: './sprites/bard-detail.png',
	},
	varek: {
		name: 'Varek',
		role: 'Gambler · Vampiro',
		description: 'Convierte cada herida en una apuesta. Su Baraja Sangrienta altera el combate y el sangrado alimenta su recuperación.',
		stats: 'Robo de vida · Sangrado',
		sprite: './sprites/gambler-detail.png',
	},
	shooter: {
		name: 'Durzum',
		role: 'Tirador',
		description: 'Mide cada cartucho: combina disparos precisos, pólvora arcana y golpes de culata. Las pociones le curan un 10% más.',
		stats: 'Tambor de 6 balas · Puntería +2% por cada 10 rondas',
		sprite: './sprites/shooter-detail.png',
	},
};
const characterDetailName = document.getElementById('character-detail-name');
const characterDetailRole = document.getElementById('character-detail-role');
const characterDetailDescription = document.getElementById('character-detail-description');
const characterDetailStats = document.getElementById('character-detail-stats');
const characterDetailSprite = document.getElementById('character-detail-sprite');
const characterDetailSpriteFrame = characterDetailSprite.parentElement;
const startSelectedCharacterButton = document.getElementById('start-selected-character');
const returnMenuButton = document.getElementById('return-menu');
const gameMenuModal = document.getElementById('game-menu-modal');
const saveGameButton = document.getElementById('save-game-button');
const returnToTitleButton = document.getElementById('return-to-title');
const resumeGameButton = document.getElementById('resume-game');
const saveFeedback = document.getElementById('save-feedback');
const importSaveButton = document.getElementById('import-save-button');
const saveFileInput = document.getElementById('save-file-input');
const importSaveStatus = document.getElementById('import-save-status');
const settingsModal = document.getElementById('settings-modal');
const settingsOpenButton = document.getElementById('settings-open-button');
const gameSettingsButton = document.getElementById('game-settings-button');
const settingsCloseButton = document.getElementById('settings-close-button');
const languageSelect = document.getElementById('dialogue-language');
const speedSelect = document.getElementById('dialogue-speed');
const settingsFeedback = document.getElementById('settings-feedback');
let selectedCharacterId = 'solaris';
let settingsReturnToGameMenu = false;
let capturingBinding = null;
let carouselSettleTimer = 0;
let gamepadAnimationFrame = 0;
let gamepadDirection = 0;
let gamepadNextMoveAt = 0;

const KEY_NAMES = {
	Space: 'Espacio',
	Enter: 'Intro',
	ArrowUp: '↑',
	ArrowDown: '↓',
	ArrowLeft: '←',
	ArrowRight: '→',
};

function displayKey(code) {
	if (KEY_NAMES[code]) return KEY_NAMES[code];
	if (code.startsWith('Key')) return code.slice(3).toUpperCase();
	if (code.startsWith('Digit')) return code.slice(5);
	if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
	return code;
}

function getSelectedCharacterIndex() {
	return characterButtons.findIndex(button => button.dataset.character === selectedCharacterId);
}

function emitCharacterCarouselEvent(name) {
	const index = getSelectedCharacterIndex();
	const button = characterButtons[index];
	if (!button) return;
	characterCarousel.dispatchEvent(new CustomEvent(name, {
		bubbles: true,
		detail: { id: button.dataset.character, index },
	}));
}

function finishCharacterCarouselTransition() {
	if (!carouselSettleTimer) return;
	window.clearTimeout(carouselSettleTimer);
	carouselSettleTimer = 0;
	emitCharacterCarouselEvent('character-carousel-settle');
}

function renderCharacterCarousel() {
	const selectedIndex = getSelectedCharacterIndex();
	if (selectedIndex < 0) return;
	const radius = Math.min(characterCarousel.clientWidth * .22, 160);
	characterButtons.forEach((button, index) => {
		let offset = (index - selectedIndex + characterButtons.length) % characterButtons.length;
		if (offset > characterButtons.length / 2) offset -= characterButtons.length;
		const distance = Math.abs(offset);
		const visualOffset = offset === characterButtons.length / 2 ? -offset : offset;
		button.style.setProperty('--carousel-x', `${visualOffset * radius}px`);
		button.style.setProperty('--carousel-y', `${distance * 10}px`);
		button.style.setProperty('--carousel-scale', String(Math.max(.55, 1 - distance * .2)));
		button.style.setProperty('--carousel-opacity', String(Math.max(.32, 1 - distance * .28)));
		button.style.setProperty('--carousel-z', String(10 - distance * 2));
		button.style.setProperty('--carousel-rotation', `${visualOffset * -5}deg`);
	});
}

function scheduleCharacterCarouselSettle() {
	if (carouselSettleTimer) window.clearTimeout(carouselSettleTimer);
	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	carouselSettleTimer = window.setTimeout(
		finishCharacterCarouselTransition,
		reducedMotion ? 0 : 520,
	);
}

function moveSelectedCharacter(direction, focus = false) {
	const currentIndex = getSelectedCharacterIndex();
	const nextIndex = (currentIndex + direction + characterButtons.length) % characterButtons.length;
	updateSelectedCharacter(characterButtons[nextIndex].dataset.character, focus);
}

function stopCharacterGamepadPolling() {
	if (gamepadAnimationFrame) window.cancelAnimationFrame(gamepadAnimationFrame);
	gamepadAnimationFrame = 0;
	gamepadDirection = 0;
	gamepadNextMoveAt = 0;
}

function pollCharacterGamepad() {
	gamepadAnimationFrame = 0;
	if (difficultyPanel.hidden) return;
	const gamepad = [...(navigator.getGamepads?.() || [])].find(candidate => candidate?.connected);
	const horizontalAxis = gamepad?.axes?.[0] || 0;
	const direction = gamepad?.buttons?.[14]?.pressed || horizontalAxis < -.55
		? -1
		: gamepad?.buttons?.[15]?.pressed || horizontalAxis > .55 ? 1 : 0;
	const now = performance.now();
	if (direction && (direction !== gamepadDirection || now >= gamepadNextMoveAt)) {
		moveSelectedCharacter(direction, true);
		gamepadNextMoveAt = now + 240;
	}
	gamepadDirection = direction;
	gamepadAnimationFrame = window.requestAnimationFrame(pollCharacterGamepad);
}

function startCharacterGamepadPolling() {
	if (!gamepadAnimationFrame) {
		gamepadAnimationFrame = window.requestAnimationFrame(pollCharacterGamepad);
	}
}

function updateSelectedCharacter(characterId, focus = false) {
	const details = characterDetails[characterId];
	if (!details) return;
	const changed = selectedCharacterId !== characterId;
	selectedCharacterId = characterId;
	characterButtons.forEach(button => {
		const selected = button.dataset.character === characterId;
		button.classList.toggle('is-selected', selected);
		button.setAttribute('aria-checked', String(selected));
		button.tabIndex = selected ? 0 : -1;
		if (selected && focus) button.focus();
	});
	characterDetailName.textContent = details.name;
	characterDetailRole.textContent = details.role;
	characterDetailDescription.textContent = details.description;
	characterDetailStats.textContent = details.stats;
	characterDetailSpriteFrame.dataset.character = characterId;
	characterDetailSprite.src = details.sprite;
	startSelectedCharacterButton.textContent = `Jugar con ${details.name}`;
	renderCharacterCarousel();
	if (changed) {
		emitCharacterCarouselEvent('character-carousel-change');
		scheduleCharacterCarouselSettle();
	}
}

function renderSettings() {
	const settings = getDialogueSettings();
	languageSelect.value = settings.language;
	speedSelect.value = settings.speed;
	document.querySelectorAll('[data-key-binding]').forEach(button => {
		button.textContent = capturingBinding === button.dataset.keyBinding
			? 'Pulsa una tecla…'
			: displayKey(settings.keys[button.dataset.keyBinding]);
	});
}

function openSettings(fromGameMenu = false) {
	settingsReturnToGameMenu = fromGameMenu;
	if (fromGameMenu) gameMenuModal.hidden = true;
	renderSettings();
	settingsFeedback.textContent = '';
	settingsModal.hidden = false;
	settingsCloseButton.focus();
}

function closeSettings() {
	capturingBinding = null;
	settingsModal.hidden = true;
	if (settingsReturnToGameMenu) {
		gameMenuModal.hidden = false;
		gameSettingsButton.focus();
	} else {
		settingsOpenButton.focus();
	}
}

function startCharacter(characterId) {
	stopCharacterGamepadPolling();
	titleScreen.hidden = true;
	gameRoot.hidden = false;
	Game.start(characterId);
}

difficultyOpenButton.addEventListener('click', () => {
	titleScreen.dataset.view = 'difficulty';
	welcomePanel.hidden = true;
	difficultyPanel.hidden = false;
	renderCharacterCarousel();
	startCharacterGamepadPolling();
	characterButtons[getSelectedCharacterIndex()]?.focus();
});

difficultyBackButton.addEventListener('click', () => {
	titleScreen.dataset.view = 'welcome';
	difficultyPanel.hidden = true;
	welcomePanel.hidden = false;
	stopCharacterGamepadPolling();
	difficultyOpenButton.focus();
});

characterCarousel.classList.add('is-carousel');
characterCarousel.addEventListener('keydown', event => {
	if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) return;
	event.preventDefault();
	moveSelectedCharacter(event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1, true);
});
characterCarousel.addEventListener('wheel', event => {
	event.preventDefault();
	const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
	if (delta) moveSelectedCharacter(delta > 0 ? 1 : -1);
}, { passive: false });
characterCarousel.addEventListener('transitionend', event => {
	if (event.propertyName === 'transform'
		&& event.target === characterButtons[getSelectedCharacterIndex()]) {
		finishCharacterCarouselTransition();
	}
});
characterButtons.forEach(button => {
	button.addEventListener('click', () => updateSelectedCharacter(button.dataset.character));
});
window.addEventListener('resize', renderCharacterCarousel);
startSelectedCharacterButton.addEventListener('click', () => startCharacter(selectedCharacterId));
updateSelectedCharacter(selectedCharacterId);

settingsOpenButton.addEventListener('click', () => openSettings());
gameSettingsButton.addEventListener('click', () => openSettings(true));
settingsCloseButton.addEventListener('click', closeSettings);
settingsModal.addEventListener('click', event => {
	if (event.target === event.currentTarget) closeSettings();
});
languageSelect.addEventListener('change', () => {
	try {
		setDialogueSetting('language', languageSelect.value);
		settingsFeedback.textContent = 'Idioma de los diálogos actualizado.';
	} catch (error) {
		settingsFeedback.textContent = error.message;
		renderSettings();
	}
});
speedSelect.addEventListener('change', () => {
	try {
		setDialogueSetting('speed', speedSelect.value);
		settingsFeedback.textContent = 'Velocidad de los diálogos actualizada.';
	} catch (error) {
		settingsFeedback.textContent = error.message;
		renderSettings();
	}
});
document.querySelectorAll('[data-key-binding]').forEach(button => {
	button.addEventListener('click', () => {
		capturingBinding = button.dataset.keyBinding;
		settingsFeedback.textContent = 'Pulsa la tecla que quieres asignar. Escape cancela.';
		renderSettings();
		button.focus();
	});
});

document.addEventListener('keydown', event => {
	if (!capturingBinding || settingsModal.hidden) return;
	event.preventDefault();
	event.stopImmediatePropagation();
	if (event.code === 'Escape') {
		capturingBinding = null;
		settingsFeedback.textContent = 'Cambio de tecla cancelado.';
		renderSettings();
		return;
	}
	try {
		setKeyBinding(capturingBinding, event.code);
		capturingBinding = null;
		settingsFeedback.textContent = 'Tecla actualizada.';
		renderSettings();
	} catch (error) {
		settingsFeedback.textContent = error.message;
		capturingBinding = null;
		renderSettings();
	}
}, true);

function closeGameMenu() {
	gameMenuModal.hidden = true;
	returnMenuButton.focus();
}

returnMenuButton.addEventListener('click', () => {
	saveFeedback.textContent = '';
	gameMenuModal.hidden = false;
	resumeGameButton.focus();
});

resumeGameButton.addEventListener('click', closeGameMenu);

returnToTitleButton.addEventListener('click', () => {
	gameMenuModal.hidden = true;

	gameRoot.hidden = true;
	titleScreen.hidden = false;
	titleScreen.dataset.view = 'welcome';
	difficultyPanel.hidden = true;
	welcomePanel.hidden = false;
	difficultyOpenButton.focus();
});

saveGameButton.addEventListener('click', () => {
	try {
		const saveData = Game.getSaveData();
		const saveText = JSON.stringify(saveData, null, 2);
		const saveBlob = new Blob([saveText], { type: 'application/json' });
		const saveUrl = URL.createObjectURL(saveBlob);
		const downloadLink = document.createElement('a');
		downloadLink.href = saveUrl;
		downloadLink.download = `rogueknight-${saveData.state.currentCharacter}-ronda-${saveData.state.level}.sav`;
		document.body.append(downloadLink);
		downloadLink.click();
		downloadLink.remove();
		window.setTimeout(() => URL.revokeObjectURL(saveUrl), 1000);
		saveFeedback.textContent = 'Partida guardada. Importa este archivo desde el menú principal.';
	} catch (error) {
		saveFeedback.textContent = error.message;
	}
});

importSaveButton.addEventListener('click', () => saveFileInput.click());
saveFileInput.addEventListener('change', async () => {
	const saveFile = saveFileInput.files?.[0];
	saveFileInput.value = '';
	if (!saveFile) return;

	try {
		if (saveFile.size > 2_000_000) throw new Error('El archivo de partida supera el tamaño permitido.');
		const saveData = JSON.parse(await saveFile.text());
		Game.loadSaveData(saveData);
		titleScreen.hidden = true;
		gameRoot.hidden = false;
		gameMenuModal.hidden = true;
		importSaveStatus.textContent = '';
	} catch (error) {
		importSaveStatus.textContent = error.message || 'No se pudo importar la partida.';
	}
});

gameMenuModal.addEventListener('click', event => {
	if (event.target === event.currentTarget) closeGameMenu();
});

document.addEventListener('keydown', event => {
	const modal = [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')]
		.find(dialog => !dialog.closest('[hidden]'));
	if (event.key === 'Escape' && modal?.closest('#settings-modal')) {
		closeSettings();
		return;
	}
	if (event.key === 'Escape' && modal?.closest('#game-menu-modal')) {
		closeGameMenu();
		return;
	}
	if (modal) {
		if (event.key !== 'Tab') return;
		const focusable = [...modal.querySelectorAll(
			'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
		)].filter(element => !element.hidden && element.getClientRects().length);
		if (!focusable.length) {
			event.preventDefault();
			return;
		}

		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
			event.preventDefault();
			first.focus();
		}
		return;
	}

	if (event.repeat || gameRoot.hidden || document.activeElement.matches('input, textarea, select, [contenteditable="true"]')
		|| gameRoot.classList.contains('has-dialogue')) return;
	const { keys } = getDialogueSettings();
	const skillIndex = ['skill1', 'skill2', 'skill3', 'skill4'].findIndex(key => keys[key] === event.code);
	if (skillIndex >= 0) {
		const action = document.querySelectorAll('#grid button')[skillIndex];
		if (action && !action.disabled) {
			event.preventDefault();
			action.click();
		}
		return;
	}
	if (keys.inventory === event.code) {
		event.preventDefault();
		document.getElementById('bagb').click();
		return;
	}
	if (keys.parry === event.code) {
		event.preventDefault();
		const parryButton = document.getElementById('tg');
		if (!parryButton.disabled && !parryButton.hidden && parryButton.getClientRects().length) {
			parryButton.click();
		}
	}
});

createLanMultiplayer({ Game });

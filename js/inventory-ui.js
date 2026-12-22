// Interfaz de la mochila: iconos pixel-art de objetos, pestañas y tooltips.
// Aquí no hay reglas de juego; game.js decide qué se muestra y este módulo lo dibuja.

// Los iconos de objetos son PNG de 32x32 en sprites/items/<id>.png, en el mismo estilo
// pixel-art que los sprites de habilidades. Si añades un objeto nuevo, suma aquí su id y su PNG.
const ITEM_SPRITE_BASE_URL = './sprites/items/';
const ITEM_SPRITE_IDS = new Set([
  'pot', 'sup', 'eter', 'smoke', 'trap', 'bladeOil', 'bookInk',
  'bloodLetter', 'ammoBox', 'scrolls', 'fen',
]);

// Rareza visual de cada objeto. Reutiliza los colores de rareza de las habilidades.
export const ITEM_GRADES = {
  pot: 'common', sup: 'uncommon', eter: 'rare', smoke: 'common', trap: 'common',
  bladeOil: 'rare', bookInk: 'epic', bloodLetter: 'epic', ammoBox: 'uncommon',
  scrolls: 'uncommon', fen: 'legendary',
};

export const RARITY_LABELS = {
  common: 'Común', uncommon: 'Poco común', rare: 'Rara',
  epic: 'Épica', legendary: 'Legendaria', mythic: 'Mítica',
};

export const RARITY_COLORS = {
  common: '#858b94', uncommon: '#388f55', rare: '#347dc1',
  epic: '#8751bd', legendary: '#c59a2e', mythic: '#bd434b',
};

const CATEGORY_LABELS = {
  consumable: 'Consumible', upgrade: 'Mejora permanente', passive: 'Pasivo',
};
export const getCategoryLabel = category => CATEGORY_LABELS[category] || 'Objeto';

export function getItemIconURL(itemId) {
  return ITEM_SPRITE_IDS.has(itemId) ? `${ITEM_SPRITE_BASE_URL}${itemId}.png` : '';
}

// ---------- Pestañas ----------

let modalRoot = null;
let tipElement = null;
const tipData = new WeakMap();
let lastPointerType = 'mouse';

export function setInventoryTab(tab) {
  const root = modalRoot?.querySelector('.bag-ui');
  if (!root) return;
  root.dataset.tab = tab;
  root.querySelectorAll('.bag-tab').forEach(button => {
    const active = button.dataset.tab === tab;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  });
  root.querySelectorAll('.bag-pane').forEach(pane => {
    pane.hidden = pane.id !== `bag-pane-${tab}`;
  });
  if (tab === 'skills') setSkillTreeDetail();
  hideTip();
}

// ---------- Tooltips ----------

export function setTip(element, payload) {
  element.dataset.tip = '';
  tipData.set(element, payload);
}

export function setSkillTreeDetail(payload = null) {
  const panel = modalRoot?.querySelector('#inventory-skill-detail');
  if (!panel) return;

  if (!payload) {
    panel.replaceChildren();
    panel.dataset.skillId = '';
    panel.classList.add('is-empty');
    panel.append(create('p', '', 'Pasa el cursor o selecciona un nodo para ver sus detalles.'));
    return;
  }

  const skillId = String(payload.id ?? payload.name);
  if (panel.dataset.skillId === skillId) return;
  panel.replaceChildren();
  panel.dataset.skillId = skillId;
  panel.classList.remove('is-empty');

  const heading = create('div', 'skill-tree-detail-heading');
  heading.append(
    create('h4', '', payload.name),
    create('span', '', payload.kind),
  );
  panel.append(heading);
  if (payload.body) panel.append(create('p', 'skill-tree-detail-description', payload.body));

  if (payload.table?.length) {
    const stats = create('dl', 'skill-tree-detail-stats');
    payload.table.forEach(([label, value]) => {
      const row = create('div');
      row.append(create('dt', '', label), create('dd', '', value));
      stats.append(row);
    });
    panel.append(stats);
  }
}

export function hideTip() {
  if (tipElement) tipElement.hidden = true;
}

function create(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function buildGauge(effect) {
  const gauge = create('div', `tip-gauge tip-gauge--${effect.tone}`);
  const track = create('div', 'tip-gauge-track');
  const now = create('i', 'tip-gauge-now');
  const gain = create('i', 'tip-gauge-gain');
  const nowPercent = Math.max(0, Math.min(100, (effect.from / effect.max) * 100));
  const toPercent = Math.max(0, Math.min(100, (effect.to / effect.max) * 100));
  now.style.width = `${nowPercent}%`;
  gain.style.left = `${nowPercent}%`;
  gain.style.width = `${Math.max(0, toPercent - nowPercent)}%`;
  track.append(now, gain);
  const numbers = create('p', 'tip-gauge-text');
  numbers.append(
    create('span', '', `${effect.from}`),
    create('b', '', `${effect.to}`),
    create('span', '', ` / ${effect.max}`),
  );
  gauge.append(track, numbers);
  return gauge;
}

function renderTip(payload, sourceElement) {
  tipElement.replaceChildren();
  tipElement.style.setProperty('--rc', payload.color || RARITY_COLORS.common);

  const card = create('section', 'tip-card');
  card.append(create('h4', 'tip-title', payload.name));

  const meta = create('div', 'tip-meta');
  const icon = sourceElement.querySelector('.ic, .slot-icon')?.cloneNode(true);
  if (icon) {
    const iconBox = create('span', 'tip-icon');
    iconBox.append(icon);
    meta.append(iconBox);
  }
  const labels = create('div', 'tip-labels');
  labels.append(create('b', 'tip-grade', payload.grade), create('span', 'tip-kind', payload.kind));
  meta.append(labels);
  card.append(meta);

  if (payload.body) card.append(create('p', 'tip-body', payload.body));

  if (payload.lines?.length) {
    const list = create('dl', 'tip-lines');
    payload.lines.forEach(([label, value]) => {
      const row = create('div');
      row.append(create('dt', '', label), create('dd', '', value));
      list.append(row);
    });
    card.append(list);
  }
  if (payload.hint) card.append(create('p', 'tip-hint', payload.hint));
  tipElement.append(card);

  if (payload.effect || payload.table?.length) {
    const second = create('section', 'tip-card tip-card--second');
    second.append(create('h4', 'tip-title tip-title--small', payload.secondTitle || 'Detalles'));
    if (payload.effect) {
      second.append(buildGauge(payload.effect));
      if (payload.effect.note) second.append(create('p', 'tip-note', payload.effect.note));
    }
    if (payload.table?.length) {
      const table = create('dl', 'tip-table');
      payload.table.forEach(([label, value]) => {
        const row = create('div');
        row.append(create('dt', '', label), create('dd', '', value));
        table.append(row);
      });
      second.append(table);
    }
    tipElement.append(second);
  }
}

function placeTip(anchorX, anchorY, sourceRect) {
  const margin = 10;
  const { width, height } = tipElement.getBoundingClientRect();
  let left = anchorX + 20;
  let top = anchorY + 14;
  if (left + width > window.innerWidth - margin) {
    left = (sourceRect ? sourceRect.left : anchorX) - width - 20;
  }
  left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
  top = Math.max(margin, Math.min(top, window.innerHeight - height - margin));
  tipElement.style.left = `${left}px`;
  tipElement.style.top = `${top}px`;
}

function showTipFor(element, x, y) {
  const payload = tipData.get(element);
  if (!payload) return;
  if (element.classList.contains('skill-tree-radial-node')) {
    setSkillTreeDetail(payload);
    hideTip();
    return;
  }
  if (tipElement.dataset.owner !== String(payload.id ?? payload.name) || tipElement.hidden) {
    renderTip(payload, element);
    tipElement.dataset.owner = String(payload.id ?? payload.name);
  }
  tipElement.hidden = false;
  const rect = element.getBoundingClientRect();
  placeTip(x ?? rect.right, y ?? rect.top, rect);
}

export function initInventoryUI(modal, onTabChange = () => {}) {
  modalRoot = modal;
  tipElement = create('div', 'bag-tip');
  tipElement.setAttribute('role', 'tooltip');
  tipElement.hidden = true;
  modal.append(tipElement);
  const changeTab = tab => {
    setInventoryTab(tab);
    onTabChange(tab);
  };

  modal.addEventListener('pointerover', event => {
    lastPointerType = event.pointerType || 'mouse';
    const target = event.target.closest?.('[data-tip]');
    if (target) showTipFor(target, event.clientX, event.clientY);
  });
  modal.addEventListener('pointermove', event => {
    if (tipElement.hidden) return;
    const target = event.target.closest?.('[data-tip]');
    if (target) showTipFor(target, event.clientX, event.clientY);
  });
  modal.addEventListener('pointerout', event => {
    if (event.pointerType === 'touch') return;
    const leaving = event.target.closest?.('[data-tip]');
    if (leaving && !leaving.contains(event.relatedTarget)) hideTip();
  });
  modal.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && !event.target.closest('[data-tip]')) hideTip();
  });
  modal.addEventListener('focusin', event => {
    if (lastPointerType === 'touch') return;
    const target = event.target.closest?.('[data-tip]');
    if (target) showTipFor(target);
  });
  modal.addEventListener('focusout', hideTip);

  // [Z] oculta o muestra el panel de información, como en la referencia.
  document.addEventListener('keydown', event => {
    if (modal.hidden || event.key.toLowerCase() !== 'z' || event.ctrlKey || event.metaKey) return;
    tipElement.classList.toggle('is-muted');
  });

  modal.querySelectorAll('.bag-tab').forEach(button => {
    button.addEventListener('click', () => changeTab(button.dataset.tab));
    button.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const tabs = [...modal.querySelectorAll('.bag-tab')];
      const next = tabs[(tabs.indexOf(button) + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      changeTab(next.dataset.tab);
      next.focus();
    });
  });

  // Tocar un espacio del héroe lleva directamente al grimorio para elegir la habilidad.
  modal.querySelector('#inventory-equipped')?.addEventListener('click', () => changeTab('skills'));
}

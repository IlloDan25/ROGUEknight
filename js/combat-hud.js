// Renderizado del HUD de combate. Solo pinta: el estado de la partida vive en game.js.
import { SKILL_RARITIES, VANITAS_FORMS } from './data/skills.js';
import { getDialogueSettings } from './dialogue-settings.js';

export function createCombatHud(getElementById, getContext) {
  let stagedPlayerId = null;

  function renderActionMenu(items, menuVariant = '', { allowWhenPartyTurnLocked = false } = {}) {
    const { enemy, bossTurnCount, partyInputEnabled, isCounterBuildActionJammed, cleanSabotagedAction, getKeyLabel } = getContext();
    const grid = getElementById('grid');
    grid.classList.toggle('skill-fan', menuVariant === 'fan');
    document.querySelector('.coop-action-dock').classList.remove('has-action-tooltip');
    acting = false;
    document.querySelector('.coop-action-dock').classList.remove('is-acting');
    requestAnimationFrame(() => { syncTurnCamera(); positionSkillFan(); });
    let menuItems = [...items];
    const target = enemy?.counterBuild?.malwareTarget;
    if (target?.kind === 'skill' && items.some(item => item.sabotageId === target.id)
      && items.length > 1 && bossTurnCount % 2 === 1) {
      const shift = bossTurnCount % menuItems.length || 1;
      menuItems = [...menuItems.slice(shift), ...menuItems.slice(0, shift)];
    }

    grid.replaceChildren(...menuItems.map(({
      t: label,
      s: subtitle,
      d: isDisabled,
      k: isBack,
      f: action,
      h: onHover,
      rarity,
      sabotageKind,
      sabotageId,
      className,
    }, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const actionType = /apoyo|curación|barrera|escudo|recurso/i.test(`${label} ${subtitle}`)
        ? 'support'
        : /mixto|híbrido/i.test(`${label} ${subtitle}`)
          ? 'mixed'
          : /arcano|mágico|magia|elemental/i.test(`${label} ${subtitle}`)
            ? 'magic'
            : 'physical';
      button.classList.add('coop-action', `coop-action--${actionType}`);
      const shortcut = index < 4
        ? `<kbd>${getKeyLabel(getDialogueSettings().keys[`skill${index + 1}`])}</kbd>`
        : '';
      button.innerHTML = `<span class="coop-action-title">${shortcut}${label}</span>${subtitle ? `<small>${subtitle}</small>` : ''}`;
      button.dataset.shortcut = index < 4 ? String(index + 1) : '';
      button.dataset.actionType = actionType;
      const price = [...(subtitle?.matchAll(/(Balas|MP) (\d+)/g) || [])]
        .filter(([, unit, amount]) => unit === 'MP' || Number(amount) > 0)
        .map(([, unit, amount]) => `${unit} ${amount}`).join(' · ');
      if (price) {
        const cost = document.createElement('span');
        cost.className = 'coop-action-cost';
        cost.textContent = price;
        button.append(cost);
      }
      const sabotaged = isCounterBuildActionJammed(sabotageKind, sabotageId);
      button.dataset.actionDisabled = String(Boolean(isDisabled) && !sabotaged);
      button.disabled = button.dataset.actionDisabled === 'true'
        || (!partyInputEnabled && !allowWhenPartyTurnLocked);
      if (sabotaged) {
        button.classList.add('is-sabotaged');
        button.setAttribute('aria-label', `${button.textContent}. Infectado: límpialo para gastar un turno.`);
      }
      if (isBack) button.classList.add('back');
      if (rarity && Object.hasOwn(SKILL_RARITIES, rarity)) button.classList.add(`skill-rarity-${rarity}`);
      if (className) button.classList.add(...className.split(/\s+/).filter(Boolean));
      button.onclick = sabotaged ? () => cleanSabotagedAction() : action;
      if (onHover) {
        button.onmouseenter = button.onfocus = () => {
          getElementById('coop-action-name').textContent = button.querySelector('.coop-action-title').lastChild.textContent.trim();
          getElementById('coop-action-price').textContent = price || 'Sin coste';
          onHover();
        };
      }
      return button;
    }));
  }

  const boundsCache = new Map();
  function getVisibleBounds(image) {
    if (!boundsCache.has(image.src)) {
      const width = 120;
      const height = Math.max(1, Math.round(width * image.naturalHeight / image.naturalWidth));
      const canvas = Object.assign(document.createElement('canvas'), { width, height });
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0, width, height);
      const { data } = context.getImageData(0, 0, width, height);
      let right = 0;
      let top = height;
      let bottom = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (data[(y * width + x) * 4 + 3] < 40) continue;
          // Las armas que sobresalen por abajo no cuentan para el borde.
          if (y < height * .65) right = Math.max(right, x + 1);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y + 1);
        }
      }
      boundsCache.set(image.src, { top: top / height, right: right / width, middle: (top + bottom) / 2 / height });
    }
    return boundsCache.get(image.src);
  }

  // Foco y cámara por turno (solo multijugador).
  const ZOOM = 1.15;
  let acting = false;
  // Mide el sprite sin zoom: medirlo ampliado desplaza el origen de la cámara.
  function measureSprite() {
    const kw = getElementById('kw');
    kw.style.transition = 'none';
    kw.style.scale = '1';
    const box = getElementById('kimg').getBoundingClientRect();
    kw.style.scale = '';
    kw.getBoundingClientRect();
    kw.style.transition = '';
    return box;
  }

  function getDrawnSize(image, box) {
    const fits = getComputedStyle(image).objectFit === 'contain';
    const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
    return fits
      ? { width: image.naturalWidth * scale, height: image.naturalHeight * scale }
      : { width: box.width, height: box.height };
  }

  function syncTurnCamera() {
    const { party, partyInputEnabled } = getContext();
    const scene = getElementById('kw').closest('.scene');
    const image = getElementById('kimg');
    const live = Boolean(party) && !party.finished;
    const mine = live && partyInputEnabled && !acting
      && getElementById('grid').classList.contains('skill-fan');
    const box = measureSprite();
    scene.classList.toggle('is-my-turn', mine);
    scene.classList.toggle('is-waiting-turn', live && !partyInputEnabled);

    const marker = getElementById('turn-marker');
    marker.hidden = !(live && !partyInputEnabled);
    if (!box.width || !image.complete || !image.naturalWidth) return;
    const sceneBox = scene.getBoundingClientRect();
    const focusX = box.left + box.width / 2 - sceneBox.left;
    const focusY = box.top + box.height / 2 - sceneBox.top;
    scene.style.setProperty('--focus-x', `${focusX}px`);
    scene.style.setProperty('--focus-y', `${focusY}px`);
    // Mismo origen en todas las capas: equivale a mover una sola cámara.
    for (const layer of scene.querySelectorAll('#bg, #bgc, .sh, #en, #en2, #kw, #party-stage')) {
      layer.style.transformOrigin = `${focusX - layer.offsetLeft}px ${focusY - layer.offsetTop}px`;
    }
    const { top } = getVisibleBounds(image);
    marker.style.left = `${box.left + box.width / 2}px`;
    marker.style.top = `${box.bottom - getDrawnSize(image, box).height * (1 - top) - 26}px`;
  }

  // Cierra el abanico y devuelve la cámara antes de que se vea la acción.
  async function releaseTurnFocus() {
    const scene = getElementById('kw').closest('.scene');
    if (acting) return false;
    if (!scene.classList.contains('is-my-turn')) return true;
    acting = true;
    const dock = document.querySelector('.coop-action-dock');
    dock.classList.add('is-acting');
    dock.classList.remove('has-action-tooltip');
    syncTurnCamera();
    await new Promise(resolve => setTimeout(resolve, 360));
    return true;
  }
  window.addEventListener('resize', () => syncTurnCamera());
  // También salta cuando el juego pasa de oculto a visible.
  new ResizeObserver(() => { syncTurnCamera(); positionSkillFan(); }).observe(
    getElementById('kw').closest('.scene'),
  );
  getElementById('kimg').addEventListener('load', () => syncTurnCamera());

  // Ancla el abanico (y su tooltip) justo a la derecha del jugador activo.
  function positionSkillFan() {
    const image = getElementById('kimg');
    const box = measureSprite();
    if (!box.width || !image.complete || !image.naturalWidth) return;
    const { right, middle } = getVisibleBounds(image);
    // El centro no cambia con el zoom; el borde derecho sí.
    const target = getElementById('kw').closest('.scene').classList.contains('is-my-turn') ? ZOOM : 1;
    const drawn = getDrawnSize(image, box);
    const x = box.left + box.width / 2 + drawn.width * (right - .5) * target + 14;
    const enemyLeft = getElementById('eimg').getBoundingClientRect().left || window.innerWidth;
    const width = Math.max(210, Math.min(285, window.innerWidth - x - 24, enemyLeft - x - 14));
    const left = Math.max(8, Math.min(x, window.innerWidth - width - 24));
    const y = Math.max(190, Math.min(box.bottom - drawn.height * (1 - middle), window.innerHeight - 230));
    const dock = document.querySelector('.coop-action-dock');
    dock.style.setProperty('--fan-x', `${left}px`);
    dock.style.setProperty('--fan-y', `${y}px`);
    dock.style.setProperty('--fan-width', `${width}px`);
  }
  window.addEventListener('resize', positionSkillFan);
  getElementById('kimg').addEventListener('load', positionSkillFan);

  const actionGrid = getElementById('grid');
  const actionDock = document.querySelector('.coop-action-dock');
  actionGrid.addEventListener('pointerover', event => {
    if (event.target.closest('.coop-action')) actionDock.classList.add('has-action-tooltip');
  });
  actionGrid.addEventListener('pointerout', event => {
    if (!event.relatedTarget?.closest('.coop-action')) actionDock.classList.remove('has-action-tooltip');
  });
  actionGrid.addEventListener('focusin', () => actionDock.classList.add('has-action-tooltip'));
  actionGrid.addEventListener('focusout', event => {
    if (!event.relatedTarget?.closest('.coop-action')) actionDock.classList.remove('has-action-tooltip');
  });

  function renderPartyFormation() {
    const { party, currentCharacter, level, getCharacterName, getCurrentSaveState, getPartyMemberMaxHealth, CHARACTER_BASE_STATS, STATUS_ICON_FILES } = getContext();
    const formation = getElementById('party-members');
    const characters = {
      solaris: { name: 'Solaris', sprite: './sprites/knight.png' },
      jeanne: { name: 'Jeanne', sprite: './sprites/witch.png' },
      vanitas: { name: 'Vanitas', sprite: './sprites/bard.png' },
      varek: { name: 'Varek', sprite: './sprites/gambler.png' },
      shooter: { name: 'Durzum', sprite: './sprites/shooterback.png' },
    };
    const players = party?.players || [{
      id: 'solo-player',
      name: getCharacterName(),
      character: currentCharacter,
    }];
    const activePlayerId = party?.players[party.activeIndex]?.id || 'solo-player';
    const liveState = getCurrentSaveState();
    document.querySelector('.scene').classList.toggle('has-party', Boolean(party));
    formation.classList.toggle('is-solo', players.length === 1);
    formation.hidden = false;
    renderPartyStage(players, activePlayerId, liveState, characters);
    formation.replaceChildren(...players.map(player => {
      const active = player.id === activePlayerId;
      const memberState = active ? liveState : party.members[player.id];
      if (!memberState) throw new Error(`Falta el estado de ${player.name} en la partida.`);

      const memberLevel = memberState.level || level;
      const memberMaxHealth = getPartyMemberMaxHealth(memberState, player.character, memberLevel);
      const memberMaxMana = CHARACTER_BASE_STATS[player.character].mp + (memberState.bonuses.mp || 0);
      const resource = player.character === 'shooter'
        ? { value: memberState.ammo || 0, maximum: 6, label: 'Balas' }
        : { value: memberState.mp, maximum: memberMaxMana, label: 'MP' };
      const wrapper = document.createElement('div');
      const isomorphicVanitas = player.character === 'vanitas'
        && memberState.activeTransformation === 'isomorphic';
      wrapper.className = `coop-member coop-member--${player.character}${active ? ' is-active' : ' is-waiting'}${isomorphicVanitas ? ' is-isomorphic' : ''}`;
      wrapper.setAttribute('role', 'listitem');
      wrapper.setAttribute('aria-label', `${player.name}, ${characters[player.character].name}${active ? ', turno activo' : ''}`);
      wrapper.dataset.playerId = player.id;

      const portrait = document.createElement('img');
      portrait.className = 'coop-member-portrait';
      portrait.alt = '';
      portrait.src = isomorphicVanitas
        ? './sprites/ui/isomorphic-hud/22_retrato_personaje.png'
        : `./sprites/ui/portraits/${player.character}.png`;

      const details = document.createElement('div');
      details.className = 'coop-member-details';
      const heading = document.createElement('div');
      heading.className = 'coop-member-heading';
      const name = document.createElement('span');
      name.className = 'coop-member-name';
      name.textContent = player.name;
      const role = document.createElement('span');
      role.className = 'coop-member-role';
      role.textContent = characters[player.character].name;
      heading.append(name, role);

      const health = document.createElement('div');
      health.className = 'coop-member-health';
      const healthTrack = document.createElement('span');
      healthTrack.className = 'coop-member-health-track';
      healthTrack.setAttribute('role', 'progressbar');
      healthTrack.setAttribute('aria-label', `${player.name} HP`);
      healthTrack.setAttribute('aria-valuemin', '0');
      healthTrack.setAttribute('aria-valuemax', String(memberMaxHealth));
      healthTrack.setAttribute('aria-valuenow', String(Math.max(0, memberState.hp)));
      const healthFill = document.createElement('i');
      healthFill.style.width = `${Math.max(0, Math.min(1, memberState.hp / memberMaxHealth)) * 100}%`;
      healthTrack.append(healthFill);
      const healthValue = document.createElement('span');
      healthValue.className = 'coop-member-health-value';
      healthValue.textContent = `${Math.max(0, memberState.hp)}/${memberMaxHealth}`;
      health.append(healthTrack, healthValue);

      const resources = document.createElement('div');
      resources.className = 'coop-member-resources';
      resources.setAttribute('aria-label', `${resource.value} de ${resource.maximum} ${resource.label}`);
      const filledPips = Math.round(Math.max(0, resource.value) / resource.maximum * 5);
      if (resource.label === 'MP') {
        const track = document.createElement('span');
        track.className = 'coop-member-mana-track';
        const fill = document.createElement('i');
        fill.style.width = `${Math.max(0, Math.min(1, resource.value / resource.maximum)) * 100}%`;
        track.append(fill);
        resources.append(track);
      } else {
        for (let index = 0; index < 5; index++) {
          const pip = document.createElement('i');
          pip.className = `coop-resource-pip${index < filledPips ? ' is-filled' : ''}`;
          pip.setAttribute('aria-hidden', 'true');
          resources.append(pip);
        }
      }
      const resourceValue = document.createElement('span');
      resourceValue.className = 'coop-resource-value';
      resourceValue.textContent = `${resource.value}/${resource.maximum} ${resource.label}`;
      resources.append(resourceValue);

      const statuses = document.createElement('div');
      statuses.className = 'coop-member-statuses';
      for (const effect of memberState.playerStatuses || []) {
        const iconName = STATUS_ICON_FILES[effect.id]
          || (effect.id === 'witch-barrier' ? STATUS_ICON_FILES.barrier : null);
        if (!iconName) continue;
        const icon = document.createElement('img');
        icon.src = `./sprites/effects/${iconName}`;
        icon.alt = effect.label;
        icon.title = effect.label;
        statuses.append(icon);
      }
      if (memberState.corruption > 0 && player.character === 'vanitas') {
        const icon = document.createElement('img');
        icon.src = './sprites/effects/status_corruption.png';
        icon.alt = `Corrupción ${memberState.corruption}%`;
        icon.title = icon.alt;
        statuses.append(icon);
      }
      details.append(heading, health, resources, statuses);
      wrapper.append(portrait, details);
      return wrapper;
    }));
  }

  // Aliados oscurecidos; el jugador activo es #kw.
  function renderPartyStage(players, activePlayerId, liveState, characters) {
    const { party } = getContext();
    const stage = getElementById('party-stage');
    const nodes = new Map([...stage.children].map(node => [node.dataset.playerId, node]));
    stage.replaceChildren(...players.filter(player => player.id !== activePlayerId).map((player, stageIndex) => {
      const node = nodes.get(player.id) || document.createElement('img');
      const state = party.members[player.id];
      const source = VANITAS_FORMS[state?.activeTransformation]?.sprite || characters[player.character].sprite;
      node.dataset.playerId = player.id;
      node.dataset.slot = players.indexOf(player);
      node.dataset.stageIndex = stageIndex;
      node.alt = '';
      if (node.getAttribute('src') !== source) node.src = source;
      node.classList.toggle('is-down', (state?.hp ?? 1) <= 0);
      return node;
    }));
    // El jugador activo (#kw) ocupa su propio sitio en la formación.
    const slot = players.findIndex(player => player.id === activePlayerId);
    for (const node of [getElementById('kw'), stage.closest('.scene').querySelector('.sh')]) {
      node.dataset.slot = slot;
    }
    if (stagedPlayerId && stagedPlayerId !== activePlayerId) {
      getElementById('kimg').animate(
        [{ filter: 'brightness(.55) saturate(.75)' }, { filter: 'brightness(1) saturate(1)' }],
        250,
      );
      requestAnimationFrame(positionSkillFan);
    }
    stagedPlayerId = activePlayerId;
    requestAnimationFrame(syncTurnCamera);
  }

  function renderPartyTurnOrder() {
    const { party, enemy, additionalEnemy, currentCharacter, getCharacterName } = getContext();
    const order = getElementById('coop-turn-order');
    const players = party?.players || [{
      id: 'solo-player',
      name: getCharacterName(),
      character: currentCharacter,
    }];
    const activeIndex = party?.activeIndex || 0;
    const orderedPlayers = [...players.slice(activeIndex), ...players.slice(0, activeIndex)];
    const nodes = [];
    const addActor = (name, image, { active = false, enemyActor = false } = {}) => {
      const item = document.createElement('li');
      item.className = `coop-turn-node${active ? ' is-active' : ''}${enemyActor ? ' is-enemy' : ''}`;
      item.title = name;
      item.setAttribute('aria-label', name);
      const portrait = document.createElement('img');
      portrait.src = image;
      portrait.alt = '';
      portrait.setAttribute('aria-hidden', 'true');
      item.append(portrait);
      nodes.push(item);
    };
    orderedPlayers.forEach((player, index) => {
      addActor(player.name, `./sprites/ui/portraits/${player.character}.png`, { active: index === 0 });
      if (!enemy?.b && index === 0) {
        addActor(enemy?.n || 'Enemigo', getElementById('eimg').src, { enemyActor: true });
        if (additionalEnemy) {
          addActor(additionalEnemy.n, getElementById('eimg2').src, { enemyActor: true });
        }
      }
    });
    if (enemy?.b) {
      addActor(enemy.n, getElementById('eimg').src, { enemyActor: true });
    }
    order.replaceChildren(...nodes);
  }

  // Número flotante sobre el enemigo golpeado.
  function showDamageNumber(amount) {
    const box = getElementById('eimg').getBoundingClientRect();
    const number = document.createElement('span');
    number.className = 'damage-number';
    number.textContent = `-${amount}`;
    number.style.left = `${box.left + box.width / 2}px`;
    number.style.top = `${box.top + box.height * .25}px`;
    getElementById('c').append(number);
    const rise = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 48;
    number.animate(
      [
        { transform: 'translate(-50%, 0)', opacity: 1 },
        { transform: `translate(-50%, -${rise * .7}px)`, opacity: 1, offset: .7 },
        { transform: `translate(-50%, -${rise}px)`, opacity: 0 },
      ],
      900,
    ).onfinish = () => number.remove();
  }

  return { renderActionMenu, renderPartyFormation, renderPartyTurnOrder, showDamageNumber, syncTurnCamera, releaseTurnFocus };
}

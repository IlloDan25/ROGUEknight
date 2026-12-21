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
    requestAnimationFrame(positionSkillFan);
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

  // Ancla el abanico (y su tooltip) a la derecha del sprite del jugador.
  function positionSkillFan() {
    const sprite = getElementById('kimg').getBoundingClientRect();
    if (!sprite.width) return;
    const dock = document.querySelector('.coop-action-dock');
    const maxLeft = window.innerWidth - 615;
    const left = Math.max(8, Math.min(sprite.left + sprite.width * .78, maxLeft));
    const top = Math.max(170, Math.min(sprite.top + sprite.height * .5, window.innerHeight - 220));
    dock.style.setProperty('--fan-x', `${left}px`);
    dock.style.setProperty('--fan-y', `${top}px`);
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
      wrapper.className = `coop-member coop-member--${player.character}${active ? ' is-active' : ' is-waiting'}`;
      wrapper.setAttribute('role', 'listitem');
      wrapper.setAttribute('aria-label', `${player.name}, ${characters[player.character].name}${active ? ', turno activo' : ''}`);
      wrapper.dataset.playerId = player.id;

      const portrait = document.createElement('img');
      portrait.className = 'coop-member-portrait';
      portrait.alt = '';
      portrait.src = `./sprites/ui/portraits/${player.character}.png`;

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
      for (let index = 0; index < 5; index++) {
        const pip = document.createElement('i');
        pip.className = `coop-resource-pip${index < filledPips ? ' is-filled' : ''}`;
        pip.setAttribute('aria-hidden', 'true');
        resources.append(pip);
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
    stage.replaceChildren(...players.filter(player => player.id !== activePlayerId).map(player => {
      const node = nodes.get(player.id) || document.createElement('img');
      const state = party.members[player.id];
      const source = VANITAS_FORMS[state?.activeTransformation]?.sprite || characters[player.character].sprite;
      node.dataset.playerId = player.id;
      node.alt = '';
      if (node.getAttribute('src') !== source) node.src = source;
      node.classList.toggle('is-down', (state?.hp ?? 1) <= 0);
      return node;
    }));
    if (stagedPlayerId && stagedPlayerId !== activePlayerId) {
      getElementById('kimg').animate(
        [{ filter: 'brightness(.55) saturate(.75)' }, { filter: 'brightness(1) saturate(1)' }],
        250,
      );
      requestAnimationFrame(positionSkillFan);
    }
    stagedPlayerId = activePlayerId;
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

  return { renderActionMenu, renderPartyFormation, renderPartyTurnOrder };
}

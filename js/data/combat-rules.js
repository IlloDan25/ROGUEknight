export function getEnemyCombatStats(level, isBoss, playerCount = 1) {
  const partyMultiplier = Number.isInteger(playerCount)
    ? Math.max(1, Math.min(4, playerCount))
    : 1;
  const growthTier = Math.max(0, Math.floor(level / 10) - 1);
  const healthGrowth = Math.pow(1.12, growthTier);
  const attackGrowth = Math.pow(1.05, growthTier);
  const baseHealth = level <= 10 ? 8 + 1.5 * level : (15 + 7.5 * level) * healthGrowth;
  const baseAttack = level <= 10 ? .5 + .15 * level : (4 + .8 * level) * attackGrowth;

  return {
    mx: Math.round(baseHealth * (isBoss ? 2.5 : 1) * partyMultiplier),
    attack: baseAttack * (isBoss ? 1.4 : 1) * partyMultiplier,
  };
}

export function getPartyRewardOrder(players, activeIndex) {
  if (!Array.isArray(players) || players.length < 2 || players.length > 4
    || !Number.isInteger(activeIndex) || activeIndex < 0 || activeIndex >= players.length) {
    throw new Error('El orden de recompensas cooperativas no es válido.');
  }
  return Array.from({ length: players.length }, (_, offset) =>
    players[(activeIndex + offset + 1) % players.length].id,
  );
}

export function mapPartyMemberStates(players, states) {
  if (!Array.isArray(players) || players.length < 2 || players.length > 4
    || !Array.isArray(states) || states.length !== players.length) {
    throw new Error('Los estados de los personajes cooperativos no son válidos.');
  }

  const playerIds = new Set();
  const playerCharacters = new Set();
  for (const player of players) {
    if (!player?.id || !player.character || playerIds.has(player.id)
      || playerCharacters.has(player.character)) {
      throw new Error('La lista de jugadores cooperativos no es válida.');
    }
    playerIds.add(player.id);
    playerCharacters.add(player.character);
  }

  const statesByCharacter = new Map();
  for (const state of states) {
    if (!state || typeof state.currentCharacter !== 'string'
      || statesByCharacter.has(state.currentCharacter)) {
      throw new Error('Los estados de los personajes cooperativos no son válidos.');
    }
    statesByCharacter.set(state.currentCharacter, state);
  }

  return Object.fromEntries(players.map(player => {
    const state = statesByCharacter.get(player.character);
    if (!state) throw new Error(`Falta el estado de ${player.character} en la partida cooperativa.`);
    return [player.id, state];
  }));
}

export function upgradeEquippedSkillsForTier(skills, skillLines, skillTier) {
  if (!Array.isArray(skills) || !Array.isArray(skillLines)
    || !Number.isInteger(skillTier) || skillTier < 0) {
    throw new Error('La mejora de habilidades no es válida.');
  }

  const upgrades = [];
  const upgradedSkills = skills.map(skill => {
    if (skill.line === undefined || skill.tier >= skillTier) return skill;

    const upgradedSkill = skillLines[skill.line]?.[skillTier];
    if (!upgradedSkill) throw new Error('Una habilidad inicial no tiene esa mejora.');
    upgrades.push(`${skill.n} → ${upgradedSkill.n}`);
    return {
      ...upgradedSkill,
      line: skill.line,
      tier: skillTier,
      dt: skill.dt,
    };
  });

  return { skills: upgradedSkills, upgrades };
}

export function canRestoreDefeatedPartyEnemy(enemy, rewardQueue, partyFinished = false) {
  return Boolean(enemy && enemy.hp === 0 && (rewardQueue || partyFinished));
}

export function scalePartyEnemyStats(enemy, playerCount) {
  if (!enemy) return enemy;
  const multiplier = Number.isInteger(playerCount)
    ? Math.max(1, Math.min(4, playerCount))
    : 1;
  return {
    ...enemy,
    mx: Math.round(enemy.mx * multiplier),
    hp: Math.round(enemy.hp * multiplier),
    attack: enemy.attack * multiplier,
  };
}

export function getBarPercentage(fraction) {
  if (!Number.isFinite(fraction)) return 0;
  const clampedFraction = Math.max(0, Math.min(1, fraction));
  return clampedFraction === 0 ? 0 : Math.max(1, Math.ceil(clampedFraction * 100));
}

export function shouldSpawnDoubleEncounter(isBoss, roll) {
  return !isBoss && Number.isFinite(roll) && roll < .15;
}

export function getVarekStarterDamageMultiplier(level) {
  const skillTier = Math.min(10, Math.floor(level / 10));
  return Math.pow(1.06, Math.max(0, skillTier - 1));
}

export function getShooterAimBonusPercent(level) {
  if (!Number.isInteger(level) || level < 1) return 0;
  return 2 * (1 + Math.floor((level - 1) / 10));
}

export function hasParryMechanic(character) {
  return character === 'solaris';
}

export function shouldResolvePartyBossTurn(isBoss, activeIndex, playerCount) {
  if (!Number.isInteger(activeIndex) || !Number.isInteger(playerCount)
    || playerCount < 1 || activeIndex < 0 || activeIndex >= playerCount) {
    throw new Error('El turno cooperativo del jefe no es válido.');
  }
  return !isBoss || activeIndex === playerCount - 1;
}

export function applyPartyIncomingDamage(memberState, damage, attackKind) {
  if (!Number.isFinite(damage) || damage < 0 || !Array.isArray(memberState.playerStatuses)) {
    throw new Error('El estado de daño cooperativo no es válido.');
  }

  const statuses = memberState.playerStatuses;
  if (statuses.some(status => status.id === 'invulnerable')) {
    return { recipient: 'invulnerable', damage: 0, absorbed: 0 };
  }
  if (memberState.activeTransformation === 'isomorphic' && attackKind === 'physical') {
    return { recipient: 'isomorphic-evade', damage: 0, absorbed: 0 };
  }
  if (memberState.isomorphicSingularityReady && attackKind === 'magical') {
    memberState.isomorphicSingularityReady = false;
    return { recipient: 'singularity', damage: 0, absorbed: 0 };
  }

  let remainingDamage = damage;
  let absorbed = 0;
  let witchBarrierAbsorbed = 0;
  const witchBarrier = statuses.find(status => status.id === 'witch-barrier');
  if (witchBarrier) {
    witchBarrierAbsorbed = Math.min(remainingDamage, witchBarrier.shield);
    witchBarrier.shield -= witchBarrierAbsorbed;
    remainingDamage -= witchBarrierAbsorbed;
    absorbed += witchBarrierAbsorbed;
    witchBarrier.label = `Barrera mágica ${witchBarrier.shield} PV`;
    if (witchBarrier.shield <= 0) statuses.splice(statuses.indexOf(witchBarrier), 1);
  }

  const barrier = statuses.find(status => status.id === 'barrier');
  remainingDamage = Math.round(remainingDamage * (1 - (barrier?.reduction || 0) / 100));
  const barrierAbsorbed = barrier ? Math.min(remainingDamage, barrier.shield) : 0;
  remainingDamage -= barrierAbsorbed;
  absorbed += barrierAbsorbed;
  if (barrier) {
    barrier.reduction = 0;
    barrier.shield -= barrierAbsorbed;
    barrier.label = `Barrera ${barrier.shield} PV`;
    if (barrier.shield <= 0) statuses.splice(statuses.indexOf(barrier), 1);
  }
  if (remainingDamage > 0) memberState.hp -= remainingDamage;

  return {
    recipient: remainingDamage ? 'player' : absorbed ? 'barrier' : 'player',
    damage: remainingDamage,
    absorbed: barrierAbsorbed,
    totalAbsorbed: absorbed,
    witchBarrierAbsorbed,
    barrierBroken: Boolean(barrier && barrier.shield <= 0),
    witchBarrierBroken: Boolean(witchBarrier && witchBarrier.shield <= 0),
  };
}

export function applyPartyDeckCardEffect(memberState, effect) {
  if (effect.type === 'heal') {
    memberState.hp = Math.min(effect.maxHealth, memberState.hp + effect.amount);
    return;
  }

  const statuses = memberState.playerStatuses;
  if (effect.type === 'barrier') {
    let barrier = statuses.find(status => status.id === 'barrier');
    if (!barrier) {
      barrier = { id: 'barrier', label: '', shield: 0 };
      statuses.push(barrier);
    }
    barrier.reduction = effect.reduction;
    barrier.label = `Escudo ${effect.reduction}%`;
    return;
  }

  if (effect.type === 'attack') {
    const existingIndex = statuses.findIndex(status => status.id === 'roulette-attack');
    if (existingIndex >= 0) statuses.splice(existingIndex, 1);
    statuses.push({
      id: 'roulette-attack',
      label: `Ataque +${effect.bonus}`,
      bonus: effect.bonus,
      turns: 2,
      deferFirstTick: true,
    });
    return;
  }

  throw new Error(`Efecto de carta compartida desconocido: ${effect.type}`);
}

export function applyPartyRewardEffect(memberState, effect) {
  if (effect.type === 'item') {
    memberState.bag[effect.key] = (memberState.bag[effect.key] || 0) + 1;
    return;
  }

  if (effect.type === 'bonus') {
    memberState.bonuses[effect.key] = (memberState.bonuses[effect.key] || 0) + effect.amount;
    if (effect.hp) memberState.hp += effect.hp;
    return;
  }

  throw new Error(`Efecto de recompensa cooperativa desconocido: ${effect.type}`);
}

export function restorePartyMemberAfterBoss(memberState, maxHealth, maxMana) {
  memberState.hp = maxHealth;
  memberState.mp = maxMana;
}

export function getInitialRouteState() {
  return {
    vanitasPath: null,
    vanitasPathRank: 0,
    varekPath: null,
    varekPathRank: 0,
    solarisPath: null,
    jeannePath: null,
  };
}

export function tickStatusDuration(status) {
  if (status.id === 'frenzy' || status.turns === undefined) return false;
  if (status.deferFirstTick) {
    status.deferFirstTick = false;
    return false;
  }

  status.turns--;
  return status.turns <= 0;
}

export function tickStatusDurations(statuses) {
  return statuses
    .filter(status => tickStatusDuration(status))
    .map(status => status.id);
}

export function shouldTickStatusDamage(status) {
  return Boolean(status?.damage > 0 && status.turns > 0 && !status.deferFirstTick);
}

export function passesStatusChance(chance, roll) {
  return roll < chance;
}

export function getCorruptedSkillName(skillName) {
  const replacements = [
    [/Fuego|Ígneo|Llama/i, 'Ceniza'],
    [/Hielo|Gélid[oa]/i, 'Escarcha Muerta'],
    [/Rayo|Relámpago/i, 'Rayo Roto'],
    [/Sagrado|Luz/i, 'Luz Marchita'],
    [/Veneno|Tóxico/i, 'Veneno Negro'],
  ];
  const match = replacements.find(([pattern]) => pattern.test(skillName));
  return match ? skillName.replace(match[0], match[1]) : `Eco Corrupto: ${skillName}`;
}

export function shouldMimicHealing(recoveryItems, mimicTriggers) {
  return recoveryItems >= 3 && mimicTriggers === 0;
}

export function isSabotagedAction(turnCount, cleanedActionTurn) {
  return turnCount % 2 === 1 && cleanedActionTurn !== turnCount;
}

export function getCriticalParadoxHealing(enemyHealth, enemyMaxHealth, damage) {
  return Math.min(enemyMaxHealth - enemyHealth, Math.max(0, Math.round(damage)));
}

export function getStolenBuffPower(power) {
  return Math.max(1, Math.round(power));
}

export function getMirrorAttackStats(enemyAttack, currentMana, maxMana) {
  return {
    damage: Math.max(1, Math.round(enemyAttack * .45)),
    manaBurn: Math.min(currentMana, Math.max(1, Math.round(maxMana * .15))),
  };
}

export function getKarmaEchoDamage(enemyAttack, maxHealth, overkill) {
  const debt = Math.min(Math.max(0, overkill), Math.round(maxHealth * .18));
  return Math.max(1, Math.min(
    Math.round(maxHealth * .35),
    Math.round(enemyAttack * .1) + debt,
  ));
}

export function shouldStartFinalBossSecondPhase({ isFinalBoss, phaseTwo, health }) {
  return shouldStartBossSecondPhase({ hasSecondPhase: isFinalBoss, phaseTwo, health });
}

export function shouldStartBossSecondPhase({ hasSecondPhase, phaseTwo, health }) {
  return Boolean(hasSecondPhase) && !phaseTwo && health <= 0;
}

export function getParryMessage(outcome, damageResult, damageMessage, reflectedDamage = 0) {
  if (outcome === 'good') {
    return `Parry exitoso: ${damageMessage} Devuelves ${reflectedDamage} de daño.`;
  }

  const prefix = damageResult.damage === 0 ? '¡Daño bloqueado!' : '¡Golpe recibido!';
  return `${prefix} ${damageMessage}`;
}

export function chooseWeightedItems(items, count, rollRandom = Math.random) {
  const pool = [...items];
  const chosen = [];

  while (pool.length && chosen.length < count) {
    const totalWeight = pool.reduce((total, item) => total + (item.weight ?? 1), 0);
    let selection = rollRandom() * totalWeight;
    let selectedIndex = pool.findIndex(item => {
      selection -= item.weight ?? 1;
      return selection < 0;
    });
    if (selectedIndex < 0) selectedIndex = pool.length - 1;
    chosen.push(pool[selectedIndex]);
    pool.splice(selectedIndex, 1);
  }

  return chosen;
}

export const SCROLL_REWARD_WEIGHT = 1;
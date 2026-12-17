const createEmptyRun = () => ({
  totalDamage: 0,
  damageByType: {},
  damageBySkill: {},
  damageBySkillTypes: {},
  physicalUses: 0,
  specialUses: 0,
  skillUses: 0,
  skillUseCounts: {},
  recoveryUses: 0,
  recoveryItems: 0,
  recoveryThresholds: {},
  buffTurns: 0,
  enemyDefeats: {},
  overkillDamage: 0,
  oneHitKills: 0,
  mimicTriggers: 0,
  offensiveStats: { physical: 0, special: 0 },
});

export function createRunTracker() {
  let run = createEmptyRun();

  function recordDamage({ amount, types = [], skill = 'Ataque' }) {
    if (!Number.isFinite(amount) || amount <= 0) return;

    run.totalDamage += amount;
    run.damageBySkill[skill] = (run.damageBySkill[skill] || 0) + amount;

    const uniqueTypes = [...new Set(types.filter(type => typeof type === 'string' && type))];
    if (uniqueTypes.length) {
      const damagePerType = amount / uniqueTypes.length;
      run.damageBySkillTypes[skill] ||= {};
      uniqueTypes.forEach(type => {
        run.damageByType[type] = (run.damageByType[type] || 0) + damagePerType;
        run.damageBySkillTypes[skill][type] = (run.damageBySkillTypes[skill][type] || 0) + damagePerType;
      });
    }
  }

  function recordSkillUse({ type, setup = false, name }) {
    run.skillUses++;
    if (type === 'fis') run.physicalUses++;
    if (type === 'mag') run.specialUses++;
    if (setup) run.buffTurns++;
    if (name) run.skillUseCounts[name] = (run.skillUseCounts[name] || 0) + 1;
  }

  function recordRecovery({ item = false, hpPercent } = {}) {
    run.recoveryUses++;
    if (item) run.recoveryItems++;
    if (Number.isFinite(hpPercent)) {
      const threshold = Math.floor(Math.max(0, Math.min(100, hpPercent)) / 10) * 10;
      run.recoveryThresholds[threshold] = (run.recoveryThresholds[threshold] || 0) + 1;
    }
  }

  function recordBuffTurn() {
    run.buffTurns++;
  }

  function recordOffensiveStats(physical, special) {
    if (Number.isFinite(physical)) run.offensiveStats.physical = Math.max(0, physical);
    if (Number.isFinite(special)) run.offensiveStats.special = Math.max(0, special);
  }

  function recordEnemyDefeat({ name, type = 'Bestia', overkill = 0, oneHit = false }) {
    if (typeof name !== 'string' || !name) return;
    const record = run.enemyDefeats[name] || { type, defeats: 0, oneHitKills: 0, overkillDamage: 0 };
    record.type = type;
    record.defeats++;
    if (oneHit) {
      record.oneHitKills++;
      run.oneHitKills++;
    }
    const excess = Number.isFinite(overkill) ? Math.max(0, overkill) : 0;
    record.overkillDamage += excess;
    run.overkillDamage += excess;
    run.enemyDefeats[name] = record;
  }

  function getProfile() {
    const topEntry = entries => entries
      .sort((left, right) => right.value - left.value
        || String(left.name).localeCompare(String(right.name)))[0] || null;
    const damageSkills = Object.entries(run.damageBySkill)
      .map(([name, value]) => ({ name, value, types: run.damageBySkillTypes[name] || {} }))
      .filter(skill => !skill.name.startsWith('Parry '))
      .sort((left, right) => right.value - left.value || left.name.localeCompare(right.name));
    const dominantElement = topEntry(Object.entries(run.damageByType)
      .map(([name, value]) => ({ name, value })));
    const mostUsedSkill = topEntry(Object.entries(run.skillUseCounts)
      .map(([name, value]) => ({ name, value })));
    const commonHealingThreshold = topEntry(Object.entries(run.recoveryThresholds)
      .map(([name, value]) => ({ name: Number(name), value })));

    return {
      dominantElement: dominantElement
        ? { type: dominantElement.name, damage: dominantElement.value }
        : null,
      topDamageSkills: damageSkills.slice(0, 2).map(skill => ({
        name: skill.name,
        damage: skill.value,
        type: topEntry(Object.entries(skill.types)
          .map(([name, value]) => ({ name, value })))?.name || null,
        uses: run.skillUseCounts[skill.name] || 0,
      })),
      mostUsedSkill: mostUsedSkill
        ? { name: mostUsedSkill.name, uses: mostUsedSkill.value }
        : null,
      commonHealingThreshold: commonHealingThreshold
        ? { percent: commonHealingThreshold.name, uses: commonHealingThreshold.value }
        : null,
      totalSkillUses: run.skillUses,
      recoveryUses: run.recoveryUses,
      recoveryItems: run.recoveryItems,
      totalOverkill: run.overkillDamage,
      oneHitKills: run.oneHitKills,
    };
  }

  function getKarmaEchoes(limit = 2) {
    return Object.entries(run.enemyDefeats)
      .map(([name, record]) => ({
        name,
        type: record.type,
        defeats: record.defeats,
        oneHitKills: record.oneHitKills,
        overkillDamage: record.overkillDamage,
      }))
      .sort((left, right) => (
        (right.oneHitKills - left.oneHitKills)
        || (right.overkillDamage - left.overkillDamage)
        || left.name.localeCompare(right.name)
      ))
      .slice(0, limit);
  }

  function analyze() {
    const candidates = [];
    const totalDamage = run.totalDamage;
    const totalActions = Math.max(1, run.skillUses + run.recoveryUses);

    const dominantType = Object.entries(run.damageByType)
      .map(([type, damage]) => ({ type, share: damage / Math.max(1, totalDamage) }))
      .sort((left, right) => right.share - left.share)[0];
    if (dominantType && dominantType.share > .5) {
      candidates.push({ id: 'element', type: dominantType.type, strength: dominantType.share });
    }

    const physicalShare = run.physicalUses / Math.max(1, run.physicalUses + run.specialUses);
    if (run.physicalUses + run.specialUses >= 3 && Math.max(physicalShare, 1 - physicalShare) >= .6) {
      candidates.push({
        id: physicalShare >= .6 ? 'physical' : 'special',
        strength: Math.max(physicalShare, 1 - physicalShare),
      });
    }

    const recoveryRate = run.recoveryUses / totalActions;
    if (run.recoveryUses >= 3 && recoveryRate >= .25) {
      candidates.push({ id: 'healing', strength: Math.min(1, recoveryRate) });
    }

    const setupRate = run.buffTurns / totalActions;
    if (run.buffTurns >= 2 && setupRate >= .2) {
      candidates.push({ id: 'buffs', strength: Math.min(1, setupRate) });
    }

    const { physical, special } = run.offensiveStats;
    const strongestStat = Math.max(physical, special);
    const weakestStat = Math.max(1, Math.min(physical, special));
    if (strongestStat >= 1.5 * weakestStat) {
      candidates.push({
        id: physical > special ? 'physical-stat' : 'special-stat',
        strength: Math.min(1, strongestStat / Math.max(1, strongestStat + weakestStat)),
      });
    }

    const elementalStrategy = candidates.find(strategy => strategy.id === 'element');
    const otherStrategies = candidates
      .filter(strategy => strategy.id !== 'element')
      .sort((left, right) => right.strength - left.strength);
    return [...(elementalStrategy ? [elementalStrategy] : []), ...otherStrategies]
      .slice(0, 2);
  }

  function restore(snapshot) {
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
      throw new Error('Los datos de telemetría guardados no son válidos.');
    }

    const readCount = (value, label, integer = false) => {
      if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000_000
        || (integer && !Number.isInteger(value))) {
        throw new Error(`${label} no es válido.`);
      }
      return value;
    };
    const readTotals = (value, label) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error(`${label} no es válido.`);
      }
      return Object.fromEntries(Object.entries(value).map(([key, amount]) => {
        if (!key || key.length > 100) throw new Error(`${label} contiene una clave no válida.`);
        return [key, readCount(amount, label)];
      }));
    };

    const offensiveStats = snapshot.offensiveStats;
    if (!offensiveStats || typeof offensiveStats !== 'object' || Array.isArray(offensiveStats)) {
      throw new Error('Las estadísticas ofensivas guardadas no son válidas.');
    }

    run = {
      totalDamage: readCount(snapshot.totalDamage, 'Daño total'),
      damageByType: readTotals(snapshot.damageByType, 'Daño por tipo'),
      damageBySkill: readTotals(snapshot.damageBySkill, 'Daño por habilidad'),
      damageBySkillTypes: snapshot.damageBySkillTypes
        ? Object.fromEntries(Object.entries(snapshot.damageBySkillTypes)
          .map(([skill, types]) => [skill, readTotals(types, 'Tipos de daño por habilidad')]))
        : {},
      physicalUses: readCount(snapshot.physicalUses, 'Usos físicos', true),
      specialUses: readCount(snapshot.specialUses, 'Usos especiales', true),
      skillUses: readCount(snapshot.skillUses, 'Usos de habilidades', true),
      skillUseCounts: snapshot.skillUseCounts
        ? readTotals(snapshot.skillUseCounts, 'Usos por habilidad')
        : {},
      recoveryUses: readCount(snapshot.recoveryUses, 'Usos de recuperación', true),
      recoveryItems: readCount(snapshot.recoveryItems, 'Objetos de recuperación', true),
      recoveryThresholds: snapshot.recoveryThresholds
        ? readTotals(snapshot.recoveryThresholds, 'Umbrales de curación')
        : {},
      buffTurns: readCount(snapshot.buffTurns, 'Turnos de mejora', true),
      enemyDefeats: snapshot.enemyDefeats
        ? Object.fromEntries(Object.entries(snapshot.enemyDefeats).map(([name, record]) => {
          if (!name || name.length > 100 || !record || typeof record !== 'object' || Array.isArray(record)) {
            throw new Error('Un eco guardado no es válido.');
          }
          return [name, {
            type: typeof record.type === 'string' ? record.type : 'Bestia',
            defeats: readCount(record.defeats, 'Derrotas de enemigo', true),
            oneHitKills: readCount(record.oneHitKills, 'Derrotas de un golpe', true),
            overkillDamage: readCount(record.overkillDamage, 'Daño excedente'),
          }];
        }))
        : {},
      overkillDamage: readCount(snapshot.overkillDamage ?? 0, 'Daño excedente total'),
      oneHitKills: readCount(snapshot.oneHitKills ?? 0, 'Derrotas de un golpe', true),
      mimicTriggers: readCount(snapshot.mimicTriggers ?? 0, 'Mimics activados', true),
      offensiveStats: {
        physical: readCount(offensiveStats.physical, 'Ataque físico'),
        special: readCount(offensiveStats.special, 'Ataque especial'),
      },
    };
  }

  return {
    reset() {
      run = createEmptyRun();
    },
    snapshot() {
      return JSON.parse(JSON.stringify(run));
    },
    recordDamage,
    recordSkillUse,
    recordRecovery,
    recordBuffTurn,
    recordOffensiveStats,
    recordEnemyDefeat,
    getProfile,
    getKarmaEchoes,
    recordMimicTrigger() {
      run.mimicTriggers++;
    },
    hasMimicTriggered() {
      return run.mimicTriggers > 0;
    },
    analyze,
    restore,
  };
}

export const RunTracker = createRunTracker();

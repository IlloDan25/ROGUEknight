import {
  chooseWeightedItems,
  getCorruptedSkillName,
  getBarPercentage,
  getCriticalParadoxHealing,
  getEnemyCombatStats,
  canRestoreDefeatedPartyEnemy,
  getPartyRewardOrder,
  mapPartyMemberStates,
  upgradeEquippedSkillsForTier,
  getKarmaEchoDamage,
  getMirrorAttackStats,
  getInitialRouteState,
  hasParryMechanic,
  getParryMessage,
  shouldResolvePartyBossTurn,
  applyPartyIncomingDamage,
  getShooterAimBonusPercent,
  getStolenBuffPower,
  getVarekStarterDamageMultiplier,
  applyPartyDeckCardEffect,
  applyPartyRewardEffect,
  isSabotagedAction,
  passesStatusChance,
  SCROLL_REWARD_WEIGHT,
  shouldStartBossSecondPhase,
  shouldStartFinalBossSecondPhase,
  shouldSpawnDoubleEncounter,
  shouldMimicHealing,
  shouldTickStatusDamage,
  scalePartyEnemyStats,
  restorePartyMemberAfterBoss,
  tickStatusDuration,
  tickStatusDurations,
} from '../js/data/combat-rules.js?test-suite=v10';
import { createRunTracker } from '../js/run-tracker.js?test-suite=v1';
import {
  shouldOfferPartyProgression,
  shouldUpdatePartyInput,
} from '../js/lan-multiplayer.js?test-suite=v1';
import { getSkillTreeLayout } from '../js/data/skill-tree-layout.js?test-suite=v1';
import {
  getVanitasEffectKind,
  getVanitasSpriteAnimation,
} from '../js/vanitas-fx.js?test-suite=v1';
import { getVarekCardAnimation, getVarekSkillAnimation } from '../js/varek-fx.js?test-suite=v1';
import { restoreSaveStatuses } from '../js/data/save-rules.js?test-suite=v1';
import {
  JEANNE_SKILLS,
  JEANNE_SKILL_LINES,
  JEANNE_STARTER_SKILLS,
  SKILL_RARITIES,
  SOLARIS_SKILLS,
  SOLARIS_SKILL_LINES,
  SOLARIS_STARTER_SKILLS,
  SHOOTER_SKILLS,
  SHOOTER_SKILL_LINES,
  SHOOTER_STARTER_SKILLS,
  VANITAS_FORMS,
  VANITAS_SKILLS,
  VANITAS_SKILL_LINES,
  VANITAS_STARTER_SKILLS,
  VAREK_SKILLS,
  VAREK_SKILL_LINES,
  VAREK_STARTER_SKILLS,
} from '../js/data/skills.js?test-suite=v4';
import {
  getStageBossAttack,
  getStageBossByName,
  getStageBossForRound,
  getStageBossSprite,
  localizeStageBossName,
  localizeStageBossText,
  restoreStageBossAttackSet,
  scaleStageBossStats,
  selectStageBossAttackSet,
  STAGE_BOSSES,
  TARRASQUE_BOSS,
} from '../js/data/stage-bosses.js?test-suite=v2';

// En el navegador pinta en la página; en Node escribe en consola.
const results = globalThis.document?.querySelector('#test-results');
const tests = [];

function test(name, run) {
  tests.push({ name, run });
}

function equal(actual, expected) {
  if (actual !== expected) throw new Error(`Expected ${expected}, received ${actual}`);
}

function near(actual, expected, tolerance = .001) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`Expected ${expected} +/- ${tolerance}, received ${actual}`);
  }
}

test('early enemy stats keep their existing values', () => {
  equal(getEnemyCombatStats(1, false).mx, 10);
  equal(getEnemyCombatStats(10, false).mx, 23);
});

test('enemy health grows by decade, not every round', () => {
  equal(getEnemyCombatStats(20, false).mx, 185);
  equal(getEnemyCombatStats(100, false).mx, 2121);
});

test('bosses retain their health and attack multipliers', () => {
  const regular = getEnemyCombatStats(100, false);
  const boss = getEnemyCombatStats(100, true);
  near(boss.mx / regular.mx, 2.5, .001);
  near(boss.attack / regular.attack, 1.4);
});

test('enemy health and attack scale directly with cooperative party size', () => {
  const solo = getEnemyCombatStats(20, false);
  const duo = getEnemyCombatStats(20, false, 2);
  const fullParty = getEnemyCombatStats(20, true, 4);
  equal(duo.mx, solo.mx * 2);
  near(duo.attack, solo.attack * 2);
  equal(fullParty.mx, getEnemyCombatStats(20, true).mx * 4);
  near(fullParty.attack, getEnemyCombatStats(20, true).attack * 4);
});

test('initial cooperative enemies scale current and maximum health exactly once', () => {
  const enemy = { mx: 100, hp: 45, attack: 12 };
  const scaled = scalePartyEnemyStats(enemy, 3);
  equal(scaled.mx, 300);
  equal(scaled.hp, 135);
  equal(scaled.attack, 36);
  equal(enemy.mx, 100);
});

test('cooperative rewards rotate through every player and let the killer choose last', () => {
  const players = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  equal(getPartyRewardOrder(players, 0).join(','), 'b,c,a');
  equal(getPartyRewardOrder(players, 2).join(','), 'a,b,c');
});

test('LAN polling preserves local turn locks until the room revision changes', () => {
  equal(shouldUpdatePartyInput(true, false), false);
  equal(shouldUpdatePartyInput(true, true), true);
  equal(shouldUpdatePartyInput(false, false), true);
});

test('LAN progression choices are offered once when the active player changes', () => {
  equal(shouldOfferPartyProgression(true, true), true);
  equal(shouldOfferPartyProgression(true, false), false);
  equal(shouldOfferPartyProgression(false, true), false);
});

test('co-op member states stay with their selected characters even when state order differs', () => {
  const players = [
    { id: 'host-id', character: 'solaris' },
    { id: 'guest-id', character: 'jeanne' },
  ];
  const states = [
    { currentCharacter: 'jeanne', hp: 30 },
    { currentCharacter: 'solaris', hp: 60 },
  ];
  const members = mapPartyMemberStates(players, states);
  equal(members['host-id'].currentCharacter, 'solaris');
  equal(members['host-id'].hp, 60);
  equal(members['guest-id'].currentCharacter, 'jeanne');
  equal(members['guest-id'].hp, 30);
});

test('co-op level-ups upgrade equipped starter skills for every character tier', () => {
  const members = [
    { line: 0, tier: 0, n: 'Solaris I', dt: 'Corte' },
    { line: 0, tier: 0, n: 'Varek I', dt: 'Sangre' },
    { id: 'unlocked-skill', n: 'No starter line' },
  ];
  const solarisLines = [[{ n: 'Solaris I' }, { n: 'Solaris II' }]];
  const varekLines = [Array.from({ length: 10 }, (_, tier) => ({ n: `Varek ${tier + 1}` }))];
  const solaris = upgradeEquippedSkillsForTier([members[0], members[2]], solarisLines, 1);
  const varek = upgradeEquippedSkillsForTier([members[1]], varekLines, 2);

  equal(solaris.skills[0].n, 'Solaris II');
  equal(solaris.skills[0].tier, 1);
  equal(solaris.skills[1].id, 'unlocked-skill');
  equal(varek.skills[0].n, 'Varek 3');
  equal(varek.skills[0].tier, 2);
  equal(solaris.upgrades.length, 1);
  equal(varek.upgrades.length, 1);
});

test('only defeated enemies in a party reward or completed state may load with zero health', () => {
  const defeatedEnemy = { n: 'Murciélago', hp: 0, mx: 20 };
  const rewardQueue = { remainingPlayerIds: ['guest'] };
  equal(canRestoreDefeatedPartyEnemy(defeatedEnemy, rewardQueue), true);
  equal(canRestoreDefeatedPartyEnemy(defeatedEnemy, null, true), true);
  equal(canRestoreDefeatedPartyEnemy({ ...defeatedEnemy, hp: 5 }, rewardQueue), false);
  equal(canRestoreDefeatedPartyEnemy(defeatedEnemy, null), false);
});

test('skill tree layout expands branches and separates every skill node', () => {
  const layout = getSkillTreeLayout([1, 24, 5, 0, 17, 8, 31]);
  equal(layout.branches.length, 7);
  if (layout.branches.some(branch => branch.skills.some(skill =>
    skill.width !== layout.skillSize || skill.height !== layout.skillSize))) {
    throw new Error('Expected every skill diamond to use the same square dimensions.');
  }
  if (layout.width <= 680 || layout.height <= 600) {
    throw new Error('Expected the layout canvas to expand for its branches and skills.');
  }
  const nodes = [layout.root, ...layout.branches.flatMap(branch => [branch.category, ...branch.skills])];
  for (let first = 0; first < nodes.length; first++) {
    for (let second = first + 1; second < nodes.length; second++) {
      const a = nodes[first];
      const b = nodes[second];
      const overlaps = Math.abs(a.x - b.x) < (a.width + b.width) / 2
        && Math.abs(a.y - b.y) < (a.height + b.height) / 2;
      if (overlaps) throw new Error(`Tree nodes ${first} and ${second} overlap.`);
    }
  }
});

test('Vanitas skills select their tailored effects and preserve cinematic fallbacks', () => {
  equal(getVanitasEffectKind({ t: 'book', book: true, dt: 'Veneno' }), 'constellation');
  equal(getVanitasEffectKind({ t: 'book', book: true, dt: 'Sangre', ls: 1 }), 'crimson');
  equal(getVanitasEffectKind({ t: 'book', book: true, rewrite: true }), 'rewrite');
  equal(getVanitasEffectKind({ t: 'fis', bleed: 2 }), 'barbs');
  equal(getVanitasEffectKind({ t: 'fis', smoke: 1 }), 'smoke');
  equal(getVanitasEffectKind({ t: 'fis', dt: 'Corte' }), 'bachi');
  equal(getVanitasEffectKind({ t: 'book', form: 'shadow' }), 'form');
  equal(getVanitasEffectKind({ t: 'book', book: true, cinematic: true }), null);
  equal(getVanitasEffectKind({ t: 'mag', isomorphicCell: 'entropy' }), null);
  equal(getVanitasEffectKind({ t: 'fis', meteor: true }), null);
});

test('Vanitas starter lines use their tiered sprite frames and staged cast effects', () => {
  const bachi = getVanitasSpriteAnimation({ line: 0, tier: 2 });
  equal(bachi.phases[0].prefix, 'bachi2');
  equal(bachi.phases[0].directory, 'Vanitas/Bachi_Ligera');
  equal(bachi.phases[0].element, 'fx');
  equal(bachi.phases[0].frameCount, 10);
  equal(bachi.impactDelay, 560);

  const book = getVanitasSpriteAnimation({ line: 1, tier: 3 });
  equal(book.phases.map(phase => phase.prefix).join(','), 'bookcast3,bookhit3');
  equal(book.phases.every(phase => phase.directory === 'Vanitas/Nota_al_Margen'), true);
  equal(book.phases.map(phase => phase.element).join(','), 'fk,fx');
  equal(book.impactDelay, 620);

  const requiem = getVanitasSpriteAnimation({ line: 2, tier: 3 });
  equal(requiem.phases.map(phase => phase.prefix).join(','), 'cordscast3,cords3');
  equal(requiem.phases.every(phase => phase.directory === 'Vanitas/Cuerda_Rasgada'), true);
  equal(requiem.impactDelay, 580);

  const rewrite = getVanitasSpriteAnimation({ line: 3, tier: 1 });
  equal(rewrite.phases[0].prefix, 'rewrite1');
  equal(rewrite.phases[0].directory, 'Vanitas/Borron_de_Codigo');
  equal(rewrite.phases[0].frameCount, 12);
  equal(getVanitasSpriteAnimation({ line: 4, tier: 0 }), null);
  equal(getVanitasSpriteAnimation({ line: 0 }), null);
});

test('Varek card draws select the matching suit, value, and effect sequence', () => {
  const spade = getVarekCardAnimation(1, 1);
  equal(spade.cardName, 'As de Picas');
  equal(spade.phases.map(phase => phase.prefix).join(','), 'baraja_picas_A,baraja_picas_A_hit,baraja_picas_drain');
  equal(spade.phases.every(phase => phase.directory === 'Varek/Baraja_Sangrienta'), true);
  equal(spade.phases.map(phase => phase.element).join(','), 'fk,fx,fk');
  equal(spade.phases.every(phase => phase.scale === 0.55), true);
  equal(spade.impactDelay, 1352);

  const heart = getVarekCardAnimation(2, 12);
  equal(heart.cardName, 'Q de Corazones');
  equal(heart.phases[0].prefix, 'baraja_corazones_Q');
  equal(heart.phases[0].frameCount, 16);

  equal(getVarekCardAnimation(3, 10).phases[0].prefix, 'baraja_diamantes_10');
  const club = getVarekCardAnimation(4, 13);
  equal(club.phases[0].prefix, 'baraja_treboles_K');
  equal(club.cardName, 'K de Tréboles');
  equal(getVarekCardAnimation(0, 1), null);
  equal(getVarekCardAnimation(1, 14), null);
});

test('Varek skills select their individual sprite frames and target layer', () => {
  const skillsWithSprites = VAREK_SKILLS.filter(skill => skill.fx);
  equal(skillsWithSprites.length, 62);
  equal(skillsWithSprites.every(skill => getVarekSkillAnimation(skill)), true);
  equal(VAREK_SKILL_LINES.flat().filter(skill => skill.fx)
    .every(skill => getVarekSkillAnimation(skill)), true);
  equal(VAREK_STARTER_SKILLS.filter(skill => skill.fx).length, 3);

  const bleed = getVarekSkillAnimation(VAREK_SKILLS[0]);
  equal(bleed.phases[0].prefix, 'vk01');
  equal(bleed.phases[0].directory, 'Varek/Juego_de_Sangre');
  equal(bleed.phases[0].frameCount, 12);
  equal(bleed.phases[0].element, 'fx');
  equal(bleed.phases[0].scale, 0.55);

  const heal = getVarekSkillAnimation(VAREK_SKILLS.find(skill => skill.id === 'varek-06'));
  equal(heal.phases[0].prefix, 'vk06');
  equal(heal.phases[0].frameCount, 14);
  equal(heal.phases[0].element, 'fk');
  const relic = getVarekSkillAnimation(VAREK_SKILLS.find(skill => skill.id === 'varek-baskerville-spear'));
  equal(relic.phases[0].prefix, 'vkrelic');
  equal(relic.phases[0].frameCount, 16);
  const breath = getVarekSkillAnimation(VAREK_SKILLS.find(skill => skill.id === 'varek-ludopata-breath'));
  equal(breath.phases[0].prefix, 'aliento_completo');
  equal(breath.phases[0].directory, 'Varek/Aliento_del_Viajero');
  equal(breath.phases[0].layers.join(','), 'aliento_detras,aliento_completo,aliento_delante');
  equal(breath.phases[0].frameCount, 16);
  equal(breath.phases[0].element, 'fk');
  const judgment = getVarekSkillAnimation(VAREK_SKILLS.find(skill => skill.id === 'varek-ludopata-judgment'));
  equal(judgment.phases[0].prefix, 'juicio_milicia');
  equal(judgment.phases[0].element, 'fx');
  equal(getVarekSkillAnimation({ fx: { prefix: '../bad', frameCount: 12, element: 'fx' } }), null);
});

test('health bars remain visible while a high-health enemy has any HP left', () => {
  equal(getBarPercentage(1 / 2121), 1);
  equal(getBarPercentage(0.004), 1);
  equal(getBarPercentage(0), 0);
  equal(getBarPercentage(0.5), 50);
  equal(getBarPercentage(1), 100);
  equal(getBarPercentage(Number.NaN), 0);
  equal(getBarPercentage(Number.POSITIVE_INFINITY), 0);
});

test('double encounters occur on a 15 percent roll and never double bosses', () => {
  equal(shouldSpawnDoubleEncounter(false, 0), true);
  equal(shouldSpawnDoubleEncounter(false, .149999), true);
  equal(shouldSpawnDoubleEncounter(false, .15), false);
  equal(shouldSpawnDoubleEncounter(false, .99), false);
  equal(shouldSpawnDoubleEncounter(true, 0), false);
});

test('save restoration preserves damage-over-time source and mitigation data', () => {
  const [status] = restoreSaveStatuses([{
    id: 'poison',
    label: 'Veneno',
    turns: 2,
    damage: 8,
    sourceSkill: 'Flecha venenosa',
    damageTypes: ['Veneno', 'Fuego'],
    attackType: 'mag',
  }], ['poison'], 'Estados del enemigo');
  equal(status.sourceSkill, 'Flecha venenosa');
  equal(status.damageTypes.join(','), 'Veneno,Fuego');
  equal(status.attackType, 'mag');
});

test('the final boss only enters phase two after its first health bar is depleted', () => {
  equal(shouldStartFinalBossSecondPhase({
    isFinalBoss: true,
    phaseTwo: false,
    health: 1,
  }), false);
  equal(shouldStartFinalBossSecondPhase({
    isFinalBoss: true,
    phaseTwo: false,
    health: 0,
  }), true);
  equal(shouldStartFinalBossSecondPhase({
    isFinalBoss: true,
    phaseTwo: true,
    health: 0,
  }), false);
  equal(shouldStartFinalBossSecondPhase({
    isFinalBoss: false,
    phaseTwo: false,
    health: 0,
  }), false);
});

test('rounds 10 through 90 have a fixed, uniquely tuned stage boss', () => {
  const rounds = [10, 20, 30, 40, 50, 60, 70, 80, 90];
  const names = rounds.map(round => getStageBossForRound(round)?.n);
  equal(names.every(Boolean), true);
  equal(new Set(names).size, rounds.length);
  equal(getStageBossForRound(100), null);
  for (const round of rounds) {
    const boss = getStageBossForRound(round);
    equal(getStageBossByName(boss.n), boss);
    equal(Boolean(boss.u), true);
    equal(Boolean(boss.theme), true);
    equal(Boolean(boss.attacks.length), true);
    equal(boss.attacks.every(attack => Boolean(attack.sprite)), true);
  }
  equal(new Set(rounds.map(round => {
    const boss = getStageBossForRound(round);
    return `${boss.stats.health}:${boss.stats.attack}`;
  })).size, rounds.length);
});

test('boss combat stats apply per-boss tuning without changing regular stats', () => {
  const base = { mx: 100, attack: 20 };
  const custodia = scaleStageBossStats(getStageBossForRound(10), base);
  const monarca = scaleStageBossStats(getStageBossForRound(30), base);
  equal(custodia.mx, 130);
  near(custodia.attack, 17.6);
  equal(monarca.mx, 148);
  near(monarca.attack, 24.8);
  equal(scaleStageBossStats(null, base), base);
});

test('phase bosses have unique sprites, names, and attacks', () => {
  const phaseBosses = Object.values(STAGE_BOSSES).filter(boss => boss.phaseTwo);
  equal(phaseBosses.map(boss => boss.id).join(','), 'sacristan,oraculo,vigilia-roja');
  for (const boss of phaseBosses) {
    equal(getStageBossAttack(boss, 1, false).id !== getStageBossAttack(boss, 1, true).id, true);
    equal(Boolean(boss.phaseTwo.u), true);
    equal(getStageBossSprite(boss, true), boss.phaseTwo.u);
    equal(getStageBossSprite(boss, false), boss.u);
  }
  equal(getStageBossSprite(getStageBossForRound(70), true), getStageBossForRound(70).u);
  equal(getStageBossAttack(getStageBossForRound(10), 1, true).id, 'root-snare');
  equal(shouldStartBossSecondPhase({ hasSecondPhase: true, phaseTwo: false, health: 0 }), true);
  equal(shouldStartBossSecondPhase({ hasSecondPhase: false, phaseTwo: false, health: 0 }), false);
  equal(shouldStartBossSecondPhase({ hasSecondPhase: true, phaseTwo: true, health: 0 }), false);
});

test('every custom boss has twelve attacks and each encounter selects four', () => {
  for (const boss of [...Object.values(STAGE_BOSSES), TARRASQUE_BOSS]) {
    const totalAttacks = boss.attacks.length + (boss.phaseTwo?.attacks.length || 0);
    equal(totalAttacks, 12);

    const selected = selectStageBossAttackSet(boss, () => .5);
    equal(selected.phaseOne.length + selected.phaseTwo.length, 4);
    equal(new Set([...selected.phaseOne, ...selected.phaseTwo]).size, 4);
    equal(
      selected.phaseOne.every(id => boss.attacks.some(attack => attack.id === id)),
      true,
    );
    if (boss.phaseTwo) {
      equal(
        selected.phaseTwo.every(id => boss.phaseTwo.attacks.some(attack => attack.id === id)),
        true,
      );
    }

    const restored = restoreStageBossAttackSet(boss, selected);
    equal(JSON.stringify(restored), JSON.stringify(selected));
    equal(getStageBossAttack(boss, 1, false, selected.phaseOne).id, selected.phaseOne[0]);
    if (boss.phaseTwo) {
      equal(getStageBossAttack(boss, 1, true, selected.phaseTwo).id, selected.phaseTwo[0]);
    }
  }
});

test('boss attack FX sheets cover all available attacks and transformations', () => {
  const bosses = [...Object.values(STAGE_BOSSES), TARRASQUE_BOSS];
  const tarrasqueFxAliases = new Map([
    ['tarrasque-crushing-impact', 'tarrasque-execution-strike'],
    ['tarrasque-draining-mist', 'tarrasque-soul-flare'],
  ]);
  for (const boss of bosses) {
    const attacks = [...boss.attacks, ...(boss.phaseTwo?.attacks || [])];
    for (const attack of attacks) {
      const sheet = tarrasqueFxAliases.get(attack.id) || attack.id;
      equal(attack.fxSprite, `./sprites/boss-fx/${sheet}.png`);
    }
  }
  equal(STAGE_BOSSES[20].phaseTwo.awakeningFxSprite, './sprites/boss-fx/sacristan-awakening.png');
  equal(STAGE_BOSSES[60].phaseTwo.awakeningFxSprite, './sprites/boss-fx/oraculo-awakening.png');
  equal(STAGE_BOSSES[90].phaseTwo.awakeningFxSprite, './sprites/boss-fx/vigilia-roja-awakening.png');
  equal(TARRASQUE_BOSS.awakeningFxSprite, './sprites/boss-fx/tarrasque-awakening.png');
});

test('stage boss names and combat dialogue follow the selected language', () => {
  const custodia = getStageBossForRound(10);
  const sacristan = getStageBossForRound(20);
  equal(localizeStageBossName(custodia, 'en'), 'Custodian of Blind Sap');
  equal(localizeStageBossName(sacristan, 'ja', true), '井戸の聖具係 — 三つの嘆きの鐘');
  equal(localizeStageBossText(custodia.intro, 'es'), custodia.intro);
  equal(localizeStageBossText(custodia.intro, 'en').startsWith('The Custodian'), true);
  equal(localizeStageBossText(getStageBossAttack(sacristan, 1).line, 'zh').startsWith('沉钟'), true);
  for (const boss of Object.values(STAGE_BOSSES)) {
    const lines = [
      boss.intro,
      ...boss.attacks.map(attack => attack.line),
      ...(boss.phaseTwo ? [boss.phaseTwo.line, ...boss.phaseTwo.attacks.map(attack => attack.line)] : []),
    ];
    equal(lines.every(line => localizeStageBossText(line, 'en') !== line), true);
  }
});

test('Varek starter damage has a bounded high-level multiplier', () => {
  near(getVarekStarterDamageMultiplier(10), 1);
  near(getVarekStarterDamageMultiplier(100), 1.689478959, .000001);
});

test('Tirador aim grows by two points at each ten-level tier', () => {
  equal(getShooterAimBonusPercent(1), 2);
  equal(getShooterAimBonusPercent(10), 2);
  equal(getShooterAimBonusPercent(11), 4);
  equal(getShooterAimBonusPercent(91), 20);
  equal(getShooterAimBonusPercent(100), 20);
  equal(getShooterAimBonusPercent(0), 0);
});

test('only Solaris uses the parry mechanic', () => {
  for (const character of ['solaris', 'jeanne', 'vanitas', 'varek', 'shooter']) {
    equal(hasParryMechanic(character), character === 'solaris');
  }
});

test('co-op bosses act once after the last player while regular enemies keep per-player turns', () => {
  equal(shouldResolvePartyBossTurn(true, 0, 2), false);
  equal(shouldResolvePartyBossTurn(true, 1, 2), true);
  equal(shouldResolvePartyBossTurn(true, 2, 3), true);
  equal(shouldResolvePartyBossTurn(false, 0, 3), true);
});

test('co-op boss damage respects each member’s own invulnerability and barriers', () => {
  const warded = {
    hp: 50,
    playerStatuses: [{ id: 'witch-barrier', label: '', shield: 8, maxShield: 8 }],
  };
  const result = applyPartyIncomingDamage(warded, 12, 'area');
  equal(result.witchBarrierAbsorbed, 8);
  equal(result.damage, 4);
  equal(warded.hp, 46);
  equal(warded.playerStatuses.length, 0);

  const protectedMember = {
    hp: 20,
    playerStatuses: [{ id: 'invulnerable', label: '' }],
  };
  equal(applyPartyIncomingDamage(protectedMember, 12, 'physical').recipient, 'invulnerable');
  equal(protectedMember.hp, 20);
});

test('Varek shares the healing, shield, and attack buff cards with party members', () => {
  const member = { hp: 50, playerStatuses: [] };
  applyPartyDeckCardEffect(member, { type: 'heal', amount: 20, maxHealth: 60 });
  equal(member.hp, 60);
  applyPartyDeckCardEffect(member, { type: 'barrier', reduction: 35 });
  equal(member.playerStatuses[0].id, 'barrier');
  equal(member.playerStatuses[0].reduction, 35);
  applyPartyDeckCardEffect(member, { type: 'attack', bonus: 5 });
  const attackBuff = member.playerStatuses.find(status => status.id === 'roulette-attack');
  equal(attackBuff.bonus, 5);
  equal(attackBuff.turns, 2);
  equal(attackBuff.deferFirstTick, true);
});

test('party boss rewards and recovery update each member save state', () => {
  const member = {
    hp: 40,
    mp: 4,
    bag: { pot: 0 },
    bonuses: { hp: 0 },
  };
  applyPartyRewardEffect(member, { type: 'item', key: 'pot' });
  applyPartyRewardEffect(member, { type: 'bonus', key: 'hp', amount: 25, hp: 25 });
  equal(member.bag.pot, 1);
  equal(member.bonuses.hp, 25);
  equal(member.hp, 65);
  restorePartyMemberAfterBoss(member, 125, 40);
  equal(member.hp, 125);
  equal(member.mp, 40);
});

test('Tirador skills reserve ammo for shots and preserve a free physical fallback', () => {
  equal(SHOOTER_STARTER_SKILLS.length, 4);
  equal(SHOOTER_SKILL_LINES.length, 4);
  equal(SHOOTER_SKILL_LINES.every(line => line.length === 4), true);
  equal(SHOOTER_STARTER_SKILLS[0].isShot, true);
  equal(SHOOTER_STARTER_SKILLS[0].ammoCost, 1);
  equal(SHOOTER_STARTER_SKILLS[1].isShot, undefined);
  equal(SHOOTER_STARTER_SKILLS[1].ammoCost, undefined);
  equal(SHOOTER_STARTER_SKILLS[2].t, 'mix');
  equal(SHOOTER_STARTER_SKILLS[2].c, 4);
  equal(SHOOTER_SKILLS.length, 196);
  equal(SHOOTER_SKILLS.every(skill => !skill.isShot || skill.ammoCost === 1), true);
});

test('new runs clear every character route', () => {
  const routes = getInitialRouteState();
  equal(routes.vanitasPath, null);
  equal(routes.vanitasPathRank, 0);
  equal(routes.varekPath, null);
  equal(routes.varekPathRank, 0);
  equal(routes.solarisPath, null);
  equal(routes.jeannePath, null);
});

test('each character has exactly 200 skills across its complete tree', () => {
  const vanitasFormSkills = Object.values(VANITAS_FORMS)
    .reduce((count, form) => count + form.skills.length, 0);
  equal(SOLARIS_SKILLS.length + SOLARIS_STARTER_SKILLS.length, 200);
  equal(JEANNE_SKILLS.length + JEANNE_STARTER_SKILLS.length, 200);
  equal(VANITAS_SKILLS.length + vanitasFormSkills + VANITAS_STARTER_SKILLS.length, 200);
  equal(VAREK_SKILLS.length + VAREK_STARTER_SKILLS.length, 200);
  equal(SHOOTER_SKILLS.length + SHOOTER_STARTER_SKILLS.length, 200);
});

test('skill names stay unique within every character tree', () => {
  const vanitasSkills = [
    ...VANITAS_SKILLS,
    ...VANITAS_STARTER_SKILLS,
    ...Object.values(VANITAS_FORMS).flatMap(form => form.skills),
  ];
  const trees = [
    ['Solaris', [...SOLARIS_SKILLS, ...SOLARIS_STARTER_SKILLS]],
    ['Jeanne', [...JEANNE_SKILLS, ...JEANNE_STARTER_SKILLS]],
    ['Vanitas', vanitasSkills],
    ['Varek', [...VAREK_SKILLS, ...VAREK_STARTER_SKILLS]],
    ['Tirador', [...SHOOTER_SKILLS, ...SHOOTER_STARTER_SKILLS]],
  ];
  for (const [character, skills] of trees) {
    if (new Set(skills.map(skill => skill.n)).size !== skills.length) {
      throw new Error(`${character} has duplicate skill names`);
    }
  }
});

test('every skill has a hidden color rarity and rarity-scaled scroll weight', () => {
  const skills = [
    ...SOLARIS_SKILLS,
    ...JEANNE_SKILLS,
    ...VANITAS_SKILLS,
    ...VAREK_SKILLS,
    ...SHOOTER_SKILLS,
    ...SOLARIS_STARTER_SKILLS,
    ...SOLARIS_SKILL_LINES.flat(),
    ...JEANNE_STARTER_SKILLS,
    ...JEANNE_SKILL_LINES.flat(),
    ...VANITAS_STARTER_SKILLS,
    ...VANITAS_SKILL_LINES.flat(),
    ...VAREK_STARTER_SKILLS,
    ...VAREK_SKILL_LINES.flat(),
    ...SHOOTER_STARTER_SKILLS,
    ...SHOOTER_SKILL_LINES.flat(),
    ...Object.values(VANITAS_FORMS).flatMap(form => form.skills),
  ];
  const rarityNames = Object.keys(SKILL_RARITIES);
  for (const skill of skills) {
    if (!rarityNames.includes(skill.rarity)) throw new Error(`${skill.id || skill.n} has no valid rarity`);
    if (!Number.isFinite(skill.scrollWeight) || skill.scrollWeight <= 0 || skill.scrollWeight > 1) {
      throw new Error(`${skill.id || skill.n} has an invalid scroll weight`);
    }
  }
  equal(SKILL_RARITIES.common.color, '#858b94');
  equal(SKILL_RARITIES.white.color, '#f4f4f0');
  equal(SKILL_RARITIES.uncommon.color, '#388f55');
  equal(SKILL_RARITIES.rare.color, '#347dc1');
  equal(SKILL_RARITIES.epic.color, '#8751bd');
  equal(SKILL_RARITIES.legendary.color, '#c59a2e');
  equal(SKILL_RARITIES.mythic.color, '#bd434b');
});

test('Forma Isomorfa unlocks at level 85 with four turns and eight white cells', () => {
  const form = VANITAS_FORMS.isomorphic;
  equal(form.unlockLevel, 85);
  equal(form.duration, 4);
  equal(form.skills.length, 8);
  equal(form.activation.isomorphicActivation, true);
  equal(form.activation.rarity, 'white');
  equal(form.skills.every(skill => skill.rarity === 'white' && skill.isomorphicCell), true);
  equal(new Set(form.skills.map(skill => skill.isomorphicCell)).size, 8);
});

test('weighted scroll acquisition favors common skills and allows rare ones', () => {
  const pool = [{ name: 'common', weight: 1 }, { name: 'scroll', weight: SCROLL_REWARD_WEIGHT }];
  equal(chooseWeightedItems(pool, 1, () => .49)[0].name, 'common');
  equal(chooseWeightedItems(pool, 1, () => .999)[0].name, 'scroll');
  equal(SCROLL_REWARD_WEIGHT, 1);
  equal(SKILL_RARITIES.common.scrollWeight > SKILL_RARITIES.mythic.scrollWeight, true);
});

test('Varek takes about two to three hits across late-game milestones', () => {
  for (const level of [11, 20, 50, 100]) {
    const tier = Math.min(10, Math.floor(level / 10));
    const physicalAttack = Math.round(22 + .7 * (level - 1));
    const damage = (11 + tier * 5) * physicalAttack / 10 * getVarekStarterDamageMultiplier(level);
    const hitsToDefeat = getEnemyCombatStats(level, false).mx / damage;
    if (hitsToDefeat < 1.5 || hitsToDefeat > 3) {
      throw new Error(`Level ${level} requires ${hitsToDefeat.toFixed(2)} hits`);
    }
  }
});

test('enemy attack stays threatening at level 100', () => {
  const incomingAt11 = getEnemyCombatStats(11, false).attack * 100 / 140;
  const incomingAt100 = getEnemyCombatStats(100, false).attack * 100 / 140;
  if (incomingAt100 < 80) throw new Error(`Level 100 expected a meaningful hit, received ${incomingAt100.toFixed(1)}`);
  if (incomingAt100 <= incomingAt11) throw new Error('Enemy threat did not increase with level');
});

test('deferred buffs last for exactly two later actions', () => {
  const buff = { id: 'roulette-attack', turns: 2, deferFirstTick: true };
  equal(tickStatusDuration(buff), false);
  equal(buff.turns, 2);
  equal(tickStatusDuration(buff), false);
  equal(buff.turns, 1);
  equal(tickStatusDuration(buff), true);
  equal(buff.turns, 0);
});

test('completed turns expire timed skills while preserving deferred buffs', () => {
  const statuses = [
    { id: 'invulnerable', turns: 1 },
    { id: 'roulette-attack', turns: 2, deferFirstTick: true },
  ];

  equal(tickStatusDurations(statuses).join(','), 'invulnerable');
  equal(statuses[0].turns, 0);
  equal(statuses[1].turns, 2);
  equal(statuses[1].deferFirstTick, false);
});

test('ordinary timed statuses decrement and expire normally', () => {
  const sleep = { id: 'sleep', turns: 1 };
  equal(tickStatusDuration(sleep), true);
  equal(sleep.turns, 0);
});

test('damage-over-time effects wait until the turn after they are applied', () => {
  equal(shouldTickStatusDamage({ id: 'poison', turns: 2, damage: 4, deferFirstTick: true }), false);
  equal(shouldTickStatusDamage({ id: 'poison', turns: 2, damage: 4, deferFirstTick: false }), true);
  equal(shouldTickStatusDamage({ id: 'poison', turns: 0, damage: 4 }), false);
});

test('frenzy duration remains controlled by its dedicated timer', () => {
  const frenzy = { id: 'frenzy', turns: 3 };
  equal(tickStatusDuration(frenzy), false);
  equal(frenzy.turns, 3);
});

test('Grieta Oscura proc chance has a deterministic 40% boundary', () => {
  equal(passesStatusChance(.4, .39), true);
  equal(passesStatusChance(.4, .4), false);
});

test('a blocked parry message never claims damage was received', () => {
  const message = getParryMessage('miss', { damage: 0 }, 'Solaris no recibe daño gracias al Bastión del Señor.');
  equal(message.startsWith('¡Daño bloqueado!'), true);
  equal(message.includes('recibe 0 de daño'), false);
});

test('run tracker totals damage by type and skill and resets between runs', () => {
  const tracker = createRunTracker();
  tracker.recordDamage({ amount: 40, types: ['Fuego', 'Arcano'], skill: 'Llama' });
  tracker.recordDamage({ amount: 20, types: ['Fuego'], skill: 'Brasa' });

  const snapshot = tracker.snapshot();
  equal(snapshot.totalDamage, 60);
  equal(snapshot.damageByType.Fuego, 40);
  equal(snapshot.damageByType.Arcano, 20);
  equal(snapshot.damageBySkill.Llama, 40);

  tracker.reset();
  equal(tracker.snapshot().totalDamage, 0);
});

test('run tracker identifies the dominant elemental and recovery strategies', () => {
  const tracker = createRunTracker();
  tracker.recordDamage({ amount: 70, types: ['Fuego'], skill: 'Llama' });
  tracker.recordDamage({ amount: 30, types: ['Arcano'], skill: 'Rayo' });
  tracker.recordSkillUse({ type: 'sup' });
  tracker.recordSkillUse({ type: 'sup' });
  tracker.recordSkillUse({ type: 'sup' });
  tracker.recordRecovery({ item: true });
  tracker.recordRecovery({ item: true });
  tracker.recordRecovery();
  tracker.recordRecovery();

  const strategies = tracker.analyze().map(strategy => strategy.id);
  equal(strategies.includes('element'), true);
  equal(strategies.includes('healing'), true);
});

test('run tracker restores saved telemetry without mixing it with later runs', () => {
  const source = createRunTracker();
  source.recordDamage({ amount: 45, types: ['Hielo'], skill: 'Aguja Gélida' });
  source.recordSkillUse({ type: 'mag', name: 'Aguja Gélida' });
  source.recordRecovery({ item: true, hpPercent: 37 });
  source.recordEnemyDefeat({ name: 'Lobo Huargo', type: 'Bestia', overkill: 12, oneHit: true });
  source.recordMimicTrigger();

  const restored = createRunTracker();
  restored.restore(source.snapshot());
  equal(restored.snapshot().totalDamage, 45);
  equal(restored.snapshot().recoveryItems, 1);
  equal(restored.snapshot().recoveryThresholds[30], 1);
  equal(restored.getKarmaEchoes()[0].name, 'Lobo Huargo');
  equal(restored.hasMimicTriggered(), true);
  restored.reset();
  equal(restored.snapshot().damageByType.Hielo, undefined);
});

test('run tracker accepts pre-counter-build save telemetry', () => {
  const tracker = createRunTracker();
  tracker.restore({
    totalDamage: 20,
    damageByType: { Fuego: 20 },
    damageBySkill: { Llama: 20 },
    physicalUses: 0,
    specialUses: 1,
    skillUses: 1,
    recoveryUses: 0,
    recoveryItems: 0,
    buffTurns: 0,
    offensiveStats: { physical: 10, special: 5 },
  });

  equal(tracker.getProfile().dominantElement.type, 'Fuego');
  equal(tracker.getProfile().topDamageSkills[0].name, 'Llama');
  equal(tracker.snapshot().mimicTriggers, 0);
});

test('a type above half of the damage remains in the counter-build shortlist', () => {
  const tracker = createRunTracker();
  tracker.recordDamage({ amount: 51, types: ['Fuego'], skill: 'Llama' });
  tracker.recordDamage({ amount: 49, types: ['Arcano'], skill: 'Rayo' });
  for (let index = 0; index < 10; index++) tracker.recordSkillUse({ type: 'fis' });
  tracker.recordOffensiveStats(100, 50);
  for (let index = 0; index < 4; index++) tracker.recordRecovery({ item: true });

  equal(tracker.analyze()[0].id, 'element');
});

test('a type at exactly half of the damage does not trigger an elemental counter', () => {
  const tracker = createRunTracker();
  tracker.recordDamage({ amount: 50, types: ['Fuego'], skill: 'Llama' });
  tracker.recordDamage({ amount: 50, types: ['Arcano'], skill: 'Rayo' });

  equal(tracker.analyze().some(strategy => strategy.id === 'element'), false);
});

test('repeated setup turns qualify as an abused buff strategy', () => {
  const tracker = createRunTracker();
  tracker.recordSkillUse({ type: 'sup', setup: true });
  tracker.recordSkillUse({ type: 'sup', setup: true });

  equal(tracker.analyze()[0].id, 'buffs');
});

test('run profile picks deterministic signature skills and healing thresholds', () => {
  const tracker = createRunTracker();
  tracker.recordDamage({ amount: 40, types: ['Fuego'], skill: 'Corte Ígneo' });
  tracker.recordDamage({ amount: 25, types: ['Fuego', 'Arcano'], skill: 'Llama' });
  tracker.recordSkillUse({ type: 'fis', name: 'Corte Ígneo' });
  tracker.recordSkillUse({ type: 'fis', name: 'Corte Ígneo' });
  tracker.recordRecovery({ hpPercent: 21 });
  tracker.recordRecovery({ hpPercent: 28 });

  const profile = tracker.getProfile();
  equal(profile.dominantElement.type, 'Fuego');
  equal(profile.topDamageSkills[0].name, 'Corte Ígneo');
  equal(profile.mostUsedSkill.name, 'Corte Ígneo');
  equal(profile.commonHealingThreshold.percent, 20);
});

test('karma echoes rank one-hit kills first, then overkill, with stable ties', () => {
  const tracker = createRunTracker();
  tracker.recordEnemyDefeat({ name: 'Araña Gigante', type: 'Bestia', overkill: 15, oneHit: true });
  tracker.recordEnemyDefeat({ name: 'Jefe Goblin', type: 'Humanoide', overkill: 120 });
  tracker.recordEnemyDefeat({ name: 'Goblin', type: 'Humanoide', overkill: 15, oneHit: true });

  const echoes = tracker.getKarmaEchoes();
  equal(echoes[0].name, 'Araña Gigante');
  equal(echoes[1].name, 'Goblin');
});

test('corrupted mirror skill names preserve the original technique and element', () => {
  equal(getCorruptedSkillName('Corte Ígneo'), 'Corte Ceniza');
  equal(getCorruptedSkillName('Aguja Gélida'), 'Aguja Escarcha Muerta');
  equal(getCorruptedSkillName('Golpe de la Torre'), 'Eco Corrupto: Golpe de la Torre');
});

test('mimic healing and button sabotage have deterministic one-time turn gates', () => {
  equal(shouldMimicHealing(2, 0), false);
  equal(shouldMimicHealing(3, 0), true);
  equal(shouldMimicHealing(3, 1), false);
  equal(isSabotagedAction(0, -1), false);
  equal(isSabotagedAction(1, -1), true);
  equal(isSabotagedAction(1, 1), false);
});

test('corrupted criticals heal only missing enemy health and buff theft has a minimum', () => {
  equal(getCriticalParadoxHealing(250, 300, 100), 50);
  equal(getCriticalParadoxHealing(300, 300, 100), 0);
  equal(getStolenBuffPower(12.6), 13);
  equal(getStolenBuffPower(0), 1);
});

test('mirror attacks drain mana and karma echoes cap damage deterministically', () => {
  const attack = getMirrorAttackStats(100, 20, 40);
  equal(attack.damage, 45);
  equal(attack.manaBurn, 6);
  equal(getMirrorAttackStats(100, 0, 40).manaBurn, 0);
  equal(getKarmaEchoDamage(100, 100, 12), 22);
  equal(getKarmaEchoDamage(500, 100, 100), 35);
});

let failures = 0;
const lines = tests.map(({ name, run }) => {
  try {
    run();
    return `PASS ${name}`;
  } catch (error) {
    failures++;
    return `FAIL ${name}: ${error.message}`;
  }
});

const report = `${tests.length - failures}/${tests.length} tests passed\n\n${lines.join('\n')}`;
if (results) {
  results.dataset.status = failures ? 'fail' : 'pass';
  results.textContent = report;
  document.title = failures ? 'Combat rules tests failed' : 'Combat rules tests passed';
} else {
  console.log(report);
  if (failures) process.exitCode = 1;
}

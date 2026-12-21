// El cierre mantiene el estado de cada partida privado; Game solo expone el arranque.
import {
  SOLARIS_SKILLS,
  SOLARIS_SKILL_LINES,
  SOLARIS_STARTER_SKILLS,
  VANITAS_SKILLS,
  VANITAS_SKILL_LINES,
  VANITAS_FORMS,
  VANITAS_STARTER_SKILLS,
  JEANNE_SKILLS,
  JEANNE_SKILL_LINES,
  JEANNE_STARTER_SKILLS,
  JEANNE_EVOLUTION_LEVELS,
  JEANNE_EVOLUTION_SUFFIXES,
  VAREK_SKILLS,
  VAREK_SKILL_LINES,
  VAREK_STARTER_SKILLS,
  SHOOTER_SKILLS,
  SHOOTER_SKILL_LINES,
  SHOOTER_STARTER_SKILLS,
  SKILL_RARITIES,
} from './data/skills.js';
import {
  chooseWeightedItems,
  getEnemyCombatStats,
  getPartyRewardOrder,
  canRestoreDefeatedPartyEnemy,
  mapPartyMemberStates,
  upgradeEquippedSkillsForTier,
  getBarPercentage,
  getCorruptedSkillName,
  getCriticalParadoxHealing,
  getInitialRouteState,
  getKarmaEchoDamage,
  hasParryMechanic,
  getMirrorAttackStats,
  getParryMessage,
  shouldResolvePartyBossTurn,
  applyPartyIncomingDamage,
  applyPartyDeckCardEffect,
  scalePartyEnemyStats,
  getShooterAimBonusPercent as getShooterAimBonusForLevel,
  getStolenBuffPower,
  getVarekStarterDamageMultiplier,
  isSabotagedAction,
  passesStatusChance,
  SCROLL_REWARD_WEIGHT,
  shouldStartBossSecondPhase,
  shouldSpawnDoubleEncounter,
  shouldMimicHealing,
  shouldTickStatusDamage,
  restorePartyMemberAfterBoss,
  tickStatusDuration,
  tickStatusDurations,
} from './data/combat-rules.js';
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
  TARRASQUE_BOSS,
} from './data/stage-bosses.js';
import { restoreSaveStatuses } from './data/save-rules.js';
import { getSkillTreeLayout } from './data/skill-tree-layout.js';
import { getVanitasSpriteAnimation, playVanitasEffect } from './vanitas-fx.js';
import { getVarekCardAnimation, getVarekSkillAnimation } from './varek-fx.js';
import { getDialogueSettings, translateDialogue } from './dialogue-settings.js';
import {
  MONSTER_CLASSES,
  MONSTER_LOOT_TABLE,
  MONSTER_SPRITES,
  MONSTER_SPRITE_BASE_URL,
  ZONES,
  getAffinityLabel,
  getAffinityMultiplier,
  getMonsterAffinities,
} from './data/monsters.js';
import { RunTracker } from './run-tracker.js';
import {
  getCategoryLabel,
  getItemIconURL,
  hideTip,
  initInventoryUI,
  setInventoryTab,
  setTip,
  ITEM_GRADES,
  RARITY_COLORS,
  RARITY_LABELS,
} from './inventory-ui.js';

// El módulo mantiene privado el estado mutable de cada partida.
export const Game = (() => {
  'use strict';

  function getElementById(elementId) {
    return document.getElementById(elementId);
  }

  function waitForDelay(milliseconds) {
    return new Promise(resolve => setTimeout(resolve, milliseconds));
  }

  const SKILL_SPRITE_BASE_URL = './sprites/skills/';
  const SKILL_SPRITE_ALIASES = {
    'alchemy/sting': 'poison/sting',
    'alchemy/venom_bolt': 'poison/venom_bolt',
    'alchemy/noxious_bog': 'poison/poisonous_cloud',
    'alchemy/poison_arrow': 'poison/poison_arrow',
    'fire/foxfire': 'fire/throw_flame',
    'fire/flame_wave': 'fire/fire_storm',
    'fire/starburst': 'fire/fireball',
    'misc/warp_space': 'translocation/disjunction',
    'misc/bolt_of_light': 'conjuration/searing_ray',
    'misc/bolt_energy': 'air/lightning_bolt',
    'forgecraft/splinterfrost_shell': 'ice/throw_icicle',
    'forgecraft/monarch_bomb': 'conjuration/fulminant_prism',
    'forgecraft/rending_blade': 'enchantment/sure_blade',
    'forgecraft/fortress_blast': 'earth/shatter',
    'forgecraft/diamond_sawblades': 'enchantment/tukimas_dance',
    'forgecraft/kinetic_grapnel': 'conjuration/force_lance',
    'forgecraft/construct_spike_launcher': 'conjuration/force_lance',
    'forgecraft/platinum_paragon': 'enchantment/infusion',
    'enchantment/corona': 'enchantment/infusion',
    'enchantment/violent_unravelling': 'enchantment/discord',
    'necromancy/infestation': 'necromancy/haunt',
    'necromancy/borgnjors_vile_clutch': 'necromancy/excruciating_wounds',
    'ice/hailstorm': 'ice/ice_storm',
    'translocation/manifold_assault': 'translocation/dispersal',
  };
  const STARTER_SKILL_SPRITES = {
    solaris: ['enchantment/sure_blade', 'earth/shatter', 'conjuration/force_lance', 'earth/iron_shot'],
    vanitas: ['enchantment/tukimas_dance', 'translocation/dispersal', 'poison/poison_arrow', 'necromancy/pain'],
    jeanne: ['earth/stone_arrow', 'conjuration/magic_dart', 'ice/throw_frost', 'fire/throw_flame'],
  };
  const COMBAT_EFFECT_BASE_URL = './sprites/fx/';
  const createCombatEffectFrames = (prefix, frameCount) =>
    Array.from({ length: frameCount }, (_, frameIndex) => `${prefix}_${frameIndex}`);
  const COMBAT_EFFECT_SPRITES = {
    Corte: { prefix: 'slash', tiered: true, frameCount: 9, frameMs: 52, glow: ['#b9c9e0', '#7fd0ff', '#ffd84a', '#ff7a3a'] },
    Contundente: { prefix: 'blunt', frameCount: 9, frameMs: 62, glow: '#f0b050' },
    Sagrado: { prefix: 'holy', frameCount: 10, frameMs: 66, glow: '#ffd85a' },
    Arcano: { prefix: 'arcane', frameCount: 10, frameMs: 62, glow: '#a070ff' },
    Rúnico: { prefix: 'rune', frameCount: 10, frameMs: 66, glow: '#40e0e8' },
    Sangre: { prefix: 'blood', frameCount: 9, frameMs: 64, glow: '#e02a3c' },
    Fuego: { prefix: 'fire', frameCount: 10, frameMs: 66, glow: '#ff8a1e' },
    Hielo: { prefix: 'ice', frameCount: 10, frameMs: 64, glow: '#6fc8ff' },
    Veneno: { prefix: 'poison', frameCount: 10, frameMs: 68, glow: '#6ad23a' },
    Vacío: { prefix: 'void', frameCount: 10, frameMs: 66, glow: '#b040f0' },
    meteor: { prefix: 'meteor', frameCount: 12, frameMs: 58, glow: '#ff8a1e' },
    support: { prefix: 'heal', frameCount: 10, frameMs: 68, glow: '#5fe08a' },
  };
  const COMBAT_EFFECT_TIER_SCALES = [1, 1.08, 1.16, 1.26];
  const preloadedCombatEffectImages = [];
  Object.values(COMBAT_EFFECT_SPRITES).forEach(definition => {
    const prefixes = definition.tiered
      ? [0, 1, 2, 3].map(tier => `${definition.prefix}${tier}`)
      : [definition.prefix];
    prefixes.forEach(prefix => {
      createCombatEffectFrames(prefix, definition.frameCount).forEach(frame => {
        const image = new Image();
        image.src = `${COMBAT_EFFECT_BASE_URL}${frame}.png`;
        preloadedCombatEffectImages.push(image);
      });
    });
  });
  const SHOOTER_FX_ANIMATIONS = {
    'shooter/aimed_shot': { folder: 'Tiro_Certero', prefix: 'shot', frameCount: 12, frameMs: 54 },
    'shooter/scattershot': { folder: 'Disparo_de_Perdigones', prefix: 'scatter', frameCount: 12, frameMs: 54 },
    'shooter/arcane_round': { folder: 'Cartucho_Arcano', prefix: 'arcane', frameCount: 12, frameMs: 60 },
    'shooter/buttstroke': { folder: 'Culatazo', prefix: 'butt', frameCount: 10, frameMs: 56 },
    'shooter/burst': { folder: 'Rafaga', prefix: 'burst', frameCount: 12, frameMs: 52 },
    'shooter/cannon': { folder: 'Canonazo', prefix: 'cannon', frameCount: 12, frameMs: 62 },
    'shooter/ricochet': { folder: 'Rebote', prefix: 'ricochet', frameCount: 12, frameMs: 52 },
    'shooter/pierce': { folder: 'Disparo_Perforante', prefix: 'pierce', frameCount: 12, frameMs: 56 },
  };
  const SHOOTER_FX_PALETTES = {
    perf: '#ffb43a',
    arc: '#a070ff',
    fire: '#ff7a1e',
    rune: '#40e0e8',
    blunt: '#f0b050',
    cosmic: '#ff5fc8',
  };
  const getShooterFxPalette = damageType => {
    const type = String(damageType || '');
    if (type.includes('Arcano')) return 'arc';
    if (type.includes('Fuego')) return 'fire';
    if (type.includes('Rúnico')) return 'rune';
    if (type.includes('Cósmico')) return 'cosmic';
    if (type.includes('Contundente')) return 'blunt';
    return 'perf';
  };
  Object.values(SHOOTER_FX_ANIMATIONS).forEach(definition => {
    Object.keys(SHOOTER_FX_PALETTES).forEach(palette => {
      createCombatEffectFrames(
        `Durzum/${definition.folder}/${definition.prefix}_${palette}`,
        definition.frameCount,
      ).forEach(frame => {
        const image = new Image();
        image.src = `${COMBAT_EFFECT_BASE_URL}${frame}.png`;
        preloadedCombatEffectImages.push(image);
      });
    });
  });
  const EFFECT_TIER_COLORS = ['#dfe8f5', '#7fd0ff', '#ffd84a', '#ff7a3a'];

  function createCinematicMarkup(skill) {
    const type = skill.cinematic || 'railgun';
    const milkyImage = './sprites/cinematics/milky_way_top.jpg';
    const jupiterImage = './sprites/cinematics/jupiter.jpg';

    if (type === 'railgun') {
      return `
        <svg class="cinematic-svg railgun-cinematic" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="railgun-galaxy" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="#f2ebff"/>
              <stop offset="50%" stop-color="#b6d0ff"/>
              <stop offset="100%" stop-color="#1e213f"/>
            </linearGradient>
            <linearGradient id="railgun-laser" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stop-color="#ff6464" stop-opacity="0.15"/>
              <stop offset="45%" stop-color="#ff8b70" stop-opacity="1"/>
              <stop offset="100%" stop-color="#ffd9aa" stop-opacity="0.2"/>
            </linearGradient>
          </defs>
          <image href="${milkyImage}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice" opacity="0.82"/>
          <ellipse cx="50" cy="54" rx="26" ry="18" fill="url(#railgun-galaxy)" opacity="0.65"/>
          <ellipse cx="50" cy="18" rx="12" ry="12" fill="#f8e5b0" opacity="0.9"/>
          <path d="M50 0 L50 100" stroke="#ff6b6b" stroke-width="1.2" stroke-linecap="round" opacity="0.9"/>
          <path class="railgun-beam" d="M50 0 L50 100" stroke="url(#railgun-laser)" stroke-width="3" stroke-linecap="round" opacity="1"/>
          <circle cx="50" cy="50" r="5" fill="#fff0b8" opacity="0.9"/>
          <circle cx="50" cy="50" r="18" fill="none" stroke="#ffd5d5" stroke-width="1.2" stroke-dasharray="2 2" opacity="0.8"/>
          <circle cx="50" cy="50" r="30" fill="none" stroke="#ff8d7a" stroke-width="0.8" stroke-dasharray="1 1.5" opacity="0.7"/>
        </svg>
      `;
    }

    if (type === 'gungnir') {
      return `
        <svg class="cinematic-svg gungnir-cinematic" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="gungnir-ember" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="#fff7c6"/>
              <stop offset="30%" stop-color="#ffb976"/>
              <stop offset="100%" stop-color="#ff5b2e"/>
            </linearGradient>
          </defs>
          <image href="${jupiterImage}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice" opacity="0.68"/>
          <circle cx="50" cy="20" r="10" fill="#f5cf7b" opacity="0.9"/>
          <path d="M50 12 L50 82" stroke="#fbf3e2" stroke-width="2.1" stroke-linecap="round"/>
          <path d="M50 18 L50 84" stroke="url(#gungnir-ember)" stroke-width="1.2" stroke-linecap="round" opacity="0.9"/>
          <path d="M50 76 Q42 66 42 50 Q42 34 50 28 Q58 34 58 50 Q58 66 50 76 Z" fill="none" stroke="#ffbb6a" stroke-width="1.2" opacity="0.8"/>
          <circle cx="50" cy="50" r="18" fill="none" stroke="#ffdca7" stroke-width="1.5" stroke-dasharray="2 2" opacity="0.9"/>
          <circle cx="50" cy="50" r="30" fill="none" stroke="#ff7d3d" stroke-width="0.8" stroke-dasharray="1 1.5" opacity="0.8"/>
          <path d="M50 78 L50 100" stroke="#fff7d6" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
          <path d="M30 58 L70 58" stroke="#fff3d2" stroke-width="0.8" opacity="0.5"/>
          <path d="M30 42 L70 42" stroke="#fff3d2" stroke-width="0.8" opacity="0.5"/>
        </svg>
      `;
    }

    if (type === 'seven-stars') {
      return `
        <svg class="cinematic-svg seven-stars-cinematic" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="seven-stars-glow" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stop-color="#dfe5ff"/>
              <stop offset="35%" stop-color="#bcbbff"/>
              <stop offset="100%" stop-color="#ffdb99"/>
            </linearGradient>
          </defs>
          <image href="${milkyImage}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice" opacity="0.8"/>
          <g stroke="url(#seven-stars-glow)" stroke-width="1" fill="none" opacity="0.9">
            <path d="M30 34 L48 50 L58 32 L66 52 L78 40 L70 64 L48 74 L36 60 Z"/>
            <path d="M30 34 L52 22 L62 36"/>
            <path d="M58 32 L72 18 L78 40"/>
            <path d="M70 64 L82 80"/>
            <path d="M48 74 L56 90"/>
          </g>
          <g fill="#e8eafc" opacity="0.95">
            <circle cx="30" cy="34" r="2.5"/>
            <circle cx="48" cy="50" r="2.8"/>
            <circle cx="58" cy="32" r="2.6"/>
            <circle cx="66" cy="52" r="2.7"/>
            <circle cx="78" cy="40" r="3"/>
            <circle cx="70" cy="64" r="2.8"/>
            <circle cx="48" cy="74" r="2.8"/>
          </g>
          <circle cx="50" cy="50" r="24" fill="none" stroke="#e8eafc" stroke-width="0.8" stroke-dasharray="1.8 2" opacity="0.8"/>
        </svg>
      `;
    }

    return `
      <svg class="cinematic-svg railgun-cinematic" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
        <image href="${milkyImage}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice" opacity="0.7"/>
        <circle cx="50" cy="50" r="18" fill="#dce6ff" opacity="0.8"/>
      </svg>
    `;
  }

  function createEffectMarkup(skill) {
    if (skill.cinematic) return { k: 'cinematic', svg: createCinematicMarkup(skill) };

    const tier = skill.tier ?? Math.min(3, Math.floor(skill.p / 28));
    const color = EFFECT_TIER_COLORS[tier];
    const effectType = skill.line !== undefined
      ? ['slash', 'heavy', 'bash', 'blood'][skill.line]
      : { fis: 'slash', mag: 'mag', mix: 'rune', sup: 'sup', blood: 'blood', book: 'mag' }[skill.t] || 'slash';
    const createStrokeMarkup = (pathData, strokeWidth) => `
      <path class="dr" pathLength="1" d="${pathData}" stroke="${color}"
        stroke-width="${strokeWidth}" fill="none" stroke-linecap="round"/>
    `;
    const createStarMarkup = opacity => `
      <polygon points="50,5 60,38 95,50 60,62 50,95 40,62 5,50 40,38"
        fill="${color}" opacity="${opacity}"/>
    `;
    let svgContents = '';

    if (effectType === 'slash') {
      const slashCount = tier >= 3 ? 3 : tier >= 1 ? 2 : 1;
      for (let slashIndex = 0; slashIndex < slashCount; slashIndex++) {
        const pathData = `M${20 + slashIndex * 14} 10 Q${52 + slashIndex * 14} 45 88 ${90 - slashIndex * 14}`;
        svgContents += createStrokeMarkup(pathData, 6 - slashIndex);
      }
    } else if (effectType === 'heavy') {
      svgContents = createStarMarkup(0.55)
        + createStrokeMarkup('M14 14 L86 86', 9)
        + createStrokeMarkup('M86 14 L14 86', 9);
      if (tier >= 2) svgContents += '<circle cx="50" cy="50" r="12" fill="#fff"/>';
    } else if (effectType === 'bash') {
      svgContents = `
        <circle cx="50" cy="50" r="40" fill="none" stroke="${color}" stroke-width="6"/>
        <circle cx="50" cy="50" r="24" fill="none" stroke="${color}" stroke-width="6"/>
        ${createStarMarkup(0.7)}
      `;
    } else if (effectType === 'blood') {
      const bloodColor = ['#a01028', '#c81838', '#e82048', '#ff3060'][tier];
      const extraDrop = tier >= 2 ? `<circle cx="78" cy="24" r="6" fill="${bloodColor}"/>` : '';
      svgContents = `
        <path d="M50 8 C76 40 80 62 50 88 C20 62 24 40 50 8Z" fill="${bloodColor}"/>
        <circle cx="22" cy="70" r="7" fill="${bloodColor}"/>
        <circle cx="80" cy="74" r="6" fill="${bloodColor}"/>
        ${extraDrop}
        <path d="M42 44 Q46 62 50 70" stroke="#fff" stroke-width="4" fill="none" opacity=".5"/>
      `;
    } else if (effectType === 'mag') {
      svgContents = `
        <circle cx="50" cy="50" r="22" fill="#b060ff"/>
        <circle cx="50" cy="50" r="12" fill="#fff"/>
      `;
      for (let rayIndex = 0; rayIndex < 8; rayIndex++) {
        const angle = rayIndex * Math.PI / 4;
        const startX = 50 + 30 * Math.cos(angle);
        const startY = 50 + 30 * Math.sin(angle);
        const endX = 50 + 46 * Math.cos(angle);
        const endY = 50 + 46 * Math.sin(angle);
        svgContents += `
          <line x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}"
            stroke="#d9a8ff" stroke-width="5" stroke-linecap="round"/>
        `;
      }
    } else if (effectType === 'rune') {
      svgContents = `
        <circle cx="50" cy="50" r="42" fill="none" stroke="${color}" stroke-width="5"/>
        <polygon points="50,14 82,32 82,68 50,86 18,68 18,32"
          fill="none" stroke="${color}" stroke-width="5"/>
        <polygon points="50,30 70,64 30,64" fill="${color}" opacity=".7"/>
      `;
    } else if (showDialogue) {
      svgContents = `
        <circle cx="50" cy="50" r="40" fill="none" stroke="#5fe08a" stroke-width="6"/>
        <circle cx="50" cy="50" r="24" fill="none" stroke="#5fe08a" stroke-width="6"/>
        <path d="M50 32 V68 M32 50 H68" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
      `;
    }

    let effectColor = color;
    if (effectType === 'mag') effectColor = '#b060ff';
    if (effectType === 'sup') effectColor = '#5fe08a';

    return {
      k: effectType,
      svg: `<svg viewBox="0 0 100 100" style="color:${effectColor}">${svgContents}</svg>`,
    };
  }

  function getCombatEffectSprite(skill, effectType) {
    const shooterAnimation = effectType !== 'sup' && !skill.meteor
      ? SHOOTER_FX_ANIMATIONS[skill.sprite]
      : null;
    if (shooterAnimation) {
      const palette = getShooterFxPalette(skill.dt);
      const shooterTier = Math.min(3, Math.max(0, skill.tier ?? 0));
      return {
        frames: createCombatEffectFrames(
          `Durzum/${shooterAnimation.folder}/${shooterAnimation.prefix}_${palette}`,
          shooterAnimation.frameCount,
        ),
        frameMs: shooterAnimation.frameMs,
        glow: SHOOTER_FX_PALETTES[palette],
        scale: COMBAT_EFFECT_TIER_SCALES[shooterTier],
      };
    }

    let spriteKey = skill.dt;
    if (effectType === 'sup') spriteKey = 'support';
    else if (skill.meteor) spriteKey = 'meteor';
    else if (skill.book) spriteKey = 'Arcano';

    const definition = COMBAT_EFFECT_SPRITES[spriteKey];
    if (!definition) return null;

    const rawTier = skill.tier ?? Math.floor((skill.p || 0) / 28);
    const tier = Math.min(3, Math.max(0, rawTier));
    return {
      frames: createCombatEffectFrames(
        definition.tiered ? `${definition.prefix}${tier}` : definition.prefix,
        definition.frameCount,
      ),
      frameMs: definition.frameMs,
      glow: definition.tiered ? definition.glow[tier] : definition.glow,
      scale: definition.tiered ? 1 : COMBAT_EFFECT_TIER_SCALES[tier],
    };
  }

  const combatSpriteFrameCache = new Map();
  function loadCombatSpriteFrame(prefix, frameIndex, directory = '') {
    const src = `${COMBAT_EFFECT_BASE_URL}${directory ? `${directory}/` : ''}${prefix}_${frameIndex}.png`;
    const cachedFrame = combatSpriteFrameCache.get(src);
    if (cachedFrame) return cachedFrame;

    const image = new Image();
    image.alt = '';
    const loaded = new Promise(resolve => {
      image.addEventListener('load', async () => {
        if (typeof image.decode === 'function') {
          try {
            await image.decode();
          } catch (error) {
            console.error(`Could not decode combat sprite frame: ${src}`, error);
          }
        }
        resolve(image);
      }, { once: true });
      image.addEventListener('error', () => {
        console.error(`Could not load combat sprite frame: ${src}`);
        if (combatSpriteFrameCache.get(src) === loaded) combatSpriteFrameCache.delete(src);
        resolve(image);
      }, { once: true });
    });
    combatSpriteFrameCache.set(src, loaded);
    image.src = src;
    return loaded;
  }

  function preloadCombatSpriteAnimation(animation) {
    if (!animation) return;
    const framePromises = animation.phases.flatMap(phase => {
      const prefixes = phase.layers?.length > 1 ? phase.layers : [phase.prefix];
      return prefixes.flatMap(prefix =>
        Array.from({ length: phase.frameCount }, (_, index) =>
          loadCombatSpriteFrame(prefix, index, phase.directory),
        ),
      );
    });
    void Promise.all(framePromises);
  }

  function preloadEquippedCombatSpriteAnimations() {
    const getAnimation = currentCharacter === 'varek'
      ? getVarekSkillAnimation
      : currentCharacter === 'vanitas' ? getVanitasSpriteAnimation : null;
    if (!getAnimation) return;
    activeSkills.forEach(skill => preloadCombatSpriteAnimation(getAnimation(skill)));
  }

  async function playCombatSpriteSequence(animation) {
    const run = ++combatSpriteRun;
    const phases = await Promise.all(animation.phases.map(async phase => {
      const prefixes = phase.layers?.length > 1 ? phase.layers : [phase.prefix];
      const frames = await Promise.all(prefixes.map(prefix =>
        Promise.all(Array.from({ length: phase.frameCount }, (_, index) =>
          loadCombatSpriteFrame(prefix, index, phase.directory),
        )),
      ));
      return { phase, prefixes, frames };
    }));
    if (run !== combatSpriteRun) return;

    return new Promise(resolve => {
      const playPhase = phaseIndex => {
        if (run !== combatSpriteRun) {
          resolve();
          return;
        }
        const { phase, prefixes, frames } = phases[phaseIndex];
        const effectElement = getElementById(phase.element);
        const frameRun = Number(effectElement.dataset.frameRun || 0) + 1;
        effectElement.dataset.frameRun = String(frameRun);
        effectElement.classList.remove('fxon', 'fxspr');
        const frameStack = prefixes.length > 1 ? document.createElement('span') : null;
        if (frameStack) {
          frameStack.className = 'combat-effect-sprite combat-effect-pixel combat-effect-sprite-stack';
          effectElement.replaceChildren(frameStack);
        }
        effectElement.style.setProperty('--fx-glow', phase.glow);
        effectElement.style.setProperty('--fx-scale', phase.scale ?? 1);
        effectElement.style.setProperty('--fx-total', `${phase.frameCount * phase.frameMs}ms`);

        let frameIndex = 0;
        const showNextFrame = () => {
          if (run !== combatSpriteRun || effectElement.dataset.frameRun !== String(frameRun)) {
            resolve();
            return;
          }
          const currentFrames = frames.map(layerFrames => layerFrames[frameIndex]);
          currentFrames.forEach(image => {
            image.className = frameStack
              ? 'combat-effect-sprite-layer'
              : 'combat-effect-sprite combat-effect-pixel';
          });
          if (frameStack) {
            frameStack.replaceChildren(...currentFrames);
          } else {
            effectElement.replaceChildren(currentFrames[0]);
          }
          frameIndex++;
          if (frameIndex < phase.frameCount) {
            setTimeout(showNextFrame, phase.frameMs);
          } else if (phaseIndex + 1 < phases.length) {
            setTimeout(() => playPhase(phaseIndex + 1), phase.frameMs);
          } else {
            setTimeout(resolve, phase.frameMs);
          }
        };
        showNextFrame();
        playAnimation(effectElement, 'fxspr');
      };
      playPhase(0);
    });
  }

  function playCombatEffect(skill, character = currentCharacter) {
    if (character === 'varek' && skill.baraja) return 0;
    if (character === 'varek') {
      const spriteAnimation = getVarekSkillAnimation(skill);
      if (spriteAnimation) return playCombatSpriteSequence(spriteAnimation);
    }
    if (character === 'vanitas') {
      const spriteAnimation = getVanitasSpriteAnimation(skill);
      if (spriteAnimation) return playCombatSpriteSequence(spriteAnimation);
      const impactDelay = playVanitasEffect(skill, {
        caster: getElementById('fk'),
        target: getElementById('fx'),
      });
      if (impactDelay) return impactDelay;
    }

    const { k: effectType, svg } = createEffectMarkup(skill);
    const effectElement = getElementById(effectType === 'sup' ? 'fk' : 'fx');
    effectElement.classList.toggle('meteor-impact', Boolean(skill.meteor));
    effectElement.classList.remove('fxon', 'fxspr');
    const sprite = skill.cinematic ? null : getCombatEffectSprite(skill, effectType);

    if (sprite) {
      const frameRun = Number(effectElement.dataset.frameRun || 0) + 1;
      effectElement.dataset.frameRun = String(frameRun);
      const frameImage = document.createElement('img');
      frameImage.className = `combat-effect-sprite combat-effect-pixel${skill.meteor ? ' meteor-impact-sprite' : ''}`;
      frameImage.alt = '';
      effectElement.replaceChildren(frameImage);
      effectElement.style.setProperty('--fx-glow', sprite.glow);
      effectElement.style.setProperty('--fx-scale', sprite.scale);
      effectElement.style.setProperty('--fx-total', `${sprite.frames.length * sprite.frameMs}ms`);

      let frameIndex = 0;
      const showNextFrame = () => {
        if (effectElement.dataset.frameRun !== String(frameRun)) return;

        frameImage.src = `${COMBAT_EFFECT_BASE_URL}${sprite.frames[frameIndex]}.png`;
        frameIndex++;
        if (frameIndex < sprite.frames.length) setTimeout(showNextFrame, sprite.frameMs);
      };
      showNextFrame();
      playAnimation(effectElement, 'fxspr');
    } else {
      effectElement.innerHTML = svg;
      playAnimation(effectElement, 'fxon');
    }
    return 0;
  }

  const ISOMORPHIC_ANIMATIONS = {
    activation: { element: 'character', duration: 2200 },
    idle: { element: 'character', duration: 0 },
    finish: { element: 'character', duration: 1200 },
    hypercube: { element: 'hypercube', duration: 1200 },
  };

  const ISOMORPHIC_CELL_EFFECTS = {
    retrocausality: { frames: 10, accessible: true },
    retrocausality_depth2: { frames: 10 },
    retrocausality_depth3: { frames: 10 },
    simultaneity: { frames: 10, accessible: true },
    entropy: { frames: 12, accessible: true },
    entropy_resist: { frames: 8, accessible: true },
    dilation: { frames: 12, accessible: true },
    superposition_1: { frames: 10, accessible: true },
    superposition_2: { frames: 10, accessible: true },
    superposition_3: { frames: 10, accessible: true },
    event_horizon: { frames: 12, accessible: true },
    event_horizon_absorb: { frames: 12, accessible: true },
    causality_loop: { frames: 10, accessible: true },
    causality_loop_ghost: { frames: 7, accessible: true },
    void_decay: { frames: 12, accessible: true },
  };

  function setIsomorphicFrame(element, animation, cell = '') {
    element.className = `isomorphic-frame isomorphic-frame--${animation}`;
    if (cell) element.dataset.cell = cell;
    else delete element.dataset.cell;
  }

  function playIsomorphicSprite(element, asset, frames, {
    folder = 'cells',
    duration = frames * 65,
    accessible = false,
  } = {}) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frameDuration = reducedMotion ? 80 : duration;
    const accessibleAsset = reducedMotion && accessible ? `${asset}_accessible` : asset;
    const run = Number(element.dataset.animationRun || 0) + 1;
    element.dataset.animationRun = String(run);
    element.hidden = false;
    element.className = `isomorphic-frame isomorphic-frame--${folder === 'fx' ? asset : 'cell-effect'}`;
    element.style.backgroundImage = `url("./sprites/forms/isomorphic/${folder}/${accessibleAsset}.png")`;
    element.style.backgroundSize = `${frames * 100}% 100%`;
    element.style.setProperty('--isomorphic-frame-count', frames);
    element.style.setProperty('--isomorphic-frame-duration', `${frameDuration}ms`);
    element.style.animation = 'none';
    void element.offsetWidth;
    element.style.animation = '';

    return waitForDelay(frameDuration + 80).then(() => {
      if (element.dataset.animationRun === String(run)) element.hidden = true;
    });
  }

  function playIsomorphicCellEffect(asset) {
    const effect = ISOMORPHIC_CELL_EFFECTS[asset];
    if (!effect) throw new Error(`Animación de celda isomorfa desconocida: ${asset}`);
    return playIsomorphicSprite(
      getElementById('isomorphic-cell-effect-animation'),
      asset,
      effect.frames,
      { accessible: effect.accessible },
    );
  }

  function playIsomorphicSfx(name) {
    return playIsomorphicSprite(
      getElementById('isomorphic-sfx-animation'),
      `sfx_${name}`,
      6,
      { folder: 'fx', duration: 360 },
    );
  }

  function playIsomorphicFlash() {
    return playIsomorphicSprite(
      getElementById('isomorphic-flash-animation'),
      'flash',
      4,
      { folder: 'fx', duration: 240, accessible: true },
    );
  }

  function updateIsomorphicTurnCounter() {
    const counter = getElementById('isomorphic-turn-counter');
    if (activeTransformation !== 'isomorphic' || transformationTurns < 1) {
      counter.hidden = true;
      return;
    }

    const turns = Math.min(4, transformationTurns);
    const spent = isomorphicFormUsed ? '_spent' : '';
    counter.src = `./sprites/forms/isomorphic/counter_${turns}of4${spent}.png`;
    counter.hidden = false;
  }

  function startIsomorphicIdle() {
    const scene = document.querySelector('.scene');
    const cinematic = getElementById('isomorphic-cinematic');
    cinematic.hidden = false;
    scene.classList.add('isomorphic-form-active');
    scene.classList.remove('isomorphic-cinematic-playing');
    getElementById('isomorphic-hypercube-animation').hidden = true;
    setIsomorphicFrame(getElementById('isomorphic-character-animation'), 'idle');
    updateIsomorphicTurnCounter();
  }

  function hideIsomorphicCinematic() {
    const scene = document.querySelector('.scene');
    scene.classList.remove('isomorphic-form-active', 'isomorphic-cinematic-playing', 'isomorphic-cell-playing');
    const cinematic = getElementById('isomorphic-cinematic');
    cinematic.hidden = true;
    cinematic.querySelectorAll('[id$="-animation"], #isomorphic-turn-counter').forEach(element => {
      element.hidden = true;
    });
  }

  async function playIsomorphicCinematic(animation, cell = '') {
    const definition = ISOMORPHIC_ANIMATIONS[animation];
    if (!definition) throw new Error(`Animación isomorfa desconocida: ${animation}`);
    const scene = document.querySelector('.scene');
    const cinematic = getElementById('isomorphic-cinematic');
    cinematic.hidden = false;

    if (animation === 'hypercube') {
      scene.classList.add('isomorphic-cell-playing');
      const hypercube = getElementById('isomorphic-hypercube-animation');
      hypercube.hidden = false;
      setIsomorphicFrame(hypercube, animation);
      const effect = ISOMORPHIC_CELL_EFFECTS[cell];
      const animations = [
        waitForDelay(definition.duration + 100),
        playIsomorphicSfx('cut'),
        playIsomorphicFlash(),
      ];
      if (effect) animations.push(playIsomorphicCellEffect(cell));
      await Promise.all(animations);
      hypercube.hidden = true;
      scene.classList.remove('isomorphic-cell-playing');
      return;
    } else {
      scene.classList.add('isomorphic-cinematic-playing');
      const character = getElementById('isomorphic-character-animation');
      character.hidden = false;
      setIsomorphicFrame(character, animation);
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reducedMotion ? 80 : definition.duration;
    const animations = [duration ? waitForDelay(duration + 100) : Promise.resolve()];
    if (animation === 'activation') {
      animations.push(playIsomorphicSfx('activation'), playIsomorphicFlash());
    } else if (animation === 'finish') {
      animations.push(playIsomorphicSfx('exhaustion'), playIsomorphicFlash());
    }
    await Promise.all(animations);

    if (animation === 'activation') {
      startIsomorphicIdle();
    } else if (animation === 'finish') {
      hideIsomorphicCinematic();
    }
  }

  function createSkillIconMarkup(skill) {
    const fallbackMarkup = createEffectMarkup(skill).svg;
    if (skill.icon) {
      return `<img class="skill-sprite" src="${skill.icon}" alt="">`;
    }
    const sprite = skill.sprite
      ? SKILL_SPRITE_ALIASES[skill.sprite] || skill.sprite
      : skill.line !== undefined ? STARTER_SKILL_SPRITES[currentCharacter][skill.line] : '';
    if (!sprite) return fallbackMarkup;

    return `<img class="skill-sprite" src="${SKILL_SPRITE_BASE_URL}${sprite}.png" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${fallbackMarkup}</span>`;
  }

  let currentCharacter = 'solaris';
  let saveAvailable = false;
  let inventorySkillSlot = 0;
  let inventoryLoadoutChanged = false;
  let inventorySelectedItem = null;
  let inventoryItemIndex = new Map();
  let inventoryUiInitialized = false;
  function getCharacterName() {
    return currentCharacter === 'vanitas' ? 'Vanitas'
      : currentCharacter === 'jeanne' ? 'Jeanne'
        : currentCharacter === 'varek' ? 'Varek'
          : currentCharacter === 'shooter' ? 'Durzum' : 'Solaris';
  }

  function getSkillTier() {
    return getSkillTierForCharacter(currentCharacter, level);
  }

  function getSkillTierForCharacter(character, currentLevel) {
    if (character === 'varek') return Math.min(10, Math.floor(currentLevel / 10));
    if (currentLevel >= 45) return 3;
    if (currentLevel >= 25) return 2;
    if (currentLevel >= 10) return 1;
    return 0;
  }

  function getStarterSkillLines(character = currentCharacter) {
    if (character === 'vanitas') return VANITAS_SKILL_LINES;
    if (character === 'jeanne') return JEANNE_SKILL_LINES;
    if (character === 'varek') return VAREK_SKILL_LINES;
    if (character === 'shooter') return SHOOTER_SKILL_LINES;
    return SOLARIS_SKILL_LINES;
  }

  function getStarterSkillDefinitions() {
    if (currentCharacter === 'vanitas') return VANITAS_STARTER_SKILLS;
    if (currentCharacter === 'jeanne') return JEANNE_STARTER_SKILLS;
    if (currentCharacter === 'varek') return VAREK_STARTER_SKILLS;
    if (currentCharacter === 'shooter') return SHOOTER_STARTER_SKILLS;
    return SOLARIS_STARTER_SKILLS;
  }

  function getCurrentBaseSkills() {
    const tier = getSkillTier();
    const starterSkills = getStarterSkillDefinitions();
    return getStarterSkillLines().map((line, lineIndex) => {
      const currentTier = Math.min(tier, line.length - 1);
      return {
        ...line[currentTier],
        line: lineIndex,
        tier: currentTier,
        dt: starterSkills[lineIndex].dt,
      };
    });
  }

  function getCharacterSkills() {
    if (currentCharacter === 'vanitas') return VANITAS_SKILLS;
    if (currentCharacter === 'jeanne') return JEANNE_SKILLS;
    if (currentCharacter === 'varek') return VAREK_SKILLS.filter(skill => !skill.route || skill.route === varekPath);
    if (currentCharacter === 'shooter') return SHOOTER_SKILLS;
    if (currentCharacter === 'solaris') return SOLARIS_SKILLS.filter(skill => !skill.route || skill.route === solarisPath);
    return SOLARIS_SKILLS;
  }
  const createStarterSkills = () => {
    const starterSkills = currentCharacter === 'vanitas'
      ? VANITAS_STARTER_SKILLS
      : currentCharacter === 'jeanne' ? JEANNE_STARTER_SKILLS
        : currentCharacter === 'varek' ? VAREK_STARTER_SKILLS
          : currentCharacter === 'shooter' ? SHOOTER_STARTER_SKILLS : SOLARIS_STARTER_SKILLS;
    return starterSkills.map(skill => ({ ...skill }));
  };
  let activeSkills = createStarterSkills();

  function upgradeEquippedSkills() {
    const result = upgradeEquippedSkillsForTier(activeSkills, getStarterSkillLines(), getSkillTier());
    activeSkills = result.skills;
    return result.upgrades;
  }

  function upgradeOtherPartyMemberSkills() {
    if (!party) return;
    const activePlayerId = party.players[party.activeIndex].id;
    for (const player of party.players) {
      if (player.id === activePlayerId) continue;
      const memberState = party.members[player.id];
      const result = upgradeEquippedSkillsForTier(
        memberState.activeSkills,
        getStarterSkillLines(player.character),
        getSkillTierForCharacter(player.character, level),
      );
      memberState.activeSkills = result.skills;
    }
  }

  function evolveJeanneSkills() {
    if (currentCharacter !== 'jeanne') return [];

    const targetStage = JEANNE_EVOLUTION_LEVELS.filter(evolutionLevel => level >= evolutionLevel).length;
    if (!targetStage) return [];

    const upgrades = [];
    const knownSkills = new Set([...unlockedSkills, ...activeSkills]);
    for (const skill of knownSkills) {
      if (!skill.evolves || (skill.evolutionStage || 0) >= targetStage) continue;

      const baseSkill = JEANNE_SKILLS.find(knownSkill => knownSkill.id === skill.id);
      const suffix = JEANNE_EVOLUTION_SUFFIXES[baseSkill?.dt]?.[targetStage - 1];
      if (!baseSkill || !suffix) continue;

      const previousName = skill.n;
      skill.n = `${baseSkill.n}: ${suffix}`;
      skill.p = Math.round(baseSkill.p * (1 + targetStage * .55));
      skill.c = baseSkill.c + targetStage;
      skill.a = Math.min(100, baseSkill.a + Math.floor(targetStage / 2));
      skill.cbonus = Math.min(30, (baseSkill.cbonus || 0) + targetStage * 2);
      if (baseSkill.dot) skill.dot = Math.round(baseSkill.dot * (1 + targetStage * .4));
      if (baseSkill.rmp) skill.rmp = Math.min(8, baseSkill.rmp + Math.floor(targetStage / 2));
      if (baseSkill.st) skill.stChance = Math.min(.7, .4 + targetStage * .05);
      if (baseSkill.barrier) skill.barrier = Math.round(baseSkill.barrier * (1 + targetStage * .35));
      if (baseSkill.heal) skill.heal = Math.round(baseSkill.heal * (1 + targetStage * .35));
      if (baseSkill.critNext) skill.critNext = Math.min(.65, baseSkill.critNext + targetStage * .04);
      skill.evolutionStage = targetStage;
      skill.d = `${baseSkill.d}\nEvolución ${targetStage}/6: alcanza su forma ${suffix.toLowerCase()}.`;
      upgrades.push(`${previousName} → ${skill.n}`);
    }

    return upgrades;
  }

  function transformVanitas(formId) {
    const form = VANITAS_FORMS[formId];
    if (currentCharacter !== 'vanitas' || !form) return null;

    if (!activeTransformation) {
      skillsBeforeTransformation = activeSkills.map(skill => ({ ...skill }));
    }

    activeTransformation = formId;
    transformationTurns = form.duration;
    activeSkills = form.skills.map(skill => ({ ...skill }));

    const playerImage = getElementById('kimg');
    playerImage.onerror = () => {
      playerImage.onerror = null;
      playerImage.src = './sprites/bard.png';
    };
    playerImage.src = form.sprite;
    playerImage.alt = `Vanitas, ${form.name}`;
    return form;
  }

  function restoreVanitasForm() {
    if (!activeTransformation) return null;

    const form = VANITAS_FORMS[activeTransformation];
    const wasIsomorphic = activeTransformation === 'isomorphic';
    activeTransformation = null;
    transformationTurns = 0;
    isomorphicEchoDamage = 0;
    isomorphicRetrocausalChain = 0;
    isomorphicLastCell = null;
    isomorphicSingularityReady = false;
    activeSkills = skillsBeforeTransformation || createStarterSkills();
    skillsBeforeTransformation = null;

    const playerImage = getElementById('kimg');
    playerImage.onerror = null;
    playerImage.src = './sprites/bard.png';
    playerImage.alt = 'Vanitas, bardo';
    if (wasIsomorphic) hideIsomorphicCinematic();
    return form;
  }

  function advanceVanitasForm() {
    if (!activeTransformation) return null;

    transformationTurns--;
    return transformationTurns <= 0 ? restoreVanitasForm() : null;
  }

  // Las recompensas aplican sus cambios al estado al terminar un combate.
  const REWARDS = [
    {
      name: 'Poción',
      description: 'Cura 35% de vida (10% más para el Tirador).',
      apply: () => bag.pot++,
      partyEffect: { type: 'item', key: 'pot' },
    },
    {
      name: 'Superpoción',
      description: 'Cura 70% de vida (10% más para el Tirador).',
      apply: () => bag.sup++,
      partyEffect: { type: 'item', key: 'sup' },
    },
    {
      name: 'Éter',
      description: 'Recupera 10 MP.',
      apply: () => bag.eter++,
      partyEffect: { type: 'item', key: 'eter' },
    },
    {
      name: 'Pergamino Mágico',
      description: 'Contiene una habilidad aleatoria de tu personaje.',
      weight: SCROLL_REWARD_WEIGHT,
      apply: () => bag.scrolls++,
      partyEffect: { type: 'item', key: 'scrolls' },
    },
    {
      name: 'Espada afilada',
      description: '+5 de ataque.',
      apply: () => bonuses.attack += 5,
      partyEffect: { type: 'bonus', key: 'attack', amount: 5 },
    },
    {
      name: 'Armadura',
      description: '+6 de defensa.',
      apply: () => bonuses.def += 6,
      partyEffect: { type: 'bonus', key: 'def', amount: 6 },
    },
    {
      name: 'Corazón de acero',
      description: '+25 de vida máx.',
      apply: () => {
        bonuses.hp += 25;
        hp += 25;
      },
      partyEffect: { type: 'bonus', key: 'hp', amount: 25, hp: 25 },
    },
    {
      name: 'Pluma de fénix',
      description: 'Revives una vez al caer.',
      apply: () => bag.fen++,
      partyEffect: { type: 'item', key: 'fen' },
    },
    {
      name: 'Bomba de humo',
      description: 'Una salida limpia cuando la cosa se tuerce.',
      character: 'vanitas',
      apply: () => bag.smoke++,
    },
    {
      name: 'Trampa de cuerda',
      description: 'Deja sangrando al siguiente rival.',
      character: 'vanitas',
      apply: () => bag.trap++,
    },
    {
      name: 'Aceite de afilar',
      description: 'Mejora el arma desde la mochila.',
      apply: () => bag.bladeOil++,
      partyEffect: { type: 'item', key: 'bladeOil' },
    },
    {
      name: 'Tinta viva',
      description: 'Refuerza el Libro desde la mochila.',
      character: 'vanitas',
      apply: () => bag.bookInk++,
    },
    {
      name: 'Carta sangrienta',
      description: 'Aumenta un 3% la probabilidad de crítico de Varek.',
      character: 'varek',
      apply: () => bag.bloodLetter++,
    },
    {
      name: 'Balas de munición',
      description: 'Recarga el tambor del Tirador hasta seis balas.',
      character: 'shooter',
      apply: () => bag.ammoBox++,
    },
  ];

  const INVENTORY_ITEMS = [
    { id: 'pot', name: 'Poción', description: 'Recupera un 35% de la vida máxima.', category: 'consumable' },
    { id: 'sup', name: 'Superpoción', description: 'Recupera un 70% de la vida máxima.', category: 'consumable' },
    { id: 'eter', name: 'Éter', description: 'Recupera 10 puntos de maná.', category: 'consumable' },
    {
      id: 'smoke',
      name: 'Bomba de humo',
      description: 'Reduce el daño recibido durante el próximo turno.',
      category: 'consumable',
      character: 'vanitas',
    },
    {
      id: 'trap',
      name: 'Trampa de cuerda',
      description: 'Inflige sangrado al enemigo actual.',
      category: 'consumable',
      character: 'vanitas',
    },
    { id: 'bladeOil', name: 'Aceite de afilar', description: 'Aumenta el ataque base en 5.', category: 'upgrade' },
    {
      id: 'bookInk',
      name: 'Tinta viva',
      description: 'Aumenta un 10% el daño del Libro de Vanitas.',
      category: 'upgrade',
      character: 'vanitas',
    },
    {
      id: 'bloodLetter',
      name: 'Carta sangrienta',
      description: 'Aumenta un 3% la probabilidad de crítico de Varek.',
      category: 'upgrade',
      character: 'varek',
    },
    {
      id: 'ammoBox',
      name: 'Balas de munición',
      description: 'Recarga el tambor hasta seis balas. Usarla consume el turno.',
      category: 'consumable',
      character: 'shooter',
    },
    { id: 'scrolls', name: 'Pergamino', description: 'Aprende una habilidad de tu personaje.', category: 'consumable' },
    { id: 'fen', name: 'Pluma de fénix', description: 'Te devuelve una vez al combate si caes.', category: 'passive' },
  ];

  const isAvailableToCurrentCharacter = item =>
    !item.character || item.character === currentCharacter;
  const isInventoryItemAvailableToCharacter = (itemId, character) => INVENTORY_ITEMS.some(item =>
    item.id === itemId && (!item.character || item.character === character),
  );
  const canReceiveInventoryItem = itemId => isInventoryItemAvailableToCharacter(itemId, currentCharacter);

  let level, hp, mp, bag, bonuses, enemy, additionalEnemy, stun, shooterAmmo;
  let additionalEnemyActedThisTurn = false;
  let bossTurnCount = 0;
  let playerStatuses = [];
  let companion = null;
  let activeTransformation = null;
  let skillsBeforeTransformation = null;
  let transformationTurns = 0;
  let isomorphicFormUnlocked = false;
  let isomorphicFormUsed = false;
  let vanitasCalamityRoutePromptOpen = false;
  let isomorphicEchoDamage = 0;
  let isomorphicRetrocausalChain = 0;
  let isomorphicLastCell = null;
  let isomorphicSingularityReady = false;
  let corruption = 0;
  let nextCorruptionGain = 5;
  let frenzyTurns = 0;
  let vanitasPath = null;
  let vanitasPathRank = 0;
  let varekPath = null;
  let varekPathRank = 0;
  let solarisPath = null;
  let jeannePath = null;
  let best = 0;
  let parryHandler = null;
  let animationFrame;
  let parryAnimationToken = 0;
  let unlockedSkills = [];
  let lastParrySector = -1;
  let party = null;
  let partyInputEnabled = true;
  let partyRewardPromptOpen = false;
  let partyProgressionPromptOpen = false;
  let partyStateListener = null;
  let partyLiveStateListener = null;
  let partyActionListener = null;
  let applyingPartySnapshot = false;
  let combatSpriteRun = 0;
  try {
    best = Number(localStorage.getItem('kr')) || 0;
  } catch {}

  const saveBestScore = () => {
    try {
      localStorage.setItem('kr', best);
    } catch {}
  };

  const SAVE_DATA_FORMAT = 'rogueknight-save';
  const SAVE_DATA_VERSION = 8;
  const PARTY_WORLD_STATE_KEYS = [
    'level', 'enemy', 'additionalEnemy', 'stun', 'bossTurnCount', 'best', 'runTracker', 'companion',
  ];
  const SAVE_BAG_KEYS = ['pot', 'sup', 'eter', 'fen', 'scrolls', 'smoke', 'trap', 'bladeOil', 'bookInk', 'bloodLetter', 'ammoBox'];
  const SAVE_BONUS_KEYS = ['hp', 'attack', 'def', 'vamp', 'crit', 'mp', 'bookPower'];
  const SAVE_PLAYER_STATUS_IDS = ['frenzy', 'smoke', 'barrier', 'witch-barrier', 'invulnerable', 'crit-next', 'roulette-attack', 'gambler-luck', 'poison', 'bleed'];
  const SAVE_ENEMY_STATUS_IDS = ['poison', 'bleed', 'stun', 'sleep'];

  function requireSaveRecord(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`${label} no es válido.`);
    }
    return value;
  }

  function requireSaveNumber(value, label, minimum, maximum, integer = false) {
    if (!Number.isFinite(value) || value < minimum || value > maximum || (integer && !Number.isInteger(value))) {
      throw new Error(`${label} no es válido.`);
    }
    return value;
  }

  function getSaveSkillSources(characterId) {
    if (characterId === 'vanitas') {
      return {
        lines: VANITAS_SKILL_LINES,
        starters: VANITAS_STARTER_SKILLS,
        skills: [...VANITAS_SKILLS, ...Object.values(VANITAS_FORMS).flatMap(form => form.skills)],
      };
    }
    if (characterId === 'jeanne') {
      return { lines: JEANNE_SKILL_LINES, starters: JEANNE_STARTER_SKILLS, skills: JEANNE_SKILLS };
    }
    if (characterId === 'varek') {
      return { lines: VAREK_SKILL_LINES, starters: VAREK_STARTER_SKILLS, skills: [...VAREK_STARTER_SKILLS, ...VAREK_SKILLS] };
    }
    if (characterId === 'shooter') {
      return { lines: SHOOTER_SKILL_LINES, starters: SHOOTER_STARTER_SKILLS, skills: [...SHOOTER_STARTER_SKILLS, ...SHOOTER_SKILLS] };
    }
    return { lines: SOLARIS_SKILL_LINES, starters: SOLARIS_STARTER_SKILLS, skills: SOLARIS_SKILLS };
  }

  function restoreSaveSkill(savedSkill, characterId) {
    requireSaveRecord(savedSkill, 'Una habilidad guardada');
    const { lines, starters, skills } = getSaveSkillSources(characterId);

    if (Number.isInteger(savedSkill.line)) {
      const lineIndex = requireSaveNumber(savedSkill.line, 'Línea de habilidad', 0, 3, true);
      const tier = requireSaveNumber(savedSkill.tier, 'Nivel de habilidad', 0, characterId === 'varek' ? 10 : 3, true);
      const skill = lines[lineIndex]?.[tier];
      if (!skill) throw new Error('Una habilidad inicial no existe.');
      return { ...skill, line: lineIndex, tier, dt: starters[lineIndex].dt };
    }

    if (typeof savedSkill.id !== 'string') throw new Error('Una habilidad guardada no tiene identificador.');
    const skill = skills.find(candidate => candidate.id === savedSkill.id);
    if (!skill) throw new Error('El archivo contiene una habilidad que no pertenece a este personaje.');
    return { ...skill, ...(skill.evolves ? { evolutionStage: 0 } : {}) };
  }

  function restoreSaveSkillList(savedSkills, characterId, expectedLength) {
    if (!Array.isArray(savedSkills) || savedSkills.length !== expectedLength) {
      throw new Error('La lista de habilidades guardada no es válida.');
    }
    return savedSkills.map(skill => restoreSaveSkill(skill, characterId));
  }

  function restoreSavedEnemy(savedEnemy, savedLevel, version, label, allowDefeated = false) {
    requireSaveRecord(savedEnemy, label);
    const monster = Object.values(ZONES)
      .flatMap(zone => [...zone.m, ...zone.b])
      .find(candidate => candidate.n === savedEnemy.n);
    if (!monster || typeof savedEnemy.b !== 'boolean') throw new Error(`${label} no existe.`);
    if (savedEnemy.phaseTwo !== undefined && typeof savedEnemy.phaseTwo !== 'boolean') {
      throw new Error('La fase del enemigo guardada no es válida.');
    }

    const stageBoss = getStageBossByName(monster.n);
    const bossDefinition = stageBoss
      || (savedLevel === 100 && monster.n === 'Tarrasque' ? TARRASQUE_BOSS : null);
    if (!bossDefinition && savedEnemy.bossAttackSet != null) {
      throw new Error('El conjunto de ataques guardado no pertenece a este enemigo.');
    }
    const bossAttackSet = bossDefinition
      ? restoreStageBossAttackSet(bossDefinition, savedEnemy.bossAttackSet)
      : null;
    const monsterClass = stageBoss?.cl || MONSTER_CLASSES[monster.n] || 'Bestia';
    const savedMaximumHealth = requireSaveNumber(savedEnemy.mx, 'PV máximos del enemigo', 1, 1_000_000_000_000);
    const savedHealth = requireSaveNumber(
      savedEnemy.hp,
      'PV del enemigo',
      allowDefeated ? 0 : 1,
      savedMaximumHealth,
    );
    const savedAttack = requireSaveNumber(savedEnemy.attack, 'Ataque del enemigo', .1, 1_000_000_000_000);
    const currentStats = scaleStageBossStats(
      stageBoss,
      getEnemyCombatStats(savedLevel, savedEnemy.b, party?.players.length ?? 1),
    );
    const maximumHealth = version < 4 ? currentStats.mx : savedMaximumHealth;
    return {
      n: monster.n,
      e: monster.e,
      u: monster.u,
      b: savedEnemy.b,
      cl: monsterClass,
      affinities: {
        ...getMonsterAffinities(monster.n, monsterClass),
        ...(stageBoss?.stats.affinities || {}),
      },
      mx: maximumHealth,
      hp: version < 4
        ? Math.max(1, Math.round(savedHealth / savedMaximumHealth * maximumHealth))
        : savedHealth,
      attack: version < 4 ? currentStats.attack : savedAttack,
      statuses: restoreSaveStatuses(savedEnemy.statuses, SAVE_ENEMY_STATUS_IDS, 'Los estados del enemigo'),
      damageEvents: requireSaveNumber(savedEnemy.damageEvents ?? 0, 'Golpes recibidos', 0, 1_000_000, true),
      overkillDamage: requireSaveNumber(savedEnemy.overkillDamage ?? 0, 'Daño excedente del enemigo', 0, 1_000_000_000_000),
      phaseTwo: savedEnemy.phaseTwo === true,
      ...(bossAttackSet ? { bossAttackSet } : {}),
      defeatRecorded: false,
    };
  }

  function getCurrentSaveState() {
    return JSON.parse(JSON.stringify({
        currentCharacter,
        level,
        hp,
        mp,
        ammo: shooterAmmo,
        bag,
        bonuses,
        enemy,
        additionalEnemy,
        stun,
        playerStatuses,
        companion,
        activeTransformation,
        skillsBeforeTransformation,
        transformationTurns,
        isomorphicFormUnlocked,
        isomorphicFormUsed,
        isomorphicEchoDamage,
        isomorphicRetrocausalChain,
        isomorphicLastCell,
        corruption,
        nextCorruptionGain,
        frenzyTurns,
        vanitasPath,
        vanitasPathRank,
        varekPath,
        varekPathRank,
        solarisPath,
        jeannePath,
        best,
        unlockedSkills,
        activeSkills,
        lastParrySector,
        bossTurnCount,
        runTracker: RunTracker.snapshot(),
      }));
  }

  function createSaveData(state = getCurrentSaveState()) {
    return {
      format: SAVE_DATA_FORMAT,
      version: SAVE_DATA_VERSION,
      savedAt: new Date().toISOString(),
      state,
    };
  }

  function getSaveData() {
    if (!saveAvailable || !level || !enemy) {
      throw new Error('Espera a que el combate esté listo antes de guardar.');
    }

    return createSaveData();
  }

  function createPartySnapshot() {
    if (!party) throw new Error('No hay una partida cooperativa activa.');
    return JSON.parse(JSON.stringify({
      version: 1,
      players: party.players,
      activeIndex: party.activeIndex,
      finished: party.finished,
      defeated: party.defeated,
      world: party.world,
      members: party.members,
      rewardQueue: party.rewardQueue,
    }));
  }

  function createLivePartySnapshot() {
    const snapshot = createPartySnapshot();
    const activePlayer = party.players[party.activeIndex];
    const currentState = getCurrentSaveState();
    const memberState = { ...currentState };
    for (const key of PARTY_WORLD_STATE_KEYS) delete memberState[key];
    snapshot.members[activePlayer.id] = memberState;
    snapshot.world = Object.fromEntries(PARTY_WORLD_STATE_KEYS.map(key => [key, currentState[key]]));
    return JSON.parse(JSON.stringify(snapshot));
  }

  function setPartyStateListener(listener) {
    partyStateListener = typeof listener === 'function' ? listener : null;
  }

  function setPartyLiveStateListener(listener) {
    partyLiveStateListener = typeof listener === 'function' ? listener : null;
  }

  function setPartyActionListener(listener) {
    partyActionListener = typeof listener === 'function' ? listener : null;
  }

  function playPartyAction(action) {
    if (!party) return;
    if (action?.kind === 'card') {
      if (action.character !== 'varek') return;
      const animation = getVarekCardAnimation(action.suit, action.value);
      if (!animation) return;
      playAnimation(getElementById('kw'), 'lunge');
      void playCombatSpriteSequence(animation).catch(error => {
        console.error('Party card animation failed.', error);
      });
      return;
    }
    if (action?.kind === 'boss') {
      const bossDefinition = getStageBossByName(enemy.n)
        || (level === 100 && enemy.n === 'Tarrasque' ? TARRASQUE_BOSS : null);
      const phaseKey = enemy.phaseTwo ? 'phaseTwo' : 'phaseOne';
      const selectedAttackIds = enemy.bossAttackSet?.[phaseKey];
      const attackPool = enemy.phaseTwo && bossDefinition?.phaseTwo
        ? bossDefinition.phaseTwo.attacks
        : bossDefinition?.attacks;
      const attack = selectedAttackIds?.includes(action.name)
        ? attackPool?.find(candidate => candidate.id === action.name)
        : null;
      if (!attack) return;
      const playback = (async () => {
        await typeBossMessage(localizeStageBossText(attack.line, getDialogueSettings().language), 500);
        await playBossAttackSprite(attack);
      })();
      void playback.catch(error => {
        console.error('Party boss animation failed.', error);
      });
      return;
    }
    if (action?.kind !== 'skill') return;
    const skill = action.character === 'varek'
      ? [...VAREK_SKILLS, ...VAREK_SKILL_LINES.flat()].find(candidate => candidate.n === action.name)
      : activeSkills.find(candidate => candidate.n === action.name);
    playAnimation(getElementById('kw'), 'lunge');
    if (skill) {
      const playback = playCombatEffect(skill, action.character);
      if (playback instanceof Promise) {
        void playback.catch(error => {
          console.error('Party skill animation failed.', error);
        });
      }
    }
  }

  function setPartyInputEnabled(enabled, waitingMessage = null) {
    partyInputEnabled = Boolean(enabled) && !party?.finished;
    const actionDock = document.querySelector('.coop-action-dock');
    const turnStatus = getElementById('coop-action-turn-status');
    const activePlayer = party?.players[party.activeIndex];
    actionDock.classList.toggle('is-turn-locked', Boolean(party) && !partyInputEnabled);
    turnStatus.hidden = !party || partyInputEnabled || !activePlayer;
    turnStatus.textContent = !activePlayer ? ''
      : waitingMessage || `Turno de ${activePlayer.name}...`;
    getElementById('ps').classList.toggle('is-party-turn', Boolean(party) && partyInputEnabled);
    getElementById('bagb').disabled = !partyInputEnabled || !saveAvailable;
    for (const button of getElementById('grid').querySelectorAll('button')) {
      button.disabled = button.dataset.actionDisabled === 'true' || !partyInputEnabled;
    }
    getElementById('enemy-target-secondary').disabled = !partyInputEnabled;
  }

  function mergePartyState(memberState, worldState) {
    return { ...memberState, ...worldState };
  }

  async function startParty(players) {
    if (!Array.isArray(players) || players.length < 2 || players.length > 4) {
      throw new Error('La partida cooperativa necesita entre 2 y 4 jugadores.');
    }
    const playerIds = new Set();
    const characters = new Set();
    for (const player of players) {
      if (!player?.id || playerIds.has(player.id)
        || !['solaris', 'jeanne', 'vanitas', 'varek', 'shooter'].includes(player.character)
        || characters.has(player.character)) {
        throw new Error('La lista de jugadores o personajes no es válida.');
      }
      playerIds.add(player.id);
      characters.add(player.character);
    }

    party = null;
    const saves = [];
    for (const player of players) {
      await start(player.character);
      saves.push(getCurrentSaveState());
    }

    const firstState = saves[0];
    const world = Object.fromEntries(PARTY_WORLD_STATE_KEYS.map(key => [key, firstState[key]]));
    const members = Object.fromEntries(Object.entries(mapPartyMemberStates(players, saves)).map(([id, state]) => {
      const memberState = { ...state };
      for (const key of PARTY_WORLD_STATE_KEYS) delete memberState[key];
      return [id, memberState];
    }));
    party = {
      players: players.map(({ id, name, character }) => ({ id, name, character })),
      activeIndex: 0,
      finished: false,
      defeated: false,
      world,
      members,
      rewardQueue: null,
    };
    party.world.enemy = scalePartyEnemyStats(party.world.enemy, players.length);
    party.world.additionalEnemy = scalePartyEnemyStats(party.world.additionalEnemy, players.length);
    loadSaveData(createSaveData(mergePartyState(members[players[0].id], world)));
    setPartyInputEnabled(true);
    return createPartySnapshot();
  }

  function loadPartySnapshot(snapshot) {
    if (!snapshot || snapshot.version !== 1 || !Array.isArray(snapshot.players)
      || snapshot.players.length < 2 || snapshot.players.length > 4
      || !Number.isInteger(snapshot.activeIndex) || snapshot.activeIndex < 0
      || snapshot.activeIndex >= snapshot.players.length
      || (snapshot.finished !== undefined && typeof snapshot.finished !== 'boolean')
      || (snapshot.defeated !== undefined && typeof snapshot.defeated !== 'boolean')
      || (snapshot.defeated === true && snapshot.finished !== true)
      || !snapshot.world || typeof snapshot.world !== 'object'
      || !snapshot.members || typeof snapshot.members !== 'object') {
      throw new Error('El estado de la partida cooperativa no es válido.');
    }

    const memberIds = new Set();
    const characters = new Set();
    for (const player of snapshot.players) {
      if (!player?.id || memberIds.has(player.id)
        || !['solaris', 'jeanne', 'vanitas', 'varek', 'shooter'].includes(player.character)
        || characters.has(player.character)
        || !snapshot.members[player.id] || typeof snapshot.members[player.id] !== 'object') {
        throw new Error('La lista de jugadores cooperativos no es válida.');
      }
      memberIds.add(player.id);
      characters.add(player.character);
    }

    const rewardQueue = snapshot.rewardQueue ?? null;
    if (rewardQueue !== null
      && (!rewardQueue || typeof rewardQueue !== 'object' || Array.isArray(rewardQueue)
        || !Array.isArray(rewardQueue.remainingPlayerIds)
        || typeof rewardQueue.isBoss !== 'boolean'
        || rewardQueue.remainingPlayerIds.length > snapshot.players.length
        || rewardQueue.remainingPlayerIds.some(id => !memberIds.has(id))
        || new Set(rewardQueue.remainingPlayerIds).size !== rewardQueue.remainingPlayerIds.length
        || (rewardQueue.lootDrop !== null
          && (!rewardQueue.lootDrop || typeof rewardQueue.lootDrop !== 'object'
            || typeof rewardQueue.lootDrop.name !== 'string'
            || typeof rewardQueue.lootDrop.description !== 'string')))) {
      throw new Error('La cola de recompensas cooperativas no es válida.');
    }

    const memberStates = Object.fromEntries(
      Object.entries(mapPartyMemberStates(snapshot.players, Object.values(snapshot.members)))
        .map(([id, state]) => [id, { ...state }]),
    );
    const world = JSON.parse(JSON.stringify(snapshot.world));
    if (!Object.hasOwn(world, 'companion')) {
      const vanitasPlayer = snapshot.players.find(player => player.character === 'vanitas');
      world.companion = vanitasPlayer ? memberStates[vanitasPlayer.id].companion ?? null : null;
    }
    for (const memberState of Object.values(memberStates)) delete memberState.companion;
    const activePlayer = snapshot.players[snapshot.activeIndex];
    const nextParty = {
      players: snapshot.players.map(({ id, name, character }) => ({ id, name, character })),
      activeIndex: snapshot.activeIndex,
      finished: snapshot.finished === true,
      defeated: snapshot.defeated === true,
      world,
      members: JSON.parse(JSON.stringify(memberStates)),
      rewardQueue: rewardQueue ? JSON.parse(JSON.stringify(rewardQueue)) : null,
    };
    const previousParty = party;
    party = nextParty;
    try {
      applyingPartySnapshot = true;
      loadSaveData(createSaveData(mergePartyState(
        nextParty.members[activePlayer.id],
        nextParty.world,
      )), {
        allowDefeatedEnemy: canRestoreDefeatedPartyEnemy(
          nextParty.world.enemy,
          nextParty.rewardQueue,
          nextParty.finished,
        ),
      });
      setPartyInputEnabled(partyInputEnabled);
      if (nextParty.finished) showPartyVictory();
    } catch (error) {
      party = previousParty;
      throw error;
    } finally {
      applyingPartySnapshot = false;
    }
    return createPartySnapshot();
  }

  async function advancePartyTurn() {
    if (!party) {
      showCombatActions();
      return;
    }

    setPartyInputEnabled(false);
    const completedPlayer = party.players[party.activeIndex];
    const currentState = getCurrentSaveState();
    party.members[completedPlayer.id] = { ...currentState };
    for (const key of PARTY_WORLD_STATE_KEYS) delete party.members[completedPlayer.id][key];
    party.world = Object.fromEntries(PARTY_WORLD_STATE_KEYS.map(key => [key, currentState[key]]));
    party.activeIndex = (party.activeIndex + 1) % party.players.length;

    const nextPlayer = party.players[party.activeIndex];
    loadSaveData(createSaveData(mergePartyState(party.members[nextPlayer.id], party.world)), {
      allowDefeatedEnemy: canRestoreDefeatedPartyEnemy(
        party.world.enemy,
        party.rewardQueue,
        party.finished,
      ),
    });
    setPartyInputEnabled(partyInputEnabled);
    if (party.finished) showPartyVictory();
    await partyStateListener?.(createPartySnapshot(), completedPlayer.id);
  }

  function forEachOtherPartyMemberState(callback) {
    if (!party) return;
    const activePlayerId = party.players[party.activeIndex].id;
    for (const player of party.players) {
      if (player.id === activePlayerId) continue;
      const memberState = party.members[player.id];
      if (!memberState) throw new Error(`Falta el estado de ${player.name} en la partida cooperativa.`);
      callback(memberState, player);
    }
  }

  function getPartyMemberMaxHealth(memberState, character, memberLevel = level) {
    const baseStats = CHARACTER_BASE_STATS[character];
    if (!baseStats) throw new Error('El personaje de un compañero no es válido.');
    return baseStats.hp + 4 * (memberLevel - 1) + (memberState.bonuses.hp || 0);
  }

  function recoverOtherPartyMembersAfterBoss(memberLevel = level) {
    forEachOtherPartyMemberState((memberState, player) => {
      const baseStats = CHARACTER_BASE_STATS[player.character];
      restorePartyMemberAfterBoss(
        memberState,
        getPartyMemberMaxHealth(memberState, player.character, memberLevel),
        baseStats.mp + (memberState.bonuses.mp || 0),
      );
    });
  }

  function shareVarekCardEffect(effect) {
    forEachOtherPartyMemberState((memberState, player) => {
      applyPartyDeckCardEffect(memberState, {
        ...effect,
        maxHealth: effect.type === 'heal'
          ? getPartyMemberMaxHealth(memberState, player.character)
          : effect.maxHealth,
      });
    });
  }

  function applyBossLootToOtherPartyMembers(itemId) {
    forEachOtherPartyMemberState(memberState => {
      memberState.bag[itemId] = (memberState.bag[itemId] || 0) + 1;
    });
  }

  function givePartyBossScroll() {
    bag.scrolls = (bag.scrolls || 0) + 1;
    forEachOtherPartyMemberState(memberState => {
      memberState.bag.scrolls = (memberState.bag.scrolls || 0) + 1;
    });
  }

  function showPartyVictory() {
    setCombatMessage(party?.defeated
      ? 'El equipo ha caído.\nPartida cooperativa terminada.'
      : '¡El equipo ha derrotado al Tarrasque!\nPartida cooperativa completada.');
    renderActionMenu([]);
    setPartyInputEnabled(false);
  }

  function loadSaveData(saveData, { allowDefeatedEnemy = false } = {}) {
    requireSaveRecord(saveData, 'El archivo');
    if (saveData.format !== SAVE_DATA_FORMAT || ![1, 2, 3, 4, 5, 6, 7, SAVE_DATA_VERSION].includes(saveData.version)) {
      throw new Error('El archivo no es una partida compatible de RogueKnight.');
    }

    const savedState = requireSaveRecord(saveData.state, 'La partida');
    const characterId = savedState.currentCharacter;
    if (!['solaris', 'vanitas', 'jeanne', 'varek', 'shooter'].includes(characterId)) {
      throw new Error('El personaje guardado no existe.');
    }

    const savedLevel = requireSaveNumber(savedState.level, 'Ronda', 1, 100, true);
    const savedBonuses = requireSaveRecord(savedState.bonuses, 'Las mejoras');
    const restoredBonuses = Object.fromEntries(SAVE_BONUS_KEYS.map(key => [
      key,
      requireSaveNumber(savedBonuses[key], 'Una mejora', 0, 100000),
    ]));
    if (saveData.version === 1 && characterId === 'solaris') {
      restoredBonuses.hp = Math.max(0, restoredBonuses.hp - 20);
      restoredBonuses.def = Math.max(0, restoredBonuses.def - 10);
    }
    const maximumHealth = CHARACTER_BASE_STATS[characterId].hp + 4 * (savedLevel - 1) + restoredBonuses.hp;
    const maximumMana = CHARACTER_BASE_STATS[characterId].mp + restoredBonuses.mp;
    const restoredHealth = requireSaveNumber(savedState.hp, 'PV', 1, maximumHealth);
    const restoredMana = requireSaveNumber(savedState.mp, 'MP', 0, maximumMana);

    const savedBag = requireSaveRecord(savedState.bag, 'La mochila');
    const restoredBag = Object.fromEntries(SAVE_BAG_KEYS.map(key => [
      key,
      requireSaveNumber(savedBag[key] ?? (key === 'bloodLetter' || key === 'ammoBox' ? 0 : undefined), 'Un objeto de la mochila', 0, 100000, true),
    ]));
    const restoredAmmo = requireSaveNumber(
      savedState.ammo ?? (characterId === 'shooter' ? 6 : 0),
      'Balas del tambor',
      0,
      6,
      true,
    );
    if (characterId !== 'shooter' && (restoredAmmo > 0 || restoredBag.ammoBox > 0)) {
      throw new Error('La munición guardada no pertenece a este personaje.');
    }

    const restoredEnemy = restoreSavedEnemy(
      savedState.enemy,
      savedLevel,
      saveData.version,
      'El enemigo',
      allowDefeatedEnemy,
    );
    const restoredAdditionalEnemy = savedState.additionalEnemy == null
      ? null
      : restoreSavedEnemy(savedState.additionalEnemy, savedLevel, saveData.version, 'El segundo enemigo');
    if (restoredAdditionalEnemy
      && (saveData.version < 5
        || restoredAdditionalEnemy.b
        || restoredAdditionalEnemy.n === restoredEnemy.n
        || savedLevel % 10 === 0)) {
      throw new Error('El segundo enemigo guardado no es válido.');
    }

    const restoredStun = requireSaveNumber(savedState.stun, 'Aturdimiento', 0, 1, true);
    const restoredPlayerStatuses = restoreSaveStatuses(
      savedState.playerStatuses,
      SAVE_PLAYER_STATUS_IDS,
      'Los estados del jugador',
    );
    const restoredCompanion = savedState.companion === null
      ? null
      : (() => {
        const savedCompanion = requireSaveRecord(savedState.companion, 'El aliado');
        const companionMonster = Object.values(ZONES)
          .flatMap(zone => [...zone.m, ...zone.b])
          .find(candidate => candidate.n === savedCompanion.name);
        const partyHasVanitas = party?.players.some(player => player.character === 'vanitas');
        if (!companionMonster || (characterId !== 'vanitas' && !partyHasVanitas)) {
          throw new Error('El aliado guardado no es válido.');
        }
        const maximumCompanionHealth = requireSaveNumber(savedCompanion.mx, 'PV máximos del aliado', 1, 1_000_000_000_000);
        return {
          name: companionMonster.n,
          sprite: MONSTER_SPRITES[companionMonster.n] || '',
          hp: requireSaveNumber(savedCompanion.hp, 'PV del aliado', 1, maximumCompanionHealth),
          mx: maximumCompanionHealth,
          damage: requireSaveNumber(savedCompanion.damage, 'Daño del aliado', 1, 100000),
        };
      })();

    const restoredTransformation = savedState.activeTransformation;
    if (restoredTransformation !== null
      && (characterId !== 'vanitas' || !Object.hasOwn(VANITAS_FORMS, restoredTransformation))) {
      throw new Error('La transformación guardada no existe.');
    }
    const restoredTransformationTurns = requireSaveNumber(
      savedState.transformationTurns,
      'Turnos de transformación',
      0,
      100,
      true,
    );
    if ((restoredTransformation === null) !== (restoredTransformationTurns === 0)) {
      throw new Error('La duración de la transformación no es válida.');
    }
    const restoredIsomorphicFormUsed = savedState.isomorphicFormUsed ?? false;
    const restoredIsomorphicFormUnlocked = savedState.isomorphicFormUnlocked
      ?? (characterId === 'vanitas'
        && savedLevel >= VANITAS_FORMS.isomorphic.unlockLevel
        && (!party || restoredIsomorphicFormUsed));
    const restoredIsomorphicEchoDamage = requireSaveNumber(
      savedState.isomorphicEchoDamage ?? 0,
      'Daño de réplica temporal',
      0,
      1_000_000_000_000,
      true,
    );
    const restoredIsomorphicRetrocausalChain = requireSaveNumber(
      savedState.isomorphicRetrocausalChain ?? 0,
      'Cadena retrocausal',
      0,
      3,
      true,
    );
    const restoredIsomorphicLastCell = savedState.isomorphicLastCell ?? null;
    if (typeof restoredIsomorphicFormUsed !== 'boolean'
      || typeof restoredIsomorphicFormUnlocked !== 'boolean'
      || (characterId !== 'vanitas'
        && (restoredIsomorphicFormUnlocked || restoredIsomorphicFormUsed || restoredIsomorphicEchoDamage
          || restoredIsomorphicRetrocausalChain || restoredIsomorphicLastCell))
      || (restoredIsomorphicFormUnlocked && savedLevel < VANITAS_FORMS.isomorphic.unlockLevel)
      || (restoredIsomorphicFormUsed && savedLevel < VANITAS_FORMS.isomorphic.unlockLevel)
      || (restoredIsomorphicFormUsed && !restoredIsomorphicFormUnlocked)
      || (restoredTransformation === 'isomorphic' && !restoredIsomorphicFormUsed)
      || (restoredTransformation === 'isomorphic' && !restoredIsomorphicFormUnlocked)
      || (restoredIsomorphicLastCell !== null
        && !VANITAS_FORMS.isomorphic.skills.some(skill => skill.isomorphicCell === restoredIsomorphicLastCell))) {
      throw new Error('El estado de la Forma Isomorfa no es válido.');
    }

    const restoredActiveSkills = restoreSaveSkillList(
      savedState.activeSkills,
      characterId,
      restoredTransformation === 'isomorphic' ? 8 : 4,
    );
    const restoredUnlockedSkills = restoreSaveSkillList(
      savedState.unlockedSkills,
      characterId,
      savedState.unlockedSkills?.length,
    );
    if (restoredUnlockedSkills.length > 100) throw new Error('La partida contiene demasiadas habilidades.');

    let restoredSkillsBeforeTransformation = null;
    if (restoredTransformation !== null) {
      restoredSkillsBeforeTransformation = restoreSaveSkillList(savedState.skillsBeforeTransformation, characterId, 4);
      const formSkillIds = new Set(VANITAS_FORMS[restoredTransformation].skills.map(skill => skill.id));
      if (restoredActiveSkills.some(skill => !formSkillIds.has(skill.id))) {
        throw new Error('Las habilidades de la transformación no son válidas.');
      }
    } else if (savedState.skillsBeforeTransformation !== null) {
      throw new Error('La partida contiene una forma anterior inesperada.');
    }

    const restoredCorruption = requireSaveNumber(savedState.corruption, 'Corrupción', 0, 100);
    const restoredFrenzyTurns = requireSaveNumber(savedState.frenzyTurns, 'Turnos de frenesí', 0, 3, true);
    const restoredBossTurnCount = requireSaveNumber(savedState.bossTurnCount ?? 0, 'Turnos del jefe', 0, 100000, true);
    const restoredLastParrySector = requireSaveNumber(savedState.lastParrySector, 'Última posición de parry', -1, 3, true);
    const restoredNextCorruptionGain = requireSaveNumber(savedState.nextCorruptionGain, 'Próxima corrupción', 1, 100000);
    const restoredVanitasPath = savedState.vanitasPath;
    if (restoredVanitasPath !== null && !['blessing', 'curse'].includes(restoredVanitasPath)) {
      throw new Error('La ruta del Libro no es válida.');
    }
    const restoredVanitasPathRank = requireSaveNumber(savedState.vanitasPathRank, 'Rango de ruta', 0, 4, true);
    if (characterId !== 'vanitas'
      && (restoredCorruption || restoredFrenzyTurns || restoredVanitasPath || restoredVanitasPathRank)) {
      throw new Error('El archivo contiene estados exclusivos de Vanitas en otro personaje.');
    }
    const restoredVarekPath = savedState.varekPath ?? null;
    if (restoredVarekPath !== null && !['ludopata', 'baskerville'].includes(restoredVarekPath)) {
      throw new Error('La ruta de Varek no es válida.');
    }
    const restoredVarekPathRank = requireSaveNumber(savedState.varekPathRank ?? 0, 'Rango de ruta de Varek', 0, 4, true);
    if (characterId !== 'varek' && (restoredVarekPath || restoredVarekPathRank)) {
      throw new Error('El archivo contiene estados exclusivos de Varek en otro personaje.');
    }
    const restoredSolarisPath = savedState.solarisPath ?? null;
    if (restoredSolarisPath !== null && !['crusader', 'warden'].includes(restoredSolarisPath)) {
      throw new Error('La ruta del Caballero no es válida.');
    }
    const restoredJeannePath = savedState.jeannePath ?? null;
    if (restoredJeannePath !== null && !['tower', 'star'].includes(restoredJeannePath)) {
      throw new Error('La ruta de la Bruja no es válida.');
    }
    if ((characterId !== 'solaris' && restoredSolarisPath)
      || (characterId !== 'jeanne' && restoredJeannePath)) {
      throw new Error('La partida contiene una ruta de otro personaje.');
    }
    if ((restoredVarekPath === null) !== (restoredVarekPathRank === 0)
      || (characterId === 'varek' && [...restoredActiveSkills, ...restoredUnlockedSkills]
        .some(skill => skill.route && skill.route !== restoredVarekPath))) {
      throw new Error('Las habilidades guardadas no coinciden con la ruta de Varek.');
    }
    if ((characterId === 'solaris' && [...restoredActiveSkills, ...restoredUnlockedSkills]
      .some(skill => skill.route && skill.route !== restoredSolarisPath))
      || (characterId === 'jeanne' && [...restoredActiveSkills, ...restoredUnlockedSkills]
        .some(skill => skill.route && skill.route !== restoredJeannePath))) {
      throw new Error('Las habilidades guardadas no coinciden con la ruta del personaje.');
    }

    if (savedState.runTracker !== undefined) RunTracker.restore(savedState.runTracker);
    else RunTracker.reset();

    currentCharacter = characterId;
    level = savedLevel;
    hp = restoredHealth;
    mp = restoredMana;
    shooterAmmo = restoredAmmo;
    bag = restoredBag;
    bonuses = restoredBonuses;
    enemy = restoredEnemy;
    additionalEnemy = restoredAdditionalEnemy;
    additionalEnemyActedThisTurn = false;
    stun = restoredStun;
    playerStatuses = restoredPlayerStatuses;
    companion = restoredCompanion;
    activeTransformation = restoredTransformation;
    skillsBeforeTransformation = restoredSkillsBeforeTransformation;
    transformationTurns = restoredTransformationTurns;
    isomorphicFormUnlocked = restoredIsomorphicFormUnlocked;
    isomorphicFormUsed = restoredIsomorphicFormUsed;
    isomorphicEchoDamage = restoredIsomorphicEchoDamage;
    isomorphicRetrocausalChain = restoredIsomorphicRetrocausalChain;
    isomorphicLastCell = restoredIsomorphicLastCell;
    isomorphicSingularityReady = false;
    if (activeTransformation === 'isomorphic') {
      const playerImage = getElementById('kimg');
      playerImage.onerror = () => {
        playerImage.onerror = null;
        playerImage.src = './sprites/bard.png';
      };
      playerImage.src = VANITAS_FORMS.isomorphic.sprite;
      playerImage.alt = `Vanitas, ${VANITAS_FORMS.isomorphic.name}`;
      startIsomorphicIdle();
    } else hideIsomorphicCinematic();
    corruption = restoredCorruption;
    frenzyTurns = restoredFrenzyTurns;
    nextCorruptionGain = restoredNextCorruptionGain;
    vanitasPath = restoredVanitasPath;
    vanitasPathRank = restoredVanitasPathRank;
    varekPath = restoredVarekPath;
    varekPathRank = restoredVarekPathRank;
    solarisPath = restoredSolarisPath;
    jeannePath = restoredJeannePath;
    best = Math.max(requireSaveNumber(savedState.best, 'Mejor ronda', 0, 100, true), best);
    unlockedSkills = restoredUnlockedSkills;
    activeSkills = restoredActiveSkills;
    lastParrySector = restoredLastParrySector;
    bossTurnCount = restoredBossTurnCount;
    let bossCounterMessage = '';
    if (level === 100 && enemy.b) {
      const counterBuild = applyBossCounterBuild();
      if (hasBossCounterEffects(counterBuild)) bossCounterMessage = describeBossCounterBuild(counterBuild);
    }
    parryHandler = null;
    cancelAnimationFrame(animationFrame);

    const playerImage = getElementById('kimg');
    const activeForm = activeTransformation ? VANITAS_FORMS[activeTransformation] : null;
    playerImage.src = activeForm?.sprite || (currentCharacter === 'vanitas'
      ? './sprites/bard.png'
      : currentCharacter === 'jeanne' ? './sprites/witch.png'
        : currentCharacter === 'varek' ? './sprites/gambler.png'
          : currentCharacter === 'shooter' ? './sprites/shooterback.png' : './sprites/knight.png');
    playerImage.alt = activeForm
      ? `Vanitas, ${activeForm.name}`
      : currentCharacter === 'vanitas' ? 'Vanitas, bardo'
        : currentCharacter === 'jeanne' ? 'Jeanne, bruja'
          : currentCharacter === 'varek' ? 'Varek, Gambler'
            : currentCharacter === 'shooter' ? 'Durzum, tirador' : 'Solaris, caballero';
    getElementById('kw').classList.toggle('vanitas-player', currentCharacter === 'vanitas');
    getElementById('kw').classList.toggle('witch-player', currentCharacter === 'jeanne');
    getElementById('kw').classList.toggle('gambler-player', currentCharacter === 'varek');
    getElementById('kw').classList.toggle('shooter-player', currentCharacter === 'shooter');
    getElementById('kw').classList.remove('faint');
    getElementById('en').classList.remove('faint');

    if (currentCharacter === 'jeanne') evolveJeanneSkills();
    renderEnemy();
    updateZone();
    renderInterface();
    saveBestScore();
    lockCombatControls();
    showCombatActions();
    if (bossCounterMessage) setCombatMessage(bossCounterMessage, true);
    return currentCharacter;
  }

  const CHARACTER_BASE_STATS = {
    solaris: { hp: 80, mp: 20, physicalAttack: 30, magicAttack: 5, defense: 25, crit: 3 },
    jeanne: { hp: 30, mp: 70, physicalAttack: 5, magicAttack: 30, defense: 5, crit: 8 },
    vanitas: { hp: 60, mp: 36, physicalAttack: 15, magicAttack: 15, defense: 8, crit: 16 },
    varek: { hp: 75, mp: 25, physicalAttack: 22, magicAttack: 8, defense: 20, crit: 10 },
    shooter: { hp: 65, mp: 30, physicalAttack: 23, magicAttack: 13, defense: 15, crit: 6 },
  };

  function getCharacterBaseStats() {
    return CHARACTER_BASE_STATS[currentCharacter];
  }

  function getMaxHealth() {
    return getCharacterBaseStats().hp + 4 * (level - 1) + bonuses.hp;
  }

  function getMaxMana() {
    return getCharacterBaseStats().mp + bonuses.mp;
  }

  function getItemHealingRate(itemId) {
    const baseHealing = itemId === 'pot' ? .35 : .7;
    const blessingBonus = currentCharacter === 'vanitas' && vanitasPath === 'blessing'
      ? vanitasPathRank * .1
      : 0;
    const shooterBonus = currentCharacter === 'shooter' ? 1.1 : 1;
    return Math.min(1, (baseHealing + blessingBonus) * shooterBonus);
  }

  function getInventoryItemDescription(item) {
    return currentCharacter === 'shooter' && (item.id === 'pot' || item.id === 'sup')
      ? `${item.description} El Tirador recibe un 10% más de curación.`
      : item.description;
  }

  function getPhysicalAttack() {
    const temporaryAttack = findStatusEffect(playerStatuses, 'roulette-attack')?.bonus || 0;
    const routeAttack = currentCharacter === 'varek' && varekPath === 'baskerville' ? varekPathRank * 2 : 0;
    const attack = getCharacterBaseStats().physicalAttack + 0.7 * (level - 1) + bonuses.attack + temporaryAttack + routeAttack;
    const increasedAttack = currentCharacter === 'solaris' && solarisPath === 'crusader' ? attack * 1.1 : attack;
    return Math.max(1, Math.round(increasedAttack - (enemy?.counterBuild?.playerAttackPenalty || 0)));
  }

  function getMagicAttack() {
    const attack = getCharacterBaseStats().magicAttack + 0.7 * (level - 1);
    const increasedAttack = currentCharacter === 'jeanne' && jeannePath === 'tower' ? attack * 1.1 : attack;
    return Math.max(1, Math.round(increasedAttack - (enemy?.counterBuild?.playerAttackPenalty || 0)));
  }

  function getSkillAttackPower(skill) {
    return skill.t === 'fis' ? getPhysicalAttack() : getMagicAttack();
  }

  function getSkillProgressionMultiplier(skill) {
    if (currentCharacter !== 'varek' || !skill.starter) return 1;
    return getVarekStarterDamageMultiplier(level);
  }

  function getDefense() {
    const defense = getCharacterBaseStats().defense + bonuses.def;
    return Math.round(currentCharacter === 'solaris' && solarisPath === 'warden' ? defense * 1.1 : defense);
  }

  function getCriticalChancePercent() {
    return getCharacterBaseStats().crit + bonuses.crit;
  }

  function getShooterAimBonusPercent() {
    return currentCharacter === 'shooter' ? getShooterAimBonusForLevel(level) : 0;
  }

  function getShotDamageMultiplier(skill) {
    return currentCharacter === 'shooter' && skill.isShot
      ? 1 + getShooterAimBonusPercent() / 100
      : 1;
  }

  function getSkillCriticalChancePercent(skill) {
    return getCriticalChancePercent() + (skill.isShot ? getShooterAimBonusPercent() : 0);
  }

  function getJeanneManaRegen() {
    return 3 + Math.floor(level / 10);
  }

  function getBookDamageMultiplier() {
    return 1.35 + (bonuses.bookPower || 0) / 100;
  }

  function getStatusDamageMultiplier() {
    if (currentCharacter === 'vanitas') return 1.5;
    if (currentCharacter === 'jeanne' && jeannePath === 'star') return 1.1;
    return currentCharacter === 'varek' && varekPath === 'baskerville' ? 1 + varekPathRank * .1 : 1;
  }

  function getSkillDamageTypes(skill) {
    const damageTypes = skill.damageTypes || String(skill.dt).split(' + ');
    if (currentCharacter === 'solaris' && solarisPath === 'crusader' && skill.t !== 'sup') {
      return [...new Set([...damageTypes, 'Sagrado'])];
    }
    return damageTypes;
  }

  function getSkillAffinityMultiplier(skill) {
    const damageTypes = getSkillDamageTypes(skill);
    return damageTypes.reduce((total, type) => total + getAffinityMultiplier(enemy, type), 0) / damageTypes.length;
  }

  function getZoneIndex() {
    return Math.min(9, Math.floor((level - 1) / 10));
  }

  function setCombatMessage(message, corrupted = false) {
    const log = getElementById('log');
    log.textContent = message;
    log.classList.toggle('is-corrupted', corrupted);
  }

  function recordPlayerRecovery(item = false) {
    RunTracker.recordRecovery({ item, hpPercent: 100 * hp / getMaxHealth() });
  }

  function restoreHealth(amount) {
    const reduction = enemy?.counterBuild?.healingReduction || 0;
    const reducedAmount = Math.round(Math.max(0, amount) * (1 - reduction));
    const restored = Math.min(Math.max(0, getMaxHealth() - hp), reducedAmount);
    hp += restored;
    return restored;
  }

  function getBossTaunt() {
    const profile = RunTracker.getProfile();
    if (profile.mostUsedSkill?.uses >= 3) {
      return `¿De verdad crees que ${profile.mostUsedSkill.name} funcionará aquí después de usarla ${profile.mostUsedSkill.uses} veces?`;
    }
    if (profile.recoveryItems >= 3 && profile.commonHealingThreshold) {
      return `Siempre te curas cuando bajas del ${profile.commonHealingThreshold.percent}%. Qué predecible.`;
    }
    if (profile.dominantElement) {
      return `He contado cada punto de daño de ${profile.dominantElement.type}. Ya no tienes secretos.`;
    }
    return `He observado tus ${profile.oneHitKills} ejecuciones y ${profile.totalOverkill} puntos de daño excedente.`;
  }

  function stealPlayerBuff(power) {
    const counterBuild = enemy?.counterBuild;
    if (!counterBuild?.stealBuffs) return false;
    const stolenPower = getStolenBuffPower(power);
    const removableBuffs = new Set([
      'roulette-attack',
      'crit-next',
      'gambler-luck',
      'barrier',
      'invulnerable',
      'frenzy',
    ]);
    playerStatuses = playerStatuses.filter(status => !removableBuffs.has(status.id));
    if (frenzyTurns > 0) {
      frenzyTurns = 0;
      corruption = 0;
      nextCorruptionGain = 5;
    }
    if (activeTransformation) {
      restoreVanitasForm();
      activeTransformation = null;
      transformationTurns = 0;
    }
    enemy.attack += stolenPower;
    counterBuild.playerAttackPenalty += stolenPower;
    counterBuild.playerDamageTakenMultiplier = Math.min(
      1.75,
      counterBuild.playerDamageTakenMultiplier + .15,
    );
    return true;
  }

  async function activateBossPhaseTwo() {
    const counterBuild = enemy?.counterBuild;
    const isFinalBoss = level === 100 && enemy?.n === 'Tarrasque';
    const stageBoss = getStageBossByName(enemy?.n);
    const hasSecondPhase = isFinalBoss || Boolean(stageBoss?.phaseTwo);
    if (!enemy?.b || !shouldStartBossSecondPhase({
      hasSecondPhase,
      phaseTwo: enemy.phaseTwo,
      health: enemy.hp,
    })) return false;

    if (counterBuild) counterBuild.phaseTwo = true;
    enemy.phaseTwo = true;
    enemy.hp = enemy.mx;
    enemy.statuses = [];
    stun = 0;
    const scene = document.querySelector('.scene');
    scene.classList.remove('phase-awakening');
    playAnimation(scene, 'phase-awakening');
    renderEnemy();
    renderInterface();
    const enemyElement = getElementById('en');
    const awakeningFxSprite = stageBoss?.phaseTwo?.awakeningFxSprite
      || (isFinalBoss ? TARRASQUE_BOSS.awakeningFxSprite : null);
    if (awakeningFxSprite) getElementById('boss-attack-effect').dataset.attack = 'awakening';
    const awakeningFx = awakeningFxSprite
      ? playBossSheet(getElementById('boss-attack-effect'), awakeningFxSprite)
      : null;
    playAnimation(enemyElement, 'phase-reforming');
    await waitForDelay(1150);
    scene.classList.remove('shake', 'phase-awakening');
    enemyElement.classList.remove('phase-reforming');
    if (awakeningFx) await awakeningFx;
    const phaseMessage = stageBoss?.phaseTwo?.line
      ? localizeStageBossText(stageBoss.phaseTwo.line, getDialogueSettings().language)
      : 'FASE II: El Tarrasque revela su forma verdadera. Las rondas que borraste han vuelto.';
    await typeBossMessage(phaseMessage);
    if (!counterBuild || counterBuild.echoDebtClaimed) return true;
    counterBuild.echoDebtClaimed = true;

    for (const echo of counterBuild.karmaEchoes) {
      const echoDamage = getKarmaEchoDamage(enemy.attack, getMaxHealth(), echo.overkillDamage);
      const result = applyIncomingDamage(echoDamage, false, 'area');
      renderInterface();
      await typeBossMessage(
        `Eco de ${echo.name} (${echo.type}): reclama ${result.damage || 0} PV de deuda kármica.`,
        500,
      );
      if (hp <= 0) break;
    }
    return true;
  }

  function recordEnemyHpLoss(amount, { types = [], skill = 'Ataque' } = {}) {
    const adjustedDamage = Math.max(0, Math.round(amount));
    const damage = Math.min(enemy.hp, adjustedDamage);
    const overkill = Math.max(0, adjustedDamage - enemy.hp);
    enemy.hp = Math.max(0, enemy.hp - adjustedDamage);
    if (damage > 0) enemy.damageEvents = (enemy.damageEvents || 0) + 1;
    enemy.overkillDamage = (enemy.overkillDamage || 0) + overkill;
    RunTracker.recordDamage({ amount: damage, types, skill });
    return { damage, overkill };
  }

  function dealEnemyDamage(amount, {
    types = [],
    skill = 'Ataque',
    attackType = null,
    critical = false,
  } = {}) {
    const counterBuild = enemy.counterBuild;
    const reduction = attackType === 'fis'
      ? counterBuild?.physicalReduction || 0
      : attackType === 'mag' ? counterBuild?.specialReduction || 0 : 0;
    const adjustedDamage = Math.max(0, Math.round(amount * (1 - reduction)));
    if (critical && counterBuild?.invertCritical) {
      const healing = getCriticalParadoxHealing(enemy.hp, enemy.mx, adjustedDamage);
      enemy.hp += healing;
      return { damage: 0, reflectedDamage: 0, corruptedHeal: healing };
    }
    const { damage } = recordEnemyHpLoss(adjustedDamage, { types, skill });

    let reflectedDamage = 0;
    if (counterBuild?.reflectionRate && damage > 0) {
      reflectedDamage = Math.round(damage * counterBuild.reflectionRate);
      applyIncomingDamage(reflectedDamage, false, 'reflected');
    }

    return { damage, reflectedDamage, corruptedHeal: 0 };
  }

  function describeBossCounterBuild(counterBuild) {
    const messages = counterBuild.strategies.map(strategy => {
      if (strategy.id === 'element') return `tu daño de ${strategy.type} ha sido sellado (−75%)`;
      if (strategy.id === 'physical') return 'tus ataques físicos reciben un 50% menos de daño';
      if (strategy.id === 'special') return 'tus ataques especiales reciben un 50% menos de daño';
      if (strategy.id === 'healing') return 'tus curaciones están malditas (−80%)';
      if (strategy.id === 'buffs') return 'tus mejoras serán disipadas cada 2 turnos';
      if (strategy.id === 'physical-stat') return 'su defensa física se ha duplicado y refleja el 20% del daño';
      if (strategy.id === 'special-stat') return 'su defensa mágica se ha duplicado y refleja el 20% del daño';
      return '';
    }).filter(Boolean);

    if (counterBuild.superEffective) messages.push('sus ataques son supereficaces contra ti');
    if (counterBuild.mirrorSkills.length) {
      messages.push(`ha corrompido tus técnicas: ${counterBuild.mirrorSkills.map(skill => skill.corruptedName).join(' y ')}`);
    }
    if (counterBuild.mimicNextHealing) messages.push('tu próxima poción se ha convertido en un Mimic');
    if (counterBuild.stealBuffs) messages.push('cada mejora alimentará su poder y debilitará el tuyo');
    if (counterBuild.invertCritical) messages.push('los golpes críticos lo curarán');
    if (counterBuild.karmaEchoes.length) messages.push('los ecos de tus víctimas esperan en la segunda fase');
    if (counterBuild.malwareTarget) messages.push('ha infectado un botón de combate');
    return `¡El Jefe ha analizado tu estilo de combate! ${messages.join('; ')}.`;
  }

  function hasBossCounterEffects(counterBuild) {
    return Boolean(counterBuild && (
      counterBuild.strategies.length
      || counterBuild.mirrorSkills.length
      || counterBuild.mimicNextHealing
      || counterBuild.stealBuffs
      || counterBuild.karmaEchoes.length
      || counterBuild.malwareTarget
    ));
  }

  function applyBossCounterBuild() {
    if (level !== 100) return null;

    RunTracker.recordOffensiveStats(getPhysicalAttack(), getMagicAttack());
    const strategies = RunTracker.analyze();
    const profile = RunTracker.getProfile();
    const hasDefinedBuild = strategies.some(strategy =>
      ['element', 'physical', 'special', 'physical-stat', 'special-stat'].includes(strategy.id),
    );
    const counterBuild = {
      strategies,
      healingReduction: 0,
      physicalReduction: 0,
      specialReduction: 0,
      reflectionRate: 0,
      superEffective: strategies.some(strategy => strategy.id === 'element'),
      elementType: strategies.find(strategy => strategy.id === 'element')?.type || null,
      mirrorElement: hasDefinedBuild ? profile.dominantElement?.type || null : null,
      mirrorSkills: (hasDefinedBuild ? profile.topDamageSkills : []).map(skill => ({
        ...skill,
        corruptedName: getCorruptedSkillName(skill.name),
      })),
      mirrorIndex: 0,
      mimicNextHealing: shouldMimicHealing(profile.recoveryItems, RunTracker.snapshot().mimicTriggers),
      stealBuffs: strategies.some(strategy => strategy.id === 'buffs'),
      invertCritical: strategies.some(strategy => strategy.id === 'buffs'),
      playerAttackPenalty: 0,
      playerDamageTakenMultiplier: 1,
      karmaEchoes: RunTracker.getKarmaEchoes(),
      phaseTwo: Boolean(enemy.phaseTwo),
      echoDebtClaimed: false,
      cleanedActionTurn: -1,
      malwareTarget: null,
    };

    if (profile.recoveryItems >= 3) {
      counterBuild.malwareTarget = {
        kind: 'item',
        id: bag.pot > 0 ? 'pot' : bag.sup > 0 ? 'sup' : 'pot',
      };
    } else if (profile.mostUsedSkill?.uses >= 3) {
      counterBuild.malwareTarget = { kind: 'skill', id: profile.mostUsedSkill.name };
    }

    strategies.forEach(strategy => {
      if (strategy.id === 'element') {
        enemy.affinities[strategy.type] = Math.min(enemy.affinities[strategy.type] ?? 1, .25);
      } else if (strategy.id === 'physical') {
        counterBuild.physicalReduction = .5;
      } else if (strategy.id === 'special') {
        counterBuild.specialReduction = .5;
      } else if (strategy.id === 'healing') {
        counterBuild.healingReduction = .8;
      } else if (strategy.id === 'buffs') {
        counterBuild.dispelBuffs = true;
      } else if (strategy.id === 'physical-stat') {
        counterBuild.physicalReduction = .5;
        counterBuild.reflectionRate = .2;
      } else if (strategy.id === 'special-stat') {
        counterBuild.specialReduction = .5;
        counterBuild.reflectionRate = .2;
      }
    });

    enemy.counterBuild = counterBuild;
    return counterBuild;
  }

  function recordEnemyDamageOverTime(damage, effect) {
    const counterBuild = enemy.counterBuild;
    const typeMultiplier = counterBuild?.elementType && effect.damageTypes?.length
      ? effect.damageTypes.reduce((total, type) => total + (
        type === counterBuild.elementType ? getAffinityMultiplier(enemy, type) : 1
      ), 0) / effect.damageTypes.length
      : 1;
    const statReduction = effect.attackType === 'fis'
      ? counterBuild?.physicalReduction || 0
      : effect.attackType === 'mag' ? counterBuild?.specialReduction || 0 : 0;
    const adjustedDamage = Math.max(0, Math.round(damage * typeMultiplier * (1 - statReduction)));
    const { damage: damageDealt } = recordEnemyHpLoss(adjustedDamage, {
      types: effect.damageTypes || [],
      skill: effect.sourceSkill || effect.label || 'Daño prolongado',
    });
    if (counterBuild?.reflectionRate && damageDealt > 0) {
      applyIncomingDamage(Math.round(damageDealt * counterBuild.reflectionRate), false, 'reflected');
    }
    return damageDealt;
  }

  function playAnimation(element, className) {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
  }

  function showActionDetails(description, damage, cooldown = null, metadata = {}) {
    const descriptionOutput = getElementById('dsc');
    const content = document.createElement('span');
    content.className = 'description-cascade-content';
    if (metadata.name) {
      const title = document.createElement('strong');
      title.className = 'coop-action-tooltip-title';
      title.textContent = metadata.name;
      const copy = document.createElement('span');
      copy.textContent = description;
      content.append(title, copy);
    } else {
      content.textContent = description;
    }
    descriptionOutput.replaceChildren(content);
    descriptionOutput.classList.remove('description-cascade');
    requestAnimationFrame(() => {
      if (descriptionOutput.firstElementChild !== content) return;
      const overflow = descriptionOutput.scrollHeight > descriptionOutput.clientHeight + 1;
      descriptionOutput.classList.toggle('description-cascade', overflow);
      if (overflow) {
        const distance = descriptionOutput.scrollHeight - descriptionOutput.clientHeight;
        content.style.setProperty('--cascade-distance', `${distance}px`);
        content.style.setProperty('--cascade-duration', `${Math.max(6, distance / 12)}s`);
      }
    });
    getElementById('dmg').textContent = damage;
    getElementById('coop-action-cooldown').textContent = cooldown
      ? `CD ${cooldown}`
      : 'CD —';
    getElementById('coop-action-tooltip-type').textContent = `Tipo ${metadata.type || '—'}`;
    getElementById('coop-action-tooltip-cost').textContent = `Coste ${metadata.cost || '—'}`;
  }

  function addStatusEffect(effects, effect) {
    const currentEffect = effects.find(existing => existing.id === effect.id);
    if (currentEffect) {
      currentEffect.turns = Math.max(currentEffect.turns, effect.turns);
      currentEffect.damage = Math.max(currentEffect.damage || 0, effect.damage || 0);
      return currentEffect;
    }

    effects.push({ ...effect });
    return effect;
  }

  function findStatusEffect(effects, effectId) {
    return effects.find(effect => effect.id === effectId);
  }

  function removeStatusEffect(effects, effectId) {
    const index = effects.findIndex(effect => effect.id === effectId);
    if (index !== -1) effects.splice(index, 1);
  }

  const STATUS_ICON_FILES = {
    poison: 'status_poison.png',
    bleed: 'status_bleed.png',
    stun: 'status_stun.png',
    frenzy: 'status_frenzy.png',
    corruption: 'status_corruption.png',
    transformation: 'status_transformation.png',
    smoke: 'status_smoke.png',
    barrier: 'status_barrier.png',
    'crit-next': 'status_crit-next.png',
  };

  function renderStatusIndicators(containerId, effects) {
    const container = getElementById(containerId);
    container.replaceChildren(...effects.map(effect => {
      const chip = document.createElement('span');
      chip.className = `effect-chip effect-chip--${effect.id}`;
      const label = document.createElement('span');
      label.textContent = effect.turns ? `${effect.label} ${effect.turns}t` : effect.label;
      chip.append(label);

      const iconFile = effect.id === 'poison' && effect.label === 'Fuego'
        ? 'status_fire.png'
        : effect.id === 'poison' && effect.label === 'Hielo'
          ? 'status_ice.png'
          : STATUS_ICON_FILES[effect.id];
      if (iconFile) {
        const icon = document.createElement('img');
        icon.className = 'effect-chip-icon';
        icon.src = `./sprites/effects/${iconFile}`;
        icon.alt = '';
        icon.setAttribute('aria-hidden', 'true');
        chip.append(icon);
      }
      return chip;
    }));
    container.hidden = effects.length === 0;
  }

  function renderCombatStatuses() {
    const enemyStatuses = [...(enemy?.statuses || [])];
    if (stun && !findStatusEffect(enemyStatuses, 'stun')) {
      enemyStatuses.push({ id: 'stun', label: 'Aturdido', turns: 1 });
    }
    const playerEffects = [...playerStatuses];
    if (corruption > 0 && currentCharacter === 'vanitas') {
      playerEffects.push({ id: 'corruption', label: `Corrupción ${corruption}%` });
    }
    if (activeTransformation && currentCharacter === 'vanitas') {
      playerEffects.push({
        id: 'transformation',
        label: `${VANITAS_FORMS[activeTransformation].name} · ${transformationTurns} turnos`,
      });
    }
    renderStatusIndicators('status-player', playerEffects);
    getElementById('status-player').setAttribute('aria-label', `Estados de ${getCharacterName()}`);
    renderStatusIndicators('status-enemy', enemyStatuses);
    renderStatusIndicators('boss-status-enemy', enemyStatuses);
    getElementById('status-enemy').setAttribute('aria-label', `Estados de ${enemy?.n || 'enemigo'}`);
    getElementById('boss-status-enemy').setAttribute('aria-label', `Estados de ${enemy?.n || 'jefe'}`);
    renderCorruptionMeter();
    renderCompanion();
  }

  function renderCorruptionMeter() {
    const meter = getElementById('vanitas-meter');
    const isVanitas = currentCharacter === 'vanitas';
    meter.hidden = !isVanitas;
    if (!isVanitas) return;

    const value = Math.round(corruption);
    getElementById('corruption-value').textContent = `${value}%`;
    const fill = getElementById('corruption-fill');
    fill.style.width = `${value}%`;
    fill.parentElement.setAttribute('aria-valuenow', value);
    fill.parentElement.setAttribute('aria-valuetext', `${value}%`);
    meter.classList.toggle('is-frenzied', frenzyTurns > 0);
  }

  async function useBookPage() {
    if (currentCharacter !== 'vanitas' || frenzyTurns > 0) return;

    corruption = Math.min(100, corruption + nextCorruptionGain);
    nextCorruptionGain *= 2;
    if (corruption >= 100) {
      frenzyTurns = 3;
      addStatusEffect(playerStatuses, { id: 'frenzy', label: 'Frenesí', turns: frenzyTurns });
      await typeMessage('El Libro se abre por completo. Vanitas entra en frenesí.');
    }
    renderInterface();
  }

  const ZONE_BACKGROUNDS = [
    'linear-gradient(#0d1618,#1c2e2e 55%,#2b3b37 55%,#141e1c)',
    'radial-gradient(ellipse at 50% 56%,rgba(90,150,130,.35),transparent 55%),linear-gradient(#0d1618,#1c2e2e 55%,#2b3b37 55%,#141e1c)',
    'radial-gradient(ellipse at 20% 30%,rgba(255,170,80,.25),transparent 30%),radial-gradient(ellipse at 80% 40%,rgba(255,170,80,.18),transparent 30%),linear-gradient(#1a120d,#3a2718 56%,#4a3420 56%,#1d130c)',
    'radial-gradient(ellipse at 50% 55%,rgba(160,200,80,.3),transparent 50%),linear-gradient(#12200f,#28401f 54%,#33472a 54%,#101a0d)',
    'radial-gradient(circle at 75% 25%,rgba(230,230,255,.85) 0 3%,transparent 3.5%),linear-gradient(#141222,#2c2440 56%,#3a3350 56%,#15121f)',
    'radial-gradient(ellipse at 30% 60%,rgba(120,255,200,.3),transparent 25%),radial-gradient(ellipse at 75% 55%,rgba(200,90,255,.3),transparent 28%),linear-gradient(#0c0818,#1d1236 56%,#241947 56%,#0b0716)',
    'radial-gradient(circle at 30% 20%,rgba(255,255,255,.9) 0 2%,transparent 2.5%),linear-gradient(#86b6e0,#cfe6f7 56%,#eef6fc 56%,#a9c6dc)',
    'radial-gradient(ellipse at 50% 58%,rgba(255,140,30,.6),transparent 55%),linear-gradient(#2a0d06,#7a2a0c 56%,#3b1207 56%,#1c0803)',
    'radial-gradient(ellipse at 50% 60%,rgba(220,20,40,.45),transparent 55%),linear-gradient(#150208,#3c0714 56%,#4a0a1a 56%,#12020a)',
    'radial-gradient(circle at 20% 20%,#fff 0 .4%,transparent .6%),radial-gradient(circle at 70% 30%,#fff 0 .4%,transparent .6%),radial-gradient(circle at 45% 12%,#fff 0 .3%,transparent .5%),radial-gradient(ellipse at 50% 56%,rgba(120,80,255,.4),transparent 50%),linear-gradient(#05040f,#120a30 56%,#1a1040 56%,#06040f)',
  ];
  const ZONE_BACKGROUND_IMAGES = [
    './sprites/Backgrounds/bosque-de-los-inicios.jpeg',
    './sprites/Backgrounds/mazmorras-humedas.jpeg',
    './sprites/Backgrounds/cavernas-subterraneas.jpeg',
    './sprites/Backgrounds/pantano-sombrio.jpeg',
    './sprites/Backgrounds/cripta-olvidada.jpeg',
    './sprites/Backgrounds/el-infrarrojo.jpeg',
    './sprites/Backgrounds/picos-helados.jpeg',
    './sprites/Backgrounds/volcan-activo.jpeg',
    './sprites/Backgrounds/abismo-demoniaco.jpeg',
    './sprites/Backgrounds/fortaleza-del-vacio.jpeg',
  ];
  const FINAL_BOSS_BACKGROUND = './sprites/Backgrounds/Final-Fight.jpeg';

  function updateZone() {
    const zoneIndex = getZoneIndex();
    const zoneBackground = getElementById('bgc');
    const forestBackground = getElementById('bg');
    const backgroundImage = level === 100
      ? FINAL_BOSS_BACKGROUND
      : ZONE_BACKGROUND_IMAGES[zoneIndex];

    zoneBackground.style.backgroundImage = ZONE_BACKGROUNDS[zoneIndex];
    zoneBackground.style.display = 'block';
    forestBackground.style.display = '';
    forestBackground.style.filter = 'none';
    forestBackground.onerror = () => {
      forestBackground.style.display = 'none';
    };
    forestBackground.onload = () => {
      zoneBackground.style.display = 'none';
    };
    if (forestBackground.getAttribute('src') !== backgroundImage) {
      forestBackground.src = backgroundImage;
    } else if (forestBackground.complete && forestBackground.naturalWidth > 0) {
      zoneBackground.style.display = 'none';
    }
  }
  function updateBar(id, fraction, color) {
    const fill = getElementById(id);
    const percentage = getBarPercentage(fraction);
    fill.style.width = percentage + '%';
    fill.classList.toggle('is-empty', percentage === 0);
    fill.parentElement.setAttribute('aria-valuenow', percentage);
    fill.parentElement.setAttribute('aria-valuetext', percentage + '%');
    if (color) fill.style.background = fraction > .5 ? 'var(--ok)' : fraction > .2 ? 'var(--mid)' : 'var(--bad)';
  }

  function renderInterface() {
    const isFinalBoss = level === 100 && enemy.n === 'Tarrasque';
    const stageBoss = getStageBossByName(enemy.n);
    const finalBossHud = getElementById('final-boss-hud');
    finalBossHud.hidden = !isFinalBoss && !stageBoss;
    finalBossHud.dataset.theme = stageBoss?.theme || 'final';
    finalBossHud.dataset.boss = isFinalBoss ? 'tarrasque' : stageBoss?.id || '';
    const bossName = getElementById('final-boss-name');
    const bossPhase = getElementById('boss-phase-label');
    if (isFinalBoss || stageBoss) {
      const language = getDialogueSettings().language;
      const phaseLabels = {
        es: ['FASE I', 'FASE II'],
        en: ['PHASE I', 'PHASE II'],
        ja: ['第1形態', '第2形態'],
        zh: ['第一阶段', '第二阶段'],
      };
      const roundLabels = {
        es: `RONDA ${level}`,
        en: `ROUND ${level}`,
        ja: `第${level}ラウンド`,
        zh: `第${level}轮`,
      };
      bossName.textContent = isFinalBoss
        ? enemy.phaseTwo ? 'Diosa del Caos: Tarrasque' : 'Tarrasque'
        : localizeStageBossName(stageBoss, language, enemy.phaseTwo);
      bossPhase.textContent = phaseLabels[language][enemy.phaseTwo ? 1 : 0];
      getElementById('boss-round-label').textContent = stageBoss
        ? `${roundLabels[language]} · ${ZONES[getZoneIndex()].z}`
        : '';
      getElementById('boss-hp-value').textContent = `${Math.max(0, enemy.hp)} / ${enemy.mx}`;
      finalBossHud.dataset.phase = enemy.phaseTwo ? '2' : '1';
      updateBar('final-boss-hpbar', enemy.hp / enemy.mx);
    }
    getElementById('rn').textContent = `Ronda ${level}/100`;
    getElementById('zn').textContent = ZONES[getZoneIndex()].z;
    getElementById('enm').textContent = `${enemy.n} · ${enemy.cl}`;
    getElementById('enl').textContent = `Nv${level}`;
    getElementById('enemy-primary-hp-value').textContent = `${Math.max(0, enemy.hp)} / ${enemy.mx}`;
    updateBar('ebar', enemy.hp / enemy.mx);
    const secondaryTarget = getElementById('enemy-target-secondary');
    secondaryTarget.hidden = !additionalEnemy;
    if (additionalEnemy) {
      getElementById('enm2').textContent = `${additionalEnemy.n} · ${additionalEnemy.cl}`;
      getElementById('enl2').textContent = `Nv${level}`;
      getElementById('enemy-secondary-hp-value').textContent = `${Math.max(0, additionalEnemy.hp)} / ${additionalEnemy.mx}`;
      updateBar('ebar2', additionalEnemy.hp / additionalEnemy.mx);
    }
    const primaryTarget = getElementById('enemy-target-primary');
    primaryTarget.classList.add('is-active');
    primaryTarget.setAttribute('aria-pressed', 'true');
    primaryTarget.setAttribute('aria-label', `Objetivo seleccionado: ${enemy.n}`);
    secondaryTarget.classList.remove('is-active');
    secondaryTarget.setAttribute('aria-pressed', 'false');
    secondaryTarget.setAttribute('aria-label', additionalEnemy
      ? `Cambiar objetivo a ${additionalEnemy.n}`
      : 'Sin segundo enemigo');
    const activePartyPlayer = party?.players[party.activeIndex];
    getElementById('pl').textContent = `${getCharacterName()}${activePartyPlayer ? ` · ${activePartyPlayer.name}` : ''} · Nv ${level}`;
    updateBar('pbar', hp / getMaxHealth(), 1);
    getElementById('php').textContent = `${Math.max(0, hp)}/${getMaxHealth()}`;
    const shooterAmmoMeter = getElementById('shooter-ammo-meter');
    shooterAmmoMeter.hidden = currentCharacter !== 'shooter';
    if (currentCharacter === 'shooter') {
      const ammoValue = Math.max(0, Math.min(6, shooterAmmo));
      getElementById('shooter-ammo-value').textContent = `${ammoValue}/6`;
      getElementById('shooter-aim-value').textContent = `+${getShooterAimBonusPercent()}%`;
      const ammoChambers = getElementById('shooter-ammo-chambers');
      ammoChambers.setAttribute('aria-valuenow', String(ammoValue));
      ammoChambers.setAttribute('aria-valuetext', `${ammoValue} de 6 balas`);
      ammoChambers.replaceChildren(...Array.from({ length: 6 }, (_, index) => {
        const chamber = document.createElement('span');
        chamber.className = `shooter-ammo-chamber${index < ammoValue ? ' is-loaded' : ''}`;
        chamber.setAttribute('aria-hidden', 'true');
        return chamber;
      }));
    }
    const witchBarrier = findStatusEffect(playerStatuses, 'witch-barrier');
    const witchBarrierMeter = getElementById('witch-barrier-meter');
    witchBarrierMeter.hidden = !witchBarrier;
    if (witchBarrier) {
      getElementById('witch-barrier-value').textContent = `${witchBarrier.shield}/${witchBarrier.maxShield} PV`;
      updateBar('witch-barrier-fill', witchBarrier.shield / witchBarrier.maxShield);
    }
    updateBar('mpb', mp / getMaxMana());
    getElementById('mpt').textContent = `${mp}/${getMaxMana()}`;
    renderCombatStatuses();
    renderCompanion();
    renderPartyFormation();
    renderPartyTurnOrder();
    if (party && partyInputEnabled && !applyingPartySnapshot && partyLiveStateListener) {
      const snapshot = createLivePartySnapshot();
      const defeatedEnemy = snapshot.world.enemy?.hp <= 0
        || snapshot.world.additionalEnemy?.hp <= 0;
      if (!snapshot.finished && (!defeatedEnemy || snapshot.rewardQueue)) {
        void partyLiveStateListener(snapshot, party.players[party.activeIndex].id);
      }
    }
  }
  function createJeanneBarrier() {
    if (currentCharacter !== 'jeanne' || level % 10 !== 0) return 0;

    const shield = Math.round((getMaxHealth() + getDefense()) * 3);
    removeStatusEffect(playerStatuses, 'witch-barrier');
    addStatusEffect(playerStatuses, {
      id: 'witch-barrier',
      label: `Barrera mágica ${shield} PV`,
      shield,
      maxShield: shield,
    });
    return shield;
  }

  async function typeMessage(message, milliseconds = 700, corrupted = false, finalBossSpeaker = false, options = {}) {
    const messageOutput = getElementById('log');
    const game = getElementById('c');
    const dialogueShade = getElementById('dialogue-shade');
    const speaker = getElementById('dialogue-speaker');
    const text = translateDialogue(String(message));
    const settings = getDialogueSettings();
    const speed = options.fast
      ? { characterDelay: 0, readingMultiplier: 0 }
      : settings.speedProfile;
    const showDialogue = Boolean(corrupted || finalBossSpeaker || options.dialogue);
    let fastForward = false;
    const onDialogueKey = event => {
      if (event.code !== settings.keys.dialogue || event.repeat
        || event.target instanceof HTMLInputElement
        || event.target instanceof HTMLTextAreaElement
        || event.target instanceof HTMLSelectElement) return;
      event.preventDefault();
      fastForward = true;
      messageOutput.textContent = text;
    };
    const showFinalBossSpeaker = finalBossSpeaker && level === 100 && enemy?.n === 'Tarrasque';
    game.classList.toggle('has-dialogue', showDialogue);
    dialogueShade.hidden = !showDialogue;
    game.classList.toggle('final-boss-speaking', showFinalBossSpeaker);
    speaker.hidden = !showFinalBossSpeaker;
    if (showDialogue && showFinalBossSpeaker) {
      const phase = enemy.phaseTwo ? 2 : 1;
      speaker.src = `./sprites/dialogue/final-boss-phase-${phase}.png`;
      const speakerNames = {
        es: phase === 2 ? 'Diosa del Caos: Tarrasque' : 'Tarrasque',
        en: phase === 2 ? 'Chaos Goddess: Tarrasque' : 'Tarrasque',
        ja: phase === 2 ? '混沌の女神：タラスク' : 'タラスク',
        zh: phase === 2 ? '混沌女神：塔拉斯克' : '塔拉斯克',
      };
      const speakerLabels = {
        es: phase === 2 ? 'DIOSA DEL CAOS · FASE II' : 'TARRASQUE · FASE I',
        en: phase === 2 ? 'CHAOS GODDESS · PHASE II' : 'TARRASQUE · PHASE I',
        ja: phase === 2 ? '混沌の女神 · 第2形態' : 'タラスク · 第1形態',
        zh: phase === 2 ? '混沌女神 · 第二阶段' : '塔拉斯克 · 第一阶段',
      };
      speaker.alt = speakerNames[settings.language];
      messageOutput.dataset.speaker = speakerLabels[settings.language];
    } else {
      messageOutput.dataset.speaker = {
        es: 'DIÁLOGO',
        en: 'DIALOGUE',
        ja: '会話',
        zh: '对话',
      }[settings.language];
    }
    messageOutput.classList.toggle('is-corrupted', corrupted);
    messageOutput.textContent = '';
    document.addEventListener('keydown', onDialogueKey);
    try {
      for (const character of text) {
        if (fastForward) break;
        messageOutput.textContent += character;
        if (speed.characterDelay) await waitForDelay(speed.characterDelay);
      }
      const wordCount = text.trim().split(/\s+/).length;
      if (!fastForward && !options.fast) {
        const readingDelay = Math.max(1400, Math.min(4200, wordCount * 220));
        await waitForDelay(Math.max(milliseconds, readingDelay) * speed.readingMultiplier);
      } else if (!fastForward && options.fast) {
        await waitForDelay(Math.min(360, Math.max(160, wordCount * 18)));
      }
    } finally {
      document.removeEventListener('keydown', onDialogueKey);
      game.classList.remove('has-dialogue');
      game.classList.remove('final-boss-speaking');
      dialogueShade.hidden = true;
      speaker.hidden = true;
    }
  }

  function typeFastMessage(message, milliseconds = 700, corrupted = false) {
    return typeMessage(message, milliseconds, corrupted, false, { fast: true });
  }

  async function typeBossMessage(message, milliseconds = 700) {
    return typeMessage(message, milliseconds, true, true);
  }

  const BOSS_FX_FRAME_WIDTH = 192;
  const BOSS_FX_FRAME_HEIGHT = 108;
  const BOSS_FX_FRAME_DURATION = 85;

  async function playBossAttackSprite(attack) {
    const effect = getElementById('boss-attack-effect');
    const image = getElementById('boss-attack-sprite');
    effect.dataset.attack = attack.id;
    effect.classList.remove('is-sheet');
    if (attack.fxSprite && await playBossSheet(effect, attack.fxSprite)) return;

    image.src = attack.sprite;
    effect.hidden = false;
    playAnimation(effect, 'boss-attack');
    await waitForDelay(680);
    effect.hidden = true;
    effect.classList.remove('boss-attack');
  }

  async function playBossSheet(effect, source) {
    const sheet = new Image();
    const loaded = new Promise(resolve => {
      sheet.addEventListener('load', () => resolve(true), { once: true });
      sheet.addEventListener('error', () => resolve(false), { once: true });
    });
    sheet.src = source;
    if (!await loaded) {
      console.error(`Could not load boss FX sprite sheet: ${source}`);
      return false;
    }
    if (typeof sheet.decode === 'function') {
      try {
        await sheet.decode();
      } catch (error) {
        console.error(`Could not decode boss FX sprite sheet: ${source}`, error);
        return false;
      }
    }
    if (!sheet.naturalWidth || sheet.naturalWidth % BOSS_FX_FRAME_WIDTH !== 0
      || sheet.naturalHeight !== BOSS_FX_FRAME_HEIGHT) {
      console.error(`Invalid boss FX sprite sheet dimensions: ${source}`);
      return false;
    }

    const frameCount = sheet.naturalWidth / BOSS_FX_FRAME_WIDTH;
    const canvas = document.createElement('canvas');
    canvas.width = BOSS_FX_FRAME_WIDTH;
    canvas.height = BOSS_FX_FRAME_HEIGHT;
    canvas.className = 'boss-fx-canvas';
    const context = canvas.getContext('2d');
    if (!context) {
      console.error(`Could not create boss FX canvas context: ${source}`);
      return false;
    }
    context.imageSmoothingEnabled = false;
    effect.append(canvas);
    effect.classList.add('is-sheet');
    effect.hidden = false;
    try {
      for (let frame = 0; frame < frameCount; frame++) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(
          sheet,
          frame * canvas.width,
          0,
          canvas.width,
          canvas.height,
          0,
          0,
          canvas.width,
          canvas.height,
        );
        await waitForDelay(BOSS_FX_FRAME_DURATION);
      }
    } finally {
      canvas.remove();
      effect.classList.remove('is-sheet');
      effect.hidden = true;
    }
    return true;
  }

  function applySkillRarity(element, skill) {
    if (skill.rarity && Object.hasOwn(SKILL_RARITIES, skill.rarity)) {
      element.classList.add(`skill-rarity-${skill.rarity}`);
    }
  }

  function getKeyLabel(code) {
    const language = getDialogueSettings().language;
    if (code === 'Space') return {
      es: 'Espacio',
      en: 'Space',
      ja: 'スペース',
      zh: '空格',
    }[language];
    if (code === 'Enter') return {
      es: 'Intro',
      en: 'Enter',
      ja: 'エンター',
      zh: '回车',
    }[language];
    if (code.startsWith('Key')) return code.slice(3).toUpperCase();
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Arrow')) return {
      ArrowUp: '↑',
      ArrowDown: '↓',
      ArrowLeft: '←',
      ArrowRight: '→',
    }[code] || code;
    return code;
  }

  function layoutSkillFan(grid) {
    const buttons = [...grid.querySelectorAll('.coop-action')];
    if (!buttons.length || grid.clientWidth === 0) return;

    const compactFan = [
      [[0, 0]],
      [[-25, 0], [25, 8]],
      [[-50, 0], [0, 8], [50, 16]],
      [[-70, 0], [-20, 8], [30, 16], [80, 24]],
    ][buttons.length - 1];
    const fanPositions = compactFan || buttons.map((_, index) => [
      (index - (buttons.length - 1) / 2) * 50,
      buttons.length > 1 ? index / (buttons.length - 1) * 24 : 0,
    ]);
    const offsets = fanPositions.map(([offset]) => offset);
    const fanHeight = Math.max(180, 68 + Math.max(...offsets) - Math.min(...offsets));
    grid.style.height = `${fanHeight}px`;

    buttons.forEach((button, index) => {
      const [offset, angle] = fanPositions[index];
      button.style.setProperty('--fan-offset-y', `${offset}px`);
      button.style.setProperty('--fan-angle', `${angle}deg`);
      button.style.zIndex = button.classList.contains('is-selected') ? '100' : String(index + 1);
    });

    const dock = grid.closest('.coop-action-dock');
    const actor = document.querySelector('.scene #kw');
    const root = getElementById('c');
    if (!dock || !root) return;
    const dockRect = dock.getBoundingClientRect();
    const rootRect = root.getBoundingClientRect();
    const actorRect = actor?.getBoundingClientRect();
    const gridWidth = grid.offsetWidth;
    const buttonHeight = buttons[0].getBoundingClientRect().height || 36;
    const preferredLeft = actorRect
      ? actorRect.right - dockRect.left + 12
      : dockRect.width * .4;
    const left = Math.max(8, Math.min(preferredLeft, dockRect.width - gridWidth - 8));
    grid.style.left = `${left}px`;
    grid.style.right = 'auto';
    if (actorRect) {
      let actorCenterY = actorRect.top + actorRect.height * .55;
      const partyHud = root.querySelector('.coop-party-hud');
      const partyRect = partyHud?.hidden ? null : partyHud?.getBoundingClientRect();
      const fanBottomExtent = Math.max(...fanPositions.map(([offset, angle]) => {
        const radians = Math.abs(angle) * Math.PI / 180;
        const rotatedHeightFromPivot = gridWidth * Math.sin(radians)
          + buttonHeight * Math.cos(radians) / 2;
        return offset + rotatedHeightFromPivot;
      }));
      const fanRight = dockRect.left + left + gridWidth;
      if (partyRect && dockRect.left + left < partyRect.right && fanRight > partyRect.left) {
        actorCenterY = Math.min(
          actorCenterY,
          partyRect.top - 8 - fanBottomExtent,
        );
      }
      grid.style.bottom = `${Math.max(0, dockRect.bottom - actorCenterY - fanHeight / 2)}px`;
    }

    const selected = grid.querySelector('.coop-action.is-selected') || buttons[0];
    const tooltip = getElementById('dsc');
    const tooltipMeta = document.querySelector('.coop-action-tooltip-meta');
    const tooltipWidth = Math.min(320, rootRect.width - 24);
    const fanRect = grid.getBoundingClientRect();
    const tooltipLeft = Math.max(
      8,
      Math.min(fanRect.left - dockRect.left, dockRect.width - tooltipWidth - 8),
    );
    let tooltipTop = fanRect.top - dockRect.top
      - (tooltip?.offsetHeight || 96) - (tooltipMeta?.offsetHeight || 24) - 12;
    const minTooltipTop = rootRect.top + 8 - dockRect.top;
    const maxTooltipTop = rootRect.bottom - dockRect.top
      - (tooltip?.offsetHeight || 96) - (tooltipMeta?.offsetHeight || 24) - 8;
    tooltipTop = Math.max(minTooltipTop, Math.min(tooltipTop, maxTooltipTop));
    tooltip?.style.setProperty('--skill-tooltip-left', `${tooltipLeft}px`);
    tooltip?.style.setProperty('--skill-tooltip-top', `${tooltipTop}px`);
    tooltipMeta?.style.setProperty('--skill-tooltip-left', `${tooltipLeft}px`);
    tooltipMeta?.style.setProperty('--skill-tooltip-meta-top', `${tooltipTop + (tooltip?.offsetHeight || 82) + 5}px`);
  }

  function renderActionMenu(items, menuVariant = '', { allowWhenPartyTurnLocked = false } = {}) {
    const grid = getElementById('grid');
    grid.classList.toggle('grimoire-menu', menuVariant === 'grimoire');
    const isSkillFan = menuVariant === 'skill-fan';
    grid.classList.toggle('skill-fan', isSkillFan);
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
    button.dataset.menuIndex = String(index);
      const actionType = /apoyo|curación|barrera|escudo|recurso/i.test(`${label} ${subtitle}`)
        ? 'support'
        : /mixto|híbrido/i.test(`${label} ${subtitle}`)
          ? 'mixed'
          : /arcano|mágico|magia|elemental/i.test(`${label} ${subtitle}`)
            ? 'magic'
            : 'physical';
      button.classList.add('coop-action', `coop-action--${actionType}`);
      button.classList.add(`coop-action--sprite-${String((index % 4) + 1).padStart(2, '0')}`);
      const shortcut = index < 4
        ? getKeyLabel(getDialogueSettings().keys[`skill${index + 1}`])
        : '';
      const actionCopy = document.createElement('span');
      actionCopy.className = 'coop-action-copy';
      const actionTitle = document.createElement('span');
      actionTitle.className = 'coop-action-title';
      const labelContent = document.createElement('span');
      labelContent.innerHTML = label;
      const embeddedIcon = labelContent.querySelector('.ic');
      if (embeddedIcon) {
        embeddedIcon.setAttribute('aria-hidden', 'true');
        button.append(embeddedIcon);
      } else {
        const actionIcon = document.createElement('img');
        actionIcon.className = 'coop-action-icon';
        actionIcon.alt = '';
        actionIcon.setAttribute('aria-hidden', 'true');
        actionIcon.src = `./sprites/ui/icons/icon_${{
          physical: 'sword',
          magic: 'fire',
          mixed: 'sparkle',
          support: 'shield',
        }[actionType]}.png`;
        button.append(actionIcon);
      }
      if (shortcut) {
        const key = document.createElement('kbd');
        key.textContent = shortcut;
        actionTitle.append(key);
      }
      const actionLabel = document.createElement('span');
      actionLabel.className = 'coop-action-label';
      actionLabel.textContent = labelContent.textContent.trim();
      actionTitle.append(actionLabel);
      actionCopy.append(actionTitle);
      if (subtitle) {
        const actionSubtitle = document.createElement('small');
        actionSubtitle.textContent = subtitle;
        actionCopy.append(actionSubtitle);
      }
      button.append(actionCopy);
      button.dataset.shortcut = index < 4 ? String(index + 1) : '';
      button.dataset.actionType = actionType;
      const costs = [
        { amount: Number(subtitle?.match(/Balas (\d+)/)?.[1] || 0), label: 'Balas', kind: 'ammo' },
        { amount: Number(subtitle?.match(/MP (\d+)/)?.[1] || 0), label: 'MP', kind: 'mana' },
      ].filter(cost => cost.amount > 0);
      if (costs.length) {
        const costPips = document.createElement('span');
        costPips.className = 'coop-action-cost';
        costPips.setAttribute('aria-label', costs.map(cost => `${cost.amount} ${cost.label}`).join(', '));
        for (const cost of costs) {
          const group = document.createElement('span');
          group.className = `coop-action-cost-group coop-action-cost-group--${cost.kind}`;
          group.setAttribute('aria-hidden', 'true');
          for (let pipIndex = 0; pipIndex < Math.min(cost.amount, 5); pipIndex++) {
            const pip = document.createElement('i');
            group.append(pip);
          }
          if (cost.amount > 5) {
            const overflow = document.createElement('b');
            overflow.textContent = `+${cost.amount - 5}`;
            group.append(overflow);
          }
          costPips.append(group);
        }
        button.append(costPips);
      }
      if (isSkillFan) {
        const cursor = document.createElement('img');
        cursor.className = 'coop-action-cursor';
        cursor.src = './sprites/ui/cursors/cursor_arrow_01.png';
        cursor.alt = '';
        cursor.setAttribute('aria-hidden', 'true');
        button.append(cursor);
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
      if (onHover) button.onmouseenter = button.onfocus = onHover;
      return button;
    }));

    if (isSkillFan) {
      const firstAction = [...grid.querySelectorAll('.coop-action')].find(button => !button.disabled);
      firstAction?.classList.add('is-selected');
      requestAnimationFrame(() => {
        layoutSkillFan(grid);
        firstAction?.focus({ preventScroll: true });
      });
    }
  }

  const actionGrid = getElementById('grid');
  const actionDock = document.querySelector('.coop-action-dock');
  actionGrid.addEventListener('keydown', event => {
    if (!actionGrid.classList.contains('skill-fan')) return;
    const directions = {
      ArrowLeft: -1,
      ArrowUp: -1,
      ArrowRight: 1,
      ArrowDown: 1,
    };
    const direction = directions[event.key];
    if (!direction) return;

    const buttons = [...actionGrid.querySelectorAll('.coop-action:not(:disabled)')];
    if (buttons.length < 2) return;
    const currentIndex = buttons.indexOf(document.activeElement);
    const nextIndex = currentIndex < 0
      ? 0
      : (currentIndex + direction + buttons.length) % buttons.length;
    event.preventDefault();
    buttons[nextIndex].focus();
  });
  actionGrid.addEventListener('pointerover', event => {
    const action = event.target.closest('.coop-action');
    if (action) {
      if (actionGrid.classList.contains('skill-fan')) {
        actionGrid.querySelector('.coop-action.is-selected')?.classList.remove('is-selected');
        action.classList.add('is-selected');
        layoutSkillFan(actionGrid);
      }
      actionDock.classList.add('has-action-tooltip');
    }
  });
  actionGrid.addEventListener('pointerout', event => {
    if (!event.relatedTarget?.closest('.coop-action')) actionDock.classList.remove('has-action-tooltip');
  });
  actionGrid.addEventListener('focusin', event => {
    const action = event.target.closest('.coop-action');
    if (action && actionGrid.classList.contains('skill-fan')) {
      actionGrid.querySelector('.coop-action.is-selected')?.classList.remove('is-selected');
      action.classList.add('is-selected');
      layoutSkillFan(actionGrid);
    }
    actionDock.classList.add('has-action-tooltip');
  });
  actionGrid.addEventListener('focusout', event => {
    if (!event.relatedTarget?.closest('.coop-action')) actionDock.classList.remove('has-action-tooltip');
  });
  window.addEventListener('resize', () => {
    if (actionGrid.classList.contains('skill-fan')) layoutSkillFan(actionGrid);
  });

  function isCounterBuildActionJammed(kind, id) {
    const counterBuild = enemy?.counterBuild;
    const target = counterBuild?.malwareTarget;
    return Boolean(
      target && target.kind === kind && target.id === id
      && isSabotagedAction(bossTurnCount, counterBuild.cleanedActionTurn),
    );
  }

  async function cleanSabotagedAction() {
    if (!enemy?.counterBuild || enemy.counterBuild.cleanedActionTurn === bossTurnCount) return;
    enemy.counterBuild.cleanedActionTurn = bossTurnCount;
    if (!getElementById('inventory-modal').hidden) closeInventoryModal();
    lockCombatControls();
    await typeBossMessage('Limpias la estática del botón. El Jefe aprovecha el turno.');
    await enemyTurn();
  }
  const lockCombatControls = () => {
    saveAvailable = false;
    getElementById('grid').replaceChildren();
    getElementById('bagb').disabled = true;
    getElementById('return-menu').disabled = true;
  };

  function spawnEnemy() {
    const zoneIndex = getZoneIndex();
    const isBoss = level % 10 === 0;
    const zone = ZONES[zoneIndex];
    const encounterPool = isBoss ? zone.b : zone.m;
    const finalBoss = level === 100
      ? zone.b.find(candidate => candidate.n === 'Tarrasque')
      : null;
    const stageBoss = getStageBossForRound(level);
    const monster = finalBoss || stageBoss || encounterPool[Math.floor(Math.random() * encounterPool.length)];
    const { n: monsterName, e: monsterEmoji } = monster;

    enemy = createEnemyState(monster, isBoss);
    const doubleRoll = Math.random();
    const otherMonsters = encounterPool.filter(candidate => candidate.n !== monsterName);
    additionalEnemy = shouldSpawnDoubleEncounter(isBoss, doubleRoll) && otherMonsters.length
      ? createEnemyState(otherMonsters[Math.floor(Math.random() * otherMonsters.length)], false)
      : null;
    additionalEnemyActedThisTurn = false;
    bossTurnCount = 0;
    applyBossCounterBuild();
    stun = 0;
    renderEnemy();
  }

  function createEnemyState(monster, isBoss) {
    const stageBoss = getStageBossByName(monster.n);
    const bossDefinition = stageBoss
      || (level === 100 && monster.n === 'Tarrasque' ? TARRASQUE_BOSS : null);
    const combatStats = scaleStageBossStats(
      stageBoss,
      getEnemyCombatStats(level, isBoss, party?.players.length ?? 1),
    );
    const monsterClass = stageBoss?.cl || MONSTER_CLASSES[monster.n] || 'Bestia';
    return {
      n: monster.n,
      e: monster.e,
      u: monster.u,
      b: isBoss,
      cl: monsterClass,
      affinities: {
        ...getMonsterAffinities(monster.n, monsterClass),
        ...(stageBoss?.stats.affinities || {}),
      },
      mx: combatStats.mx,
      hp: combatStats.mx,
      attack: combatStats.attack,
      statuses: [],
      damageEvents: 0,
      overkillDamage: 0,
      phaseTwo: false,
      ...(isBoss && bossDefinition ? { bossAttackSet: selectStageBossAttackSet(bossDefinition) } : {}),
      defeatRecorded: false,
    };
  }

  function renderEnemy() {
    const { n: monsterName, e: monsterEmoji, b: isBoss } = enemy;
    const stageBoss = getStageBossByName(monsterName);
    const enemyImage = getElementById('eimg');
    const isFinalBoss = level === 100 && monsterName === 'Tarrasque';
    const imageSource = isFinalBoss
      ? `./sprites/monsters/bosses/BossRound100Phase${enemy.phaseTwo ? 2 : 1}.png`
      : getStageBossSprite(stageBoss, enemy.phaseTwo)
        || MONSTER_SPRITES[monsterName]
        || (enemy.u ? MONSTER_SPRITE_BASE_URL + enemy.u : '');
    const enemyEmoji = getElementById('eemo');
    enemyEmoji.textContent = '';
    enemyImage.style.display = '';
    enemyImage.onerror = () => {
      enemyImage.style.display = 'none';
      enemyEmoji.textContent = monsterEmoji;
      console.warn('Sprite no encontrado:', monsterName, imageSource);
    };
    if (imageSource) enemyImage.src = imageSource;
    else enemyImage.onerror();

    const enemyElement = getElementById('en');
    enemyElement.classList.toggle('boss', isBoss);
    enemyElement.classList.toggle('final-boss', isFinalBoss);
    enemyElement.classList.toggle('stage-boss', Boolean(stageBoss));
    enemyElement.classList.toggle('phase-two', Boolean(enemy.phaseTwo && (isFinalBoss || stageBoss?.phaseTwo)));
    enemyElement.dataset.bossId = stageBoss?.id || '';
    const scene = document.querySelector('.scene');
    scene.classList.toggle('has-final-boss', isFinalBoss);
    scene.classList.toggle('has-stage-boss', Boolean(stageBoss));
    scene.classList.toggle('boss-theme-sacristan', stageBoss?.id === 'sacristan');
    scene.classList.toggle('boss-theme-oraculo', stageBoss?.id === 'oraculo');
    scene.classList.toggle('boss-theme-frost', stageBoss?.theme === 'frost');
    scene.classList.toggle('boss-theme-ember', stageBoss?.theme === 'ember');
    scene.classList.toggle('boss-theme-vigil', stageBoss?.theme === 'vigil');
    renderPartyFormation();
    getElementById('c').classList.toggle('has-final-boss', isFinalBoss);
    getElementById('c').classList.toggle('has-stage-boss', Boolean(stageBoss));
    const secondEnemyElement = getElementById('en2');
    const secondEnemyImage = getElementById('eimg2');
    const secondEnemyEmoji = getElementById('eemo2');
    secondEnemyElement.hidden = !additionalEnemy;
    document.querySelector('.scene').classList.toggle('has-double-enemy', Boolean(additionalEnemy));
    if (additionalEnemy) {
      const secondEnemy = additionalEnemy;
      const secondImageSource = MONSTER_SPRITES[secondEnemy.n]
        || (secondEnemy.u ? MONSTER_SPRITE_BASE_URL + secondEnemy.u : '');
      secondEnemyImage.style.display = '';
      secondEnemyEmoji.textContent = '';
      secondEnemyImage.onerror = () => {
        secondEnemyImage.style.display = 'none';
        secondEnemyEmoji.textContent = secondEnemy.e;
        console.warn('Sprite no encontrado:', secondEnemy.n, secondImageSource);
      };
      if (secondImageSource) secondEnemyImage.src = secondImageSource;
      else secondEnemyImage.onerror();
      secondEnemyImage.alt = secondEnemy.n;
      secondEnemyElement.setAttribute('aria-label', secondEnemy.n);
    }
    enemyElement.classList.remove('is-possessed');
    getElementById('pfe').style.background = isBoss
      ? 'radial-gradient(rgba(255,0,0,0.4) 20%,transparent 70%)'
      : 'radial-gradient(rgba(0,0,0,0.7) 20%,transparent 70%)';
    enemyElement.classList.toggle('faint', enemy.hp <= 0);
  }

  function swapEnemyTarget() {
    if (!saveAvailable || !additionalEnemy) return;
    [enemy, additionalEnemy] = [additionalEnemy, enemy];
    stun = findStatusEffect(enemy.statuses, 'stun') ? 1 : 0;
    renderEnemy();
    renderInterface();
    setCombatMessage(`Objetivo: ${enemy.n}.`);
  }

  function renderCompanion() {
    const companionElement = getElementById('ally');
    document.querySelector('.scene').classList.toggle('has-companion', Boolean(companion));
    companionElement.hidden = !companion;
    if (!companion) return;

    const companionImage = getElementById('allyimg');
    companionImage.style.display = companion.sprite ? '' : 'none';
    companionImage.src = companion.sprite || '';
    companionImage.alt = companion.name;
    companionImage.onerror = () => {
      companionImage.style.display = 'none';
    };
    getElementById('ally-name').textContent = companion.name;
    getElementById('ally-turns').textContent = 'Reescrito';
    getElementById('ally-health-text').textContent = `${Math.max(0, companion.hp)}/${companion.mx} PV`;
    updateBar('ally-hpbar', companion.hp / companion.mx, 1);
  }

  function renderPartyFormation() {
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
    formation.dataset.memberCount = String(players.length);
    formation.hidden = false;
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
      portrait.src = memberState.activeTransformation
        ? VANITAS_FORMS[memberState.activeTransformation]?.sprite || characters[player.character].sprite
        : characters[player.character].sprite;

      const details = document.createElement('div');
      details.className = 'coop-member-details';
      const heading = document.createElement('div');
      heading.className = 'coop-member-heading';
      const name = document.createElement('span');
      name.className = 'coop-member-name';
      name.textContent = player.name;
      const role = document.createElement('span');
      role.className = 'coop-member-role';
      role.textContent = player.name === characters[player.character].name
        ? (active ? 'Turno activo' : 'En espera')
        : characters[player.character].name;
      heading.append(name, role);

      const health = document.createElement('div');
      health.className = 'coop-member-health coop-member-resource-line';
      const createBar = (type, label, value, maximum) => {
        const safeValue = Math.max(0, value);
        const line = document.createElement('div');
        line.className = `rk-bar-line rk-bar-line--${type}`;
        const track = document.createElement('div');
        track.className = `rk-bar-frame rk-bar-frame--${type}`;
        track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-label', `${player.name} ${label}`);
        track.setAttribute('aria-valuemin', '0');
        track.setAttribute('aria-valuemax', String(maximum));
        track.setAttribute('aria-valuenow', String(safeValue));
        const inner = document.createElement('div');
        inner.className = 'rk-bar-inner';
        const fill = document.createElement('div');
        fill.className = 'rk-bar-fill';
        fill.style.width = `${Math.max(0, Math.min(1, safeValue / maximum)) * 100}%`;
        inner.append(fill);
        track.append(inner);
        const text = document.createElement('span');
        text.className = 'rk-bar-value';
        text.textContent = `${safeValue} / ${maximum}${type === 'mp' ? ' MP' : ''}`;
        line.append(track, text);
        return line;
      };
      health.append(createBar('hp', 'HP', memberState.hp, memberMaxHealth));

      const resources = document.createElement('div');
      resources.className = 'coop-member-resources';
      resources.setAttribute('aria-label', `${resource.value} de ${resource.maximum} ${resource.label}`);
      if (player.character === 'shooter') {
        resources.classList.add('coop-member-resource-line');
        const filledPips = Math.round(
          Math.max(0, Math.min(resource.maximum, resource.value)) / resource.maximum * 5,
        );
        for (let index = 0; index < 5; index++) {
          const pip = document.createElement('i');
          pip.className = `coop-resource-pip ${index === 0 ? 'coop-resource-pip--diamond' : 'coop-resource-pip--square'}${index < filledPips ? ' is-filled' : ''}`;
          pip.setAttribute('aria-hidden', 'true');
          resources.append(pip);
        }
        const resourceValue = document.createElement('span');
        resourceValue.className = 'coop-resource-value';
        resourceValue.textContent = `${resource.value}/${resource.maximum} ${resource.label}`;
        resources.append(resourceValue);
      } else {
        resources.classList.add('coop-member-resource-line');
        resources.append(createBar('mp', 'MP', resource.value, resource.maximum));
      }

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
      heading.append(statuses);
      details.append(heading, health, resources);
      const portraitFrame = document.createElement('div');
      portraitFrame.className = 'coop-member-portrait-frame';
      portraitFrame.append(portrait);
      wrapper.append(portraitFrame, details);
      return wrapper;
    }));
  }

  function renderPartyTurnOrder() {
    const order = getElementById('coop-turn-order');
    const players = party?.players || [{
      id: 'solo-player',
      name: getCharacterName(),
      character: currentCharacter,
    }];
    const activeIndex = party?.activeIndex || 0;
    const orderedPlayers = [...players.slice(activeIndex), ...players.slice(0, activeIndex)];
    const nodes = [];
    const addActor = (name, { active = false, enemyActor = false, sprite = '' } = {}) => {
      const item = document.createElement('li');
      item.className = `coop-turn-node${active ? ' is-active' : ''}${enemyActor ? ' is-enemy' : ''}`;
      item.title = name;
      item.setAttribute('aria-label', name);
      if (sprite) {
        const portrait = document.createElement('img');
        portrait.className = 'coop-turn-portrait';
        portrait.src = sprite;
        portrait.alt = '';
        portrait.setAttribute('aria-hidden', 'true');
        item.append(portrait);
      }
      nodes.push(item);
    };
    orderedPlayers.forEach((player, index) => {
      const member = [...getElementById('party-members').querySelectorAll('.coop-member')]
        .find(card => card.dataset.playerId === player.id);
      const sprite = member?.querySelector('.coop-member-portrait')?.src || '';
      addActor(player.name, { active: index === 0, sprite });
      if (!enemy?.b && index === 0) {
        addActor(enemy?.n || 'Enemigo', {
          enemyActor: true,
          sprite: getElementById('eimg').currentSrc || getElementById('eimg').src,
        });
        if (additionalEnemy) {
          const secondEnemyImage = getElementById('eimg2');
          addActor(additionalEnemy.n, {
            enemyActor: true,
            sprite: secondEnemyImage.currentSrc || secondEnemyImage.src,
          });
        }
      }
    });
    if (enemy?.b) {
      const enemyImage = getElementById('eimg');
      addActor(enemy.n, {
        enemyActor: true,
        sprite: enemyImage.currentSrc || enemyImage.src,
      });
    }
    order.replaceChildren(...nodes);
  }

  function rewriteCurrentEnemy() {
    if (currentCharacter !== 'vanitas' || enemy.b || companion || additionalEnemy) return false;

    const enemyImage = getElementById('eimg');
    companion = {
      name: enemy.n,
      sprite: enemyImage.currentSrc || enemyImage.src,
      hp: enemy.hp,
      mx: enemy.mx,
      damage: Math.max(1, Math.round(getPhysicalAttack() * (0.4 + (vanitasPath === 'curse' ? vanitasPathRank * .05 : 0)))),
    };
    spawnEnemy();
    renderInterface();
    return true;
  }

  function applyIncomingDamage(damage, routeToCompanion = true, attackKind = 'physical') {
    if (findStatusEffect(playerStatuses, 'invulnerable')) {
      return { recipient: 'invulnerable', damage: 0, absorbed: 0 };
    }
    if (activeTransformation === 'isomorphic' && attackKind === 'physical') {
      return { recipient: 'isomorphic-evade', damage: 0, absorbed: 0 };
    }
    if (isomorphicSingularityReady && attackKind === 'magical') {
      isomorphicSingularityReady = false;
      return { recipient: 'singularity', damage: 0, absorbed: 0 };
    }
    if (routeToCompanion && companion && isCompanionOwnerTurn()) {
      const companionName = companion.name;
      companion.hp -= damage;
      const defeated = companion.hp <= 0;
      if (defeated) companion = null;
      return { recipient: 'companion', companionName, damage, defeated };
    }

    let remainingDamage = damage;
    let absorbed = 0;
    let witchBarrierAbsorbed = 0;
    const witchBarrier = findStatusEffect(playerStatuses, 'witch-barrier');
    if (witchBarrier) {
      witchBarrierAbsorbed = Math.min(remainingDamage, witchBarrier.shield);
      witchBarrier.shield -= witchBarrierAbsorbed;
      remainingDamage -= witchBarrierAbsorbed;
      absorbed += witchBarrierAbsorbed;
      witchBarrier.label = `Barrera mágica ${witchBarrier.shield} PV`;
      if (witchBarrier.shield <= 0) removeStatusEffect(playerStatuses, 'witch-barrier');
    }

    const barrier = findStatusEffect(playerStatuses, 'barrier');
    const reduction = barrier?.reduction || 0;
    remainingDamage = Math.round(remainingDamage * (1 - reduction / 100));
    const barrierAbsorbed = barrier ? Math.min(remainingDamage, barrier.shield) : 0;
    remainingDamage -= barrierAbsorbed;
    absorbed += barrierAbsorbed;

    if (barrier) {
      barrier.reduction = 0;
      barrier.shield -= barrierAbsorbed;
      barrier.label = `Barrera ${barrier.shield} PV`;
      if (barrier.shield <= 0) removeStatusEffect(playerStatuses, 'barrier');
    }
    if (remainingDamage > 0) hp -= remainingDamage;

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

  function isCompanionOwnerTurn() {
    return !party || party.players[party.activeIndex]?.character === 'vanitas';
  }

  function applyBossAttackEffect(attack, damageResult) {
    if (!attack || damageResult.recipient !== 'player' || damageResult.damage <= 0) return '';
    const messages = [];
    if (attack.manaDrain) {
      const drainedMana = Math.min(mp, attack.manaDrain);
      mp -= drainedMana;
      if (drainedMana) messages.push(`pierdes ${drainedMana} MP`);
    }
    if (attack.status) {
      addStatusEffect(playerStatuses, {
        ...attack.status,
        sourceSkill: enemy.n,
        damageTypes: [],
        attackType: 'mag',
        deferFirstTick: true,
      });
      messages.push(`sufres ${attack.status.label.toLowerCase()}`);
    }
    return messages.length ? `El ataque te alcanza: ${messages.join(' y ')}.` : '';
  }

  function applyBossAttackToOtherPartyMembers(incomingDamage, attackKind, attack, effectsApplied = new Set()) {
    const results = [];
    const defeated = [];
    forEachOtherPartyMemberState((memberState, player) => {
      const damage = typeof incomingDamage === 'function'
        ? incomingDamage(memberState, player)
        : incomingDamage;
      const result = applyPartyIncomingDamage(memberState, damage, attackKind);
      const hitPlayer = result.recipient === 'player' && result.damage > 0;
      const applyManaDrainOnBlock = attack?.applyManaDrainOnBlock
        && result.recipient !== 'singularity';
      if (attack && !effectsApplied.has(player.id) && (hitPlayer || applyManaDrainOnBlock)) {
        if (attack.manaDrain) memberState.mp = Math.max(0, memberState.mp - attack.manaDrain);
        if (attack.status) {
          addStatusEffect(memberState.playerStatuses, {
            ...attack.status,
            sourceSkill: enemy.n,
            damageTypes: [],
            attackType: 'mag',
            deferFirstTick: true,
          });
        }
        effectsApplied.add(player.id);
      }

      let revived = false;
      if (memberState.hp <= 0) {
        if ((memberState.bag.fen || 0) > 0) {
          memberState.bag.fen--;
          memberState.hp = Math.ceil(getPartyMemberMaxHealth(memberState, player.character) / 2);
          revived = true;
        } else {
          defeated.push(player.name);
        }
      }
      results.push({ player, result, revived });
    });
    return { results, defeated };
  }

  function getPartyBossDamageMessage(results) {
    const details = results.map(({ player, result, revived }) => {
      let outcome = result.damage
        ? `recibe ${result.damage} PV de daño`
        : result.totalAbsorbed
          ? `bloquea ${result.totalAbsorbed} PV`
          : 'evita el daño';
      if (revived) outcome += ' y la pluma de fénix la devuelve al combate';
      return `${player.name}: ${outcome}`;
    });
    return `El ataque alcanza también a tus compañeros: ${details.join('; ')}.`;
  }

  async function reportPartyBossAttack(attackResult) {
    if (!attackResult?.results.length) return true;
    renderInterface();
    await typeMessage(getPartyBossDamageMessage(attackResult.results));
    if (attackResult.defeated.length) {
      await typeMessage(`${attackResult.defeated.join(' y ')} cae en combate.`);
      await lose(attackResult.defeated.join(' y '));
      return false;
    }
    return true;
  }

  function getIncomingDamageMessage(result) {
    if (result.recipient === 'invulnerable') return `${getCharacterName()} no recibe daño gracias al Bastión del Señor.`;
    if (result.recipient === 'isomorphic-evade') return 'Vanitas se desfasa y el ataque físico atraviesa su forma.';
    if (result.recipient === 'singularity') return 'El Horizonte de Sucesos absorbe el ataque mágico.';
    const witchBarrierMessage = result.witchBarrierAbsorbed
      ? `La barrera mágica absorbe ${result.witchBarrierAbsorbed} de daño${result.witchBarrierBroken ? ' y se rompe' : ''}. `
      : '';
    const barrierMessage = result.absorbed
      ? `La barrera absorbe ${result.absorbed} de daño${result.barrierBroken ? ' y se rompe' : ''}. `
      : '';
    if (result.recipient === 'barrier') return `${witchBarrierMessage}${barrierMessage}${getCharacterName()} no recibe daño.`;
    if (result.recipient === 'player') return `${witchBarrierMessage}${barrierMessage}${getCharacterName()} recibe ${result.damage} de daño.`;
    return result.defeated
      ? `${result.companionName} recibe ${result.damage} de daño y cae. La reescritura termina.`
      : `${result.companionName} recibe ${result.damage} de daño.`;
  }

  async function companionAttack() {
    if (!companion) return;

    const companionDamage = Math.max(1, Math.round(companion.damage * (frenzyTurns ? 2 : 1)));
    const damageResult = dealEnemyDamage(companionDamage, {
      skill: companion.name,
      attackType: 'fis',
    });
    playAnimation(getElementById('en'), 'hit');
    renderInterface();
    const reflectionMessage = damageResult.reflectedDamage
      ? ` El Jefe refleja ${damageResult.reflectedDamage} de daño.`
      : '';
    await typeMessage(`${companion.name} te cubre y causa ${damageResult.damage} de daño.${reflectionMessage}`);

  }

  async function tickDamageStatuses(
    statuses,
    targetLabel,
    applyDamage,
    { tickDurations = true, render = true } = {},
  ) {
    for (const effect of [...statuses]) {
      if (shouldTickStatusDamage(effect)) {
        const damageResult = applyDamage(effect.damage, effect);
        const damageDealt = typeof damageResult === 'number' ? damageResult : damageResult.damage;
        if (render) renderInterface();
        const damageMessage = typeof damageResult === 'number'
          ? `${targetLabel} sufre ${effect.damage} de ${effect.label.toLowerCase()}.`
          : `${targetLabel} sufre ${effect.label.toLowerCase()}. ${getIncomingDamageMessage(damageResult)}`;
        await typeMessage(damageMessage);
        if (currentCharacter === 'varek' && targetLabel === enemy.n && effect.id === 'bleed' && damageDealt > 0) {
          recordPlayerRecovery();
          const restoredHealth = restoreHealth(damageDealt);
          mp = Math.min(getMaxMana(), mp + 1);
          if (render) renderInterface();
          await typeMessage(`Alimentación Vampírica: Varek recupera ${restoredHealth} PV y 1 MP.`);
        }
      }

      if (tickDurations && effect.turns !== undefined && effect.id !== 'frenzy') {
        if (tickStatusDuration(effect)) removeStatusEffect(statuses, effect.id);
      }
    }
  }

  async function finishPlayerTurn({ tickPlayerDamage = false } = {}) {
    if (tickPlayerDamage) {
      await tickDamageStatuses(
        playerStatuses,
        getCharacterName(),
        damage => applyIncomingDamage(damage, false, 'status'),
        { tickDurations: false },
      );
    }

    for (const statusId of tickStatusDurations(playerStatuses)) {
      removeStatusEffect(playerStatuses, statusId);
    }

    if (frenzyTurns > 0) {
      const restoredMana = Math.min(5, getMaxMana() - mp);
      mp += restoredMana;
      frenzyTurns--;
      const frenzyStatus = findStatusEffect(playerStatuses, 'frenzy');
      if (frenzyStatus) frenzyStatus.turns = frenzyTurns;
      if (frenzyTurns === 0) {
        removeStatusEffect(playerStatuses, 'frenzy');
        corruption = 0;
        nextCorruptionGain = 5;
        await typeMessage('El frenesí se apaga. Vanitas vuelve a dominar el Libro.');
      } else if (restoredMana > 0) {
        await typeMessage(`El frenesí restaura ${restoredMana} MP.`);
      }
    }
  }

  function createIsomorphicCellActions(onSelect) {
    const form = VANITAS_FORMS.isomorphic;
    return form.skills.map(skill => ({
      t: `<span class="ic">${createSkillIconMarkup(skill)}</span>${skill.n}`,
      s: `Corte ${5 - transformationTurns}/4 · ${transformationTurns} turno${transformationTurns === 1 ? '' : 's'} restante${transformationTurns === 1 ? '' : 's'}`,
      d: transformationTurns < 1,
      rarity: 'white',
      className: 'isomorphic-cell',
      f: () => onSelect(skill),
      h: () => showActionDetails(
        skill.d,
        `${Math.max(1, Math.round(
          (getPhysicalAttack() + getMagicAttack() * .5) * getAffinityMultiplier(enemy, 'Blanco'),
        ))} daño base`,
        null,
        {
          name: skill.n,
          type: skill.t || 'Blanco',
          cost: '0 MP',
        },
      ),
    }));
  }

  async function expireIsomorphicForm() {
    if (activeTransformation !== 'isomorphic' || transformationTurns > 0) return null;
    await playIsomorphicCinematic('finish');
    return restoreVanitasForm();
  }

  async function activateIsomorphicForm(skill) {
    const form = VANITAS_FORMS.isomorphic;
    if (currentCharacter !== 'vanitas' || !isomorphicFormUnlocked
      || level < form.unlockLevel || isomorphicFormUsed) {
      renderInterface();
      showCombatActions();
      setCombatMessage('La Forma Isomorfa está bloqueada o ya fue consumida en esta partida.');
      return;
    }

    lockCombatControls();
    RunTracker.recordSkillUse({ type: skill.t, setup: true, name: skill.n });
    isomorphicFormUsed = true;
    isomorphicEchoDamage = 0;
    isomorphicRetrocausalChain = 0;
    isomorphicLastCell = null;
    await partyActionListener?.({ kind: 'skill', name: skill.n });
    const activatedForm = transformVanitas('isomorphic');
    if (!activatedForm) {
      isomorphicFormUsed = false;
      renderInterface();
      showCombatActions();
      return;
    }

    const playerImage = getElementById('kimg');
    playerImage.onerror = () => {
      playerImage.onerror = null;
      playerImage.src = './sprites/bard.png';
    };
    playerImage.src = activatedForm.transformSprite;
    playerImage.alt = 'Vanitas, activando la Forma Isomorfa';
    await Promise.all([
      playIsomorphicCinematic('activation'),
      typeMessage('¡Vanitas despliega el teseracto de luz blanca!', 350),
    ]);
    playerImage.onerror = () => {
      playerImage.onerror = null;
      playerImage.src = './sprites/bard.png';
    };
    playerImage.src = activatedForm.sprite;
    playerImage.alt = `Vanitas, ${activatedForm.name}`;
    getElementById('kw').classList.remove('isomorphic-awakening');
    startIsomorphicIdle();
    renderInterface();
    await typeMessage('Elige la primera celda del hipercubo.');

    getElementById('bagb').disabled = true;
    getElementById('return-menu').disabled = true;
    const selectedCell = await new Promise(resolve => {
      renderActionMenu(createIsomorphicCellActions(resolve));
    });
    await useIsomorphicCell(selectedCell);
  }

  async function useIsomorphicCell(skill) {
    if (activeTransformation !== 'isomorphic' || transformationTurns < 1 || enemy.hp <= 0) return;
    lockCombatControls();
    RunTracker.recordSkillUse({ type: skill.t, setup: false, name: skill.n });
    await partyActionListener?.({ kind: 'skill', name: skill.n });

    if (isomorphicEchoDamage > 0) {
      await playIsomorphicCellEffect('causality_loop_ghost');
      const echoDamage = isomorphicEchoDamage;
      isomorphicEchoDamage = 0;
      const echoResult = dealEnemyDamage(echoDamage, {
        types: ['Blanco'],
        skill: 'Réplica de causalidad',
      });
      await typeMessage(`La cicatriz temporal repite ${echoResult.damage} de daño.`);
      if (enemy.hp <= 0) {
        await finishPlayerTurn();
        return win();
      }
    }

    const cell = skill.isomorphicCell;
    const repeatsRetrocausality = cell === 'retrocausality' && isomorphicLastCell === cell;
    isomorphicRetrocausalChain = cell === 'retrocausality'
      ? repeatsRetrocausality ? Math.min(3, isomorphicRetrocausalChain + 1) : 0
      : 0;
    const cellAnimation = cell === 'retrocausality'
      ? `retrocausality${isomorphicRetrocausalChain ? `_depth${isomorphicRetrocausalChain + 1}` : ''}`
      : cell === 'superposition' || cell === 'entropy' ? '' : cell.replace(/-/g, '_');
    const cellCinematic = playIsomorphicCinematic('hypercube', cellAnimation);
    await typeMessage(`¡Vanitas rota hacia ${skill.n}!`, 220);
    playAnimation(getElementById('kw'), 'isomorphic-cut');
    const combatEffectPlayback = playCombatEffect(skill);
    await Promise.all([
      cellCinematic,
      combatEffectPlayback instanceof Promise ? combatEffectPlayback : Promise.resolve(),
    ]);

    const guaranteedHit = cell === 'simultaneity';
    if (!guaranteedHit && Math.random() * 100 >= skill.a) {
      await typeMessage(`${enemy.n} evita el corte.`);
    } else {
      const baseDamage = Math.max(1, Math.round(getPhysicalAttack() + getMagicAttack() * .5));
      const affinity = getAffinityMultiplier(enemy, 'Blanco');
      let damageMultiplier = 1;
      if (cell === 'retrocausality') damageMultiplier += isomorphicRetrocausalChain * .25;
      if (cell === 'simultaneity') damageMultiplier = .5;
      if (cell === 'event-horizon') {
        damageMultiplier += .25;
        isomorphicSingularityReady = true;
      }
      if (cell === 'superposition') {
        const parallelCuts = 1 + Math.floor(Math.random() * 3);
        damageMultiplier += .3 * (parallelCuts - 1);
        const superpositionAnimation = playIsomorphicCellEffect(`superposition_${parallelCuts}`);
        await typeMessage(`El corte se superpone en ${parallelCuts} trayectoria${parallelCuts === 1 ? '' : 's'}.`);
        await superpositionAnimation;
      }
      const damage = Math.max(1, Math.round(baseDamage * damageMultiplier * affinity));
      const result = dealEnemyDamage(damage, {
        types: ['Blanco'],
        skill: skill.n,
        attackType: 'mag',
      });
      renderInterface();
      await typeMessage(`El corte espacial inflige ${result.damage} de daño.`);

      if (enemy.hp > 0 && cell === 'entropy') {
        const entropyRoll = 1 + Math.floor(Math.random() * 20);
        await playIsomorphicCellEffect(entropyRoll <= 7 ? 'entropy' : 'entropy_resist');
        if (entropyRoll <= 7) {
          enemy.attack = Math.max(1, Math.round(enemy.attack * .8));
          await typeMessage(`Entropía ${entropyRoll}/20: el equipo del enemigo se fractura y su ataque baja un 20%.`);
        } else {
          await typeMessage(`Entropía ${entropyRoll}/20: el equipo resiste el desgaste.`);
        }
      } else if (enemy.hp > 0 && cell === 'dilation') {
        stun = 1;
        await typeMessage(`${enemy.n} queda detenido en el tiempo y pierde su siguiente turno.`);
      } else if (enemy.hp > 0 && cell === 'causality-loop') {
        isomorphicEchoDamage = Math.max(1, Math.round(result.damage * .4));
      } else if (enemy.hp > 0 && cell === 'void-decay') {
        enemy.attack = Math.max(1, Math.round(enemy.attack * .85));
        await typeMessage(`El vacío disipa su energía: el ataque de ${enemy.n} baja un 15%.`);
      }
    }

    isomorphicLastCell = cell;
    transformationTurns--;
    updateIsomorphicTurnCounter();
    if (enemy.hp > 0) {
      await enemyTurn();
      const expiredForm = await expireIsomorphicForm();
      if (expiredForm) {
        renderInterface();
        await typeMessage(`${expiredForm.name} se agrieta y vuelve a la forma normal.`);
        if (enemy.hp > 0 && hp > 0) showCombatActions();
      }
    } else {
      const expiredForm = await expireIsomorphicForm();
      if (expiredForm) renderInterface();
      await finishPlayerTurn();
      renderInterface();
      await win();
    }
  }

  function showCombatActions() {
    preloadEquippedCombatSpriteAnimations();
    additionalEnemyActedThisTurn = false;
    if (!getElementById('log').classList.contains('is-corrupted')) setCombatMessage('');
    showActionDetails(
      activeTransformation === 'isomorphic'
        ? `Elige una celda. La forma termina en ${transformationTurns} turnos.`
        : 'Elige un ataque.',
      '—',
    );
    getElementById('bagb').disabled = activeTransformation === 'isomorphic';

    if (activeTransformation === 'isomorphic') {
      renderActionMenu(createIsomorphicCellActions(skill => castSkill(skill)), 'skill-fan');
      saveAvailable = true;
      getElementById('return-menu').disabled = true;
      return;
    }

    const skillActions = activeSkills.map(skill => {
      const manaCost = skill.allManaCost ? mp : skill.book && frenzyTurns > 0 ? 0 : skill.c;
      const ammoCost = skill.ammoCost || 0;
      const rewriteBlocked = skill.rewrite && (companion || enemy.b || additionalEnemy);
      const isSupportSkill = Boolean(
        skill.baraja || skill.barrier || skill.heal || skill.critNext || skill.luckNext
        || skill.allManaCost || skill.fullHeal || skill.healPercent || skill.cleanse || skill.sleep || skill.invulnerable,
      );
      return {
        t: `<span class="ic">${createSkillIconMarkup(skill)}</span>${skill.n}`,
        s: rewriteBlocked
          ? `${skill.dt} · ${companion ? 'Aliado activo' : enemy.b ? 'Jefe inmune' : 'Combate doble'}`
          : `${skill.isShot ? 'Disparo · ' : ''}${skill.dt} · ${ammoCost ? `Balas ${ammoCost} · ` : ''}MP ${manaCost}`,
        rarity: skill.rarity,
        sabotageKind: 'skill',
        sabotageId: skill.n,
        d: mp < manaCost || (skill.allManaCost && mp === 0)
          || (ammoCost > 0 && shooterAmmo < ammoCost) || rewriteBlocked,
        f: () => castSkill(skill),
        h: () => {
          const cost = [
            manaCost > 0 ? `${manaCost} MP` : '',
            ammoCost > 0 ? `${ammoCost} Balas` : '',
          ].filter(Boolean).join(' · ') || 'Sin coste';
          if (isSupportSkill) {
            showActionDetails(skill.d, '—', skill.cooldown || null, {
              name: skill.n,
              type: 'Apoyo',
              cost,
            });
            return;
          }
          const multiplier = getSkillAffinityMultiplier(skill);
          const skillAttackPower = getSkillAttackPower(skill);
          const baseDamage = (skill.directMultiplier ? skill.directMultiplier * getPhysicalAttack() : skill.p * skillAttackPower / 10)
            * getShotDamageMultiplier(skill);
          const progressionMultiplier = getSkillProgressionMultiplier(skill);
          const minimumDamage = Math.max(1, Math.round(baseDamage * progressionMultiplier * .85 * multiplier));
          const maximumDamage = Math.max(1, Math.round(baseDamage * progressionMultiplier * 1.15 * multiplier));
          const damageTypes = getSkillDamageTypes(skill).join(' + ');
          const description = `${skill.d}\nTipo: ${damageTypes} · ${getAffinityLabel(multiplier)} (x${multiplier.toFixed(2)})`;
          showActionDetails(description, `${minimumDamage}–${maximumDamage}`, skill.cooldown || null, {
            name: skill.n,
            type: damageTypes,
            cost,
          });
        },
      };
    });

    const isomorphicForm = VANITAS_FORMS.isomorphic;
    if (currentCharacter === 'vanitas' && isomorphicFormUnlocked
      && level >= isomorphicForm.unlockLevel) {
      const activation = isomorphicForm.activation;
      skillActions.push({
        t: `<span class="ic">${createSkillIconMarkup({
          ...activation,
          icon: isomorphicFormUsed ? isomorphicForm.spentIcon : isomorphicForm.icon,
        })}</span>${activation.n}`,
        s: isomorphicFormUsed ? 'Consumida · una vez por partida' : 'Nivel 85 · forma de cuatro turnos',
        d: isomorphicFormUsed,
        rarity: activation.rarity,
        className: isomorphicFormUsed ? 'isomorphic-spent' : 'isomorphic-ready',
        f: () => castSkill(activation),
        h: () => showActionDetails(
          isomorphicFormUsed
            ? 'La Forma Isomorfa ya fue usada en esta partida.'
            : activation.d,
          isomorphicFormUsed ? 'Agotada' : '4 cortes',
          null,
          {
            name: activation.n,
            type: 'Transformación',
            cost: '—',
          },
        ),
      });
    }

    renderActionMenu(skillActions, 'skill-fan');
    saveAvailable = true;
    getElementById('return-menu').disabled = false;
  }

  getElementById('bagb').onclick = openInventoryModal;

  function openInventoryModal() {
    if (!inventoryUiInitialized) {
      initInventoryUI(getElementById('inventory-modal'));
      inventoryUiInitialized = true;
    }
    setInventoryTab('items');
    renderInventory();
    const modal = getElementById('inventory-modal');
    modal.hidden = false;
    getElementById('c').classList.add('inventory-open');
    getElementById('inventory-close').focus();
  }

  function closeInventoryModal() {
    getElementById('inventory-modal').hidden = true;
    getElementById('c').classList.remove('inventory-open');
    if (inventoryLoadoutChanged) {
      inventoryLoadoutChanged = false;
      showCombatActions();
    }
    getElementById('bagb').focus();
  }

  function renderInventory() {
    let activePath = vanitasPath === 'blessing'
      ? `Bendición · rango ${vanitasPathRank}`
      : vanitasPath === 'curse'
        ? `Maldición · rango ${vanitasPathRank}`
        : currentCharacter === 'vanitas' ? 'Elige una ruta en la ronda 11'
          : currentCharacter === 'varek'
            ? varekPath === 'ludopata' ? `Ruta del Ludópata · rango ${varekPathRank}`
              : varekPath === 'baskerville' ? `Ruta del Baskerville · rango ${varekPathRank}`
                : 'Elige una ruta en la ronda 11'
                : currentCharacter === 'solaris'
                  ? solarisPath === 'crusader' ? 'Ruta del Cruzado'
                    : solarisPath === 'warden' ? 'Ruta del Custodio'
                      : 'Elige una ruta en la ronda 11'
                  : currentCharacter === 'jeanne'
                    ? jeannePath === 'tower' ? 'Ruta de la Torre'
                      : jeannePath === 'star' ? 'Ruta de la Estrella'
                        : 'Elige una ruta en la ronda 11'
                    : 'Sin ruta elegida';
    if (currentCharacter === 'vanitas' && isomorphicFormUnlocked) {
      activePath += ' · Melodía de la Calamidad';
    }

    const portrait = document.createElement('img');
    portrait.className = 'inventory-portrait-image';
    portrait.src = currentCharacter === 'vanitas'
      ? './sprites/bardicon.jpeg'
      : currentCharacter === 'jeanne' ? './sprites/witchicon.jpeg'
        : currentCharacter === 'varek' ? './sprites/gamblericon.jpeg'
          : currentCharacter === 'shooter' ? './sprites/shootericon.jpg' : './sprites/knighticon.jpeg';
    portrait.alt = `${getCharacterName()}, retrato de inventario`;
    getElementById('inventory-portrait').replaceChildren(portrait);
    getElementById('inventory-character').textContent = getCharacterName();
    getElementById('inventory-hp').textContent = `${Math.max(0, hp)}/${getMaxHealth()}`;
    getElementById('inventory-mp').textContent = `${mp}/${getMaxMana()}`;
    setInventoryGauge('inventory-hp', hp, getMaxHealth());
    setInventoryGauge('inventory-mp', mp, getMaxMana());
    getElementById('inventory-physical-attack').textContent = String(getPhysicalAttack());
    getElementById('inventory-magic-attack').textContent = String(getMagicAttack());
    getElementById('inventory-defense').textContent = String(getDefense());
    getElementById('inventory-crit').textContent = `${Math.round(getCriticalChancePercent())}%`;
    getElementById('inventory-extra-label').textContent = currentCharacter === 'solaris'
      ? 'Nº de parries'
      : currentCharacter === 'jeanne' ? 'Regen. de maná'
        : currentCharacter === 'varek' ? 'Daño de sangrado'
          : currentCharacter === 'shooter' ? 'Puntería de disparo' : 'Libro de Vanitas';
    getElementById('inventory-extra').textContent = currentCharacter === 'vanitas'
      ? `+${bonuses.bookPower}%`
      : currentCharacter === 'jeanne' ? `+${getJeanneManaRegen()} MP/t`
        : currentCharacter === 'varek' ? `${varekPath === 'baskerville' ? varekPathRank * 10 : 0}%`
          : currentCharacter === 'shooter' ? `+${getShooterAimBonusPercent()}%`
            : String(1 + Math.floor(level / 5));
    getElementById('inventory-path').textContent = activePath;

    let availableItems = INVENTORY_ITEMS.filter(isAvailableToCurrentCharacter);
    const itemMalware = enemy?.counterBuild?.malwareTarget;
    if (itemMalware?.kind === 'item' && availableItems.some(item => item.id === itemMalware.id)
      && availableItems.length > 1 && bossTurnCount % 2 === 1) {
      const shift = bossTurnCount % availableItems.length || 1;
      availableItems = [...availableItems.slice(shift), ...availableItems.slice(0, shift)];
    }
    hideTip();
    inventoryItemIndex = new Map(availableItems.map(item => [item.id, item]));
    if (!inventoryItemIndex.has(inventorySelectedItem)) inventorySelectedItem = null;

    const itemCards = Array.from({ length: 20 }, (_, slotIndex) => {
      const item = availableItems[slotIndex];
      if (!item) {
        const emptySlot = document.createElement('div');
        emptySlot.className = 'slot slot--empty';
        emptySlot.setAttribute('aria-hidden', 'true');
        return emptySlot;
      }

      const count = bag[item.id] || 0;
      const grade = ITEM_GRADES[item.id] || 'common';
      const sabotaged = isCounterBuildActionJammed('item', item.id);
      const selected = item.id === inventorySelectedItem;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `slot slot--item${count <= 0 ? ' is-spent' : ''}${selected ? ' is-selected' : ''}${sabotaged ? ' is-sabotaged' : ''}`;
      cell.style.setProperty('--rc', RARITY_COLORS[grade]);
      cell.dataset.itemId = item.id;
      cell.setAttribute('aria-pressed', String(selected));
      cell.setAttribute('aria-label', sabotaged
        ? `${item.name}, cantidad ${count}: botón infectado; límpialo para gastar un turno.`
        : `${item.name}, cantidad ${count}: ${getInventoryItemDescription(item)}`);

      const iconUrl = getItemIconURL(item.id);
      if (iconUrl) {
        const icon = document.createElement('img');
        icon.className = 'slot-icon';
        icon.src = iconUrl;
        icon.alt = '';
        cell.append(icon);
      } else {
        const glyph = document.createElement('span');
        glyph.className = 'slot-glyph';
        glyph.textContent = item.name.charAt(0);
        cell.append(glyph);
      }
      const badge = document.createElement('span');
      badge.className = 'slot-count';
      badge.textContent = String(count);
      cell.append(badge);

      setTip(cell, buildItemTip(item, count, grade, sabotaged));
      cell.addEventListener('click', () => selectInventoryItem(item.id));
      cell.addEventListener('dblclick', () => {
        selectInventoryItem(item.id);
        activateSelectedInventoryItem();
      });
      return cell;
    });

    getElementById('inventory-items').replaceChildren(...itemCards);
    renderInventorySelection();
    renderInventorySkillTree();
  }

  function setInventoryGauge(outputId, value, max) {
    const gauge = getElementById(outputId).closest('.gauge');
    const percent = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
    gauge.style.setProperty('--fill', `${percent}%`);
  }

  function getItemPreview(itemId) {
    if (itemId === 'pot' || itemId === 'sup') {
      const reduction = enemy?.counterBuild?.healingReduction || 0;
      const maxHealth = getMaxHealth();
      const current = Math.max(0, hp);
      const amount = Math.round(maxHealth * getItemHealingRate(itemId) * (1 - reduction));
      const restored = Math.min(Math.max(0, maxHealth - current), amount);
      return {
        tone: 'hp',
        from: current,
        to: current + restored,
        max: maxHealth,
        note: restored <= 0 ? 'La vida ya está al máximo.' : reduction > 0 ? 'El enemigo reduce la curación.' : '',
      };
    }
    if (itemId === 'eter') {
      const maxMana = getMaxMana();
      const restored = Math.min(10, Math.max(0, maxMana - mp));
      return {
        tone: 'mp',
        from: mp,
        to: mp + restored,
        max: maxMana,
        note: restored <= 0 ? 'El maná ya está al máximo.' : '',
      };
    }
    return null;
  }

  function buildItemTip(item, count, grade, sabotaged) {
    const tip = {
      id: `item:${item.id}`,
      name: item.name,
      color: RARITY_COLORS[grade],
      grade: RARITY_LABELS[grade],
      kind: getCategoryLabel(item.category),
      body: getInventoryItemDescription(item),
      lines: [['En mochila', `×${count}`]],
      hint: sabotaged
        ? 'Infectado: límpialo para gastar un turno.'
        : item.category === 'passive'
          ? 'Se activa sola cuando caes.'
          : 'Clic: elegir · Doble clic: usar · [Z] ocultar',
    };
    const preview = getItemPreview(item.id);
    if (preview) {
      tip.secondTitle = 'Efecto en el héroe';
      tip.effect = preview;
      if ((item.id === 'pot' || item.id === 'sup') && enemy?.counterBuild?.mimicNextHealing) {
        tip.effect.note = 'Cuidado: el frasco puede ser un Mimic.';
      }
    }
    return tip;
  }

  function buildSkillTip(skill, hint) {
    const rarity = skill.rarity && Object.hasOwn(RARITY_LABELS, skill.rarity) ? skill.rarity : 'common';
    const kinds = {
      fis: 'Habilidad física', mag: 'Habilidad mágica', blood: 'Habilidad de sangre',
      mix: 'Habilidad mixta', sup: 'Habilidad de apoyo',
    };
    const table = [];
    if (skill.p !== undefined) table.push(['Poder', String(skill.p)]);
    if (skill.a !== undefined) table.push(['Precisión', `${skill.a}%`]);
    if (skill.c !== undefined) table.push(['Coste', `${skill.c} MP`]);
    if (skill.dt) table.push(['Daño', skill.dt]);
    return {
      id: `skill:${skill.id ?? skill.n}`,
      name: skill.n,
      color: RARITY_COLORS[rarity],
      grade: RARITY_LABELS[rarity],
      kind: skill.isShot ? 'Ataque de disparo' : kinds[skill.t] || 'Habilidad',
      body: skill.d || '',
      hint,
      secondTitle: 'Rendimiento',
      table,
    };
  }

  function getInventoryUseState(item) {
    const count = bag[item.id] || 0;
    const sabotaged = isCounterBuildActionJammed('item', item.id);
    return {
      count,
      sabotaged,
      label: sabotaged ? 'Limpiar infección'
        : item.id === 'ammoBox' ? 'Recargar'
          : item.category === 'passive' ? 'Pasivo'
          : item.category === 'upgrade' ? 'Aplicar mejora' : 'Usar',
      disabled: !sabotaged && (count <= 0
        || item.category === 'passive'
        || (item.id === 'bookInk' && currentCharacter !== 'vanitas')
        || (item.id === 'ammoBox' && shooterAmmo >= 6)),
    };
  }

  function selectInventoryItem(itemId) {
    inventorySelectedItem = itemId;
    getElementById('inventory-items').querySelectorAll('.slot--item').forEach(cell => {
      const selected = cell.dataset.itemId === itemId;
      cell.classList.toggle('is-selected', selected);
      cell.setAttribute('aria-pressed', String(selected));
    });
    renderInventorySelection();
  }

  function renderInventorySelection() {
    const note = getElementById('inventory-selected');
    const useButton = getElementById('inventory-use');
    const item = inventoryItemIndex.get(inventorySelectedItem);
    if (!item) {
      note.textContent = 'Elige un objeto para ver qué hace.';
      useButton.textContent = 'Usar';
      useButton.disabled = true;
      return;
    }
    const state = getInventoryUseState(item);
    note.textContent = `${item.name} ×${state.count}. ${getInventoryItemDescription(item)}`;
    useButton.textContent = state.label;
    useButton.disabled = state.disabled;
  }

  async function activateSelectedInventoryItem() {
    const item = inventoryItemIndex.get(inventorySelectedItem);
    if (!item) return;
    const state = getInventoryUseState(item);
    if (state.disabled) return;
    if (state.sabotaged) return cleanSabotagedAction();
    return useInventoryItem(item.id);
  }

  function renderInventorySkillTree() {
    inventorySkillSlot = Math.max(0, Math.min(activeSkills.length - 1, inventorySkillSlot));
    const equippedSkills = document.getElementById('inventory-equipped');
    equippedSkills.replaceChildren(...activeSkills.map((skill, slotIndex) => {
      const slotButton = document.createElement('button');
      slotButton.type = 'button';
      slotButton.className = `equipped-skill${slotIndex === inventorySkillSlot ? ' is-selected' : ''}`;
      applySkillRarity(slotButton, skill);
      const rarity = skill.rarity && Object.hasOwn(RARITY_COLORS, skill.rarity) ? skill.rarity : 'common';
      slotButton.style.setProperty('--rc', RARITY_COLORS[rarity]);
      slotButton.setAttribute('aria-pressed', String(slotIndex === inventorySkillSlot));
      slotButton.innerHTML = `<span class="equipped-skill-slot">${slotIndex + 1}</span><span class="ic">${createSkillIconMarkup(skill)}</span><span class="equipped-skill-name"></span><small>MP ${skill.c}</small>`;
      slotButton.querySelector('.equipped-skill-name').textContent = skill.n;
      setTip(slotButton, buildSkillTip(skill, `Espacio ${slotIndex + 1} · clic para cambiarla`));
      slotButton.addEventListener('click', () => {
        inventorySkillSlot = slotIndex;
        getElementById('inventory-grimoire-status').textContent = `Espacio ${slotIndex + 1} seleccionado. Elige una rama para cambiar la habilidad.`;
        renderInventorySkillTree();
      });
      return slotButton;
    }));

    const skillTree = document.getElementById('inventory-skills');
    const status = document.getElementById('inventory-grimoire-status');
    if (!status.textContent) {
      status.textContent = `Elige una habilidad del árbol para equiparla en el espacio ${inventorySkillSlot + 1}.`;
    }

    const tree = document.createElement('div');
    tree.className = 'skill-tree';
    const root = document.createElement('header');
    root.className = 'skill-tree-root';
    const rootTitle = document.createElement('strong');
    rootTitle.textContent = `${getCharacterName()} · Nivel ${level}`;
    const rootSubtitle = document.createElement('span');
    rootSubtitle.textContent = 'Árbol de habilidades';
    root.append(rootTitle, rootSubtitle);
    tree.append(root);

    const starterLines = getStarterSkillLines();
    const starterDefinitions = getStarterSkillDefinitions();
    const currentTier = getSkillTier();
    const starterTierLevel = tier => currentCharacter === 'varek'
      ? tier === 0 ? 1 : tier * 10
      : [1, 10, 25, 45][tier];
    const starterSkillTotal = starterLines.reduce((total, line) => total + line.length, 0);
    const unlockedStarterSkills = starterLines.reduce(
      (total, line) => total + Math.min(line.length, Math.max(0, currentTier + 1)),
      0,
    );
    const nextTier = currentTier + 1;
    const maxTierCount = Math.max(0, ...starterLines.map(line => line.length));

    const progress = document.createElement('section');
    progress.className = 'skill-tree-progress';
    progress.setAttribute('aria-label', 'Progreso de técnicas iniciales');
    const progressCopy = document.createElement('div');
    progressCopy.className = 'skill-tree-progress-copy';
    const progressTitle = document.createElement('strong');
    progressTitle.textContent = 'Técnicas iniciales · progreso';
    const progressSummary = document.createElement('span');
    progressSummary.textContent = nextTier < maxTierCount
      ? `${unlockedStarterSkills}/${starterSkillTotal} hitos · Próximo nivel ${starterTierLevel(nextTier)}`
      : `${unlockedStarterSkills}/${starterSkillTotal} hitos · Todas las técnicas iniciales desbloqueadas`;
    progressCopy.append(progressTitle, progressSummary);
    const progressTrack = document.createElement('div');
    progressTrack.className = 'skill-tree-progress-track';
    progressTrack.setAttribute('role', 'progressbar');
    progressTrack.setAttribute('aria-label', 'Hitos de técnicas iniciales desbloqueados');
    progressTrack.setAttribute('aria-valuemin', '0');
    progressTrack.setAttribute('aria-valuemax', String(starterSkillTotal));
    progressTrack.setAttribute('aria-valuenow', String(unlockedStarterSkills));
    const progressFill = document.createElement('span');
    progressFill.style.setProperty('--progress', `${starterSkillTotal
      ? (unlockedStarterSkills / starterSkillTotal) * 100
      : 0}%`);
    progressTrack.append(progressFill);
    progress.append(progressCopy, progressTrack);
    tree.append(progress);

    const learnedSkills = new Map();
    [...unlockedSkills, ...activeSkills.filter(skill => skill.id && !skill.starter)].forEach(skill => {
      const existing = learnedSkills.get(skill.id);
      if (!existing || (skill.evolutionStage || 0) > (existing.evolutionStage || 0)) {
        learnedSkills.set(skill.id, skill);
      }
    });
    const learned = [...learnedSkills.values()];
    const branchLabels = {
      fis: 'Técnicas físicas',
      mag: 'Técnicas mágicas',
      blood: 'Técnicas de sangre',
      mix: 'Técnicas mixtas',
      sup: 'Técnicas de apoyo',
      book: 'Técnicas del Libro',
    };
    const routeLabels = {
      crusader: 'Cruzado',
      warden: 'Custodio',
      tower: 'Torre',
      star: 'Estrella',
      ludopata: 'Ludópata',
      baskerville: 'Baskerville',
    };
    const routeText = document.getElementById('inventory-path').textContent.trim();
    const selectedRoute = Object.entries(routeLabels)
      .find(([, label]) => routeText.toLocaleLowerCase('es').includes(label.toLocaleLowerCase('es')));
    const selectedRouteId = selectedRoute?.[0] || null;
    const selectedRouteName = selectedRoute?.[1] || null;
    const learnedBranches = new Map();
    learned
      .sort((first, second) => (first.minLevel || 1) - (second.minLevel || 1) || first.n.localeCompare(second.n, 'es'))
      .forEach(skill => {
        const key = skill.route ? `route:${skill.route}` : `type:${skill.t}`;
        if (!learnedBranches.has(key)) {
          learnedBranches.set(key, {
            label: skill.route ? `Ruta: ${routeLabels[skill.route] || skill.route}` : branchLabels[skill.t] || 'Otras técnicas',
            skills: [],
          });
        }
        learnedBranches.get(key).skills.push(skill);
      });

    const palette = ['#e7bac5', '#b9c9e8', '#b9d8c2', '#ecd39c', '#ccb8e3', '#a8d7ce'];
    const radialMap = document.createElement('div');
    radialMap.className = 'skill-tree-radial';
    radialMap.setAttribute('role', 'group');
    radialMap.setAttribute('aria-label', `Árbol de habilidades de ${getCharacterName()}`);
    const connectorSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    connectorSvg.classList.add('skill-tree-radial-connectors');
    connectorSvg.setAttribute('viewBox', '0 0 400 600');
    connectorSvg.setAttribute('preserveAspectRatio', 'none');
    connectorSvg.setAttribute('aria-hidden', 'true');
    radialMap.append(connectorSvg);
    const connections = [];
    const addNode = ({ label, meta = '', skill = null, kind = 'skill', x, y, color, width, height, interactive = false, disabled = false, locked = false, hint = '', onSelect = null }) => {
      const node = document.createElement(interactive ? 'button' : 'div');
      if (interactive) {
        node.type = 'button';
        node.disabled = disabled;
      } else {
        node.setAttribute('role', 'group');
      }
      node.className = `skill-tree-radial-node skill-tree-radial-node--${kind}${locked ? ' is-locked' : ''}`;
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      node.style.width = `${width}px`;
      node.style.height = `${height}px`;
      node.style.setProperty('--branch-color', color);
      node.setAttribute('aria-label', `${label}${meta ? `, ${meta}` : ''}${locked ? ', bloqueada' : ''}`);
      const face = document.createElement('span');
      face.className = 'skill-tree-radial-node-face';
      const skillRarity = skill?.rarity && Object.hasOwn(RARITY_COLORS, skill.rarity)
        ? skill.rarity
        : null;
      if (skillRarity) {
        face.style.setProperty('--node-fill', RARITY_COLORS[skillRarity]);
      }
      if (skill) {
        const icon = document.createElement('span');
        icon.className = 'ic';
        icon.innerHTML = createSkillIconMarkup(skill);
        face.append(icon);
      }
      const name = document.createElement('strong');
      name.textContent = label;
      face.append(name);
      if (meta) {
        const detail = document.createElement('small');
        detail.textContent = meta;
        face.append(detail);
      }
      node.append(face);
      if (skill && interactive) setTip(node, buildSkillTip(skill, hint || 'Habilidad del árbol'));
      if (onSelect) node.addEventListener('click', onSelect);
      radialMap.append(node);
      return { x, y, element: node };
    };

    const characterRoot = addNode({
      label: getCharacterName(),
      meta: `Nivel ${level}`,
      kind: 'root',
      x: 340,
      y: 45,
      color: '#b76f48',
      width: 98,
      height: 76,
    });
    const radialBranches = starterLines.map((line, lineIndex) => {
      const baseSkill = {
        ...line[0],
        line: lineIndex,
        tier: 0,
        dt: starterDefinitions[lineIndex].dt,
      };
      return {
        label: baseSkill.n,
        skill: baseSkill,
        color: palette[lineIndex % palette.length],
        starter: true,
        children: line.slice(1).map((definition, index) => ({
          ...definition,
          line: lineIndex,
          tier: index + 1,
          dt: starterDefinitions[lineIndex].dt,
        })),
      };
    });
    let activeRouteSkills = [];
    learnedBranches.forEach(({ label, skills }, key) => {
      if (selectedRouteId && key === `route:${selectedRouteId}`) {
        activeRouteSkills = skills;
        return;
      }
      radialBranches.push({
        label,
        skill: null,
        color: palette[radialBranches.length % palette.length],
        starter: false,
        children: skills,
      });
    });

    if (selectedRouteName) {
      radialBranches.push({
        label: `Ruta: ${selectedRouteName}`,
        skill: null,
        color: '#d8b27f',
        starter: false,
        route: true,
        children: activeRouteSkills,
      });
    }

    const layout = getSkillTreeLayout(radialBranches.map(branch => branch.children.length));
    const layoutWidth = layout.width;
    const layoutHeight = layout.height;
    radialMap.style.width = `${layoutWidth}px`;
    radialMap.style.height = `${layoutHeight}px`;
    connectorSvg.setAttribute('viewBox', `0 0 ${layoutWidth} ${layoutHeight}`);
    characterRoot.x = layout.root.x;
    characterRoot.y = layout.root.y;
    characterRoot.element.style.left = `${characterRoot.x}px`;
    characterRoot.element.style.top = `${characterRoot.y}px`;

    radialBranches.forEach((branch, branchIndex) => {
      const branchLayout = layout.branches[branchIndex];
      const parent = addNode({
        label: branch.label,
        meta: branch.starter ? 'Base · Nv. 1' : `${branch.children.length} habilidades`,
        skill: branch.skill,
        kind: branch.starter ? 'base' : branch.route ? 'route' : 'category',
        x: branchLayout.category.x,
        y: branchLayout.category.y,
        color: branch.color,
        width: branchLayout.category.width,
        height: branchLayout.category.height,
        interactive: branch.starter,
        disabled: branch.starter && currentTier !== 0,
        hint: currentTier === 0 ? `Clic: equipar en el espacio ${inventorySkillSlot + 1}` : 'Técnica base ya evolucionada',
        onSelect: branch.starter && currentTier === 0
          ? () => equipTreeSkill(branch.skill, status)
          : null,
      });
      if (branch.starter && activeSkills.some(active => active.line === branch.skill.line && active.tier === 0)) {
        parent.element.classList.add('is-equipped');
      }
      connections.push({ from: characterRoot, to: parent, color: branch.color });

      branch.children.forEach((skill, childIndex) => {
        const point = branchLayout.skills[childIndex];
        const tier = skill.tier;
        const current = branch.starter && tier === currentTier;
        const acquired = branch.starter ? tier <= currentTier : true;
        const equipped = branch.starter
          ? activeSkills.some(active => active.line === skill.line && active.tier === tier)
          : activeSkills.some(active => active.id === skill.id);
        const node = addNode({
          label: skill.n,
          skill,
          meta: branch.starter
            ? `Nv. ${starterTierLevel(tier)}`
            : `Nv. ${skill.minLevel || 1} · MP ${skill.c}`,
          kind: 'skill',
          x: point.x,
          y: point.y,
          color: branch.color,
          width: point.width,
          height: point.height,
          interactive: true,
          disabled: branch.starter && !current,
          locked: branch.starter && !acquired,
          hint: branch.starter
            ? current
              ? `Clic: equipar en el espacio ${inventorySkillSlot + 1}`
              : acquired ? 'Evolución anterior' : `Se desbloquea en el nivel ${starterTierLevel(tier)}`
            : `Clic: equipar en el espacio ${inventorySkillSlot + 1}`,
          onSelect: !branch.starter || current ? () => equipTreeSkill(skill, status) : null,
        });
        if (branch.starter && current) node.element.classList.add('is-current');
        if (acquired) node.element.classList.add('is-acquired');
        if (equipped) node.element.classList.add('is-equipped');
        if (branch.starter && !acquired) node.element.classList.add('is-locked');
        connections.push({ from: parent, to: node, color: branch.color, opacity: acquired ? 1 : .55 });
      });
    });

    connections.forEach(({ from, to, color, opacity = 1 }) => {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', String(from.x));
      line.setAttribute('y1', String(from.y));
      line.setAttribute('x2', String(to.x));
      line.setAttribute('y2', String(to.y));
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '2');
      line.setAttribute('vector-effect', 'non-scaling-stroke');
      line.setAttribute('opacity', String(opacity));
      connectorSvg.append(line);
    });
    const radialCanvas = document.createElement('div');
    radialCanvas.className = 'skill-tree-canvas';
    radialCanvas.style.width = `${layoutWidth}px`;
    radialCanvas.style.height = `${layoutHeight}px`;
    radialCanvas.append(radialMap);
    tree.append(radialCanvas);
    if (!learned.length) {
      const empty = document.createElement('p');
      empty.className = 'skill-tree-empty';
      empty.textContent = 'Aún no has aprendido técnicas del grimorio. Los pergaminos añadirán habilidades a estas ramas.';
      tree.append(empty);
    }
    hideTip();
    skillTree.replaceChildren(tree);
    setupSkillTreePanZoom(skillTree, radialCanvas);
  }

  function setupSkillTreePanZoom(viewport, canvas) {
    viewport.querySelector('.skill-tree-zoom-controls')?.remove();
    const controls = document.createElement('div');
    controls.className = 'skill-tree-zoom-controls';
    controls.setAttribute('aria-label', 'Controles del zoom');
    const zoomOut = document.createElement('button');
    zoomOut.type = 'button';
    zoomOut.className = 'skill-tree-zoom-button';
    zoomOut.textContent = '−';
    zoomOut.setAttribute('aria-label', 'Alejar árbol');
    const zoomReset = document.createElement('button');
    zoomReset.type = 'button';
    zoomReset.className = 'skill-tree-zoom-button';
    zoomReset.textContent = '1:1';
    zoomReset.setAttribute('aria-label', 'Restablecer zoom');
    const zoomIn = document.createElement('button');
    zoomIn.type = 'button';
    zoomIn.className = 'skill-tree-zoom-button';
    zoomIn.textContent = '+';
    zoomIn.setAttribute('aria-label', 'Acercar árbol');
    controls.append(zoomOut, zoomReset, zoomIn);
    viewport.append(controls);

    const state = { scale: 1, x: 0, y: 0 };
    const minScale = .3;
    const maxScale = 2.5;
    const applyTransform = () => {
      canvas.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;
    };
    const fitScale = () => Math.min(
      1,
      Math.max(minScale, (viewport.clientWidth - 32) / canvas.offsetWidth),
    );
    const resetView = () => {
      state.scale = fitScale();
      state.x = Math.max(8, (viewport.clientWidth - canvas.offsetWidth * state.scale) / 2);
      state.y = 10;
      applyTransform();
    };
    const zoomAt = (nextScale, clientX, clientY) => {
      const scale = Math.min(maxScale, Math.max(minScale, nextScale));
      const viewportRect = viewport.getBoundingClientRect();
      const layoutX = canvas.offsetLeft;
      const layoutY = canvas.offsetTop;
      const pointX = clientX - viewportRect.left - layoutX - state.x;
      const pointY = clientY - viewportRect.top - layoutY - state.y;
      state.x = clientX - viewportRect.left - layoutX - (pointX / state.scale) * scale;
      state.y = clientY - viewportRect.top - layoutY - (pointY / state.scale) * scale;
      state.scale = scale;
      applyTransform();
    };
    zoomOut.addEventListener('click', () => {
      const rect = viewport.getBoundingClientRect();
      zoomAt(state.scale / 1.2, rect.left + rect.width / 2, rect.top + rect.height / 2);
    });
    zoomIn.addEventListener('click', () => {
      const rect = viewport.getBoundingClientRect();
      zoomAt(state.scale * 1.2, rect.left + rect.width / 2, rect.top + rect.height / 2);
    });
    zoomReset.addEventListener('click', resetView);
    viewport.addEventListener('wheel', event => {
      event.preventDefault();
      const rect = viewport.getBoundingClientRect();
      zoomAt(state.scale * (event.deltaY < 0 ? 1.12 : 1 / 1.12),
        event.clientX || rect.left + rect.width / 2,
        event.clientY || rect.top + rect.height / 2);
    }, { passive: false });

    let drag = null;
    viewport.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('.skill-tree-zoom-controls')) return;
      drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('is-panning');
    });
    viewport.addEventListener('pointermove', event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      state.x += dx;
      state.y += dy;
      drag.x = event.clientX;
      drag.y = event.clientY;
      applyTransform();
    });
    const endDrag = event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      drag = null;
      viewport.classList.remove('is-panning');
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    resetView();
  }

  function equipTreeSkill(skill, status) {
    activeSkills[inventorySkillSlot] = { ...skill };
    inventoryLoadoutChanged = true;
    status.textContent = `${skill.n} equipado en espacio ${inventorySkillSlot + 1}.`;
    renderInventorySkillTree();
  }

  async function useInventoryItem(itemId) {
    if (!bag[itemId] || !canReceiveInventoryItem(itemId)) return;
    await partyActionListener?.({
      kind: 'item',
      name: inventoryItemIndex.get(itemId)?.name || itemId,
    });
    if (itemId === 'scrolls') {
      closeInventoryModal();
      await openScroll();
      return;
    }

    bag[itemId]--;
    let itemMessage = '';

    if (itemId === 'pot' || itemId === 'sup') {
      recordPlayerRecovery(true);
      if (enemy.counterBuild?.mimicNextHealing) {
        enemy.counterBuild.mimicNextHealing = false;
        RunTracker.recordMimicTrigger();
        const biteDamage = Math.max(1, Math.round(getMaxHealth() * .18));
        const bite = applyIncomingDamage(biteDamage, false);
        itemMessage = `¡El frasco era un Mimic! Te muerde por ${bite.damage || 0} PV.`;
      } else {
        const healed = restoreHealth(getMaxHealth() * getItemHealingRate(itemId));
        itemMessage = `Recuperas ${healed} puntos de vida.`;
      }
    } else if (itemId === 'ammoBox') {
      shooterAmmo = 6;
      itemMessage = 'Recargas el tambor: 6 balas listas.';
    } else if (itemId === 'eter') {
      const restoredMana = Math.min(10, getMaxMana() - mp);
      mp += restoredMana;
      itemMessage = `Recuperas ${restoredMana} puntos de maná.`;
    } else if (itemId === 'smoke') {
      addStatusEffect(playerStatuses, {
        id: 'smoke',
        label: 'Humo',
        turns: 1 + (vanitasPath === 'blessing' ? vanitasPathRank : 0),
      });
      itemMessage = 'El humo oculta tus movimientos durante el próximo turno.';
    } else if (itemId === 'trap') {
      addStatusEffect(enemy.statuses, {
        id: 'bleed',
        label: 'Sangrado',
        turns: 2 + (vanitasPath === 'blessing' ? vanitasPathRank : 0),
        damage: 3 + (vanitasPath === 'blessing' ? vanitasPathRank : 0),
        sourceSkill: 'Trampa',
        damageTypes: ['Contundente'],
        attackType: 'fis',
      });
      itemMessage = `${enemy.n} queda atrapado y empieza a sangrar.`;
    } else if (itemId === 'bladeOil') {
      bonuses.attack += 3;
      itemMessage = stealPlayerBuff(3)
        ? 'El Jefe roba la mejora: gana 3 de ataque y tú quedas maldito.'
        : 'Tu ataque aumenta en 3.';
    } else if (itemId === 'bookInk') {
      bonuses.bookPower += 10;
      itemMessage = stealPlayerBuff(10)
        ? 'El Jefe absorbe la tinta: gana 10 de ataque y la mejora queda maldita.'
        : 'El Libro de Vanitas inflige un 10% más de daño.';
    } else if (itemId === 'bloodLetter') {
      bonuses.crit += 3;
      itemMessage = stealPlayerBuff(3)
        ? 'El Jefe roba la Carta sangrienta: gana 3 de ataque y te maldice.'
        : 'Varek aumenta un 3% su probabilidad de crítico.';
    }

    closeInventoryModal();
    renderInterface();
    await typeMessage(itemMessage, 700, itemMessage.includes('Mimic'));
    if (hp <= 0) {
      if (bag.fen > 0) {
        bag.fen--;
        hp = Math.ceil(getMaxHealth() / 2);
        renderInterface();
        await typeMessage(`La pluma de fénix devuelve a ${getCharacterName()} a la pelea.`);
      } else {
        return lose();
      }
    }
    if (itemId === 'ammoBox' && hp > 0) await enemyTurn();
  }

  getElementById('inventory-use').addEventListener('click', activateSelectedInventoryItem);
  getElementById('inventory-close').addEventListener('click', closeInventoryModal);
  getElementById('inventory-modal').addEventListener('click', event => {
    if (event.target === event.currentTarget) closeInventoryModal();
  });
  document.addEventListener('keydown', event => {
    if (!getElementById('inventory-modal').hidden
      && (event.key === 'Escape' || event.code === getDialogueSettings().keys.inventory)) {
      closeInventoryModal();
    }
  });

  function scrollSkillPool() {
    const skillBand = level >= 45 ? 45 : level >= 25 ? 25 : level >= 16 ? 16 : level >= 11 ? 11 : level >= 6 ? 6 : 1;
    const learnedSkillIds = new Set(unlockedSkills.map(skill => skill.id));
    const characterSkills = getCharacterSkills();
    const currentBandSkills = characterSkills.filter(skill =>
      skill.minLevel === skillBand && !learnedSkillIds.has(skill.id),
    );

    return currentBandSkills.length
      ? currentBandSkills
      : characterSkills.filter(skill => skill.minLevel <= level && !learnedSkillIds.has(skill.id));
  }

  function chooseScrollSkill(skillPool) {
    const totalWeight = skillPool.reduce((total, skill) => total + (skill.scrollWeight ?? 1), 0);
    let selection = Math.random() * totalWeight;

    for (const skill of skillPool) {
      selection -= skill.scrollWeight ?? 1;
      if (selection < 0) return skill;
    }

    return skillPool[skillPool.length - 1];
  }

  async function openScroll() {
    lockCombatControls();
    const skillPool = scrollSkillPool();
    if (!skillPool.length) {
      await typeMessage('Ya has aprendido todas las habilidades disponibles.');
      showCombatActions();
      return;
    }

    bag.scrolls--;
    const newSkill = { ...chooseScrollSkill(skillPool), evolutionStage: 0 };
    unlockedSkills.push(newSkill);
    evolveJeanneSkills();
    renderInterface();
    await typeMessage(`¡Has descifrado un pergamino!\n¡Aprendiste: ${newSkill.n}!`);
    showCombatActions();
  }

  async function useItem(itemKey) {
    lockCombatControls();

    if (itemKey === 'eter') {
      bag.eter--;
      mp = Math.min(getMaxMana(), mp + 10);
      renderInterface();
      await typeMessage('El Caballero recuperó MP.');
    } else {
      bag[itemKey]--;
      const healingRate = itemKey === 'pot' ? .35 : .7;
      recordPlayerRecovery(true);
      const restoredHealth = restoreHealth(getMaxHealth() * healingRate);
      renderInterface();
      await typeMessage(`El Caballero recuperó ${restoredHealth} de vida.`);
    }

    await enemyTurn();
  }

  async function useBloodDeck(skill) {
    const suit = 1 + Math.floor(Math.random() * 4);
    const value = 1 + Math.floor(Math.random() * 13);
    const cards = ['', 'Picas', 'Corazones', 'Diamantes', 'Tréboles'];
    const face = value === 1 ? 'As' : value === 11 ? 'J' : value === 12 ? 'Q' : value === 13 ? 'K' : String(value);
    const cardAnimation = getVarekCardAnimation(suit, value);
    if (!cardAnimation) throw new Error('La carta de Varek no es válida.');
    await partyActionListener?.({
      kind: 'card',
      name: cardAnimation.cardName,
      suit,
      value,
    });
    await playCombatSpriteSequence(cardAnimation);
    const cardMultiplier = (1 + (skill.cardBonus || 0)) * getSkillProgressionMultiplier(skill);
    let resultMessage = `La carta ${face} de ${cards[suit]} `;

    if (suit === 1) {
      const damageExtra = Math.round(value * 7 * cardMultiplier);
      const routeRank = varekPath === 'ludopata' ? varekPathRank : 0;
      const criticalChance = Math.min(1, getCriticalChancePercent() / 100 + (skill.cardCritBonus || 0) / 100 + routeRank * .05);
      const isCritical = Math.random() < criticalChance;
      const rawDamage = Math.round(damageExtra * (isCritical ? 1.8 + (skill.cardCritDamage || 0) + routeRank * .15 : 1));
      const counterElementMultiplier = enemy.counterBuild?.elementType === 'Sangre' ? .25 : 1;
      const damageResult = dealEnemyDamage(
        rawDamage * counterElementMultiplier,
        { types: ['Sangre'], skill: skill.n, critical: isCritical },
      );
      const damage = damageResult.damage;
      const healing = Math.floor(damage / 2);
      if (healing) recordPlayerRecovery();
      const restoredHealth = restoreHealth(healing);
      playAnimation(getElementById('en'), 'hit');
      resultMessage += damageResult.corruptedHeal
        ? `lanza un crítico corrupto que cura al Jefe ${damageResult.corruptedHeal} PV.`
        : `inflige ${damage} de daño${isCritical ? ' crítico' : ''} y Varek recupera ${restoredHealth} PV.`;
      if (damageResult.reflectedDamage) resultMessage += ` El Jefe refleja ${damageResult.reflectedDamage} de daño.`;
    } else if (suit === 2) {
      const healing = Math.round((value * 2 + (level >= 25 ? level : 0)) * (1 + (skill.cardHealBonus || 0)));
      recordPlayerRecovery();
      const restoredHealth = restoreHealth(healing);
      if (party) {
        const sharedHealing = Math.round(healing * (1 - (enemy.counterBuild?.healingReduction || 0)));
        shareVarekCardEffect({ type: 'heal', amount: sharedHealing });
        resultMessage += `restaura ${restoredHealth} PV y comparte la curación con el equipo.`;
      } else {
        resultMessage += `restaura ${restoredHealth} PV.`;
      }
    } else if (suit === 3) {
      RunTracker.recordBuffTurn();
      const reduction = Math.min(100, value * 5 + (skill.cardShieldBonus || 0));
      const barrier = findStatusEffect(playerStatuses, 'barrier') || addStatusEffect(playerStatuses, {
        id: 'barrier', label: '', shield: 0,
      });
      barrier.reduction = reduction;
      barrier.label = `Escudo ${reduction}%`;
      const stolen = stealPlayerBuff(Math.max(1, Math.round(reduction / 5)));
      if (!stolen && party) shareVarekCardEffect({ type: 'barrier', reduction });
      resultMessage += stolen
        ? `intenta un escudo, pero el Jefe lo invierte y absorbe su poder.`
        : party
          ? `prepara un escudo que reduce el próximo golpe un ${reduction}% para todo el equipo.`
          : `prepara un escudo que reduce el próximo golpe un ${reduction}%.`;
    } else {
      const bonus = Math.floor(value / 2) + (skill.cardAttackBonus || 0);
      RunTracker.recordBuffTurn();
      const existingBonus = findStatusEffect(playerStatuses, 'roulette-attack');
      if (existingBonus) removeStatusEffect(playerStatuses, 'roulette-attack');
      addStatusEffect(playerStatuses, {
        id: 'roulette-attack', label: `Ataque +${bonus}`, bonus, turns: 2, deferFirstTick: true,
      });
      const stolen = stealPlayerBuff(bonus);
      if (!stolen && party) shareVarekCardEffect({ type: 'attack', bonus });
      resultMessage += stolen
        ? `intenta aumentar su ataque, pero el Jefe le roba el poder y lo vuelve una maldición.`
        : party
          ? `aumenta el ataque físico de Varek en ${bonus} durante sus próximos 2 turnos y comparte la mejora con el equipo.`
          : `aumenta el ataque físico de Varek en ${bonus} durante sus próximos 2 turnos.`;
    }

    renderInterface();
    await typeMessage(resultMessage, 700, false, false, { fast: enemy.hp <= 0 });
    if (enemy.hp <= 0) {
      await finishPlayerTurn();
      await win();
    } else await enemyTurn();
  }

  async function castSkill(skill) {
    if (skill.isomorphicActivation) {
      await activateIsomorphicForm(skill);
      return;
    }
    if (skill.isomorphicCell) {
      await useIsomorphicCell(skill);
      return;
    }

    lockCombatControls();
    const ammoCost = skill.ammoCost || 0;
    if (ammoCost > shooterAmmo) {
      renderInterface();
      showCombatActions();
      setCombatMessage('No quedan balas suficientes: recarga el tambor desde la mochila.');
      return;
    }
    if (ammoCost > 0) {
      shooterAmmo -= ammoCost;
      renderInterface();
    }
    const setupSkill = Boolean(
      skill.barrier || skill.invulnerable || skill.critNext || skill.luckNext || skill.form,
    );
    RunTracker.recordSkillUse({ type: skill.t, setup: setupSkill, name: skill.n });
    if (skill.heal || skill.fullHeal || skill.healPercent || skill.healAfterHit || skill.ls) {
      recordPlayerRecovery();
    }
    if (skill.book) await useBookPage();
    const manaCost = skill.allManaCost ? mp : skill.book && frenzyTurns > 0 ? 0 : skill.c;
    mp -= manaCost;
    renderInterface();
    if (!skill.baraja) await partyActionListener?.({ kind: 'skill', name: skill.n });
    const playerName = getCharacterName();
    await typeMessage(`¡${playerName} usó ${skill.n}!`, 250);
    playAnimation(getElementById('kw'), 'lunge');
    const effectPlayback = playCombatEffect(skill);
    if (effectPlayback instanceof Promise) {
      await effectPlayback;
    } else {
      await waitForDelay(Math.max(380, effectPlayback || 0));
    }

    if (skill.form) {
      const form = transformVanitas(skill.form);
      if (!form) {
        await typeMessage('Vanitas no puede adoptar esa forma.');
      } else {
        const stolen = stealPlayerBuff(Math.max(1, Math.round(getMagicAttack() * .2)));
        renderInterface();
        await typeMessage(stolen
          ? `¡El Jefe roba la forma de ${form.name} y la vuelve contra Vanitas!`
          : `¡Vanitas adopta la forma de ${form.name}!`);
      }
      await enemyTurn();
      return;
    }

    if (skill.baraja) {
      await useBloodDeck(skill);
      return;
    }

    if (skill.sleep) {
      const attackMissed = Math.random() * 100 > skill.a;
      const sleepTriggered = !attackMissed && passesStatusChance(skill.sleepChance ?? 1, Math.random());
      if (attackMissed) {
        await typeMessage('¡Pero falló!');
      } else if (sleepTriggered) {
        addStatusEffect(enemy.statuses, { id: 'sleep', label: 'Dormido', turns: skill.sleep });
        renderInterface();
        await typeMessage(`${enemy.n} cae dormido durante ${skill.sleep} turnos.`);
      } else {
        await typeMessage(`${enemy.n} resiste el sueño.`);
      }
      await enemyTurn();
      return;
    }

    if (skill.barrier || skill.heal || skill.critNext || skill.luckNext || skill.invulnerable
      || skill.fullHeal || skill.healPercent || skill.cleanse) {
      const effects = [];
      if (skill.barrier) {
        const currentBarrier = findStatusEffect(playerStatuses, 'barrier');
        const barrier = currentBarrier || addStatusEffect(playerStatuses, {
          id: 'barrier',
          label: '',
          shield: 0,
        });
        barrier.shield += skill.barrier;
        barrier.label = `Barrera ${barrier.shield} PV`;
        effects.push(`crea una barrera de ${skill.barrier} PV`);
      }
      if (skill.invulnerable) {
        addStatusEffect(playerStatuses, {
          id: 'invulnerable',
          label: 'Bastión del Señor',
          turns: skill.invulnerable,
        });
        effects.push(`queda protegido de todo daño durante ${skill.invulnerable} turnos`);
      }
      if (skill.heal) {
        const restoredHealth = restoreHealth(skill.heal);
        effects.push(`recupera ${restoredHealth} PV`);
      }
      if (skill.fullHeal || skill.healPercent) {
        const healing = skill.fullHeal ? getMaxHealth() - hp : Math.round(getMaxHealth() * skill.healPercent);
        const restoredHealth = restoreHealth(healing);
        effects.push(`recupera ${restoredHealth} PV`);
      }
      if (skill.cleanse) {
        const removedEffects = playerStatuses.length;
        playerStatuses = [];
        effects.push(`elimina ${removedEffects} estados alterados`);
      }
      if (skill.critNext) {
        removeStatusEffect(playerStatuses, 'crit-next');
        addStatusEffect(playerStatuses, {
          id: 'crit-next',
          label: `Crítico +${Math.round(skill.critNext * 100)}%`,
          bonus: skill.critNext,
        });
        effects.push(`prepara un ${Math.round(skill.critNext * 100)}% más de crítico para el siguiente ataque`);
      }
      if (skill.luckNext) {
        const success = Math.random() < .5;
        addStatusEffect(playerStatuses, {
          id: 'gambler-luck',
          label: success ? 'Suerte' : 'Mala suerte',
          success,
        });
        effects.push(success ? 'asegura un crítico en el próximo ataque' : 'arriesga el próximo ataque a fallar');
      }
      if (setupSkill && stealPlayerBuff(Math.max(
        1,
        skill.barrier || skill.invulnerable || Math.round(getPhysicalAttack() * .2),
      ))) {
        effects.push('el Jefe absorbe la mejora y te deja una maldición');
      }
      renderInterface();
      await typeMessage(`${playerName} ${effects.join(' y ')}.`);
      await enemyTurn();
      return;
    }

    const nextAttackCritBonus = findStatusEffect(playerStatuses, 'crit-next')?.bonus || 0;
    const gamblerLuck = findStatusEffect(playerStatuses, 'gambler-luck');

    const attackMissed = gamblerLuck ? !gamblerLuck.success : Math.random() * 100 > skill.a;
    if (attackMissed) {
      await typeMessage('¡Pero falló!');
    } else {
      const criticalChance = Math.min(
        1,
        getSkillCriticalChancePercent(skill) / 100 + (skill.cbonus || 0) / 100 + (frenzyTurns > 0 ? .5 : 0) + nextAttackCritBonus,
      );
      const isCritical = gamblerLuck ? gamblerLuck.success : Math.random() < criticalChance;
      const affinity = getSkillAffinityMultiplier(skill);
      const classDamageMultiplier = frenzyTurns ? 2 : 1;
      const bookDamageMultiplier = skill.book ? getBookDamageMultiplier() : 1;
      const skillAttackPower = getSkillAttackPower(skill);
      const characterDamageMultiplier = skillAttackPower / 10;
      const progressionMultiplier = getSkillProgressionMultiplier(skill);
      const baseDamage = (skill.directMultiplier
        ? skill.directMultiplier * getPhysicalAttack()
        : skill.p * skillAttackPower / 10) * getShotDamageMultiplier(skill);
      const criticalMultiplier = isCritical
        ? 1.8 * getShotDamageMultiplier(skill)
        : 1;
      const rawDamage = Math.max(
        1,
        Math.round(baseDamage * progressionMultiplier * (.85 + Math.random() * .3) * criticalMultiplier * affinity * classDamageMultiplier * bookDamageMultiplier),
      );

      const damageResult = dealEnemyDamage(rawDamage, {
        types: getSkillDamageTypes(skill),
        skill: skill.n,
        attackType: skill.t,
        critical: isCritical,
      });
      const damage = damageResult.damage;
      playAnimation(getElementById('en'), 'hit');
      renderInterface();
      const criticalPrefix = isCritical && !damageResult.corruptedHeal ? '¡Golpe crítico! ' : '';
      const damageTypes = getSkillDamageTypes(skill).join(' + ');
      const reflectionMessage = damageResult.reflectedDamage
        ? ` El Jefe refleja ${damageResult.reflectedDamage} de daño.`
        : '';
      const hitMessage = damageResult.corruptedHeal
        ? `¡La paradoja invierte el crítico! ${enemy.n} recupera ${damageResult.corruptedHeal} PV.`
        : `${criticalPrefix}${enemy.n} recibió ${damage} de daño (${damageTypes} x${affinity.toFixed(2)} · ${getAffinityLabel(affinity)}).${reflectionMessage}`;
      await typeMessage(hitMessage, 700, Boolean(damageResult.corruptedHeal), false, { fast: enemy.hp <= 0 });

      if (skill.healAfterHit) {
        const healing = restoreHealth(Math.round(getMaxHealth() * skill.healAfterHit));
        if (healing) {
          renderInterface();
          await typeMessage(`${playerName} recupera ${healing} PV con la luz de la Estrella.`);
        }
      }

      if (skill.rmp) {
        const restoredMana = Math.min(skill.rmp, getMaxMana() - mp);
        if (restoredMana > 0) {
          mp += restoredMana;
          renderInterface();
          await typeMessage(`${playerName} recuperó ${restoredMana} de maná.`);
        }
      }

      const absorbsCriticalKill = currentCharacter === 'vanitas'
        && vanitasPath === 'curse'
        && skill.book
        && isCritical
        && enemy.hp <= 0;
      const absorbedLife = absorbsCriticalKill ? Math.round(enemy.mx * 0.25) : 0;
      const healing = Math.round((skill.ls ? damage : 0) + damage * bonuses.vamp / 100 + absorbedLife);
      if (healing && hp < getMaxHealth()) {
        const restoredHealth = restoreHealth(healing);
        renderInterface();
        await typeMessage(`${playerName} recuperó ${restoredHealth} de vida${absorbsCriticalKill ? ' al absorber el último aliento.' : '.'}`);
      }

      if (skill.st && enemy.hp > 0 && Math.random() < (skill.stChance ?? .4)) {
        addStatusEffect(enemy.statuses, { id: 'stun', label: 'Aturdido', turns: 1 });
        stun = 1;
        renderInterface();
        await typeMessage(`¡${enemy.n} quedó aturdido!`);
      }
      if (skill.dot && enemy.hp > 0) {
        addStatusEffect(enemy.statuses, {
          id: 'poison',
          label: skill.dt,
          turns: 2,
          damage: Math.max(1, Math.round(skill.dot * characterDamageMultiplier * getStatusDamageMultiplier())),
          sourceSkill: skill.n,
          damageTypes: getSkillDamageTypes(skill),
          attackType: skill.t,
        });
        renderInterface();
        await typeMessage(`¡${enemy.n} queda afectado por ${skill.dt}!`);
      }
      if (skill.poison && enemy.hp > 0) {
        const poisonDamage = Math.round(
          (skill.poison + (vanitasPath === 'blessing' ? vanitasPathRank : 0))
          * getStatusDamageMultiplier(),
        );
        addStatusEffect(enemy.statuses, {
          id: 'poison',
          label: 'Veneno',
          turns: 3 + (vanitasPath === 'blessing' ? vanitasPathRank : 0),
          damage: poisonDamage,
          sourceSkill: skill.n,
          damageTypes: getSkillDamageTypes(skill),
          attackType: skill.t,
        });
        renderInterface();
        await typeMessage(currentCharacter === 'vanitas'
          ? `El Libro deja veneno en la herida de ${enemy.n}.`
          : `${playerName} envenena a ${enemy.n}.`);
      }
      if (skill.bleed && enemy.hp > 0 && (!skill.bleedChance || Math.random() < skill.bleedChance)) {
        const bleedDamage = Math.round(
          (skill.bleed + (vanitasPath === 'blessing' ? vanitasPathRank : 0))
          * getStatusDamageMultiplier()
          * getSkillProgressionMultiplier(skill),
        );
        addStatusEffect(enemy.statuses, {
          id: 'bleed',
          label: 'Sangrado',
          turns: 3 + (vanitasPath === 'blessing' ? vanitasPathRank : 0),
          damage: bleedDamage,
          sourceSkill: skill.n,
          damageTypes: getSkillDamageTypes(skill),
          attackType: skill.t,
        });
        renderInterface();
        await typeMessage(`${enemy.n} empieza a sangrar.`);
      }
      if (skill.smoke) {
        addStatusEffect(playerStatuses, {
          id: 'smoke',
          label: 'Humo',
          turns: 1 + (vanitasPath === 'blessing' ? vanitasPathRank : 0),
        });
        renderInterface();
        await typeMessage('El humo tapa la silueta de Vanitas.');
      }
      if (skill.rewrite && enemy.hp > 0) {
        const rewritten = rewriteCurrentEnemy();
        await typeMessage(rewritten
          ? `${companion.name} sale de la página y se vuelve contra el nuevo enemigo.`
          : 'El Libro no consigue reescribir a un jefe ni mantener otro aliado.');
      }
    }

    if (nextAttackCritBonus) {
      removeStatusEffect(playerStatuses, 'crit-next');
      renderInterface();
    }
    if (gamblerLuck) {
      removeStatusEffect(playerStatuses, 'gambler-luck');
      renderInterface();
    }

    const expiredForm = advanceVanitasForm();
    if (expiredForm) {
      renderInterface();
      await typeMessage(`${expiredForm.name} vuelve a su forma normal.`);
    }

    if (enemy.hp > 0) await enemyTurn();
    else {
      await finishPlayerTurn();
      restoreJeanneMana();
      renderInterface();
      await win();
    }
  }

  const parryButton = document.createElement('button');
  parryButton.type = 'button';
  parryButton.id = 'tg';
  parryButton.setAttribute('aria-label', 'Activar parry cuando el aro coincida');
  parryButton.tabIndex = -1;
  getElementById('tg').replaceWith(parryButton);
  getElementById('enemy-target-secondary').addEventListener('click', swapEnemyTarget);

  getElementById('tg').addEventListener('pointerdown', event => {
    if (!parryHandler || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    if (dx * dx + dy * dy > (Math.min(bounds.width, bounds.height) / 2) ** 2) return;
    event.preventDefault();
    parryHandler();
  });

  getElementById('tg').addEventListener('click', event => {
    if (!parryHandler || event.detail !== 0) return;
    event.preventDefault();
    parryHandler();
  });

  function parryHit(parryWindowMs) {
    return new Promise(resolve => {
      const target = getElementById('tg');
      const ring = getElementById('rg');
      const scene = target.closest('.scene');
      if (target.parentElement !== scene) scene.append(target, ring);

      const availableSectors = [0, 1, 2, 3].filter(sector => sector !== lastParrySector);
      const sector = availableSectors.length > 0 
        ? availableSectors[Math.floor(Math.random() * availableSectors.length)] 
        : Math.floor(Math.random() * 4);
      lastParrySector = sector;

      const x = (sector % 2 ? .56 : .12) + Math.random() * .32;
      const y = (sector >= 2 ? .54 : .2) + Math.random() * (sector >= 2 ? .18 : .25);
      target.style.left = ring.style.left = x * 100 + '%';
      target.style.top = ring.style.top = y * 100 + '%';
      target.className = 'on';
      target.tabIndex = 0;
      target.focus({ preventScroll: true });
      ring.style.opacity = 1;

      const startedAt = performance.now();
      let isComplete = false;
      let timeoutId = null;

      const finish = outcome => {
        if (isComplete) return;
        isComplete = true;
        parryHandler = null;
        if (timeoutId) clearTimeout(timeoutId);
        cancelAnimationFrame(animationFrame);
        target.tabIndex = -1;
        ring.style.opacity = 0;
        target.className = 'on ' + outcome;
        const animationToken = ++parryAnimationToken;
        setTimeout(() => {
          if (parryAnimationToken === animationToken) target.className = '';
        }, 400);
        resolve(outcome);
      };

      parryHandler = () => {
        const timingError = Math.abs(performance.now() - startedAt - parryWindowMs);
        finish(timingError <= 80 ? 'perfect' : timingError <= 200 ? 'good' : 'miss');
      };

      timeoutId = setTimeout(() => playAnimation(getElementById('en'), 'elunge'), Math.max(0, parryWindowMs - 150));

      const animateRing = () => {
        if (isComplete) return;
        const elapsed = performance.now() - startedAt;
        if (elapsed > parryWindowMs + 240) return finish('miss');
        const scale = Math.max(0, 3.2 - 2.2 * elapsed / parryWindowMs);
        ring.style.transform = 'translate(-50%,-50%) scale(' + scale + ')';
        animationFrame = requestAnimationFrame(animateRing);
      };
      animationFrame = requestAnimationFrame(animateRing);
    });
  }

  const parriesRequired = (currentLevel, isBoss) => {
    const base = 1 + Math.floor(currentLevel / 5);
    return isBoss ? base * 2 : base;
  };

  function calculateIncomingDamage(attackCount, attacker = enemy) {
    const baseDamage = Math.max(
      1,
      Math.round(attacker.attack * (.85 + Math.random() * .3) * (1 + .2 * (attackCount - 1)) / attackCount * 100 / (100 + getDefense() * 2)),
    );
    const smokeReduction = findStatusEffect(playerStatuses, 'smoke')
      ? Math.max(.1, .3 - (vanitasPath === 'blessing' ? vanitasPathRank * .05 : 0))
      : 1;
    const counterDamageMultiplier = (attacker.counterBuild?.superEffective ? 1.5 : 1)
      * (attacker.counterBuild?.playerDamageTakenMultiplier || 1);
    return Math.max(1, Math.round(
      baseDamage * smokeReduction * (frenzyTurns > 0 ? 2 : 1) * counterDamageMultiplier,
    ));
  }

  function calculatePartyMemberIncomingDamage(memberState, player, attackCount, attacker = enemy) {
    const baseStats = CHARACTER_BASE_STATS[player.character];
    const statuses = memberState.playerStatuses;
    const baseDefense = baseStats.defense + memberState.bonuses.def;
    const defense = Math.round(baseDefense
      + (player.character === 'solaris' && memberState.solarisPath === 'warden'
        ? baseDefense * .1
        : 0));
    const baseDamage = Math.max(
      1,
      Math.round(attacker.attack * (.85 + Math.random() * .3)
        * (1 + .2 * (attackCount - 1)) / attackCount * 100 / (100 + defense * 2)),
    );
    const smokeReduction = statuses.some(status => status.id === 'smoke')
      ? Math.max(.1, .3 - (player.character === 'vanitas' && memberState.vanitasPath === 'blessing'
        ? memberState.vanitasPathRank * .05
        : 0))
      : 1;
    const counterDamageMultiplier = (attacker.counterBuild?.superEffective ? 1.5 : 1)
      * (attacker.counterBuild?.playerDamageTakenMultiplier || 1);
    return Math.max(1, Math.round(
      baseDamage * smokeReduction * (memberState.frenzyTurns > 0 ? 2 : 1) * counterDamageMultiplier,
    ));
  }

  async function performAutomaticEnemyAttack(attacker) {
    if (findStatusEffect(attacker.statuses, 'stun')) {
      removeStatusEffect(attacker.statuses, 'stun');
      await typeMessage(`${attacker.n} está aturdido y no puede actuar.`);
      return true;
    }
    if (findStatusEffect(attacker.statuses, 'sleep')) {
      await typeMessage(`${attacker.n} está dormido y no puede actuar.`);
      return true;
    }

    await typeMessage(`${attacker.n} aprovecha la apertura y ataca a ${getCharacterName()}.`);
    const damageResult = applyIncomingDamage(calculateIncomingDamage(1, attacker));
    playAnimation(getElementById('kw'), 'shake');
    renderInterface();
    if (damageResult.recipient === 'companion' || damageResult.recipient === 'isomorphic-evade') {
      await typeMessage(getIncomingDamageMessage(damageResult));
    }
    await waitForDelay(220);
    if (hp <= 0) {
      if (bag.fen > 0) {
        bag.fen--;
        hp = Math.ceil(getMaxHealth() / 2);
        renderInterface();
        await typeMessage(`La pluma de fénix devuelve a ${getCharacterName()} a la pelea.`);
      } else {
        await lose();
        return false;
      }
    }
    return true;
  }

  async function tickAdditionalEnemyStatuses() {
    if (!additionalEnemy) return;
    const activeEnemy = enemy;
    enemy = additionalEnemy;
    await tickDamageStatuses(enemy.statuses, enemy.n, recordEnemyDamageOverTime, { render: false });
    if (enemy.hp <= 0) {
      recordEnemyDefeat(enemy);
      const lootDrop = grantMonsterLoot(false);
      if (lootDrop) await typeMessage(`${enemy.n} dejó ${lootDrop.name}: ${lootDrop.description}`);
      additionalEnemy = null;
    } else {
      additionalEnemy = enemy;
    }
    enemy = activeEnemy;
    renderEnemy();
    renderInterface();
  }

  async function enemyTurn() {
    const resolveEnemyTurn = !party
      || shouldResolvePartyBossTurn(enemy.b, party.activeIndex, party.players.length);
    const deferBossTurn = !resolveEnemyTurn;
    if (enemy.b && !deferBossTurn) {
      bossTurnCount++;
      if (bossTurnCount % 2 === 1 && enemy.counterBuild?.strategies.length) {
        await typeBossMessage(getBossTaunt(), 350);
      }
      if (enemy.counterBuild?.dispelBuffs && bossTurnCount % 2 === 0) {
        const removableBuffs = new Set(['roulette-attack', 'crit-next', 'gambler-luck']);
        const removedBuffs = playerStatuses.filter(status => removableBuffs.has(status.id)).length;
        playerStatuses = playerStatuses.filter(status => !removableBuffs.has(status.id));
        const hadTransformation = Boolean(activeTransformation);
        if (hadTransformation) {
          restoreVanitasForm();
          activeTransformation = null;
          transformationTurns = 0;
        }
        if (removedBuffs || hadTransformation) {
          renderInterface();
          await typeBossMessage('El Jefe disipa tus mejoras de combate.');
        }
      }
    }

    const restoredJeanneMana = restoreJeanneMana();
    if (restoredJeanneMana > 0) {
      renderInterface();
      await typeMessage(`Jeanne recupera ${restoredJeanneMana} MP.`);
    }

    if (companion && isCompanionOwnerTurn()) await companionAttack();
    if (enemy.hp <= 0) {
      await finishPlayerTurn();
      const expiredForm = await expireIsomorphicForm();
      if (expiredForm) renderInterface();
      return win();
    }
    if (deferBossTurn) {
      await finishPlayerTurn({ tickPlayerDamage: true });
      if (hp <= 0) {
        if (bag.fen > 0) {
          bag.fen--;
          hp = Math.ceil(getMaxHealth() / 2);
          await typeMessage(`La pluma de fénix devuelve a ${getCharacterName()} a la pelea.`);
        } else {
          return lose();
        }
      }
      isomorphicSingularityReady = false;
      const expiredForm = await expireIsomorphicForm();
      if (expiredForm) await typeMessage(`${expiredForm.name} se agrieta y vuelve a la forma normal.`);
      renderInterface();
      await advancePartyTurn();
      return;
    }

    const enemyIsStunned = stun || findStatusEffect(enemy.statuses, 'stun');
    const enemyIsAsleep = findStatusEffect(enemy.statuses, 'sleep');
    const stageBoss = getStageBossByName(enemy.n);
    const bossDefinition = stageBoss
      || (level === 100 && enemy.n === 'Tarrasque' ? TARRASQUE_BOSS : null);
    const selectedAttackIds = enemy.bossAttackSet?.[enemy.phaseTwo ? 'phaseTwo' : 'phaseOne'];
    const bossAttack = !enemyIsStunned && !enemyIsAsleep
      ? getStageBossAttack(bossDefinition, bossTurnCount, enemy.phaseTwo, selectedAttackIds)
      : null;
    const mirrorSkillsFire = enemy.b && enemy.counterBuild?.mirrorSkills.length && bossTurnCount % 2 === 1;
    const incomingAttackKind = bossAttack?.manaDrain
      ? 'magical'
      : bossAttack?.status || bossAttack?.area
        ? 'area'
        : mirrorSkillsFire ? 'magical' : 'physical';
    if (bossAttack) {
      if (party) void partyActionListener?.({ kind: 'boss', name: bossAttack.id });
      await typeBossMessage(localizeStageBossText(bossAttack.line, getDialogueSettings().language), 500);
      await playBossAttackSprite(bossAttack);
    }
    const partyBossAttack = Boolean(party && enemy.b);
    if (enemyIsStunned) {
      stun = 0;
      removeStatusEffect(enemy.statuses, 'stun');
      await typeMessage(`${enemy.n} está aturdido y no puede actuar.`);
    } else if (enemyIsAsleep) {
      await typeMessage(`${enemy.n} está dormido y no puede actuar.`);
    } else if (activeTransformation === 'isomorphic' && incomingAttackKind === 'physical') {
      await typeMessage('Vanitas se desfasa y el ataque físico atraviesa su forma.');
      if (partyBossAttack) {
        const partyDamage = applyBossAttackToOtherPartyMembers(
          (memberState, player) => Math.max(1, Math.round(
            calculatePartyMemberIncomingDamage(memberState, player, 1)
              * (bossAttack?.damageMultiplier || 1),
          )),
          incomingAttackKind,
          bossAttack,
        );
        if (!await reportPartyBossAttack(partyDamage)) return;
      }
    } else if (mirrorSkillsFire) {
      const counterBuild = enemy.counterBuild;
      const skill = counterBuild.mirrorSkills[counterBuild.mirrorIndex % counterBuild.mirrorSkills.length];
      counterBuild.mirrorIndex++;
      const mirrorAttack = getMirrorAttackStats(enemy.attack, mp, getMaxMana());
      const result = applyIncomingDamage(mirrorAttack.damage, false, 'magical');
      const partyDamage = partyBossAttack
        ? applyBossAttackToOtherPartyMembers(mirrorAttack.damage, 'magical', {
          manaDrain: mirrorAttack.manaBurn,
          applyManaDrainOnBlock: true,
        })
        : null;
      if (result.recipient === 'singularity') {
        await playIsomorphicCellEffect('event_horizon_absorb');
      }
      if (result.recipient !== 'singularity') mp -= mirrorAttack.manaBurn;
      playAnimation(getElementById('kw'), 'shake');
      renderInterface();
      await typeBossMessage(
        result.recipient === 'singularity'
          ? `¡${skill.corruptedName} (${skill.type || counterBuild.mirrorElement || 'Vacío'})! El Horizonte de Sucesos absorbe el ataque.`
          : `¡${skill.corruptedName} (${skill.type || counterBuild.mirrorElement || 'Vacío'})! Drena ${mirrorAttack.manaBurn} MP y te hiere por ${result.damage || 0} PV.`,
      );
      if (!await reportPartyBossAttack(partyDamage)) return;
    } else if (!hasParryMechanic(currentCharacter)) {
      if (!bossAttack) await typeMessage(`${enemy.n} se lanza contra ${getCharacterName()}.`);
      const incomingDamage = Math.max(1, Math.round(
        calculateIncomingDamage(1) * (bossAttack?.damageMultiplier || 1),
      ));
      const damageResult = applyIncomingDamage(incomingDamage, !partyBossAttack, incomingAttackKind);
      const partyDamage = partyBossAttack
        ? applyBossAttackToOtherPartyMembers(
          (memberState, player) => Math.max(1, Math.round(
            calculatePartyMemberIncomingDamage(memberState, player, 1)
              * (bossAttack?.damageMultiplier || 1),
          )),
          incomingAttackKind,
          bossAttack,
        )
        : null;
      if (damageResult.recipient === 'singularity') {
        await playIsomorphicCellEffect('event_horizon_absorb');
      }
      const bossEffectMessage = applyBossAttackEffect(bossAttack, damageResult);
      playAnimation(getElementById('kw'), 'shake');
      setCombatMessage(`${frenzyTurns ? 'Frenesí: ' : ''}${getIncomingDamageMessage(damageResult)}`);
      renderInterface();
      if (bossEffectMessage) await typeBossMessage(bossEffectMessage, 350);
      if (!await reportPartyBossAttack(partyDamage)) return;
      if (damageResult.recipient === 'companion') {
        await typeMessage(getIncomingDamageMessage(damageResult));
      }
      await waitForDelay(220);
      if (hp <= 0) {
        if (bag.fen > 0) {
          bag.fen--;
          hp = Math.ceil(getMaxHealth() / 2);
          await typeMessage(`La pluma de fénix devuelve a ${getCharacterName()} a la pelea.`);
        } else {
          return lose();
        }
      }
    } else {
      const requiredParries = bossAttack?.parries ?? parriesRequired(level, enemy.b);
      const parryWindowMs = Math.max(560, 900 - level * 3);
      lastParrySector = -1;
      await typeMessage(`${bossAttack ? `¡${enemy.n} prepara su golpe!` : `¡${enemy.n} se prepara!`}\nPulsa, toca o usa ${getKeyLabel(getDialogueSettings().keys.parry)} para hacer parry.`, 200);
      let bossAttackEffectApplied = false;
      const partyAttackEffectsApplied = new Set();

      for (let parryIndex = 0; parryIndex < requiredParries; parryIndex++) {
        parryHandler = null; // Descarta entradas atrasadas del parry anterior.
        const prompt = 'PARRY ' + (parryIndex + 1) + '/' + requiredParries;
        renderActionMenu([{ t: prompt, s: 'Activa el botón circular cuando se cierre el aro', k: 1, f: () => {} }]);
        await waitForDelay(250);

        const outcome = await parryHit(parryWindowMs);
        const incomingDamage = Math.max(1, Math.round(
          calculateIncomingDamage(requiredParries) * (bossAttack?.damageMultiplier || 1),
        ));
        let companionDamageMessage = null;
        let bossEffectMessage = '';

        if (outcome === 'perfect') {
          const reflectedDamage = Math.round(incomingDamage * .1);
          const parryDamage = dealEnemyDamage(reflectedDamage, {
            types: ['Contundente'],
            skill: 'Parry perfecto',
          }).damage;
          mp = Math.min(getMaxMana(), mp + 1);
          playAnimation(getElementById('en'), 'hit');
          setCombatMessage('¡PARRY PERFECTO!\nDevuelves ' + parryDamage + ' de daño');
        } else if (outcome === 'good') {
          const reflectedDamage = Math.round(incomingDamage * .05);
          const parryDamage = dealEnemyDamage(reflectedDamage, {
            types: ['Contundente'],
            skill: 'Parry exitoso',
          }).damage;
          const damageResult = applyIncomingDamage(Math.ceil(incomingDamage / 2), !partyBossAttack, incomingAttackKind);
          if (damageResult.recipient === 'singularity') {
            await playIsomorphicCellEffect('event_horizon_absorb');
          }
          if (!bossAttackEffectApplied && damageResult.recipient === 'player' && damageResult.damage > 0) {
            bossEffectMessage = applyBossAttackEffect(bossAttack, damageResult);
            bossAttackEffectApplied = true;
          }
          if (damageResult.recipient === 'companion') {
            companionDamageMessage = getIncomingDamageMessage(damageResult);
          }
          playAnimation(getElementById('kw'), 'shake');
          setCombatMessage(getParryMessage(
            'good',
            damageResult,
            getIncomingDamageMessage(damageResult),
            parryDamage,
          ));
        } else {
          const damageResult = applyIncomingDamage(incomingDamage, !partyBossAttack, incomingAttackKind);
          if (damageResult.recipient === 'singularity') {
            await playIsomorphicCellEffect('event_horizon_absorb');
          }
          if (!bossAttackEffectApplied && damageResult.recipient === 'player' && damageResult.damage > 0) {
            bossEffectMessage = applyBossAttackEffect(bossAttack, damageResult);
            bossAttackEffectApplied = true;
          }
          if (damageResult.recipient === 'companion') {
            companionDamageMessage = getIncomingDamageMessage(damageResult);
          }
          playAnimation(getElementById('kw'), 'shake');
          setCombatMessage(getParryMessage('miss', damageResult, getIncomingDamageMessage(damageResult)));
        }

        const partyDamage = partyBossAttack && enemy.hp > 0
          ? applyBossAttackToOtherPartyMembers(
            (memberState, player) => Math.max(1, Math.round(
              calculatePartyMemberIncomingDamage(memberState, player, requiredParries)
                * (bossAttack?.damageMultiplier || 1),
            )),
            incomingAttackKind,
            bossAttack,
            partyAttackEffectsApplied,
          )
          : null;
        renderInterface();
        if (bossEffectMessage) await typeBossMessage(bossEffectMessage, 350);
        if (!await reportPartyBossAttack(partyDamage)) return;
        if (companionDamageMessage) await typeMessage(companionDamageMessage);
        await waitForDelay(220);
        if (enemy.hp <= 0) {
          await finishPlayerTurn();
          const expiredForm = await expireIsomorphicForm();
          if (expiredForm) renderInterface();
          return win();
        }
        if (hp <= 0) {
          if (bag.fen > 0) {
            bag.fen--;
            hp = Math.ceil(getMaxHealth() / 2);
            renderInterface();
            await typeMessage('¡La pluma de fénix te devolvió a la vida!');
            break;
          }
          return lose();
        }
      }
      renderInterface();
    }

    if (additionalEnemy) {
      if (!await performAutomaticEnemyAttack(additionalEnemy)) return;
      additionalEnemyActedThisTurn = true;
      await tickAdditionalEnemyStatuses();
    }

    await tickDamageStatuses(enemy.statuses, enemy.n, recordEnemyDamageOverTime);
    if (enemy.hp <= 0) {
      await finishPlayerTurn();
      const expiredForm = await expireIsomorphicForm();
      if (expiredForm) renderInterface();
      return win();
    }

    await finishPlayerTurn({ tickPlayerDamage: true });
    if (hp <= 0) {
      if (bag.fen > 0) {
        bag.fen--;
        hp = Math.ceil(getMaxHealth() / 2);
        await typeMessage(`La pluma de fénix devuelve a ${getCharacterName()} a la pelea.`);
      } else {
        return lose();
      }
    }

    isomorphicSingularityReady = false;
    const expiredForm = await expireIsomorphicForm();
    if (expiredForm) await typeMessage(`${expiredForm.name} se agrieta y vuelve a la forma normal.`);
    renderInterface();
    await advancePartyTurn();
  }

  function restoreJeanneMana() {
    if (currentCharacter !== 'jeanne') return 0;

    const restoredMana = Math.min(getJeanneManaRegen(), getMaxMana() - mp);
    mp += restoredMana;
    return restoredMana;
  }

  function grantMonsterLoot(isBoss) {
    if (!isBoss && Math.random() > .6) return null;

    const familyLoot = MONSTER_LOOT_TABLE[enemy.cl] || ['pot'];
    const characters = party && isBoss
      ? party.players.map(player => player.character)
      : [currentCharacter];
    const lootPool = familyLoot.filter(itemId => characters.every(character =>
      isInventoryItemAvailableToCharacter(itemId, character),
    ));
    const availableLoot = lootPool.length ? lootPool : ['pot'];
    const itemId = availableLoot[Math.floor(Math.random() * availableLoot.length)];
    const item = INVENTORY_ITEMS.find(inventoryItem => inventoryItem.id === itemId);
    if (!item) return null;

    bag[itemId] = (bag[itemId] || 0) + 1;
    if (party && isBoss) applyBossLootToOtherPartyMembers(itemId);
    return item;
  }

  async function chooseCombatReward() {
    const rewards = chooseWeightedItems(
      REWARDS.filter(isAvailableToCurrentCharacter),
      3,
    );
    setCombatMessage(party
      ? `${party.players[party.activeIndex].name}, elige tu recompensa.`
      : '¡Elige una recompensa!');
    await new Promise(resolve => {
      renderActionMenu(rewards.map(reward => ({
        t: reward.name,
        s: reward.description,
        f: () => {
          reward.apply();
          resolve();
        },
      })));
    });
  }

  async function beginPartyRewardQueue(isBoss, lootDrop) {
    party.rewardQueue = {
      remainingPlayerIds: getPartyRewardOrder(party.players, party.activeIndex),
      isBoss,
      lootDrop: lootDrop ? { name: lootDrop.name, description: lootDrop.description } : null,
    };
    await advancePartyTurn();
  }

  async function handlePartyRewardTurn() {
    if (!party || !partyInputEnabled || !party.rewardQueue || partyRewardPromptOpen) return;
    if (!party.rewardQueue.remainingPlayerIds.length) {
      partyRewardPromptOpen = true;
      partyInputEnabled = false;
      setPartyInputEnabled(false);
      try {
        const { isBoss, lootDrop } = party.rewardQueue;
        party.rewardQueue = null;
        await finishPartyVictory(isBoss, lootDrop);
      } finally {
        partyRewardPromptOpen = false;
      }
      return;
    }
    const activePlayer = party.players[party.activeIndex];
    if (party.rewardQueue.remainingPlayerIds[0] !== activePlayer.id) return;

    partyRewardPromptOpen = true;
    lockCombatControls();
    try {
      await chooseCombatReward();
      party.rewardQueue.remainingPlayerIds.shift();
      partyRewardPromptOpen = false;
      partyInputEnabled = false;
      if (party.rewardQueue.remainingPlayerIds.length) {
        await advancePartyTurn();
        return;
      }

      const { isBoss, lootDrop } = party.rewardQueue;
      party.rewardQueue = null;
      await finishPartyVictory(isBoss, lootDrop);
    } finally {
      partyRewardPromptOpen = false;
    }
  }

  function recordEnemyDefeat(defeatedEnemy) {
    if (defeatedEnemy.defeatRecorded) return;
    RunTracker.recordEnemyDefeat({
      name: defeatedEnemy.n,
      type: defeatedEnemy.cl,
      overkill: defeatedEnemy.overkillDamage || 0,
      oneHit: defeatedEnemy.damageEvents === 1,
    });
    defeatedEnemy.defeatRecorded = true;
  }

  async function win() {
    lockCombatControls();
    const isFinalBoss = level === 100 && enemy.n === 'Tarrasque';
    const stageBoss = getStageBossByName(enemy.n);
    if (shouldStartBossSecondPhase({
      hasSecondPhase: isFinalBoss || Boolean(stageBoss?.phaseTwo),
      phaseTwo: enemy.phaseTwo,
      health: enemy.hp,
    })) {
      await activateBossPhaseTwo();
      if (hp <= 0) {
        if (bag.fen > 0) {
          bag.fen--;
          hp = Math.ceil(getMaxHealth() / 2);
          renderInterface();
          await typeMessage(`La pluma de fénix devuelve a ${getCharacterName()} a la pelea.`);
        } else {
          return lose();
        }
      }
      renderInterface();
      await advancePartyTurn();
      return;
    }

    recordEnemyDefeat(enemy);
    getElementById('en').classList.add('faint');
    await typeFastMessage(`¡${enemy.n} fue derrotado!`);

    if (additionalEnemy) {
      const lootDrop = grantMonsterLoot(false);
      if (lootDrop) await typeFastMessage(`${lootDrop.name}: ${lootDrop.description}`);
      enemy = additionalEnemy;
      additionalEnemy = null;
      stun = findStatusEffect(enemy.statuses, 'stun') ? 1 : 0;
      renderEnemy();
      renderInterface();
      await typeFastMessage(`¡${enemy.n} sigue en pie!`);
      if (!additionalEnemyActedThisTurn) {
        const survived = await performAutomaticEnemyAttack(enemy);
        if (!survived) return;
      }
      renderInterface();
      await advancePartyTurn();
      return;
    }

    const isBoss = enemy.b;
    const lootDrop = grantMonsterLoot(isBoss);
    if (isBoss) {
      givePartyBossScroll();
      hp = getMaxHealth();
      mp = getMaxMana();
      recoverOtherPartyMembersAfterBoss(level < 100 ? level + 1 : level);
      renderInterface();
    }

    if (party) {
      await beginPartyRewardQueue(isBoss, lootDrop);
      return;
    }

    if (level >= 100) {
      if (party) await chooseCombatReward(true);
      if (isBoss) {
        await typeMessage(
          party ? 'Todo el equipo recupera toda la vida y el maná.' : 'Recuperas toda la vida y el maná.',
          400,
        );
        await typeFastMessage(
          party ? '¡El jefe entrega un pergamino extra a cada miembro del equipo!' : '¡El jefe te entrega un pergamino extra!',
        );
      }
      if (lootDrop) await typeFastMessage(`${lootDrop.name}: ${lootDrop.description}`);
      best = 100;
      saveBestScore();
      await typeMessage('¡Has derrotado al Tarrasque!\n¡Superaste las 100 rondas!', 0, false, true, { fast: true });
      if (party) {
        party.finished = true;
        await advancePartyTurn();
        return;
      }
      return renderActionMenu([{ t: 'Nueva partida', f: () => start(currentCharacter), k: 1 }]);
    }

    const recoveryMessage = isBoss
      ? party
        ? 'Todo el equipo descansa junto al fuego y recupera toda la vida y el maná.'
        : 'Descansas junto al fuego y recuperas toda la vida y el maná.'
      : 'Te preparas para seguir avanzando.';
    await typeMessage(recoveryMessage, 400);
    if (lootDrop) await typeFastMessage(`${lootDrop.name}: ${lootDrop.description}`);

    await chooseCombatReward();

    lockCombatControls();
    const previousZoneIndex = getZoneIndex();
    const previousMaxHealth = getMaxHealth();
    level++;
    hp = Math.min(getMaxHealth(), hp + getMaxHealth() - previousMaxHealth);
    if (isBoss) hp = getMaxHealth();
    best = Math.max(best, level);
    saveBestScore();
    spawnEnemy();
    updateZone();
    const witchBarrier = createJeanneBarrier();

    if (getZoneIndex() !== previousZoneIndex) {
      playAnimation(getElementById('bgc'), 'fade');
      playAnimation(getElementById('bg'), 'fade');
      renderInterface();
      await typeMessage(`Desciendes más profundo...\n${ZONES[getZoneIndex()].z}`, 900);
    }

    const skillUpgrades = [...upgradeEquippedSkills(), ...evolveJeanneSkills()];
    upgradeOtherPartyMemberSkills();
    if (skillUpgrades.length) {
      renderInterface();
      await typeMessage(`¡Tus técnicas mejoran!\n${skillUpgrades.join('\n')}`, 1200);
    }

    renderInterface();
    const encounterMessage = enemy.b
      ? `¡Ronda ${level}! Un jefe bloquea el paso: ${enemy.n}.`
      : `¡Ronda ${level}! Aparece ${enemy.n}.`;
    await typeMessage(encounterMessage);
    const nextStageBoss = getStageBossByName(enemy.n);
    if (nextStageBoss) {
      await typeBossMessage(localizeStageBossText(nextStageBoss.intro, getDialogueSettings().language), 900);
    }
    if (hasBossCounterEffects(enemy.counterBuild)) {
      await typeBossMessage(describeBossCounterBuild(enemy.counterBuild), 900);
    }
    if (witchBarrier) await typeMessage(`Jeanne alza una barrera mágica de ${witchBarrier} PV.`);
    await offerVanitasPathUpgrade();
    await advancePartyTurn();
  }

  async function finishPartyVictory(isBoss, lootDrop) {
    if (level >= 100) {
      if (isBoss) {
        await typeMessage('Todo el equipo recupera toda la vida y el maná.', 400);
        await typeFastMessage('¡El jefe entrega un pergamino extra a cada miembro del equipo!');
      }
      if (lootDrop) await typeFastMessage(`${lootDrop.name}: ${lootDrop.description}`);
      best = 100;
      saveBestScore();
      await typeMessage('¡Has derrotado al Tarrasque!\n¡Superaste las 100 rondas!', 0, false, true, { fast: true });
      party.finished = true;
      await advancePartyTurn();
      return;
    }

    await typeMessage(
      isBoss
        ? 'Todo el equipo descansa junto al fuego y recupera toda la vida y el maná.'
        : 'Te preparas para seguir avanzando.',
      400,
    );
    if (lootDrop) await typeFastMessage(`${lootDrop.name}: ${lootDrop.description}`);

    lockCombatControls();
    const previousZoneIndex = getZoneIndex();
    const previousMaxHealth = getMaxHealth();
    level++;
    hp = Math.min(getMaxHealth(), hp + getMaxHealth() - previousMaxHealth);
    if (isBoss) hp = getMaxHealth();
    best = Math.max(best, level);
    saveBestScore();
    spawnEnemy();
    updateZone();
    const witchBarrier = createJeanneBarrier();

    if (getZoneIndex() !== previousZoneIndex) {
      playAnimation(getElementById('bgc'), 'fade');
      playAnimation(getElementById('bg'), 'fade');
      renderInterface();
      await typeMessage(`Desciendes más profundo...\n${ZONES[getZoneIndex()].z}`, 900);
    }

    const skillUpgrades = [...upgradeEquippedSkills(), ...evolveJeanneSkills()];
    upgradeOtherPartyMemberSkills();
    if (skillUpgrades.length) {
      renderInterface();
      await typeMessage(`¡Tus técnicas mejoran!\n${skillUpgrades.join('\n')}`, 1200);
    }

    renderInterface();
    const encounterMessage = enemy.b
      ? `¡Ronda ${level}! Un jefe bloquea el paso: ${enemy.n}.`
      : `¡Ronda ${level}! Aparece ${enemy.n}.`;
    await typeMessage(encounterMessage);
    const nextStageBoss = getStageBossByName(enemy.n);
    if (nextStageBoss) {
      await typeBossMessage(localizeStageBossText(nextStageBoss.intro, getDialogueSettings().language), 900);
    }
    if (hasBossCounterEffects(enemy.counterBuild)) {
      await typeBossMessage(describeBossCounterBuild(enemy.counterBuild), 900);
    }
    if (witchBarrier) await typeMessage(`Jeanne alza una barrera mágica de ${witchBarrier} PV.`);
    await offerVanitasPathUpgrade();
    await advancePartyTurn();
  }

  async function lose(defeatedPlayerName = getCharacterName()) {
    lockCombatControls();
    if (defeatedPlayerName === getCharacterName()) {
      playAnimation(getElementById('kw'), 'shake');
      getElementById('kw').classList.add('faint');
    }
    await typeMessage(`${defeatedPlayerName} ha caído...`);
    if (party) {
      party.finished = true;
      party.defeated = true;
      await advancePartyTurn();
      return;
    }
    await typeMessage(`Llegaste a la ronda ${level}. Mejor: ${best}.`, 0);
    renderActionMenu([{ t: 'Nueva partida', f: () => start(currentCharacter), k: 1 }]);
  }

  async function offerVanitasPathUpgrade() {
    if (!party && currentCharacter === 'vanitas'
      && level >= VANITAS_FORMS.isomorphic.unlockLevel && !isomorphicFormUnlocked) {
      await offerVanitasCalamityRoute();
      return;
    }

    if (currentCharacter === 'solaris' && [11, 21, 31, 41].includes(level)) {
      setCombatMessage('Elige el juramento que guiará al Caballero.');
      await new Promise(resolve => {
        const choosePath = (path, title) => {
          solarisPath = path;
          unlockedSkills = unlockedSkills.filter(skill => !skill.route || skill.route === path);
          activeSkills = activeSkills.map(skill =>
            skill.route && skill.route !== path ? { ...SOLARIS_STARTER_SKILLS[0] } : skill,
          );
          const routeSkill = SOLARIS_SKILLS.find(skill => skill.route === path);
          if (routeSkill && !unlockedSkills.some(skill => skill.id === routeSkill.id)) {
            unlockedSkills.push(routeSkill);
          }
          resolve(title);
        };

        renderActionMenu([
          {
            t: 'Ruta del Cruzado',
            s: '+10% Atq. Físico. Tus habilidades ofensivas también infligen daño Sagrado. Desbloquea ¡PRAISE THE SUN! (400% Atq. Físico, Sagrado + Fuego, consume 20 MP).',
            f: () => choosePath('crusader', 'Solaris jura combatir bajo la luz sagrada.'),
          },
          {
            t: 'Ruta del Custodio',
            s: '+10% Defensa. Desbloquea Bastión del Señor: inmunidad a todo daño durante 3 turnos, consume 10 MP.',
            f: () => choosePath('warden', 'Solaris jura protegerse tras el Bastión del Señor.'),
          },
        ], '', { allowWhenPartyTurnLocked: true });
      }).then(message => typeMessage(message, 500));

      renderInterface();
      return;
    }
    if (currentCharacter === 'jeanne' && [11, 21, 31, 41].includes(level)) {
      setCombatMessage('Elige qué destino seguirá la magia de Jeanne.');
      await new Promise(resolve => {
        const choosePath = (path, title) => {
          jeannePath = path;
          unlockedSkills = unlockedSkills.filter(skill => !skill.route || skill.route === path);
          activeSkills = activeSkills.map(skill =>
            skill.route && skill.route !== path ? { ...JEANNE_STARTER_SKILLS[0] } : skill,
          );
          resolve(title);
        };

        renderActionMenu([
          {
            t: 'Ruta de la Torre',
            s: 'Caos, terremotos y destrucción de defensas. +10% Atq. Mágico. Desbloquea hechizos malignos y cataclísmicos.',
            f: () => choosePath('tower', 'Jeanne abraza el poder destructivo de la Torre.'),
          },
          {
            t: 'Ruta de la Estrella',
            s: 'Sanación, escudos, bendiciones y magia de luz. +10% al daño de estados elementales. Desbloquea hechizos combinados, Sagrados y Cósmicos.',
            f: () => choosePath('star', 'Jeanne sigue la luz de la Estrella.'),
          },
        ], '', { allowWhenPartyTurnLocked: true });
      }).then(message => typeMessage(message, 500));

      renderInterface();
      return;
    }
    if (currentCharacter === 'varek' && [11, 21, 31, 41].includes(level)) {
      setCombatMessage('Elige qué instinto guiará la próxima apuesta.');
      await new Promise(resolve => {
        const choosePath = (path, title) => {
          if (varekPath === path) varekPathRank = Math.min(4, varekPathRank + 1);
          else {
            varekPath = path;
            varekPathRank = 1;
            unlockedSkills = unlockedSkills.filter(skill => !skill.route || skill.route === path);
            activeSkills = activeSkills.map(skill =>
              skill.route && skill.route !== path ? { ...VAREK_STARTER_SKILLS[0] } : skill,
            );
          }
          resolve(title);
        };

        renderActionMenu([
          {
            t: 'Ruta del Ludópata',
            s: '+5% crítico y +0,15 daño crítico de Baraja Sangrienta por rango. Juicio de la Milicia y Aliento del Viajero.',
            f: () => choosePath('ludopata', 'La suerte vuelve a sonreírle a Varek.'),
          },
          {
            t: 'Ruta del Baskerville',
            s: '+2 Atq. Físico y +10% daño de sangrado por rango. Malicious Spear Qliphoth y Breath of Doom.',
            f: () => choosePath('baskerville', 'La sangre de Baskerville despierta en Varek.'),
          },
        ], '', { allowWhenPartyTurnLocked: true });
      }).then(message => typeMessage(message, 500));

      renderInterface();
      return;
    }
    if (currentCharacter !== 'vanitas' || ![11, 21, 31, 41].includes(level)) return;

    setCombatMessage('Elige qué hacer con el poder del Libro.');
    await new Promise(resolve => {
      const choosePath = (path, title) => {
        if (vanitasPath === path) vanitasPathRank++;
        else {
          vanitasPath = path;
          vanitasPathRank = 1;
        }

        bonuses.bookPower = vanitasPath === 'curse' ? vanitasPathRank * 10 : 0;
        resolve(title);
      };

      renderActionMenu([
        {
          t: 'Ruta de la Bendición · Doctor Musical',
          s: 'Pociones más fuertes, humo duradero y trampas que dejan más sangrado.',
          f: () => choosePath('blessing', 'La Bendición afina tus herramientas.'),
        },
        {
          t: 'Ruta de la Maldición · Poseído Musical',
          s: 'El Libro gana poder, los aliados reescritos golpean más fuerte y los críticos absorben vida.',
          f: () => choosePath('curse', 'La Maldición deja que el Libro escriba contigo.'),
        },
      ], '', { allowWhenPartyTurnLocked: true });
    }).then(message => typeMessage(message, 500));

    renderInterface();
  }

  async function offerVanitasCalamityRoute() {
    const form = VANITAS_FORMS.isomorphic;
    if (currentCharacter !== 'vanitas' || level < form.unlockLevel || isomorphicFormUnlocked
      || vanitasCalamityRoutePromptOpen || (party && !partyInputEnabled)) {
      return;
    }

    const overlay = getElementById('vanitas-calamity-route');
    const choice = getElementById('vanitas-calamity-route-choice');
    vanitasCalamityRoutePromptOpen = true;
    lockCombatControls();
    overlay.hidden = false;
    getElementById('c').classList.add('vanitas-calamity-route-open');
    choice.focus();

    try {
      await new Promise(resolve => {
        choice.onclick = resolve;
      });
      isomorphicFormUnlocked = true;
    } finally {
      choice.onclick = null;
      overlay.hidden = true;
      getElementById('c').classList.remove('vanitas-calamity-route-open');
      vanitasCalamityRoutePromptOpen = false;
    }

    renderInterface();
    await typeMessage('Vanitas ha obtenido la Forma Isomorfa: White Hypercube.');
    if (party) {
      showCombatActions();
      setPartyInputEnabled(true);
    }
  }

  async function offerPartyProgression() {
    if (!party || !partyInputEnabled || party.rewardQueue || partyRewardPromptOpen
      || partyProgressionPromptOpen) return;
    partyProgressionPromptOpen = true;
    try {
      await offerVanitasPathUpgrade();
      if (currentCharacter === 'vanitas' && level >= VANITAS_FORMS.isomorphic.unlockLevel) {
        await offerVanitasCalamityRoute();
      }
      showCombatActions();
      setPartyInputEnabled(true);
    } finally {
      partyProgressionPromptOpen = false;
    }
  }

  function start(characterId = 'solaris') {
    if (!['solaris', 'vanitas', 'jeanne', 'varek', 'shooter'].includes(characterId)) return;

    hideIsomorphicCinematic();
    getElementById('vanitas-calamity-route').hidden = true;
    getElementById('vanitas-calamity-route-choice').onclick = null;
    getElementById('c').classList.remove('vanitas-calamity-route-open');
    vanitasCalamityRoutePromptOpen = false;
    party = null;
    partyInputEnabled = true;
    RunTracker.reset();
    bossTurnCount = 0;
    currentCharacter = characterId;
    level = 1;
    bonuses = {
      hp: 0,
      attack: 0,
      def: 0,
      vamp: 0,
      crit: 0,
      mp: 0,
      bookPower: 0,
    };
    hp = getMaxHealth();
    mp = getMaxMana();
    shooterAmmo = currentCharacter === 'shooter' ? 6 : 0;
    bag = {
      pot: 2,
      sup: 0,
      eter: 1,
      fen: 0,
      scrolls: 1,
      smoke: currentCharacter === 'vanitas' ? 1 : 0,
      trap: 0,
      bladeOil: 0,
      bookInk: 0,
      bloodLetter: 0,
      ammoBox: currentCharacter === 'shooter' ? 1 : 0,
    };
    unlockedSkills = [];
    corruption = 0;
    nextCorruptionGain = 5;
    frenzyTurns = 0;
    ({
      vanitasPath,
      vanitasPathRank,
      varekPath,
      varekPathRank,
      solarisPath,
      jeannePath,
    } = getInitialRouteState());
    playerStatuses = [];
    companion = null;
    activeTransformation = null;
    skillsBeforeTransformation = null;
    transformationTurns = 0;
    isomorphicFormUnlocked = false;
    isomorphicFormUsed = false;
    isomorphicEchoDamage = 0;
    isomorphicRetrocausalChain = 0;
    isomorphicLastCell = null;
    isomorphicSingularityReady = false;
    activeSkills = createStarterSkills();

    const playerImage = getElementById('kimg');
    playerImage.onerror = null;
    playerImage.src = currentCharacter === 'vanitas'
      ? './sprites/bard.png'
      : currentCharacter === 'jeanne' ? './sprites/witch.png'
        : currentCharacter === 'varek' ? './sprites/gambler.png'
          : currentCharacter === 'shooter' ? './sprites/shooterback.png' : './sprites/knight.png';
    playerImage.alt = currentCharacter === 'vanitas'
      ? 'Vanitas, bardo'
      : currentCharacter === 'jeanne' ? 'Jeanne, bruja'
        : currentCharacter === 'varek' ? 'Varek, Gambler'
          : currentCharacter === 'shooter' ? 'Durzum, tirador' : 'Solaris, caballero';
    getElementById('kw').classList.toggle('vanitas-player', currentCharacter === 'vanitas');
    getElementById('kw').classList.toggle('witch-player', currentCharacter === 'jeanne');
    getElementById('kw').classList.toggle('gambler-player', currentCharacter === 'varek');
    getElementById('kw').classList.toggle('shooter-player', currentCharacter === 'shooter');

    getElementById('kw').classList.remove('faint');
    spawnEnemy();
    updateZone();
    renderInterface();
    lockCombatControls();
    return typeMessage(`¡Comienza la aventura! ${enemy.n} bloquea el camino.`).then(showCombatActions);
  }

    return {
      start,
      startParty,
      getSaveData,
      getPartySnapshot: createPartySnapshot,
      loadPartySnapshot,
      loadSaveData,
      setPartyInputEnabled,
      handlePartyRewardTurn,
      offerPartyProgression,
      setPartyStateListener,
      setPartyLiveStateListener,
      setPartyActionListener,
      playPartyAction,
    };
})();

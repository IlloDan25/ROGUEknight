const attackSprite = name => `./sprites/boss-attacks/${name}.png`;
const attackFxSprite = name => `./sprites/boss-fx/${name}.png`;
const bossAwakeningFxSprite = name => `./sprites/boss-fx/${name}-awakening.png`;
const TARRASQUE_ATTACK_FX_ALIASES = {
  'tarrasque-crushing-impact': 'tarrasque-execution-strike',
  'tarrasque-draining-mist': 'tarrasque-soul-flare',
};

export const STAGE_BOSSES = {
  10: {
    id: 'custodia',
    round: 10,
    n: 'Custodia de la Savia Ciega',
    e: '🦌',
    u: './sprites/monsters/bosses/round-10.png',
    cl: 'Constructo',
    theme: 'forest',
    stats: {
      health: 1.3,
      attack: .88,
      affinities: { Fuego: 1.4, Veneno: .5, Corte: .85 },
    },
    intro: 'La Custodia alza la cabeza: «La savia recuerda cada paso que diste sobre mis raíces».',
    attacks: [
      {
        id: 'root-snare',
        sprite: attackSprite('blind-roots'),
        line: 'Las raíces ciegas irrumpen bajo tus pies.',
        damageMultiplier: 1,
        parries: 2,
        status: { id: 'poison', label: 'Savia negra', turns: 2, damage: 3 },
      },
      {
        id: 'sap-lantern',
        sprite: attackSprite('blind-roots'),
        line: 'Una luz verde estalla desde el pecho hueco de la Custodia.',
        damageMultiplier: .78,
        parries: 1,
        manaDrain: 3,
      },
    ],
  },
  20: {
    id: 'sacristan',
    round: 20,
    n: 'Sacristán del Pozo',
    e: '🔔',
    u: './sprites/monsters/bosses/round-20.png',
    cl: 'No-muerto',
    theme: 'dungeon',
    stats: {
      health: 1.08,
      attack: 1.08,
      affinities: { Sagrado: 1.35, Arcano: .75, Contundente: 1.2 },
    },
    intro: 'El Sacristán hace sonar la campana: «Aquí abajo, hasta los muertos pagan diezmo».',
    attacks: [
      {
        id: 'drowned-toll',
        sprite: attackSprite('drowned-bell'),
        line: 'La campana hundida descarga una onda que roba el aliento.',
        damageMultiplier: .9,
        parries: 2,
        manaDrain: 4,
      },
      {
        id: 'chain-requiem',
        sprite: attackSprite('drowned-bell'),
        line: 'Una cadena surge del pozo y busca tu garganta.',
        damageMultiplier: 1.12,
        parries: 1,
        status: { id: 'bleed', label: 'Sangrado', turns: 2, damage: 4 },
      },
    ],
    phaseTwo: {
      name: 'Sacristán del Pozo — Campana de Tres Lamentos',
      u: './sprites/monsters/bosses/round-20-phase-2.png',
      awakeningFxSprite: bossAwakeningFxSprite('sacristan'),
      line: 'El Sacristán se arranca la campana y la hace girar sobre una cadena. «Que cada golpe diga el nombre de un muerto».',
      attacks: [
        {
          id: 'threefold-toll',
          sprite: attackSprite('bell-chain'),
          line: 'La campana gira sobre la cadena; los tres cráneos gritan desde el cuello.',
          damageMultiplier: 1.12,
          parries: 3,
          status: { id: 'bleed', label: 'Sangrado', turns: 2, damage: 5 },
        },
        {
          id: 'badajo-del-pozo',
          sprite: attackSprite('threefold-echo'),
          line: 'El badajo revienta el aire y una onda sonora barre la cripta.',
          damageMultiplier: 1.38,
          parries: 1,
          manaDrain: 6,
        },
      ],
    },
  },
  30: {
    id: 'monarca',
    round: 30,
    n: 'Monarca de la Veta Negra',
    e: '⛏️',
    u: './sprites/monsters/bosses/round-30.png',
    cl: 'Gigante',
    theme: 'cavern',
    stats: {
      health: 1.48,
      attack: 1.24,
      affinities: { Corte: .8, Contundente: .7, Arcano: 1.3, Fuego: .85 },
    },
    intro: 'El Monarca golpea la veta con el pico: «Cada imperio termina bajo tierra».',
    attacks: [
      {
        id: 'seam-splitter',
        sprite: attackSprite('black-ore'),
        line: 'El pico real cae con fuerza suficiente para partir la galería.',
        damageMultiplier: 1.38,
        parries: 1,
      },
      {
        id: 'orequake',
        sprite: attackSprite('black-ore'),
        line: 'La veta negra tiembla y una lluvia de esquirlas cruza la sala.',
        damageMultiplier: .82,
        parries: 3,
        status: { id: 'bleed', label: 'Heridas de mineral', turns: 2, damage: 3 },
      },
    ],
  },
  40: {
    id: 'viuda',
    round: 40,
    n: 'Viuda de Junco',
    e: '🕸️',
    u: './sprites/monsters/bosses/round-40.png',
    cl: 'Aberración',
    theme: 'swamp',
    stats: {
      health: .94,
      attack: 1.02,
      affinities: { Fuego: 1.5, Veneno: .4, Hielo: 1.2, Sagrado: 1.25 },
    },
    intro: 'La Viuda inclina su máscara: «No temas al pantano. Teme a lo que devuelve».',
    attacks: [
      {
        id: 'reed-lash',
        sprite: attackSprite('widow-reeds'),
        line: 'Los juncos se tensan y restallan como látigos.',
        damageMultiplier: .9,
        parries: 2,
        status: { id: 'poison', label: 'Veneno del pantano', turns: 2, damage: 4 },
      },
      {
        id: 'mire-lullaby',
        sprite: attackSprite('widow-reeds'),
        line: 'La ciénaga exhala un canto dulce que apaga tu vigor.',
        damageMultiplier: .72,
        parries: 1,
        manaDrain: 5,
      },
    ],
  },
  50: {
    id: 'escriba',
    round: 50,
    n: 'Escriba del Último Aliento',
    e: '📜',
    u: './sprites/monsters/bosses/round-50.png',
    cl: 'No-muerto',
    theme: 'crypt',
    stats: {
      health: 1.27,
      attack: .92,
      affinities: { Sagrado: 1.45, Arcano: .8, Rúnico: .7, Sangre: .5 },
    },
    intro: 'El Escriba moja la pluma en ceniza: «Tu nombre ya ocupa su última línea».',
    attacks: [
      {
        id: 'ink-edict',
        sprite: attackSprite('last-ink'),
        line: 'Un sello de tinta se cierra sobre tu sombra.',
        damageMultiplier: .86,
        parries: 1,
        manaDrain: 6,
      },
      {
        id: 'last-quill',
        sprite: attackSprite('last-ink'),
        line: 'La pluma atraviesa el aire y escribe una herida en tu pecho.',
        damageMultiplier: 1.24,
        parries: 2,
        status: { id: 'bleed', label: 'Sangrado', turns: 2, damage: 5 },
      },
    ],
  },
  60: {
    id: 'oraculo',
    round: 60,
    n: 'Oráculo de los Párpados Cosidos',
    e: '👁️',
    u: './sprites/monsters/bosses/round-60.png',
    cl: 'No-muerto espectral',
    theme: 'oracle',
    stats: {
      health: .88,
      attack: 1.27,
      affinities: { Contundente: 1.35, Corte: 1.2, Arcano: .7, Rúnico: .65 },
    },
    intro: 'El Oráculo habla sin abrir los ojos: «He visto el instante exacto en que caes».',
    attacks: [
      {
        id: 'stitched-gaze',
        sprite: attackSprite('stitched-eye'),
        line: 'Los párpados cosidos vibran; algo te mira desde dentro.',
        damageMultiplier: .88,
        parries: 1,
        manaDrain: 5,
      },
      {
        id: 'nail-rain',
        sprite: attackSprite('stitched-eye'),
        line: 'Clavos de luz descienden siguiendo cada uno de tus pasos.',
        damageMultiplier: 1.08,
        parries: 3,
        status: { id: 'poison', label: 'Luz abrasadora', turns: 2, damage: 5 },
      },
    ],
    phaseTwo: {
      name: 'Oráculo de los Párpados Cosidos — Ojo Desatado',
      u: './sprites/monsters/bosses/round-60-phase-2.png',
      awakeningFxSprite: bossAwakeningFxSprite('oraculo'),
      line: 'Los hilos se rompen. «Ya no veo tu muerte. La he elegido».',
      attacks: [
        {
          id: 'unthreaded-future',
          sprite: attackSprite('stitched-eye'),
          line: 'El futuro se deshilacha en tres golpes inevitables.',
          damageMultiplier: 1.12,
          parries: 3,
          status: { id: 'poison', label: 'Luz abrasadora', turns: 2, damage: 6 },
        },
        {
          id: 'futureless-sun',
          sprite: attackSprite('stitched-eye'),
          line: 'Un sol blanco borra todas las salidas.',
          damageMultiplier: 1.48,
          parries: 1,
          manaDrain: 8,
        },
      ],
    },
  },
  70: {
    id: 'farolero',
    round: 70,
    n: 'Farolero de los Rostros Perdidos',
    e: '🏮',
    u: './sprites/monsters/bosses/round-70.png',
    cl: 'Gigante',
    theme: 'frost',
    stats: {
      health: 1.22,
      attack: 1.12,
      affinities: { Hielo: .35, Fuego: 1.5, Sagrado: 1.15, Arcano: .95 },
    },
    intro: 'El Farolero alza la lámpara: «La llama azul solo guía a quienes ya dejaron de respirar».',
    attacks: [
      {
        id: 'wick-of-the-drowned',
        sprite: attackSprite('frost-lantern'),
        line: 'La llama azul bebe el calor de tu sangre y el maná de tu alma.',
        damageMultiplier: .82,
        parries: 1,
        manaDrain: 5,
      },
      {
        id: 'snow-of-faces',
        sprite: attackSprite('whiteout'),
        line: 'Las máscaras de la ventisca gritan y una nevada de hielo te alcanza.',
        damageMultiplier: 1.08,
        parries: 3,
        status: { id: 'bleed', label: 'Cortes de escarcha', turns: 2, damage: 4 },
      },
    ],
  },
  80: {
    id: 'reina-brasa',
    round: 80,
    n: 'Reina del Sol Calcinado',
    e: '☀️',
    u: './sprites/monsters/bosses/round-80.png',
    cl: 'Demonio',
    theme: 'ember',
    stats: {
      health: 1.02,
      attack: 1.48,
      affinities: { Fuego: .35, Hielo: 1.55, Sagrado: 1.05, Sangre: .6 },
    },
    intro: 'La Reina alza el hacha hacia el halo: «No es el sol lo que os juzga. Soy yo».',
    attacks: [
      {
        id: 'eclipse-cleave',
        sprite: attackSprite('sun-cleave'),
        line: 'El hacha dibuja un eclipse ardiente que parte el aire.',
        damageMultiplier: 1.22,
        parries: 2,
        status: { id: 'bleed', label: 'Corte de escoria', turns: 2, damage: 5 },
      },
      {
        id: 'noon-crown',
        sprite: attackSprite('cinder-crown'),
        line: 'El halo se cierra; una lluvia de brasas cae sobre el campo.',
        damageMultiplier: .88,
        parries: 3,
        manaDrain: 4,
      },
    ],
  },
  90: {
    id: 'vigilia-roja',
    round: 90,
    n: 'Caballero de la Vigilia Roja',
    e: '⚔️',
    u: './sprites/monsters/bosses/round-90.png',
    cl: 'No-muerto',
    theme: 'vigil',
    stats: {
      health: 1.36,
      attack: 1.35,
      affinities: { Corte: .75, Contundente: 1.1, Sangre: .55, Sagrado: 1.35, Rúnico: .8, Arcano: .9 },
    },
    intro: 'El Caballero inclina la hoja: «No necesitas mirarme. Ellos ya te han visto».',
    attacks: [
      {
        id: 'red-oath',
        sprite: attackSprite('red-oath'),
        line: 'La espada roja marca una línea que tu cuerpo sigue antes que tu voluntad.',
        damageMultiplier: 1.08,
        parries: 2,
        status: { id: 'bleed', label: 'Herida del juramento', turns: 2, damage: 4 },
      },
      {
        id: 'cloak-witness',
        sprite: attackSprite('witness-eyes'),
        line: 'Los ojos de la capa se abren y te clavan con la mirada.',
        damageMultiplier: .84,
        parries: 1,
        manaDrain: 5,
      },
    ],
    phaseTwo: {
      name: 'Caballero de la Vigilia Roja — Mil Testigos',
      u: './sprites/monsters/bosses/round-90-phase-2.png',
      awakeningFxSprite: bossAwakeningFxSprite('vigilia-roja'),
      line: 'La capa se abre en decenas de pupilas. «Que cada ojo recuerde tu caída».',
      attacks: [
        {
          id: 'thousand-gazes',
          sprite: attackSprite('witness-eyes'),
          line: 'Las pupilas del manto lanzan tres cortes desde ángulos distintos.',
          damageMultiplier: 1.12,
          parries: 3,
          status: { id: 'bleed', label: 'Herida del juramento', turns: 2, damage: 6 },
        },
        {
          id: 'unavoidable-vow',
          sprite: attackSprite('red-oath'),
          line: 'La espada atraviesa la herida que aún no habías recibido.',
          damageMultiplier: 1.55,
          parries: 1,
          manaDrain: 7,
        },
      ],
    },
  },
};

const BOSS_ATTACK_SUBJECTS = {
  custodia: { es: 'La Custodia', en: 'The Custodian' },
  sacristan: { es: 'El Sacristán', en: 'The Sacristan' },
  monarca: { es: 'El Monarca', en: 'The Monarch' },
  viuda: { es: 'La Viuda', en: 'The Widow' },
  escriba: { es: 'El Escriba', en: 'The Scribe' },
  oraculo: { es: 'El Oráculo', en: 'The Oracle' },
  farolero: { es: 'El Farolero', en: 'The Lamplighter' },
  'reina-brasa': { es: 'La Reina', en: 'The Queen' },
  'vigilia-roja': { es: 'El Caballero', en: 'The Knight' },
  tarrasque: { es: 'El Tarrasque', en: 'The Tarrasque' },
};

const BOSS_ATTACK_TEMPLATES = [
  {
    id: 'splinter-rain',
    name: 'Lluvia de esquirlas',
    es: 'desata una lluvia de fragmentos afilados.',
    en: 'unleashes a rain of razor-sharp shards.',
    damageMultiplier: .72,
    parries: 3,
    status: { id: 'bleed', label: 'Heridas leves', turns: 2, damage: 3 },
  },
  {
    id: 'sapping-pulse',
    name: 'Pulso agotador',
    es: 'libera una onda que drena tu energía.',
    en: 'releases a wave that drains your energy.',
    damageMultiplier: 1.08,
    parries: 1,
    manaDrain: 4,
  },
  {
    id: 'sweeping-arc',
    name: 'Arco devastador',
    es: 'barre el campo con un arco imposible de ignorar.',
    en: 'sweeps the battlefield with an impossible-to-ignore arc.',
    damageMultiplier: .88,
    parries: 4,
  },
  {
    id: 'venomous-volley',
    name: 'Salva tóxica',
    es: 'dispara una salva que deja una herida envenenada.',
    en: 'fires a volley that leaves a poisoned wound.',
    damageMultiplier: 1.18,
    parries: 2,
    status: { id: 'poison', label: 'Veneno', turns: 2, damage: 4 },
  },
  {
    id: 'crushing-impact',
    name: 'Impacto aplastante',
    es: 'descarga un golpe que hace temblar el escenario.',
    en: 'unleashes a blow that shakes the battlefield.',
    damageMultiplier: 1.42,
    parries: 1,
  },
  {
    id: 'draining-mist',
    name: 'Bruma devoradora',
    es: 'extiende una bruma que roba maná y fuerza.',
    en: 'spreads a mist that steals mana and strength.',
    damageMultiplier: .8,
    parries: 2,
    manaDrain: 6,
  },
  {
    id: 'rending-barrage',
    name: 'Descarga desgarradora',
    es: 'encadena varios impactos y abre cortes profundos.',
    en: 'chains several hits together and opens deep wounds.',
    damageMultiplier: 1.12,
    parries: 3,
    status: { id: 'bleed', label: 'Sangrado', turns: 3, damage: 5 },
  },
  {
    id: 'soul-flare',
    name: 'Llamarada del alma',
    es: 'concentra su poder en una explosión brutal.',
    en: 'focuses its power into a brutal explosion.',
    damageMultiplier: 1.68,
    parries: 1,
    manaDrain: 5,
  },
  {
    id: 'execution-strike',
    name: 'Golpe de ejecución',
    es: 'apunta a tu punto débil con precisión letal.',
    en: 'targets your weak point with lethal precision.',
    damageMultiplier: 1.92,
    parries: 2,
    status: { id: 'bleed', label: 'Herida profunda', turns: 3, damage: 7 },
  },
  {
    id: 'world-breaker',
    name: 'Ruptura del mundo',
    es: 'desata una fuerza desmedida que arrasa todo a su paso.',
    en: 'unleashes overwhelming force that devastates everything in its path.',
    damageMultiplier: 2.2,
    parries: 4,
    manaDrain: 8,
    status: { id: 'poison', label: 'Agonía', turns: 3, damage: 8 },
  },
];

function createSupplementalAttacks(boss, phaseTwo, templateIndexes) {
  const subject = BOSS_ATTACK_SUBJECTS[boss.id];
  const phasePrefix = phaseTwo ? 'phase-two-' : '';
  return templateIndexes.map(templateIndex => {
    const template = BOSS_ATTACK_TEMPLATES[templateIndex];
    const id = `${boss.id}-${phasePrefix}${template.id}`;
    return {
      id,
      name: template.name,
      sprite: attackSprite(id),
      line: {
        es: `${subject.es} ${template.es}`,
        en: `${subject.en} ${template.en}`,
      },
      damageMultiplier: template.damageMultiplier,
      parries: template.parries,
      ...(template.manaDrain ? { manaDrain: template.manaDrain } : {}),
      ...(template.status ? { status: { ...template.status } } : {}),
    };
  });
}

function expandBossAttackPool(boss, attacks, phaseTwo, targetSize, templateIndexes) {
  return [
    ...attacks.map(attack => ({ ...attack, sprite: attackSprite(attack.id) })),
    ...createSupplementalAttacks(boss, phaseTwo, templateIndexes),
  ]
    .slice(0, targetSize)
    .map(attack => ({
      ...attack,
      fxSprite: attackFxSprite(TARRASQUE_ATTACK_FX_ALIASES[attack.id] || attack.id),
    }));
}

for (const boss of Object.values(STAGE_BOSSES)) {
  if (boss.phaseTwo) {
    boss.attacks = expandBossAttackPool(boss, boss.attacks, false, 6, [0, 1, 2, 4]);
    boss.phaseTwo.attacks = expandBossAttackPool(boss, boss.phaseTwo.attacks, true, 6, [5, 6, 8, 9]);
  } else {
    boss.attacks = expandBossAttackPool(
      boss,
      boss.attacks,
      false,
      12,
      BOSS_ATTACK_TEMPLATES.map((_, index) => index),
    );
  }
}

export const TARRASQUE_BOSS = {
  id: 'tarrasque',
  awakeningFxSprite: bossAwakeningFxSprite('tarrasque'),
  attacks: createSupplementalAttacks(
    { id: 'tarrasque' },
    false,
    [0, 1, 2, 3, 4, 5],
  ).map(attack => ({
    ...attack,
    fxSprite: attackFxSprite(TARRASQUE_ATTACK_FX_ALIASES[attack.id] || attack.id),
  })),
  phaseTwo: {
    attacks: createSupplementalAttacks(
      { id: 'tarrasque' },
      true,
      [4, 5, 6, 7, 8, 9],
    ).map(attack => ({ ...attack, fxSprite: attackFxSprite(attack.id) })),
  },
};

const STAGE_BOSSES_BY_NAME = Object.fromEntries(
  Object.values(STAGE_BOSSES).map(boss => [boss.n, boss]),
);

const STAGE_BOSS_NAME_TRANSLATIONS = {
  'Custodia de la Savia Ciega': {
    en: 'Custodian of Blind Sap',
    ja: '盲目の樹液の番人',
    zh: '盲沼树液守护者',
  },
  'Sacristán del Pozo': {
    en: 'Sacristan of the Well',
    ja: '井戸の聖具係',
    zh: '深井司祭',
  },
  'Sacristán del Pozo — Campana de Tres Lamentos': {
    en: 'Sacristan of the Well — Bell of Three Laments',
    ja: '井戸の聖具係 — 三つの嘆きの鐘',
    zh: '深井司祭——三哀之钟',
  },
  'Monarca de la Veta Negra': {
    en: 'Monarch of the Black Vein',
    ja: '黒鉱脈の君主',
    zh: '黑脉君王',
  },
  'Viuda de Junco': {
    en: 'Reed Widow',
    ja: '葦の未亡人',
    zh: '芦苇寡妇',
  },
  'Escriba del Último Aliento': {
    en: 'Scribe of the Last Breath',
    ja: '最後の吐息の書記',
    zh: '最后一息抄写者',
  },
  'Oráculo de los Párpados Cosidos': {
    en: 'Oracle of the Stitched Eyelids',
    ja: '縫い閉じられたまぶたの預言者',
    zh: '缝目之眼先知',
  },
  'Oráculo de los Párpados Cosidos — Ojo Desatado': {
    en: 'Oracle of the Stitched Eyelids — Unbound Eye',
    ja: '縫い閉じられたまぶたの預言者 — 解き放たれた眼',
    zh: '缝目之眼先知——解缚之眼',
  },
  'Farolero de los Rostros Perdidos': {
    en: 'Lamplighter of Lost Faces',
    ja: '失われた顔の灯守',
    zh: '失面引灯人',
  },
  'Reina del Sol Calcinado': {
    en: 'Queen of the Scorched Sun',
    ja: '灼けた太陽の女王',
    zh: '焦日女王',
  },
  'Caballero de la Vigilia Roja': {
    en: 'Knight of the Red Vigil',
    ja: '赤き夜警の騎士',
    zh: '赤色守夜骑士',
  },
  'Caballero de la Vigilia Roja — Mil Testigos': {
    en: 'Knight of the Red Vigil — A Thousand Witnesses',
    ja: '赤き夜警の騎士 — 千の証人',
    zh: '赤色守夜骑士——千眼见证',
  },
};

export function localizeStageBossName(boss, language = 'es', phaseTwo = false) {
  const name = phaseTwo && boss?.phaseTwo ? boss.phaseTwo.name : boss?.n;
  return STAGE_BOSS_NAME_TRANSLATIONS[name]?.[language] || name || '';
}

export function getStageBossForRound(round) {
  return STAGE_BOSSES[round] || null;
}

export function getStageBossByName(name) {
  return STAGE_BOSSES_BY_NAME[name] || null;
}

export function getStageBossAttack(boss, turn, phaseTwo = false, selectedAttackIds = null) {
  const attackPool = phaseTwo && boss?.phaseTwo ? boss.phaseTwo.attacks : boss?.attacks;
  const attacks = selectedAttackIds
    ? selectedAttackIds.map(id => attackPool?.find(attack => attack.id === id)).filter(Boolean)
    : attackPool;
  if (!attacks?.length) return null;
  return attacks[(Math.max(1, turn) - 1) % attacks.length];
}

export function selectStageBossAttackSet(boss, random = Math.random) {
  if (!boss?.attacks?.length) return null;
  const select = (attacks, count) => {
    const indexes = attacks.map((_, index) => index);
    for (let index = indexes.length - 1; index > 0; index--) {
      const randomIndex = Math.min(index, Math.floor(random() * (index + 1)));
      [indexes[index], indexes[randomIndex]] = [indexes[randomIndex], indexes[index]];
    }
    return indexes.slice(0, count).map(index => attacks[index].id);
  };
  const hasSecondPhase = Boolean(boss.phaseTwo?.attacks?.length);
  return {
    phaseOne: select(boss.attacks, hasSecondPhase ? 2 : 4),
    phaseTwo: hasSecondPhase ? select(boss.phaseTwo.attacks, 2) : [],
  };
}

export function restoreStageBossAttackSet(boss, attackSet) {
  if (!boss?.attacks?.length) return null;
  if (!attackSet) return selectStageBossAttackSet(boss);
  const hasSecondPhase = Boolean(boss.phaseTwo?.attacks?.length);
  const validate = (ids, attacks, expectedLength) => {
    if (!Array.isArray(ids) || ids.length !== expectedLength || new Set(ids).size !== ids.length) {
      throw new Error('El conjunto de ataques del jefe no es válido.');
    }
    const availableIds = new Set(attacks.map(attack => attack.id));
    if (ids.some(id => typeof id !== 'string' || !availableIds.has(id))) {
      throw new Error('El conjunto de ataques del jefe no coincide con sus movimientos.');
    }
    return [...ids];
  };
  return {
    phaseOne: validate(attackSet.phaseOne, boss.attacks, hasSecondPhase ? 2 : 4),
    phaseTwo: hasSecondPhase ? validate(attackSet.phaseTwo, boss.phaseTwo.attacks, 2) : [],
  };
}

export function getStageBossSprite(boss, phaseTwo = false) {
  return (phaseTwo && boss?.phaseTwo?.u) || boss?.u || '';
}

export function scaleStageBossStats(boss, stats) {
  if (!boss) return stats;
  return {
    mx: Math.max(1, Math.round(stats.mx * boss.stats.health)),
    attack: stats.attack * boss.stats.attack,
  };
}

const STAGE_BOSS_DIALOGUE_TRANSLATIONS = {
  'La Custodia alza la cabeza: «La savia recuerda cada paso que diste sobre mis raíces».': {
    en: 'The Custodian raises her head: “The sap remembers every step you took across my roots.”',
    ja: '番人は顔を上げる。「樹液は、私の根を踏んだ足取りをすべて覚えている。」',
    zh: '守护者抬起头：“树液记得你踏过我根须的每一步。”',
  },
  'Las raíces ciegas irrumpen bajo tus pies.': {
    en: 'Blind roots burst from beneath your feet.',
    ja: '盲目の根が足元から突き出す。',
    zh: '盲根从你脚下破土而出。',
  },
  'Una luz verde estalla desde el pecho hueco de la Custodia.': {
    en: 'Green light erupts from the Custodian’s hollow chest.',
    ja: '番人の空洞の胸から緑の光が弾ける。',
    zh: '绿光从守护者空洞的胸腔中迸发。',
  },
  'El Sacristán hace sonar la campana: «Aquí abajo, hasta los muertos pagan diezmo».': {
    en: 'The Sacristan tolls the bell: “Down here, even the dead pay their tithe.”',
    ja: '聖具係が鐘を鳴らす。「ここでは死者でさえ十分の一税を払う。」',
    zh: '司祭敲响钟声：“在这下面，连死人也得缴什一税。”',
  },
  'La campana hundida descarga una onda que roba el aliento.': {
    en: 'The drowned bell releases a wave that steals your breath.',
    ja: '沈んだ鐘が息を奪う波を放つ。',
    zh: '沉钟释放出夺走呼吸的冲击波。',
  },
  'Una cadena surge del pozo y busca tu garganta.': {
    en: 'A chain lashes out of the well for your throat.',
    ja: '井戸から鎖が伸び、喉を狙う。',
    zh: '一条锁链从井中窜出，直取你的咽喉。',
  },
  'El Sacristán se arranca la campana y la hace girar sobre una cadena. «Que cada golpe diga el nombre de un muerto».': {
    en: 'The Sacristan tears the bell free and whirls it on its chain. “Let every strike speak a dead man’s name.”',
    ja: '聖具係は鐘を引きちぎり、鎖で振り回す。「一撃ごとに死者の名を告げよう。」',
    zh: '司祭扯下钟，将它系在锁链上挥舞：“让每一击都说出一个死者的名字。”',
  },
  'La campana gira sobre la cadena; los tres cráneos gritan desde el cuello.': {
    en: 'The bell whirls on its chain; the three skulls scream from the Sacristan’s neck.',
    ja: '鎖の鐘が旋回し、聖具係の首にある三つの頭蓋が叫ぶ。',
    zh: '钟沿锁链旋转；司祭颈上的三颗头骨同时尖叫。',
  },
  'El badajo revienta el aire y una onda sonora barre la cripta.': {
    en: 'The clapper ruptures the air, sending a sound wave through the crypt.',
    ja: '鐘舌が空気を打ち砕き、音波が地下聖堂をなぎ払う。',
    zh: '钟锤震裂空气，声浪席卷整个地穴。',
  },
  'El Monarca golpea la veta con el pico: «Cada imperio termina bajo tierra».': {
    en: 'The Monarch strikes the seam with his pick: “Every empire ends underground.”',
    ja: '君主はつるはしで鉱脈を打つ。「どんな帝国も、最後は地下に沈む。」',
    zh: '君王用镐击中矿脉：“每个帝国最终都将埋入地下。”',
  },
  'El pico real cae con fuerza suficiente para partir la galería.': {
    en: 'The royal pick falls with enough force to split the cavern.',
    ja: '王のつるはしが坑道を断ち割る勢いで振り下ろされる。',
    zh: '王者之镐轰然落下，足以劈裂整座矿洞。',
  },
  'La veta negra tiembla y una lluvia de esquirlas cruza la sala.': {
    en: 'The black vein shudders, sending a storm of shards across the chamber.',
    ja: '黒い鉱脈が震え、破片の嵐が広間を駆け抜ける。',
    zh: '黑色矿脉震颤，碎片风暴席卷大厅。',
  },
  'La Viuda inclina su máscara: «No temas al pantano. Teme a lo que devuelve».': {
    en: 'The Widow tilts her mask: “Fear not the swamp. Fear what it gives back.”',
    ja: '未亡人は仮面を傾ける。「沼を恐れるな。沼が返すものを恐れよ。」',
    zh: '寡妇微微倾斜面具：“别怕沼泽。要怕它归还的东西。”',
  },
  'Los juncos se tensan y restallan como látigos.': {
    en: 'The reeds snap taut and crack like whips.',
    ja: '葦が張り詰め、鞭のようにしなる。',
    zh: '芦苇骤然绷紧，像鞭子般抽来。',
  },
  'La ciénaga exhala un canto dulce que apaga tu vigor.': {
    en: 'The mire exhales a sweet song that drains your strength.',
    ja: '沼地が甘い歌を吐き出し、力を奪う。',
    zh: '泥沼吐出甜美的歌声，消磨你的气力。',
  },
  'El Escriba moja la pluma en ceniza: «Tu nombre ya ocupa su última línea».': {
    en: 'The Scribe dips his quill in ash: “Your name already fills its final line.”',
    ja: '書記は羽根ペンを灰に浸す。「お前の名は、もう最後の一行にある。」',
    zh: '抄写者将羽笔浸入灰烬：“你的名字已经写在最后一行。”',
  },
  'Un sello de tinta se cierra sobre tu sombra.': {
    en: 'An ink seal closes around your shadow.',
    ja: '墨の印が影を封じ込める。',
    zh: '墨印在你的影子上闭合。',
  },
  'La pluma atraviesa el aire y escribe una herida en tu pecho.': {
    en: 'The quill cuts through the air and writes a wound across your chest.',
    ja: '羽根ペンが空を切り、胸に傷を書き刻む。',
    zh: '羽笔划破空气，在你胸前写下一道伤口。',
  },
  'El Oráculo habla sin abrir los ojos: «He visto el instante exacto en que caes».': {
    en: 'The Oracle speaks without opening her eyes: “I have seen the exact moment you fall.”',
    ja: '預言者は目を開かずに語る。「お前が倒れる瞬間を、正確に見た。」',
    zh: '先知没有睁眼便开口：“我看见了你倒下的确切瞬间。”',
  },
  'Los párpados cosidos vibran; algo te mira desde dentro.': {
    en: 'The stitched eyelids tremble; something watches you from within.',
    ja: '縫い合わされたまぶたが震える。内側から何かが見つめている。',
    zh: '缝合的眼睑微微颤动；有什么东西正从里面注视着你。',
  },
  'Clavos de luz descienden siguiendo cada uno de tus pasos.': {
    en: 'Nails of light descend, tracking your every step.',
    ja: '光の釘が降り注ぎ、お前の一歩一歩を追う。',
    zh: '光之钉落下，追踪着你迈出的每一步。',
  },
  'Los hilos se rompen. «Ya no veo tu muerte. La he elegido».': {
    en: 'The threads snap. “I no longer see your death. I have chosen it.”',
    ja: '糸が切れる。「もうお前の死は見えない。私が選んだ。」',
    zh: '丝线崩断：“我不再预见你的死。我已替你选定。”',
  },
  'El futuro se deshilacha en tres golpes inevitables.': {
    en: 'The future unravels in three inevitable strikes.',
    ja: '未来が、避けられぬ三撃となってほつれていく。',
    zh: '未来在三次不可避免的打击中逐渐散开。',
  },
  'Un sol blanco borra todas las salidas.': {
    en: 'A white sun erases every way out.',
    ja: '白い太陽が、すべての逃げ道を消し去る。',
    zh: '一轮白日抹去了所有退路。',
  },
  'El Farolero alza la lámpara: «La llama azul solo guía a quienes ya dejaron de respirar».': {
    en: 'The Lamplighter raises his lantern: “The blue flame guides only those who have stopped breathing.”',
    ja: '灯守がランタンを掲げる。「青い炎が導くのは、もう息をしていない者だけだ。」',
    zh: '引灯人举起提灯：“蓝焰只为停止呼吸的人指路。”',
  },
  'La llama azul bebe el calor de tu sangre y el maná de tu alma.': {
    en: 'The blue flame drinks the warmth of your blood and the mana of your soul.',
    ja: '青い炎が血の温もりと魂のマナを吸い取る。',
    zh: '蓝焰吞噬你血液的温度与灵魂中的法力。',
  },
  'Las máscaras de la ventisca gritan y una nevada de hielo te alcanza.': {
    en: 'The blizzard’s masks scream as a storm of ice engulfs you.',
    ja: '吹雪の仮面が叫び、氷の嵐が襲いかかる。',
    zh: '暴风雪中的面具齐声尖叫，冰雪风暴将你吞没。',
  },
  'La Reina alza el hacha hacia el halo: «No es el sol lo que os juzga. Soy yo».': {
    en: 'The Queen raises her axe toward the halo: “The sun does not judge you. I do.”',
    ja: '女王は光輪へ斧を掲げる。「お前たちを裁くのは太陽ではない。私だ。」',
    zh: '女王将斧举向光环：“审判你们的不是太阳，是我。”',
  },
  'El hacha dibuja un eclipse ardiente que parte el aire.': {
    en: 'The axe draws a burning eclipse that cleaves the air.',
    ja: '斧が燃える日食を描き、空気を断ち割る。',
    zh: '战斧划出一道燃烧的日蚀，将空气劈开。',
  },
  'El halo se cierra; una lluvia de brasas cae sobre el campo.': {
    en: 'The halo closes; a rain of embers falls across the battlefield.',
    ja: '光輪が閉じ、戦場に燃えさしの雨が降り注ぐ。',
    zh: '光环收拢，余烬如雨落满战场。',
  },
  'El Caballero inclina la hoja: «No necesitas mirarme. Ellos ya te han visto».': {
    en: 'The Knight lowers his blade: “You need not look at me. They have already seen you.”',
    ja: '騎士は刃を傾ける。「私を見る必要はない。彼らはもうお前を見た。」',
    zh: '骑士垂下剑锋：“你不必看我。他们已经看见你了。”',
  },
  'La espada roja marca una línea que tu cuerpo sigue antes que tu voluntad.': {
    en: 'The red sword marks a line your body follows before your will can resist.',
    ja: '赤い剣が線を描く。意志が抗う前に、体がその軌跡をたどる。',
    zh: '红剑划出一道轨迹，你的身体先于意志追随而去。',
  },
  'Los ojos de la capa se abren y te clavan con la mirada.': {
    en: 'The eyes in the cloak open and pin you in their gaze.',
    ja: '外套の目が開き、その視線がお前を縫い留める。',
    zh: '披风上的眼睛睁开，目光将你钉在原地。',
  },
  'La capa se abre en decenas de pupilas. «Que cada ojo recuerde tu caída».': {
    en: 'The cloak unfolds into dozens of pupils. “Let every eye remember your fall.”',
    ja: '外套が数十の瞳へと開く。「すべての目に、お前の最期を刻もう。」',
    zh: '披风展开，显露出数十只瞳孔：“让每一只眼都记住你的败亡。”',
  },
  'Las pupilas del manto lanzan tres cortes desde ángulos distintos.': {
    en: 'The cloak’s pupils unleash three slashes from different angles.',
    ja: '外套の瞳が異なる角度から三つの斬撃を放つ。',
    zh: '披风上的瞳孔从不同角度斩出三道攻击。',
  },
  'La espada atraviesa la herida que aún no habías recibido.': {
    en: 'The sword pierces the wound you have not yet received.',
    ja: '剣が、まだ受けていない傷を貫く。',
    zh: '长剑刺穿了你尚未受下的伤口。',
  },
};

export function localizeStageBossText(message, language = 'es') {
  if (message && typeof message === 'object') return message[language] || message.es || '';
  return STAGE_BOSS_DIALOGUE_TRANSLATIONS[message]?.[language] || message;
}

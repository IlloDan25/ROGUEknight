// Datos de monstruos y reglas de afinidad, separados del motor para facilitar el balance.
// Datos visuales editables: rutas externas mantienen ligero el HTML y el emoji sirve como respaldo.
import { STAGE_BOSSES } from './stage-bosses.js';

export const MONSTER_SPRITES = {
  "Goblin": "./sprites/creatures/goblin.png",
  "Lobo Huargo": "./sprites/creatures/lobo-huargo.png",
  "Araña Gigante": "./sprites/creatures/arana-gigante.png",
  "Jefe Goblin": "./sprites/creatures/jefe-goblin.png",
  "Oso Lechuza": "./sprites/creatures/oso-lechuza.png",
  "Esqueleto": "./sprites/creatures/esqueleto.png",
  "Cubo Gelatinoso": "./sprites/creatures/cubo-gelatinoso.png",
  "Mímico": "./sprites/creatures/mimico.png",
  "Rey Esqueleto": "./sprites/creatures/rey-esqueleto.png",
  "Gárgola": "./sprites/creatures/gargola.png",
  "Orco": "./sprites/creatures/orco.png",
  "Troll": "./sprites/creatures/troll.png",
  "Ciempiés": "./sprites/creatures/ciempies.png",
  "Señor Orco": "./sprites/creatures/senor-orco.png",
  "Minotauro": "./sprites/creatures/minotauro.png",
  "Hombre Lagarto": "./sprites/creatures/hombre-lagarto.png",
  "Bruja": "./sprites/creatures/bruja.png",
  "Sapo Gigante": "./sprites/creatures/sapo-gigante.png",
  "Hidra": "./sprites/creatures/hidra.png",
  "Dragón Verde": "./sprites/creatures/dragon-verde.png",
  "Ghoul": "./sprites/creatures/ghoul.png",
  "Espectro": "./sprites/creatures/espectro.png",
  "Sombra": "./sprites/creatures/sombra.png",
  "Vampiro": "./sprites/creatures/vampiro.png",
  "Nigromante": "./sprites/creatures/nigromante.png",
  "Drow": "./sprites/creatures/drow.png",
  "Horror": "./sprites/creatures/horror.png",
  "Azotamentes": "./sprites/creatures/azotamentes.png",
  "Matriarca": "./sprites/creatures/matriarca.png",
  "Beholder": "./sprites/creatures/beholder.png",
  "Arpía": "./sprites/creatures/arpia.png",
  "Grifo": "./sprites/creatures/grifo.png",
  "Gólem Hielo": "./sprites/creatures/golem-hielo.png",
  "Gigante Escarcha": "./sprites/creatures/gigante-escarcha.png",
  "Wyvern": "./sprites/creatures/wyvern.png",
  "Perro Infernal": "./sprites/creatures/perro-infernal.png",
  "Elemental Fuego": "./sprites/creatures/elemental-fuego.png",
  "Salamandra": "./sprites/creatures/salamandra.png",
  "Gigante Fuego": "./sprites/creatures/gigante-fuego.png",
  "Dragón Rojo": "./sprites/creatures/dragon-rojo.png",
  "Diablillo": "./sprites/creatures/diablillo.png",
  "Súcubo": "./sprites/creatures/sucubo.png",
  "Demonio": "./sprites/creatures/demonio.png",
  "Balor": "./sprites/creatures/balor.png",
  "Señor del Foso": "./sprites/creatures/senor-del-foso.png",
  "Caballero Muerte": "./sprites/creatures/caballero-muerte.png",
  "Gólem Hierro": "./sprites/creatures/golem-hierro.png",
  "Dragón Zombi": "./sprites/creatures/dragon-zombi.png",
  "Lich": "./sprites/creatures/lich.png",
  "Tarrasque": "./sprites/creatures/tarrasque.png",
  ...Object.fromEntries(Object.values(STAGE_BOSSES).map(boss => [boss.n, boss.u]))
};

// Las afinidades de clase definen valores base; cada monstruo solo declara sus excepciones.
export const DAMAGE_TYPES = ['Corte','Contundente','Sagrado','Arcano','Rúnico','Sangre','Fuego','Hielo','Veneno','Vacío'];
export const CLASS_AFFINITIES = {
  Bestia:{Fuego:1.25,Veneno:.75},
  Humanoide:{},
  'No-muerto':{Sagrado:1.5,Sangre:.5},
  Constructo:{Veneno:.5,Sangre:.5,Contundente:1.25,Arcano:1.25},
  Elemental:{},
  Demonio:{Fuego:.5,Sangre:.5,Sagrado:1.5,Arcano:1.25},
  Dragón:{Corte:.75,Contundente:.75},
  Aberración:{Corte:.75,Contundente:.75,Arcano:1.25,Rúnico:1.25},
  Gigante:{Contundente:.75,Arcano:1.25,Rúnico:1.25,Sagrado:1.25},
  'No-muerto espectral':{Corte:.5,Contundente:.5,Arcano:1.25,Sagrado:1.5}
};
export const MONSTER_CLASSES = {};
function registerMonsterClass(names, monsterClass) {
  names.split('|').forEach(name => {
    MONSTER_CLASSES[name] = monsterClass;
  });
}

registerMonsterClass('Goblin|Jefe Goblin|Orco|Señor Orco|Hombre Lagarto|Bruja|Drow|Medusa|Ogro','Humanoide');
registerMonsterClass('Lobo Huargo|Araña Gigante|Oso Lechuza|Ciempiés|Sapo Gigante|Hidra|Arpía|Grifo|Perro Infernal|Jabalí|Serpiente|Murciélago|Rata Gigante|Gusano de Roca|Murciélago Vampiro|Escorpión|Cocodrilo|Sanguijuela|Cuervo Sombrío|Reina Araña|Araña Drow|Yeti|Lobo de Hielo|Ave de Fuego|Sabueso Infernal|Cuervo del Vacío','Bestia');
registerMonsterClass('Esqueleto|Rey Esqueleto|Ghoul|Vampiro|Nigromante|Caballero Muerte|Zombi|Momia|Banshee|Rey Espectral|Segador|Lich','No-muerto');
registerMonsterClass('Espectro|Sombra','No-muerto espectral');
registerMonsterClass('Gárgola|Gólem Hielo|Gólem Hierro|Gólem de Hueso|Ent Anciano|Gólem de Magma','Constructo');
registerMonsterClass('Elemental Fuego|Salamandra|Elemental de Hielo|Ifrit|Dragón de Hielo','Elemental');
registerMonsterClass('Diablillo|Súcubo|Demonio|Balor|Señor del Foso|Cerbero|Cambion|Larva Abisal|Pit Fiend|Serafín Caído','Demonio');
registerMonsterClass('Dragón Verde|Wyvern|Dragón Rojo|Dragón Zombi|Dragón Hueso','Dragón');
registerMonsterClass('Cubo Gelatinoso|Mímico|Horror|Azotamentes|Matriarca|Beholder|Hongo Errante|Devorador|Aboleth','Aberración');
registerMonsterClass('Troll|Minotauro|Gigante Escarcha|Gigante Fuego|Tarrasque|Rey Troll','Gigante');
Object.values(STAGE_BOSSES).forEach(boss => {
  MONSTER_CLASSES[boss.n] = boss.cl;
});
export const MONSTER_ELEMENTS = {'Elemental Fuego':'Fuego','Salamandra':'Fuego','Elemental de Hielo':'Hielo','Gólem Hielo':'Hielo','Dragón de Hielo':'Hielo','Gólem de Magma':'Fuego','Ave de Fuego':'Fuego','Ifrit':'Fuego'};
export const MONSTER_AFFINITIES = {
  Goblin:{Contundente:1,Corte:1,Arcano:1,Fuego:1.25},
  'Lobo Huargo':{Corte:1,Contundente:1,Fuego:1.25,Hielo:.75},
  'Araña Gigante':{Corte:1.25,Fuego:1.25,Veneno:.5},
  'Jefe Goblin':{Contundente:1,Arcano:1.25,Fuego:1},
  'Oso Lechuza':{Contundente:.75,Corte:1,Fuego:1.25},
  Esqueleto:{Corte:.75,Contundente:1.25,Sagrado:1.5,Sangre:.5},
  'Cubo Gelatinoso':{Corte:.5,Contundente:.75,Fuego:1.25,Arcano:1},
  Mímico:{Corte:1,Contundente:1,Arcano:1.25,Fuego:1},
  'Rey Esqueleto':{Corte:.5,Contundente:1.25,Sagrado:1.5,Sangre:.5},
  Gárgola:{Corte:.5,Contundente:1.25,Arcano:1.25,Veneno:.5},
  Orco:{Corte:1,Contundente:.75,Arcano:1.25},
  Troll:{Corte:1,Contundente:.75,Fuego:1.25},
  Ciempiés:{Corte:1.25,Contundente:1,Veneno:.5,Fuego:1},
  'Hombre Lagarto':{Corte:1,Fuego:1.25,Hielo:.75},
  Bruja:{Corte:1,Contundente:1,Arcano:.75,Rúnico:1.25},
  'Sapo Gigante':{Corte:1,Veneno:.75,Hielo:1.25,Fuego:1},
  Hidra:{Corte:.75,Contundente:1,Fuego:1.25,Hielo:1},
  'Dragón Verde':{Veneno:.5,Fuego:1,Hielo:1.25,Sagrado:1},
  Ghoul:{Corte:.75,Contundente:1,Sagrado:1.5,Sangre:.5},
  Espectro:{Corte:.5,Contundente:.5,Arcano:1.25,Sagrado:1.5},
  Sombra:{Corte:.5,Contundente:.75,Arcano:1.25,Sagrado:1.5},
  Vampiro:{Sagrado:1.5,Sangre:.5,Arcano:1,Fuego:1.25},
  Nigromante:{Sagrado:1.5,Arcano:.75,Rúnico:1.25},
  Drow:{Corte:1,Arcano:.75,Fuego:1.25},
  Horror:{Corte:.75,Contundente:1,Arcano:1.25,Rúnico:1.25},
  Azotamentes:{Corte:1,Contundente:1,Arcano:.75,Rúnico:1.25},
  Matriarca:{Corte:.75,Arcano:.75,Fuego:1.25,Sagrado:1},
  Beholder:{Corte:1,Arcano:.5,Rúnico:1.25,Contundente:1},
  Arpía:{Corte:1,Hielo:1.25,Fuego:1},
  Grifo:{Corte:1,Contundente:1,Hielo:1.25},
  'Gólem Hielo':{Hielo:.5,Fuego:1.5,Contundente:1,Arcano:1},
  'Gigante Escarcha':{Hielo:.5,Fuego:1.5,Contundente:.75},
  Wyvern:{Hielo:.75,Fuego:1,Corte:.75,Rúnico:1.25},
  'Perro Infernal':{Fuego:.5,Hielo:1.25,Sagrado:1.25},
  'Elemental Fuego':{Fuego:.25,Hielo:1.5,Contundente:1,Arcano:1},
  Salamandra:{Fuego:.5,Hielo:1.5,Corte:1},
  'Gigante Fuego':{Fuego:.5,Hielo:1.5,Contundente:.75},
  'Dragón Rojo':{Fuego:.25,Hielo:1.5,Contundente:.75,Rúnico:1.25},
  Diablillo:{Fuego:.5,Sangre:.5,Sagrado:1.25,Hielo:1.25},
  Súcubo:{Sagrado:1.25,Arcano:1,Sangre:.5,Contundente:1},
  Demonio:{Fuego:.5,Sangre:.5,Sagrado:1.5,Rúnico:1.25},
  Balor:{Fuego:.25,Sagrado:1.5,Hielo:1.25,Rúnico:1.25},
  'Señor del Foso':{Fuego:.25,Sangre:.5,Sagrado:1.5,Hielo:1.25},
  'Caballero Muerte':{Corte:.75,Contundente:1,Sagrado:1.5,Sangre:.5},
  'Gólem Hierro':{Corte:.5,Contundente:1.25,Arcano:1.25,Fuego:1},
  'Dragón Zombi':{Sagrado:1.5,Sangre:.5,Fuego:1.25,Corte:.75},
  Lich:{Sagrado:1.5,Arcano:.75,Rúnico:1.5,Sangre:.5},
  Tarrasque:{Corte:.5,Contundente:.75,Arcano:1.25,Rúnico:1.25,Sagrado:1.25}
};
Object.values(STAGE_BOSSES).forEach(boss => {
  MONSTER_AFFINITIES[boss.n] = boss.stats.affinities;
});
export function getMonsterAffinities(name,cls){
  const result={...(CLASS_AFFINITIES[cls]||{})},element=MONSTER_ELEMENTS[name];
  if(element==='Fuego')Object.assign(result,{Fuego:.25,Hielo:1.5});
  if(element==='Hielo')Object.assign(result,{Hielo:.25,Fuego:1.5});
  return Object.assign(result,MONSTER_AFFINITIES[name]||{});
}
export const getAffinityMultiplier = (monster, type) => monster.affinities[type] ?? 1;
export const getAffinityLabel = value => value > 1 ? 'Vulnerable' : value < 1 ? 'Resistente' : 'Daño normal';

// Las zonas describen encuentros; separarlas de las reglas evita mezclar progresión y combate.
export const ZONES = [
  {
    z: 'Bosque de los Inicios',
    m: [
      { n: 'Goblin', e: '👺' },
      { n: 'Lobo Huargo', e: '🐺' },
      { n: 'Araña Gigante', e: '🕷️' },
    ],
    b: [
      STAGE_BOSSES[10],
      { n: 'Jefe Goblin', e: '👹' },
      { n: 'Oso Lechuza', e: '🐻' },
    ],
  },
  {
    z: 'Mazmorra Húmeda',
    m: [
      { n: 'Esqueleto', e: '💀' },
      { n: 'Cubo Gelatinoso', e: '🟩' },
      { n: 'Mímico', e: '📦' },
    ],
    b: [
      STAGE_BOSSES[20],
      { n: 'Rey Esqueleto', e: '☠️' },
      { n: 'Gárgola', e: '🗿' },
    ],
  },
  {
    z: 'Cavernas Subterráneas',
    m: [
      { n: 'Orco', e: '🧌' },
      { n: 'Troll', e: '🧟' },
      { n: 'Ciempiés', e: '🐛' },
    ],
    b: [
      STAGE_BOSSES[30],
      { n: 'Señor Orco', e: '👑' },
      { n: 'Minotauro', e: '🐂' },
    ],
  },
  {
    z: 'Pantano Sombrío',
    m: [
      { n: 'Hombre Lagarto', e: '🦎' },
      { n: 'Bruja', e: '🧙‍♀️' },
      { n: 'Sapo Gigante', e: '🐸' },
    ],
    b: [
      STAGE_BOSSES[40],
      { n: 'Hidra', e: '🐍' },
      { n: 'Dragón Verde', e: '🐉' },
    ],
  },
  {
    z: 'Cripta Olvidada',
    m: [
      { n: 'Ghoul', e: '🧟‍♂️' },
      { n: 'Espectro', e: '👻' },
      { n: 'Sombra', e: '👥' },
    ],
    b: [
      STAGE_BOSSES[50],
      { n: 'Vampiro', e: '🧛‍♂️️' },
      { n: 'Nigromante', e: '🧙‍♂️' },
    ],
  },
  {
    z: 'El Infrarrojo',
    m: [
      { n: 'Drow', e: '🧝' },
      { n: 'Horror', e: '🦑' },
      { n: 'Azotamentes', e: '🐙' },
    ],
    b: [
      STAGE_BOSSES[60],
      { n: 'Matriarca', e: '👑' },
      { n: 'Beholder', e: '👁️' },
    ],
  },
  {
    z: 'Picos Helados',
    m: [
      { n: 'Arpía', e: '🦅' },
      { n: 'Grifo', e: '🦁' },
      { n: 'Gólem Hielo', e: '🧊' },
    ],
    b: [
      STAGE_BOSSES[70],
      { n: 'Gigante Escarcha', e: '🏔️' },
      { n: 'Wyvern', e: '🐲' },
    ],
  },
  {
    z: 'Volcán Activo',
    m: [
      { n: 'Perro Infernal', e: '🐕' },
      { n: 'Elemental Fuego', e: '🔥' },
      { n: 'Salamandra', e: '🦎' },
    ],
    b: [
      STAGE_BOSSES[80],
      { n: 'Gigante Fuego', e: '🌋' },
      { n: 'Dragón Rojo', e: '🔥' },
    ],
  },
  {
    z: 'Abismo Demoníaco',
    m: [
      { n: 'Diablillo', e: '👿' },
      { n: 'Súcubo', e: '💋' },
      { n: 'Demonio', e: '👺' },
    ],
    b: [
      STAGE_BOSSES[90],
      { n: 'Balor', e: '🔥' },
      { n: 'Señor del Foso', e: '👹' },
    ],
  },
  {
    z: 'Trono del Vacío',
    m: [
      { n: 'Caballero Muerte', e: '🤺' },
      { n: 'Gólem Hierro', e: '🤖' },
      { n: 'Dragón Zombi', e: '🦴' },
    ],
    b: [
      { n: 'Lich', e: '💀' },
      { n: 'Tarrasque', e: '🦖' },
    ],
  },
];

export const MONSTER_SPRITE_BASE_URL = './sprites/creatures/';
const createMonster = (name, emoji, spritePath) => ({ n: name, e: emoji, u: spritePath });
export const ADDITIONAL_ENCOUNTERS = [
  [
    [
      createMonster('Jabalí', '🐗', 'jabali.png'),
      createMonster('Serpiente', '🐍', 'serpiente.png'),
      createMonster('Murciélago', '🦇', 'murcielago.png'),
    ],
    [createMonster('Ent Anciano', '🌳')],
  ],
  [
    [
      createMonster('Rata Gigante', '🐀', 'rata-gigante.png'),
      createMonster('Zombi', '🧟'),
      createMonster('Gusano de Roca', '🪱'),
    ],
    [createMonster('Gólem de Hueso', '🦴')],
  ],
  [
    [
      createMonster('Murciélago Vampiro', '🦇'),
      createMonster('Escorpión', '🦂'),
      createMonster('Ogro', '👹'),
    ],
    [createMonster('Rey Troll', '🧌')],
  ],
  [
    [
      createMonster('Cocodrilo', '🐊'),
      createMonster('Sanguijuela', '🪱'),
      createMonster('Medusa', '🐍'),
    ],
    [createMonster('Reina Araña', '🕷️')],
  ],
  [
    [
      createMonster('Momia', '🧟'),
      createMonster('Banshee', '👻'),
      createMonster('Cuervo Sombrío', '🐦‍⬛'),
    ],
    [createMonster('Rey Espectral', '👑')],
  ],
  [
    [
      createMonster('Araña Drow', '🕷️'),
      createMonster('Hongo Errante', '🍄'),
      createMonster('Devorador', '👁️'),
    ],
    [createMonster('Aboleth', '🐙')],
  ],
  [
    [
      createMonster('Yeti', '🦍'),
      createMonster('Lobo de Hielo', '🐺'),
      createMonster('Elemental de Hielo', '❄️'),
    ],
    [createMonster('Dragón de Hielo', '🐲')],
  ],
  [
    [
      createMonster('Cerbero', '🐕'),
      createMonster('Ave de Fuego', '🦅'),
      createMonster('Gólem de Magma', '🌋'),
    ],
    [createMonster('Ifrit', '🔥')],
  ],
  [
    [
      createMonster('Sabueso Infernal', '🐕‍🦺'),
      createMonster('Cambion', '😈'),
      createMonster('Larva Abisal', '🪱'),
    ],
    [createMonster('Pit Fiend', '👹')],
  ],
  [
    [
      createMonster('Segador', '💀'),
      createMonster('Cuervo del Vacío', '🦇'),
      createMonster('Serafín Caído', '👼'),
    ],
    [createMonster('Dragón Hueso', '🐉')],
  ],
];

ADDITIONAL_ENCOUNTERS.forEach(([monsters, bosses], zoneIndex) => {
  ZONES[zoneIndex].m.push(...monsters);
  ZONES[zoneIndex].b.push(...bosses);
});

// Sprites locales de tiles-master; los encuentros sin sprite conservan su emoji.
export const ADDITIONAL_MONSTER_SPRITES = {
  'Jabalí': 'jabali.png',
  'Serpiente': 'serpiente.png',
  'Murciélago': 'murcielago.png',
  'Ent Anciano': 'ent-anciano.png',
  'Rata Gigante': 'rata-gigante.png',
  'Zombi': 'zombi.png',
  'Gusano de Roca': 'gusano-de-roca.png',
  'Gólem de Hueso': 'golem-de-hueso.png',
  'Murciélago Vampiro': 'murcielago-vampiro.png',
  'Escorpión': 'escorpion.png',
  'Ogro': 'ogro.png',
  'Rey Troll': 'rey-troll.png',
  'Cocodrilo': 'cocodrilo.png',
  'Sanguijuela': 'sanguijuela.png',
  'Medusa': 'medusa.png',
  'Reina Araña': 'reina-arana.png',
  'Momia': 'momia.png',
  'Banshee': 'banshee.png',
  'Cuervo Sombrío': 'cuervo-sombrio.png',
  'Rey Espectral': 'rey-espectral.png',
  'Araña Drow': 'arana-drow.png',
  'Hongo Errante': 'hongo-errante.png',
  'Devorador': 'devorador.png',
  'Aboleth': 'aboleth.png',
  'Yeti': 'yeti.png',
  'Lobo de Hielo': 'lobo-de-hielo.png',
  'Elemental de Hielo': 'elemental-de-hielo.png',
  'Dragón de Hielo': 'dragon-de-hielo.png',
  'Cerbero': 'cerbero.png',
  'Ave de Fuego': 'ave-de-fuego.png',
  'Gólem de Magma': 'golem-de-magma.png',
  'Ifrit': 'ifrit.png',
  'Sabueso Infernal': 'sabueso-infernal.png',
  'Cambion': 'cambion.png',
  'Larva Abisal': 'larva-abisal.png',
  'Pit Fiend': 'pit-fiend.png',
  'Segador': 'segador.png',
  'Cuervo del Vacío': 'cuervo-del-vacio.png',
  'Serafín Caído': 'serafin-caido.png',
  'Dragón Hueso': 'dragon-hueso.png',
};
ZONES.forEach(z=>[...z.m,...z.b].forEach(m=>{if(!m.u&&ADDITIONAL_MONSTER_SPRITES[m.n])m.u=ADDITIONAL_MONSTER_SPRITES[m.n]}));

// Cada familia deja objetos acordes a su naturaleza; el motor sortea entre estos botines.
export const MONSTER_LOOT_TABLE = {
  Bestia: ['pot', 'trap'],
  Humanoide: ['smoke', 'bladeOil'],
  'No-muerto': ['eter', 'bookInk'],
  Constructo: ['bladeOil', 'trap'],
  Elemental: ['eter', 'bookInk'],
  Demonio: ['smoke', 'bookInk'],
  Dragón: ['pot', 'bladeOil'],
  Aberración: ['smoke', 'bookInk', 'trap'],
  Gigante: ['pot', 'bladeOil'],
  'No-muerto espectral': ['eter', 'smoke'],
};

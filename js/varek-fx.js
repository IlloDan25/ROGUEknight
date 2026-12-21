const CARD_VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const CARD_SUITS = ['', 'picas', 'corazones', 'diamantes', 'treboles'];
const CARD_SUIT_LABELS = ['', 'Picas', 'Corazones', 'Diamantes', 'Tréboles'];

export function getVarekSkillAnimation(skill) {
  const { prefix, layers = [prefix], folder, frameCount, element } = skill?.fx || {};
  if (!/^[a-z][a-z0-9_]*$/.test(prefix || '')
    || !/^[A-Za-z][A-Za-z0-9_]*$/.test(folder || '')
    || !Array.isArray(layers) || !layers.length
    || layers.some(layer => !/^[a-z][a-z0-9_]*$/.test(layer))
    || !Number.isInteger(frameCount) || frameCount < 1 || frameCount > 16
    || !['fk', 'fx'].includes(element)) {
    return null;
  }

  const phase = {
    element,
    prefix,
    directory: `Varek/${folder}`,
    layers,
    frameCount,
    frameMs: 52,
    scale: 0.55,
    glow: element === 'fk' ? '#5fe08a' : '#e02a3c',
  };
  return {
    phases: [phase],
    impactDelay: phase.frameCount * phase.frameMs,
  };
}

export function getVarekCardAnimation(suit, value) {
  if (!Number.isInteger(suit) || suit < 1 || suit > 4
    || !Number.isInteger(value) || value < 1 || value > 13) {
    return null;
  }

  const card = CARD_VALUES[value - 1];
  const phases = [];
  const addPhase = (element, prefix, frameCount, glow) => {
    phases.push({
      element,
      prefix,
      directory: 'Varek/Baraja_Sangrienta',
      frameCount,
      frameMs: 52,
      scale: 0.55,
      glow,
    });
  };
  const glow = ['#e02a3c', '#ff4d73', '#a070ff', '#7bdc58'][suit - 1];

  if (suit === 1) {
    addPhase('fk', `baraja_picas_${card}`, 8, glow);
    addPhase('fx', `baraja_picas_${card}_hit`, 10, glow);
    addPhase('fk', 'baraja_picas_drain', 8, glow);
  } else {
    addPhase('fk', `baraja_${CARD_SUITS[suit]}_${card}`, 16, glow);
  }

  return {
    phases,
    impactDelay: phases.reduce((duration, phase) => duration + phase.frameCount * phase.frameMs, 0),
    cardName: `${value === 1 ? 'As' : card} de ${CARD_SUIT_LABELS[suit]}`,
  };
}

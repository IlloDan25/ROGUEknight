function requireRecord(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} no es válido.`);
  }
  return value;
}

function requireNumber(value, label, minimum, maximum) {
  if (!Number.isFinite(value) || value < minimum || value > maximum) {
    throw new Error(`${label} no es válido.`);
  }
  return value;
}

export function restoreSaveStatuses(savedStatuses, allowedIds, label) {
  if (!Array.isArray(savedStatuses) || savedStatuses.length > 16) {
    throw new Error(`${label} no son válidos.`);
  }

  const seenIds = new Set();
  return savedStatuses.map(savedStatus => {
    requireRecord(savedStatus, label);
    if (!allowedIds.includes(savedStatus.id) || seenIds.has(savedStatus.id)) {
      throw new Error(`${label} incluyen un estado no válido.`);
    }
    if (typeof savedStatus.label !== 'string' || savedStatus.label.length > 80) {
      throw new Error(`${label} incluyen una etiqueta no válida.`);
    }
    seenIds.add(savedStatus.id);

    const status = { id: savedStatus.id, label: savedStatus.label };
    for (const key of ['turns', 'damage', 'shield', 'maxShield', 'bonus']) {
      if (savedStatus[key] !== undefined) {
        status[key] = requireNumber(savedStatus[key], 'Valor de estado', 0, 1_000_000_000_000);
      }
    }
    if (savedStatus.reduction !== undefined) {
      status.reduction = requireNumber(savedStatus.reduction, 'Reducción de daño', 0, 100);
    }
    if (savedStatus.success !== undefined) {
      if (typeof savedStatus.success !== 'boolean') throw new Error('El resultado de suerte guardado no es válido.');
      status.success = savedStatus.success;
    }
    if (savedStatus.deferFirstTick !== undefined) {
      if (typeof savedStatus.deferFirstTick !== 'boolean') throw new Error('La duración guardada no es válida.');
      status.deferFirstTick = savedStatus.deferFirstTick;
    }
    if (savedStatus.sourceSkill !== undefined) {
      if (typeof savedStatus.sourceSkill !== 'string' || savedStatus.sourceSkill.length > 100) {
        throw new Error('La fuente de un estado guardado no es válida.');
      }
      status.sourceSkill = savedStatus.sourceSkill;
    }
    if (savedStatus.damageTypes !== undefined) {
      if (!Array.isArray(savedStatus.damageTypes) || savedStatus.damageTypes.length > 10
        || savedStatus.damageTypes.some(type => typeof type !== 'string' || !type || type.length > 40)) {
        throw new Error('Los tipos de daño de un estado guardado no son válidos.');
      }
      status.damageTypes = [...savedStatus.damageTypes];
    }
    if (savedStatus.attackType !== undefined) {
      if (typeof savedStatus.attackType !== 'string' || savedStatus.attackType.length > 20) {
        throw new Error('El tipo de ataque de un estado guardado no es válido.');
      }
      status.attackType = savedStatus.attackType;
    }
    return status;
  });
}

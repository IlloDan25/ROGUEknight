// Efectos de combate de Vanitas, dibujados en píxel art sobre un lienzo de baja resolución.
// - Habilidades del Libro: constelaciones que se forman alrededor de Vanitas y se lanzan al enemigo.
// - Carmesí: círculo mágico con pentagrama que dispara un rayo rojo.
// - Sobreescritura: escritura rúnica trazada sobre el enemigo.
// - Cuerdas de sangrado: alambres de espino que se despliegan en diagonal y al azar.
// - Bachi: cortes de pentagrama musical con notas. Bomba de humo: nube de tinta.
// - Melodías (formas): las estrellas se pliegan hacia Vanitas.
// Todo es procedural: no necesita sprites nuevos y cada lanzamiento sale distinto.
// El dibujo no toca el DOM (solo playVanitasEffect lo hace), así que se puede probar con Node.

const TAU = Math.PI * 2;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const lerp = (from, to, amount) => from + (to - from) * amount;
const easeOut = amount => 1 - (1 - amount) * (1 - amount);
const easeInOut = amount => amount * amount * (3 - 2 * amount);
const rotate = (x, y, angle) => [
  x * Math.cos(angle) - y * Math.sin(angle),
  x * Math.sin(angle) + y * Math.cos(angle),
];
const hexToRgb = hex => {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};
const mixColors = (from, to, amount) => [
  lerp(from[0], to[0], amount), lerp(from[1], to[1], amount), lerp(from[2], to[2], amount),
];

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const makePalette = (core, bright, mid, soft, dark, line) => ({
  core: hexToRgb(core), bright: hexToRgb(bright), mid: hexToRgb(mid),
  soft: hexToRgb(soft), dark: hexToRgb(dark), line: hexToRgb(line),
});

export const FX_PALETTES = {
  arc: makePalette('#ffffff', '#fff0b0', '#a9c8ff', '#6f88ea', '#262b66', '#86a2f2'),
  poison: makePalette('#f4ffd6', '#c4f56e', '#62d044', '#2f9440', '#123f26', '#7ddc5c'),
  void: makePalette('#fdeeff', '#e4acff', '#a85ef2', '#6c31ba', '#26104a', '#9d6df2'),
  blood: makePalette('#ffecec', '#ff8f9b', '#e5283c', '#9c1229', '#45071a', '#d9304b'),
  ice: makePalette('#f2fdff', '#b6f0ff', '#62c8f4', '#3a8bd0', '#14315e', '#7cd2f6'),
  fire: makePalette('#fffbe0', '#ffd860', '#ff8a1e', '#d1451a', '#5a1608', '#ffa63c'),
};
const DAMAGE_TYPE_PALETTES = {
  Arcano: 'arc', Veneno: 'poison', 'Vacío': 'void', Sangre: 'blood', Hielo: 'ice', Fuego: 'fire',
};
const METAL = {
  light: hexToRgb('#eef2fa'), mid: hexToRgb('#aeb7c8'), dark: hexToRgb('#5d6679'), shadow: hexToRgb('#161a24'),
};
const INK = [hexToRgb('#120c1c'), hexToRgb('#20153a'), hexToRgb('#36245a')];

// ---------------------------------------------------------------------------------------------
// Lienzo de píxeles
// ---------------------------------------------------------------------------------------------

export class PixelBuffer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }

  clear() {
    this.data.fill(0);
  }

  plot(x, y, color, alpha = 255) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || alpha <= 0) return;
    const index = (y * this.width + x) * 4;
    const data = this.data;
    if (alpha >= 255 || data[index + 3] === 0) {
      data[index] = color[0];
      data[index + 1] = color[1];
      data[index + 2] = color[2];
      data[index + 3] = Math.min(255, alpha);
      return;
    }
    const sourceAlpha = alpha / 255;
    const destinationAlpha = data[index + 3] / 255;
    const outAlpha = sourceAlpha + destinationAlpha * (1 - sourceAlpha);
    for (let channel = 0; channel < 3; channel++) {
      data[index + channel] = (color[channel] * sourceAlpha
        + data[index + channel] * destinationAlpha * (1 - sourceAlpha)) / outAlpha;
    }
    data[index + 3] = outAlpha * 255;
  }

  line(x0, y0, x1, y1, color, alpha = 255) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const stepX = x0 < x1 ? 1 : -1;
    const stepY = y0 < y1 ? 1 : -1;
    let error = dx + dy;
    for (;;) {
      this.plot(x0, y0, color, alpha);
      if (x0 === x1 && y0 === y1) break;
      const doubled = 2 * error;
      if (doubled >= dy) { error += dy; x0 += stepX; }
      if (doubled <= dx) { error += dx; y0 += stepY; }
    }
  }

  disc(cx, cy, radius, color, alpha = 255) {
    const reach = Math.ceil(radius);
    for (let y = -reach; y <= reach; y++) {
      for (let x = -reach; x <= reach; x++) {
        if (x * x + y * y <= radius * radius) this.plot(cx + x, cy + y, color, alpha);
      }
    }
  }

  arc(cx, cy, radius, fromAngle, toAngle, color, alpha = 255) {
    const steps = Math.max(8, Math.ceil(Math.abs(toAngle - fromAngle) * radius * 1.4));
    for (let step = 0; step <= steps; step++) {
      const angle = lerp(fromAngle, toAngle, step / steps);
      this.plot(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, color, alpha);
    }
  }

  circle(cx, cy, radius, color, alpha = 255) {
    this.arc(cx, cy, radius, 0, TAU, color, alpha);
  }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// Disuelve el dibujo con una trama ordenada, como se hacía en los juegos de 16 bits.
function dissolve(buffer, amount) {
  if (amount <= 0) return;
  const { width, height, data } = buffer;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      if (data[index + 3] && BAYER[(y & 3) * 4 + (x & 3)] / 16 < amount) data[index + 3] = 0;
    }
  }
}

// Un halo de un píxel alrededor de los puntos más brillantes.
function addHalo(buffer) {
  const { width, height, data } = buffer;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = (y * width + x) * 4;
      if (data[index + 3] < 230) continue;
      if (data[index] * .3 + data[index + 1] * .59 + data[index + 2] * .11 < 170) continue;
      for (const [offsetX, offsetY] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const neighbor = ((y + offsetY) * width + x + offsetX) * 4;
        if (data[neighbor + 3] === 0) {
          data[neighbor] = data[index];
          data[neighbor + 1] = data[index + 1];
          data[neighbor + 2] = data[index + 2];
          data[neighbor + 3] = 64;
        }
      }
    }
  }
}

function drawSparkle(buffer, x, y, size, palette, alpha = 255) {
  x = Math.round(x);
  y = Math.round(y);
  if (size <= 0) {
    buffer.plot(x, y, palette.bright, alpha);
    return;
  }
  buffer.plot(x, y, palette.core, alpha);
  for (let reach = 1; reach <= size; reach++) {
    const color = reach === size ? palette.mid : palette.bright;
    const strength = reach === size ? alpha * .8 : alpha;
    buffer.plot(x + reach, y, color, strength);
    buffer.plot(x - reach, y, color, strength);
    buffer.plot(x, y + reach, color, strength);
    buffer.plot(x, y - reach, color, strength);
  }
  if (size >= 2) {
    for (const [offsetX, offsetY] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      buffer.plot(x + offsetX, y + offsetY, palette.soft, alpha * .7);
    }
  }
}

function drawRing(buffer, x, y, radius, color, alpha) {
  if (radius < 1 || alpha <= 0) return;
  buffer.circle(x, y, radius, color, alpha);
}

const NOTE_SHAPES = [
  ['...#.', '...##', '...#.', '...#.', '.###.', '####.', '.##..'],
  ['...#.', '...#.', '...#.', '...#.', '.###.', '####.', '.##..'],
];

function drawBitmap(buffer, rows, ox, oy, color, alpha = 255) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '#') buffer.plot(ox + x, oy + y, color, alpha);
    }
  });
}

// ---------------------------------------------------------------------------------------------
// Constelación: se forma alrededor de Vanitas, sus estrellas vuelan y se recomponen sobre el enemigo.
// ---------------------------------------------------------------------------------------------

function createConstellation({ C, T, S, palette, tier, rng }) {
  const count = 4 + tier + (rng() < .5 ? 1 : 0);
  const radius = (17 + tier * 2) * S;
  const base = rng() * TAU;
  const stars = Array.from({ length: count }, (_, index) => {
    const angle = base + (index / count) * TAU + (rng() - .5) * .8;
    const distance = radius * (.6 + rng() * .5);
    return {
      ox: Math.cos(angle) * distance,
      oy: Math.sin(angle) * distance * .85,
      size: index % 3 === 0 ? 3 : 2,
      bend: (index % 2 ? 1 : -1) * (8 + rng() * 14) * S,
    };
  });
  const links = [];
  for (let index = 0; index < count - 1; index++) links.push([index, index + 1]);
  if (count >= 6) links.push([0, Math.floor(count / 2)]);
  if (tier >= 3) links.push([count - 1, 0]);

  const appear = index => index * (280 / count);
  const launch = index => 430 + index * (110 / count);
  const FLIGHT = 230;
  const land = index => launch(index) + FLIGHT;
  const lastLand = land(count - 1);
  const spin = time => time * .0007;
  const restPosition = (index, time) => {
    const [x, y] = rotate(stars[index].ox, stars[index].oy, spin(time));
    return { x: C.x + x, y: C.y + y + Math.sin(time * .006 + index) * .8 * S };
  };
  const landedPosition = (index, time) => {
    const [x, y] = rotate(stars[index].ox * .55, stars[index].oy * .55, spin(time));
    return { x: T.x + x, y: T.y + y };
  };
  const phaseOf = (index, time) => (time < launch(index) ? 'rest' : time < land(index) ? 'fly' : 'landed');
  const flightPoint = (index, progress, time0) => {
    const from = restPosition(index, launch(index));
    const to = landedPosition(index, land(index));
    const controlX = (from.x + to.x) / 2;
    const controlY = (from.y + to.y) / 2 + stars[index].bend;
    const inverse = 1 - progress;
    return {
      x: inverse * inverse * from.x + 2 * inverse * progress * controlX + progress * progress * to.x,
      y: inverse * inverse * from.y + 2 * inverse * progress * controlY + progress * progress * to.y,
      time0,
    };
  };

  return {
    duration: lastLand + 380,
    impact: lastLand - 90,
    fadeStart: lastLand + 200,
    draw(buffer, time) {
      for (const [a, b] of links) {
        const phaseA = phaseOf(a, time);
        if (phaseA !== phaseOf(b, time) || phaseA === 'fly') continue;
        if (time < appear(b) + 40) continue;
        const from = phaseA === 'rest' ? restPosition(a, time) : landedPosition(a, time);
        const to = phaseA === 'rest' ? restPosition(b, time) : landedPosition(b, time);
        const progress = phaseA === 'rest'
          ? clamp((time - appear(b) - 40) / 110)
          : clamp((time - Math.max(land(a), land(b))) / 90);
        buffer.line(from.x, from.y, lerp(from.x, to.x, progress), lerp(from.y, to.y, progress),
          palette.line, phaseA === 'rest' ? 150 : 190);
      }

      stars.forEach((star, index) => {
        if (time < appear(index)) return;
        const phase = phaseOf(index, time);
        if (phase === 'rest') {
          const age = time - appear(index);
          let size = age < 60 ? 1 : age < 120 ? 2 : star.size;
          if ((Math.floor(time / 90) + index) % 5 === 0) size = Math.max(1, size - 1);
          const position = restPosition(index, time);
          drawSparkle(buffer, position.x, position.y, size, palette);
          if (age < 110) drawRing(buffer, position.x, position.y, 2 + age / 18, palette.mid, 190 * (1 - age / 110));
        } else if (phase === 'fly') {
          const progress = (time - launch(index)) / FLIGHT;
          for (let step = 6; step >= 1; step--) {
            const past = flightPoint(index, Math.pow(Math.max(0, progress - step * .05), 1.6), time);
            buffer.plot(past.x, past.y, step < 3 ? palette.bright : palette.mid, 210 * (1 - step / 7));
          }
          const head = flightPoint(index, Math.pow(progress, 1.6), time);
          drawSparkle(buffer, head.x, head.y, 2, palette);
        } else {
          const position = landedPosition(index, time);
          const sinceLanding = time - land(index);
          const sinceBurst = time - lastLand;
          const size = sinceBurst > 120 ? Math.max(0, star.size - Math.floor((sinceBurst - 120) / 80)) : star.size;
          if (sinceBurst > 300) return;
          drawSparkle(buffer, position.x, position.y, size, palette);
          if (sinceLanding < 170) drawRing(buffer, position.x, position.y, 1 + sinceLanding / 28, palette.mid, 220 * (1 - sinceLanding / 170));
        }
      });

      const sinceBurst = time - lastLand;
      if (sinceBurst >= 0) {
        if (sinceBurst < 150) {
          buffer.disc(T.x, T.y, easeOut(clamp(sinceBurst / 110)) * 9 * S, palette.bright, 230 * (1 - sinceBurst / 150));
          buffer.disc(T.x, T.y, easeOut(clamp(sinceBurst / 110)) * 4 * S, palette.core, 255 * (1 - sinceBurst / 150));
        }
        const rayLength = easeOut(clamp(sinceBurst / 280)) * 17 * S;
        const fade = 1 - clamp(sinceBurst / 340);
        for (let ray = 0; ray < 8; ray++) {
          const angle = ray * TAU / 8 + spin(time);
          const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
          buffer.line(T.x + dx * 4 * S, T.y + dy * 4 * S, T.x + dx * rayLength, T.y + dy * rayLength,
            ray % 2 ? palette.mid : palette.bright, 230 * fade);
          if (sinceBurst > 60) drawSparkle(buffer, T.x + dx * rayLength, T.y + dy * rayLength, ray % 2 ? 0 : 1, palette, 255 * fade);
        }
        drawRing(buffer, T.x, T.y, easeOut(clamp(sinceBurst / 300)) * 19 * S, palette.mid, 220 * fade);
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Carmesí: círculo mágico con pentagrama que dispara un rayo rojo.
// ---------------------------------------------------------------------------------------------

function createCrimson({ C, T, S, palette, tier, rng }) {
  const dx = T.x - C.x;
  const dy = T.y - C.y;
  const distance = Math.hypot(dx, dy) || 1;
  const ux = dx / distance;
  const uy = dy / distance;
  const reach = Math.min(distance * .3, 26 * S);
  const P = { x: C.x + ux * reach, y: C.y + uy * reach - 2 * S };
  const R = (14 + tier * 1.6) * S;
  const beamLength = Math.hypot(T.x - P.x, T.y - P.y);
  const bx = (T.x - P.x) / beamLength;
  const by = (T.y - P.y) / beamLength;
  const BEAM_AT = 400;
  const HIT = BEAM_AT + 90;
  const BEAM_END = 650;
  const beamWidth = (2.4 + tier * .7) * S;
  const droplets = Array.from({ length: 18 }, () => {
    const angle = rng() * TAU;
    const speed = .012 + rng() * .04;
    return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - .02, life: 280 + rng() * 200 };
  });
  const pentagram = [0, 2, 4, 1, 3, 0];

  return {
    duration: 900,
    impact: HIT,
    fadeStart: 700,
    draw(buffer, time) {
      const circleAlpha = time < BEAM_END ? 1 : 1 - clamp((time - BEAM_END) / 230);
      const spin = time * .0009;
      if (time > 40) buffer.disc(P.x, P.y, R * .95, palette.dark, 80 * circleAlpha * clamp(time / 260));

      const outer = clamp(time / 200);
      const inner = clamp((time - 80) / 180);
      if (outer > 0) {
        buffer.arc(P.x, P.y, R, -Math.PI / 2 + spin, -Math.PI / 2 + spin + TAU * outer, palette.mid, 255 * circleAlpha);
        if (outer < 1) {
          const head = -Math.PI / 2 + spin + TAU * outer;
          buffer.plot(P.x + Math.cos(head) * R, P.y + Math.sin(head) * R, palette.core, 255);
        }
      }
      if (inner > 0) {
        buffer.arc(P.x, P.y, R * .84, -Math.PI / 2 - spin, -Math.PI / 2 - spin + TAU * inner, palette.soft, 255 * circleAlpha);
      }
      if (time > 240) {
        for (let tick = 0; tick < 24; tick++) {
          const angle = tick * TAU / 24 + spin;
          const near = R * .84;
          const far = tick % 2 ? R * .94 : R;
          buffer.line(P.x + Math.cos(angle) * near, P.y + Math.sin(angle) * near,
            P.x + Math.cos(angle) * far, P.y + Math.sin(angle) * far, palette.line, 200 * circleAlpha * clamp((time - 240) / 100));
        }
      }

      const charged = time >= 360 && time < BEAM_AT + 60;
      const starColor = charged ? palette.core : palette.bright;
      const vertices = Array.from({ length: 5 }, (_, vertex) => {
        const angle = -Math.PI / 2 + vertex * TAU / 5 - spin * .5;
        return [P.x + Math.cos(angle) * R * .82, P.y + Math.sin(angle) * R * .82];
      });
      for (let segment = 0; segment < 5; segment++) {
        const progress = clamp((time - 160 - segment * 34) / 34);
        if (progress <= 0) continue;
        const [x0, y0] = vertices[pentagram[segment]];
        const [x1, y1] = vertices[pentagram[segment + 1]];
        buffer.line(x0, y0, lerp(x0, x1, progress), lerp(y0, y1, progress), starColor, 255 * circleAlpha);
      }
      if (time > 340) vertices.forEach(([x, y]) => buffer.plot(x, y, palette.core, 255 * circleAlpha));

      if (time > 280 && time < BEAM_AT + 80) {
        const grow = clamp((time - 280) / 120);
        buffer.disc(P.x, P.y, 1 + grow * 4 * S, palette.mid, 200);
        drawSparkle(buffer, P.x, P.y, 1 + Math.round(grow * 3), palette);
      }

      if (time >= BEAM_AT && time < BEAM_END + 150) {
        const head = clamp((time - BEAM_AT) / 90);
        const tail = clamp((time - BEAM_END) / 150);
        const widthNow = beamWidth * (time < BEAM_END ? 1 : 1 - tail);
        const from = beamLength * tail;
        const to = beamLength * head;
        for (let along = from; along <= to; along += .5) {
          const ripple = Math.sin(along * .35 - time * .03) * .4;
          for (let side = -widthNow - 1; side <= widthNow + 1; side += .5) {
            const offset = side + ripple;
            const magnitude = Math.abs(side);
            const color = magnitude <= .5 ? palette.core : magnitude <= widthNow * .5 ? palette.bright
              : magnitude <= widthNow ? palette.mid : palette.soft;
            buffer.plot(P.x + bx * along - by * offset, P.y + by * along + bx * offset, color,
              magnitude > widthNow ? 140 : 255);
          }
        }
        if (time < BEAM_END) {
          const sparkRng = createRng(Math.floor(time / 55) + 7);
          for (let spark = 0; spark < 6; spark++) {
            const along = sparkRng() * to;
            const side = (sparkRng() - .5) * (widthNow * 2 + 6);
            buffer.plot(P.x + bx * along - by * side, P.y + by * along + bx * side, palette.core, 230);
          }
        }
      }

      if (time >= HIT) {
        const age = time - HIT;
        if (age < 130) {
          drawSparkle(buffer, T.x, T.y, 3, palette, 255 * (1 - age / 130));
          buffer.disc(T.x, T.y, easeOut(clamp(age / 100)) * 7 * S, palette.mid, 220 * (1 - age / 130));
        }
        drawRing(buffer, T.x, T.y, easeOut(clamp(age / 220)) * 13 * S, palette.bright, 230 * (1 - clamp(age / 240)));
        for (let ray = 0; ray < 6; ray++) {
          const angle = ray * TAU / 6 + .3;
          const length = easeOut(clamp(age / 180)) * 15 * S;
          buffer.line(T.x + Math.cos(angle) * 3, T.y + Math.sin(angle) * 3,
            T.x + Math.cos(angle) * length, T.y + Math.sin(angle) * length, palette.mid, 220 * (1 - clamp(age / 200)));
        }
        for (const drop of droplets) {
          if (age > drop.life) continue;
          const x = T.x + drop.vx * age;
          const y = T.y + drop.vy * age + .5 * .00012 * age * age;
          buffer.plot(x, y, palette.bright, 255);
          buffer.plot(x - drop.vx * 10, y - drop.vy * 10, palette.soft, 200);
        }
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Sobreescritura: runas escritas trazo a trazo sobre el enemigo.
// ---------------------------------------------------------------------------------------------

const RUNES = [
  [[[0, 0], [0, 8]], [[0, 3], [4, 0]], [[0, 6], [4, 3]]],
  [[[0, 8], [0, 0], [4, 3], [4, 8]]],
  [[[0, 0], [0, 8]], [[0, 2], [4, 4], [0, 6]]],
  [[[0, 0], [0, 8]], [[0, 0], [4, 2]], [[0, 3], [4, 5]]],
  [[[0, 8], [0, 0], [4, 2], [0, 4], [4, 8]]],
  [[[4, 0], [0, 4], [4, 8]]],
  [[[0, 0], [4, 8]], [[4, 0], [0, 8]]],
  [[[0, 0], [0, 8]], [[0, 0], [4, 2], [0, 4]]],
  [[[0, 0], [0, 8]], [[4, 0], [4, 8]], [[0, 3], [4, 5]]],
  [[[2, 0], [2, 8]], [[0, 3], [4, 5]]],
  [[[3, 0], [1, 3], [3, 5], [1, 8]]],
  [[[2, 0], [2, 8]], [[0, 2], [2, 0], [4, 2]]],
  [[[0, 0], [0, 8]], [[0, 0], [4, 2], [0, 4], [4, 6], [0, 8]]],
  [[[0, 0], [4, 8], [4, 0], [0, 8], [0, 0]]],
  [[[2, 0], [0, 3], [2, 6], [4, 3], [2, 0]], [[0, 8], [2, 6], [4, 8]]],
  [[[0, 0], [0, 8]], [[0, 0], [4, 3]]],
];

function strokeLength(strokes) {
  return strokes.reduce((total, stroke) => total + stroke.slice(1).reduce((sum, point, index) =>
    sum + Math.hypot(point[0] - stroke[index][0], point[1] - stroke[index][1]), 0), 0);
}

// Dibuja un glifo hasta `progress` (0..1) y devuelve la posición de la punta de la pluma.
function drawRune(buffer, strokes, place, progress, color, alpha) {
  let remaining = strokeLength(strokes) * progress;
  let tip = null;
  for (const stroke of strokes) {
    for (let index = 1; index < stroke.length && remaining > 0; index++) {
      const [x0, y0] = stroke[index - 1];
      const [x1, y1] = stroke[index];
      const length = Math.hypot(x1 - x0, y1 - y0);
      const used = Math.min(1, remaining / length);
      const [ax, ay] = place(x0, y0);
      const [bx, by] = place(lerp(x0, x1, used), lerp(y0, y1, used));
      buffer.line(ax, ay, bx, by, color, alpha);
      tip = [bx, by];
      remaining -= length;
    }
  }
  return tip;
}

function createRewrite({ T, S, palette, tier, rng }) {
  const scale = Math.max(1, Math.round(S));
  const rows = tier >= 2 ? 4 : 3;
  const columns = tier >= 1 ? 5 : 4;
  const spacingX = 8 * scale;
  const spacingY = 13 * scale;
  const glyphs = [];
  for (let row = 0; row < rows; row++) {
    const tilt = (rng() - .5) * .28;
    const shiftX = (rng() - .5) * 4 * scale;
    for (let column = 0; column < columns; column++) {
      const localX = (column - (columns - 1) / 2) * spacingX + shiftX;
      const localY = (row - (rows - 1) / 2) * spacingY;
      const [x, y] = rotate(localX, localY, tilt);
      glyphs.push({
        strokes: RUNES[Math.floor(rng() * RUNES.length)],
        tilt, x: T.x + x, y: T.y + y, index: glyphs.length,
        motes: Array.from({ length: 3 }, () => ({
          x: (rng() - .5) * 5 * scale, y: (rng() - .5) * 9 * scale, speed: .018 + rng() * .03,
        })),
      });
    }
  }
  const WRITE_STEP = 38;
  const WRITE_TIME = 120;
  const writeEnd = (glyphs.length - 1) * WRITE_STEP + WRITE_TIME;
  const SCAN_AT = writeEnd + 40;
  const SCAN_TIME = 230;
  const top = T.y - (rows * spacingY) / 2;
  const bottom = T.y + (rows * spacingY) / 2;
  const half = (columns * spacingX) / 2 + 4 * scale;
  const passTime = y => SCAN_AT + SCAN_TIME * clamp((y - top) / (bottom - top));

  return {
    duration: SCAN_AT + SCAN_TIME + 380,
    impact: SCAN_AT,
    fadeStart: SCAN_AT + SCAN_TIME + 220,
    draw(buffer, time) {
      const flash = time >= writeEnd && time < SCAN_AT ? 1 : 0;
      for (const glyph of glyphs) {
        const progress = clamp((time - glyph.index * WRITE_STEP) / WRITE_TIME);
        if (progress <= 0) continue;
        const place = (x, y) => {
          const [rx, ry] = rotate((x - 2) * scale, (y - 4) * scale, glyph.tilt);
          return [glyph.x + rx, glyph.y + ry];
        };
        const age = time - passTime(glyph.y);
        let alpha = 255;
        let color = progress < 1 ? palette.bright : palette.mid;
        if (flash) color = palette.core;
        if (age >= 0) {
          alpha = 255 * (1 - clamp((age - 70) / 170));
          color = age < 70 ? palette.core : palette.bright;
        }
        if (alpha <= 0) continue;
        if (alpha > 120) {
          drawRune(buffer, glyph.strokes, (x, y) => { const [px, py] = place(x, y); return [px + 1, py + 1]; },
            progress, palette.dark, alpha * .7);
        }
        const tip = drawRune(buffer, glyph.strokes, place, progress, color, alpha);
        if (progress < 1 && tip) drawSparkle(buffer, tip[0], tip[1], 1, palette);
        if (age >= 0) {
          for (const mote of glyph.motes) {
            const rise = age * mote.speed;
            const fade = 1 - clamp(age / 340);
            const [mx, my] = rotate(mote.x, mote.y, glyph.tilt);
            if (fade > 0) buffer.plot(glyph.x + mx, glyph.y + my - rise, palette.bright, 255 * fade);
          }
        }
      }
      if (time >= SCAN_AT && time < SCAN_AT + SCAN_TIME + 60) {
        const y = lerp(top, bottom, clamp((time - SCAN_AT) / SCAN_TIME));
        const fade = 1 - clamp((time - SCAN_AT - SCAN_TIME) / 60);
        const jitter = createRng(Math.floor(time / 40) + 3);
        for (let x = -half; x <= half; x++) {
          if (jitter() < .12) continue;
          buffer.plot(T.x + x, y + (jitter() < .15 ? -1 : 0), palette.core, 255 * fade);
          buffer.plot(T.x + x, y + 1, palette.mid, 140 * fade);
        }
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Cuerdas de sangrado: alambres de espino que se despliegan en diagonal y al azar.
// ---------------------------------------------------------------------------------------------

function createBarbs({ T, S, palette, tier, rng }) {
  const count = 2 + tier;
  const diagonals = [45, 135, 225, 315];
  const wires = Array.from({ length: count }, (_, index) => {
    const angle = (diagonals[(index + Math.floor(rng() * 4)) % 4] + (rng() - .5) * 36) * Math.PI / 180;
    const dir = [Math.cos(angle), Math.sin(angle)];
    const normal = [-dir[1], dir[0]];
    const length = (40 + rng() * 22) * S;
    const offset = (rng() - .5) * 26 * S;
    return {
      dir, normal, length,
      start: [T.x - dir[0] * length / 2 + normal[0] * offset, T.y - dir[1] * length / 2 + normal[1] * offset],
      delay: rng() * 170,
      grow: 220 + rng() * 90,
      phase: rng() * TAU,
      wobble: (1.4 + rng() * 2.2) * S,
      gap: Math.round((8 + Math.floor(rng() * 3)) * Math.max(1, S * .9)),
    };
  });
  const pointOf = (wire, along) => {
    const sway = Math.sin(along * .11 + wire.phase) * wire.wobble;
    return [
      wire.start[0] + wire.dir[0] * along + wire.normal[0] * sway,
      wire.start[1] + wire.dir[1] * along + wire.normal[1] * sway,
    ];
  };
  const TIGHT = 330;
  const drops = [];
  wires.forEach((wire, wireIndex) => {
    for (let along = wire.gap; along < wire.length; along += wire.gap) {
      const [x, y] = pointOf(wire, along);
      if (Math.hypot(x - T.x, y - T.y) < 22 * S) {
        drops.push({ x, y, at: TIGHT + 30 + rng() * 150, drift: (rng() - .5) * .01, wireIndex });
      }
    }
  });

  return {
    duration: 800,
    impact: 300,
    fadeStart: 560,
    draw(buffer, time) {
      const tighten = clamp((time - TIGHT) / 150);
      const shake = createRng(Math.floor(time / 50) + 11);
      for (const wire of wires) {
        const head = wire.length * easeOut(clamp((time - wire.delay) / wire.grow));
        if (head <= 0) continue;
        const jitterX = time > TIGHT && time < TIGHT + 200 ? Math.round((shake() - .5) * 2) : 0;
        const jitterY = time > TIGHT && time < TIGHT + 200 ? Math.round((shake() - .5) * 2) : 0;
        const strandB = mixColors(METAL.dark, palette.mid, tighten);
        for (let along = 0; along <= head; along += .5) {
          const [bx, by] = pointOf(wire, along);
          const twist = Math.sin(along * .55 + wire.phase) * 1.05 * Math.max(1, S * .8);
          const ax = bx + wire.normal[0] * twist + jitterX;
          const ay = by + wire.normal[1] * twist + jitterY;
          const cx = bx - wire.normal[0] * twist + jitterX;
          const cy = by - wire.normal[1] * twist + jitterY;
          buffer.plot(ax + 1, ay + 1, METAL.shadow, 130);
          buffer.plot(cx + 1, cy + 1, METAL.shadow, 130);
          buffer.plot(cx, cy, strandB, 255);
          buffer.plot(ax, ay, Math.sin(along * .55 + wire.phase) > 0 ? METAL.light : METAL.mid, 255);
        }
        let barbIndex = 0;
        for (let along = wire.gap; along <= head; along += wire.gap, barbIndex++) {
          const [bx, by] = pointOf(wire, along);
          const x = bx + jitterX;
          const y = by + jitterY;
          const lean = barbIndex % 2 ? -1 : 1;
          for (const side of [-1, 1]) {
            const reach = [
              [wire.dir[0] * lean + wire.normal[0] * side, wire.dir[1] * lean + wire.normal[1] * side],
              [(wire.dir[0] * lean + wire.normal[0] * side) * 2, (wire.dir[1] * lean + wire.normal[1] * side) * 2],
            ];
            buffer.plot(x + reach[1][0] + 1, y + reach[1][1] + 1, METAL.shadow, 120);
            buffer.plot(x + reach[0][0], y + reach[0][1], METAL.light, 255);
            buffer.plot(x + reach[1][0], y + reach[1][1], tighten > .4 ? palette.bright : METAL.mid, 255);
          }
          buffer.plot(x, y, METAL.shadow, 255);
        }
        if (head < wire.length) {
          const [hx, hy] = pointOf(wire, head);
          drawSparkle(buffer, hx, hy, 1, palette);
        }
      }
      for (const drop of drops) {
        const age = time - drop.at;
        if (age < 0 || age > 300) continue;
        const x = drop.x + drop.drift * age * 4;
        const y = drop.y + .5 * .00022 * age * age + age * .01;
        buffer.plot(x, y, palette.mid, 255);
        buffer.plot(x, y - 1, palette.soft, 200);
        if (age < 60) drawSparkle(buffer, drop.x, drop.y, 0, palette, 255 * (1 - age / 60));
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Bachi: cortes con las cinco líneas de un pentagrama musical y notas que salen volando.
// ---------------------------------------------------------------------------------------------

function createBachi({ T, S, palette, tier, rng }) {
  const slashCount = 1 + (tier >= 1 ? 1 : 0) + (tier >= 3 ? 1 : 0);
  const SLASH = 130;
  const STEP = 140;
  const spacing = Math.max(2, Math.round(1.8 * S));
  const slashes = Array.from({ length: slashCount }, (_, index) => {
    const angle = [-.75, .75, -.15][index] + (rng() - .5) * .25;
    const half = (24 + tier * 3) * S;
    const dir = [Math.cos(angle), Math.sin(angle)];
    const sign = index % 2 ? -1 : 1;
    const center = [T.x + (rng() - .5) * 8 * S, T.y + (rng() - .5) * 8 * S];
    const from = [center[0] - dir[0] * half, center[1] - dir[1] * half];
    const to = [center[0] + dir[0] * half, center[1] + dir[1] * half];
    const normal = [-dir[1], dir[0]];
    const control = [center[0] + normal[0] * 9 * S * sign, center[1] + normal[1] * 9 * S * sign];
    return {
      at: index * STEP, from, to, control, normal, dir,
      notes: Array.from({ length: 2 }, () => ({
        shape: Math.floor(rng() * NOTE_SHAPES.length),
        vx: dir[0] * (.02 + rng() * .02) + (rng() - .5) * .02,
        vy: dir[1] * (.01 + rng() * .02) - .03 - rng() * .02,
      })),
    };
  });
  const curve = (slash, progress, side) => {
    const inverse = 1 - progress;
    return [
      inverse * inverse * slash.from[0] + 2 * inverse * progress * slash.control[0] + progress * progress * slash.to[0] + slash.normal[0] * side,
      inverse * inverse * slash.from[1] + 2 * inverse * progress * slash.control[1] + progress * progress * slash.to[1] + slash.normal[1] * side,
    ];
  };

  return {
    duration: (slashCount - 1) * STEP + SLASH + 400,
    impact: SLASH,
    fadeStart: (slashCount - 1) * STEP + SLASH + 200,
    draw(buffer, time) {
      for (const slash of slashes) {
        const age = time - slash.at;
        if (age < 0) continue;
        const head = easeOut(clamp(age / SLASH));
        const tail = Math.max(0, head - .6);
        const fade = 1 - clamp((age - SLASH) / 220);
        if (fade > 0) {
          for (let line = 0; line < 5; line++) {
            const side = (line - 2) * spacing;
            let previous = null;
            for (let step = 0; step <= 18; step++) {
              const progress = lerp(tail, head, step / 18);
              const point = curve(slash, progress, side);
              const brightness = step / 18;
              const color = brightness > .75 ? palette.core : brightness > .4 ? palette.bright : palette.mid;
              if (previous) buffer.line(previous[0], previous[1], point[0], point[1], line === 0 || line === 4 ? palette.mid : color, 255 * fade * (.6 + brightness * .4));
              previous = point;
            }
          }
        }
        if (age >= SLASH * .8 && age < SLASH + 120) {
          drawSparkle(buffer, slash.to[0], slash.to[1], age < SLASH + 50 ? 3 : 1, palette, 255 * (1 - clamp((age - SLASH) / 130)));
        }
        if (age >= SLASH) {
          const since = age - SLASH;
          slash.notes.forEach((note, index) => {
            const x = slash.to[0] + note.vx * since * 1.2 + index * 3;
            const y = slash.to[1] + note.vy * since + .5 * .00007 * since * since;
            drawBitmap(buffer, NOTE_SHAPES[note.shape], x - 2, y - 3, palette.bright, 255 * (1 - clamp(since / 380)));
          });
        }
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Bomba de humo: nube de tinta oscura alrededor de Vanitas.
// ---------------------------------------------------------------------------------------------

function createSmoke({ C, S, palette, rng }) {
  const puffs = Array.from({ length: 24 }, () => {
    const angle = rng() * TAU;
    const speed = .012 + rng() * .02;
    return {
      x: C.x + Math.cos(angle) * 8 * S, y: C.y + 4 * S + Math.sin(angle) * 8 * S,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * .6 - .006,
      start: rng() * 160, life: 440 + rng() * 140, size: (9 + rng() * 6) * S,
    };
  });
  const embers = Array.from({ length: 10 }, () => ({
    x: C.x + (rng() - .5) * 22 * S, y: C.y + (rng() - .3) * 14 * S, rise: .01 + rng() * .02, start: 80 + rng() * 300,
  }));
  return {
    duration: 760,
    impact: 220,
    fadeStart: 520,
    draw(buffer, time) {
      for (const puff of puffs) {
        const age = time - puff.start;
        if (age < 0 || age > puff.life) continue;
        const progress = age / puff.life;
        const radius = puff.size * easeOut(clamp(progress * 1.4)) + 1;
        const x = puff.x + puff.vx * age;
        const y = puff.y + puff.vy * age;
        const reach = Math.ceil(radius);
        for (let oy = -reach; oy <= reach; oy++) {
          for (let ox = -reach; ox <= reach; ox++) {
            const distance = Math.hypot(ox, oy);
            if (distance > radius) continue;
            const edge = distance / radius;
            if (edge > .62 && (ox + oy) % 2 !== 0 && progress > .4) continue;
            const lit = (-ox * .5 - oy * .8) / radius;
            const tone = lit > .35 ? 2 : lit > -.2 ? 1 : 0;
            buffer.plot(x + ox, y + oy, INK[tone], 235 * (1 - progress * progress));
          }
        }
      }
      for (const ember of embers) {
        const age = time - ember.start;
        if (age < 0 || age > 320) continue;
        buffer.plot(ember.x, ember.y - age * ember.rise, palette.bright, 255 * (1 - age / 320));
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Melodía (forma): la constelación se pliega hacia Vanitas y estalla en notas.
// ---------------------------------------------------------------------------------------------

function createForm({ C, S, palette, tier, rng }) {
  const count = 7 + tier;
  const radius = 22 * S;
  const base = rng() * TAU;
  const stars = Array.from({ length: count }, (_, index) => ({
    angle: base + (index / count) * TAU, distance: radius * (.75 + rng() * .35), size: index % 2 ? 2 : 3,
  }));
  const FOLD_AT = 240;
  const FOLD_TIME = 280;
  const FLASH_AT = FOLD_AT + FOLD_TIME;
  const notes = Array.from({ length: 3 }, () => ({
    shape: Math.floor(rng() * NOTE_SHAPES.length), x: (rng() - .5) * 24 * S, speed: .03 + rng() * .02, delay: rng() * 120,
  }));
  return {
    duration: FLASH_AT + 460,
    impact: FLASH_AT,
    fadeStart: FLASH_AT + 280,
    draw(buffer, time) {
      const fold = clamp((time - FOLD_AT) / FOLD_TIME);
      const spiral = time * .0016 + easeInOut(fold) * 5;
      const shrink = 1 - easeInOut(fold);
      const points = stars.map((star, index) => {
        const appearProgress = clamp((time - index * 22) / 140);
        const angle = star.angle + spiral;
        return {
          x: C.x + Math.cos(angle) * star.distance * shrink * appearProgress,
          y: C.y + Math.sin(angle) * star.distance * .8 * shrink * appearProgress,
          visible: time >= index * 22, size: star.size,
        };
      });
      if (fold < .75) {
        for (let index = 0; index < count; index++) {
          const from = points[index];
          const to = points[(index + 2) % count];
          if (from.visible && to.visible) buffer.line(from.x, from.y, to.x, to.y, palette.line, 130 * (1 - fold / .75));
        }
      }
      if (time < FLASH_AT) {
        points.forEach((point, index) => {
          if (!point.visible) return;
          drawSparkle(buffer, point.x, point.y, Math.max(0, point.size - Math.floor(fold * 3)), palette);
          if (fold > 0 && fold < 1) buffer.plot(point.x - Math.cos(stars[index].angle + spiral + 1.57) * 2, point.y - Math.sin(stars[index].angle + spiral + 1.57) * 2, palette.mid, 180);
        });
      }
      const since = time - FLASH_AT;
      if (since >= 0) {
        if (since < 170) {
          buffer.disc(C.x, C.y, easeOut(clamp(since / 120)) * 13 * S, palette.bright, 220 * (1 - since / 170));
          buffer.disc(C.x, C.y, easeOut(clamp(since / 120)) * 6 * S, palette.core, 255 * (1 - since / 170));
        }
        drawRing(buffer, C.x, C.y, easeOut(clamp(since / 320)) * 24 * S, palette.mid, 230 * (1 - clamp(since / 340)));
        drawRing(buffer, C.x, C.y, easeOut(clamp(since / 260)) * 15 * S, palette.bright, 200 * (1 - clamp(since / 280)));
        for (const note of notes) {
          const age = since - note.delay;
          if (age < 0) continue;
          drawBitmap(buffer, NOTE_SHAPES[note.shape], C.x + note.x - 2, C.y - 4 - age * note.speed, palette.bright, 255 * (1 - clamp(age / 360)));
        }
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Elección del efecto
// ---------------------------------------------------------------------------------------------

const FACTORIES = {
  constellation: createConstellation,
  crimson: createCrimson,
  rewrite: createRewrite,
  barbs: createBarbs,
  bachi: createBachi,
  smoke: createSmoke,
  form: createForm,
};

// Devuelve el tipo de efecto de Vanitas para una habilidad, o null si debe usar el efecto genérico.
// Orden de prioridad: formas, reescritura, humo, sangrado, apoyo (curas y barreras), carmesí,
// magia del Libro (constelación) y por último los golpes de bachi.
export function getVanitasEffectKind(skill) {
  if (!skill || skill.cinematic || skill.isomorphicCell || skill.meteor) return null;
  if (skill.form) return 'form';
  if (skill.rewrite) return 'rewrite';
  if (skill.smoke) return 'smoke';
  if (skill.bleed) return 'barbs';
  if (skill.t === 'sup') return 'form';
  const isMagic = skill.book || ['mag', 'mix', 'blood'].includes(skill.t);
  if (isMagic && (skill.dt === 'Sangre' || skill.ls)) return 'crimson';
  if (isMagic && skill.dt !== 'Corte') return 'constellation';
  if (skill.t === 'fis' || skill.dt === 'Corte') return 'bachi';
  return null;
}

export function getVanitasEffectTier(skill) {
  return clamp(skill.tier ?? Math.floor((skill.p || 0) / 13), 0, 3);
}

export function getVanitasSpriteAnimation(skill) {
  if (!Number.isInteger(skill?.line) || skill.line < 0 || skill.line > 3
    || !Number.isInteger(skill.tier) || skill.tier < 0 || skill.tier > 3) {
    return null;
  }

  const skillFolders = ['Bachi_Ligera', 'Nota_al_Margen', 'Cuerda_Rasgada', 'Borron_de_Codigo'];
  const directory = `Vanitas/${skillFolders[skill.line]}`;
  const tier = skill.tier;
  const phases = [];
  const addPhase = (element, prefix, frameCount, frameMs, glow) => {
    phases.push({ element, prefix, directory, frameCount, frameMs, glow });
  };
  const bachiGlow = ['#9cc3d9', '#b8b0f0', '#cee4f0', '#ffffff'];
  const bookHitGlow = ['#8f86d8', '#8f86d8', '#ffd66e', '#ffd66e'];

  if (skill.line === 0) {
    addPhase('fx', `bachi${tier}`, 10, 56, bachiGlow[tier]);
  } else if (skill.line === 1) {
    addPhase('fk', `bookcast${tier}`, 10, 62, ['#8f86d8', '#8f86d8', '#8f86d8', '#ffd66e'][tier]);
    addPhase('fx', `bookhit${tier}`, 10, 62, bookHitGlow[tier]);
  } else if (skill.line === 2) {
    if (tier === 3) addPhase('fk', 'cordscast3', 10, 58, '#e02a3c');
    addPhase('fx', `cords${tier}`, 12, 58, ['#cfd6e2', '#cfd6e2', '#e8a0a8', '#e02a3c'][tier]);
  } else {
    addPhase('fx', `rewrite${tier}`, 12, 66, ['#8f86d8', '#8f86d8', '#cee4f0', '#ffffff'][tier]);
  }

  const castPhase = phases[0].element === 'fk' ? phases[0] : null;
  return {
    phases,
    impactDelay: castPhase
      ? castPhase.frameCount * castPhase.frameMs
      : phases.reduce((duration, phase) => duration + phase.frameCount * phase.frameMs, 0),
  };
}

export function getVanitasEffectPalette(skill, kind) {
  if (kind === 'crimson' || kind === 'barbs') return FX_PALETTES.blood;
  if (kind === 'rewrite') return FX_PALETTES.void;
  if (kind === 'bachi') return FX_PALETTES.arc;
  return FX_PALETTES[DAMAGE_TYPE_PALETTES[skill.dt]] || FX_PALETTES.arc;
}

export function createVanitasEffect(kind, context) {
  const factory = FACTORIES[kind];
  return factory ? factory(context) : null;
}

// Pinta un fotograma completo (con halo y desvanecido final) en el lienzo.
export function renderVanitasFrame(effect, buffer, time) {
  buffer.clear();
  effect.draw(buffer, time);
  addHalo(buffer);
  if (time > effect.fadeStart) dissolve(buffer, clamp((time - effect.fadeStart) / (effect.duration - effect.fadeStart)));
}

// ---------------------------------------------------------------------------------------------
// Reproducción en el navegador
// ---------------------------------------------------------------------------------------------

const FRAME_MS = 1000 / 18;
let activeRun = null;

function ensureCanvas(stage) {
  let canvas = stage.querySelector(':scope > .vanitas-fx-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'vanitas-fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    stage.appendChild(canvas);
  }
  return canvas;
}

function stopActiveRun() {
  if (!activeRun) return;
  cancelAnimationFrame(activeRun.frame);
  activeRun.canvas.getContext('2d').clearRect(0, 0, activeRun.canvas.width, activeRun.canvas.height);
  activeRun = null;
}

// Reproduce el efecto de Vanitas entre `caster` (#fk) y `target` (#fx).
// Devuelve los milisegundos hasta el impacto, o 0 si la habilidad usa el efecto genérico.
export function playVanitasEffect(skill, { caster, target }) {
  const kind = getVanitasEffectKind(skill);
  if (!kind || !caster || !target) return 0;
  const stage = target.offsetParent || target.parentElement;
  const stageBox = stage?.getBoundingClientRect();
  if (!stageBox?.width || !stageBox?.height) return 0;

  const pixel = Math.max(2, Math.round(stageBox.width / 230));
  const canvas = ensureCanvas(stage);
  canvas.width = Math.ceil(stageBox.width / pixel);
  canvas.height = Math.ceil(stageBox.height / pixel);
  const center = element => {
    const box = element.getBoundingClientRect();
    return { x: (box.left + box.width / 2 - stageBox.left) / pixel, y: (box.top + box.height / 2 - stageBox.top) / pixel };
  };
  const effect = createVanitasEffect(kind, {
    C: center(caster),
    T: center(target),
    S: clamp(canvas.height / 135, .75, 2.5),
    palette: getVanitasEffectPalette(skill, kind),
    tier: getVanitasEffectTier(skill),
    rng: createRng((Math.random() * 4294967296) >>> 0),
  });
  if (!effect) return 0;

  stopActiveRun();
  const buffer = new PixelBuffer(canvas.width, canvas.height);
  const context = canvas.getContext('2d');
  const image = new ImageData(buffer.data, buffer.width, buffer.height);
  const run = { canvas, frame: 0 };
  activeRun = run;
  const startedAt = performance.now();
  let lastStep = -1;
  const tick = now => {
    if (activeRun !== run) return;
    const elapsed = now - startedAt;
    if (elapsed >= effect.duration) {
      stopActiveRun();
      return;
    }
    const step = Math.floor(elapsed / FRAME_MS);
    if (step !== lastStep) {
      lastStep = step;
      renderVanitasFrame(effect, buffer, step * FRAME_MS);
      context.putImageData(image, 0, 0);
    }
    run.frame = requestAnimationFrame(tick);
  };
  run.frame = requestAnimationFrame(tick);
  return effect.impact;
}

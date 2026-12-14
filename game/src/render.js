// Garuda Guard renderer: three themed battlefields (rice terraces,
// volcanic pass, temple dawn), chibi units with class weapons, movement
// and target highlights, damage floaters, projectiles, and the command
// panel. Canvas paths only — no images, no fonts to load.

import { BOARD, CLASSES, FIELD, FONT, MAPS, PALETTE, TERRAIN } from './config.js';
import { PHASE, tileCenter } from './world.js';

const W = FIELD.width;
const H = FIELD.height;
const T = BOARD.tile;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color = PALETTE.paper, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

const THEMES = {
  terraces: { sky: ['#7ec8e3', '#eaf6e9'], plain: ['#8fce6e', '#7fc25e'], edge: '#4e7d3a' },
  volcano: { sky: ['#5a4a5e', '#e8a06a'], plain: ['#9a8a7a', '#8a7a6a'], edge: '#4a3a32' },
  temple: { sky: ['#f2b879', '#fff0d6'], plain: ['#a8c686', '#97b573'], edge: '#5d7350' },
};

function drawBackdrop(ctx, state, t) {
  const theme = THEMES[state.map.theme];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(0.4, theme.sky[1]);
  grad.addColorStop(1, '#2c4a3e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  if (state.map.theme === 'volcano') {
    ctx.fillStyle = '#6e5548';
    ctx.beginPath();
    ctx.moveTo(760, 118); ctx.lineTo(980, -40); ctx.lineTo(1200, 118);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7a3d';
    ctx.beginPath();
    ctx.moveTo(950, 8); ctx.lineTo(1010, 8); ctx.lineTo(990, 66); ctx.lineTo(972, 40);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(90,80,90,0.5)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(980 + Math.sin(t * 0.7 + i) * 16 + i * 9, -6 - i * 4 + ((t * 14 + i * 22) % 60), 17 + i * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(255,236,180,0.9)';
    ctx.beginPath(); ctx.arc(1150, 62, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 349 + t * 9) % (W + 240)) - 120;
      ctx.beginPath();
      ctx.ellipse(cx, 44 + (i % 2) * 30, 66, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (state.map.theme === 'temple') {
    ctx.fillStyle = 'rgba(120,90,60,0.85)';
    for (const x of [120, 1080]) {
      ctx.beginPath();
      ctx.moveTo(x - 52, 118); ctx.lineTo(x, 18); ctx.lineTo(x + 52, 118);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(x - 62, 104, 124, 14);
    }
  }
}

function drawTile(ctx, state, x, y, t) {
  const theme = THEMES[state.map.theme];
  const px = BOARD.x + x * T;
  const py = BOARD.y + y * T;
  const kind = state.map.rows[y][x];
  const checker = (x + y) % 2 === 0;
  let base = checker ? theme.plain[0] : theme.plain[1];
  if (kind === 'f') base = checker ? '#4e8d52' : '#45804a';
  if (kind === 'h') base = checker ? '#c2a878' : '#b49a68';
  if (kind === '~') base = checker ? '#3d9db8' : '#3590a9';
  if (kind === 'v') base = checker ? '#d9c08a' : '#cdb27c';
  if (kind === 'F') base = checker ? '#a9a29a' : '#9a938a';
  ctx.fillStyle = base;
  ctx.fillRect(px, py, T, T);
  ctx.strokeStyle = 'rgba(28,36,48,0.18)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(px + 0.7, py + 0.7, T - 1.4, T - 1.4);

  const cx = px + T / 2;
  const cy = py + T / 2;
  if (kind === 'f') {
    for (const [ox, oy, s] of [[-15, 8, 1], [13, 12, 0.85], [0, -12, 1.1]]) {
      ctx.fillStyle = '#5a4030';
      ctx.fillRect(cx + ox - 3, cy + oy, 6, 13 * s);
      ctx.fillStyle = '#2e6e3e';
      ctx.beginPath();
      ctx.moveTo(cx + ox - 17 * s, cy + oy + 4);
      ctx.lineTo(cx + ox, cy + oy - 30 * s);
      ctx.lineTo(cx + ox + 17 * s, cy + oy + 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3c8a4e';
      ctx.beginPath();
      ctx.moveTo(cx + ox - 12 * s, cy + oy - 8);
      ctx.lineTo(cx + ox, cy + oy - 34 * s);
      ctx.lineTo(cx + ox + 12 * s, cy + oy - 8);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'h') {
    ctx.fillStyle = 'rgba(90,70,45,0.55)';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + T - 10);
    ctx.lineTo(cx, py + 16);
    ctx.lineTo(px + T - 8, py + T - 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,227,0.85)';
    ctx.beginPath();
    ctx.moveTo(cx - 9, py + 30);
    ctx.lineTo(cx, py + 16);
    ctx.lineTo(cx + 9, py + 30);
    ctx.closePath(); ctx.fill();
  } else if (kind === '~') {
    ctx.strokeStyle = 'rgba(220,250,255,0.65)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 2; i++) {
      const yy = py + 22 + i * 24 + Math.sin(t * 2.4 + x * 1.7 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(px + 10, yy);
      ctx.quadraticCurveTo(px + T / 2, yy - 7, px + T - 10, yy);
      ctx.stroke();
    }
  } else if (kind === 'v') {
    ctx.fillStyle = '#8a5f40';
    ctx.fillRect(cx - 19, cy - 4, 38, 24);
    ctx.fillStyle = '#b5452f';
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - 2);
    ctx.lineTo(cx, cy - 27);
    ctx.lineTo(cx + 26, cy - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(cx - 6, cy + 5, 12, 15);
  } else if (kind === 'F') {
    ctx.fillStyle = '#7d766c';
    ctx.fillRect(px + 8, py + 14, T - 16, T - 22);
    ctx.fillStyle = '#6a6359';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + i * 14, py + 6, 9, 12);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(cx, py + 22); ctx.lineTo(cx + 15, py + 28); ctx.lineTo(cx, py + 34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a4038';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, py + 20); ctx.lineTo(cx, py + 44); ctx.stroke();
  } else if (state.map.theme === 'terraces' && y % 3 === 2) {
    ctx.strokeStyle = 'rgba(70,130,60,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 4, py + T - 8);
    ctx.quadraticCurveTo(cx, py + T - 18, px + T - 4, py + T - 8);
    ctx.stroke();
  }
}

function drawWeapon(ctx, icon, x, y, side, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(side === 'hero' ? -0.5 + Math.sin(t * 2.4) * 0.06 : 0.5);
  ctx.lineCap = 'round';
  if (icon === 'sword') {
    ctx.strokeStyle = '#dfe7ee';
    ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -24); ctx.stroke();
    ctx.strokeStyle = '#8a5f2a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(8, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 15); ctx.stroke();
  } else if (icon === 'spear') {
    ctx.strokeStyle = '#8a5f40';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, -26); ctx.stroke();
    ctx.fillStyle = '#dfe7ee';
    ctx.beginPath();
    ctx.moveTo(-5, -24); ctx.lineTo(0, -38); ctx.lineTo(5, -24);
    ctx.closePath(); ctx.fill();
  } else if (icon === 'bow') {
    ctx.strokeStyle = '#7a4a28';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 21, -1.25, 1.25);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,227,0.9)';
    ctx.lineWidth = 1.6;
    const ex = Math.cos(1.25) * 21;
    const ey = Math.sin(1.25) * 21;
    ctx.beginPath(); ctx.moveTo(ex, -ey); ctx.lineTo(ex, ey); ctx.stroke();
  } else if (icon === 'staff') {
    ctx.strokeStyle = '#6e4a2e';
    ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, -26); ctx.stroke();
    ctx.fillStyle = side === 'hero' ? '#7fe8c9' : '#c07fe8';
    ctx.beginPath(); ctx.arc(0, -31, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(-2, -34, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'axe') {
    ctx.strokeStyle = '#6e4a2e';
    ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -20); ctx.stroke();
    ctx.fillStyle = '#c9d4dc';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.quadraticCurveTo(20, -16, 17, 0);
    ctx.quadraticCurveTo(8, -6, 0, -4);
    ctx.closePath(); ctx.fill();
  } else if (icon === 'cannon') {
    ctx.fillStyle = '#3d4652';
    rr(ctx, -6, -26, 15, 34, 6); ctx.fill();
    ctx.fillStyle = '#232a33';
    ctx.beginPath(); ctx.ellipse(1.5, -26, 7.5, 4.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5f40';
    ctx.beginPath(); ctx.arc(-8, 12, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, 12, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

const SKIN = ['#f6c48a', '#e8a878', '#c98a5e', '#a87448'];
const HERO_COLORS = { knight: '#2e7fd9', spear: '#1d9e8a', archer: '#5aa832', dukun: '#8a5fd9', cannon: '#d98a2e' };
const ENEMY_COLORS = { raider: '#b5452f', bowman: '#8a4a3a', brute: '#6e3a4a', shaman: '#5a3a7a', warlord: '#3a2432' };

function drawUnit(ctx, unit, state, t) {
  const cls = CLASSES[unit.cls];
  const isHero = unit.side === 'hero';
  const bob = Math.sin(t * 3 + unit.id * 1.7) * 2;
  let px = unit.px;
  let py = unit.py + bob;
  if (unit.lunge > 0) {
    const k = Math.sin((0.32 - unit.lunge) / 0.32 * Math.PI) * 17;
    px += unit.lungeDx * k;
    py += unit.lungeDy * k;
  }
  const alpha = unit.dead ? Math.max(0, unit.deathT / 0.7) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (unit.dead) {
    ctx.translate(px, py + 14);
    ctx.rotate(1.35);
    ctx.translate(-px, -py);
  }
  // shadow + team ring
  ctx.fillStyle = 'rgba(20,36,28,0.35)';
  ctx.beginPath();
  ctx.ellipse(unit.px, unit.py + 25, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isHero ? '#57b6ff' : '#ff6a55';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(unit.px, unit.py + 25, 25, 9, 0, 0, Math.PI * 2);
  ctx.stroke();

  const bodyColor = isHero ? HERO_COLORS[unit.cls] : ENEMY_COLORS[unit.cls];
  const acted = isHero && unit.acted && state.phase === 'player';
  ctx.globalAlpha = alpha * (acted ? 0.62 : 1);
  // legs + body
  ctx.fillStyle = '#33404f';
  rr(ctx, px - 13, py + 8, 10, 17, 4); ctx.fill();
  rr(ctx, px + 3, py + 8, 10, 17, 4); ctx.fill();
  ctx.fillStyle = bodyColor;
  rr(ctx, px - 17, py - 18, 34, 32, 11); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, px - 17, py - 18, 34, 11, 8); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(px - 17, py + 6, 34, 5);
  // head
  const skin = SKIN[unit.id % SKIN.length];
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(px, py - 31, 15, 0, Math.PI * 2); ctx.fill();
  if (isHero) {
    ctx.fillStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(px, py - 36, 15, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    if (unit.cls === 'knight') {
      ctx.fillStyle = '#c9d4dc';
      ctx.beginPath(); ctx.arc(px, py - 34, 15.5, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e85447';
      ctx.fillRect(px - 2.5, py - 58, 5, 13);
    } else if (unit.cls === 'archer' || unit.cls === 'spear') {
      ctx.fillStyle = '#e3c07a';
      ctx.beginPath();
      ctx.moveTo(px - 24, py - 40); ctx.lineTo(px + 24, py - 40); ctx.lineTo(px, py - 58);
      ctx.closePath(); ctx.fill();
    } else if (unit.cls === 'dukun') {
      ctx.fillStyle = '#5a3a8a';
      ctx.beginPath();
      ctx.moveTo(px - 17, py - 40); ctx.lineTo(px + 17, py - 40); ctx.lineTo(px + 4, py - 66);
      ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.fillStyle = unit.cls === 'warlord' ? '#241820' : '#4a3428';
    ctx.beginPath(); ctx.arc(px, py - 35, 15, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    if (unit.cls === 'warlord' || unit.cls === 'brute') {
      ctx.strokeStyle = '#e8ddc9';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px - 13, py - 42); ctx.quadraticCurveTo(px - 24, py - 52, px - 20, py - 62); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px + 13, py - 42); ctx.quadraticCurveTo(px + 24, py - 52, px + 20, py - 62); ctx.stroke();
    }
    if (unit.cls === 'shaman') {
      ctx.fillStyle = '#3a2a52';
      ctx.beginPath();
      ctx.moveTo(px - 17, py - 40); ctx.lineTo(px + 17, py - 40); ctx.lineTo(px - 3, py - 64);
      ctx.closePath(); ctx.fill();
    }
  }
  // face
  ctx.fillStyle = PALETTE.ink;
  const look = isHero ? 3 : -3;
  ctx.beginPath(); ctx.arc(px + look - 5, py - 30, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + look + 5, py - 30, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (isHero) ctx.arc(px + look, py - 24, 4.6, 0.3, Math.PI - 0.6);
  else { ctx.moveTo(px + look - 5, py - 22); ctx.lineTo(px + look + 5, py - 24); }
  ctx.stroke();
  // weapon arm
  drawWeapon(ctx, cls.icon, px + (isHero ? 21 : -21), py - 8, unit.side, t + unit.id);
  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash * 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(px, py - 14, 27, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = alpha;
  }
  ctx.restore();

  if (!unit.dead) {
    // HP bar + name
    const w = 52;
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = 'rgba(16,28,38,0.78)';
    rr(ctx, unit.px - w / 2 - 2, unit.py + 32, w + 4, 10, 5); ctx.fill();
    ctx.fillStyle = frac > 0.5 ? '#5ad08a' : frac > 0.25 ? '#ffd23e' : '#ff7a59';
    if (frac > 0.02) { rr(ctx, unit.px - w / 2, unit.py + 34, Math.max(6, w * frac), 6, 3); ctx.fill(); }
    text(ctx, `${unit.hp}`, unit.px, unit.py + 37.5, 10, '#10202c', 'center', 900);
    if (isHero) text(ctx, unit.name, unit.px, unit.py - 68, 14, '#ffffff', 'center', 900);
    if (isHero && unit.cd === 0 && !unit.acted) {
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath(); ctx.arc(unit.px + 24, unit.py - 52, 8, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'Q', unit.px + 24, unit.py - 51.5, 11, PALETTE.ink, 'center', 900);
    }
  }
}

function drawHighlights(ctx, state, t) {
  if (state.phase !== 'player') return;
  const pulse = 0.32 + Math.sin(t * 5) * 0.1;
  for (const [k] of state.moveTiles) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = `rgba(87,182,255,${pulse})`;
    ctx.fillRect(BOARD.x + x * T + 3, BOARD.y + y * T + 3, T - 6, T - 6);
  }
  for (const target of state.targets) {
    const px = BOARD.x + target.x * T;
    const py = BOARD.y + target.y * T;
    ctx.fillStyle = `rgba(255,80,60,${0.3 + Math.sin(t * 7) * 0.13})`;
    ctx.fillRect(px + 3, py + 3, T - 6, T - 6);
    ctx.strokeStyle = '#ff5040';
    ctx.lineWidth = 3.4;
    ctx.strokeRect(px + 4, py + 4, T - 8, T - 8);
  }
  const selected = state.heroes.find((h) => h.id === state.selectedId);
  if (selected) {
    const px = BOARD.x + selected.x * T;
    const py = BOARD.y + selected.y * T;
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    const c = 16;
    for (const [cx, cy, dx, dy] of [[px, py, 1, 1], [px + T, py, -1, 1], [px, py + T, 1, -1], [px + T, py + T, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * c, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * c);
      ctx.stroke();
    }
  }
  // keyboard cursor
  const cx = BOARD.x + state.cursor.x * T;
  const cy = BOARD.y + state.cursor.y * T;
  ctx.strokeStyle = 'rgba(255,246,227,0.85)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 6]);
  ctx.strokeRect(cx + 6, cy + 6, T - 12, T - 12);
  ctx.setLineDash([]);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(14,32,44,0.93)';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.7)';
  ctx.lineWidth = 2.6;
  rr(ctx, x, y, w, h, 20); ctx.stroke();
}

function unitCard(ctx, unit, x, y, state) {
  if (!unit) {
    text(ctx, 'Select a hero', x + 174, y + 60, 22, 'rgba(255,246,227,0.8)', 'center', 800);
    text(ctx, 'Blue tiles = move · red = attack', x + 174, y + 96, 17, 'rgba(255,246,227,0.65)', 'center', 600);
    return;
  }
  const cls = CLASSES[unit.cls];
  const terrain = TERRAIN[state.map.rows[unit.y][unit.x]];
  text(ctx, `${unit.name} — ${cls.name}`, x + 22, y + 34, 25, PALETTE.paper, 'left', 900);
  text(ctx, `HP ${unit.hp}/${unit.maxHp}   ATK ${unit.atk}   DEF ${unit.def}   MOV ${unit.move}   RNG ${unit.range[0]}-${unit.range[1]}`,
    x + 22, y + 70, 17, 'rgba(255,246,227,0.92)', 'left', 800);
  text(ctx, `On ${terrain.name}${terrain.def ? ` (+${terrain.def} DEF)` : ''}${terrain.atk ? ` (+${terrain.atk} ATK)` : ''}${terrain.heal ? ` (heals ${terrain.heal})` : ''}`,
    x + 22, y + 100, 17, 'rgba(255,246,227,0.75)', 'left', 600);
  if (cls.ability) {
    text(ctx, `Q ${cls.ability}${unit.cd > 0 ? ` (ready in ${unit.cd})` : ' — READY'}`,
      x + 22, y + 132, 19, unit.cd > 0 ? 'rgba(255,246,227,0.55)' : PALETTE.gold, 'left', 900);
    text(ctx, cls.abilityText, x + 22, y + 160, 16, 'rgba(255,246,227,0.75)', 'left', 600);
  }
}

function drawHud(ctx, state, hoverUnit) {
  ctx.fillStyle = 'rgba(14,32,44,0.88)';
  rr(ctx, 18, 14, W - 36, 62, 16); ctx.fill();
  text(ctx, 'GARUDA GUARD', 42, 46, 30, PALETTE.gold, 'left', 900);
  text(ctx, state.map.name, 330, 46, 22, PALETTE.paper, 'left', 800);
  const enemiesLeft = state.enemies.filter((e) => !e.dead).length;
  text(ctx, `Turn ${state.turn} · Enemies ${enemiesLeft} · Score ${state.score}`,
    W - 42, 46, 21, PALETTE.paper, 'right', 800);

  // Side panel
  panel(ctx, 868, 118, 376, 616);
  const selected = state.heroes.find((h) => h.id === state.selectedId);
  text(ctx, state.phase === 'enemy' ? 'ENEMY PHASE' : 'YOUR MOVE', 1056, 152, 24,
    state.phase === 'enemy' ? PALETTE.coral : '#57b6ff', 'center', 900);
  unitCard(ctx, hoverUnit && hoverUnit.side === 'enemy' ? hoverUnit : selected, 868, 176, state);
  // Hero roster
  text(ctx, 'HEROES', 890, 392, 17, 'rgba(255,246,227,0.7)', 'left', 900);
  state.heroes.forEach((hero, i) => {
    const y = 420 + i * 36;
    ctx.fillStyle = hero.dead ? 'rgba(255,122,89,0.25)' : hero.acted ? 'rgba(255,246,227,0.1)' : 'rgba(87,182,255,0.22)';
    rr(ctx, 888, y - 15, 336, 31, 9); ctx.fill();
    text(ctx, `${hero.dead ? '✝' : hero.acted ? '✓' : '●'} ${hero.name} · ${CLASSES[hero.cls].name}`,
      900, y + 1, 17, PALETTE.paper, 'left', 800);
    text(ctx, `${hero.hp}/${hero.maxHp}`, 1212, y + 1, 17, PALETTE.paper, 'right', 900);
  });
  for (const button of state.buttons) {
    const isEnd = button.id === 'end';
    ctx.fillStyle = isEnd ? PALETTE.coral : 'rgba(87,182,255,0.3)';
    rr(ctx, button.x, button.y, button.w, button.h, 14); ctx.fill();
    text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1,
      isEnd ? 24 : 20, '#ffffff', 'center', 900);
  }
  // Objective strip under board
  ctx.fillStyle = 'rgba(14,32,44,0.88)';
  rr(ctx, 36, 744, 816, 42, 13); ctx.fill();
  text(ctx, state.message || state.map.objective, 444, 766, 18, PALETTE.paper, 'center', 800);
}

function overlay(ctx, state, t) {
  if (state.bannerT > 0 && state.phase !== 'title') {
    ctx.globalAlpha = Math.min(1, state.bannerT);
    ctx.font = `900 44px ${FONT}`;
    const w = ctx.measureText(state.banner).width + 72;
    ctx.fillStyle = 'rgba(14,32,44,0.85)';
    rr(ctx, 444 - w / 2, 86, w, 64, 18); ctx.fill();
    text(ctx, state.banner, 444, 119, 44, PALETTE.gold, 'center', 900);
    ctx.globalAlpha = 1;
  }
  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(10,24,34,0.42)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, 250, 104, 780, 500);
    text(ctx, 'GARUDA GUARD', W / 2, 182, 70, PALETTE.gold, 'center', 900);
    text(ctx, 'Five heroes. Three battlefields. One warlord.', W / 2, 238, 26, PALETTE.paper, 'center', 800);
    const rows = [
      ['🖱  CLICK A HERO', 'blue tiles show where they can move'],
      ['⚔  CLICK A RED ENEMY', 'attack in range — survivors counterattack'],
      ['Q  ABILITY', 'Whirlwind, Volley, Pierce, Blessing, Blast'],
      ['🌲  USE THE LAND', 'forest & forts defend, hills strike harder'],
      ['E  END TURN', 'the enemy AI hunts your wounded heroes'],
    ];
    rows.forEach(([a, b], i) => {
      text(ctx, a, 340, 300 + i * 44, 21, PALETTE.gold, 'left', 900);
      text(ctx, b, 596, 300 + i * 44, 19, PALETTE.paper, 'left', 600);
    });
    const pulse = 1 + Math.sin(t * 4.4) * 0.035;
    ctx.save();
    ctx.translate(W / 2, 548);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = PALETTE.coral;
    rr(ctx, -200, -30, 400, 60, 18); ctx.fill();
    text(ctx, '▶  TO BATTLE', 0, 1, 28, '#fff', 'center', 900);
    ctx.restore();
  }
  if (state.phase === 'mapclear' || state.phase === 'victory' || state.phase === 'defeat') {
    ctx.fillStyle = 'rgba(10,24,34,0.52)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, 340, 170, 600, 420);
    const title = state.phase === 'victory' ? '🏆 TEMPLE SAVED!'
      : state.phase === 'defeat' ? '🌑 THE GUARD FALLS' : '⚔ MAP CLEARED!';
    text(ctx, title, W / 2, 244, 46, PALETTE.gold, 'center', 900);
    const alive = state.heroes.filter((h) => !h.dead).length;
    const lines = state.phase === 'mapclear'
      ? [`${state.map.name} is safe.`, 'Heroes heal, grow stronger (+1 ATK),', 'and march to the next battlefield.']
      : state.phase === 'victory'
        ? ['Warlord Kala is defeated and dawn', 'returns to the temple. Nusantara endures!']
        : ['The raiders take the field…', 'Regroup, use the terrain, try again.'];
    lines.forEach((line, i) => text(ctx, line, W / 2, 308 + i * 34, 21, PALETTE.paper, 'center', 700));
    text(ctx, `Score ${state.score} · Kills ${state.totalKills} · Heroes standing ${alive}/5`,
      W / 2, 448, 22, PALETTE.gold, 'center', 900);
    ctx.fillStyle = PALETTE.coral;
    rr(ctx, W / 2 - 190, 492, 380, 58, 16); ctx.fill();
    text(ctx, state.phase === 'mapclear' ? '▶  NEXT MAP' : '▶  PLAY AGAIN', W / 2, 522, 26, '#fff', 'center', 900);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let viewW = W;
  let viewH = H;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(world, hoverTile = null) {
    const state = world.state;
    const t = performance.now() / 1000;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = Math.min(viewW / W, viewH / H);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#14202b';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.translate((viewW - W * scale) / 2, (viewH - H * scale) / 2);
    ctx.scale(scale, scale);
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 22, (Math.random() - 0.5) * state.shake * 16);
    }
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    drawBackdrop(ctx, state, t);
    // Board frame + tiles
    ctx.fillStyle = THEMES[state.map.theme].edge;
    rr(ctx, BOARD.x - 10, BOARD.y - 10, BOARD.cols * T + 20, BOARD.rows * T + 20, 16);
    ctx.fill();
    for (let y = 0; y < BOARD.rows; y++) {
      for (let x = 0; x < BOARD.cols; x++) drawTile(ctx, state, x, y, t);
    }
    drawHighlights(ctx, state, t);
    const all = [...state.enemies, ...state.heroes]
      .filter((u) => !u.dead || u.deathT > 0)
      .sort((a, b) => a.py - b.py);
    for (const unit of all) drawUnit(ctx, unit, state, t);

    for (const p of state.projectiles) {
      const x = p.x + (p.tx - p.x) * p.t;
      const y = p.y + (p.ty - p.y) * p.t - Math.sin(p.t * Math.PI) * 46;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(p.ty - p.y, p.tx - p.x));
      if (p.kind === 'shell') {
        ctx.fillStyle = '#2c343e';
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,160,80,0.8)';
        ctx.beginPath(); ctx.arc(-10, 0, 5, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'magic') {
        ctx.fillStyle = '#c07fe8';
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-2, -2, 3, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = '#8a5f40';
        ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(14, 0); ctx.stroke();
        ctx.fillStyle = '#dfe7ee';
        ctx.beginPath();
        ctx.moveTo(14, -5); ctx.lineTo(24, 0); ctx.lineTo(14, 5);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      text(ctx, f.text, f.px, f.py, f.big ? 34 : 25, f.color, 'center', 900);
      ctx.globalAlpha = 1;
    }

    const hoverUnit = hoverTile
      ? [...state.heroes, ...state.enemies].find((u) => !u.dead && u.x === hoverTile.x && u.y === hoverTile.y)
      : null;
    drawHud(ctx, state, hoverUnit);
    overlay(ctx, state, t);
    void MAPS;
    void tileCenter;
  }

  return { draw, resize };
}

// Garuda Guard rules: grid movement with terrain costs, range bands,
// counterattacks, crits, five hero abilities on cooldown, an enemy AI that
// hunts kills and wounded heroes, and a three-map campaign. No drawing
// here — step(dt, input) returns EV flags for sound; render reads state.

import { BOARD, CLASSES, HEROES, MAPS, TERRAIN } from './config.js';
import { ACT } from './input.js';

export const EV = {
  select: 1, move: 2, sword: 4, bow: 8, cannon: 16, magic: 32, heal: 64,
  hurt: 128, crit: 256, death: 512, hornPlayer: 1024, hornEnemy: 2048,
  victory: 4096, defeat: 8192, denied: 16384,
};

export const PHASE = {
  title: 'title', player: 'player', enemy: 'enemy',
  mapclear: 'mapclear', victory: 'victory', defeat: 'defeat',
};

const key = (x, y) => `${x},${y}`;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const inBoard = (x, y) => x >= 0 && y >= 0 && x < BOARD.cols && y < BOARD.rows;
export const tileCenter = (x, y) => ({
  px: BOARD.x + x * BOARD.tile + BOARD.tile / 2,
  py: BOARD.y + y * BOARD.tile + BOARD.tile / 2,
});

export function createWorld(random) {
  const state = {};
  let events = 0;
  let nextId = 1;

  function makeUnit(cls, name, side, x, y, bonus = 0) {
    const c = CLASSES[cls];
    const center = tileCenter(x, y);
    return {
      id: nextId++, cls, name, side, x, y, px: center.px, py: center.py,
      hp: c.hp + bonus * 4, maxHp: c.hp + bonus * 4,
      atk: c.atk + bonus, def: c.def + (bonus > 0 ? 1 : 0),
      move: c.move, range: c.range, acted: false, cd: 0, kills: 0,
      lunge: 0, lungeDx: 0, lungeDy: 0, flash: 0, dead: false, deathT: 0,
    };
  }

  function loadMap(index, keepHeroes = null) {
    const map = MAPS[index];
    state.mapIndex = index;
    state.map = map;
    state.turn = 1;
    state.phase = PHASE.player;
    state.selectedId = null;
    state.moveTiles = new Map();
    state.targets = [];
    state.abilityMode = false;
    state.preMove = null;
    state.banner = map.name;
    state.bannerT = 2.2;
    state.message = map.objective;
    state.enemyQueue = [];
    state.enemyTimer = 0;
    if (keepHeroes) {
      state.heroes = keepHeroes;
      state.heroes.forEach((hero, i) => {
        const [x, y] = map.heroStarts[i];
        hero.x = x; hero.y = y;
        const center = tileCenter(x, y);
        hero.px = center.px; hero.py = center.py;
        hero.hp = Math.min(hero.maxHp, hero.hp + Math.ceil(hero.maxHp * 0.55));
        hero.atk += 1;
        hero.acted = false;
        hero.cd = 0;
      });
    } else {
      state.heroes = HEROES.map((hero, i) => {
        const [x, y] = map.heroStarts[i];
        return makeUnit(hero.cls, hero.name, 'hero', x, y);
      });
    }
    state.enemies = map.enemies.map(([cls, x, y]) =>
      makeUnit(cls, CLASSES[cls].name, 'enemy', x, y, 0));
    state.cursor = { x: state.heroes[0].x, y: state.heroes[0].y };
  }

  function reset() {
    nextId = 1;
    state.phase = PHASE.title;
    state.score = 0;
    state.totalKills = 0;
    state.floaters = [];
    state.projectiles = [];
    state.shake = 0;
    state.time = 0;
    loadMap(0);
    state.phase = PHASE.title;
  }
  reset();

  const units = () => [...state.heroes, ...state.enemies].filter((u) => !u.dead);
  const unitAt = (x, y) => units().find((u) => u.x === x && u.y === y);
  const byId = (id) => units().find((u) => u.id === id);
  const terrainAt = (x, y) => TERRAIN[state.map.rows[y][x]];
  const selected = () => (state.selectedId ? byId(state.selectedId) : null);

  function floater(x, y, text, color = '#ffd23e', big = false) {
    const center = tileCenter(x, y);
    state.floaters.push({ px: center.px, py: center.py - 34, text, color, big, life: 1.25 });
  }

  /** Dijkstra movement range honouring terrain cost and blocking units. */
  function reachable(unit) {
    const best = new Map([[key(unit.x, unit.y), 0]]);
    const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
    while (frontier.length) {
      frontier.sort((a, b) => a.cost - b.cost);
      const current = frontier.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = current.x + dx;
        const y = current.y + dy;
        if (!inBoard(x, y)) continue;
        const cost = current.cost + terrainAt(x, y).cost;
        if (cost > unit.move) continue;
        const occupant = unitAt(x, y);
        if (occupant && occupant.side !== unit.side) continue;
        if (best.has(key(x, y)) && best.get(key(x, y)) <= cost) continue;
        best.set(key(x, y), cost);
        frontier.push({ x, y, cost });
      }
    }
    // Cannot stop on another unit's tile.
    for (const [k] of [...best]) {
      const [x, y] = k.split(',').map(Number);
      const occupant = unitAt(x, y);
      if (occupant && occupant.id !== unit.id) best.delete(k);
    }
    return best;
  }

  function targetsFrom(unit, x = unit.x, y = unit.y) {
    const foes = unit.side === 'hero' ? state.enemies : state.heroes;
    return foes.filter((foe) => {
      if (foe.dead) return false;
      const d = Math.abs(foe.x - x) + Math.abs(foe.y - y);
      return d >= unit.range[0] && d <= unit.range[1];
    });
  }

  function damageFor(attacker, defender) {
    const atkBonus = terrainAt(attacker.x, attacker.y).atk;
    const defBonus = terrainAt(defender.x, defender.y).def;
    const variance = Math.floor(random() * 5) - 2;
    return Math.max(1, attacker.atk + atkBonus - defender.def - defBonus + variance);
  }

  function strike(attacker, defender, multiplier = 1, canCounter = true) {
    const crit = random() < 0.12;
    const dmg = Math.round(damageFor(attacker, defender) * multiplier * (crit ? 1.6 : 1));
    defender.hp -= dmg;
    defender.flash = 0.35;
    attacker.lunge = 0.32;
    attacker.lungeDx = Math.sign(defender.x - attacker.x);
    attacker.lungeDy = Math.sign(defender.y - attacker.y);
    const ranged = dist(attacker, defender) > 1;
    if (ranged) {
      const from = tileCenter(attacker.x, attacker.y);
      const to = tileCenter(defender.x, defender.y);
      state.projectiles.push({
        x: from.px, y: from.py - 18, tx: to.px, ty: to.py - 14, t: 0,
        kind: attacker.cls === 'cannon' ? 'shell' : attacker.cls === 'dukun' || attacker.cls === 'shaman' ? 'magic' : 'arrow',
      });
    }
    events |= attacker.cls === 'cannon' ? EV.cannon
      : attacker.cls === 'archer' || attacker.cls === 'bowman' ? EV.bow
      : attacker.cls === 'dukun' || attacker.cls === 'shaman' ? EV.magic : EV.sword;
    if (crit) events |= EV.crit;
    floater(defender.x, defender.y, crit ? `${dmg} CRIT!` : `-${dmg}`,
      defender.side === 'hero' ? '#ff9a86' : '#ffd23e', crit);
    if (defender.hp <= 0) {
      defender.hp = 0;
      defender.dead = true;
      defender.deathT = 0.7;
      attacker.kills += 1;
      events |= EV.death;
      floater(defender.x, defender.y, 'KO!', '#ffffff', true);
      if (attacker.side === 'hero') {
        state.totalKills += 1;
        state.score += defender.cls === 'warlord' ? 500 : 100;
      }
      return;
    }
    events |= EV.hurt;
    if (canCounter) {
      const d = dist(attacker, defender);
      if (d >= defender.range[0] && d <= defender.range[1]) {
        const counter = Math.max(1, Math.round(damageFor(defender, attacker) * 0.5));
        attacker.hp -= counter;
        attacker.flash = 0.35;
        floater(attacker.x, attacker.y, `-${counter}`, '#ffb3a0');
        if (attacker.hp <= 0) {
          attacker.hp = 0;
          attacker.dead = true;
          attacker.deathT = 0.7;
          events |= EV.death;
          floater(attacker.x, attacker.y, 'KO!', '#ffffff', true);
        }
      }
    }
  }

  function checkEnd() {
    if (state.enemies.every((e) => e.dead)) {
      state.score += 300 + state.heroes.filter((h) => !h.dead).length * 80;
      if (state.mapIndex >= MAPS.length - 1) {
        state.phase = PHASE.victory;
        events |= EV.victory;
      } else {
        state.phase = PHASE.mapclear;
        events |= EV.victory;
      }
      state.selectedId = null;
      return true;
    }
    if (state.heroes.every((h) => h.dead)) {
      state.phase = PHASE.defeat;
      events |= EV.defeat;
      return true;
    }
    return false;
  }

  function finishUnit(unit) {
    unit.acted = true;
    state.selectedId = null;
    state.moveTiles = new Map();
    state.targets = [];
    state.abilityMode = false;
    state.preMove = null;
    if (checkEnd()) return;
    const next = state.heroes.find((h) => !h.dead && !h.acted);
    if (next) select(next);
    else state.message = 'All heroes acted — press E / End Turn.';
  }

  function select(unit) {
    state.selectedId = unit.id;
    state.moveTiles = reachable(unit);
    state.targets = targetsFrom(unit);
    state.abilityMode = false;
    state.preMove = null;
    state.cursor = { x: unit.x, y: unit.y };
    events |= EV.select;
  }

  function useAbility(unit, targetTile = null) {
    if (unit.cd > 0) { events |= EV.denied; state.message = `${CLASSES[unit.cls].ability} recharges in ${unit.cd} turn(s).`; return false; }
    const foes = state.enemies.filter((e) => !e.dead);
    switch (unit.cls) {
      case 'knight': {
        const adjacent = foes.filter((e) => dist(unit, e) === 1);
        if (!adjacent.length) { events |= EV.denied; state.message = 'Whirlwind needs an adjacent enemy.'; return false; }
        adjacent.forEach((e) => strike(unit, e, 0.85, false));
        break;
      }
      case 'dukun': {
        const allies = state.heroes.filter((h) => !h.dead && dist(unit, h) <= 2);
        allies.forEach((h) => {
          const healed = Math.min(12, h.maxHp - h.hp);
          h.hp += healed;
          floater(h.x, h.y, `+${healed}`, '#8affa1');
        });
        events |= EV.heal;
        break;
      }
      case 'archer': {
        if (!targetTile) { state.abilityMode = true; state.message = 'Volley: click a tile to rain arrows on its 3x3.'; return false; }
        foes.filter((e) => Math.abs(e.x - targetTile.x) <= 1 && Math.abs(e.y - targetTile.y) <= 1)
          .forEach((e) => strike(unit, e, 0.8, false));
        events |= EV.bow;
        break;
      }
      case 'cannon': {
        if (!targetTile) { state.abilityMode = true; state.message = 'Blast: click a target tile for splash damage.'; return false; }
        foes.filter((e) => dist(e, targetTile) <= 1)
          .forEach((e) => strike(unit, e, dist(e, targetTile) === 0 ? 1.15 : 0.6, false));
        state.shake = 0.45;
        events |= EV.cannon;
        break;
      }
      case 'spear': {
        if (!targetTile) { state.abilityMode = true; state.message = 'Pierce: click an enemy in line to strike through it.'; return false; }
        const primary = unitAt(targetTile.x, targetTile.y);
        if (!primary || primary.side !== 'enemy') { events |= EV.denied; return false; }
        const dx = Math.sign(primary.x - unit.x);
        const dy = Math.sign(primary.y - unit.y);
        strike(unit, primary, 1.1, false);
        const behind = unitAt(primary.x + dx, primary.y + dy);
        if (behind && behind.side === 'enemy') strike(unit, behind, 0.8, false);
        break;
      }
      default:
        return false;
    }
    unit.cd = 3;
    state.abilityMode = false;
    finishUnit(unit);
    return true;
  }

  function endPlayerTurn() {
    state.selectedId = null;
    state.moveTiles = new Map();
    state.targets = [];
    state.phase = PHASE.enemy;
    state.banner = 'ENEMY PHASE';
    state.bannerT = 1.4;
    state.enemyQueue = state.enemies.filter((e) => !e.dead);
    state.enemyTimer = 0.7;
    events |= EV.hornEnemy;
  }

  function enemyAct(enemy) {
    if (enemy.dead) return;
    const heroes = state.heroes.filter((h) => !h.dead);
    if (!heroes.length) return;
    const tiles = reachable(enemy);
    let best = null;
    for (const [k] of tiles) {
      const [x, y] = k.split(',').map(Number);
      for (const hero of heroes) {
        const d = Math.abs(hero.x - x) + Math.abs(hero.y - y);
        if (d < enemy.range[0] || d > enemy.range[1]) continue;
        const expected = Math.max(1, enemy.atk + terrainAt(x, y).atk - hero.def - terrainAt(hero.x, hero.y).def);
        let score = expected * 3 + (expected >= hero.hp ? 220 : 0) + (hero.maxHp - hero.hp) * 0.7;
        score += terrainAt(x, y).def * 4;
        if (hero.cls === 'dukun' || hero.cls === 'archer') score += 14;
        if (!best || score > best.score) best = { x, y, hero, score };
      }
    }
    if (best) {
      enemy.x = best.x;
      enemy.y = best.y;
      events |= EV.move;
      strike(enemy, best.hero);
    } else {
      // Advance toward the nearest hero.
      let bestTile = { x: enemy.x, y: enemy.y };
      let bestScore = Infinity;
      for (const [k] of tiles) {
        const [x, y] = k.split(',').map(Number);
        const nearest = Math.min(...heroes.map((h) => Math.abs(h.x - x) + Math.abs(h.y - y)));
        const score = nearest * 10 - terrainAt(x, y).def * 3;
        if (score < bestScore) { bestScore = score; bestTile = { x, y }; }
      }
      enemy.x = bestTile.x;
      enemy.y = bestTile.y;
      events |= EV.move;
    }
    enemy.acted = true;
  }

  function startPlayerTurn() {
    state.turn += 1;
    state.phase = PHASE.player;
    state.banner = `TURN ${state.turn}`;
    state.bannerT = 1.4;
    for (const hero of state.heroes) {
      hero.acted = false;
      if (hero.cd > 0) hero.cd -= 1;
      const heal = terrainAt(hero.x, hero.y).heal || 0;
      if (heal && !hero.dead && hero.hp < hero.maxHp) {
        const amount = Math.min(heal, hero.maxHp - hero.hp);
        hero.hp += amount;
        floater(hero.x, hero.y, `+${amount}`, '#8affa1');
      }
    }
    state.enemies.forEach((e) => { e.acted = false; });
    state.message = state.map.objective;
    events |= EV.hornPlayer;
    const first = state.heroes.find((h) => !h.dead);
    if (first) select(first);
  }

  // Panel buttons (logical px), shared by render + click handling.
  state.buttons = [
    { id: 'ability', label: 'Q · Ability', x: 892, y: 618, w: 168, h: 52 },
    { id: 'wait', label: 'W · Wait', x: 1072, y: 618, w: 168, h: 52 },
    { id: 'end', label: 'E · END TURN', x: 892, y: 682, w: 348, h: 56 },
  ];

  function clickBoard(px, py) {
    if (state.phase === PHASE.title) {
      state.phase = PHASE.player;
      state.banner = state.map.name;
      state.bannerT = 2;
      select(state.heroes[0]);
      events |= EV.hornPlayer;
      return;
    }
    if (state.phase === PHASE.mapclear) {
      const heroes = state.heroes.filter((h) => !h.dead);
      // Fallen heroes return at half health for the next map.
      for (const hero of state.heroes) {
        if (hero.dead) { hero.dead = false; hero.hp = Math.ceil(hero.maxHp / 2); }
      }
      void heroes;
      loadMap(state.mapIndex + 1, state.heroes);
      select(state.heroes.find((h) => !h.dead));
      events |= EV.hornPlayer;
      return;
    }
    if (state.phase === PHASE.victory || state.phase === PHASE.defeat) {
      const score = state.score;
      reset();
      state.phase = PHASE.player;
      state.score = 0;
      void score;
      select(state.heroes[0]);
      return;
    }
    if (state.phase !== PHASE.player) return;

    for (const button of state.buttons) {
      if (px >= button.x && px <= button.x + button.w && py >= button.y && py <= button.y + button.h) {
        const unit = selected();
        if (button.id === 'end') endPlayerTurn();
        else if (button.id === 'wait' && unit) finishUnit(unit);
        else if (button.id === 'ability' && unit) useAbility(unit);
        return;
      }
    }

    const tx = Math.floor((px - BOARD.x) / BOARD.tile);
    const ty = Math.floor((py - BOARD.y) / BOARD.tile);
    if (!inBoard(tx, ty)) return;
    state.cursor = { x: tx, y: ty };
    const unit = selected();
    const clicked = unitAt(tx, ty);

    if (unit && state.abilityMode) {
      useAbility(unit, { x: tx, y: ty });
      return;
    }
    if (clicked && clicked.side === 'hero' && !clicked.acted) {
      if (!unit || unit.id !== clicked.id) select(clicked);
      return;
    }
    if (!unit) return;
    if (clicked && clicked.side === 'enemy' && state.targets.some((t) => t.id === clicked.id)) {
      strike(unit, clicked);
      finishUnit(unit);
      return;
    }
    if (state.moveTiles.has(key(tx, ty)) && !(tx === unit.x && ty === unit.y)) {
      if (!state.preMove) state.preMove = { x: unit.x, y: unit.y };
      unit.x = tx;
      unit.y = ty;
      state.moveTiles = new Map([[key(tx, ty), 0]]);
      state.targets = targetsFrom(unit);
      events |= EV.move;
      state.message = state.targets.length
        ? 'Click a red target to attack, Q for ability, W to wait.'
        : 'No target in range — Q ability or W wait (Esc undoes the move).';
      return;
    }
    events |= EV.denied;
  }

  function step(dt, input) {
    events = 0;
    state.time += dt;
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.shake > 0) state.shake -= dt;

    // Animation easing toward tile centres + effects decay.
    for (const unit of [...state.heroes, ...state.enemies]) {
      const center = tileCenter(unit.x, unit.y);
      const k = Math.min(1, dt * 7);
      unit.px += (center.px - unit.px) * k;
      unit.py += (center.py - unit.py) * k;
      if (unit.lunge > 0) unit.lunge -= dt;
      if (unit.flash > 0) unit.flash -= dt;
      if (unit.dead && unit.deathT > 0) unit.deathT -= dt;
    }
    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const f = state.floaters[i];
      f.life -= dt;
      f.py -= dt * 42;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.t += dt * 3.4;
      if (p.t >= 1) state.projectiles.splice(i, 1);
    }

    const actions = input.actions || 0;
    if (actions & ACT.restart) {
      reset();
      state.phase = PHASE.player;
      select(state.heroes[0]);
      return events;
    }
    if (input.click) clickBoard(input.click.x, input.click.y);

    if (state.phase === PHASE.player) {
      const unit = selected();
      if (actions & ACT.endTurn) endPlayerTurn();
      else if (actions & ACT.nextUnit) {
        const ready = state.heroes.filter((h) => !h.dead && !h.acted);
        if (ready.length) {
          const idx = unit ? ready.findIndex((h) => h.id === unit.id) : -1;
          select(ready[(idx + 1) % ready.length]);
        }
      } else if (actions & ACT.ability && unit) useAbility(unit);
      else if (actions & ACT.wait && unit) finishUnit(unit);
      else if (actions & ACT.cancel) {
        if (state.abilityMode) state.abilityMode = false;
        else if (unit && state.preMove) {
          unit.x = state.preMove.x;
          unit.y = state.preMove.y;
          select(unit);
        } else state.selectedId = null;
      } else if (actions & (ACT.up | ACT.down | ACT.left | ACT.right)) {
        state.cursor.x = Math.max(0, Math.min(BOARD.cols - 1,
          state.cursor.x + ((actions & ACT.right) ? 1 : 0) - ((actions & ACT.left) ? 1 : 0)));
        state.cursor.y = Math.max(0, Math.min(BOARD.rows - 1,
          state.cursor.y + ((actions & ACT.down) ? 1 : 0) - ((actions & ACT.up) ? 1 : 0)));
      } else if (actions & ACT.confirm) {
        const center = tileCenter(state.cursor.x, state.cursor.y);
        clickBoard(center.px, center.py);
      }
    } else if (state.phase === PHASE.enemy) {
      state.enemyTimer -= dt;
      if (state.enemyTimer <= 0) {
        const enemy = state.enemyQueue.shift();
        if (enemy) {
          enemyAct(enemy);
          state.enemyTimer = 0.62;
          if (checkEnd()) return events;
        } else {
          startPlayerTurn();
        }
      }
    } else if (actions & ACT.confirm) {
      clickBoard(BOARD.x + 10, BOARD.y + 10);
    }
    return events;
  }

  return {
    state,
    step,
    reset,
    terrainAt,
    summary() {
      return {
        phase: state.phase, map: state.mapIndex + 1, turn: state.turn,
        score: state.score, kills: state.totalKills,
        heroes: state.heroes.map((h) => `${h.name}:${h.hp}/${h.maxHp}${h.dead ? ' KO' : ''}`),
        enemiesLeft: state.enemies.filter((e) => !e.dead).length,
        selected: selected()?.name || null,
      };
    },
    debug: {
      startBattle(mapIndex = 0) {
        loadMap(mapIndex);
        state.phase = PHASE.player;
        select(state.heroes[0]);
      },
      selectHero(i) { select(state.heroes[i]); },
      moveSelected(x, y) {
        const center = tileCenter(x, y);
        clickBoard(center.px, center.py);
      },
      wound(side, index, hp) {
        const unit = side === 'hero' ? state.heroes[index] : state.enemies[index];
        if (unit) unit.hp = hp;
      },
      killEnemiesExcept(n) {
        state.enemies.forEach((e, i) => { if (i >= n) { e.hp = 0; e.dead = true; e.deathT = 0; } });
      },
      forceVictory() {
        state.enemies.forEach((e) => { e.hp = 0; e.dead = true; e.deathT = 0; });
        checkEnd();
      },
      endTurn() { endPlayerTurn(); },
    },
  };
}

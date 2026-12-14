// Screenshot scenes behind ?shot=cover|move|volcano|victory. Each stages
// a real battle state through the world's own rules: a mid-fight cover
// with the knight selected among enemies, movement highlights, the
// volcanic pass, and the temple victory. Same seed, same frame.

import { STEP } from './config.js';
import { ACT } from './input.js';

function run(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) world.step(STEP, { actions: 0, click: null });
}

export function stageShot(name, world) {
  const state = world.state;
  if (name === 'volcano') {
    world.debug.startBattle(1);
    state.turn = 3;
    world.debug.wound('enemy', 0, 26);
    world.debug.wound('hero', 0, 27);
    world.debug.selectHero(4); // cannon, range ring over the pass
    state.bannerT = 0;
    run(world, 0.4);
    return;
  }
  if (name === 'victory') {
    world.debug.startBattle(2);
    state.turn = 6;
    state.score = 1840;
    state.totalKills = 22;
    world.debug.wound('hero', 0, 19);
    world.debug.wound('hero', 2, 14);
    world.debug.forceVictory();
    run(world, 0.3);
    return;
  }
  if (name === 'move') {
    world.debug.startBattle(0);
    state.turn = 2;
    world.debug.selectHero(1); // spear, widest movement
    state.bannerT = 0;
    run(world, 0.4);
    return;
  }
  // cover: turn 3 on the terraces, knight in the thick of it, archer hurt,
  // a raider nearly down, movement + target highlights live.
  world.debug.startBattle(0);
  state.turn = 3;
  state.score = 320;
  state.totalKills = 2;
  const knight = state.heroes[0];
  knight.x = 8; knight.y = 3;
  const spear = state.heroes[1];
  spear.x = 5; spear.y = 6;
  const archer = state.heroes[2];
  archer.x = 4; archer.y = 3;
  world.debug.wound('hero', 2, 15);
  world.debug.wound('enemy', 0, 9);
  world.debug.wound('enemy', 4, 31);
  state.enemies[0].x = 8; state.enemies[0].y = 4;
  state.enemies[3].x = 8; state.enemies[3].y = 6;
  for (const unit of [...state.heroes, ...state.enemies]) {
    unit.px = 36 + unit.x * 68 + 34;
    unit.py = 118 + unit.y * 68 + 34;
  }
  world.debug.selectHero(0);
  state.banner = 'TURN 3';
  state.bannerT = 2;
  state.message = 'Bima can finish the raider — or Whirlwind both!';
  run(world, 0.4);
  void ACT;
}

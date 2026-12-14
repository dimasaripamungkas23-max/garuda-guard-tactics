// Garuda Guard — tuning, classes, terrain and the three campaign maps.
// Board: 12x9 tiles. Terrain letters in map rows:
// . plain · f forest (+2 DEF, move cost 2) · h hill (+2 ATK, cost 2)
// ~ river (impassable) · v village (heals 6/turn, +2 DEF) · F fort (+3 DEF)

export const FIELD = { width: 1280, height: 800 };
export const STEP = 1 / 60;
export const BOARD = { cols: 12, rows: 9, tile: 68, x: 36, y: 118 };

export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, def: 0, atk: 0 },
  f: { name: 'Forest', cost: 2, def: 2, atk: 0 },
  h: { name: 'Hill', cost: 2, def: 1, atk: 2 },
  '~': { name: 'River', cost: 99, def: 0, atk: 0 },
  v: { name: 'Village', cost: 1, def: 2, atk: 0, heal: 6 },
  F: { name: 'Fort', cost: 1, def: 3, atk: 0, heal: 4 },
};

/** Hero and enemy classes. range is [min, max] in Manhattan tiles. */
export const CLASSES = {
  knight:  { name: 'Keris Knight', icon: 'sword',  hp: 42, atk: 14, def: 6, move: 5, range: [1, 1], ability: 'Whirlwind', abilityText: 'Hit every adjacent enemy' },
  spear:   { name: 'Tombak Spear', icon: 'spear',  hp: 36, atk: 13, def: 5, move: 6, range: [1, 2], ability: 'Pierce', abilityText: 'Strike through to the tile behind' },
  archer:  { name: 'Panah Archer', icon: 'bow',    hp: 29, atk: 13, def: 3, move: 5, range: [2, 3], ability: 'Volley', abilityText: 'Rain arrows on a 3x3 area' },
  dukun:   { name: 'Dukun Healer', icon: 'staff',  hp: 28, atk: 10,  def: 3, move: 5, range: [1, 2], ability: 'Blessing', abilityText: 'Heal all allies in 2 tiles for 12' },
  cannon:  { name: 'Meriam Cannon', icon: 'cannon', hp: 31, atk: 17, def: 4, move: 4, range: [2, 4], ability: 'Blast', abilityText: 'Splash damage around the target' },
  raider:  { name: 'Raider',       icon: 'sword',  hp: 23, atk: 8, def: 3, move: 5, range: [1, 1] },
  bowman:  { name: 'Bowman',       icon: 'bow',    hp: 18, atk: 8, def: 2, move: 5, range: [2, 3] },
  brute:   { name: 'Brute',        icon: 'axe',    hp: 36, atk: 12, def: 5, move: 4, range: [1, 1] },
  shaman:  { name: 'Shaman',       icon: 'staff',  hp: 19, atk: 10, def: 2, move: 5, range: [1, 3] },
  warlord: { name: 'Warlord',      icon: 'axe',    hp: 46, atk: 14, def: 7, move: 5, range: [1, 1] },
};

export const HEROES = [
  { cls: 'knight', name: 'Bima' },
  { cls: 'spear', name: 'Sari' },
  { cls: 'archer', name: 'Jaka' },
  { cls: 'dukun', name: 'Nyai' },
  { cls: 'cannon', name: 'Raka' },
];

/** Enemy rosters are [class, col, row]; heroes start from heroStarts. */
export const MAPS = [
  {
    name: 'Map 1 · Rice Terraces',
    objective: 'Rout the raiders burning the terraces!',
    theme: 'terraces',
    rows: [
      '....ff......',
      '..f....~~..f.',
      '....h.~~....',
      '.v...f~~..h.',
      '......~~....',
      '..h...~~.f..',
      '....f.~~....',
      '.f....~~..v.',
      '....ff......',
    ],
    heroStarts: [[1, 2], [1, 4], [0, 6], [0, 3], [1, 7]],
    enemies: [
      ['raider', 8, 2], ['raider', 9, 5], ['bowman', 10, 3],
      ['raider', 8, 7], ['brute', 10, 6], ['bowman', 11, 1],
    ],
  },
  {
    name: 'Map 2 · Volcanic Pass',
    objective: 'Hold the pass — break the brute line!',
    theme: 'volcano',
    rows: [
      'hh....ff..hh',
      'h..f.....f.h',
      '...~~..~~...',
      '.f.~~..~~.f.',
      '....F..F....',
      '.f.~~..~~.f.',
      '...~~..~~...',
      'h..v....v..h',
      'hh....ff..hh',
    ],
    heroStarts: [[2, 4], [1, 2], [1, 6], [0, 4], [2, 7]],
    enemies: [
      ['brute', 9, 4], ['raider', 8, 2], ['raider', 8, 6], ['bowman', 10, 1],
      ['bowman', 10, 7], ['shaman', 11, 4], ['raider', 9, 3],
    ],
  },
  {
    name: 'Map 3 · Temple of Dawn',
    objective: 'Defeat Warlord Kala before the temple falls!',
    theme: 'temple',
    rows: [
      'f...F..F...f',
      '..f......f..',
      '....hh......',
      '.v..h..h..v.',
      '.....FF.....',
      '.f........f.',
      '....~~~~....',
      '..f......f..',
      'f...v..v...f',
    ],
    heroStarts: [[2, 8], [4, 8], [7, 8], [9, 8], [5, 7]],
    enemies: [
      ['warlord', 6, 1], ['shaman', 4, 1], ['shaman', 8, 1], ['brute', 5, 3],
      ['brute', 7, 3], ['bowman', 2, 2], ['bowman', 10, 2], ['raider', 9, 5],
    ],
  },
];

export const PALETTE = {
  ink: '#1c2430', paper: '#fff6e3', gold: '#ffd23e', coral: '#ff7a59',
  hero: '#2e7fd9', enemy: '#d94f3d',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'garuda-guard.best';

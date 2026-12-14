# Garuda Guard — Turn-Based Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dimasaripamungkas23-max/garuda-guard-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dimasaripamungkas23-max/garuda-guard-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Five heroes of the Garuda Guard — Bima the Keris Knight, Sari the Tombak
Spear, Jaka the Panah Archer, Nyai the Dukun Healer and Raka the Meriam
Cannon — defend Nusantara across three battlefields: the Rice Terraces,
the Volcanic Pass, and the Temple of Dawn, where Warlord Kala waits.
Grid movement with terrain costs, range bands, counterattacks, crits,
five signature abilities on cooldown, and an enemy AI that hunts your
wounded heroes and your healer first.

## How to play

- **Click a hero** — blue tiles are where they can move (forest and hills
  cost 2, rivers block), red enemies are in attack range.
- **Click a tile** to move, then **click a red enemy** to attack.
  Survivors counterattack at half strength, so soften targets with the
  archer and cannon first.
- **Q** — signature ability: Whirlwind (all adjacent), Pierce (through
  the target), Volley (3x3 arrow rain), Blessing (heal nearby allies),
  Blast (cannon splash). Three-turn cooldown.
- **W** wait, **Esc** undo a move, **Tab** next hero, **E** end turn.
  Arrow keys + Enter play without a mouse. **M** mute, **F** fullscreen,
  **R** restart.
- **Use the land**: forest and forts add defence, hills add attack,
  villages and forts heal each turn.
- Clear a map and the heroes heal, gain +1 ATK, and march on; fallen
  heroes return at half health. Beat all three maps to save the temple.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only, no build step, no network: `game/index.html` plays
offline in desktop Chrome, mouse or keyboard, with a live status line
announcing each phase for screen readers. Every unit, tile and battlefield is drawn with
canvas paths; sound is synthesised WebAudio (gamelan plucks, blade
swishes, cannon booms, turn horns). `?seed=N` fixes crits;
`?shot=cover|move|volcano|victory&seed=7` stages the screenshots.

## Layout

- `game/src/config.js` — classes, terrain, the three maps
- `game/src/world.js` — rules: movement, combat, abilities, enemy AI
- `game/src/render.js` — battlefields, chibi units, command panel
- `game/src/audio.js`, `input.js`, `main.js`, `shots.js`, `random.js`
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in (dossier)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>

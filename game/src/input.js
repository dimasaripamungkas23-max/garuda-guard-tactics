// Mouse + keyboard for Garuda Guard. Clicks carry board coordinates
// (converted by main); keys queue as ACT flags taken once per frame.

export const ACT = {
  confirm: 1, cancel: 2, endTurn: 4, nextUnit: 8, ability: 16,
  restart: 32, mute: 64, full: 128, wait: 256,
  up: 512, down: 1024, left: 2048, right: 4096,
};

const KEYMAP = {
  Enter: ACT.confirm, Space: ACT.confirm, Escape: ACT.cancel,
  KeyE: ACT.endTurn, Tab: ACT.nextUnit, KeyQ: ACT.ability,
  KeyR: ACT.restart, KeyM: ACT.mute, KeyF: ACT.full, KeyW: ACT.wait,
  ArrowUp: ACT.up, ArrowDown: ACT.down, ArrowLeft: ACT.left, ArrowRight: ACT.right,
  KeyK: ACT.up, KeyJ: ACT.down, KeyH: ACT.left, KeyL: ACT.right,
};

export function createInput(canvas, toBoard) {
  let actions = 0;
  let click = null;
  let hover = null;

  window.addEventListener('keydown', (event) => {
    const flag = KEYMAP[event.code];
    if (!flag) return;
    if (!event.repeat) actions |= flag;
    event.preventDefault();
  });
  canvas.addEventListener('pointerdown', (event) => {
    click = toBoard(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointermove', (event) => {
    hover = toBoard(event.clientX, event.clientY);
  });

  return {
    takeActions() { const taken = actions; actions = 0; return taken; },
    takeClick() { const taken = click; click = null; return taken; },
    hover: () => hover,
    inject(flags, clickAt) {
      actions |= flags;
      if (clickAt) click = clickAt;
    },
  };
}

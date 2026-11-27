// Keyboard + mouse, in one place. The game reads `keys` every step; the
// renderer reads `clicks` for its buttons. Nothing here touches the world.

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sneak: false,
    gobble: false, // edge-triggered: true for exactly one step
    clicks: [], // {x, y} in logical 1280x720 space, consumed by the caller
    pressedKeys: new Set(), // edge-triggered keys, consumed by the caller
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sneak', ShiftRight: 'sneak',
};

/** Wire the input object to the page. Call once from main.js. */
export function bindInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    const name = KEYMAP[event.code];
    if (name) {
      input[name] = true;
      event.preventDefault();
    } else if (event.code === 'Space') {
      input.gobble = true;
      input.pressedKeys.add('Space');
      event.preventDefault();
    } else if (['KeyP', 'KeyM', 'KeyR', 'Enter'].includes(event.code)) {
      input.pressedKeys.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    const name = KEYMAP[event.code];
    if (name) input[name] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.sneak = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    input.clicks.push({ x, y });
  });
}

/** Called at the end of every step: clear one-shot inputs. */
export function endStepInput(input) {
  input.gobble = false;
  input.pressedKeys.clear();
  input.clicks.length = 0;
}

/** Was a click inside rect {x,y,w,h} this step? */
export function clickedIn(input, rect) {
  return input.clicks.some(
    (c) => c.x >= rect.x && c.x <= rect.x + rect.w && c.y >= rect.y && c.y <= rect.y + rect.h,
  );
}

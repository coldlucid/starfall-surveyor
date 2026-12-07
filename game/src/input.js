// Keyboard and mouse input: thrust keys, scan key, clicks that set an
// autopilot waypoint, and the restart / pause / mute keys.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    // Mouse position in canvas CSS pixels, converted by main.js to logical.
    mouseX: 0,
    mouseY: 0,
    clicked: null,
    pressed: new Set(),
  };

  function keyName(event) {
    const k = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    return k === ' ' ? 'space' : k;
  }

  window.addEventListener('keydown', (event) => {
    const k = keyName(event);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  });

  /** True while any thrust key is held. */
  input.thrusting = function thrusting() {
    return keys.has('w') || keys.has('arrowup') || keys.has('s')
      || keys.has('arrowdown') || keys.has('a') || keys.has('arrowleft')
      || keys.has('d') || keys.has('arrowright');
  };

  /** The thrust direction from the held keys, or null when none are held. */
  input.thrustDir = function thrustDir() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  };

  input.scanning = function scanning() {
    return keys.has('e') || keys.has('space');
  };

  input.consumePressed = function consumePressed(key) {
    if (input.pressed.has(key)) {
      input.pressed.delete(key);
      return true;
    }
    return false;
  };

  input.consumeClick = function consumeClick() {
    const c = input.clicked;
    input.clicked = null;
    return c;
  };

  input.endFrame = function endFrame() {
    input.pressed.clear();
  };

  return input;
}

// Keyboard + mouse, read once per frame. Keys are tracked by code so the
// game works with WASD or arrows; the mouse aims the hatchet and clicks
// chop, mine or swing.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0, mouseY: 0,
    mouseDown: false, clicked: false,
    pressed: new Set(), // keys pressed since last consume
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { input.mouseDown = true; input.clicked = true; }
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  window.addEventListener('blur', () => { input.keys.clear(); input.mouseDown = false; });
  return input;
}

export function axis(input, neg, pos) {
  return (input.keys.has(pos) ? 1 : 0) - (input.keys.has(neg) ? 1 : 0);
}

export function wasPressed(input, code) {
  return input.pressed.has(code);
}

export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}

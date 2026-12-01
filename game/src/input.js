// Keyboard and mouse, folded into one small input object per frame.
// WASD/arrows walk Bu Lastri; 1/2/3 pick the tool (rake, terpal, tanggul);
// E or Space interacts; F eats rice; B buys rice at the hut; P pauses; R restarts.
// A mouse click is handed to the world as a point: the world walks her there and
// acts on arrival. Edge actions (interact, eat, buy) are consumed once per press.

export const TOOL_RAKE = 0;
export const TOOL_TERPAL = 1;
export const TOOL_TANGGUL = 2;

export function createInput(canvas, toLogical) {
  const keys = new Set();
  const input = {
    mx: 0, my: 0, tool: TOOL_RAKE,
    interact: false, eat: false, buy: false,
    pause: false, restart: false, confirm: false, mute: false,
    click: null, // {x, y} in logical pixels, consumed by the world
  };

  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === '1') input.tool = TOOL_RAKE;
    else if (k === '2') input.tool = TOOL_TERPAL;
    else if (k === '3') input.tool = TOOL_TANGGUL;
    else if (k === 'e' || k === ' ') input.interact = true;
    else if (k === 'f') input.eat = true;
    else if (k === 'b') input.buy = true;
    else if (k === 'p' || k === 'escape') input.pause = true;
    else if (k === 'r') input.restart = true;
    else if (k === 'm') input.mute = true;
    else if (k === 'enter') input.confirm = true;
  }
  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }
  function onPointerDown(e) {
    const p = toLogical(e.clientX, e.clientY);
    if (p) input.click = p;
    input.confirm = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  /** Refresh the held movement vector; edge flags stay until takeEdges() reads them. */
  function poll() {
    let mx = 0, my = 0;
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (keys.has('w') || keys.has('arrowup')) my -= 1;
    if (keys.has('s') || keys.has('arrowdown')) my += 1;
    const len = Math.hypot(mx, my) || 1;
    input.mx = mx / len;
    input.my = my / len;
    return input;
  }

  /** Read and clear the one-shot actions. */
  function takeEdges() {
    const edges = {
      interact: input.interact, eat: input.eat, buy: input.buy,
      pause: input.pause, restart: input.restart, confirm: input.confirm,
      mute: input.mute,
      click: input.click,
    };
    input.interact = input.eat = input.buy = input.pause = input.restart = input.confirm = input.mute = false;
    input.click = null;
    return edges;
  }

  return { input, poll, takeEdges };
}

/** A neutral input for autopilots and screenshot staging. */
export function idleInput() {
  return { mx: 0, my: 0, tool: TOOL_RAKE, interact: false, eat: false, buy: false, click: null };
}

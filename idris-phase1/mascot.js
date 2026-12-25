/* Idris V2: the golden gem with live eyes. Plain-DOM port of the QARI app's services/idrisMascot (controller.ts, markup.ts);
   keep geometry and timings in step with it. Eyes follow the pointer or glance about, blink irregularly, tilt, and sparkle
   on celebration. The loop runs only while the mascot is on screen, the page is visible and motion is allowed. */
const GEM = '/images/idris/idris-gem.webp';
const OPENNESS = { idle: 1, listening: 1.06, thinking: 1, encouragement: 0.84, celebration: 0.84 };
const GAZE_LIMIT = 4, POINTER_HOLD_MS = 1600, BLINK_MS = 180;

const eye = (x) =>
  `<g transform="translate(${x} 93)"><g data-idris="lid"><ellipse rx="13" ry="16" fill="#fff9e7" stroke="#b77d22" stroke-width="1"/>` +
  `<g data-idris="pupil"><ellipse rx="7.5" ry="10" fill="#142735"/><circle cx="-2" cy="-4" r="2" fill="#fff"/></g></g></g>`;
const MARKUP =
  `<svg viewBox="0 0 192 192" aria-hidden="true" focusable="false" style="overflow:visible"><g data-idris="body">` +
  `<image href="${GEM}" width="192" height="192"/>${eye(68)}${eye(124)}` +
  `<g data-idris="spark" opacity="0" fill="#e5ae39"><path d="M25 24l3 8 8 3-8 3-3 8-3-8-8-3 8-3z M165 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g></g></svg>`;

/** Draws a live Idris over the still <img> inside host (which stays as the no-JS and loading fallback). */
export function mountIdris(host) {
  const holder = document.createElement('span');
  holder.innerHTML = MARKUP;
  const svg = holder.firstChild;
  const all = (k) => [...svg.querySelectorAll(`[data-idris="${k}"]`)];
  const [body] = all('body'), [sparkle] = all('spark'), pupils = all('pupil'), lids = all('lid');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  let expression = 'idle', active = true, onScreen = false, destroyed = false, frame = 0;
  let x = 0, y = 0, tx = 0, ty = 0, tilt = 0, prev = 0, openness = 1, spark = 0, lastPointer = -1e9;
  let nextGlance = performance.now() + 2000, blinkAt = performance.now() + 4000, written = '';

  function write(px, py, lid, rot, glow) {
    const pupil = `translate(${px.toFixed(2)} ${py.toFixed(2)})`, open = `scale(1 ${lid.toFixed(3)})`;
    const turn = `rotate(${rot.toFixed(2)} 96 96)`, light = glow.toFixed(2), key = pupil + open + turn + light;
    if (key === written) return;
    written = key;
    for (const p of pupils) p.setAttribute('transform', pupil);
    for (const l of lids) l.setAttribute('transform', open);
    body.setAttribute('transform', turn);
    sparkle.setAttribute('opacity', light);
  }
  const drawStatic = () => write(0, 0, 1, 0, expression === 'celebration' ? 1 : 0);

  function step(t) {
    const dt = Math.min(50, t - prev || 16), k = 1 - Math.exp(-dt / 100), idle = t - lastPointer > POINTER_HOLD_MS;
    prev = t;
    if (idle && t > nextGlance) {
      tx = (Math.random() - 0.5) * 7;
      ty = (Math.random() - 0.5) * 5;
      nextGlance = t + 1800 + Math.random() * 2400;
    }
    let gx = tx, gy = ty;
    if (idle && expression === 'thinking') { gx = 3; gy = -3; }
    if (idle && expression === 'listening') { gx = 0; gy = 0; }
    x += (gx - x) * k;
    y += (gy - y) * k;
    let close = 1;
    if (t > blinkAt) {
      const d = t - blinkAt;
      if (d < BLINK_MS) close = 1 - 0.94 * Math.sin((Math.PI * d) / BLINK_MS);
      else blinkAt = t + 2200 + Math.random() * 4200;
    }
    tilt += ((expression === 'thinking' ? -4 : expression === 'listening' ? 2 : x * 0.65) - tilt) * k;
    openness += (OPENNESS[expression] - openness) * k;
    spark += ((expression === 'celebration' ? 1 : 0) - spark) * k;
    write(x, y, close * openness, tilt, spark * (0.85 + 0.15 * Math.sin(t / 180)));
    frame = requestAnimationFrame(step);
  }

  const shouldRun = () => !destroyed && active && onScreen && !document.hidden && !reduced.matches && !root.classList.contains('quiet');
  function sync() {
    if (shouldRun()) {
      if (!frame) { prev = performance.now(); frame = requestAnimationFrame(step); }
      return;
    }
    cancelAnimationFrame(frame);
    frame = 0;
    if (!destroyed) drawStatic();
  }

  function onPointer(e) {
    if (!frame) return;
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    const clamp = (v) => Math.max(-GAZE_LIMIT, Math.min(GAZE_LIMIT, v * 9));
    tx = clamp((e.clientX - r.left - r.width / 2) / r.width);
    ty = clamp((e.clientY - r.top - r.height / 2) / r.height);
    lastPointer = performance.now();
  }
  const onCancel = () => { lastPointer = -1e9; tx = ty = 0; };

  const off = new AbortController(), listen = { passive: true, signal: off.signal };
  addEventListener('pointermove', onPointer, listen);
  addEventListener('pointerdown', onPointer, listen);
  addEventListener('pointercancel', onCancel, listen);
  document.addEventListener('visibilitychange', sync, listen);
  reduced.addEventListener('change', sync, listen);
  const seen = new IntersectionObserver((entries) => { onScreen = entries[entries.length - 1].isIntersecting; sync(); });
  const quiet = new MutationObserver(sync);

  function show() {
    if (destroyed) return;
    host.append(svg);
    host.classList.add('rendered');
    seen.observe(svg);
    quiet.observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  // Swap only once the gem is ready, so the still image never blinks out.
  const gem = new Image();
  gem.src = GEM;
  gem.decode().then(show, () => {});

  return {
    setExpression(e) { expression = e; if (!frame) drawStatic(); },
    setActive(a) { active = a; sync(); },
    destroy() {
      destroyed = true;
      sync();
      off.abort();
      seen.disconnect();
      quiet.disconnect();
      svg.remove();
      host.classList.remove('rendered');
    },
  };
}

/** Player interface used by companion.js: poses are greeting, pointing, listening, celebration. */
const POSES = ['idle', 'thinking', 'listening', 'celebration'];
export function attach(host, status) {
  const idris = mountIdris(host);
  status('live');
  return { play: (pose) => idris.setExpression(POSES[pose]), active: idris.setActive, destroy: idris.destroy };
}

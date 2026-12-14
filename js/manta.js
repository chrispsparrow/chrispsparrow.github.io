/* ============================================================
   MANTA: page code
   Fills in every [data-manta] spot on the page from js/manta-data.js. It holds
   no Manta facts of its own, so new specs, text or images only need changes in
   the data file and the image folder.

   Spots it knows (all optional, so one file serves both pages):
     card-bullets       home page card list
     project-heading, project-text, system, status   the project overview
     board-title, board-subtitle, board-overview      the board section intro
     board-3d           the ground station page's 3D board: its orbit, view
                        buttons, parts switch and caption
     layout             the layout pictures: Layers and Nets side by side,
                        each stepping through its views
     parts              the grouped parts list
   ============================================================ */
import { MANTA, siteUrl } from './manta-data.js?v=23';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids) if (k) n.append(k);
  return n;
}
const spots = (name) => document.querySelectorAll(`[data-manta="${name}"]`);
let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

/* Plain text, with hyphenated names (RS-485, USB-C, E22-900M30S) kept on
   one line, so a line never breaks at their hyphen */
function keepNames(text) {
  const out = [];
  const re = /[A-Za-z0-9.]+(?:-[A-Za-z0-9.]+)+/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(document.createTextNode(text.slice(last, m.index)));
    out.push(el('span', { class: 'gs-nowrap', text: m[0] }));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(document.createTextNode(text.slice(last)));
  return out;
}

/* Text with links written [like this](path/from/site/root) */
function rich(text) {
  const out = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(...keepNames(text.slice(last, m.index)));
    out.push(el('a', { class: 'gs-link', href: siteUrl(m[2]), text: m[1] }));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(...keepNames(text.slice(last)));
  return out;
}
const paras = (list, cls) => list.map((t) => el('p', { class: cls }, ...rich(t)));

/* ── Text ─────────────────────────────────────────────────── */
spots('card-bullets').forEach((ul) => {
  ul.replaceChildren(...MANTA.homeCard.bullets.map((t) => el('li', { text: t })));
});
spots('project-heading').forEach((n) => { n.textContent = MANTA.project.heading; });
spots('project-text').forEach((n) => { n.replaceChildren(...paras(MANTA.project.text)); });
spots('status').forEach((n) => {
  const s = MANTA.project.status;
  n.replaceChildren(
    el('span', { class: 'gs-status-label' }, el('span', { class: 'soon-dot', 'aria-hidden': 'true' }), document.createTextNode(s.label)),
    el('span', { class: 'gs-status-text' }, ...keepNames(s.text)));
  if (s.placeholder) n.dataset.placeholder = 'true';
});
spots('board-title').forEach((n) => { n.textContent = MANTA.board.title; });
spots('board-subtitle').forEach((n) => { n.textContent = MANTA.board.subtitle; });
spots('board-overview').forEach((n) => { n.replaceChildren(...paras(MANTA.board.overview)); });
spots('parts-heading').forEach((n) => { n.textContent = MANTA.parts.heading; });

/* ── System diagram ───────────────────────────────────────────
   Plain HTML boxes and CSS arrows, so the text is real text at real sizes on
   every screen. css/ground-station.css places the pieces top to bottom: the
   rocket, then Manta, then the laptop and Remora side by side. The DOM order
   reads as sentences for screen readers. */
spots('system').forEach((fig) => {
  const { nodes, links, label } = MANTA.project.system;
  const node = (key) => {
    const d = nodes[key];
    return el('div', { class: `sys-node sys-node--${key}` + (d.kind ? ` sys-node--${d.kind}` : '') },
      el('p', { class: 'sys-title', text: d.title }),
      el('p', { class: 'sys-text' }, ...rich(d.text)));
  };
  const link = (key, from, to) => el('div', { class: `sys-link sys-link--${key}` },
    el('span', { class: 'sys-label' },
      el('span', { class: 'sr-only', text: `${nodes[from].title} to ${nodes[to].title} over ` }),
      document.createTextNode(links[key])),
    el('span', { class: 'sys-arrow', 'aria-hidden': 'true' }));
  fig.setAttribute('aria-label', label);
  fig.replaceChildren(el('div', { class: 'sys' },
    node('rocket'), link('rocketManta', 'rocket', 'manta'), node('manta'),
    link('mantaLaptop', 'manta', 'laptop'), node('laptop'),
    link('mantaRemora', 'manta', 'remora'), node('remora')));
});

/* ── 3D board (ground station page) ─────────────────────────────
   The Electronics view's viewer flies an orbit instead of a plain spin: the
   camera circles the board and swings down under it and back up, so every
   side shows, the back included. The buttons under it stop it on a fixed
   view (Top, Angled, Back) or start the orbit again from wherever the board
   is, and a switch fades every part away (Bare board). Dragging the board,
   or a sideways two-finger swipe on a trackpad, turns it and stops the orbit
   where it is, and so does a zoom or picking Orbit while it runs. Those stop
   it until Orbit is picked. A fixed view only holds for 10 seconds
   (resumeAfter), then the orbit starts again by itself, and it also starts
   at once when the visitor comes back to Electronics from System. The orbit only runs
   while the board is on screen and the tab is showing, and never starts by
   itself when the visitor asks for reduced motion. The orbit, views, captions and the
   board's own materials all come from MANTA.model.page. The model, its
   lighting and the zoom limits are set in js/board-viewers.js. */
function build3d(fig, cfg) {
  const mv = fig.querySelector('model-viewer');
  if (!mv) return;
  const o = cfg.orbit;
  const DEG = Math.PI / 180;
  const mid = (o.phiTop + o.phiBottom) / 2;
  const amp = (o.phiBottom - o.phiTop) / 2;
  const phiAt = (t) => mid - amp * Math.cos((2 * Math.PI * t) / o.period);
  /* Point the camera: an orbit in degrees and %, and the look-at point lifted
     for that angle (see lift in the data file) */
  const aim = (theta, phi, radius) => {
    mv.setAttribute('camera-orbit', `${theta.toFixed(2)}deg ${phi.toFixed(2)}deg ${radius}%`);
    mv.setAttribute('camera-target', `auto ${(-cfg.lift * Math.cos(phi * DEG)).toFixed(4)}m auto`);
  };
  mv.setAttribute('field-of-view', cfg.fieldOfView);
  aim(o.theta, o.phiTop, o.radius);          // the poster shows this same first frame

  /* Buttons and caption, under the box */
  const viewBtns = new Map();
  const viewRow = el('div', { class: 'gs-seg', role: 'group', 'aria-label': cfg.viewsLabel });
  cfg.views.forEach((v) => {
    const b = el('button', { type: 'button', class: 'gs-seg-btn', 'aria-pressed': 'false', text: v.label });
    b.addEventListener('click', () => pick(v.id));
    viewBtns.set(v.id, b);
    viewRow.append(b);
  });
  const partBtns = { on: null, off: null };
  const partRow = el('div', { class: 'gs-seg', role: 'group', 'aria-label': cfg.partsLabel });
  ['on', 'off'].forEach((k) => {
    const b = el('button', { type: 'button', class: 'gs-seg-btn', 'aria-pressed': 'false', text: cfg.parts[k] });
    b.addEventListener('click', () => setParts(k === 'on'));
    partBtns[k] = b;
    partRow.append(b);
  });
  const caption = el('figcaption', { class: 'm3d-caption', 'aria-live': 'polite' });
  fig.append(el('div', { class: 'm3d-controls' }, viewRow, partRow), caption);

  /* mode: 'orbit', a fixed view's id, or 'free' (dragged, nothing picked) */
  let mode = REDUCED ? 'free' : 'orbit';
  let t = 0, theta = o.theta, raf = 0, last = 0;
  let loaded = false, onScreen = false, held = false;
  const running = () => mode === 'orbit' && loaded && onScreen && !held && !document.hidden;

  function refresh() {
    viewBtns.forEach((b, id) => b.setAttribute('aria-pressed', String(id === mode)));
    partBtns.on.setAttribute('aria-pressed', String(partsOn));
    partBtns.off.setAttribute('aria-pressed', String(!partsOn));
    const v = cfg.views.find((x) => x.id === mode);
    // A fixed view's caption says the orbit comes back (never under reduced motion)
    caption.textContent = !v ? cfg.freeCaption
      : v.camera && !REDUCED ? `${v.caption} ${cfg.resumeNote.replace('{s}', cfg.resumeAfter)}` : v.caption;
  }

  function tick(now) {
    raf = 0;
    if (!running()) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    t += dt;
    theta += o.speed * dt;
    aim(theta, phiAt(t), o.radius);
    raf = requestAnimationFrame(tick);
  }
  /* Start or stop the loop to match the state */
  function update() {
    if (running()) {
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  /* The orbit picks up where the board is: the same turn, and the moment of
     the swing at the same height, on its way down. The distance and the
     look-at point glide back to the orbit's own. quiet: it starts by itself,
     so the caption changes without a screen reader reading it out. */
  function resume(quiet) {
    if (loaded) {
      const c = mv.getCameraOrbit();
      const phi = Math.min(o.phiBottom, Math.max(o.phiTop, c.phi / DEG));
      theta = c.theta / DEG;
      t = (o.period / (2 * Math.PI)) * Math.acos(Math.min(1, Math.max(-1, (mid - phi) / amp)));
    }
    mv.setAttribute('field-of-view', cfg.fieldOfView);
    mode = 'orbit';
    zAt = -1e9;
    if (mPerPct) zoomButtons(null);
    wake();
    update();
    if (quiet) caption.setAttribute('aria-live', 'off');
    refresh();
    if (quiet) setTimeout(() => caption.setAttribute('aria-live', 'polite'), 200);
  }

  function pick(id) {
    const v = cfg.views.find((x) => x.id === id);
    if (!v.camera && mode !== 'orbit') { resume(); return; }
    mv.setAttribute('field-of-view', cfg.fieldOfView);
    if (!v.camera) {
      /* Orbit again while it runs: stop where it is, until Orbit is picked */
      mode = 'free';
    } else {
      mode = id;
      aim(v.camera.theta, v.camera.phi, v.camera.radius);
      if (REDUCED && loaded) mv.jumpCameraToGoal();
      zAt = -1e9;
      if (mPerPct) zoomButtons(null);
    }
    wake();
    update();
    refresh();
  }

  /* Starts again by itself: a fixed view (Top, Angled, Back) goes back to
     the orbit resumeAfter seconds after the last click on the board or its
     buttons. wake() starts the wait over. It waits while a finger or the
     mouse button is down, while the mouse is over the board, and while the
     keyboard is on the board or its zoom buttons, so the board doesn't turn
     away while someone is looking closely. A drag, swipe, zoom or arrow key
     ('free') stops it until Orbit is picked. */
  let idleTimer = 0, hovering = false;
  const fixedView = () => cfg.views.some((v) => v.id === mode && v.camera);
  const busy = () => held || hovering || mv.parentElement.contains(document.activeElement);
  function wake() {
    clearTimeout(idleTimer);
    idleTimer = 0;
    if (REDUCED || !fixedView()) return;
    idleTimer = setTimeout(() => {
      idleTimer = 0;
      if (busy()) wake();
      else if (fixedView()) resume(true);
    }, cfg.resumeAfter * 1000);
  }

  /* A drag, a pinch or the arrow keys stop the orbit where it is. While a
     finger or the mouse is down the loop waits, so it never fights the drag.
     The choice waits for the pointer to come up: a pointer that moved more
     than 4px was a drag, and a tap lets the orbit carry on. On a phone a
     swipe up or down scrolls the page instead (touch-action pan-y), and the
     browser cancels the pointer, so that never stops it either.
     model-viewer calls even a plain click a move of the camera, so its own
     camera-change only counts for the keyboard. */
  let downAt = null, dragged = false, keyAt = -1e9;
  const stop = () => {
    if (mode !== 'free') { mode = 'free'; refresh(); }
    wake();
    update();
  };
  mv.addEventListener('pointerdown', (e) => {
    held = true;
    dragged = false;
    downAt = [e.clientX, e.clientY];
    update();
  });
  window.addEventListener('pointermove', (e) => {
    if (held && downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) dragged = true;
  });
  window.addEventListener('pointerup', () => {
    if (!held) return;
    held = false;
    if (dragged) stop(); else { wake(); update(); }
  });
  window.addEventListener('pointercancel', () => {
    if (!held) return;
    held = false;
    dragged = false;
    update();
  });
  mv.addEventListener('keydown', (e) => {
    if (/^(Arrow|Page)/.test(e.key)) keyAt = performance.now();
    wake();
  });
  mv.addEventListener('camera-change', (e) => {
    light();
    if (e.detail && e.detail.source === 'user-interaction') {
      if (mPerPct) zoomButtons(mv.getCameraOrbit().radius);   // model-viewer's own pinch or Page keys
      if (!held && performance.now() - keyAt < 500) stop();
    }
  });

  /* Brighter from below (see underside in the data file) */
  let baseExposure = null;
  function light() {
    if (baseExposure == null) return;
    const u = cfg.underside;
    const k = Math.min(1, Math.max(0, (mv.getCameraOrbit().phi / DEG - u.from) / (u.to - u.from)));
    const e = baseExposure + (u.exposure - baseExposure) * k * k * (3 - 2 * k);
    mv.setAttribute('exposure', e.toFixed(3));
  }

  /* Bare board: every material that isn't the board's own fades out. Each
     one is switched to blending only while it fades or is hidden, and gets
     its own settings back once it is fully showing again. */
  const BOARD = new Set(cfg.boardMaterials);
  const saved = new Map();
  let partsOn = true, alpha = 1, fadeRaf = 0;
  const partMats = () => (mv.model ? mv.model.materials.filter((m) => !BOARD.has(m.name)) : []);
  function paint(a) {
    alpha = a;
    for (const m of partMats()) {
      if (!saved.has(m)) saved.set(m, { mode: m.getAlphaMode(), color: [...m.pbrMetallicRoughness.baseColorFactor] });
      const s = saved.get(m);
      if (a >= 1) {
        m.setAlphaMode(s.mode);
        m.pbrMetallicRoughness.setBaseColorFactor(s.color);
      } else {
        if (m.getAlphaMode() !== 'BLEND') m.setAlphaMode('BLEND');
        m.pbrMetallicRoughness.setBaseColorFactor([s.color[0], s.color[1], s.color[2], s.color[3] * a]);
      }
    }
  }
  function setParts(on) {
    partsOn = on;
    wake();
    refresh();
    if (!loaded) return;                     // applied when the model loads
    cancelAnimationFrame(fadeRaf);
    const to = on ? 1 : 0;
    if (REDUCED) { paint(to); return; }
    const from = alpha, start = performance.now(), dur = 350;
    const step = (now) => {
      const k = Math.min(1, (now - start) / dur);
      paint(from + (to - from) * k);
      if (k < 1) fadeRaf = requestAnimationFrame(step);
    };
    fadeRaf = requestAnimationFrame(step);
  }

  /* Zoom. A trackpad pinch (the browser sends it as the wheel with Ctrl
     held), Ctrl and the mouse wheel, Safari's own pinch, and the two buttons
     in the box's corner all zoom the board. A pinch or Ctrl and the wheel
     zooms in toward the point under the pointer, like a map, and zooming
     back out drifts back to the middle. Only the distance changes, between
     the zoom limits in the data file. The wheel alone still scrolls the page
     (js/main.js keeps it away from model-viewer), and over the board a short
     hint says how to zoom. On a touch screen model-viewer's own pinch works
     as before. A zoom stops the orbit like a drag, until Orbit is picked. */
  const z = cfg.zoom;
  const frame = mv.parentElement;
  // The wait for a fixed view holds while the mouse is over the board (see
  // wake), and starts over when it or the keyboard leaves
  frame.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') hovering = true; });
  frame.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { hovering = false; wake(); } });
  frame.addEventListener('focusout', (e) => { if (!frame.contains(e.relatedTarget)) wake(); });
  const pctOf = (orbit) => parseFloat(String(orbit).trim().split(/\s+/)[2]);
  let mPerPct = 0;                  // meters per % of model-viewer's own distance (measured on load)
  let zr = 0, zt = null, zAt = -1e9;   // where the zoom is heading: distance and look-at point
  // Unavailable until the model has loaded
  const zoomIn = el('button', { type: 'button', class: 'm3d-zoom-btn m3d-zoom-in', 'aria-label': z.in, title: z.in, 'aria-disabled': 'true' });
  const zoomOut = el('button', { type: 'button', class: 'm3d-zoom-btn m3d-zoom-out', 'aria-label': z.out, title: z.out, 'aria-disabled': 'true' });
  const hint = el('div', { class: 'm3d-hint', 'aria-hidden': 'true', text: z.hint });
  frame.append(el('div', { class: 'm3d-zoom', role: 'group', 'aria-label': z.label }, zoomIn, zoomOut), hint);
  // model-viewer never brings the camera inside a ball around the whole
  // model, so the closest zoom is that ball's radius if it is farther
  const limits = () => {
    const d = mv.getDimensions();
    return [Math.max(pctOf(cfg.minOrbit) * mPerPct, (Math.hypot(d.x, d.y, d.z) / 2) * 1.01), pctOf(cfg.maxOrbit) * mPerPct];
  };
  function zoomButtons(r) {
    const [lo, hi] = limits();
    zoomIn.setAttribute('aria-disabled', String(r != null && r <= lo * 1.001));
    zoomOut.setAttribute('aria-disabled', String(r != null && r >= hi * 0.999));
  }
  function zoomBy(f, x, y) {
    if (!loaded || !mPerPct) return;
    const c = mv.getCameraOrbit();
    const now = performance.now();
    if (now - zAt > 300) {                 // a new zoom starts from where the camera is
      zr = c.radius;
      const t = mv.getCameraTarget();
      zt = { x: t.x, y: t.y, z: t.z };
    }
    zAt = now;
    const [lo, hi] = limits();
    const r = Math.min(hi, Math.max(lo, zr * f));
    if (Math.abs(r - zr) > 1e-7) {
      const box = mv.getBoundingBoxCenter();
      const home = { x: box.x, y: -cfg.lift * Math.cos(c.phi), z: box.z };
      const rHome = cfg.orbit.radius * mPerPct;
      if (r < zr && x != null) {
        // in toward the point under the pointer: it stays under the pointer
        const hit = mv.positionAndNormalFromPoint(x, y);
        if (hit) {
          const s = r / zr, p = hit.position;
          zt = { x: p.x + (zt.x - p.x) * s, y: p.y + (zt.y - p.y) * s, z: p.z + (zt.z - p.z) * s };
        }
      } else if (r > zr) {
        // out: back toward the middle, all the way by the orbit's distance
        const k = zr >= rHome ? 1 : Math.min(1, (r - zr) / (rHome - zr));
        zt = { x: zt.x + (home.x - zt.x) * k, y: zt.y + (home.y - zt.y) * k, z: zt.z + (home.z - zt.z) * k };
      }
      zr = r;
      stop();
      mv.setAttribute('camera-orbit', `${c.theta}rad ${c.phi}rad ${zr}m`);
      mv.setAttribute('camera-target', `${zt.x}m ${zt.y}m ${zt.z}m`);
      if (REDUCED) mv.jumpCameraToGoal();
    } else {
      wake();
    }
    zoomButtons(zr);
  }
  zoomIn.addEventListener('click', () => { if (zoomIn.getAttribute('aria-disabled') !== 'true') zoomBy(1 / z.button); });
  zoomOut.addEventListener('click', () => { if (zoomOut.getAttribute('aria-disabled') !== 'true') zoomBy(z.button); });
  /* A sideways two-finger swipe on a trackpad turns the board, the same
     way round as a drag (fingers to the left turn it like a drag to the
     left). It doesn't switch views here, the same as a swipe on a touch
     screen, and up and down still scroll the page. */
  let tt = 0, tAt = -1e9;
  function turnBy(deg) {
    if (!loaded) return;
    const c = mv.getCameraOrbit();
    const now = performance.now();
    if (now - tAt > 300) tt = c.theta;     // a new swipe starts from where the board is
    tAt = now;
    tt += deg * DEG;
    stop();
    mv.setAttribute('camera-orbit', `${tt}rad ${c.phi}rad ${c.radius}m`);
    if (REDUCED) mv.jumpCameraToGoal();
  }
  /* A gesture is a run of wheel events with no gap over 250 ms. Its start
     decides what it is: a swipe if it leans clearly sideways (more than
     twice as far sideways as up or down), so a scroll that wobbles sideways
     never turns the board. Browsers only let a page take over a trackpad
     gesture from its first event, so the decision can't wait. The gap is
     measured by when the events happened (timeStamp), so a gesture that
     waited in line while the page was busy stays one gesture. */
  let gAt = -1e9, gKind = '';
  let hintAt = -1e9, hintTimer = 0;
  frame.addEventListener('wheel', (e) => {
    const now = e.timeStamp || performance.now();
    if (now - gAt > 250) gKind = '';
    gAt = now;
    if (!gKind && (e.deltaX || e.deltaY)) gKind = !e.ctrlKey && Math.abs(e.deltaX) > 2 * Math.abs(e.deltaY) ? 'swipe' : 'other';
    if (gKind === 'swipe' && !e.ctrlKey) {
      e.preventDefault();
      turnBy(e.deltaX * (e.deltaMode === 1 ? 18 : 1) * cfg.swipeTurn);
      return;
    }
    if (!e.ctrlKey) {
      // The page scrolls. Say how to zoom, now and then.
      if (loaded && performance.now() - hintAt > z.hintEvery * 1000) {
        hintAt = performance.now();
        hint.classList.add('is-on');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => hint.classList.remove('is-on'), 1800);
      }
      return;
    }
    e.preventDefault();                    // not the browser's own page zoom
    const d = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1);
    // A pinch comes as a run of small steps (the browser sends 100 times the
    // log of its scale), and those zoom by exactly that much. Anything as big
    // as one notch's worth is a mouse wheel: about 100 a notch at 100% page
    // zoom, 91 at 110%, other amounts in other browsers. Each notch zooms by
    // z.notch, up to 3 notches in one event.
    const cap = 100 * Math.log(z.notch);
    zoomBy(Math.abs(d) < cap ? Math.exp(d / 100)
      : Math.pow(z.notch, Math.sign(d) * Math.min(3, Math.max(1, Math.round(Math.abs(d) / 100)))), e.clientX, e.clientY);
  }, { passive: false, capture: true });      // before main.js stops it on the viewer
  // Safari on a Mac pinches with its own gesture events (not on touch
  // screens, where model-viewer's pinch already works)
  let gScale = 1, lastPointer = '';
  mv.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; });
  frame.addEventListener('gesturestart', (e) => { if (lastPointer === 'touch') return; e.preventDefault(); gScale = 1; });
  frame.addEventListener('gesturechange', (e) => {
    if (lastPointer === 'touch') return;
    e.preventDefault();
    zoomBy(gScale / e.scale, e.clientX, e.clientY);
    gScale = e.scale;
  });

  mv.addEventListener('load', () => {
    loaded = true;
    mPerPct = mv.getCameraOrbit().radius / pctOf(mv.getAttribute('camera-orbit'));
    zoomButtons(null);
    baseExposure = parseFloat(mv.getAttribute('exposure')) || 1;
    if (!partsOn) paint(0);
    light();
    update();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      update();
    }).observe(mv);
  } else {
    onScreen = true;
  }
  document.addEventListener('visibilitychange', update);

  /* Back to Electronics from System: the orbit starts again at once */
  const panel = fig.closest('.gs-panel');
  if (panel && 'MutationObserver' in window) {
    let active = panel.classList.contains('is-active');
    new MutationObserver(() => {
      const now = panel.classList.contains('is-active');
      if (now && !active && !REDUCED && mode !== 'orbit') resume(true);
      active = now;
    }).observe(panel, { attributes: true, attributeFilter: ['class'] });
  }
  refresh();
}
spots('board-3d').forEach((fig) => build3d(fig, MANTA.model.page));

/* ── Layout pictures ──────────────────────────────────────────
   Two boxes side by side (one above the other on narrow screens): Layers
   and Nets. Each is a picture on navy with a Pause or Play button on it,
   the views as buttons under it, a Colors switch if any of its views comes
   in more than one, and a caption.

   Each box steps through its views on a shared beat while it is on screen
   and the tab is showing, once its pictures for the current colors have
   loaded. Picking a view stops that box only, and Play starts it again from
   the next view. A box also waits while the mouse is over it, or while the
   keyboard is on one of its view or color buttons, so a picture and its
   caption can be read. Pressing Play clears that wait, so Play always
   starts it at once. Under reduced motion nothing starts by itself. A new
   picture loads into the hidden one of two stacked <img>s and fades in over
   the old one once it is decoded, while the old one stays fully shown under
   it, so the box never goes blank or dims and nothing moves. The caption
   fades out and in with it.

   The caption area holds every caption the box can show, invisible, in the
   same spot, so it is always as tall as the longest one and the page below
   never jumps as the views change. The caption is a live region only while
   the box is stopped, so a screen reader isn't told about a new view every
   second. */
function buildLayout(root, cfg) {
  const SIZES = '(max-width: 900px) calc(100vw - 2.5rem), (max-width: 1340px) calc(50vw - 3.5rem), 620px';
  const boxes = [];

  const head = el('div', { class: 'lay-head' },
    el('h3', { class: 'gs-sub-title', text: cfg.heading }),
    cfg.intro ? el('p', { class: 'gs-sub-intro', text: cfg.intro }) : null);
  const row = el('div', { class: 'lay-row' });
  root.classList.add('lay');
  root.replaceChildren(head, row);

  cfg.boxes.forEach((src) => {
    const box = { ...src, views: src.views.filter((v) => !v.hidden) };
    const titleId = nextId('lay-title');
    const variantIds = box.variants.map((v) => v.id);
    const hasSwitch = box.views.some((v) => variantIds.filter((id) => v.images[id]).length > 1);
    let viewId = box.views.some((v) => v.id === box.defaultView) ? box.defaultView : box.views[0].id;
    let wanted = box.defaultVariant;
    let cycling = !REDUCED;
    let onScreen = false, ready = false, loadedKey = '', seq = 0;
    let hovered = false, keyed = false, quietUntil = 0;
    let prevTimer = 0, capTimer = 0, fadeUntil = 0;
    const FADE_MS = 550;      // .lay-img's fade in css/ground-station.css

    const fileUrl = (key, w) => siteUrl(`${box.folder}${key}-${w}.webp${box.versions?.[key] ? `?v=${box.versions[key]}` : ''}`);
    const srcset = (key) => box.widths.map((w) => `${fileUrl(key, w)} ${w}w`).join(', ');
    const findView = (id) => box.views.find((v) => v.id === id);
    const variantOf = (view) => (view.images[wanted] ? wanted : variantIds.find((id) => view.images[id]));
    const keyOf = (view) => view.images[variantOf(view)];
    const captionOf = (view) => view.caption + (view.images[wanted] || !box.oneVariantNote ? '' : ' ' + box.oneVariantNote);

    /* Picture, with the Pause or Play button in its corner */
    const stage = el('div', { class: 'lay-stage' });
    stage.style.aspectRatio = `${box.size[0]} / ${box.size[1]}`;
    stage.style.background = cfg.background;
    const imgs = [0, 1].map(() => el('img', { class: 'lay-img', decoding: 'async', alt: '', width: box.size[0], height: box.size[1] }));
    const toggleText = el('span', { class: 'lay-toggle-text' });
    const toggleHidden = el('span', { class: 'sr-only', text: ' ' + cfg.hiddenAfter.replace('{box}', box.label) });
    const toggle = el('button', { type: 'button', class: 'lay-toggle' },
      el('span', { class: 'lay-toggle-icon', 'aria-hidden': 'true' }), toggleText, toggleHidden);
    stage.append(...imgs, toggle);

    /* Views and colors */
    const viewBtns = new Map();
    const viewRow = el('div', { class: 'lay-views', role: 'group', 'aria-labelledby': titleId });
    box.views.forEach((v) => {
      const b = el('button', { type: 'button', class: 'lay-chip', 'aria-pressed': 'false', text: v.label });
      b.addEventListener('click', () => { cycling = false; show(v.id); });
      b.addEventListener('pointerenter', () => preload(keyOf(v)));
      viewBtns.set(v.id, b);
      viewRow.append(b);
    });
    const colorBtns = new Map();
    let colorRow = null;
    if (hasSwitch) {
      const labelId = nextId('lay-colors');
      colorRow = el('div', { class: 'lay-colors', role: 'group', 'aria-labelledby': labelId },
        el('span', { class: 'lay-colors-label', id: labelId, text: box.variantLabel }));
      const seg = el('div', { class: 'gs-seg' });
      box.variants.forEach((v) => {
        const b = el('button', { type: 'button', class: 'gs-seg-btn', 'aria-pressed': 'false', text: v.label });
        b.addEventListener('click', () => {
          wanted = v.id;
          ready = false;
          show(viewId);
          if (cycling) warm();
        });
        colorBtns.set(v.id, b);
        seg.append(b);
      });
      colorRow.append(seg);
    }

    /* Caption: the one showing, and every other one hidden in the same spot */
    const caption = el('p', { class: 'lay-cap-text' });
    const sizers = [];
    box.views.forEach((v) => {
      sizers.push(v.caption);
      if (box.oneVariantNote && Object.keys(v.images).length < variantIds.length) sizers.push(v.caption + ' ' + box.oneVariantNote);
    });
    const capWrap = el('div', { class: 'lay-cap' }, caption,
      ...sizers.map((t) => el('p', { class: 'lay-cap-size', 'aria-hidden': 'true' }, ...keepNames(t))));

    row.append(el('div', { class: 'lay-box', role: 'group', 'aria-labelledby': titleId },
      el('h4', { class: 'lay-title', id: titleId, text: box.label }),
      stage, viewRow, colorRow, capWrap));

    function preload(key) {
      if (!key) return null;
      const i = new Image();
      i.sizes = SIZES;
      i.srcset = srcset(key);
      return i;
    }
    /* Fetch every picture the cycle shows in the current colors, then let
       the box start stepping */
    function warm() {
      const key = box.views.map(keyOf).join('|');
      if (key === loadedKey) { ready = true; return; }
      const imgsNow = box.views.map((v) => preload(keyOf(v)));
      Promise.all(imgsNow.map((i) => i.decode().catch(() => {}))).then(() => {
        if (box.views.map(keyOf).join('|') !== key) return;     // colors changed meanwhile
        loadedKey = key;
        ready = true;
      });
    }

    function refresh() {
      const view = findView(viewId);
      viewBtns.forEach((b, id) => b.setAttribute('aria-pressed', String(id === viewId)));
      colorBtns.forEach((b, id) => b.setAttribute('aria-pressed', String(id === wanted)));
      setCaption(captionOf(view));
      caption.setAttribute('aria-live', cycling ? 'off' : 'polite');
      toggleText.textContent = cycling ? cfg.pause : cfg.play;
      toggle.classList.toggle('is-paused', !cycling);
    }

    /* A new caption fades the old one out, then fades in (CSS .is-out) */
    function setCaption(text) {
      if (caption.dataset.text === text) return;
      const first = caption.dataset.text == null;
      caption.dataset.text = text;
      clearTimeout(capTimer);
      if (first || REDUCED) { caption.classList.remove('is-out'); caption.replaceChildren(...keepNames(text)); return; }
      caption.classList.add('is-out');
      capTimer = setTimeout(() => {
        caption.replaceChildren(...keepNames(caption.dataset.text));
        caption.classList.remove('is-out');
      }, 180);
    }

    async function show(id) {
      viewId = id;
      refresh();
      const view = findView(id);
      const key = keyOf(view);
      const token = ++seq;
      // A fade still running finishes first (both pictures are showing until
      // it does), so a click in the middle of one never makes a picture jump.
      // Only the last of a quick run of clicks is shown.
      const wait = fadeUntil - performance.now();
      if (wait > 0) {
        await new Promise((r) => setTimeout(r, wait));
        if (token !== seq) return;
      }
      const cur = imgs.find((i) => i.classList.contains('is-on')) || imgs[1];
      const next = imgs.find((i) => i !== cur);
      if (cur.dataset.key === key) { cur.alt = view.alt; return; }
      // The old picture under the last fade is hidden by now. Let it go
      // before it gets the new picture.
      if (next.classList.contains('is-prev')) { clearTimeout(prevTimer); next.classList.remove('is-prev'); }
      stage.setAttribute('aria-busy', 'true');
      next.dataset.key = key;
      next.sizes = SIZES;
      next.srcset = srcset(key);
      next.src = fileUrl(key, box.widths.at(-1));
      next.alt = view.alt;
      try { await next.decode(); } catch (e) { /* show it anyway */ }
      if (token !== seq) return;      // a newer step or click won
      // The old picture stays fully shown under the new one while it fades
      // in from nothing, and is let go once the fade is over
      clearTimeout(prevTimer);
      next.style.transition = 'none';
      next.classList.remove('is-on', 'is-prev');
      void next.offsetWidth;          // start the fade from opacity 0
      next.style.transition = '';
      cur.classList.add('is-prev');
      cur.classList.remove('is-on');
      next.classList.add('is-on');
      next.removeAttribute('aria-hidden');
      cur.setAttribute('aria-hidden', 'true');
      cur.alt = '';
      prevTimer = setTimeout(() => cur.classList.remove('is-prev'), REDUCED ? 0 : FADE_MS + 50);
      fadeUntil = performance.now() + (REDUCED ? 0 : FADE_MS + 60);
      stage.setAttribute('aria-busy', 'false');
    }

    toggle.addEventListener('click', () => {
      cycling = !cycling;
      // Play shows the next view at once, so skip a beat that comes too
      // soon after it, or two views would flash by
      if (cycling) { hovered = false; keyed = false; warm(); step(); quietUntil = performance.now() + cfg.every * 0.6; }
      refresh();
    });

    function step() {
      const i = box.views.findIndex((v) => v.id === viewId);
      show(box.views[(i + 1) % box.views.length].id);
    }

    /* First picture: lazy, like any image below the fold */
    const v0 = findView(viewId);
    const k0 = keyOf(v0);
    imgs[0].loading = 'lazy';         // set before the source, so the browser never starts it early
    Object.assign(imgs[0], { sizes: SIZES, srcset: srcset(k0), src: fileUrl(k0, box.widths.at(-1)), alt: v0.alt });
    imgs[0].dataset.key = k0;
    imgs[0].classList.add('is-on');
    imgs[1].setAttribute('aria-hidden', 'true');
    refresh();

    /* Wait while the mouse is over the box (a real mouse, not a tap) or the
       keyboard is on a view or color button. The Pause and Play button
       itself doesn't count, so Play always works. */
    const boxEl = stage.parentElement;
    boxEl.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovered = true; });
    boxEl.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hovered = false; });
    boxEl.addEventListener('focusin', (e) => { keyed = e.target !== toggle && e.target.matches(':focus-visible'); });
    boxEl.addEventListener('focusout', (e) => { if (!boxEl.contains(e.relatedTarget)) keyed = false; });

    boxes.push({
      el: stage,
      tick() { if (cycling && ready && onScreen && !hovered && !keyed && performance.now() >= quietUntil) step(); },
      seen(on) {
        onScreen = on;
        if (on && !ready && cycling) warm();
      },
    });
  });

  /* One beat for both boxes, only while the page is showing */
  let timer = 0;
  const beat = () => {
    const want = !document.hidden;
    if (want && !timer) timer = setInterval(() => boxes.forEach((b) => b.tick()), cfg.every);
    if (!want && timer) { clearInterval(timer); timer = 0; }
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => boxes.find((b) => b.el === e.target)?.seen(e.isIntersecting));
    }, { rootMargin: '0px 0px 200px 0px' });
    boxes.forEach((b) => io.observe(b.el));
  } else {
    boxes.forEach((b) => b.seen(true));
  }
  document.addEventListener('visibilitychange', beat);
  beat();
}
spots('layout').forEach((n) => buildLayout(n, MANTA.layout));

/* ── Parts list ───────────────────────────────────────────────
   One table per group. On phones the rows stack (part and count on one line,
   what it does under it) and every group after the first folds away behind a
   "Show all parts" button. On wider screens the button is hidden and every
   group shows. */
spots('parts').forEach((n) => {
  const p = MANTA.parts;
  const moreIds = [];
  const groups = p.groups.map((g, gi) => {
    const id = nextId('parts-group');
    if (gi > 0) moreIds.push(id);
    const titleId = nextId('parts-title');
    const head = el('tr', {}, el('th', { scope: 'col', text: 'Part' }), el('th', { scope: 'col', text: 'Qty' }), el('th', { scope: 'col', text: 'What it does' }));
    const rows = g.rows.map((r) => el('tr', {},
      el('th', { scope: 'row', class: 'parts-part', text: r.part }),
      el('td', { class: 'parts-qty', 'data-label': 'Qty', text: String(r.qty) }),
      el('td', { class: 'parts-what' }, ...keepNames(r.what))));
    return el('div', { class: 'parts-group' + (gi > 0 ? ' parts-group--more' : ''), id },
      el('h4', { class: 'parts-group-title', id: titleId, text: g.label }),
      el('table', { class: 'parts-table', 'aria-labelledby': titleId }, el('thead', {}, head), el('tbody', {}, ...rows)));
  });
  const wrap = el('div', { class: 'parts is-collapsed' }, ...groups);
  const kids = [p.intro ? el('p', { class: 'gs-sub-intro', text: p.intro }) : null, wrap];
  if (moreIds.length) {
    const btn = el('button', { type: 'button', class: 'parts-toggle', 'aria-expanded': 'false', 'aria-controls': moreIds.join(' '), text: p.showAll });
    btn.addEventListener('click', () => {
      const before = btn.getBoundingClientRect().top;
      const open = wrap.classList.toggle('is-collapsed') === false;
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? p.showFewer : p.showAll;
      // Folding the list away pulls the button up past the top of the window,
      // so keep it where it was on screen instead of leaving the reader in the
      // footer. ('instant': the site's CSS makes other scrolls smooth.)
      if (!open) window.scrollBy({ top: btn.getBoundingClientRect().top - before, behavior: 'instant' });
    });
    kids.push(btn);
  }
  n.replaceChildren(...kids.filter(Boolean));
});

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
                        buttons and parts switch
     layout             the layout pictures: Layers and Nets side by side,
                        each stepping through its views, and their zoom
     parts              the grouped parts list, with a note on each part
   ============================================================ */
import { MANTA, siteUrl } from './manta-data.js?v=28';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/* A phone: touch first, with no hover. The page is simpler there, for
   looking more than playing: the 3D board only flies its orbit (no buttons,
   no zoom and no dragging) and the layout pictures keep their buttons but
   don't zoom. */
const PHONE = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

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
/* Where it stands: the small heading, then one line for each side of the
   work with its small label in front (a description list) */
spots('status').forEach((n) => {
  const s = MANTA.project.status;
  n.replaceChildren(
    el('p', { class: 'gs-status-label' }, el('span', { class: 'soon-dot', 'aria-hidden': 'true' }), document.createTextNode(s.label)),
    el('dl', { class: 'gs-status-list' }, ...s.lines.map((l) => el('div', { class: 'gs-status-row' },
      el('dt', { class: 'gs-status-key', text: l.label }),
      el('dd', { class: 'gs-status-text' }, ...keepNames(l.text))))));
  if (s.placeholder) n.dataset.placeholder = 'true';
});
spots('board-title').forEach((n) => { n.textContent = MANTA.board.title; });
spots('board-subtitle').forEach((n) => { n.textContent = MANTA.board.subtitle; });
/* The board's overview: a string is a paragraph, a list of strings a
   bulleted list */
spots('board-overview').forEach((n) => {
  n.replaceChildren(...MANTA.board.overview.map((item) => (Array.isArray(item)
    ? el('ul', { class: 'gs-board-list' }, ...item.map((t) => el('li', {}, ...rich(t))))
    : el('p', {}, ...rich(item)))));
});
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
   itself when the visitor asks for reduced motion. Nothing shows under the
   buttons. The orbit, views and the board's own materials all come from
   MANTA.model.page. The model, its
   lighting and the zoom limits are set in js/board-viewers.js.
   On a phone (PHONE) the board only flies its orbit: no buttons under it, no
   zoom buttons, and no dragging, so a swipe over it always scrolls the page. */
function build3d(fig, cfg) {
  const mv = fig.querySelector('model-viewer');
  if (!mv) return;
  if (PHONE) mv.removeAttribute('camera-controls');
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

  /* Buttons, under the box */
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
  if (!PHONE) fig.append(el('div', { class: 'm3d-controls' }, viewRow, partRow));

  /* mode: 'orbit', a fixed view's id, or 'free' (dragged, nothing picked) */
  let mode = REDUCED ? 'free' : 'orbit';
  let t = 0, theta = o.theta, raf = 0, last = 0;
  let loaded = false, onScreen = false, held = false;
  /* The tuna walk (see Full screen below): while it runs the viewer waits,
     and only Top and Back (the two sides) and the parts switch change it */
  let walkOn = false;
  let walkWith = () => {}, walkParts = () => {}, walkZoom = () => {};
  const SIDES = new Set(['top', 'back']);
  const running = () => mode === 'orbit' && loaded && onScreen && !held && !walkOn && !document.hidden;

  function refresh() {
    viewBtns.forEach((b, id) => {
      b.setAttribute('aria-pressed', String(id === mode));
      if (walkOn && !SIDES.has(id)) b.setAttribute('aria-disabled', 'true');
      else b.removeAttribute('aria-disabled');
    });
    partBtns.on.setAttribute('aria-pressed', String(partsOn));
    partBtns.off.setAttribute('aria-pressed', String(!partsOn));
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
     look-at point glide back to the orbit's own. */
  function resume() {
    if (walkOn) return;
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
    refresh();
  }

  function pick(id) {
    const v = cfg.views.find((x) => x.id === id);
    if (walkOn) {
      // the walk changes sides, and the board waits on that view for after it
      if (!SIDES.has(id)) return;
      mode = id;
      aim(v.camera.theta, v.camera.phi, v.camera.radius);
      walkWith(id);
      refresh();
      return;
    }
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
    if (REDUCED || !fixedView() || walkOn) return;
    idleTimer = setTimeout(() => {
      idleTimer = 0;
      if (busy()) wake();
      else if (fixedView()) resume();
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
    if (PHONE) return;                       // a phone's board only turns by itself: a touch never holds or stops it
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
    if (walkOn) walkParts(on);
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
  if (!PHONE) frame.append(el('div', { class: 'm3d-zoom', role: 'group', 'aria-label': z.label }, zoomIn, zoomOut), hint);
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
  // in the tuna walk they bring the camera nearer to the tuna or take it farther
  zoomIn.addEventListener('click', () => { if (walkOn) walkZoom(1 / z.button); else if (zoomIn.getAttribute('aria-disabled') !== 'true') zoomBy(1 / z.button); });
  zoomOut.addEventListener('click', () => { if (walkOn) walkZoom(z.button); else if (zoomOut.getAttribute('aria-disabled') !== 'true') zoomBy(z.button); });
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
    if (walkOn) return;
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

  /* Full screen, and the tuna walk. A button over + and - opens the board
     (the box and its buttons) full screen, and in full screen the same
     button minimizes it. In full screen a Walk button shows over it, which
     puts a small tuna on the board (js/manta-walk.js, loaded with three.js
     only when Walk is first clicked). Walking, the mouse is locked to the
     board and a hint says Escape gives the buttons back. Escape once pauses:
     the tuna stops, the pointer comes back and an Exit button shows, and a
     click on the board walks on. Escape again, Exit, Walk again or leaving
     full screen ends the walk. In Chrome the walk holds on to Escape
     (keyboard lock) so the first press only pauses, and holding it leaves
     full screen. Browsers without that also leave full screen on Escape,
     which ends the walk, so Exit is the sure way out. During the walk With
     parts and Bare board, Top and Back still work (Back puts the tuna on the
     underside), + and - move the camera nearer or farther, and Orbit and
     Angled wait until the walk is over. Phones get none of this. */
  let walker = null, walkMod = null, walkState = '', pausedAt = 0;
  if (!PHONE && (fig.requestFullscreen || fig.webkitRequestFullscreen)) {
    const W = cfg.walk;
    const ICON_FULL = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5"/></svg>';
    const ICON_MIN = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M7.5 3v4.5H3M12.5 3v4.5H17M17 12.5h-4.5V17M3 12.5h4.5V17"/></svg>';
    const fsBtn = el('button', { type: 'button', class: 'm3d-tool m3d-fs' });
    const walkBtn = el('button', { type: 'button', class: 'm3d-tool m3d-walk', 'aria-pressed': 'false', 'aria-label': W.walk, title: W.walk, hidden: true });
    const zoomGroup = frame.querySelector(':scope > .m3d-zoom');
    const tools = el('div', { class: 'm3d-tools' }, walkBtn, fsBtn);
    frame.insertBefore(tools, zoomGroup);
    if (zoomGroup) tools.append(zoomGroup);
    const exitBtn = el('button', { type: 'button', class: 'walk-exit', text: W.exit });
    const bar = el('div', { class: 'walk-bar', hidden: true },
      el('p', { class: 'walk-hint', text: W.hint }),
      el('div', { class: 'walk-paused' }, exitBtn, el('span', { class: 'walk-or', text: W.paused })));
    frame.append(bar);

    const fullNow = () => (document.fullscreenElement || document.webkitFullscreenElement) === fig;
    const label = () => {
      const on = fullNow();
      fsBtn.innerHTML = on ? ICON_MIN : ICON_FULL;
      fsBtn.setAttribute('aria-label', on ? W.minimize : W.full);
      fsBtn.title = on ? W.minimize : W.full;
    };
    label();
    fsBtn.addEventListener('click', () => {
      if (fullNow()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        const p = (fig.requestFullscreen || fig.webkitRequestFullscreen).call(fig);
        if (p && p.catch) p.catch(() => {});
      }
    });
    const onFull = () => {
      const on = fullNow();
      fig.classList.toggle('is-full', on);
      walkBtn.hidden = !on;
      label();
      if (!on) endWalk();
    };
    document.addEventListener('fullscreenchange', onFull);
    document.addEventListener('webkitfullscreenchange', onFull);

    const showBar = () => {
      bar.hidden = !walkOn || walkState === 'starting';
      bar.classList.toggle('is-paused', walkState === 'paused');
    };
    const onState = (s) => {
      walkState = s;
      if (s === 'paused') pausedAt = performance.now();
      fig.classList.toggle('walk-locked', s === 'walking');
      showBar();
    };
    const keyLock = (on) => {
      try {
        const k = navigator.keyboard;
        if (on && k && k.lock) k.lock(['Escape']).catch(() => {});
        if (!on && k && k.unlock) k.unlock();
      } catch (_) { /* no keyboard lock here */ }
    };
    async function startWalk() {
      if (walkOn) return;
      walkOn = true;
      walkState = 'starting';
      if (!SIDES.has(mode)) mode = 'top';
      clearTimeout(idleTimer);
      idleTimer = 0;
      walkBtn.setAttribute('aria-pressed', 'true');
      walkBtn.classList.add('is-loading');
      fig.classList.add('is-walking');
      zoomIn.setAttribute('aria-disabled', 'false');
      zoomOut.setAttribute('aria-disabled', 'false');
      update();
      refresh();
      keyLock(true);
      try {
        // model-viewer has its own copy of three.js, which marks the page
        // (__THREE__) so a second copy warns. The walk's copy is meant to be
        // separate, so the mark goes first.
        if (!walkMod) { try { delete window.__THREE__; } catch (_) { /* not ours to clear */ } }
        walkMod = walkMod || import('./manta-walk.js?v=2');
        const { createWalk } = await walkMod;
        walker = walker || createWalk({
          host: frame, src: siteUrl(MANTA.model.src), boardMaterials: cfg.boardMaterials,
          background: getComputedStyle(fig.closest('.gs-board') || document.body).backgroundColor,
          side: mode, partsOn, onState,
        });
        await walker.ready;
      } catch (err) {
        walkMod = null;
        walker = null;
        walkBtn.classList.remove('is-loading');
        endWalk();
        return;
      }
      walkBtn.classList.remove('is-loading');
      if (!walkOn) return;                   // over before it had loaded
      walker.start({ side: mode, partsOn });
      showBar();
    }
    function endWalk() {
      if (!walkOn) return;
      walkOn = false;
      walkState = '';
      if (walker) walker.stop();
      keyLock(false);
      walkBtn.setAttribute('aria-pressed', 'false');
      walkBtn.classList.remove('is-loading');
      fig.classList.remove('is-walking', 'walk-locked');
      showBar();
      if (mPerPct) zoomButtons(null);
      refresh();
      wake();
      update();
    }
    walkWith = (id) => { if (walker) walker.setSide(id); };
    walkParts = (on) => { if (walker) walker.setParts(on); };
    walkZoom = (f) => { if (walker) walker.zoom(f); };
    walkBtn.addEventListener('click', () => { if (walkOn) endWalk(); else startWalk(); });
    exitBtn.addEventListener('click', endWalk);
    document.addEventListener('keydown', (e) => {
      if (!walkOn || e.key !== 'Escape') return;
      if (walker && document.pointerLockElement === walker.canvas) { e.preventDefault(); walker.pause(); }
      else if (walkState === 'paused' && performance.now() - pausedAt > 250) { e.preventDefault(); endWalk(); }
    }, true);
    // for the checks
    fig.__walk = () => walker;
  }

  /* Back to Electronics from System: the orbit starts again at once */
  const panel = fig.closest('.gs-panel');
  if (panel && 'MutationObserver' in window) {
    let active = panel.classList.contains('is-active');
    new MutationObserver(() => {
      const now = panel.classList.contains('is-active');
      if (now && !active && !REDUCED && mode !== 'orbit') resume();
      active = now;
    }).observe(panel, { attributes: true, attributeFilter: ['class'] });
  }
  refresh();
}
spots('board-3d').forEach((fig) => build3d(fig, MANTA.model.page));

/* ── Layout pictures ──────────────────────────────────────────
   Two boxes side by side (one above the other on narrow screens): Layers
   and Nets. Each is a picture on navy, the views as buttons under it, and a
   Colors switch if any of its views comes in more than one. The pictures
   zoom (see Zoom below), except on a phone.

   Stepping. Each box has its own timer, set again after every step: a
   view stays up for cfg.hold ms counted from the moment its fade-in has
   finished, and while it waits the next picture loads and decodes, so the
   step is never late. The box waits (the timer is cleared) while the mouse
   is over it, the keyboard is in it, it is zoomed in, it is off screen, or
   the tab is hidden. When it carries on it always waits a full hold from
   then, so it never catches up in a burst. A click on a view or color
   button, a zoom or a pan holds the view on screen: the next step comes
   cfg.resumeAfter seconds after the last one (again a full wait after any
   pause). Under reduced motion nothing steps by itself.

   A new picture goes into the hidden one of two stacked <img>s and fades in
   over the old one once it is decoded, while the old one stays fully shown
   under it, so the box never goes blank or dims and nothing moves.

   Colors. The switch shows the colors on screen. A view that doesn't come
   in the colors the visitor picked shows its own, and the other button is
   turned off, with a short note on hover and keyboard focus (a tap shows it
   for a moment), so it doesn't look broken. The pick is kept, so the next
   view that has those colors shows them again. */
function buildLayout(root, cfg) {
  const head = el('div', { class: 'lay-head' }, el('h3', { class: 'gs-sub-title', text: cfg.heading }));
  const row = el('div', { class: 'lay-row' });
  root.classList.add('lay');
  root.replaceChildren(head, row);
  cfg.boxes.forEach((src) => buildLayoutBox(row, { ...src, views: src.views.filter((v) => !v.hidden) }, cfg));
}

function buildLayoutBox(row, box, cfg) {
  const SIZES = '(max-width: 900px) calc(100vw - 2.5rem), (max-width: 1340px) calc(50vw - 3.5rem), 620px';
  const FADE_MS = 550;      // .lay-img's fade in css/ground-station.css
  const z = cfg.zoom;
  const titleId = nextId('lay-title');
  const variantIds = box.variants.map((v) => v.id);
  const hasSwitch = box.views.some((v) => variantIds.filter((id) => v.images[id]).length > 1);
  let viewId = box.views.some((v) => v.id === box.defaultView) ? box.defaultView : box.views[0].id;
  let wanted = box.defaultVariant;
  let hiRes = false;        // true once someone has zoomed in: the sharper copies from then on

  const ver = (key) => (box.versions?.[key] ? `?v=${box.versions[key]}` : '');
  const fileUrl = (key, w) => siteUrl(`${box.folder}${key}-${w}.webp${ver(key)}`);
  const srcset = (key) => box.widths.map((w) => `${fileUrl(key, w)} ${w}w`).join(', ');
  const findView = (id) => box.views.find((v) => v.id === id);
  const variantOf = (view) => (view.images[wanted] ? wanted : variantIds.find((id) => view.images[id]));
  const keyOf = (view) => view.images[variantOf(view)];
  const indexOf = (id) => box.views.findIndex((v) => v.id === id);
  const nextOf = (id) => box.views[(indexOf(id) + 1) % box.views.length];
  /* Where a picture comes from: the usual sizes, or the sharper copy once zoomed */
  const sourceOf = (key, sharp = hiRes) => (sharp && box.zoomWidth
    ? { src: fileUrl(key, box.zoomWidth), srcset: '', sharp: true }
    : { src: fileUrl(key, box.widths.at(-1)), srcset: srcset(key), sharp: false });
  const setSource = (img, s) => {
    img.sizes = SIZES;
    img.srcset = s.srcset;
    img.src = s.src;
  };

  /* Picture: two stacked pictures inside the layer that zooms and pans,
     the zoom buttons in the corner, Reset view and the wheel's hint */
  const stage = el('div', { class: 'lay-stage' });
  stage.style.aspectRatio = `${box.size[0]} / ${box.size[1]}`;
  stage.style.background = cfg.background;
  const pan = el('div', { class: 'lay-pan' });
  const imgs = [0, 1].map(() => el('img', { class: 'lay-img', decoding: 'async', alt: '', width: box.size[0], height: box.size[1], draggable: 'false' }));
  pan.append(...imgs);
  const zoomIn = el('button', { type: 'button', class: 'm3d-zoom-btn m3d-zoom-in', 'aria-label': `${z.in}, ${box.label}`, title: z.in });
  const zoomOut = el('button', { type: 'button', class: 'm3d-zoom-btn m3d-zoom-out', 'aria-label': `${z.out}, ${box.label}`, title: z.out, 'aria-disabled': 'true' });
  const reset = el('button', { type: 'button', class: 'lay-reset', hidden: true },
    document.createTextNode(z.reset), el('span', { class: 'sr-only', text: `, ${box.label}` }));
  const hint = el('div', { class: 'm3d-hint lay-hint', 'aria-hidden': 'true', text: z.hint });
  stage.append(pan);
  if (!PHONE) stage.append(el('div', { class: 'm3d-zoom lay-zoom', role: 'group', 'aria-label': `${z.label}, ${box.label}` }, zoomIn, zoomOut), reset, hint);

  /* Views and colors */
  const viewBtns = new Map();
  const viewRow = el('div', { class: 'lay-views', role: 'group', 'aria-labelledby': titleId });
  box.views.forEach((v) => {
    const b = el('button', { type: 'button', class: 'lay-chip', 'aria-pressed': 'false', text: v.label });
    b.addEventListener('click', () => { hold(); show(v.id); });
    b.addEventListener('pointerenter', () => preload(keyOf(v)));
    viewBtns.set(v.id, b);
    viewRow.append(b);
  });
  const colorBtns = new Map();
  let colorRow = null, note = null, noteTimer = 0;
  if (hasSwitch) {
    const labelId = nextId('lay-colors');
    const noteId = nextId('lay-note');
    note = el('span', { class: 'lay-note', id: noteId, role: 'tooltip', text: box.disabledNote || '' });
    const seg = el('div', { class: 'gs-seg' });
    colorRow = el('div', { class: 'lay-colors', role: 'group', 'aria-labelledby': labelId },
      el('span', { class: 'lay-colors-label', id: labelId, text: box.variantLabel }), seg, note);
    const showNote = (b, on) => {
      clearTimeout(noteTimer);
      if (on && b.getAttribute('aria-disabled') === 'true') {
        note.style.left = `${b.offsetLeft + b.offsetWidth / 2}px`;
        note.classList.add('is-on');
      } else {
        note.classList.remove('is-on');
      }
    };
    box.variants.forEach((v) => {
      const b = el('button', { type: 'button', class: 'gs-seg-btn', 'aria-pressed': 'false', text: v.label });
      b.addEventListener('click', (e) => {
        if (b.getAttribute('aria-disabled') === 'true') {
          // a tap shows the note for a moment (a mouse already shows it)
          showNote(b, true);
          if (e.pointerType !== 'mouse') noteTimer = setTimeout(() => showNote(b, false), 2600);
          return;
        }
        hold();
        wanted = v.id;
        show(viewId);
      });
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showNote(b, true); });
      b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') showNote(b, false); });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) showNote(b, true); });
      b.addEventListener('blur', () => showNote(b, false));
      colorBtns.set(v.id, b);
      seg.append(b);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') showNote(null, false); });
  }

  const boxEl = el('div', { class: 'lay-box', role: 'group', 'aria-labelledby': titleId },
    el('h4', { class: 'lay-title', id: titleId, text: box.label }),
    stage, viewRow, colorRow);
  row.append(boxEl);

  function refresh() {
    const view = findView(viewId);
    const shown = variantOf(view);
    viewBtns.forEach((b, id) => b.setAttribute('aria-pressed', String(id === viewId)));
    colorBtns.forEach((b, id) => {
      const off = !view.images[id];
      b.setAttribute('aria-pressed', String(id === shown));
      if (off) {
        b.setAttribute('aria-disabled', 'true');
        if (note) b.setAttribute('aria-describedby', note.id);
      } else {
        b.removeAttribute('aria-disabled');
        b.removeAttribute('aria-describedby');
      }
    });
    // the note goes once its button is back on
    if (note && note.classList.contains('is-on') && ![...colorBtns.values()].some((b) => b.getAttribute('aria-disabled') === 'true' && (b.matches(':hover') || b.matches(':focus-visible')))) note.classList.remove('is-on');
  }

  /* Loading ahead: one decoded copy per picture, kept while the page is open */
  const decoded = new Map();
  function preload(key, sharp = hiRes) {
    if (!key) return Promise.resolve(false);
    const s = sourceOf(key, sharp);
    const id = s.sharp ? s.src : `${key}@${s.srcset}`;
    if (!decoded.has(id)) {
      const i = new Image();
      setSource(i, s);
      decoded.set(id, i.decode().then(() => true, () => { decoded.delete(id); return false; }));
    }
    return decoded.get(id);
  }

  const SETTLE_MS = 60;            // margin after a fade before its under picture is let go
  let seq = 0, prevTimer = 0, fadeUntil = 0;
  async function show(id) {
    viewId = id;
    refresh();
    const view = findView(id);
    const key = keyOf(view);
    const token = ++seq;
    // A fade still running finishes first (both pictures are showing until
    // it does), so a click in the middle of one never makes a picture jump.
    // The CSS fade can end a frame or so after fadeUntil, so wait a little
    // past it. Only the last of a quick run of clicks is shown.
    const wait = fadeUntil + SETTLE_MS - performance.now();
    if (wait > 0) {
      await new Promise((r) => setTimeout(r, wait));
      if (token !== seq) return;
    }
    const cur = imgs.find((i) => i.classList.contains('is-on')) || imgs[1];
    const next = imgs.find((i) => i !== cur);
    if (cur.dataset.key === key) { cur.alt = view.alt; plan(); return; }
    // The old picture under the last fade is hidden by now. Let it go
    // before it gets the new picture.
    if (next.classList.contains('is-prev')) { clearTimeout(prevTimer); next.classList.remove('is-prev'); }
    stage.setAttribute('aria-busy', 'true');
    let s = sourceOf(key);
    // A sharper copy that can't load (a view shown again without one) falls back to the usual one
    if (s.sharp && !(await preload(key, true))) s = sourceOf(key, false);
    if (token !== seq) return;
    next.dataset.key = key;
    setSource(next, s);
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
    const fade = REDUCED ? 0 : FADE_MS;
    prevTimer = setTimeout(() => cur.classList.remove('is-prev'), fade + SETTLE_MS);
    fadeUntil = performance.now() + fade;
    stage.setAttribute('aria-busy', 'false');
    tell('lay-swap', { key, fadeUntil });
    plan();
  }

  /* ── The timer ──
     Usually the next step comes cfg.hold ms after the fade on screen ends.
     After a click, zoom or pan (held) it comes cfg.resumeAfter seconds after
     that, whatever fades run meanwhile. After a pause both start over:
     a full wait from the moment the pause ends. */
  let timer = 0, held = false, heldUntil = 0, firstShown = false, wasPaused = true;
  let onScreen = false, hovered = false, keyed = false, zoomed = false, busyHand = false;
  const paused = () => REDUCED || !firstShown || !onScreen || document.hidden || hovered || keyed || zoomed || busyHand;
  const tell = (type, detail) => stage.dispatchEvent(new CustomEvent(type, { detail }));   // for the checks
  function plan() {
    clearTimeout(timer);
    timer = 0;
    if (paused()) return;
    const now = performance.now();
    const fading = Math.max(0, fadeUntil - now);
    const delay = held ? Math.max(fading, heldUntil - now) : fading + cfg.hold;
    timer = setTimeout(stepOn, delay);
    tell('lay-plan', { at: now, delay, held });
    preload(keyOf(nextOf(viewId)));
  }
  function stepOn() {
    timer = 0;
    if (paused()) return;
    held = false;
    show(nextOf(viewId).id);
  }
  /* A pause clears the timer, and the end of one starts a full wait */
  function update() {
    if (paused()) {
      if (!wasPaused) tell('lay-pause', { at: performance.now(), paused: true });
      wasPaused = true;
      clearTimeout(timer);
      timer = 0;
    } else if (!timer) {
      if (wasPaused) {
        wasPaused = false;
        if (held) heldUntil = performance.now() + cfg.resumeAfter * 1000;
        tell('lay-pause', { at: performance.now(), paused: false });
      }
      plan();
    }
  }
  /* A click, zoom or pan: hold this view, resumeAfter seconds from now */
  function hold() {
    held = true;
    heldUntil = performance.now() + cfg.resumeAfter * 1000;
    clearTimeout(timer);
    timer = 0;
    update();
  }

  /* First picture: lazy, like any image below the fold */
  const v0 = findView(viewId);
  const k0 = keyOf(v0);
  imgs[0].loading = 'lazy';         // set before the source, so the browser never starts it early
  setSource(imgs[0], sourceOf(k0));
  imgs[0].alt = v0.alt;
  imgs[0].dataset.key = k0;
  imgs[0].classList.add('is-on');
  imgs[1].setAttribute('aria-hidden', 'true');
  refresh();
  // The box starts stepping once its first picture is on screen
  const firstReady = () => { firstShown = true; update(); };
  if (imgs[0].complete && imgs[0].naturalWidth) firstReady();
  else {
    imgs[0].addEventListener('load', () => imgs[0].decode().catch(() => {}).then(firstReady), { once: true });
    imgs[0].addEventListener('error', firstReady, { once: true });
  }

  /* Wait while the mouse is over the box (a real mouse, not a tap) or the
     keyboard is anywhere in it */
  boxEl.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; update(); } });
  boxEl.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hovered = false; update(); } });
  boxEl.addEventListener('focusin', (e) => { keyed = e.target.matches(':focus-visible'); update(); });
  boxEl.addEventListener('focusout', (e) => { if (!boxEl.contains(e.relatedTarget)) { keyed = false; update(); } });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      update();
    }).observe(stage);
  } else {
    onScreen = true;
  }
  document.addEventListener('visibilitychange', update);

  /* ── Zoom ──
     Like the 3D board: a trackpad pinch (the browser sends it as the wheel
     with Ctrl held), Ctrl and the mouse wheel, Safari's own pinch or two
     fingers on a touch screen zoom toward the point under them, a drag pans
     (a mouse, or one finger once zoomed in), and a double-click, a double
     tap or Reset view goes back to the whole board. The + and - buttons
     zoom on the middle. The wheel alone still scrolls the page and shows a
     hint now and then. While zoomed in, a sideways two-finger swipe on a
     trackpad pans too, instead of switching views. The first zoom swaps in
     the sharper copies, so the board stays crisp up close. The pan layer
     moves and scales (transform), so zooming never changes the page's
     layout. scale goes from 1 to z.max, and fx, fy are the layer's offset
     as a share of the stage's size, so a resize keeps the same spot. */
  let scale = 1, fx = 0, fy = 0;
  const size = () => [stage.clientWidth, stage.clientHeight];
  function place(ease = false) {
    const [W, H] = size();
    scale = Math.min(z.max, Math.max(1, scale));
    fx = Math.min(0, Math.max(1 - scale, fx));
    fy = Math.min(0, Math.max(1 - scale, fy));
    pan.classList.toggle('is-easing', ease && !REDUCED);
    pan.style.transform = scale === 1 ? '' : `translate(${(fx * W).toFixed(2)}px, ${(fy * H).toFixed(2)}px) scale(${scale.toFixed(4)})`;
    const was = zoomed;
    zoomed = scale > 1.001;
    stage.classList.toggle('is-zoomed', zoomed);
    reset.hidden = !zoomed;
    zoomOut.setAttribute('aria-disabled', String(!zoomed));
    zoomIn.setAttribute('aria-disabled', String(scale >= z.max - 1e-3));
    if (zoomed && !hiRes) sharpen();
    if (was !== zoomed) {
      if (!zoomed) hold();        // back to the whole board: hold the view, then carry on
      else update();
    }
  }
  /* Zoom by f around a point given in px from the stage's top left (the
     middle if none) */
  function zoomAt(f, px, py, ease = false) {
    const [W, H] = size();
    const cx = px ?? W / 2, cy = py ?? H / 2;
    const s = Math.min(z.max, Math.max(1, scale * f));
    const k = s / scale;
    fx = (cx - (cx - fx * W) * k) / W;
    fy = (cy - (cy - fy * H) * k) / H;
    scale = s;
    place(ease);
    if (!zoomed) hold();
  }
  function panBy(dx, dy) {
    const [W, H] = size();
    fx += dx / W;
    fy += dy / H;
    place();
  }
  function resetZoom() {
    scale = 1; fx = 0; fy = 0;
    place(true);
  }
  /* The sharper copy of the picture on screen, swapped in once it is
     decoded (it is the same picture, so nothing visibly changes but the
     detail), then every later view uses them too */
  function sharpen() {
    hiRes = true;
    const cur = imgs.find((i) => i.classList.contains('is-on'));
    const key = cur && cur.dataset.key;
    if (!key) return;
    preload(key, true).then((ok) => {
      if (ok && cur.dataset.key === key && cur.classList.contains('is-on')) setSource(cur, sourceOf(key, true));
    });
  }
  const local = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  // a phone keeps the views and colors but has no zoom at all (no buttons,
  // pinch or double tap), so a swipe over the picture always scrolls the page
  if (PHONE) return;

  zoomIn.addEventListener('click', () => { if (zoomIn.getAttribute('aria-disabled') !== 'true') zoomAt(z.button, null, null, true); });
  zoomOut.addEventListener('click', () => { if (zoomOut.getAttribute('aria-disabled') !== 'true') zoomAt(1 / z.button, null, null, true); });
  reset.addEventListener('click', () => { resetZoom(); hold(); });
  stage.addEventListener('dblclick', (e) => { if (zoomed && !e.target.closest('button')) { resetZoom(); hold(); } });

  /* The wheel. A gesture is a run of wheel events with no gap over 250 ms,
     and its start decides what it is (see the 3D board's wheel above):
     Ctrl held is a zoom, a sideways swipe while zoomed in is a pan, and
     anything else scrolls the page (with the hint now and then). */
  let gAt = -1e9, gKind = '', hintAt = -1e9, hintTimer = 0;
  stage.addEventListener('wheel', (e) => {
    const now = e.timeStamp || performance.now();
    if (now - gAt > 250) gKind = '';
    gAt = now;
    if (!gKind && (e.deltaX || e.deltaY || e.ctrlKey)) {
      gKind = e.ctrlKey ? 'zoom' : zoomed && Math.abs(e.deltaX) > 2 * Math.abs(e.deltaY) ? 'pan' : 'page';
    }
    const k = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1;
    if (gKind === 'zoom' || e.ctrlKey) {
      e.preventDefault();                  // not the browser's own page zoom
      const d = e.deltaY * k;
      // The same steps as the 3D board: a pinch's small steps zoom by exactly
      // that much, and a mouse wheel's notch by z.notch, up to 3 at once
      const cap = 100 * Math.log(z.notch);
      const f = Math.abs(d) < cap ? Math.exp(-d / 100)
        : Math.pow(z.notch, -Math.sign(d) * Math.min(3, Math.max(1, Math.round(Math.abs(d) / 100))));
      const [x, y] = local(e);
      zoomAt(f, x, y);
      return;
    }
    if (gKind === 'pan') {
      e.preventDefault();
      panBy(-e.deltaX * k, -e.deltaY * k);
      return;
    }
    // The page scrolls. Say how to zoom, now and then.
    if (performance.now() - hintAt > z.hintEvery * 1000) {
      hintAt = performance.now();
      hint.classList.add('is-on');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => hint.classList.remove('is-on'), 1800);
    }
  }, { passive: false });
  // Safari on a Mac pinches with its own gesture events
  let gScale = 1;
  stage.addEventListener('gesturestart', (e) => { e.preventDefault(); gScale = 1; });
  stage.addEventListener('gesturechange', (e) => {
    e.preventDefault();
    const [x, y] = local(e);
    zoomAt(e.scale / gScale, x, y);
    gScale = e.scale;
  });

  /* A mouse drag pans while zoomed in */
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !zoomed || e.target.closest('button')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('is-dragging');
    busyHand = true;
    e.preventDefault();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    panBy(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    stage.classList.remove('is-dragging');
    busyHand = false;
    hold();
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  /* Touch: two fingers pinch (and move the picture with them), one finger
     pans once zoomed in, and a double tap goes back to the whole board. Not
     zoomed in, one finger scrolls the page as usual (touch-action pan-y in
     the CSS, none once zoomed in). */
  let touch = null, lastTap = null;
  const two = (t) => {
    const [a, b] = [t[0], t[1]];
    const r = stage.getBoundingClientRect();
    return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top };
  };
  stage.addEventListener('touchstart', (e) => {
    if (e.target.closest('button')) return;
    if (e.touches.length >= 2) {
      touch = { kind: 'pinch', ...two(e.touches) };
      busyHand = true;
      update();
      e.preventDefault();
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      touch = { kind: zoomed ? 'pan' : 'tap', x: t.clientX, y: t.clientY, at: e.timeStamp, moved: false };
      if (zoomed) { busyHand = true; update(); }
    }
  }, { passive: false });
  stage.addEventListener('touchmove', (e) => {
    if (!touch) return;
    if (touch.kind === 'pinch' && e.touches.length >= 2) {
      if (e.cancelable) e.preventDefault();
      const p = two(e.touches);
      zoomAt(p.d / touch.d, p.x, p.y);
      panBy(p.x - touch.x, p.y - touch.y);
      Object.assign(touch, p);
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      if (Math.hypot(t.clientX - touch.x, t.clientY - touch.y) > 8) touch.moved = true;
      if (touch.kind === 'pan' || (touch.kind === 'pinch' && zoomed)) {
        if (e.cancelable) e.preventDefault();
        if (touch.kind === 'pinch') { touch = { kind: 'pan', x: t.clientX, y: t.clientY, moved: true }; return; }
        panBy(t.clientX - touch.x, t.clientY - touch.y);
        touch.x = t.clientX;
        touch.y = t.clientY;
      }
    }
  }, { passive: false });
  stage.addEventListener('touchend', (e) => {
    if (!touch) return;
    if (e.touches.length === 1 && touch.kind === 'pinch') {
      // one finger left on the picture: it carries on panning from where it is
      const t = e.touches[0];
      touch = { kind: zoomed ? 'pan' : 'none', x: t.clientX, y: t.clientY, moved: true };
      return;
    }
    if (e.touches.length) return;
    const was = touch;
    touch = null;
    if (busyHand) { busyHand = false; hold(); }
    // A double tap: two short taps close together
    if ((was.kind === 'tap' || was.kind === 'pan') && !was.moved && e.timeStamp - was.at < 300) {
      const t = e.changedTouches[0];
      if (lastTap && e.timeStamp - lastTap.at < 320 && Math.hypot(t.clientX - lastTap.x, t.clientY - lastTap.y) < 30) {
        lastTap = null;
        if (zoomed) { e.preventDefault(); resetZoom(); hold(); }
      } else {
        lastTap = { at: e.timeStamp, x: t.clientX, y: t.clientY };
      }
    }
  });
  stage.addEventListener('touchcancel', () => {
    touch = null;
    if (busyHand) { busyHand = false; hold(); }
  });
  window.addEventListener('resize', () => place());
}
spots('layout').forEach((n) => buildLayout(n, MANTA.layout));

/* ── Parts list ───────────────────────────────────────────────
   One short list per group: the part's job and its part number on each
   row. Hovering over a row (a mouse), tapping it, or giving it keyboard
   focus shows a small note under it with what the part is and what it does
   here. A tap outside it or Escape closes the note. Each row is a button,
   so the keyboard reaches it, and a screen reader hears the note as its
   description. Only one note shows at a time. */
spots('parts').forEach((n) => {
  const p = MANTA.parts;
  const rows = [];
  let open = null, pinned = null;
  function setOpen(r) {
    if (open && open !== r) open.li.classList.remove('is-open');
    open = r;
    if (!r) return;
    r.li.classList.add('is-open');
    // keep the note inside the window on narrow screens
    r.note.style.removeProperty('--shift');
    const box = r.note.getBoundingClientRect();
    const over = box.right - (document.documentElement.clientWidth - 12);
    if (over > 0) r.note.style.setProperty('--shift', `${-Math.ceil(over)}px`);
  }
  const close = (r) => { if (open === r) { r.li.classList.remove('is-open'); open = null; } };
  const groups = p.groups.map((g) => {
    const titleId = nextId('parts-title');
    const items = g.rows.map((row) => {
      const noteId = nextId('parts-note');
      const btn = el('button', { type: 'button', class: 'parts-btn', 'aria-describedby': noteId },
        el('span', { class: 'parts-job', text: row.job }),
        el('span', { class: 'parts-num' }, ...keepNames(row.part)));
      const note = el('span', { class: 'parts-note', id: noteId, role: 'tooltip' }, ...keepNames(row.what));
      const li = el('li', { class: 'parts-row' }, btn, note);
      const r = { li, btn, note };
      rows.push(r);
      li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setOpen(r); });
      li.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && pinned !== r && document.activeElement !== btn) close(r); });
      btn.addEventListener('click', () => {
        // a tap (or a click) keeps the note open until a tap elsewhere; again closes it
        if (pinned === r) { pinned = null; close(r); } else { pinned = r; setOpen(r); }
      });
      btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) setOpen(r); });
      btn.addEventListener('blur', () => { if (pinned !== r && !li.matches(':hover')) close(r); });
      return li;
    });
    return el('div', { class: 'parts-group' },
      el('h4', { class: 'parts-group-title', id: titleId, text: g.label }),
      el('ul', { class: 'parts-list', 'aria-labelledby': titleId }, ...items));
  });
  document.addEventListener('pointerdown', (e) => {
    if (open && !open.li.contains(e.target)) { pinned = null; close(open); }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) { pinned = null; close(open); }
  });
  window.addEventListener('resize', () => { if (open) setOpen(open); });
  n.replaceChildren(el('div', { class: 'parts' }, ...groups));
});

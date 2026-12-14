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
     explorer           the tabbed board explorer (layers and nets)
     parts              the grouped parts list
   ============================================================ */
import { MANTA, siteUrl } from './manta-data.js?v=12';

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
   is, and a switch fades every part away (Bare board). Dragging the board
   stops the orbit where it is. The orbit only runs while the board is on
   screen and the tab is showing, and never starts by itself when the
   visitor asks for reduced motion. The orbit, views, captions and the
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
    caption.textContent = v ? v.caption : cfg.freeCaption;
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

  function pick(id) {
    const v = cfg.views.find((x) => x.id === id);
    mv.setAttribute('field-of-view', cfg.fieldOfView);
    if (!v.camera) {
      /* The orbit picks up where the board is: the same turn, and the moment
         of the swing at the same height, on its way down */
      if (loaded) {
        const c = mv.getCameraOrbit();
        const phi = Math.min(o.phiBottom, Math.max(o.phiTop, c.phi / DEG));
        theta = c.theta / DEG;
        t = (o.period / (2 * Math.PI)) * Math.acos(Math.min(1, Math.max(-1, (mid - phi) / amp)));
      }
      mode = 'orbit';
    } else {
      mode = id;
      aim(v.camera.theta, v.camera.phi, v.camera.radius);
      if (REDUCED && loaded) mv.jumpCameraToGoal();
    }
    update();
    refresh();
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
    if (dragged) stop(); else update();
  });
  window.addEventListener('pointercancel', () => {
    if (!held) return;
    held = false;
    dragged = false;
    update();
  });
  mv.addEventListener('keydown', (e) => { if (/^(Arrow|Page)/.test(e.key)) keyAt = performance.now(); });
  mv.addEventListener('camera-change', (e) => {
    light();
    if (e.detail && e.detail.source === 'user-interaction' && !held && performance.now() - keyAt < 500) stop();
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

  mv.addEventListener('load', () => {
    loaded = true;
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
  refresh();
}
spots('board-3d').forEach((fig) => build3d(fig, MANTA.model.page));

/* ── Board explorer ───────────────────────────────────────────
   Tabs along the top (Layers, Nets), then one picture box
   with the controls beside it (under it on narrow screens): the views of the
   current tab, its variant switch (colors, or with and without parts) and a
   one-line caption. A tab with nothing to switch has no variant switch.

   The picture box keeps one shape for every tab. It holds two stacked <img>s:
   a new picture loads into the hidden one, and fades in over the old one once
   it is decoded, so the box never goes blank and nothing moves.

   Tabs follow the usual tab keys (Left, Right, Home, End). Views and variants
   are real <button>s with aria-pressed, so Tab, Enter and Space work. A
   variant a view doesn't come in is a disabled button, with a note saying
   why. The last view of each tab and the last color picked are remembered. */
function buildExplorer(root, cfg) {
  const tabs = cfg.tabs.map((t) => ({ ...t, views: t.views.filter((v) => !v.hidden) }));
  const tabById = new Map(tabs.map((t) => [t.id, t]));
  const viewOf = {};                       // last view per tab
  tabs.forEach((t) => { viewOf[t.id] = t.views.some((v) => v.id === t.defaultView) ? t.defaultView : t.views[0].id; });
  const familyOf = (t) => t.variants.map((v) => v.id).join('|');
  const wanted = {};                       // last variant picked, per family (colors, parts)
  tabs.forEach((t) => { if (!(familyOf(t) in wanted)) wanted[familyOf(t)] = t.defaultVariant; });
  let tabId = tabs[0].id;
  let seq = 0;

  /* A key listed in the tab's versions gets ?v=N, so browsers fetch a picture
     again after its files change. */
  const files = (t, key) => {
    const v = t.versions?.[key] ? `?v=${t.versions[key]}` : '';
    return t.widths.map((w) => [siteUrl(`${t.folder}${key}-${w}.webp${v}`), w]);
  };
  const srcset = (t, key) => files(t, key).map(([u, w]) => `${u} ${w}w`).join(', ');
  const largest = (t, key) => files(t, key).at(-1)[0];
  const SIZES = '(max-width: 900px) calc(100vw - 2.5rem), (max-width: 1240px) 62vw, 840px';
  const altFor = (view, variant) => (typeof view.alt === 'string' ? view.alt : view.alt[variant]);
  const findView = (t, id) => t.views.find((v) => v.id === id);
  const variantFor = (t, view) => {
    const want = wanted[familyOf(t)];
    return view.images[want] ? want : t.variants.map((v) => v.id).find((id) => view.images[id]);
  };

  /* Tabs */
  const headingId = nextId('ex-title');
  const panelId = nextId('ex-panel');
  const tablist = el('div', { class: 'ex-tabs', role: 'tablist', 'aria-labelledby': headingId });
  const tabButtons = new Map();
  tabs.forEach((t) => {
    const b = el('button', { type: 'button', role: 'tab', class: 'ex-tab', id: nextId('ex-tab'),
      'aria-controls': panelId, 'aria-selected': 'false', tabindex: '-1', text: t.label });
    b.addEventListener('click', () => selectTab(t.id));
    b.addEventListener('pointerenter', () => preload(t));
    b.addEventListener('focus', () => preload(t));
    tabButtons.set(t.id, b);
    tablist.append(b);
  });
  tablist.addEventListener('keydown', (e) => {
    const ids = tabs.map((t) => t.id);
    let i = ids.indexOf(tabId);
    if (e.key === 'ArrowRight') i = (i + 1) % ids.length;
    else if (e.key === 'ArrowLeft') i = (i - 1 + ids.length) % ids.length;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = ids.length - 1;
    else return;
    e.preventDefault();
    selectTab(ids[i]);
    tabButtons.get(ids[i]).focus();
  });

  /* Picture box */
  const stage = el('div', { class: 'ex-stage' });
  stage.style.aspectRatio = `${cfg.aspect[0]} / ${cfg.aspect[1]}`;
  stage.style.background = cfg.background;
  ['tl', 'tr', 'bl', 'br'].forEach((c) => stage.append(el('span', { class: 'hero-corner ' + c, 'aria-hidden': 'true' })));
  const imgs = [0, 1].map(() => el('img', { class: 'ex-img', decoding: 'async', alt: '' }));
  imgs.forEach((i) => stage.append(i));

  /* Controls: views, variant switch, caption */
  const viewsRow = el('div', { class: 'ex-views', role: 'group', 'aria-label': 'Views' });
  const varLabelId = nextId('ex-varlabel');
  const varLabel = el('p', { class: 'ex-label', id: varLabelId });
  const varRow = el('div', { class: 'ex-seg' });
  const note = el('p', { class: 'ex-note', hidden: true });
  const caption = el('p', { class: 'ex-caption', 'aria-live': 'polite' });
  const varGroup = el('div', { class: 'ex-variant', role: 'group', 'aria-labelledby': varLabelId }, varLabel, varRow, note);
  const controls = el('div', { class: 'ex-controls' }, viewsRow, varGroup, caption);
  const panel = el('div', { class: 'ex-panel', id: panelId, role: 'tabpanel' }, stage, controls);

  root.classList.add('ex');
  root.replaceChildren(
    el('div', { class: 'ex-head' },
      el('h3', { class: 'gs-sub-title', id: headingId, text: cfg.heading }),
      cfg.intro ? el('p', { class: 'gs-sub-intro', text: cfg.intro }) : null),
    tablist, panel);

  function preload(t, viewId = viewOf[t.id], pick) {
    const view = findView(t, viewId);
    const variant = pick || variantFor(t, view);
    const key = view.images[variant];
    if (!key) return;
    const i = new Image();
    i.sizes = SIZES;
    i.srcset = srcset(t, key);
  }

  /* Rebuild the view buttons and the variant switch for the current tab */
  function buildControls(t) {
    viewsRow.replaceChildren(...t.views.map((v) => {
      const b = el('button', { type: 'button', class: 'ex-btn', 'aria-pressed': 'false', 'data-view': v.id, text: v.label });
      b.addEventListener('click', () => show(v.id, null));
      b.addEventListener('pointerenter', () => preload(t, v.id));
      b.addEventListener('focus', () => preload(t, v.id));
      return b;
    }));
    varLabel.textContent = t.variantLabel;
    /* A tab where no view comes in more than one variant (Nets, which only
       comes in classic colors) has nothing to switch, so the switch hides */
    varGroup.hidden = !t.views.some((v) => t.variants.filter((x) => v.images[x.id]).length > 1);
    varRow.replaceChildren(...t.variants.map((v) => {
      const b = el('button', { type: 'button', class: 'ex-btn', 'aria-pressed': 'false', 'data-variant': v.id, text: v.label });
      b.addEventListener('click', () => show(viewOf[tabId], v.id));
      b.addEventListener('pointerenter', () => preload(t, viewOf[tabId], v.id));
      return b;
    }));
  }

  function updateControls(t, view, variant) {
    viewsRow.querySelectorAll('.ex-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view.id)));
    varRow.querySelectorAll('.ex-btn').forEach((b) => {
      const id = b.dataset.variant;
      b.setAttribute('aria-pressed', String(id === variant));
      b.disabled = !view.images[id];
      if (b.disabled) b.setAttribute('aria-describedby', noteId); else b.removeAttribute('aria-describedby');
    });
    const have = t.variants.filter((v) => view.images[v.id]);
    if (have.length < t.variants.length) {
      note.textContent = t.oneVariantNote || `This view only comes as ${have.map((v) => v.label.toLowerCase()).join(' and ')}.`;
      note.hidden = false;
    } else {
      note.hidden = true;
    }
    caption.replaceChildren(...keepNames(view.caption));
  }
  const noteId = nextId('ex-note');
  note.id = noteId;

  function selectTab(id) {
    if (id === tabId && tabButtons.get(id).getAttribute('aria-selected') === 'true') return;
    tabId = id;
    tabButtons.forEach((b, tid) => {
      const on = tid === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', tabButtons.get(id).id);
    buildControls(tabById.get(id));
    show(viewOf[id], null);
  }

  async function show(viewId, pick) {
    const t = tabById.get(tabId);
    if (pick) wanted[familyOf(t)] = pick;
    const view = findView(t, viewId);
    const variant = variantFor(t, view);
    viewOf[t.id] = viewId;
    updateControls(t, view, variant);
    const key = view.images[variant];
    const token = ++seq;
    const cur = imgs.find((i) => i.classList.contains('is-on')) || imgs[1];
    const next = imgs.find((i) => i !== cur);
    // Keys are only unique inside a tab (the layer view and the close-up of
    // the regulators are both "power-classic"), so the tab is part of it
    const tagged = `${t.id}:${key}`;
    if (cur.dataset.key === tagged) return;
    stage.setAttribute('aria-busy', 'true');
    next.dataset.key = tagged;
    next.style.objectFit = t.fit || 'contain';
    next.width = t.size[0];
    next.height = t.size[1];
    next.sizes = SIZES;
    next.srcset = srcset(t, key);
    next.src = largest(t, key);
    next.alt = altFor(view, variant);
    try { await next.decode(); } catch (e) { /* show it anyway */ }
    if (token !== seq) return;      // a newer click won
    next.classList.add('is-on');
    next.removeAttribute('aria-hidden');
    cur.classList.remove('is-on');
    cur.setAttribute('aria-hidden', 'true');
    cur.alt = '';
    stage.setAttribute('aria-busy', 'false');
    // The other variant of this view is likely next, so fetch it quietly
    t.variants.forEach((v) => { if (v.id !== variant && view.images[v.id]) preload(t, viewId, v.id); });
  }

  /* First picture: lazy, like any image below the fold */
  const t0 = tabs[0];
  tabButtons.get(t0.id).setAttribute('aria-selected', 'true');
  tabButtons.get(t0.id).tabIndex = 0;
  panel.setAttribute('aria-labelledby', tabButtons.get(t0.id).id);
  buildControls(t0);
  const v0 = findView(t0, viewOf[t0.id]);
  const var0 = variantFor(t0, v0);
  const key0 = v0.images[var0];
  imgs[0].loading = 'lazy';         // set before the source, so the browser never starts it early
  Object.assign(imgs[0], { width: t0.size[0], height: t0.size[1], sizes: SIZES, srcset: srcset(t0, key0), src: largest(t0, key0), alt: altFor(v0, var0) });
  imgs[0].style.objectFit = t0.fit || 'contain';
  imgs[0].dataset.key = `${t0.id}:${key0}`;
  imgs[0].classList.add('is-on');
  imgs[1].setAttribute('aria-hidden', 'true');
  updateControls(t0, v0, var0);
  imgs[0].addEventListener('load', () => {
    t0.variants.forEach((v) => { if (v.id !== var0 && v0.images[v.id]) preload(t0, v0.id, v.id); });
  }, { once: true });
  if (REDUCED) root.classList.add('ex-reduced');
}
spots('explorer').forEach((n) => buildExplorer(n, MANTA.explorer));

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

/* ============================================================
   MANTA BOARD: page code
   Fills in every [data-manta] spot on the page from js/manta-data.js. It holds
   no Manta facts of its own, so new specs, text or images only need changes in
   the data file and the image folder.

   Spots it knows (all optional, so one file serves both pages):
     card-bullets  home page card list
     title, subtitle, overview, status
     layers, closeups, assembly   image switchers (one component, three uses)
     diagram       data flow diagram (inline SVG)
     parts         parts table
   ============================================================ */
import { MANTA, siteUrl } from './manta-data.js?v=1';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVG_NS = 'http://www.w3.org/2000/svg';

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

/* ── Text ─────────────────────────────────────────────────── */
spots('card-bullets').forEach((ul) => {
  ul.replaceChildren(...MANTA.homeCard.bullets.map((t) => el('li', { text: t })));
});
spots('title').forEach((n) => { n.textContent = MANTA.title; });
spots('subtitle').forEach((n) => { n.textContent = MANTA.subtitle; });
spots('overview').forEach((n) => {
  n.replaceChildren(...MANTA.overview.map((t) => el('p', { text: t })));
});
spots('status').forEach((n) => {
  n.replaceChildren(el('span', { class: 'soon-dot', 'aria-hidden': 'true' }), document.createTextNode(MANTA.status.text));
  if (MANTA.status.placeholder) n.dataset.placeholder = 'true';
});
for (const key of ['layers', 'closeups', 'assembly', 'diagram', 'parts']) {
  spots(key + '-heading').forEach((n) => { n.textContent = MANTA[key].heading; });
  spots(key + '-intro').forEach((n) => { n.textContent = MANTA[key].intro || MANTA[key].caption || ''; });
}

/* ── Image switcher ───────────────────────────────────────────
   A stage with two stacked <img>s and a panel of buttons. Picking a view or a
   variant (colors, or components on and off) loads the new picture into the
   hidden <img>, waits until it is decoded, then fades it in over the old one.
   Every picture in one switcher has the same pixel size, so nothing moves.
   Buttons are real <button>s with aria-pressed, so Tab, Enter and Space work.
   A variant a view doesn't come in is a disabled button, with a note. */
function buildSwitcher(root, cfg) {
  const views = new Map();
  cfg.groups.forEach((g) => g.views.forEach((v) => views.set(v.id, v)));
  const files = (key) => cfg.widths.map((w) => [siteUrl(`${cfg.folder}${key}-${w}.webp`), w]);
  const srcset = (key) => files(key).map(([u, w]) => `${u} ${w}w`).join(', ');
  const largest = (key) => files(key).at(-1)[0];
  const altFor = (view, variant) => (typeof view.alt === 'string' ? view.alt : view.alt[variant]);

  let viewId = views.has(cfg.defaultView) ? cfg.defaultView : views.keys().next().value;
  let wanted = cfg.defaultVariant;     // the variant the visitor last picked
  let seq = 0;

  /* Stage */
  const stage = el('div', { class: 'sw-stage' + (cfg.fit ? ' sw-stage--' + cfg.fit : '') });
  stage.style.aspectRatio = `${cfg.size[0]} / ${cfg.size[1]}`;
  stage.style.background = cfg.background;
  ['tl', 'tr', 'bl', 'br'].forEach((c) => stage.append(el('span', { class: 'hero-corner ' + c, 'aria-hidden': 'true' })));
  const imgs = [0, 1].map(() => el('img', { class: 'sw-img', decoding: 'async', width: cfg.size[0], height: cfg.size[1], alt: '' }));
  imgs.forEach((i) => stage.append(i));

  /* Panel */
  const panel = el('div', { class: 'sw-panel' });
  const viewButtons = new Map();
  cfg.groups.forEach((g) => {
    const labelId = nextId('sw-label');
    const row = el('div', { class: 'sw-buttons' });
    g.views.forEach((v) => {
      const b = el('button', { type: 'button', class: 'sw-btn', 'aria-pressed': 'false', 'data-view': v.id, text: v.label });
      b.addEventListener('click', () => show(v.id, null));
      b.addEventListener('pointerenter', () => preload(v.id));
      b.addEventListener('focus', () => preload(v.id));
      viewButtons.set(v.id, b);
      row.append(b);
    });
    panel.append(el('div', { class: 'sw-group', role: 'group', 'aria-labelledby': labelId },
      el('p', { class: 'sw-group-label', id: labelId, text: g.label }), row));
  });

  const varLabelId = nextId('sw-label');
  const varRow = el('div', { class: 'sw-buttons sw-seg' });
  const varButtons = new Map();
  cfg.variants.forEach((v) => {
    const b = el('button', { type: 'button', class: 'sw-btn', 'aria-pressed': 'false', text: v.label });
    b.addEventListener('click', () => show(viewId, v.id));
    b.addEventListener('pointerenter', () => preload(viewId, v.id));
    varButtons.set(v.id, b);
    varRow.append(b);
  });
  const note = el('p', { class: 'sw-note', hidden: true });
  panel.append(el('div', { class: 'sw-group', role: 'group', 'aria-labelledby': varLabelId },
    el('p', { class: 'sw-group-label', id: varLabelId, text: cfg.variantLabel }), varRow, note));

  let chips = null;
  if (cfg.layerNames) {
    const chipsLabel = nextId('sw-label');
    chips = el('ul', { class: 'sw-layers', 'aria-labelledby': chipsLabel });
    panel.append(el('div', { class: 'sw-group' },
      el('p', { class: 'sw-group-label', id: chipsLabel, text: 'Showing' }), chips));
  }
  const caption = el('p', { class: 'sw-caption', 'aria-live': 'polite' });
  panel.append(caption);

  root.replaceChildren(el('div', { class: 'sw' }, stage, panel));

  function variantFor(view, want) {
    if (view.images[want]) return want;
    return cfg.variants.map((v) => v.id).find((id) => view.images[id]);
  }

  function preload(id, want = wanted) {
    const view = views.get(id);
    const key = view.images[variantFor(view, want)];
    const i = new Image();
    i.sizes = cfg.sizes;
    i.srcset = srcset(key);
  }

  function updateControls(view, variant) {
    viewButtons.forEach((b, id) => b.setAttribute('aria-pressed', String(id === view.id)));
    const have = cfg.variants.filter((v) => view.images[v.id]);
    varButtons.forEach((b, id) => {
      b.setAttribute('aria-pressed', String(id === variant));
      b.disabled = !view.images[id];
    });
    if (have.length === 1 && cfg.variants.length > 1) {
      note.textContent = `This view only comes in ${have[0].label.toLowerCase()}.`;
      note.hidden = false;
    } else {
      note.hidden = true;
    }
    if (chips) {
      chips.replaceChildren(...cfg.layerNames.map((l) => {
        const state = (view.layers && view.layers[l.id]) || 'off';
        const word = { on: 'on', dim: 'dimmed', off: 'off' }[state];
        return el('li', { class: 'sw-chip is-' + state }, document.createTextNode(l.label),
          el('span', { class: 'sr-only', text: `, ${word}` }));
      }));
    }
    caption.textContent = view.caption;
  }

  async function show(id, pick) {
    if (pick) wanted = pick;
    const view = views.get(id);
    const variant = variantFor(view, wanted);
    viewId = id;
    updateControls(view, variant);
    const key = view.images[variant];
    const token = ++seq;
    const cur = imgs.find((i) => i.classList.contains('is-on')) || imgs[1];
    const next = imgs.find((i) => i !== cur);
    if (cur.dataset.key === key) return;
    stage.setAttribute('aria-busy', 'true');
    next.dataset.key = key;
    next.sizes = cfg.sizes;
    next.srcset = srcset(key);
    next.src = largest(key);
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
    cfg.variants.forEach((v) => { if (v.id !== variant && view.images[v.id]) preload(id, v.id); });
  }

  /* The first picture loads lazily, like any image below the fold */
  const first = views.get(viewId);
  const firstVariant = variantFor(first, wanted);
  const firstKey = first.images[firstVariant];
  imgs[0].loading = 'lazy';         // set before the source, so the browser never starts it early
  Object.assign(imgs[0], { sizes: cfg.sizes, srcset: srcset(firstKey), src: largest(firstKey), alt: altFor(first, firstVariant) });
  imgs[0].dataset.key = firstKey;
  imgs[0].classList.add('is-on');
  imgs[1].setAttribute('aria-hidden', 'true');
  updateControls(first, firstVariant);
  imgs[0].addEventListener('load', () => {
    cfg.variants.forEach((v) => { if (v.id !== firstVariant && first.images[v.id]) preload(viewId, v.id); });
  }, { once: true });
  if (REDUCED) root.classList.add('sw-reduced');
}
spots('layers').forEach((n) => buildSwitcher(n, MANTA.layers));
spots('closeups').forEach((n) => buildSwitcher(n, MANTA.closeups));
spots('assembly').forEach((n) => buildSwitcher(n, MANTA.assembly));

/* ── Data flow diagram ────────────────────────────────────────
   Drawn as inline SVG from MANTA.diagram. Wide screens get the left-to-right
   layout with every link labeled. Phones get the top-to-bottom layout without
   link labels, and the plain sentences in steps show under it instead. */
function svg(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  return n;
}
function drawDiagram(fig, layout) {
  const d = MANTA.diagram;
  const wide = layout === 'wide';
  const VB = wide ? [960, 520] : [360, 600];
  const nodes = new Map(d.nodes.map((n) => {
    const [x, y] = n[layout];
    const w = wide ? (n.kind === 'main' ? 170 : 150) : (n.kind === 'main' ? 140 : 104);
    const h = n.sub ? (wide ? 58 : 52) : (wide ? 46 : 42);
    return [n.id, { ...n, x, y, w, h }];
  }));
  const titleId = nextId('dg-title');
  const descId = nextId('dg-desc');
  const root = svg('svg', { viewBox: `0 0 ${VB[0]} ${VB[1]}`, class: 'dg dg--' + layout, role: 'img', 'aria-labelledby': wide ? `${titleId} ${descId}` : titleId });
  const t = svg('title', { id: titleId }); t.textContent = d.heading;
  const ds = svg('desc', { id: descId }); ds.textContent = d.steps.join(' ');
  root.append(t, ds);

  /* Where the line from inside a box toward (tx, ty) leaves the box */
  const exit = (b, tx, ty) => {
    const dx = tx - b.x, dy = ty - b.y;
    if (!dx && !dy) return [b.x, b.y];
    const s = Math.min(dx ? (b.w / 2 + 3) / Math.abs(dx) : Infinity, dy ? (b.h / 2 + 3) / Math.abs(dy) : Infinity);
    return [b.x + dx * s, b.y + dy * s];
  };
  const links = svg('g', { class: 'dg-links' });
  const labels = svg('g', { class: 'dg-labels' });
  d.links.forEach((l) => {
    const a = nodes.get(l.from), b = nodes.get(l.to);
    if (!a || !b) return;
    const via = (l.via && l.via[layout]) || [];
    const pts = [[a.x, a.y], ...via, [b.x, b.y]];
    pts[0] = exit(a, ...pts[1]);
    pts[pts.length - 1] = exit(b, ...pts[pts.length - 2]);
    links.append(svg('path', {
      d: 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L'),
      class: 'dg-link' + (l.style === 'dashed' ? ' dg-link--dashed' : ''),
      'marker-end': 'url(#dg-arrow-' + layout + ')',
    }));
    if (!wide || !l.label) return;
    // Label on the middle of the longest straight piece
    let best = 0, mid = pts[0];
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (len > best) { best = len; mid = [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2]; }
    }
    const lines = l.label.split('\n');
    const lh = 16, padX = 7, padY = 4;
    const w = Math.max(...lines.map((s) => s.length)) * 7.1 + padX * 2;
    const h = lines.length * lh + padY * 2;
    const g = svg('g', { class: 'dg-label' });
    g.append(svg('rect', { x: mid[0] - w / 2, y: mid[1] - h / 2, width: w, height: h, rx: 4 }));
    lines.forEach((s, i) => {
      const tx = svg('text', { x: mid[0], y: mid[1] - h / 2 + padY + lh * (i + 0.78) });
      tx.textContent = s;
      g.append(tx);
    });
    labels.append(g);
  });

  const defs = svg('defs');
  const marker = svg('marker', { id: 'dg-arrow-' + layout, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
  marker.append(svg('path', { d: 'M0 0 L10 5 L0 10 z', class: 'dg-arrowhead' }));
  defs.append(marker);
  root.append(defs, links);

  const boxes = svg('g', { class: 'dg-nodes' });
  nodes.forEach((n) => {
    const g = svg('g', { class: 'dg-node' + (n.kind ? ' dg-node--' + n.kind : '') });
    g.append(svg('rect', { x: n.x - n.w / 2, y: n.y - n.h / 2, width: n.w, height: n.h, rx: 5 }));
    const main = svg('text', { x: n.x, y: n.sub ? n.y - 3 : n.y + 5, class: 'dg-node-label' });
    main.textContent = n.label;
    g.append(main);
    if (n.sub) {
      const sub = svg('text', { x: n.x, y: n.y + 15, class: 'dg-node-sub' });
      sub.textContent = n.sub;
      g.append(sub);
    }
    boxes.append(g);
  });
  root.append(boxes, labels);
  return root;
}
spots('diagram').forEach((fig) => {
  const holder = el('div', { class: 'dg-holder' });
  const steps = el('ol', { class: 'dg-steps' }, ...MANTA.diagram.steps.map((s) => el('li', { text: s })));
  fig.replaceChildren(holder, steps);
  const mq = window.matchMedia('(max-width: 700px)');
  const render = () => {
    holder.replaceChildren(drawDiagram(fig, mq.matches ? 'tall' : 'wide'));
    fig.classList.toggle('dg-is-tall', mq.matches);
  };
  render();
  mq.addEventListener('change', render);
});

/* ── Parts table ──────────────────────────────────────────── */
spots('parts').forEach((n) => {
  const head = el('tr', {}, el('th', { scope: 'col', text: 'Part' }), el('th', { scope: 'col', text: 'Qty' }), el('th', { scope: 'col', text: 'What it does' }));
  const rows = MANTA.parts.rows.map((r) => el('tr', {},
    el('th', { scope: 'row', class: 'gs-parts-part', text: r.part }),
    el('td', { class: 'gs-parts-qty', text: String(r.qty) }),
    el('td', { class: 'gs-parts-what', text: r.what })));
  n.replaceChildren(el('table', { class: 'gs-parts' }, el('thead', {}, head), el('tbody', {}, ...rows)));
});

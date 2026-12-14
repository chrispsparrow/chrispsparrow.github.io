'use strict';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH   = window.matchMedia('(hover: none)').matches;
/* Shared with the anchor links: SOON.show(card) scrolls the Coming soon row to
   a card. Filled in by the Coming soon row code further down. */
const SOON    = {};
/* KEYBOARD.on is true after a Tab press and false after a click or tap, so
   focus handlers can tell keyboard focus from a click. Used by the Coming soon
   row and the 3D viewers below. */
const KEYBOARD = { on: false };
document.addEventListener('keydown', (e) => { if (e.key === 'Tab') KEYBOARD.on = true; }, true);
document.addEventListener('pointerdown', () => { KEYBOARD.on = false; }, true);

/* ── INTRO ───────────────────────────────────────────────── */
/* The tuna-eye video plays over the page. The instant it ends, or the
   instant someone clicks, taps, scrolls or presses a key, the overlay goes
   and the site is just there, so the hero's fish (js/fish-logo.js) show up
   on that same frame. Until 2026-12-14 the site grew in through a clip-path
   circle centered on the middle of the whole page, far below the window,
   which kept the screen black for a second or more after the video. */
(function () {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  document.body.classList.add('intro-active');

  const el       = document.getElementById('intro');
  const siteWrap = document.getElementById('site-wrap');
  const video    = el ? el.querySelector('.intro-video') : null;

  /* Tells the hero the site is showing (js/fish-logo.js starts its fish then).
     Fires exactly once. */
  let doneFired = false;
  const fireDone = () => {
    if (!doneFired) { doneFired = true; document.dispatchEvent(new Event('intro-done')); }
  };

  /* The site shows at once. The classes change first, so the fish measure
     the page as it will look, and the browser paints it all in one frame.
     The video stops too, so a hidden one never keeps decoding (pausing before
     it starts also cancels its autoplay, which matters on the return path). */
  const show = () => {
    if (video) video.pause();
    if (el) el.classList.add('gone');
    if (siteWrap) siteWrap.classList.add('revealed');
    document.body.classList.remove('intro-active');
    fireDone();
  };

  if (!el || REDUCED) { show(); return; }

  /* Only play the intro on a fresh entry or a reload of the main page, never
     when returning from one of our own project pages (e.g. clicking the name or
     "← Selected Work"). We detect that via the referrer being a /projects/ page,
     the Flight Console or the ground station page. The fish intro runs the
     same way either way. */
  let cameFromProject = false;
  try {
    if (document.referrer) {
      const ref = new URL(document.referrer);
      cameFromProject = ref.origin === location.origin &&
        (ref.pathname.includes('/projects/') || ref.pathname.includes('/flight-console/') ||
         ref.pathname.includes('/ground-station/'));
    }
  } catch (_) { /* malformed referrer, treat as fresh entry */ }
  if (cameFromProject) { show(); return; }

  /* Tunaload9.mp4 fades to black and is fully black for its last 0.1 s
     (measured 2026-12-14), so the video counts as over from there */
  const BLACK_TAIL = 0.1;

  let over = false;
  let safetyTimer = null;
  const end = () => {
    if (over) return;
    over = true;
    clearTimeout(safetyTimer);
    show();
  };

  /* Safety: end if the video never ends (stall / error / missing) */
  safetyTimer = setTimeout(end, 4000);

  if (video) {
    video.addEventListener('ended', end, { once: true });
    video.addEventListener('error', end, { once: true });  /* all sources failed */
    if ('requestVideoFrameCallback' in video) {
      const watch = (now, frame) => {
        if (over) return;
        if (video.duration && frame.mediaTime >= video.duration - BLACK_TAIL) end();
        else video.requestVideoFrameCallback(watch);
      };
      video.requestVideoFrameCallback(watch);
    }
    const pp = video.play();
    if (pp !== undefined) pp.catch(end);  /* autoplay blocked */
  } else {
    end();
  }

  /* Any user input skips the rest of the video */
  document.addEventListener('keydown',    end, { once: true });
  document.addEventListener('wheel',      end, { once: true, passive: true });
  document.addEventListener('touchstart', end, { once: true, passive: true });
  document.addEventListener('click',      end, { once: true });
})();

/* ── MENU: THE TUNA TAIL ─────────────────────────────────── */
/* The small tuna tail in the bottom left corner of every page is the way
   home, and the page links fan up out of it:
     - a click or a tap on it goes to the home page. On the home page it
       scrolls smoothly back to the top, or reloads the page when it's
       already at the top
     - with a mouse, pointing at it opens the links and moving away closes them
     - from the keyboard, tabbing to it opens them, Enter on it goes home,
       Tab goes through the links, and Escape or tabbing out closes them
     - on a phone (touch, no hover) the links never open. A tap on the tail
       only ever goes home
   Nothing it shouldn't cover sits under it: when a link, a button or another
   control scrolls in under its corner, it moves up just clear of it
   (--fnav-lift), and the same goes for map and picture credits, which have
   to stay readable. When that would take it too far up (a stack of them), it
   fades away until the spot is clear again. A big control, like a project
   card or the flight chart, still works with a corner of it covered, so the
   button stays put over those. */
(function () {
  const nav = document.getElementById('fnav');
  if (!nav) return;
  const btn  = nav.querySelector('.fnav-btn');
  const menu = nav.querySelector('.fnav-menu');
  if (!btn || !menu) return;
  const links = Array.from(menu.querySelectorAll('a'));
  // --d is each link's distance from the button, for the fan's stagger
  links.forEach((a, i) => a.style.setProperty('--d', String(links.length - 1 - i)));
  nav.classList.add('is-ready');   // from here on the script opens it, not the CSS fallback

  const PHONE = window.matchMedia('(hover: none) and (pointer: coarse)');

  let open = false, closeTimer = 0, quiet = false;
  const set = (on) => {
    clearTimeout(closeTimer);
    closeTimer = 0;
    if (on && PHONE.matches) return;       // a phone never gets the links
    if (on === open) return;
    open = on;
    nav.classList.toggle('is-open', on);
    btn.setAttribute('aria-expanded', String(on));
    if (!on) place();
  };
  const closeSoon = () => { clearTimeout(closeTimer); closeTimer = setTimeout(() => set(false), 300); };

  nav.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') set(true); });
  nav.addEventListener('pointerleave', (e) => {
    // keyboard focus inside keeps it open after the mouse leaves
    if (e.pointerType === 'mouse' && !nav.querySelector(':focus-visible')) closeSoon();
  });
  // keyboard focus on the tail opens the links (the focus a click gives doesn't)
  btn.addEventListener('focus', () => { if (!quiet && btn.matches(':focus-visible')) set(true); });

  /* Going home. On the other pages the tail is a plain link to the home page.
     On the home page it scrolls back to the top, or reloads the page when
     it's already there (without any #section in the address, so the reload
     starts at the top too). With a modifier key a click still opens a tab. */
  const bare = (path) => path.replace(/index\.html$/, '');
  const onHome = bare(new URL(btn.href, location.href).pathname) === bare(location.pathname);
  btn.addEventListener('click', (e) => {
    set(false);
    if (!onHome || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (window.scrollY > 1) {
      window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    } else {
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      location.reload();
    }
  });
  links.forEach((a) => a.addEventListener('click', () => set(false)));
  document.addEventListener('pointerdown', (e) => { if (open && !nav.contains(e.target)) set(false); }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !open) return;
    const inside = nav.contains(document.activeElement);
    set(false);
    // back on the tail, closed (Tab moves on, Shift and Tab then Tab opens it again)
    if (inside) { quiet = true; btn.focus(); quiet = false; }
  });
  nav.addEventListener('focusout', (e) => { if (open && !nav.contains(e.relatedTarget)) set(false); });

  /* Keeping clear of the page: look at what shows at a few points over the
     button's resting spot (plus a small margin). If any of it is a control,
     lift the button just above the highest one, and check again there. */
  const CONTROL = 'a[href], button, input, select, textarea, summary, label, [role="button"], [role="tab"], [role="slider"], [tabindex]:not([tabindex="-1"])'
    + ', [class*="credit"], .leaflet-control-attribution';   // credits count too
  const MARGIN = 8, MAX_LIFT = 120;
  const BIG = 160;                         // a control this tall or taller is a card or a chart
  let lift = 0, tucked = false;
  const controlAt = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (nav.contains(el)) continue;
      const c = el.closest(CONTROL);       // only what actually shows there counts
      return c && c.getBoundingClientRect().height < BIG ? c : null;
    }
    return null;
  };
  // how far up the button shows right now, part way through its move included
  const shownLift = () => {
    const m = getComputedStyle(nav).transform.match(/-?[\d.e]+/g);
    return m && m.length === 6 ? -parseFloat(m[5]) : 0;
  };
  // the highest top edge of any control under a box (left, top, right, bottom), or Infinity.
  // The points are at most 16 px apart across and 12 px down, so even a one-line text
  // link can't slip between them.
  const highestControl = (l, t, r, b) => {
    let top = Infinity;
    const cols = Math.ceil((r - l) / 16), rows = Math.ceil((b - t) / 12);
    for (let i = 0; i <= cols; i++) {
      for (let j = 0; j <= rows; j++) {
        const c = controlAt(l + (r - l) * i / cols, t + (b - t) * j / rows);
        if (c) top = Math.min(top, c.getBoundingClientRect().top);
      }
    }
    return top;
  };
  function place() {
    if (open) return;                      // it never moves while the links are out
    const rest = btn.getBoundingClientRect();
    const restBottom = rest.bottom + shownLift();  // where it is with no lift
    let want = 0;
    for (let k = 0; k < 4; k++) {
      const b = restBottom - want, t = b - rest.height;
      const top = highestControl(rest.left - MARGIN, t - MARGIN, rest.right + MARGIN, b + MARGIN);
      if (top === Infinity) break;
      want = restBottom - (top - MARGIN);
      if (want > MAX_LIFT) break;
    }
    const tuck = want > MAX_LIFT;
    const next = tuck ? 0 : Math.max(0, Math.round(want));
    if (next !== lift) { lift = next; nav.style.setProperty('--fnav-lift', lift + 'px'); }
    if (tuck !== tucked) { tucked = tuck; nav.classList.toggle('is-tucked', tuck); }
  }
  let raf = 0;
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; place(); }); };
  window.addEventListener('scroll', later, { passive: true });
  window.addEventListener('resize', later);
  document.addEventListener('click', () => setTimeout(later, 450), true);    // a click can open or move things
  document.addEventListener('transitionend', later, true);                   // so can the page's own animations
  document.addEventListener('animationend', later, true);
  setInterval(() => { if (!document.hidden) place(); }, 1000);               // and anything else, within a second
  window.addEventListener('load', later);
  later();
})();

/* ── ANCHOR SCROLL OFFSET ────────────────────────────────── */
(function () {
  /* Document offset via the offsetTop chain. A sticky element's offsetTop moves
     with it while it's pinned, so for one of those, start from the element
     before it (sticky too, for #work) and add that element's height, or from
     the top of its parent if it comes first. That gives its spot in the normal
     page flow no matter how far down the page you are. */
  const isSticky = (el) => getComputedStyle(el).position === 'sticky';
  const docTop = (el) => {
    if (isSticky(el)) {
      let prev = el.previousElementSibling;
      while (prev && !prev.offsetParent) prev = prev.previousElementSibling;
      const parent = el.parentElement;
      return prev ? docTop(prev) + prev.offsetHeight
                  : docTop(parent) + parseFloat(getComputedStyle(parent).paddingTop);
    }
    /* Inside a sticky element (a Coming soon card in #work), that element's
       offsetTop moves with the scroll too, so use its flow spot from there. */
    let y = 0;
    for (let p = el; p; p = p.offsetParent) {
      if (p !== el && isSticky(p)) return y + docTop(p);
      y += p.offsetTop;
    }
    return y;
  };
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href').slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      /* #work is the sticky Projects band: land exactly at its flow top so
         it pins and fully covers the hero (no leftover sliver). Other
         sections land a little below the top of the window. */
      const gap = (id === 'work') ? 0 : 32;
      /* Coming soon cards get a scroll-margin-top (set below) so the scroll
         stops where #work pins, before the avionics panel covers them. */
      const margin = (id === 'work') ? 0 : (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
      const top = Math.max(0, docTop(target) - gap - margin);
      /* A card in the sideways Coming soon row: scroll the row to it too */
      if (SOON.show) SOON.show(target);
      window.scrollTo({ top, behavior: 'smooth' });
      history.pushState(null, '', '#' + id);
    });
  });
})();

/* ── PROJECTS PIN AND COMING SOON ROW ────────────────────── */
/* #work holds the Coming soon cards. --work-pin (window height minus band
   height, never above 0) makes it pin once its bottom reaches the bottom of
   the window, and then the avionics panel slides up over it. The page never
   waits: it keeps scrolling down at its normal pace.
   On wide screens (.soon-scroll) the cards sit in one row that scrolls
   sideways. Only the visitor moves it (trackpad or Shift+wheel while over
   it). Scrolling the page down leaves it where it is.
   Each card also gets a scroll-margin-top so a link to it (like
   ../#ground-station) stops where the band pins, instead of scrolling far
   enough that the avionics panel covers the card. */
(function () {
  const work = document.getElementById('work');
  if (!work) return;
  const track = work.querySelector('.coming-soon-grid');
  const cards = work.querySelectorAll('.soon-card[id]');
  const WIDE  = window.matchMedia('(min-width: 901px)');   // same width where the panels start pinning
  let yCover = Infinity;   // page scroll where the avionics panel reaches the row's bottom

  const pinned = () => getComputedStyle(work).position === 'sticky';

  /* Top of #work in the page flow (its own top moves while it's pinned) */
  const flowTop = () => {
    let y = 0;
    for (let s = work.previousElementSibling; s; s = s.previousElementSibling) y += s.offsetHeight;
    const p = work.parentElement;
    return p.getBoundingClientRect().top + window.scrollY + parseFloat(getComputedStyle(p).paddingTop) + y;
  };

  /* Scroll the row so a card's left edge lines up with the first card's usual
     spot. The anchor links above call this, so a link to a card shows it. */
  SOON.show = (card) => {
    if (!card || !track || !track.contains(card) || !work.classList.contains('soon-scroll')) return;
    const x = card.getBoundingClientRect().left - track.getBoundingClientRect().left
      + track.scrollLeft - parseFloat(getComputedStyle(track).paddingLeft);
    track.scrollTo({ left: x, behavior: REDUCED ? 'auto' : 'smooth' });
  };

  const layout = () => {
    work.classList.toggle('soon-scroll', WIDE.matches && !!track);
    const ih = window.innerHeight;
    const bandH = work.offsetHeight;
    const pin = Math.min(0, ih - bandH);
    work.style.setProperty('--work-pin', pin + 'px');

    if (track) {
      const rowTop = track.getBoundingClientRect().top - work.getBoundingClientRect().top;   // inside the band
      yCover = flowTop() + bandH - pin - (rowTop + track.offsetHeight);
    }

    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const stuck = pinned();
    cards.forEach(c => {
      let t = 0;   // the card's top inside the band
      for (let p = c; p && p !== work; p = p.offsetParent) t += p.offsetTop;
      c.style.scrollMarginTop = stuck ? Math.max(0, t + pin - pad) + 'px' : '';
    });
  };

  window.addEventListener('resize', layout);
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(work);
  layout();

  if (track) track.addEventListener('focusin', (e) => {
    /* Chrome won't scroll the row for a link that's partly in view, so when
       the focused link is cut off at an edge, scroll its card into view */
    const r = e.target.getBoundingClientRect(), t = track.getBoundingClientRect();
    if (r.left < t.left || r.right > t.right) SOON.show(e.target.closest('.soon-card'));
    /* Shift+Tab back into the row while the avionics panel covers it: scroll
       up to where the row shows. Keyboard focus only: a click on the 3D Manta
       board focuses it too, and moving the page then would cut the drag short. */
    if (pinned() && window.scrollY > yCover && KEYBOARD.on) window.scrollTo({ top: yCover - 40 });
  });
})();

/* ── HERO PARALLAX ───────────────────────────────────────── */
/* The hero content drifts opposite the cursor. It eases toward its target
   each frame, so the bigger movement glides instead of snapping. */
(function () {
  if (REDUCED) return;
  const content = document.querySelector('#hero .hero-content');
  if (!content) return;

  const RANGE = 40;    // px of travel across the whole screen (±20px from center)
  const EASE  = 0.08;  // share of the remaining distance covered each frame
  let tx = 0, ty = 0, x = 0, y = 0, running = false;

  const step = () => {
    x += (tx - x) * EASE;
    y += (ty - y) * EASE;
    content.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    if (Math.abs(tx - x) > 0.05 || Math.abs(ty - y) > 0.05) requestAnimationFrame(step);
    else running = false;
  };

  document.addEventListener('mousemove', (e) => {
    tx = (e.clientX / window.innerWidth  - 0.5) * -RANGE;
    ty = (e.clientY / window.innerHeight - 0.5) * -RANGE;
    if (!running) { running = true; requestAnimationFrame(step); }
  });
})();

/* ── HERO ENTRANCE (staggered fade after loader) ─────────── */
(function () {
  if (REDUCED) return;
  const frame = document.querySelector('.hero-frame');
  if (!frame) return;
  const enter = () => frame.classList.add('hero-enter');
  /* Coming back from a project page, the intro has already handed off by the
     time this runs, so the title fades in the same way as on a first visit. */
  const wrap = document.getElementById('site-wrap');
  if (wrap && wrap.classList.contains('revealed')) enter();
  else document.addEventListener('intro-done', enter, { once: true });
})();

/* ── HERO CURTAIN FADE ───────────────────────────────────── */
/* As #work rises over the sticky hero, gently fade + scale the hero frame
   so it feels covered rather than abruptly hidden. Skipped for reduced
   motion (falls back to a plain sticky curtain with no fade). */
(function () {
  if (REDUCED) return;
  const hero  = document.getElementById('hero');
  const frame = document.querySelector('.hero-frame');
  if (!hero || !frame) return;

  let raf = false;
  const update = () => {
    raf = false;
    const h = window.innerHeight || 1;
    const p = Math.min(Math.max(window.scrollY / (h * 0.85), 0), 1);
    frame.style.opacity   = String(1 - p);
    frame.style.transform = `scale(${1 - p * 0.06})`;
  };
  const onScroll = () => {
    if (raf) return;
    raf = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  update();
})();

/* ── SCROLL REVEAL ───────────────────────────────────────── */
(function () {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;
  if (REDUCED) { els.forEach(e => e.classList.add('visible')); return; }
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('visible'); obs.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  els.forEach(e => obs.observe(e));
})();

/* ── PROJECT CARD TOUCH-SWAP ─────────────────────────────── */
(function () {
  if (!TOUCH) return;
  document.querySelectorAll('.project-card[data-swap]').forEach(card => {
    card.addEventListener('click', (e) => {
      e.preventDefault();
      const was = card.classList.contains('tapped');
      document.querySelectorAll('.project-card').forEach(c => c.classList.remove('tapped'));
      if (was) {
        window.location.href = card.href;
      } else {
        card.classList.add('tapped');
      }
    });
  });
})();

/* ── COPY TO CLIPBOARD ───────────────────────────────────── */
(function () {
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        const orig = btn.textContent;
        btn.textContent = 'Copied!';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = orig; btn.classList.remove('copied'); }, 2000);
      } catch (_) {
        /* clipboard blocked — no-op */
      }
    });
  });
})();

/* ── COMPARISON SLIDER ───────────────────────────────────── */
(function () {
  document.querySelectorAll('.compare-wrap').forEach(wrap => {
    const clip   = wrap.querySelector('.compare-after-clip');
    const handle = wrap.querySelector('.compare-handle');
    if (!clip || !handle) return;

    let dragging = false;

    const setPos = (clientX) => {
      const r = wrap.getBoundingClientRect();
      const pct = Math.min(Math.max((clientX - r.left) / r.width, 0), 1);
      clip.style.clipPath = `inset(0 ${(1 - pct) * 100}% 0 0)`;
      handle.style.left   = `${pct * 100}%`;
    };

    wrap.addEventListener('mousedown',  (e) => { dragging = true; setPos(e.clientX); e.preventDefault(); });
    document.addEventListener('mousemove', (e) => { if (dragging) setPos(e.clientX); });
    document.addEventListener('mouseup',   ()  => { dragging = false; });

    wrap.addEventListener('touchstart', (e) => { dragging = true; setPos(e.touches[0].clientX); }, { passive: true });
    document.addEventListener('touchmove', (e) => { if (dragging) setPos(e.touches[0].clientX); }, { passive: true });
    document.addEventListener('touchend',  ()  => { dragging = false; });
  });
})();

/* ── BOARD HOTSPOTS ──────────────────────────────────────── */
(function () {
  const pts = document.querySelectorAll('.hotspot-pt');
  if (!pts.length) return;

  pts.forEach(pt => {
    pt.addEventListener('click', (e) => {
      e.stopPropagation();
      const was = pt.classList.contains('active');
      pts.forEach(p => p.classList.remove('active'));
      if (!was) pt.classList.add('active');
    });
  });

  document.addEventListener('click', () => pts.forEach(p => p.classList.remove('active')));
})();

/* ── BUILD LOG KEYBOARD NAV ──────────────────────────────── */
(function () {
  document.querySelectorAll('.build-log').forEach(g => {
    g.setAttribute('tabindex', '0');
    g.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { g.scrollBy({ left:  320, behavior: 'smooth' }); e.preventDefault(); }
      if (e.key === 'ArrowLeft')  { g.scrollBy({ left: -320, behavior: 'smooth' }); e.preventDefault(); }
    });
  });
})();

/* ── AVIONICS 3D VIEWER ──────────────────────────────────── */
/* Every 3D board viewer (model-viewer.board-viewer): the Dogtooth board on the
   home page and the Manta board on the home page card and the ground station
   page. Each one's RESET goes back to its own starting camera, read from its
   camera-orbit and field-of-view attributes before anyone touches it. The model
   and lighting are set in js/board-viewers.js. */
document.querySelectorAll('model-viewer.board-viewer').forEach(function (mv) {
  const panel    = mv.closest('.card-viewer');
  /* The hint and RESET sit inside the viewer, except on the home card's Manta
     board, which has no box and keeps them in a line under its caption. */
  const holder   = mv.closest('figure') || mv;
  const hint     = mv.querySelector('.av-hint') || holder.querySelector('.av-hint');
  const progress = mv.querySelector('.av-progress');
  const fill     = mv.querySelector('.av-progress-fill');
  const resetBtn = mv.querySelector('.av-reset') || holder.querySelector('.av-reset');

  let DEFAULT_ORBIT  = mv.getAttribute('camera-orbit');
  let DEFAULT_FOV    = mv.getAttribute('field-of-view');
  let DEFAULT_TARGET = mv.getAttribute('camera-target');
  /* js/board-viewers.js runs after this and sets the Manta viewers' starting
     camera from js/manta-data.js, so read it again once the model has loaded
     (before anyone can drag it). Dogtooth's attributes never change, so its
     values stay the same. */
  mv.addEventListener('load', () => {
    DEFAULT_ORBIT  = mv.getAttribute('camera-orbit');
    DEFAULT_FOV    = mv.getAttribute('field-of-view');
    DEFAULT_TARGET = mv.getAttribute('camera-target');
  }, { once: true });

  /* A viewer without a tabindex of its own (the Manta ones) leaves the Tab
     stop to model-viewer's inner element, the one that turns the board with
     the arrow keys, so there's one stop instead of two. That inner element
     can't show our focus ring, so .kb-focus draws the same ring on the viewer
     while it has keyboard focus. The Dogtooth viewer keeps its tabindex. */
  if (!mv.hasAttribute('tabindex')) {
    mv.addEventListener('focusin', (e) => mv.classList.toggle('kb-focus', KEYBOARD.on && e.target === mv));   // not when RESET has focus
    mv.addEventListener('focusout', () => mv.classList.remove('kb-focus'));
  }

  /* Reduced motion: no auto-rotate, no camera easing. */
  if (REDUCED) {
    mv.removeAttribute('auto-rotate');
    mv.setAttribute('interaction-prompt', 'none');
  }

  /* Download progress → thin gold bar. */
  mv.addEventListener('progress', (e) => {
    const p = e.detail.totalProgress;
    if (fill) fill.style.width = (p * 100) + '%';
    if (progress && p === 1) progress.classList.add('done');
  });

  /* Reveal RESET once the model is ready. */
  mv.addEventListener('load', () => { panel && panel.classList.add('loaded'); });

  /* Fade the "DRAG TO ROTATE" hint after the first real interaction. */
  const hideHint = () => hint && hint.classList.add('hidden');
  mv.addEventListener('pointerdown', hideHint, { once: true });
  mv.addEventListener('camera-change', (e) => {
    if (e.detail && e.detail.source === 'user-interaction') hideHint();
  });

  /* Desktop scroll-wheel must scroll the PAGE, not zoom the model.
     Stop the event before model-viewer's internal handler sees it, but
     don't preventDefault, so normal page scrolling continues.
     Touch pinch-zoom uses touch events, so it is unaffected. */
  mv.addEventListener('wheel', (e) => { e.stopImmediatePropagation(); }, { capture: true });

  /* RESET → smoothly return to the default three-quarter view. */
  if (resetBtn) {
    resetBtn.addEventListener('click', (e) => {
      e.preventDefault();
      mv.setAttribute('camera-orbit', DEFAULT_ORBIT);
      mv.setAttribute('field-of-view', DEFAULT_FOV);
      if (DEFAULT_TARGET) mv.setAttribute('camera-target', DEFAULT_TARGET);
      if (REDUCED && typeof mv.jumpCameraToGoal === 'function') mv.jumpCameraToGoal();
    });
  }
});

/* ── FLIGHT CONSOLE PICTURE ──────────────────────────────── */
/* The link over the picture is for a mouse click or a tap, and it is hidden
   from screen readers, so it must never hold focus. A click still opens the
   console.
   The picture waits in data-src. The panel sits close to the top of the page,
   inside the distance where Chrome starts a lazy image early, so loading="lazy"
   alone would fetch it at page load on a short window. It loads once the panel
   is within one window height of the screen instead. */
(function () {
  const open = document.querySelector('.console-open');
  if (open) open.addEventListener('mousedown', (e) => e.preventDefault());

  const pic = document.querySelector('.console-pic[data-src]');
  if (!pic) return;
  const load = () => { pic.src = pic.dataset.src; pic.removeAttribute('data-src'); };
  if (!('IntersectionObserver' in window)) { load(); return; }
  const io = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); load(); }
  }, { rootMargin: '0px 0px 100% 0px' });
  io.observe(pic.closest('.panel') || pic);
})();

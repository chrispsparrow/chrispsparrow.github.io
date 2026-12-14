'use strict';

/* ── GROUND STATION PAGE: THE HERO ───────────────────────────
   1. The cycling frames. The hero is a still background (the whole starter
      render) with three hardware-only frames on top (omnis, starter, yagis,
      transparent everywhere else). Every 2 seconds the next frame fades in
      over 0.5s (the transition in css/ground-station.css) on top of the
      current one, which stays fully shown until the fade is done. Markup
      order sets the order: omnis, starter, yagis, then around again. It
      starts on the starter frame, which matches the background.
      - Starts only once the background and all three frames have loaded and
        decoded, so a switch never shows a blank or half-drawn frame. A frame
        that isn't ready yet (say the phone was just turned and the other
        size is loading) is skipped until it is.
      - Pauses while the tab is hidden or the hero is scrolled out of view.
      - With reduced motion it never runs, and CSS shows only the starter.
   2. The nav. While any of the hero is still under the nav, the body keeps
      .gs-nav-hero (light nav text over the photo). Past the hero it's
      removed and the nav is the usual cream one. */
(function () {
  const hero = document.querySelector('.gs-hero');
  if (!hero) return;
  const nav    = document.getElementById('nav');
  const frames = Array.from(hero.querySelectorAll('.gs-frame'));
  const layers = Array.from(hero.querySelectorAll('.gs-layer img'));   // background and frames

  const STEP_MS = 2000;   // how long each frame stays up
  const FADE_MS = 500;    // same as the CSS transition
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  let at = Math.max(0, frames.findIndex(f => f.classList.contains('is-on')));
  let timer = 0, cleanup = 0, ready = false, inView = true;

  const shown = (pic) => { const img = pic.querySelector('img'); return img.complete && img.naturalWidth > 0; };

  const advance = () => {
    const nextAt = (at + 1) % frames.length;
    if (!shown(frames[nextAt])) return;          // try again next time
    const cur = frames[at], next = frames[nextAt];
    at = nextAt;
    clearTimeout(cleanup);
    frames.forEach(f => { if (f !== cur) f.classList.remove('is-prev'); });
    cur.classList.replace('is-on', 'is-prev');   // stays shown underneath
    next.classList.add('is-on');                 // fades in on top
    cleanup = setTimeout(() => cur.classList.remove('is-prev'), FADE_MS + 50);
  };

  const start = () => {
    if (timer || !ready || still.matches || document.hidden || !inView || frames.length < 2) return;
    timer = setInterval(advance, STEP_MS);
  };
  const stop = () => { clearInterval(timer); timer = 0; };

  const loaded = (img) => (img.decode ? img.decode() : Promise.resolve()).catch(() => {});
  Promise.all(layers.map(loaded)).then(() => {
    if (!layers.every(img => img.complete && img.naturalWidth > 0)) return;   // something failed: keep the still
    ready = true;
    start();
  });

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  still.addEventListener('change', () => (still.matches ? stop() : start()));

  /* Hero position: the nav style and the scrolled-away pause */
  const check = () => {
    const bottom = hero.getBoundingClientRect().bottom;
    document.body.classList.toggle('gs-nav-hero', bottom > (nav ? nav.offsetHeight : 64));
    const was = inView;
    inView = bottom > 0;
    if (inView !== was) (inView ? start() : stop());
  };
  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check);
  check();
})();

/* ── GROUND STATION PAGE: THE TWO VIEWS ──────────────────────
   System (the project, Manta and Remora) and Electronics (the Manta board)
   sit side by side in .gs-views, and the tabs under the hero pick one. The
   chosen view slides in from its side (CSS does the sliding) and the other
   one is made inert, so it is out of the Tab order and hidden from screen
   readers. Ways to switch:
     - the tabs: click, or the arrow keys, Home and End once a tab has focus
     - the "See the electronics" and "Back to the system" buttons
     - a link on the page to #manta-board, #electronics, #system or anything
       else in the view that isn't showing
     - a sideways swipe on a touch screen (a clear sideways flick, not a
       scroll), except on the 3D board, where a drag turns the board, and on
       the layout pictures
     - a sideways two-finger swipe on a trackpad (one switch for each swipe),
       except on the 3D board, where it turns the board
     - #electronics or #manta-board in the address opens the page on
       Electronics without the slide
   After a switch, if the tabs are off screen or in the lower part of it
   (where they sit on the first screen), the page scrolls so they're right
   under the nav, and the new view starts at its top. The address keeps #electronics
   while that view is open (replaced, not added to the history). */
(function () {
  const bar   = document.querySelector('.gs-switch');
  const views = document.querySelector('.gs-views');
  if (!bar || !views) return;
  const tabs   = Array.from(bar.querySelectorAll('[role="tab"]'));
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  if (panels.some((p) => !p)) return;
  const nav   = document.getElementById('nav');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ids   = panels.map((p) => p.id);            // ['system', 'electronics']
  let at = 0;

  const indexFor = (hash) => {
    const id = (hash || '').replace('#', '');
    if (!id) return -1;
    if (ids.includes(id)) return ids.indexOf(id);
    const target = document.getElementById(id);
    const panel = target && target.closest('.gs-panel');
    return panel ? panels.indexOf(panel) : -1;
  };

  /* The bar that pins under the nav (see the note in ground-station/index.html).
     While it is pinned the tabs are out of the page, so every position below
     is where the tabs would be in the page: the slot's top plus offset. */
  const slot   = document.querySelector('.gs-switch-slot');
  const pinBar = document.querySelector('.gs-switch-bar');
  const navH = () => (nav ? nav.offsetHeight : 64);
  let offset = 0, pinned = false;
  const tabsTop = () => (slot ? slot.getBoundingClientRect().top + offset : bar.getBoundingClientRect().top);
  const pin = () => {
    if (!slot || !pinBar) return;
    const h = navH();
    document.documentElement.style.setProperty('--gs-nav-h', h + 'px');
    const want = tabsTop() < h;
    if (want !== pinned) { pinned = want; pinBar.classList.toggle('is-pinned', want); }
  };
  // How far the tabs sit below the slot's top, and the room they take up, so
  // the slot can keep that room while the bar is pinned. Again on resize, when
  // the fonts arrive and once the page has loaded.
  const measure = () => {
    if (!slot || !pinBar) return;
    pinBar.classList.remove('is-pinned');
    pinned = false;
    slot.style.height = '';
    offset = bar.getBoundingClientRect().top - slot.getBoundingClientRect().top;
    slot.style.height = slot.offsetHeight + 'px';
    pin();
  };

  const barInView = () => {
    const top = tabsTop();
    return top >= navH() - 2 && top < window.innerHeight - bar.offsetHeight;
  };
  const gap = () => tabsTop() - navH() - 8;
  let realign = 0;
  const scrollToBar = (smooth) => {
    // 'instant', not 'auto': the site's CSS makes 'auto' scroll smoothly
    const go = (sm) => window.scrollTo({ top: Math.max(0, window.scrollY + gap()), behavior: sm && !still.matches ? 'smooth' : 'instant' });
    go(smooth);
    // The nav gets shorter (0.3s) once the page is past the hero, which leaves
    // the tabs a little low. Line them up again once the scroll has ended and
    // the nav has settled, unless the reader has scrolled somewhere else by
    // then. (A timer stands in where the scrollend event doesn't exist.)
    clearTimeout(realign);
    let done = false;
    const again = () => {
      if (done) return;
      done = true;
      window.removeEventListener('scrollend', again);
      clearTimeout(realign);
      realign = setTimeout(() => {
        const g = gap();
        if (Math.abs(g) > 2 && Math.abs(g) < 48) go(true);
      }, 320);
    };
    if ('onscrollend' in window) window.addEventListener('scrollend', again);
    realign = setTimeout(again, smooth ? 1600 : 450);
  };

  const show = (i, opts = {}) => {
    const { instant = false, focusTab = false, keepHash = false } = opts;
    if (i < 0 || i >= panels.length) return;
    const changed = i !== at;
    views.classList.toggle('is-instant', instant);
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i));
      t.tabIndex = k === i ? 0 : -1;
    });
    panels.forEach((p, k) => {
      p.classList.toggle('is-active', k === i);
      p.inert = k !== i;
    });
    at = i;
    // A sideways swipe toward the view on the left is the page's, not Back
    document.documentElement.classList.toggle('gs-swipe-left', i > 0);
    if (!keepHash) {
      const url = location.pathname + location.search + (i ? '#' + ids[i] : '');
      history.replaceState(history.state, '', url);
    }
    if (focusTab) tabs[i].focus({ preventScroll: true });
    // The tabs sit at the bottom of the first screen, so a switch from there
    // would change almost nothing in sight: bring them up under the nav when
    // they're off screen or low on it, so the new view shows
    if (changed && (!barInView() || tabsTop() > window.innerHeight * 0.35)) scrollToBar(!instant);
    // Let anything that waits for scrolling (the reveal fade-ins, the nav)
    // look again now that different content is on screen
    requestAnimationFrame(() => window.dispatchEvent(new Event('scroll')));
    if (instant) {
      void views.offsetWidth;   // apply the jump now, before transitions come back
      requestAnimationFrame(() => views.classList.remove('is-instant'));
    }
  };

  /* Start: both views were stacked until now (no JavaScript look) */
  bar.hidden = false;
  document.querySelectorAll('.gs-next-row').forEach((r) => { r.hidden = false; });
  views.classList.add('is-ready', 'is-instant');
  measure();
  let pinQueued = false;
  window.addEventListener('scroll', () => {
    if (pinQueued) return;
    pinQueued = true;
    requestAnimationFrame(() => { pinQueued = false; pin(); });
  }, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure, { once: true });
  if (document.fonts) document.fonts.ready.then(measure);
  // The nav eases to its shorter height after the page scrolls past 55px
  if (nav) nav.addEventListener('transitionend', pin);
  const startAt = indexFor(location.hash);
  show(startAt < 0 ? 0 : startAt, { instant: true, keepHash: true });
  if (startAt > 0) {
    // The browser jumps to the #anchor itself, and the nav changes height
    // once the hero is gone, so line the tabs up again after both, unless
    // the reader has already started scrolling (or tapped or pressed a key):
    // then the page stays where they took it
    let moved = false;
    const mark = () => { moved = true; };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => window.addEventListener(t, mark, { once: true, passive: true, capture: true }));
    const settle = () => { if (!moved && !barInView()) scrollToBar(false); };
    requestAnimationFrame(() => scrollToBar(false));
    if (document.readyState === 'complete') setTimeout(settle, 350);
    else window.addEventListener('load', () => { if (!moved) scrollToBar(false); setTimeout(settle, 350); }, { once: true });
  }

  /* Tabs */
  tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));
  bar.addEventListener('keydown', (e) => {
    const k = tabs.indexOf(document.activeElement);
    if (k < 0) return;
    let next = -1;
    if (e.key === 'ArrowRight') next = (k + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (k - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    show(next, { focusTab: true });
  });

  /* The buttons at the end of each view, and in-page links. This listens in
     the capture phase, before main.js's own handler on each #link (a smooth
     scroll and a new history entry), and stops it for links that switch views,
     so only show() moves the page. */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-gs-view]');
    if (btn) { show(ids.indexOf(btn.dataset.gsView), { focusTab: true }); return; }
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const k = indexFor(a.getAttribute('href'));
    if (k < 0 || k === at) return;        // a link inside the open view jumps as usual
    e.preventDefault();
    e.stopPropagation();
    show(k, { focusTab: true });
  }, true);
  // A new #anchor typed into the address: the browser has already jumped to
  // it, so open its view and line the tabs up instead
  window.addEventListener('hashchange', () => {
    const k = indexFor(location.hash);
    if (k < 0) return;
    show(k, { keepHash: true });
    scrollToBar(false);
  });

  /* Sideways swipe on a touch screen */
  const NO_SWIPE = 'model-viewer, .gs-board-viewer, .lay, input, textarea, select';
  let sx = 0, sy = 0, st = 0, tracking = false;
  const scrollsSideways = (el) => {
    for (let n = el; n && n !== views; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return true;
    }
    return false;
  };
  views.addEventListener('touchstart', (e) => {
    tracking = e.touches.length === 1 && !e.target.closest(NO_SWIPE) && !scrollsSideways(e.target);
    if (!tracking) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = performance.now();
  }, { passive: true });
  views.addEventListener('touchend', (e) => {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (performance.now() - st > 700 || Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy)) return;
    if (dx < 0 && at < panels.length - 1) show(at + 1);
    else if (dx > 0 && at > 0) show(at - 1);
  }, { passive: true });
  views.addEventListener('touchcancel', () => { tracking = false; }, { passive: true });

  /* Sideways two-finger swipe on a trackpad. The browser sends it as the
     wheel with a sideways deltaX. A swipe is a run of events with no gap
     longer than GAP_MS. Its first few pixels decide whose it is: if it leans
     clearly sideways (more than twice as far sideways as up or down) toward
     a view that exists, it's the page's, and the browser gets none of it,
     so it can't also go Back or Forward. Otherwise (a scroll, or toward
     no view, like Back from System) the browser keeps it. The page's swipe
     switches once, when it has gone SWIPE_PX sideways and still leans
     sideways, and the rest of it (with the glide after the fingers lift)
     does nothing, even where the new view puts the 3D board under the
     pointer (this listener runs first, on the way down, and keeps the
     events from it). A gesture that starts with Ctrl (a pinch), on the 3D
     board (where a swipe turns the board, js/manta.js), on a zoomed-in
     layout picture (where it pans the picture) or on something
     that scrolls sideways is left alone to the end. While a view to the left is open, the
     page also has overscroll-behavior-x: none (html.gs-swipe-left), in case
     the browser starts its Back swipe before the page can claim it. */
  const GAP_MS = 250, SWIPE_PX = 90;
  const canGo = (d) => (d > 0 ? at < panels.length - 1 : d < 0 && at > 0);
  const leans = (x, y) => Math.abs(x) > 2 * Math.abs(y);
  let wx = 0, wy = 0, wAt = -1e9, kind = '', used = false;
  views.addEventListener('wheel', (e) => {
    // When the event happened, not when it got here: the first switch to
    // Electronics can keep the page busy for half a second while the 3D board
    // starts, and the rest of the swipe waits in line meanwhile
    const now = e.timeStamp || performance.now();
    if (now - wAt > GAP_MS) { wx = 0; wy = 0; kind = ''; used = false; }
    wAt = now;
    if (!kind && (e.ctrlKey || e.target.closest('model-viewer, .gs-board-viewer, .lay-stage.is-zoomed, input, textarea, select') || scrollsSideways(e.target))) kind = 'other';
    if (kind === 'other') return;
    const k = e.deltaMode === 1 ? 18 : 1;
    wx += e.deltaX * k;
    wy += e.deltaY * k;
    if (!kind) {
      const claim = leans(wx, wy) && canGo(wx);
      if (Math.abs(wx) + Math.abs(wy) < 3) {     // too little to tell yet: hold on to a likely swipe
        if (claim && e.cancelable) e.preventDefault();
        return;
      }
      kind = claim ? 'swipe' : 'other';
      if (kind === 'other') return;
    }
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    if (used || Math.abs(wx) < SWIPE_PX || !leans(wx, wy)) return;
    used = true;
    show(at + Math.sign(wx));
  }, { passive: false, capture: true });
})();

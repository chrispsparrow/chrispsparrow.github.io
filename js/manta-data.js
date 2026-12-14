/* ============================================================
   MANTA DATA
   Everything about the Manta ground station that shows on the site and comes
   from JavaScript lives here: the 3D model and its camera, the home page card
   bullets, the ground station page's project overview (text, system diagram
   and status lines), the board section's intro, the 3D board's orbit and
   views, the layout pictures (layers and nets, with their zoom) and the
   parts list.

   The page code (js/manta.js for the text, diagram, 3D board controls,
   layout pictures and parts, and js/board-viewers.js for the 3D board)
   only reads this file. To update the
   site when the board is final: edit the text here, and replace the images
   with new ones of the same names (assets/manta/board/<key>-<width>.webp). The
   tool that makes those images from the KiCad renders, and the notes on which
   render each key uses, are in
   Avionics\Manta_Ground_Station_Motherboard\docs\website-mock\.

   The Manta and Remora sections' own paragraphs (the box and the tracker,
   with their drawings) are plain HTML in ground-station/index.html.

   Paths are from the site's root folder (no leading slash). Bump the ?v= on
   the model or poster whenever its file changes, so browsers fetch the new one.
   After editing this file, bump its own ?v= too: it is imported as
   manta-data.js?v=N in js/manta.js and js/board-viewers.js, and those two are
   loaded as manta.js?v=N and board-viewers.js?v=N in index.html and
   ground-station/index.html. Bump all six together.

   Text can hold a link written [like this](path/from/site/root). Visible
   text follows the writing rules in CLAUDE.md (no em dashes, no semicolons,
   no part numbers on the home page).
   ============================================================ */

export const MANTA = {

  /* ── 3D board (home page card and ground station page) ─────────────── */
  model: {
    /* Color-fixed copy of KiCad's export (docs\website-mock\tools\fix_glb_colors.mjs),
       with the traces laid on the white mask in light gray
       (docs\website-mock\tools\add_traces_glb.mjs) */
    src: 'assets/manta/manta-board-white.min.glb?v=3',
    /* Shown until the model loads on the home page card. A still of the
       model at the starting camera below, 3:2 like the card's box,
       transparent background. Re-render it with
       docs\website-mock\tools\render_poster.mjs whenever the model or the
       camera changes (and the page viewer's with its page mode). */
    poster: 'assets/manta/manta-board-poster.webp?v=5',
    alt: '3D model of the Manta ground station board, a white six-sided board with three radio modules. Drag to spin it around.',
    /* Starting camera for the home page card's viewer. Its box is 3:2. The
       camera looks down from 45 degrees, far enough back that the board
       fills 59 to 69% of the box's width through a whole turn of the
       auto-rotate, with room on every side. target moves the point the
       camera looks at down, because the tall headers and shields would
       otherwise push the board low in the box. "Reset view" in js/main.js
       returns to these. The ground station page's viewer has its own
       camera, in page below. */
    camera: {
      orbit: '-32deg 45deg 92%',
      target: 'auto -0.016m auto',
      fieldOfView: '30deg',
      /* How far in and out a visitor can zoom. The same share of the starting
         distance as the Dogtooth viewer allows (70% and 170% of 105%). */
      minOrbit: 'auto auto 62%',
      maxOrbit: 'auto auto 150%',
    },

    /* The ground station page's viewer, at the top of the Electronics view.
       Its box is 4:3, with no frame, on the cream band. Instead of a plain
       spin it flies an orbit: the camera circles the board and swings down
       under it and back up, so every side shows, the back included. The
       buttons under it stop it on a fixed view or start the orbit again, and
       Bare board fades every part away. js/manta.js runs it. */
    page: {
      /* The alt text on a phone, where this board only turns by itself */
      altPhone: '3D model of the Manta ground station board, a white six-sided board with three radio modules, slowly turning.',
      /* Full screen and the tuna walk (js/manta.js, js/manta-walk.js).
         hint and paused are the exact words asked for. */
      walk: {
        full: 'Full screen',
        minimize: 'Minimize',
        walk: 'Walk',
        exit: 'Exit',
        hint: 'Press Escape to change settings',
        paused: 'or press Escape',
      },
      /* Shown until the model loads: the first frame of the orbit, 4:3.
         Made with render_poster.mjs in page mode (see poster above). */
      poster: 'assets/manta/manta-board-page-poster.webp?v=2',
      fieldOfView: '30deg',
      /* The camera can go all the way over and under the board. Zoom stays
         between 30% (three and a half times closer than the orbit, close
         enough to follow single traces, and about as close as model-viewer
         lets the camera come to the board's middle) and 170% of
         model-viewer's own distance. */
      minOrbit: 'auto 0deg 30%',
      maxOrbit: 'auto 180deg 170%',
      /* A sideways two-finger swipe on a trackpad over the board turns it,
         this many degrees for each pixel the page would have scrolled (a
         drag still works too). Elsewhere on the page the same swipe
         switches between System and Electronics. */
      swipeTurn: 0.4,
      /* Zoom with a trackpad pinch, Ctrl and the mouse wheel, Safari's
         pinch, or the two buttons in the box's bottom right corner (touch
         screens also have model-viewer's own pinch, and phones only that,
         since the buttons would cover the small board). button is how much
         one press zooms, notch one step of a mouse wheel. The wheel alone
         still scrolls the page, and over the board it shows a hint, at most
         once every hintEvery seconds. */
      zoom: {
        label: 'Zoom',
        in: 'Zoom in',
        out: 'Zoom out',
        hint: 'Pinch or hold Ctrl and scroll to zoom',
        hintEvery: 15,
        button: 1.5,
        notch: 1.25,
      },
      /* The orbit, in degrees and seconds. theta is the turn around the
         board and phi the angle down from straight above (0 looks straight
         down on the front, 180 straight up at the back). theta grows by
         speed every second. phi starts at phiTop, swings to phiBottom and
         back once every period. radius is the camera's distance as a share
         of model-viewer's own fit. A 3 to 2 ratio of turns to swings repeats
         the whole path every 72 seconds. */
      orbit: { theta: -32, speed: 15, phiTop: 30, phiBottom: 150, period: 36, radius: 105 },
      /* A fixed view (Top, Angled, Back) holds for this many seconds after
         the last click on the board or its buttons, then the orbit starts
         again by itself from wherever the board is. It waits while the
         mouse is over the board or the keyboard is on it. A drag, a swipe, a
         zoom, an arrow key or Orbit picked while it runs stop the orbit until
         Orbit is picked. Coming back to the Electronics view from System
         starts it at once. Never by itself under reduced motion. */
      resumeAfter: 10,
      /* The point the camera looks at moves down when it looks from above
         and up when it looks from below (lift in meters, times the cosine of
         phi), so the board stays in the middle of the box with its tall
         parts on top. */
      lift: 0.02,
      /* The room's light comes from above, so from below the white board
         looks grey. Between phi from and to the exposure rises from the
         board's own (MANTA_LOOK in js/board-look.js) to this one, so the
         back reads as white as the front. */
      underside: { exposure: 2.2, from: 80, to: 140 },
      /* The view buttons. The first one is the orbit itself, and picking
         it again while it runs stops it where it is. Each fixed view is a
         camera position (theta and phi in degrees, radius in %). Top looks
         straight down like KiCad's top render, so the radio shields show
         as flat white there, the same as in that render. Nothing shows under
         the buttons (until 2026-12-14 each view had a sentence there). */
      viewsLabel: 'View',
      views: [
        { id: 'orbit', label: 'Orbit' },
        { id: 'top', label: 'Top', camera: { theta: 0, phi: 0, radius: 100 } },
        { id: 'angled', label: 'Angled', camera: { theta: -30, phi: 58, radius: 92 } },
        { id: 'back', label: 'Back', camera: { theta: 180, phi: 180, radius: 100 } },
      ],
      partsLabel: 'Parts',
      parts: { on: 'With parts', off: 'Bare board' },
      /* The bare board's own materials (KiCad's _pad, _silkscreen,
         _soldermask and _PCB meshes, and the traces). Bare board fades every
         other material out. docs\website-mock\tools\board_materials.py
         prints this list for a new model. */
      boardMaterials: ['mat_42', 'mat_43', 'mat_45', 'mat_47', 'traces_under_mask'],
    },
  },

  /* ── Home page card (index.html, the dashed Ground Station card) ───── */
  homeCard: {
    /* Three short lines under the card's one sentence (in index.html): what
       the ground station is made of. No part numbers on the home page. */
    bullets: [
      'Custom Manta and Remora PCBs',
      'Custom enclosure',
      'Yagi antennas on azimuth-elevation mounts',
    ],
  },

  /* ── Ground station page: the project overview ─────────────────────── */
  /* The first section under the hero: what the whole ground station is for,
     how the pieces connect, and where the project stands. Facts said here
     aren't repeated in the Manta, Remora or board sections. */
  project: {
    heading: 'What it does',
    text: [
      'The ground station receives telemetry from up to 3 rockets at once over 900 MHz LoRa. It streams each flight live to a laptop or phone, so we can follow every rocket and find it after it lands.',
    ],
    /* The system diagram, beside the text on wide screens and under it on
       narrow ones. Plain HTML boxes and arrows, so the text stays readable at
       every screen width: the rocket, then Manta, then the laptop and Remora
       side by side. kind 'station' marks the two parts of the ground station
       (they get the salmon dot). Keep each box to a few words. */
    system: {
      label: 'How the ground station connects the rocket, Manta, Remora and the Flight Console',
      nodes: {
        rocket: { title: 'Rocket', text: '[Dogtooth](projects/avionics-pcb.html) or any board with a LoRa radio' },
        manta: { title: 'Manta', text: 'Receives and logs every rocket\'s telemetry', kind: 'station' },
        remora: { title: 'Remora', text: 'Up to 3 motorized Yagi mounts', kind: 'station' },
        laptop: { title: 'Laptop or phone', text: 'Runs the [Flight Console](flight-console/)' },
      },
      links: {
        rocketManta: 'LoRa, 900 MHz',
        mantaLaptop: 'Bluetooth or USB-C',
        mantaRemora: 'RS-485 cable',
      },
    },
    /* Where the project stands: a small heading, then one short line for
       each side of the work, each with a small quiet label in front.
       placeholder: true puts a data-placeholder attribute on it, as a
       reminder to rewrite it once the boards are ordered or built. Nothing
       shows differently. */
    status: {
      label: 'Where it stands',
      lines: [
        { label: 'Electrical', text: 'Manta PCB ready to order. Remora PCB in progress.' },
        { label: 'Mechanical', text: 'Manta enclosure and Remora in design.' },
      ],
      placeholder: true,
    },
  },

  /* ── Ground station page: the Manta board section (the navy band) ──── */
  board: {
    title: 'Custom Manta Printed Circuit Board',
    subtitle: 'Four layers, 154 by 130 mm',
    /* What the board does, as a lead line and a bulleted list, then why it
       has its shape and its power. A string is a paragraph and a list of
       strings is a bulleted list. This is the user's own wording, word for
       word (2026-12-14), colon after the lead line included. The bus-level
       wiring shows in the Nets pictures. */
    overview: [
      'The brains of the operation:',
      [
        'Run by a SAMD51',
        'Tracks three rockets live over LoRa',
        'Communicates with each custom Remora PCB across each arm',
        'Records its own position over GPS',
        'Streams its data locally over Bluetooth',
        'Logs to microSD',
      ],
      'The board has a hexagonal shape, so each radio sits in its own section to limit noise while sending and receiving.',
      'It runs on a rechargeable battery and USB-C.',
    ],
  },

  /* ── Layout pictures: two boxes side by side ────────────────────────
     Layers and Nets, side by side on wide screens and one above the other
     on narrow ones. Each box shows its pictures on KiCad's own navy
     (#001023, the background of the flat renders), in the pictures' own
     shape (size), so the whole board always shows. Every picture in a box
     is the same size with the board in the same place, so switching views
     never moves the board, zoomed in or not.

     Each box steps through its views on its own timer. A view stays up for
     hold milliseconds after its fade-in has finished, while the next one
     loads and decodes, so a step is never late. A box waits while the mouse
     is over it, the keyboard is in it, it is zoomed in, it is off screen or
     the tab is hidden, and when it carries on it waits a full hold again.
     A click on a view or color button holds that view, and so does a zoom
     or a pan: the box carries on resumeAfter seconds after the last one.
     Under reduced motion neither box steps by itself.

     A view lists the variants it comes in (net or classic colors). The
     Colors switch shows the colors on screen. A view that doesn't come in
     the colors the visitor picked shows its own, and the other button is
     turned off, with disabledNote on hover and keyboard focus. A box where
     no view comes in more than one variant (Nets today) has no switch.
     hidden: true keeps a view in the file without showing it (its pictures
     are still on the site, so it can come back by deleting that line).
     versions gives a picture's files a ?v= number: bump it when you replace
     that picture, so browsers fetch the new one.

     Zoom works like the 3D board's: a pinch, or Ctrl and the wheel, zooms
     toward the pointer, a drag pans, and a double-click or the Reset button
     goes back to the whole board. The wheel alone scrolls the page and shows
     the hint. zoomWidth is the width of the sharper copies
     (<key>-3200.webp, made from the full-size renders by
     docs\website-mock\tools\build_web_images.py), loaded only once someone
     zooms in. max is the closest zoom, button one press of + or -, and notch
     one step of a mouse wheel. */
  layout: {
    heading: 'Board layout',
    background: '#001023',
    hold: 2000,
    resumeAfter: 10,
    zoom: {
      max: 5,
      button: 1.5,
      notch: 1.25,
      label: 'Zoom',
      in: 'Zoom in',
      out: 'Zoom out',
      reset: 'Reset view',
      hint: 'Pinch or hold Ctrl and scroll to zoom',
      hintEvery: 15,
    },
    boxes: [
      {
        id: 'layers', label: 'Layers',
        folder: 'assets/manta/board/', widths: [960, 1600], zoomWidth: 3200, size: [1600, 1359],
        variantLabel: 'Colors',
        variants: [{ id: 'net', label: 'Net colors' }, { id: 'classic', label: 'Classic colors' }],
        disabledNote: 'This view only comes in classic colors.',
        /* The Everything pictures draw every trace over the pours, with a
           thin dark edge around the copper, so the back and inner traces
           show (build_web_images.py, COMPOSITES). Version 2 of every other
           picture here has the zone outlines KiCad draws past the board edge
           cleared away. */
        versions: {
          'everything-net': 3, 'everything-classic': 3,
          'front-net': 2, 'front-classic': 2, 'back-net': 2, 'back-classic': 2,
          'ground-classic': 2, 'power-classic': 2,
          'copper-net': 2, 'copper-classic': 2, 'silk-classic': 2,
        },
        defaultView: 'everything', defaultVariant: 'net',
        views: [
          { id: 'everything', label: 'Everything', images: { net: 'everything-net', classic: 'everything-classic' },
            alt: 'The whole Manta board layout seen from the top in KiCad, with every trace on all four copper layers drawn over the copper pours and both silkscreens.' },
          { id: 'traces', label: 'Traces only', images: { net: 'traces-net', classic: 'traces-classic' },
            alt: 'The Manta board layout with the copper pours hidden, showing every trace on all four layers.' },
          { id: 'front', label: 'Front', images: { net: 'front-net', classic: 'front-classic' },
            alt: 'The front side of the Manta board layout, front copper and front silkscreen only.' },
          { id: 'back', label: 'Back', images: { net: 'back-net', classic: 'back-classic' },
            alt: 'The Manta board layout flipped to show the back, with the back copper on top.' },
          { id: 'ground', label: 'Ground plane', images: { classic: 'ground-classic' },
            alt: 'The Manta board layout with the inner ground plane highlighted and the other layers dimmed.' },
          { id: 'power', label: 'Power layer', images: { classic: 'power-classic' },
            alt: 'The Manta board layout with the inner power layer highlighted, split into 3.3 volt, 5 volt and battery planes.' },
          /* Hidden, so no zoom copies were made for these two */
          { id: 'copper', label: 'Copper only', hidden: true, images: { net: 'copper-net', classic: 'copper-classic' },
            alt: 'The Manta board layout with only the four copper layers and their pours showing.' },
          { id: 'silk', label: 'Silkscreen', hidden: true, images: { classic: 'silk-classic' },
            alt: 'Only the silkscreen of the Manta board, front and back, with the back art mirrored.' },
        ],
      },
      {
        id: 'nets', label: 'Nets',
        folder: 'assets/manta/board/', widths: [960, 1600], zoomWidth: 3200, size: [1600, 1359],
        variantLabel: 'Colors',
        variants: [{ id: 'classic', label: 'Classic colors' }],
        versions: {
          'hl-radio-classic': 2, 'hl-gpsbt-classic': 2, 'hl-sd-classic': 2,
          'hl-rs485-classic': 2, 'hl-usb-classic': 2, 'hl-power-classic': 2,
        },
        defaultView: 'hl-radio', defaultVariant: 'classic',
        views: [
          { id: 'hl-radio', label: 'Radio SPI bus', images: { classic: 'hl-radio-classic' },
            alt: 'The Manta board layout with the radio SPI bus and radio control lines highlighted.' },
          { id: 'hl-gpsbt', label: 'GPS and Bluetooth', images: { classic: 'hl-gpsbt-classic' },
            alt: 'The Manta board layout with the GPS and Bluetooth UART lines highlighted.' },
          { id: 'hl-sd', label: 'microSD', images: { classic: 'hl-sd-classic' },
            alt: 'The Manta board layout with the microSD SPI lines highlighted.' },
          { id: 'hl-rs485', label: 'Remora bus', images: { classic: 'hl-rs485-classic' },
            alt: 'The Manta board layout with the Remora RS-485 bus highlighted.' },
          { id: 'hl-usb', label: 'USB-C', images: { classic: 'hl-usb-classic' },
            alt: 'The Manta board layout with the USB-C lines highlighted.' },
          { id: 'hl-power', label: 'Power rails', images: { classic: 'hl-power-classic' },
            alt: 'The Manta board layout with the power nets highlighted.' },
        ],
      },
    ],
  },

  /* ── Parts list (part numbers are fine on the project page) ────────── */
  /* Checked against hardware\PARTS.md, hardware\MCU_PIN_PLAN.md and the
     Value fields in the routed .kicad_pcb (2026-12-12, specs 2026-12-13,
     MCP1703A 2026-12-14). Each row is the part's job and its part number.
     Hovering over a row, tapping it or giving it keyboard focus shows a
     small note with what (what the part is and what it does here). A tap
     outside it or Escape closes the note. */
  parts: {
    heading: 'Main parts',
    groups: [
      {
        label: 'Radios and data',
        rows: [
          { job: 'MCU', part: 'ATSAMD51N20A', what: '100-pin Arm Cortex-M4F MCU at 120 MHz, with 1 MB of flash.' },
          { job: 'Radios', part: 'E22-900M30S', what: '1 W LoRa modules built on the SX1262, one per rocket.' },
          { job: 'GPS', part: 'SAM-M10Q', what: 'GPS module with a patch antenna, for Manta\'s own position.' },
          { job: 'Bluetooth', part: 'E104-BT5005A', what: 'Bluetooth Low Energy module.' },
          { job: 'Remora bus', part: 'THVD1450', what: 'Half-duplex RS-485 transceiver for the Remora bus.' },
          { job: 'microSD', part: 'Hirose DM3AT', what: 'Push-push microSD socket on its own SPI bus.' },
        ],
      },
      {
        label: 'Power',
        rows: [
          { job: 'USB-C power', part: 'STUSB4500', what: 'USB-C Power Delivery sink controller for 15 V, 9 V or 5 V.' },
          { job: 'Charger', part: 'BQ25798', what: 'Buck-boost charger for the 2S battery, with power path.' },
          { job: 'Fuel gauge', part: 'MAX17263', what: 'Fuel gauge on a 10 mΩ sense resistor.' },
          { job: 'Buck regulators', part: 'TPS62933', what: '3 A synchronous buck converters for the 5 V and 3.3 V rails.' },
          { job: 'Low-dropout regulator', part: 'MCP1703A', what: 'Always-on 3.3 V supply that keeps the fuel gauge running.' },
          { job: 'Remora power', part: 'TPS2595', what: 'eFuses with a 2.5 A current limit, one per Remora port.' },
        ],
      },
    ],
  },
};

/* Turns a path from the site's root into a full URL. This file sits in js/,
   one folder down from the root. Not data, so no need to edit it. */
export function siteUrl(path) {
  return new URL('../' + path, import.meta.url).href;
}

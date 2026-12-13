/* ============================================================
   MANTA DATA
   Everything about the Manta ground station that shows on the site and comes
   from JavaScript lives here: the 3D model and its camera, the home page card
   bullets, the ground station page's project overview (text, system diagram
   and status line), the board section's intro, the board explorer (layers,
   nets, close-ups and assembly) and the parts list.

   The page code (js/manta.js for the text, diagram, explorer and parts, and
   js/board-viewers.js for the 3D board) only reads this file. To update the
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
    /* Color-fixed copy of KiCad's export: docs\website-mock\tools\fix_glb_colors.mjs */
    src: 'assets/manta/manta-board-white.min.glb?v=2',
    /* Shown until the model loads. A still of the model at the starting
       camera below, 3:2 like the viewer boxes, transparent background.
       Re-render it with docs\website-mock\tools\render_poster.mjs whenever
       the model or the camera changes. */
    poster: 'assets/manta/manta-board-poster.webp?v=4',
    alt: '3D model of the Manta ground station board, a white six-sided board with three radio modules. Drag to spin it around.',
    /* Starting camera for both Manta viewers. Both boxes are 3:2. The
       camera looks down from 45 degrees, far enough back that the board
       fills 59 to 69% of the box's width through a whole turn of the
       auto-rotate, with room on every side. target moves the point the
       camera looks at down, because the tall headers and shields would
       otherwise push the board low in the box. RESET in js/main.js returns
       to these. */
    camera: {
      orbit: '-32deg 45deg 92%',
      target: 'auto -0.016m auto',
      fieldOfView: '30deg',
      /* How far in and out a visitor can zoom. The same share of the starting
         distance as the Dogtooth viewer allows (70% and 170% of 105%). */
      minOrbit: 'auto auto 62%',
      maxOrbit: 'auto auto 150%',
    },
  },

  /* ── Home page card (index.html, the dashed Ground Station card) ───── */
  homeCard: {
    /* No part numbers on the home page */
    bullets: [
      'Three LoRa radios, so Manta can track up to 3 rockets at once',
      'Streams data to a laptop or phone over Bluetooth and logs it to a microSD card',
      'Runs on a battery that charges over USB-C, and powers up to three Remora trackers',
      'Remora rides on Manta and aims a Yagi antenna at the rocket by comparing GPS positions',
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
    /* One line for the whole project. placeholder: true puts a
       data-placeholder attribute on it, as a reminder to rewrite it once the
       board is ordered or built. Nothing shows differently. */
    status: {
      label: 'Where it stands',
      text: 'Dogtooth and the Flight Console work today. The Manta board is routed but not ordered yet, and Remora comes next.',
      placeholder: true,
    },
  },

  /* ── Ground station page: the Manta board section (the navy band) ──── */
  board: {
    title: 'The Manta board',
    subtitle: 'Four-layer PCB, 154 by 130 mm',
    /* Two short paragraphs: what the board does, then its shape and power.
       The bus-level wiring shows in the explorer's Nets tab. */
    overview: [
      'This board sits inside Manta\'s box. Its 120 MHz SAMD51 runs the three LoRa radios on one shared SPI bus. It also drives the GPS and Bluetooth modules and a microSD card, and talks to the Remoras over RS-485.',
      'The outline is a truncated triangle, a hexagon with three long edges and three short ones. Each radio sits on a short edge, right next to its antenna connector. The board runs on a 2S lithium-ion battery that charges from USB-C Power Delivery at up to 15 V.',
    ],
  },

  /* ── Board explorer: one picture, four tabs ─────────────────────────
     Every tab shows its pictures in the same 4:3 box on KiCad's own navy
     (#001023, the background of the flat renders), so switching tabs never
     changes the size of the box. fit 'contain' shows the whole picture (the
     flat renders' own background blends into the box), 'cover' fills the
     box and trims the sides a little (the close-ups).

     Inside a tab, every picture is the same size with the board in the same
     place, so switching views never moves the board. A view lists the
     variants it comes in (net or classic colors, with or without parts). A
     variant it doesn't come in shows as a disabled button with the tab's
     note. If no view in a tab comes in more than one variant (Nets today),
     the tab shows no switch at all. hidden: true keeps a view in the file
     without showing it (its pictures are still on the site, so it can come
     back by deleting that line). versions gives a picture's files a ?v=
     number: bump it when you replace that picture, so browsers fetch the
     new one. */
  explorer: {
    heading: 'Layout and renders',
    intro: 'Every picture here is drawn from the KiCad board file.',
    aspect: [4, 3],
    background: '#001023',
    tabs: [
      {
        id: 'layers', label: 'Layers',
        folder: 'assets/manta/board/', widths: [960, 1600], size: [1600, 1359], fit: 'contain',
        variantLabel: 'Colors',
        variants: [{ id: 'net', label: 'Net colors' }, { id: 'classic', label: 'Classic colors' }],
        oneVariantNote: 'This view only comes in classic colors.',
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
            caption: 'All four copper layers and both silkscreens, with every trace drawn over the pours.',
            alt: 'The whole Manta board layout seen from the top in KiCad, with every trace on all four copper layers drawn over the copper pours and both silkscreens.' },
          { id: 'traces', label: 'Traces only', images: { net: 'traces-net', classic: 'traces-classic' },
            caption: 'All four copper layers with the pours and silkscreen hidden.',
            alt: 'The Manta board layout with the copper pours hidden, showing every trace on all four layers.' },
          { id: 'front', label: 'Front', images: { net: 'front-net', classic: 'front-classic' },
            caption: 'Front copper and silkscreen only.',
            alt: 'The front side of the Manta board layout, front copper and front silkscreen only.' },
          { id: 'back', label: 'Back', images: { net: 'back-net', classic: 'back-classic' },
            caption: 'The board flipped over, with the back copper on top.',
            alt: 'The Manta board layout flipped to show the back, with the back copper on top.' },
          { id: 'ground', label: 'Ground plane', images: { classic: 'ground-classic' },
            caption: 'In1.Cu, one solid ground plane under the whole board.',
            alt: 'The Manta board layout with the inner ground plane highlighted and the other layers dimmed.' },
          { id: 'power', label: 'Power layer', images: { classic: 'power-classic' },
            caption: 'In2.Cu, split into 3.3 V, 5 V and battery planes.',
            alt: 'The Manta board layout with the inner power layer highlighted, split into 3.3 volt, 5 volt and battery planes.' },
          { id: 'copper', label: 'Copper only', hidden: true, images: { net: 'copper-net', classic: 'copper-classic' },
            caption: 'All four copper layers with the pours filled and the silkscreen turned off.',
            alt: 'The Manta board layout with only the four copper layers and their pours showing.' },
          { id: 'silk', label: 'Silkscreen', hidden: true, images: { classic: 'silk-classic' },
            caption: 'Front and back silkscreen only. The back art reads mirrored because it is seen from the top.',
            alt: 'Only the silkscreen of the Manta board, front and back, with the back art mirrored.' },
        ],
      },
      {
        id: 'nets', label: 'Nets',
        folder: 'assets/manta/board/', widths: [960, 1600], size: [1600, 1359], fit: 'contain',
        variantLabel: 'Colors',
        variants: [{ id: 'net', label: 'Net colors' }, { id: 'classic', label: 'Classic colors' }],
        oneVariantNote: 'KiCad\'s highlight mode only comes in classic colors.',
        versions: {
          'hl-radio-classic': 2, 'hl-gpsbt-classic': 2, 'hl-sd-classic': 2,
          'hl-rs485-classic': 2, 'hl-usb-classic': 2, 'hl-power-classic': 2,
        },
        defaultView: 'hl-radio', defaultVariant: 'classic',
        views: [
          { id: 'hl-radio', label: 'Radio SPI bus', images: { classic: 'hl-radio-classic' },
            caption: 'The SPI bus the three radios share, plus each radio\'s control lines.',
            alt: 'The Manta board layout with the radio SPI bus and radio control lines highlighted.' },
          { id: 'hl-gpsbt', label: 'GPS and Bluetooth', images: { classic: 'hl-gpsbt-classic' },
            caption: 'Two UARTs, one to the GPS module and one to the Bluetooth module.',
            alt: 'The Manta board layout with the GPS and Bluetooth UART lines highlighted.' },
          { id: 'hl-sd', label: 'microSD', images: { classic: 'hl-sd-classic' },
            caption: 'The microSD card\'s own SPI bus.',
            alt: 'The Manta board layout with the microSD SPI lines highlighted.' },
          { id: 'hl-rs485', label: 'Remora bus', images: { classic: 'hl-rs485-classic' },
            caption: 'The RS-485 bus out to the three Remora ports, plus each port\'s control lines.',
            alt: 'The Manta board layout with the Remora RS-485 bus highlighted.' },
          { id: 'hl-usb', label: 'USB-C', images: { classic: 'hl-usb-classic' },
            caption: 'The USB-C data, CC and VBUS lines.',
            alt: 'The Manta board layout with the USB-C lines highlighted.' },
          { id: 'hl-power', label: 'Power rails', images: { classic: 'hl-power-classic' },
            caption: 'The battery, USB, 5 V, 3.3 V and Remora power nets.',
            alt: 'The Manta board layout with the power nets highlighted.' },
        ],
      },
      {
        id: 'closeups', label: 'Close-ups',
        folder: 'assets/manta/board/', widths: [800, 1320], size: [1320, 900], fit: 'cover',
        variantLabel: 'Colors',
        variants: [{ id: 'net', label: 'Net colors' }, { id: 'classic', label: 'Classic colors' }],
        defaultView: 'mcu', defaultVariant: 'net',
        views: [
          { id: 'mcu', label: 'Microcontroller', images: { net: 'mcu-net', classic: 'mcu-classic' },
            caption: 'The 100-pin SAMD51 with its crystal, decoupling capacitors and status LEDs.',
            alt: 'Close-up of the microcontroller area of the Manta layout, with net names on the traces.' },
          { id: 'radio', label: 'Radio 1', images: { net: 'radio-net', classic: 'radio-classic' },
            caption: 'Radio 1, an E22-900M30S LoRa module, with its U.FL antenna connector.',
            alt: 'Close-up of the Radio 1 module area of the Manta layout.' },
          { id: 'power', label: 'Regulators', images: { net: 'power-net', classic: 'power-classic' },
            caption: 'The two TPS62933 buck converters for 5 V and 3.3 V, with their inductors.',
            alt: 'Close-up of the regulator area of the Manta layout.' },
          { id: 'usb', label: 'USB-C and charger', images: { net: 'usb-net', classic: 'usb-classic' },
            caption: 'The USB-C connector, the STUSB4500 PD controller and the BQ25798 charger with its inductor.',
            alt: 'Close-up of the USB-C connector and battery charger area of the Manta layout.' },
        ],
      },
      {
        id: 'assembly', label: 'Assembly',
        folder: 'assets/manta/board/', widths: [800, 1400], size: [1400, 1077], fit: 'contain',
        variantLabel: 'Parts',
        variants: [{ id: 'on', label: 'With parts' }, { id: 'off', label: 'Bare board' }],
        defaultView: 'top', defaultVariant: 'on',
        views: [
          { id: 'top', label: 'Top', images: { on: 'assembly-top-on', off: 'assembly-top-off' },
            caption: 'Straight down on the front of the board.',
            alt: { on: 'KiCad 3D render of the Manta board from above with all its parts.', off: 'KiCad 3D render of the bare Manta board from above.' } },
          { id: 'angle', label: 'Angled', images: { on: 'assembly-angle-on', off: 'assembly-angle-off' },
            caption: 'An angle that shows how tall the radios and connectors stand.',
            alt: { on: 'KiCad 3D render of the Manta board at an angle with all its parts.', off: 'KiCad 3D render of the bare Manta board at an angle.' } },
          { id: 'back', label: 'Back', images: { on: 'assembly-back-on', off: 'assembly-back-off' },
            caption: 'The back, with the Manta art. Every part is on the front, so only the through-hole pins change.',
            alt: { on: 'KiCad 3D render of the back of the Manta board, showing the through-hole pins.', off: 'KiCad 3D render of the back of the bare Manta board with its silkscreen art.' } },
        ],
      },
    ],
  },

  /* ── Parts list (part numbers are fine on the project page) ────────── */
  /* Checked against hardware\PARTS.md, hardware\MCU_PIN_PLAN.md and the
     Value fields in the routed .kicad_pcb (2026-12-12, specs 2026-12-13).
     Each row says what the part is in engineering terms, then what it does
     here. intro is empty, and an empty intro is skipped. On phones the
     second group folds away behind a button. */
  parts: {
    heading: 'Main parts',
    intro: '',
    showAll: 'Show all parts',
    showFewer: 'Show fewer parts',
    groups: [
      {
        label: 'Radios and data',
        rows: [
          { part: 'ATSAMD51N20A', qty: 1, what: '100-pin Arm Cortex-M4F MCU at 120 MHz, with 1 MB of flash.' },
          { part: 'E22-900M30S', qty: 3, what: '1 W LoRa modules built on the SX1262, one per rocket.' },
          { part: 'SAM-M10Q', qty: 1, what: 'GPS module with a patch antenna, for Manta\'s own position.' },
          { part: 'E104-BT5005A', qty: 1, what: 'Bluetooth Low Energy module.' },
          { part: 'THVD1450', qty: 1, what: 'Half-duplex RS-485 transceiver for the Remora bus.' },
          { part: 'Hirose DM3AT', qty: 1, what: 'Push-push microSD socket on its own SPI bus.' },
        ],
      },
      {
        label: 'Power',
        rows: [
          { part: 'STUSB4500', qty: 1, what: 'USB-C Power Delivery sink controller for 15 V, 9 V or 5 V.' },
          { part: 'BQ25798', qty: 1, what: 'Buck-boost charger for the 2S battery, with power path.' },
          { part: 'MAX17263', qty: 1, what: 'Fuel gauge on a 10 mΩ sense resistor.' },
          { part: 'TPS62933', qty: 2, what: '3 A synchronous buck converters for the 5 V and 3.3 V rails.' },
          { part: 'MCP1703', qty: 1, what: 'Always-on 3.3 V LDO for the fuel gauge and GPS backup.' },
          { part: 'TPS2595', qty: 3, what: 'eFuses with a 2.5 A current limit, one per Remora port.' },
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

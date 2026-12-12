/* ============================================================
   MANTA BOARD DATA
   Everything about the Manta ground station board that shows on the site lives
   here: the 3D model, the poster, the home page card bullets, the ground station
   page's overview, the layout viewer presets, the close-ups, the assembly pairs,
   the data flow diagram, the parts list and the status line.

   The page code (js/manta.js for the text and viewers, js/board-viewers.js for
   the 3D board) only reads this file. To update the site when the board is
   final: edit the text here, and replace the images with new ones of the same
   names (assets/manta/board/<key>-<width>.webp). The tool that makes those
   images from the KiCad renders, and the notes on which render each key uses,
   are in Avionics\Manta_Ground_Station_Motherboard\docs\website-mock\.

   Paths are from the site's root folder (no leading slash). Bump the ?v= on
   the model or poster whenever its file changes, so browsers fetch the new one.
   After editing this file, bump its own ?v= too: it is imported as
   manta-data.js?v=N in js/manta.js and js/board-viewers.js, and those two are
   loaded as manta.js?v=N and board-viewers.js?v=N in index.html and
   ground-station/index.html. Bump all six together.
   Visible text follows the writing rules in CLAUDE.md (no em dashes, no
   semicolons, no part numbers on the home page).
   ============================================================ */

export const MANTA = {

  /* ── 3D board (home page card and ground station page) ─────────────── */
  model: {
    /* Color-fixed copy of KiCad's export: docs\website-mock\tools\fix_glb_colors.mjs */
    src: 'assets/manta/manta-board-white.min.glb?v=2',
    /* Shown until the model loads. A still of the model at the viewer's
       starting camera, transparent background. */
    poster: 'assets/manta/manta-board-poster.webp?v=2',
    alt: '3D model of the Manta ground station board, a white six-sided board with three radio modules. Drag to spin it around.',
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

  /* ── Ground station page: the Manta board section ──────────────────── */
  title: 'The Manta board',
  subtitle: 'Four-layer PCB, 154 by 130\u00a0mm',
  overview: [
    'This is the main board inside Manta. It has three LoRa radios, so Manta can listen to up to 3 rockets at once. A SAMD51 microcontroller reads the radios and the board\'s own GPS, then sends the data to a laptop or phone over Bluetooth. It also logs the data to a microSD card.',
    'The board is a triangle with its three corners cut off flat, 154 by 130\u00a0mm. Each radio sits along its own edge with its antenna connector, and three mounting holes hold it in the box.',
    'It has four copper layers, with a solid ground plane and a power layer inside. I went with white solder mask and black silkscreen. It runs on a 2-cell battery that charges over USB-C, and it can power up to three Remora trackers.',
  ],

  /* Shown at the end of the section. placeholder: true means this line is a
     stand-in and should be rewritten once the board is ordered or built. */
  status: {
    text: 'Layout is routed with no design rule errors. Not ordered yet.',
    placeholder: true,
  },

  /* ── Layout viewer: flat KiCad views ───────────────────────────────── */
  /* Every image here is the same size (3200 x 2718 renders at 20 px/mm, made
     web-sized) with the board in the same place, so switching never moves the
     board. A view lists the colors it comes in. A color it doesn't come in is
     shown as a disabled button. layers says what each view shows:
     'on', 'dim' (drawn, but dimmed by KiCad's high-contrast mode) or left out. */
  layers: {
    heading: 'Layout',
    intro: 'Flat views of the routed board, drawn like the KiCad PCB editor. Pick a view, then switch between net colors and KiCad\'s classic layer colors.',
    folder: 'assets/manta/board/',
    widths: [960, 1600],
    size: [1600, 1359],
    sizes: '(max-width: 900px) calc(100vw - 2.5rem), 64vw',
    background: '#001023',
    defaultView: 'everything',
    defaultVariant: 'net',
    variantLabel: 'Colors',
    variants: [
      { id: 'net', label: 'Net colors' },
      { id: 'classic', label: 'Classic colors' },
    ],
    layerNames: [
      { id: 'fsilk', label: 'F.Silkscreen' },
      { id: 'fcu', label: 'F.Cu' },
      { id: 'in1', label: 'In1.Cu ground' },
      { id: 'in2', label: 'In2.Cu power' },
      { id: 'bcu', label: 'B.Cu' },
      { id: 'bsilk', label: 'B.Silkscreen' },
      { id: 'pours', label: 'Pours' },
    ],
    groups: [
      {
        label: 'Layers',
        views: [
          {
            id: 'everything', label: 'Everything',
            images: { net: 'everything-net', classic: 'everything-classic' },
            layers: { fsilk: 'on', fcu: 'on', in1: 'on', in2: 'on', bcu: 'on', bsilk: 'on', pours: 'on' },
            caption: 'All four copper layers and both silkscreens, seen from the top, with the copper pours filled.',
            alt: 'The whole Manta board layout seen from the top in KiCad, with every copper layer, the copper pours and both silkscreens showing.',
          },
          {
            id: 'copper', label: 'Copper only',
            images: { net: 'copper-net', classic: 'copper-classic' },
            layers: { fcu: 'on', in1: 'on', in2: 'on', bcu: 'on', pours: 'on' },
            caption: 'All four copper layers with the pours filled and the silkscreen turned off.',
            alt: 'The Manta board layout with only the four copper layers and their pours showing.',
          },
          {
            id: 'traces', label: 'Traces only',
            images: { net: 'traces-net', classic: 'traces-classic' },
            layers: { fcu: 'on', in1: 'on', in2: 'on', bcu: 'on' },
            caption: 'All four copper layers with the pours hidden, so every trace shows.',
            alt: 'The Manta board layout with the copper pours hidden, showing every trace on all four layers.',
          },
          {
            id: 'front', label: 'Front side',
            images: { net: 'front-net', classic: 'front-classic' },
            layers: { fsilk: 'on', fcu: 'on', pours: 'on' },
            caption: 'Front copper and front silkscreen only, with the part outlines.',
            alt: 'The front side of the Manta board layout, front copper and front silkscreen only.',
          },
          {
            id: 'back', label: 'Back side',
            images: { net: 'back-net', classic: 'back-classic' },
            layers: { fsilk: 'on', fcu: 'on', in1: 'on', in2: 'on', bcu: 'on', bsilk: 'on', pours: 'on' },
            caption: 'The board flipped over, as if you turned it in your hand, with the back copper on top.',
            alt: 'The Manta board layout flipped to show the back, with the back copper on top.',
          },
          {
            id: 'ground', label: 'Ground plane',
            images: { classic: 'ground-classic' },
            layers: { fsilk: 'dim', fcu: 'dim', in1: 'on', in2: 'dim', bcu: 'dim', bsilk: 'dim', pours: 'on' },
            caption: 'The inner ground layer on top with everything else dimmed. It is one solid ground plane under the whole board.',
            alt: 'The Manta board layout with the inner ground plane highlighted and the other layers dimmed.',
          },
          {
            id: 'power', label: 'Power planes',
            images: { classic: 'power-classic' },
            layers: { fsilk: 'dim', fcu: 'dim', in1: 'dim', in2: 'on', bcu: 'dim', bsilk: 'dim', pours: 'on' },
            caption: 'The inner power layer on top with everything else dimmed. It is split into 3.3 V, 5 V and battery planes.',
            alt: 'The Manta board layout with the inner power layer highlighted, split into 3.3 volt, 5 volt and battery planes.',
          },
          {
            id: 'silk', label: 'Silkscreen',
            images: { classic: 'silk-classic' },
            layers: { fsilk: 'on', bsilk: 'on' },
            caption: 'Front and back silkscreen only. The back art reads mirrored because it is seen from the top.',
            alt: 'Only the silkscreen of the Manta board, front and back, with the back art mirrored.',
          },
        ],
      },
      {
        label: 'Highlight a net',
        views: [
          {
            id: 'hl-power', label: 'Power rails',
            images: { classic: 'hl-power-classic' },
            layers: { fsilk: 'dim', fcu: 'dim', in1: 'dim', in2: 'dim', bcu: 'dim', bsilk: 'dim', pours: 'dim' },
            caption: 'The battery, system power, USB, 5 V, 3.3 V and Remora power nets bright, with everything else dimmed.',
            alt: 'The Manta board layout with the power nets highlighted.',
          },
          {
            id: 'hl-radio', label: 'Radio SPI bus',
            images: { classic: 'hl-radio-classic' },
            layers: { fsilk: 'dim', fcu: 'dim', in1: 'dim', in2: 'dim', bcu: 'dim', bsilk: 'dim', pours: 'dim' },
            caption: 'The shared SPI bus to the three radios and the expansion header, plus each radio\'s select, busy, reset and alert lines.',
            alt: 'The Manta board layout with the radio SPI bus and radio control lines highlighted.',
          },
          {
            id: 'hl-rs485', label: 'Remora RS-485 bus',
            images: { classic: 'hl-rs485-classic' },
            layers: { fsilk: 'dim', fcu: 'dim', in1: 'dim', in2: 'dim', bcu: 'dim', bsilk: 'dim', pours: 'dim' },
            caption: 'The RS-485 bus out to the three Remora ports, plus each port\'s enable, present, fault and power lines.',
            alt: 'The Manta board layout with the Remora RS-485 bus highlighted.',
          },
          {
            id: 'hl-gpsbt', label: 'GPS and Bluetooth',
            images: { classic: 'hl-gpsbt-classic' },
            layers: { fsilk: 'dim', fcu: 'dim', in1: 'dim', in2: 'dim', bcu: 'dim', bsilk: 'dim', pours: 'dim' },
            caption: 'The UART lines from the microcontroller to the GPS and Bluetooth modules.',
            alt: 'The Manta board layout with the GPS and Bluetooth UART lines highlighted.',
          },
          {
            id: 'hl-sd', label: 'microSD',
            images: { classic: 'hl-sd-classic' },
            layers: { fsilk: 'dim', fcu: 'dim', in1: 'dim', in2: 'dim', bcu: 'dim', bsilk: 'dim', pours: 'dim' },
            caption: 'The microSD card\'s SPI bus and its card-detect line.',
            alt: 'The Manta board layout with the microSD SPI lines highlighted.',
          },
          {
            id: 'hl-usb', label: 'USB-C',
            images: { classic: 'hl-usb-classic' },
            layers: { fsilk: 'dim', fcu: 'dim', in1: 'dim', in2: 'dim', bcu: 'dim', bsilk: 'dim', pours: 'dim' },
            caption: 'The USB-C data, CC and VBUS lines.',
            alt: 'The Manta board layout with the USB-C lines highlighted.',
          },
        ],
      },
    ],
  },

  /* ── Close-ups: the same viewer, zoomed in (2640 x 1800 at 60 px/mm) ─ */
  closeups: {
    heading: 'Close-ups',
    intro: 'Zoomed in far enough that KiCad prints the net names on the traces and pads.',
    folder: 'assets/manta/board/',
    widths: [800, 1320],
    size: [1320, 900],
    sizes: '(max-width: 900px) calc(100vw - 2.5rem), 64vw',
    background: '#001023',
    defaultView: 'mcu',
    defaultVariant: 'net',
    variantLabel: 'Colors',
    variants: [
      { id: 'net', label: 'Net colors' },
      { id: 'classic', label: 'Classic colors' },
    ],
    groups: [
      {
        label: 'Area',
        views: [
          { id: 'mcu', label: 'Microcontroller', images: { net: 'mcu-net', classic: 'mcu-classic' },
            caption: 'The SAMD51 microcontroller in the middle of the board, with its crystal, decoupling capacitors and status LEDs.',
            alt: 'Close-up of the microcontroller area of the Manta layout, with net names on the traces.' },
          { id: 'radio', label: 'Radio 1', images: { net: 'radio-net', classic: 'radio-classic' },
            caption: 'Radio 1, one of the three LoRa modules, with its RF switch logic and antenna connector.',
            alt: 'Close-up of the Radio 1 module area of the Manta layout.' },
          { id: 'power', label: 'Power', images: { net: 'power-net', classic: 'power-classic' },
            caption: 'The 5 V and 3.3 V regulators and their inductors.',
            alt: 'Close-up of the regulator area of the Manta layout.' },
          { id: 'usb', label: 'USB-C and charger', images: { net: 'usb-net', classic: 'usb-classic' },
            caption: 'The USB-C connector, the power delivery chip and the battery charger.',
            alt: 'Close-up of the USB-C connector and battery charger area of the Manta layout.' },
        ],
      },
    ],
  },

  /* ── Assembly: KiCad 3D renders, components on and off ─────────────── */
  /* Each pair shares one camera. The build tool lines them up on one canvas,
     so the board stays still when the components switch on and off. */
  assembly: {
    heading: 'Assembly',
    intro: 'KiCad 3D renders of the board with and without its parts.',
    folder: 'assets/manta/board/',
    widths: [800, 1400],
    size: [1400, 1077],
    fit: 'contain',
    sizes: '(max-width: 900px) calc(100vw - 2.5rem), 64vw',
    background: '#0d1b2a',
    defaultView: 'top',
    defaultVariant: 'on',
    variantLabel: 'Components',
    variants: [
      { id: 'on', label: 'Components on' },
      { id: 'off', label: 'Components off' },
    ],
    groups: [
      {
        label: 'View',
        views: [
          { id: 'top', label: 'Top', images: { on: 'assembly-top-on', off: 'assembly-top-off' },
            caption: 'Straight down on the front of the board.',
            alt: { on: 'KiCad 3D render of the Manta board from above with all its parts.', off: 'KiCad 3D render of the bare Manta board from above.' } },
          { id: 'angle', label: 'Angled', images: { on: 'assembly-angle-on', off: 'assembly-angle-off' },
            caption: 'An angled view that shows how tall the radios and connectors stand.',
            alt: { on: 'KiCad 3D render of the Manta board at an angle with all its parts.', off: 'KiCad 3D render of the bare Manta board at an angle.' } },
          { id: 'back', label: 'Back', images: { on: 'assembly-back-on', off: 'assembly-back-off' },
            caption: 'The back of the board, with the Manta art and the team credits. All the parts are on the front, so the two back views look almost the same.',
            alt: { on: 'KiCad 3D render of the back of the Manta board, showing the through-hole pins.', off: 'KiCad 3D render of the back of the bare Manta board with its silkscreen art.' } },
        ],
      },
    ],
  },

  /* ── Data flow diagram ─────────────────────────────────────────────── */
  /* Checked against hardware\MCU_PIN_PLAN.md and PARTS.md (2026-12-12).
     Each node has a position for the wide layout (viewBox 1000 x 560) and the
     tall phone layout (viewBox 360 x 880). Links go from one node to another.
     style 'dashed' is for a secondary path. */
  diagram: {
    heading: 'How the data moves',
    caption: 'The rocket\'s radio talks to Manta\'s three LoRa radios. The microcontroller collects their packets and sends them on to the laptop or phone, the microSD card and the Remora trackers.',
    /* The same connections in plain sentences. Shown under the diagram on
       phones (where the diagram drops its link labels) and read by screen
       readers everywhere. */
    steps: [
      'The rocket sends its GPS position and flight data over LoRa in the 900 MHz band.',
      'Three LoRa radios listen for it, one per rocket. They share one SPI bus to the SAMD51 microcontroller.',
      'A GPS module gives Manta its own position over UART, plus a time pulse once a second.',
      'The SAMD51 sends the data to a Bluetooth module over UART, and the module sends it on to a laptop or phone running the Flight Console. The USB-C port is wired to the SAMD51 too, for a cable connection.',
      'The SAMD51 also logs the data to a microSD card over SPI.',
      'It talks to up to three Remora trackers over an RS-485 bus too.',
    ],
    /* Positions: wide layout viewBox 960 x 520, tall (phone) layout 360 x 600.
       Labels can have a line break (\n). via lists corner points for a link
       that should bend around other boxes. */
    nodes: [
      { id: 'rocket', label: 'Rocket', sub: 'GPS and LoRa radio', wide: [90, 280], tall: [180, 40], kind: 'end' },
      { id: 'radio1', label: 'LoRa radio 1', wide: [330, 150], tall: [62, 150] },
      { id: 'radio2', label: 'LoRa radio 2', wide: [330, 280], tall: [180, 150] },
      { id: 'radio3', label: 'LoRa radio 3', wide: [330, 410], tall: [298, 150] },
      { id: 'mcu', label: 'SAMD51', sub: 'microcontroller', wide: [580, 280], tall: [150, 270], kind: 'main' },
      { id: 'gps', label: 'GPS', sub: 'Manta\'s position', wide: [580, 450], tall: [298, 270] },
      { id: 'laptop', label: 'Laptop or phone', sub: 'Flight Console', wide: [840, 45], tall: [70, 520], kind: 'end' },
      { id: 'bt', label: 'Bluetooth', sub: 'module', wide: [840, 160], tall: [70, 400] },
      { id: 'sd', label: 'microSD card', wide: [840, 280], tall: [180, 400] },
      { id: 'remora', label: 'Remora trackers', sub: 'up to 3', wide: [840, 420], tall: [298, 400], kind: 'end' },
    ],
    links: [
      { from: 'rocket', to: 'radio1' },
      { from: 'rocket', to: 'radio2', label: 'LoRa\n900 MHz' },
      { from: 'rocket', to: 'radio3' },
      { from: 'radio1', to: 'mcu' },
      { from: 'radio2', to: 'mcu', label: 'one shared\nSPI bus' },
      { from: 'radio3', to: 'mcu' },
      { from: 'gps', to: 'mcu', label: 'UART and\ntime pulse' },
      { from: 'mcu', to: 'bt', label: 'UART' },
      { from: 'bt', to: 'laptop', label: 'Bluetooth LE' },
      { from: 'mcu', to: 'laptop', label: 'USB-C', style: 'dashed',
        via: { wide: [[580, 45]], tall: [[6, 270], [6, 520]] } },
      { from: 'mcu', to: 'sd', label: 'SPI' },
      { from: 'mcu', to: 'remora', label: 'RS-485 bus' },
    ],
  },

  /* ── Parts list (part numbers are fine on the project page) ────────── */
  /* Checked against hardware\PARTS.md and the Value fields in the routed
     .kicad_pcb (2026-12-12). */
  parts: {
    heading: 'Main parts',
    rows: [
      { part: 'ATSAMD51N20A', qty: 1, what: 'The microcontroller. It reads the radios, the GPS and the Remora bus, saves data to the card and sends it out over Bluetooth.' },
      { part: 'E22-900M30S', qty: 3, what: 'LoRa radio modules, one per rocket, so Manta can listen to three at once.' },
      { part: 'E104-BT5005A', qty: 1, what: 'Bluetooth Low Energy module that sends the data to a laptop or phone.' },
      { part: 'SAM-M10Q', qty: 1, what: 'GPS module that gives Manta its own position.' },
      { part: 'STUSB4500', qty: 1, what: 'Asks a USB-C charger for 15 V, 9 V or 5 V.' },
      { part: 'BQ25798', qty: 1, what: 'Charges the 2-cell battery from USB-C and runs the board while it charges.' },
      { part: 'MAX17263', qty: 1, what: 'Fuel gauge that tracks how much charge is left in the battery.' },
      { part: 'TPS62933', qty: 2, what: 'Step-down regulators that make the 5 V and 3.3 V rails.' },
      { part: 'THVD1450', qty: 1, what: 'RS-485 transceiver that drives the bus to the Remora trackers.' },
      { part: 'TPS2595', qty: 3, what: 'Electronic fuses that switch power to each Remora port and limit its current.' },
      { part: 'Hirose DM3AT', qty: 1, what: 'Push-push microSD card socket for the logs.' },
    ],
  },
};

/* Turns a path from the site's root into a full URL. This file sits in js/,
   one folder down from the root. Not data, so no need to edit it. */
export function siteUrl(path) {
  return new URL('../' + path, import.meta.url).href;
}

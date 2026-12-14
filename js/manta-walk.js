/* ============================================================
   MANTA: tuna walk mode
   The Walk button on the ground station page's 3D board (only in full
   screen, and never on a phone) puts a small 3D tuna on the board, in third
   person. js/manta.js loads this file, and three.js with it (0.183.0, the
   same as projects/avionics-pcb.html, through the page's import map), only
   when Walk is first clicked, so the normal 3D viewer loads exactly as
   before. js/manta.js keeps the buttons, the hint and the Exit button. This
   file draws the board and the tuna, and moves them.

   The scene works in millimeters. The board model (the same file the viewer
   shows) has no part-by-part pieces, so the parts' collision boxes are made
   here from the model itself: every part triangle above the board's top
   (or below its bottom, for the underside) is laid onto a 0.25 mm grid with
   its height, and touching cells of about the same height are joined into
   one box. A box is the part's footprint and its top, standing on the
   board. The tuna stands on the highest box under it, a box much taller
   than its step is a wall, and it can't leave the board's outline.

   The tuna wiggles all the time (a sine bend in its vertex shader), and
   faster when it moves. W, A, S and D or the arrow keys move it, Space
   jumps, and the mouse turns it and tilts the camera (pointer lock). The
   camera follows behind it and moves in front of any part (or the board)
   that would come between them. Paused, the tuna's input and wiggle stop,
   but it still settles: it pops up onto a part that is turned back on
   around it, and drops to the board when the parts are turned off.
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MM = 1000;                 // the model is in meters
const CELL = 0.25;               // mm, the grid the part boxes are made on
const MIN_PART = 0.12;           // mm, flatter than this is printing on the board, not a part
const JOIN = 0.3;                // mm, neighbor cells this close in height are one box
const TUNA_LEN = 1.6;            // mm, about as long as an 0603 resistor
const RADIUS = 0.42;             // mm, the tuna's footprint for collisions
const STEP = 0.18;               // mm, a ledge it walks up without a jump
const SPEED = 9;                 // mm/s
const GRAVITY = 56;              // mm/s²
const JUMP = 2.2;                // mm, how high a jump goes
const POP = 0.6;                 // mm, the little bounce when a part comes back around it
const CAM_DIST = 5;              // mm behind the tuna, + and - change it
const CAM_MIN = 2, CAM_MAX = 14;
const FADE_MS = 350;             // the parts fade, as in the viewer

/* ── Collision boxes from the model ───────────────────────── */
/* Heights of the part triangles over a grid, one grid per side. h holds
   how far a part reaches above the side's surface at each cell. */
function partGrids(parts, bounds, top, bottom) {
  const nx = Math.ceil((bounds.max.x - bounds.min.x) / CELL) + 1;
  const nz = Math.ceil((bounds.max.z - bounds.min.z) / CELL) + 1;
  const front = new Float32Array(nx * nz), back = new Float32Array(nx * nz);
  const x0 = bounds.min.x, z0 = bounds.min.z;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const mark = (grid, i, j, h) => {
    if (i < 0 || j < 0 || i >= nx || j >= nz) return;
    const k = j * nx + i;
    if (h > grid[k]) grid[k] = h;
  };
  for (const mesh of parts) {
    const pos = mesh.geometry.attributes.position;
    const idx = mesh.geometry.index;
    const n = idx ? idx.count : pos.count;
    const m = mesh.matrixWorld;
    for (let t = 0; t < n; t += 3) {
      a.fromBufferAttribute(pos, idx ? idx.getX(t) : t).applyMatrix4(m);
      b.fromBufferAttribute(pos, idx ? idx.getX(t + 1) : t + 1).applyMatrix4(m);
      c.fromBufferAttribute(pos, idx ? idx.getX(t + 2) : t + 2).applyMatrix4(m);
      const up = Math.max(a.y, b.y, c.y) - top;          // above the top surface
      const down = bottom - Math.min(a.y, b.y, c.y);     // below the bottom surface
      const grids = [];
      if (up > MIN_PART) grids.push([front, up]);
      if (down > MIN_PART) grids.push([back, down]);
      if (!grids.length) continue;
      const ax = (a.x - x0) / CELL, az = (a.z - z0) / CELL;
      const bx = (b.x - x0) / CELL, bz = (b.z - z0) / CELL;
      const cx = (c.x - x0) / CELL, cz = (c.z - z0) / CELL;
      const i0 = Math.floor(Math.min(ax, bx, cx)), i1 = Math.floor(Math.max(ax, bx, cx));
      const j0 = Math.floor(Math.min(az, bz, cz)), j1 = Math.floor(Math.max(az, bz, cz));
      for (const [grid, h] of grids) {
        if (i1 - i0 <= 1 && j1 - j0 <= 1) {
          for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) mark(grid, i, j, h);
          continue;
        }
        // cell centers inside the triangle, and the corners' own cells
        const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (Math.abs(d) < 1e-9) continue;              // seen edge on
        for (let i = i0; i <= i1; i++) {
          for (let j = j0; j <= j1; j++) {
            const px = i + 0.5, pz = j + 0.5;
            const l1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / d;
            const l2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / d;
            if (l1 >= -0.05 && l2 >= -0.05 && l1 + l2 <= 1.05) mark(grid, i, j, h);
          }
        }
        mark(grid, Math.floor(ax), Math.floor(az), h);
        mark(grid, Math.floor(bx), Math.floor(bz), h);
        mark(grid, Math.floor(cx), Math.floor(cz), h);
      }
    }
  }
  return { nx, nz, x0, z0, front, back };
}
/* Touching cells of about the same height become one box:
   { x0, x1, z0, z1, h } in the side's own surface frame */
function boxesOf(grid, nx, nz, x0, z0) {
  const seen = new Uint8Array(nx * nz);
  const stack = new Int32Array(nx * nz);
  const boxes = [];
  for (let k = 0; k < nx * nz; k++) {
    if (seen[k] || grid[k] <= MIN_PART) continue;
    let sp = 0, i0 = nx, i1 = -1, j0 = nz, j1 = -1, h = 0;
    stack[sp++] = k; seen[k] = 1;
    while (sp) {
      const q = stack[--sp];
      const i = q % nx, j = (q - i) / nx, hq = grid[q];
      if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
      if (hq > h) h = hq;
      const nb = [i > 0 ? q - 1 : -1, i < nx - 1 ? q + 1 : -1, j > 0 ? q - nx : -1, j < nz - 1 ? q + nx : -1];
      for (const r of nb) {
        if (r < 0 || seen[r] || grid[r] <= MIN_PART || Math.abs(grid[r] - hq) > JOIN) continue;
        seen[r] = 1;
        stack[sp++] = r;
      }
    }
    boxes.push({ x0: x0 + i0 * CELL, x1: x0 + (i1 + 1) * CELL, z0: z0 + j0 * CELL, z1: z0 + (j1 + 1) * CELL, h });
  }
  return boxes;
}
/* Boxes in buckets 4 mm across, for quick lookups around the tuna */
function bucketed(boxes) {
  const B = 4, map = new Map();
  for (const b of boxes) {
    for (let i = Math.floor(b.x0 / B); i <= Math.floor(b.x1 / B); i++) {
      for (let j = Math.floor(b.z0 / B); j <= Math.floor(b.z1 / B); j++) {
        const key = i * 4096 + j;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(b);
      }
    }
  }
  return {
    all: boxes,
    near(x, z, r) {
      const out = new Set();
      for (let i = Math.floor((x - r) / B); i <= Math.floor((x + r) / B); i++) {
        for (let j = Math.floor((z - r) / B); j <= Math.floor((z + r) / B); j++) {
          const l = map.get(i * 4096 + j);
          if (l) for (const b of l) out.add(b);
        }
      }
      return out;
    },
  };
}
const hits = (b, x, z, r) => {
  const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1);
  return dx * dx + dz * dz < r * r;
};
/* The board's outline (a convex hull of the board's own points, seen from above) */
function hull(points) {
  points.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const lo = [], hi = [];
  for (const p of points) { while (lo.length >= 2 && cross(lo.at(-2), lo.at(-1), p) <= 0) lo.pop(); lo.push(p); }
  for (let i = points.length - 1; i >= 0; i--) { const p = points[i]; while (hi.length >= 2 && cross(hi.at(-2), hi.at(-1), p) <= 0) hi.pop(); hi.push(p); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
/* Keep a point inside a convex outline shrunk by r: push it back in along
   every edge it is past (a few rounds settle the corners) */
function keepInside(poly, x, z, r) {
  for (let round = 0; round < 3; round++) {
    let moved = false;
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
      const ex = bx - ax, ez = bz - az, len = Math.hypot(ex, ez) || 1;
      const nx = ez / len, nz = -ex / len;                 // outward normal (counterclockwise outline)
      const d = (x - ax) * nx + (z - az) * nz + r;
      if (d > 0) { x -= nx * d; z -= nz * d; moved = true; }
    }
    if (!moved) break;
  }
  return [x, z];
}

/* ── The tuna ──────────────────────────────────────────────── */
/* A small tuna, nose toward +z: a spindle body that narrows to the tail,
   a forked tail fin, two dorsal fins, small side fins and eyes. Steel blue
   on top and silver below. Every piece bends with the same sine in its
   vertex shader, more toward the tail. Exported so a check page can draw
   the tuna by itself. */
export function makeTuna(uniforms) {
  const L = TUNA_LEN, half = L / 2;
  const bend = (mat) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uniforms.uTime;
      sh.uniforms.uAmp = uniforms.uAmp;
      sh.vertexShader = 'uniform float uTime;\nuniform float uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float s = clamp((${half.toFixed(3)} - transformed.z) / ${L.toFixed(3)}, 0.0, 1.0);
        transformed.x += sin(uTime - s * 4.2) * uAmp * (0.15 + s * s);`);
    };
    return mat;
  };
  const g = new THREE.Group();
  // body
  const body = new THREE.SphereGeometry(1, 40, 24);
  const p = body.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const dark = new THREE.Color('#25466b'), light = new THREE.Color('#dfe3e8');
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const t = (1 - z) / 2;                                  // 0 at the nose, 1 at the tail
    const taper = t < 0.35 ? Math.sqrt(1 - Math.pow((0.35 - t) / 0.35, 2) * 0.55) : 1 - Math.pow((t - 0.35) / 0.65, 1.6) * 0.86;
    x *= 0.17 * taper; y *= 0.24 * taper; z *= half * 0.9;
    p.setXYZ(i, x, y, z);
    const k = THREE.MathUtils.smoothstep(y / (0.24 * Math.max(taper, 0.01)), -0.2, 0.35);
    const col = light.clone().lerp(dark, k);
    colors.set([col.r, col.g, col.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  body.computeVertexNormals();
  g.add(new THREE.Mesh(body, bend(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.35 }))));
  // fins, flat shapes standing up
  const finMat = bend(new THREE.MeshStandardMaterial({ color: '#2b4f78', roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide }));
  const fin = (pts, rotY = 0) => {
    const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), finMat);
    // the shape is drawn in (z, y): turn it to stand along the body
    m.geometry.rotateY(-Math.PI / 2 + rotY);
    return m;
  };
  const tz = -half * 0.9;
  g.add(fin([[tz + 0.05, 0], [tz - 0.18, 0.34], [tz - 0.1, 0.05], [tz - 0.1, -0.05], [tz - 0.18, -0.34]]));   // forked tail
  g.add(fin([[0.12, 0.18], [-0.05, 0.36], [-0.22, 0.14]]));                                                      // first dorsal
  g.add(fin([[-0.32, 0.1], [-0.4, 0.22], [-0.5, 0.06]]));                                                         // second dorsal
  g.add(fin([[-0.34, -0.08], [-0.42, -0.19], [-0.5, -0.05]]));                                                    // anal fin
  // side fins: long and swept back, out and a little down from each flank,
  // so they show from behind too
  for (const sx of [-1, 1]) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      sx * 0.14, -0.02, 0.32,      // root, front
      sx * 0.46, -0.15, -0.02,     // tip
      sx * 0.26, -0.08, 0.15,      // the curve of the back edge
      sx * 0.13, -0.06, 0.2,       // root, back
    ], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, finMat));
  }
  const eye = new THREE.SphereGeometry(0.035, 10, 8);
  const eyeMat = bend(new THREE.MeshStandardMaterial({ color: '#0b0d12', roughness: 0.2 }));
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(eye, eyeMat);
    e.position.set(sx * 0.105, 0.05, half * 0.62);
    g.add(e);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}

/* ── Walk mode ─────────────────────────────────────────────── */
/* createWalk(options) → { canvas, ready (a promise), start, setSide, setParts,
   lock, pause, zoom, stop }
   options: host (the box the canvas goes in), src (the model), boardMaterials,
   background (the band's color), side ('top' or 'back'), partsOn,
   onState(state) with 'walking' or 'paused' */
export function createWalk(opts) {
  const canvas = document.createElement('canvas');
  canvas.className = 'walk-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  opts.host.append(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(opts.background || '#ECE9E1');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  const sun = new THREE.DirectionalLight('#fff8ee', 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 800);

  const uniforms = { uTime: { value: 0 }, uAmp: { value: 0.05 } };
  const tuna = makeTuna(uniforms);
  scene.add(tuna);

  const flip = new THREE.Group();           // turns the board over for the underside
  const board = new THREE.Group();
  flip.add(board);
  scene.add(flip);

  let T = 1.6;                              // board thickness, measured
  let outline = { top: [], back: [] };
  let colliders = { top: bucketed([]), back: bucketed([]) };
  let partMats = [];

  const ready = (async () => {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(opts.src);
    const model = gltf.scene;
    model.scale.setScalar(MM);
    model.updateMatrixWorld(true);
    const BOARD = new Set(opts.boardMaterials);
    const boardMeshes = [], parts = [];
    model.traverse((o) => {
      if (!o.isMesh) return;
      (BOARD.has(o.material.name) ? boardMeshes : parts).push(o);
      o.castShadow = true;
      o.receiveShadow = true;
    });
    // the board's own extent and surfaces
    const bb = new THREE.Box3();
    boardMeshes.forEach((m) => bb.expandByObject(m));
    const top = bb.max.y, bottom = bb.min.y;
    T = top - bottom;
    const mid = (top + bottom) / 2, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    // everything is measured where the model was loaded, then it moves to
    // the middle: the top surface at y = 0, the board's middle at x = z = 0
    // its outline, from the board's points seen from above
    const pts = [];
    const v = new THREE.Vector3();
    for (const m of boardMeshes) {
      const pos = m.geometry.attributes.position;
      const stepBy = Math.max(1, Math.floor(pos.count / 4000));
      for (let i = 0; i < pos.count; i += stepBy) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        pts.push([v.x - cx, v.z - cz]);
      }
    }
    const h = hull(pts);
    outline = { top: h, back: h.map(([x, z]) => [x, -z]).reverse() };
    // the part boxes, each side in its own frame (x across, z mirrored on the back)
    const all = new THREE.Box3().setFromObject(model);
    const g = partGrids(parts, all, top, bottom);
    const front = boxesOf(g.front, g.nx, g.nz, g.x0 - cx, g.z0 - cz);
    const under = boxesOf(g.back, g.nx, g.nz, g.x0 - cx, g.z0 - cz).map((b) => ({ x0: b.x0, x1: b.x1, z0: -b.z1, z1: -b.z0, h: b.h }));
    colliders = { top: bucketed(front), back: bucketed(under) };
    model.position.set(-cx, -mid, -cz);
    board.add(model);
    flip.position.y = -T / 2;
    // the parts' materials, for the fade
    const seen = new Set();
    for (const m of parts) if (!seen.has(m.material)) { seen.add(m.material); partMats.push(m.material); }
    partMats = partMats.map((m) => ({ m, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite }));
    // light from high up to one side, wide enough for the whole board
    const span = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.75;
    sun.position.set(span * 0.35, span * 1.2, span * 0.55);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: span * 4 });
    sun.shadow.camera.updateProjectionMatrix();
    setSideNow(opts.side || 'top', true);
    setPartsNow(opts.partsOn !== false, true);
    stats.boxes = { top: front.length, back: under.length };
    resize();
    render();
  })();

  /* ── State ── */
  const stats = {};
  let side = 'top';
  let partsOn = true, alpha = 1, fadeFrom = 1, fadeTo = 1, fadeAt = 0;
  const me = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, ground: true };
  let pitch = 0.55, dist = CAM_DIST, camDist = CAM_DIST;
  let walking = false, active = false, raf = 0, last = 0, wig = 0;
  const keys = new Set();

  function boxesNow() { return partsOn ? colliders[side] : null; }
  /* The ground under a footprint: the board, or the highest box under it
     that is no higher than reach */
  function groundAt(x, z, reach) {
    let g = 0;
    const c = boxesNow();
    if (!c) return 0;
    for (const b of c.near(x, z, RADIUS)) if (hits(b, x, z, RADIUS) && b.h <= reach && b.h > g) g = b.h;
    return g;
  }
  function blocked(x, z, feet) {
    const c = boxesNow();
    if (!c) return false;
    for (const b of c.near(x, z, RADIUS)) if (hits(b, x, z, RADIUS) && b.h > feet + STEP) return true;
    return false;
  }
  /* The highest box around the tuna's footprint right now */
  function highestAround(x, z) {
    let h = 0;
    const c = boxesNow();
    if (!c) return 0;
    for (const b of c.near(x, z, RADIUS)) if (hits(b, x, z, RADIUS) && b.h > h) h = b.h;
    return h;
  }

  /* A start spot: near the middle, on bare board if there is any */
  function place() {
    const c = colliders[side];
    for (let r = 0; r < 60; r += 0.5) {
      for (let a = 0; a < Math.PI * 2; a += 0.4) {
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!partsOn || !c.all.some((b) => hits(b, x, z, RADIUS * 1.6))) {
          [me.x, me.z] = keepInside(outline[side], x, z, RADIUS);
          me.y = 0; me.vy = 0;
          return;
        }
      }
    }
  }

  function setSideNow(s, first) {
    if (s !== 'top' && s !== 'back') return;
    const was = side;
    side = s;
    flip.rotation.x = s === 'back' ? Math.PI : 0;
    flip.updateMatrixWorld(true);
    if (first) { place(); return; }
    if (was !== s) {
      // the same spot, seen from the other side: z and the heading mirror
      me.z = -me.z;
      me.yaw = Math.PI - me.yaw;
      [me.x, me.z] = keepInside(outline[side], me.x, me.z, RADIUS);
      me.y = Math.max(groundAt(me.x, me.z, Infinity), 0) + 0.6;   // a short drop onto the other side
      if (blocked(me.x, me.z, me.y - 0.6)) { me.y = highestAround(me.x, me.z); }
      me.vy = 0;
      me.ground = false;
    }
  }
  function setPartsNow(on, first) {
    const was = partsOn;
    partsOn = on;
    fadeFrom = alpha; fadeTo = on ? 1 : 0; fadeAt = performance.now();
    if (first) { alpha = fadeTo; paintParts(alpha); return; }
    if (on && !was) {
      // inside a part that just came back: up onto its top, with a small bounce
      const h = highestAround(me.x, me.z);
      if (h > me.y + STEP) {
        me.y = h;
        me.vy = Math.sqrt(2 * GRAVITY * POP);
        me.ground = false;
      }
    } else if (!on) {
      me.ground = false;                        // nothing under it now but the board: it falls
    }
  }
  function paintParts(a) {
    for (const s of partMats) {
      if (a >= 1) {
        s.m.transparent = s.transparent; s.m.opacity = s.opacity; s.m.depthWrite = s.depthWrite;
      } else {
        s.m.transparent = true; s.m.opacity = s.opacity * a; s.m.depthWrite = a > 0.5;
      }
      s.m.visible = a > 0.001;
      s.m.needsUpdate = true;
    }
  }

  /* ── Input ── */
  const KEY = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  function onKey(e) {
    if (!walking) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.type === 'keydown' && me.ground && !e.repeat) { me.vy = Math.sqrt(2 * GRAVITY * JUMP); me.ground = false; }
      return;
    }
    const k = KEY[e.code];
    if (!k) return;
    e.preventDefault();
    if (e.type === 'keydown') keys.add(k); else keys.delete(k);
  }
  function onMouse(e) {
    if (!walking) return;
    me.yaw -= e.movementX * 0.0028;
    pitch = Math.min(1.25, Math.max(0.08, pitch + e.movementY * 0.0022));
  }
  function onLock() {
    const locked = document.pointerLockElement === canvas;
    if (locked && active) {
      walking = true;
      last = 0;
      opts.onState && opts.onState('walking');
      loop();
    } else if (!locked && walking) {
      walking = false;
      keys.clear();
      opts.onState && opts.onState('paused');
    }
  }
  function onLockError() {
    if (active) opts.onState && opts.onState('paused');
  }
  function onBlur() { keys.clear(); }

  /* ── The frame ── */
  const ray = new THREE.Ray(), hitPt = new THREE.Vector3(), boxTmp = new THREE.Box3();
  function step(dt) {
    // fade
    if (alpha !== fadeTo) {
      const k = Math.min(1, (performance.now() - fadeAt) / FADE_MS);
      alpha = fadeFrom + (fadeTo - fadeFrom) * k;
      paintParts(alpha);
    }
    // walking
    let moving = false;
    if (walking) {
      const f = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0);
      const s = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
      if (f || s) {
        moving = true;
        const len = Math.hypot(f, s);
        const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);           // forward
        const rx = -fz, rz = fx;                                       // right
        const dx = ((fx * f + rx * s) / len) * SPEED * dt, dz = ((fz * f + rz * s) / len) * SPEED * dt;
        // slide along walls: the whole move, else each part of it
        const tryMove = (x, z) => {
          [x, z] = keepInside(outline[side], x, z, RADIUS);
          if (blocked(x, z, me.y)) return false;
          me.x = x; me.z = z;
          return true;
        };
        if (!tryMove(me.x + dx, me.z + dz)) { tryMove(me.x + dx, me.z) || tryMove(me.x, me.z + dz); }
      }
      wig += dt * (moving ? 15 : 7);
    }
    // gravity, landing, and walking off an edge (runs paused too, so it settles)
    const ground = groundAt(me.x, me.z, me.y + STEP);
    if (me.ground && ground < me.y - 1e-4) me.ground = false;
    if (me.ground && ground > me.y) me.y = ground;                     // a little step up
    if (me.ground) {
      // inside a part somehow (it can't walk in): up onto its top, as when parts come back
      const h = highestAround(me.x, me.z);
      if (h > me.y + STEP) { me.y = h; me.vy = Math.sqrt(2 * GRAVITY * POP); me.ground = false; }
    }
    if (!me.ground) {
      me.vy -= GRAVITY * dt;
      me.y += me.vy * dt;
      const g = groundAt(me.x, me.z, Math.max(me.y, me.y - me.vy * dt) + 1e-4);
      if (me.vy <= 0 && me.y <= g) { me.y = g; me.vy = 0; me.ground = true; }   // lands only on the way down
    }
    uniforms.uTime.value = wig;
    uniforms.uAmp.value = moving ? 0.075 : 0.045;
    // the tuna
    tuna.position.set(me.x, me.y + 0.3, me.z);                         // the tail fin just clears the ground
    tuna.rotation.y = me.yaw;
    // the camera: behind and above, in front of anything in the way
    const head = new THREE.Vector3(me.x, me.y + 0.45, me.z);
    const back = new THREE.Vector3(-Math.sin(me.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(me.yaw) * Math.cos(pitch));
    let free = dist;
    ray.set(head, back);
    const c = boxesNow();
    if (c) {
      const end = head.clone().addScaledVector(back, dist);
      const r = Math.hypot(end.x - head.x, end.z - head.z) + 0.5;
      for (const b of c.near((head.x + end.x) / 2, (head.z + end.z) / 2, r)) {
        boxTmp.min.set(b.x0 - 0.1, -1, b.z0 - 0.1);
        boxTmp.max.set(b.x1 + 0.1, b.h + 0.1, b.z1 + 0.1);
        if (boxTmp.containsPoint(head)) continue;                     // standing in its margin
        if (ray.intersectBox(boxTmp, hitPt)) free = Math.min(free, hitPt.distanceTo(head));
      }
    }
    if (back.y < 0) free = Math.min(free, (head.y - 0.15) / -back.y);   // never under the board
    camDist = free < camDist ? free : camDist + (free - camDist) * Math.min(1, dt * 4);
    camDist = Math.max(0.35, camDist);
    camera.position.copy(head).addScaledVector(back, camDist);
    camera.position.y = Math.max(camera.position.y, 0.15);
    camera.lookAt(head);
    return moving;
  }
  function render() { renderer.render(scene, camera); }
  function loop() {
    if (raf || !active) return;
    raf = requestAnimationFrame(function tick(now) {
      raf = 0;
      if (!active) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      step(dt);
      render();
      // keep going while walking, fading or settling
      if (walking || alpha !== fadeTo || !me.ground) raf = requestAnimationFrame(tick);
      else last = 0;
    });
  }
  function resize() {
    const w = canvas.clientWidth || opts.host.clientWidth, h = canvas.clientHeight || opts.host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (active && !raf) { step(0); render(); }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(opts.host);

  /* ── What js/manta.js calls ── */
  function lock() {
    if (!active) return;
    try {
      const p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(onLockError);
    } catch (_) { onLockError(); }
  }
  function start(o = {}) {
    active = true;
    canvas.hidden = false;
    if (o.side) setSideNow(o.side);
    if (o.partsOn !== undefined && o.partsOn !== partsOn) setPartsNow(o.partsOn);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('keyup', onKey, true);
    document.addEventListener('mousemove', onMouse);
    document.addEventListener('pointerlockchange', onLock);
    document.addEventListener('pointerlockerror', onLockError);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('click', lock);
    resize();
    step(0);
    render();
    lock();
  }
  function pause() {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }
  function stop() {
    pause();
    active = false;
    walking = false;
    keys.clear();
    cancelAnimationFrame(raf);
    raf = 0;
    canvas.hidden = true;
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('keyup', onKey, true);
    document.removeEventListener('mousemove', onMouse);
    document.removeEventListener('pointerlockchange', onLock);
    document.removeEventListener('pointerlockerror', onLockError);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('click', lock);
  }
  return {
    canvas, ready, start, stop, lock, pause,
    setSide(s) { setSideNow(s); loop(); },
    setParts(on) { if (on !== partsOn) { setPartsNow(on); loop(); } },
    zoom(f) { dist = Math.min(CAM_MAX, Math.max(CAM_MIN, dist * f)); camDist = Math.min(camDist, dist); if (!walking) { step(0); render(); } },
    /* for the checks: where the tuna is, and the boxes */
    debug: () => ({ ...me, side, partsOn, walking, alpha, dist, camDist, cam: camera.position.toArray(), boxes: stats.boxes,
      under: groundAt(me.x, me.z, me.y + STEP), highest: highestAround(me.x, me.z) }),
    debugBoxes: () => colliders[side].all,
    debugTeleport(x, z, y = 0) { me.x = x; me.z = z; me.y = y; me.vy = 0; me.ground = false; loop(); },
    debugFace(yaw) { me.yaw = yaw; },
  };
}

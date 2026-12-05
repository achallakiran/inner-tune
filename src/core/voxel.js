// Minimal voxel toolkit: everything is built from a small number of chunky boxes,
// merged into one geometry per object so a whole scene stays at a handful of draw calls.
import * as THREE from 'three';

const FACES = [
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: 0.86 },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: 0.86 },
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1.0 },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.6 },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: 0.93 },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: 0.8 },
];

let seed = 1;
export function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
export function setSeed(s) { seed = s; }

/**
 * Builder collects boxes then bakes them into one BufferGeometry with vertex colours.
 * box(x, y, z, w, h, d, colour, opts) — (x, y, z) is the min corner.
 * opts.jitter: random brightness variation per box (default 0.04) for a hand-made feel.
 * opts.top: a different colour for the top face (grass on dirt, snow on rock...).
 */
export class VoxelBuilder {
  constructor() { this.pos = []; this.nrm = []; this.col = []; this.idx = []; }

  box(x, y, z, w, h, d, colour, opts = {}) {
    const base = new THREE.Color(colour);
    const top = opts.top ? new THREE.Color(opts.top) : null;
    const j = 1 + (rand() * 2 - 1) * (opts.jitter ?? 0.04);
    for (const f of FACES) {
      const c = (f.n[1] === 1 && top ? top : base).clone().multiplyScalar(f.shade * j);
      const start = this.pos.length / 3;
      for (const v of f.v) {
        this.pos.push(x + v[0] * w, y + v[1] * h, z + v[2] * d);
        this.nrm.push(...f.n);
        this.col.push(c.r, c.g, c.b);
      }
      this.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
    return this;
  }

  /** Box centred on x/z, sitting on y. */
  block(cx, y, cz, w, h, d, colour, opts) { return this.box(cx - w / 2, y, cz - d / 2, w, h, d, colour, opts); }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }

  mesh(material) { return new THREE.Mesh(this.geometry(), material ?? solidMaterial()); }
}

export function solidMaterial() {
  return new THREE.MeshLambertMaterial({ vertexColors: true });
}

/** Unlit glowing material for lamps and windows; brightness above 1 feeds the glow pass. */
export function glowMaterial(colour, intensity = 1) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(intensity), fog: false, toneMapped: false });
  m.userData.base = new THREE.Color(colour);
  m.setIntensity = i => m.color.copy(m.userData.base).multiplyScalar(i);
  return m;
}

// Voxel grid with hidden-face culling and a touch of per-cell brightness jitter (shared by the war skin).
import * as THREE from 'three';
const FACES = [
  [1, 0, 0, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [-1, 0, 0, [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
  [0, 1, 0, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [0, 0, 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [0, 0, -1, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];

export class Vox {
  constructor() { this.m = new Map(); }
  set(x, y, z, c) { this.m.set(`${x},${y},${z}`, [x, y, z, c]); return this; }
  box(x0, y0, z0, x1, y1, z1, c) { for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) this.set(x, y, z, c); return this; }
  geometry() {
    const pos = [], nor = [], col = [], idx = [], c = new THREE.Color();
    for (const [x, y, z, hex] of this.m.values()) {
      const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453, j = 1 + ((h - Math.floor(h)) - .5) * .09;
      c.set(hex); c.multiplyScalar(j);
      for (const [dx, dy, dz, q] of FACES) {
        if (this.m.has(`${x + dx},${y + dy},${z + dz}`)) continue;
        const b = pos.length / 3;
        for (const [a, bb, cc] of q) { pos.push(x + a, y + bb, z + cc); nor.push(dx, dy, dz); col.push(c.r, c.g, c.b); }
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    return g;
  }
}

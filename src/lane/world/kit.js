// The kit every Lane Drive world builder shares: seeded randomness, cached flat-shaded materials, the world-curve shader patch,
// and merging many small meshes into one (so a whole stretch of road costs a handful of draw calls).
import * as THREE from 'three';

export const LANEW = 3.2;

export const PALETTES = {
  forest: { sky: ['#4f9a98', '#cfe08a', '#ffeaa8'], fog: '#e8e49a', ground: ['#7aa530', '#8fbb3c', '#5f8f2c'], shoulder: '#8a7a52', road: '#c9a46a', rock: ['#9aa090', '#b3b8a6', '#7e8576'], sun: '#fff7d0', sunDir: [26, 18, -60], amb: '#fff1c4', ambI: 1.0, sunI: 2.1, sunCol: '#ffe7a8', line: '#fff5d6', shade: '#2f5d2a', hills: '#8fb27a', mud: ['#5a4326', '#7a5b34'] },
  desert: { sky: ['#d9694a', '#f4a060', '#ffe0a8'], fog: '#f0b283', ground: ['#d9783a', '#c8672f', '#e48a47'], shoulder: '#c8672f', road: '#47434f', rock: ['#c9824e', '#b46f3f', '#d89a66'], sun: '#fff1cf', sunDir: [-30, 16, -60], amb: '#ffd2a6', ambI: .9, sunI: 2.3, sunCol: '#ffcf9a', line: '#ffffff', shade: '#7a3b2a', hills: '#d68a5e', mud: ['#4d3a2a', '#6b5239'] },
  silent: { sky: ['#7d7d7d', '#b9b9b9', '#ececec'], fog: '#cfcfcf', ground: ['#8b8b8b', '#9c9c9c', '#6f6f6f'], shoulder: '#a8a8a8', road: '#474747', rock: ['#b4b4b4', '#d0d0d0', '#8c8c8c'], sun: '#ffffff', sunDir: [20, 20, -60], amb: '#ffffff', ambI: 1.05, sunI: 2.2, sunCol: '#ffffff', line: '#f2f2f2', shade: '#3a3a3a', hills: '#a0a0a0', mud: ['#555555', '#6c6c6c'] },
  snow: { sky: ['#8fa8c4', '#c9d6e6', '#f2f6fb'], fog: '#dfe7f1', ground: ['#f4f7fb', '#e6edf5', '#dbe4ef'], shoulder: '#cdd8e6', road: '#59606b', rock: ['#9aa6b6', '#b8c2d0', '#8a96a8'], sun: '#ffffff', sunDir: [20, 16, -60], amb: '#e7efff', ambI: 1.15, sunI: 1.8, sunCol: '#fff4e0', line: '#ffffff', shade: '#8794aa', hills: '#d3deeb', mud: ['#5a5f6a', '#767c88'] },
  dream: { sky: ['#6a5fb0', '#d7a6d9', '#ffe3ee'], fog: '#f1d4ea', ground: ['#b9a4e6', '#c9b6f0', '#9d8bd6'], shoulder: '#d9b6d8', road: '#7a6aa6', rock: ['#d8c9f5', '#ece0ff', '#b8a6e0'], sun: '#fff6e8', sunDir: [14, 22, -60], amb: '#ffd9f0', ambI: 1.1, sunI: 1.5, sunCol: '#ffe6f6', line: '#fff0fa', shade: '#6a5aa8', hills: '#b69ce0', mud: ['#7a5a8a', '#9c78a8'] },
  night: { sky: ['#070b24', '#2a3470', '#6b78c8'], fog: '#26307a', ground: ['#14302a', '#1b3d33', '#102822'], shoulder: '#1b3d33', road: '#2b3152', rock: ['#59608a', '#4a5078', '#6b739c'], sun: '#e4eaff', sunDir: [24, 30, -70], amb: '#9fb0f0', ambI: 1.5, sunI: 2.0, sunCol: '#b9c8f2', line: '#aab4e6', shade: '#0a1020', hills: '#2c3780', mud: ['#2a2a3a', '#3a3a52'] },
};

export function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const CURVE_CHUNK = `
  vec4 mvPosition = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  mvPosition = modelViewMatrix * mvPosition;
  float bendD = max( 0.0, -mvPosition.z - 28.0 );
  mvPosition.x += uBend * pow( bendD / 80.0, 2.0 ) * 22.0;
  gl_Position = projectionMatrix * mvPosition;
`;

export function createKit(paletteName = 'forest', bend = -1) {
  const P = PALETTES[paletteName] ?? PALETTES.forest;
  const uniforms = { uBend: { value: bend } };
  const cache = new Map();

  /** Every material bends away down the road: the world curves to the side beyond the first few rows. */
  function curve(m) {
    m.onBeforeCompile = sh => {
      sh.uniforms.uBend = uniforms.uBend;
      sh.vertexShader = 'uniform float uBend;\n' + sh.vertexShader.replace('#include <project_vertex>', CURVE_CHUNK);
    };
    m.customProgramCacheKey = () => 'lane-curve';
    return m;
  }

  const kit = {
    THREE, P, paletteName, uniforms, curve,
    out: null, rnd: Math.random,
    rr(a, b) { return a + (b - a) * kit.rnd(); },
    /** Point the kit at a group to fill and a random source. */
    into(group, rnd) { kit.out = group; kit.rnd = rnd; return kit; },
    mat(c, o = {}) {
      const key = 's' + new THREE.Color(c).getHexString() + JSON.stringify(o);
      if (!cache.has(key)) cache.set(key, curve(new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .92, metalness: 0, ...o })));
      return cache.get(key);
    },
    basic(c, o = {}) {
      const key = 'b' + new THREE.Color(c).getHexString() + JSON.stringify(o);
      if (!cache.has(key)) cache.set(key, curve(new THREE.MeshBasicMaterial({ color: c, ...o })));
      return cache.get(key);
    },
    /** A material that takes its colour from vertices. kind: 'lit' or 'flat'. */
    vertex(kind, o = {}) {
      const key = 'v' + kind + JSON.stringify(o);
      if (!cache.has(key)) cache.set(key, curve(kind === 'flat' ? new THREE.MeshBasicMaterial({ vertexColors: true, ...o }) : new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .92, metalness: 0, ...o })));
      return cache.get(key);
    },
    jitter(g, a) {
      const p = g.attributes.position, seen = new Map();
      for (let i = 0; i < p.count; i++) {
        const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3);
        if (!seen.has(k)) seen.set(k, [(kit.rnd() - .5) * a, (kit.rnd() - .5) * a, (kit.rnd() - .5) * a]);
        const j = seen.get(k);
        p.setXYZ(i, p.getX(i) + j[0], p.getY(i) + j[1], p.getZ(i) + j[2]);
      }
      g.computeVertexNormals();
      return g;
    },
    rc(m) { return new THREE.Color(P.road).multiplyScalar(m); },
    lerpC(a, b, t) { return new THREE.Color(a).lerp(new THREE.Color(b), t); },
    add(m, x, y, z, ry = 0) { m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; kit.out.add(m); return m; },
  };
  return kit;
}

/**
 * Merges every mesh under `group` (group must sit at the origin) into a few meshes, one per material:
 * plain-coloured lit meshes fold into ONE vertex-coloured mesh; patches, lights and transparent bits keep their own material.
 * A whole row of hazards then costs a handful of draw calls instead of hundreds.
 */
export function mergeInto(kit, group) {
  const buckets = new Map(), consumed = [];
  group.updateMatrixWorld(true);
  (function walk(o) {
    o.children.slice().forEach(c => {
      if (!c.isMesh) { if (c.children.length) walk(c); return; }
      const m = c.material, fold = m.isMeshStandardMaterial && !m.vertexColors && !m.transparent;
      const target = fold ? kit.vertex('lit') : m, key = target.uuid + (c.castShadow ? 'c' : 'n');
      let b = buckets.get(key);
      if (!b) buckets.set(key, b = { target, cast: c.castShadow, pos: [], nor: [], col: [], wantN: !!target.isMeshStandardMaterial, wantC: fold || !!m.vertexColors });
      const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
      g.applyMatrix4(c.matrixWorld);
      if (b.wantN && !g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position.array;
      for (let i = 0; i < p.length; i++) b.pos.push(p[i]);
      if (b.wantN) { const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) b.nor.push(n[i]); }
      if (b.wantC) {
        if (fold) for (let i = 0; i < p.length / 3; i++) b.col.push(m.color.r, m.color.g, m.color.b);
        else { const cc = g.attributes.color.array; for (let i = 0; i < cc.length; i++) b.col.push(cc[i]); }
      }
      consumed.push(c); g.dispose();
    });
  })(group);
  consumed.forEach(c => { c.parent.remove(c); if (c.geometry) c.geometry.dispose(); });
  for (const b of buckets.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    if (b.wantN) g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    if (b.wantC) g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    const mesh = new THREE.Mesh(g, b.target);
    mesh.castShadow = b.cast; mesh.receiveShadow = true; group.add(mesh);
  }
}

// The world as a stream of chunks along the road: ground, road, lane lines and roadside props, built from the chunk's index alone
// (seeded, so the same song always gets the same scenery). The road itself is one continuous surface through every chunk.
import { LANEW, mulberry32, mergeInto } from './kit.js';
import { buriedRock, treeLow, pine, cactus, deadTree, pole, lamp } from './props.js';

export const CH = 60;     // chunk length along the road

export function terrainY(k, x, z, hw) {
  const d = Math.abs(x) - hw, ramp = Math.min(1, Math.max(0, (d - 5) / 16));
  const n = Math.sin(x * .11 + z * .07) * Math.cos(z * .09 - x * .05) * 3.2 + Math.sin(x * .31) * .6;
  return -.05 + n * ramp * (k.paletteName === 'forest' ? 1.1 : 1);
}

export function buildChunk(k, index, lanes, seed = 7) {
  const { THREE, P } = k, hw = lanes * LANEW / 2;
  const group = new THREE.Group(), rnd = mulberry32(index * 9973 + seed * 31 + lanes);
  k.into(group, rnd);
  const z0 = -index * CH, zc = z0 - CH / 2;

  // ground: a strip of low hills that flatten beside the road
  const gg = new THREE.PlaneGeometry(260, CH, 52, CH / 5);
  gg.rotateX(-Math.PI / 2);
  const gp = gg.attributes.position, gcol = [];
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = zc + gp.getZ(i);
    gp.setXYZ(i, x, terrainY(k, x, z, hw), z);
    const c = new THREE.Color(P.ground[Math.floor(rnd() * 3)]);
    if (k.paletteName === 'desert' && terrainY(k, x, z, hw) < -.8) c.multiplyScalar(.82);
    gcol.push(c.r, c.g, c.b);
  }
  gg.setAttribute('color', new THREE.Float32BufferAttribute(gcol, 3)); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, k.vertex('lit'));
  ground.receiveShadow = true; group.add(ground); group.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
  const gy = (x, z) => { ray.set(from.set(x, 60, z), down); const h = ray.intersectObject(ground); return h.length ? Math.max(h[0].point.y, -.05) : 0; };

  // road: one surface, with a slightly different colour on the shoulders
  const sh = 3.2, edges = [-hw - sh];
  for (let i = 0; i <= lanes; i++) edges.push(-hw + i * LANEW);
  edges.push(hw + sh);
  const nC = edges.length, zs = [];
  for (let z = z0; z >= z0 - CH - .01; z -= 3) zs.push(z);
  const rp = [], rcol = [], ri = [];
  zs.forEach(z => edges.forEach((e, ei) => {
    rp.push(e, 0, z);
    const base = new THREE.Color(ei === 0 || ei === nC - 1 ? P.shoulder : P.road), j = 1 + (rnd() - .5) * .07;
    rcol.push(base.r * j, base.g * j, base.b * j);
  }));
  for (let zi = 0; zi < zs.length - 1; zi++) for (let ei = 0; ei < nC - 1; ei++) { const a = zi * nC + ei, b = a + 1, c = a + nC, d = c + 1; ri.push(a, b, c, b, d, c); }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rcol, 3)); rg.setIndex(ri); rg.computeVertexNormals();
  const road = new THREE.Mesh(rg, k.vertex('lit')); road.receiveShadow = true; group.add(road);

  // lane dashes and solid edge lines, as one unlit mesh
  const lc = new THREE.Color(P.line), lp = [], lcol = [], li = [];
  const quad = (x, zA, zB, w) => { const b = lp.length / 3; lp.push(x - w, .03, zA, x + w, .03, zA, x + w, .03, zB, x - w, .03, zB); for (let i = 0; i < 4; i++) lcol.push(lc.r, lc.g, lc.b); li.push(b, b + 2, b + 1, b, b + 3, b + 2); };
  for (let z = z0 - 1; z > z0 - CH; z -= 4.4) for (let i = 1; i < lanes; i++) quad(-hw + i * LANEW, z, Math.max(z - 2, z0 - CH), .08);
  for (const s of [-1, 1]) quad(s * (hw - .1), z0, z0 - CH, .1);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lcol, 3)); lg.setIndex(li);
  const lines = new THREE.Mesh(lg, k.vertex('flat', { transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }));
  group.add(lines);

  // roadside props: everything stands on the real ground height, and rocks grow out of it
  const props = new THREE.Group(); k.into(props, rnd);
  if (k.paletteName === 'forest') {
    for (let z = z0 - 1; z > z0 - CH; z -= 3.1) for (const s of [-1, 1]) {
      if (rnd() < .55) { const b = buriedRock(k, k.rr(.28, .55), ['#9a9a92', '#b3b3a8', '#8a8a82'][Math.floor(rnd() * 3)], P.shoulder, true); b.position.set(s * (hw + k.rr(.5, 2.4)), 0, z); b.rotation.y = rnd() * 6; props.add(b); }
    }
  }
  for (let z = z0 - 1; z > z0 - CH; z -= k.rr(2.2, 4.2)) for (const s of [-1, 1]) {
    const d = hw + k.rr(5.5, 36), x = s * d, r = rnd(); let o;
    if (k.paletteName === 'desert') o = r < .34 ? buriedRock(k, k.rr(1, 3.2)) : r < .58 ? cactus(k, k.rr(.8, 1.4)) : r < .72 ? deadTree(k, k.rr(.9, 1.5)) : r < .8 && d < 12 ? pole(k) : buriedRock(k, k.rr(.6, 1.3));
    else if (k.paletteName === 'forest') o = r < .78 ? treeLow(k, k.rr(1, 2.1)) : buriedRock(k, k.rr(.7, 1.6), P.rock[1]);
    else o = r < .8 ? pine(k, k.rr(1.2, 2.4)) : d < 12 ? lamp(k) : buriedRock(k, k.rr(.7, 1.4));
    o.position.set(x, gy(x, z) - .04, z); o.rotation.y = rnd() * 6; props.add(o);
  }
  props.updateMatrixWorld(true);
  mergeInto(k, props);
  props.children.slice().forEach(c => group.add(c));
  return group;
}

export function disposeGroup(group) {
  group.traverse(o => { if (o.geometry) o.geometry.dispose(); });   // materials are shared through the kit and stay alive
}

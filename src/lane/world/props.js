// Low-poly props: trees, cacti, poles, lamps, boulders and the car. Each builder returns a Group or Mesh; the caller places it.
// Boulders are always built half-sunk into a ground-coloured mound, so they read as part of the ground, never as objects set on top of it.

export function rock(k, s, c) {
  const { THREE } = k;
  const m = new THREE.Mesh(k.jitter(new THREE.IcosahedronGeometry(1, 0), .35), k.mat(c || k.P.rock[Math.floor(k.rnd() * 3)]));
  m.scale.set(s * k.rr(.9, 1.3), s * k.rr(.6, .95), s * k.rr(.9, 1.3));
  return m;
}

/** A boulder (with smaller ones and pebbles around it) that grows out of a mound of earth. small = verge stones. */
export function buriedRock(k, s, c, gc, small = false) {
  const { THREE } = k, g = new THREE.Group(), col = c || k.P.rock[Math.floor(k.rnd() * 3)];
  const mound = new THREE.Mesh(k.jitter(new THREE.IcosahedronGeometry(1, 1), .1), k.mat(gc || k.P.ground[1]));
  mound.scale.set(s * (small ? 1.7 : 2.0), s * (small ? .3 : .4), s * (small ? 1.5 : 1.8)); mound.position.y = -.02 * s; g.add(mound);
  const n = small ? 1 : 1 + Math.floor(k.rnd() * 3);
  for (let i = 0; i <= n; i++) {
    const r = rock(k, i ? s * k.rr(.32, .55) : s, col), a = k.rnd() * 6.28, d = i ? s * k.rr(.95, 1.5) : 0;
    r.position.set(Math.cos(a) * d, r.scale.y * .12, Math.sin(a) * d); r.rotation.y = k.rnd() * 6; g.add(r);
  }
  for (let i = 0; i < (small ? 3 : 7); i++) {
    const pb = new THREE.Mesh(k.jitter(new THREE.IcosahedronGeometry(1, 0), .3), k.mat(col)), ps = s * k.rr(.07, .16);
    pb.scale.set(ps * 1.2, ps * .7, ps);
    const a = k.rnd() * 6.28, d = s * k.rr(.9, 1.9); pb.position.set(Math.cos(a) * d, ps * .15, Math.sin(a) * d); g.add(pb);
  }
  return g;
}

export function treeLow(k, s) {
  const { THREE } = k, g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(.18 * s, .24 * s, 1.4 * s, 5), k.mat('#6a4a2c')); tr.position.y = .7 * s; g.add(tr);
  const cs = k.paletteName === 'forest' ? ['#9bcc3e', '#86bb34', '#b0dc52'] : k.paletteName === 'night' ? ['#1f6b45', '#2a8a58', '#23774c'] : ['#a3a24a', '#8f8d3d', '#b4b256'];
  const cn = new THREE.Mesh(k.jitter(new THREE.IcosahedronGeometry(1.5 * s, 0), .3 * s), k.mat(cs[Math.floor(k.rnd() * 3)])); cn.position.y = 2.5 * s; g.add(cn);
  return g;
}

export function pine(k, s) {
  const { THREE } = k, g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(.15 * s, .2 * s, 1 * s, 5), k.mat('#5a3b26')); tr.position.y = .5 * s; g.add(tr);
  const cs = k.paletteName === 'night' ? ['#1c5e3d', '#23774c', '#2b9159'] : ['#2f6b3a', '#3a8446', '#4b9a52'];
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.5 - i * .35) * s, 1.7 * s, 6), k.mat(cs[i])); c.position.y = (1.4 + i) * s; g.add(c); }
  return g;
}

export function cactus(k, s) {
  const { THREE } = k, g = new THREE.Group(), m = k.mat('#6f8f3a');
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.4 * s, .45 * s, 3.2 * s, 6), m); b.position.y = 1.6 * s; g.add(b);
  for (const sd of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(.25 * s, .28 * s, 1.2 * s, 6), m); a.position.set(sd * .8 * s, 2.0 * s + sd * .2 * s, 0); g.add(a);
    const h = new THREE.Mesh(new THREE.BoxGeometry(.95 * s, .5 * s, .5 * s), m); h.position.set(sd * .5 * s, 1.5 * s + sd * .2 * s, 0); g.add(h);
  }
  return g;
}

export function deadTree(k, s) {
  const { THREE } = k, g = new THREE.Group(), m = k.mat('#4a3228');
  const t = new THREE.Mesh(new THREE.CylinderGeometry(.1 * s, .2 * s, 3 * s, 5), m); t.position.y = 1.5 * s; g.add(t);
  for (const [a, l] of [[.9, 1.6], [-.8, 1.3], [.4, 1]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.04 * s, .09 * s, l * s, 4), m); b.position.set(Math.sin(a) * .6 * s, 2.4 * s, 0); b.rotation.z = -a; g.add(b); }
  return g;
}

export function pole(k) {
  const { THREE } = k, g = new THREE.Group(), m = k.mat('#3a2a26');
  const t = new THREE.Mesh(new THREE.BoxGeometry(.2, 9, .2), m); t.position.y = 4.5; g.add(t);
  const c = new THREE.Mesh(new THREE.BoxGeometry(2.4, .16, .16), m); c.position.y = 8.3; g.add(c);
  return g;
}

export function lamp(k) {
  const { THREE } = k, g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.BoxGeometry(.16, 5, .16), k.mat('#39416a')); t.position.y = 2.5; g.add(t);
  const h = new THREE.Mesh(new THREE.BoxGeometry(1.1, .2, .4), k.basic('#ffd28a')); h.position.set(.5, 5, 0); g.add(h);
  return g;
}

/** The player's car, one lane wide: 66% of a lane plus wheels, so even in the outer lanes the near end stays on screen. */
export function makeCar(k, col, laneW = 3.2) {
  const { THREE } = k, g = new THREE.Group(), body = k.mat(col), dark = k.mat('#25222a'), bw = laneW * .66;
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; };
  box(bw, .8, 3.7, body, 0, .85, 0);
  box(bw * .9, .5, 1.2, body, 0, .65, -2.2);
  box(bw * .78, .75, 1.9, k.mat('#2a3350'), 0, 1.55, .2);
  box(bw * .72, .18, 1.5, body, 0, 1.98, .25);
  box(bw * .96, .12, .5, dark, 0, 1.55, 1.85);
  for (const sx of [-1, 1]) for (const sz of [-1.25, 1.25]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .42, 8), dark); w.rotation.z = Math.PI / 2; w.position.set(sx * (bw / 2 - .02), .5, sz); w.castShadow = true; g.add(w);
  }
  for (const sx of [-1, 1]) {
    box(.5, .2, .12, k.basic('#ff5a4d'), sx * bw * .34, 1.0, 1.86);
    box(.4, .18, .12, k.basic('#fff3c0'), sx * bw * .34, .85, -2.8);
  }
  return g;
}

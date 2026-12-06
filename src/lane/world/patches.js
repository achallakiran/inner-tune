// Road patches: potholes, puddles, mud, sand, gravel and the boulder that breaks through the road.
// Every patch is part of the road: a ragged, stretched, layered shape lying IN the surface (like the broken tarmac of the Bangalore ride),
// with crumbs and lumps half-sunk around it. Nothing is a round blot and nothing floats.

/** A ragged outline shared by several rings (outer edge → centre), each ring its own colour. Lies flat on the road. */
export function ragMesh(k, cx, cz, rx, rz, rings, y, o = {}) {
  const { THREE } = k, N = o.n || 22, rad = [], p1 = k.rnd() * 6, p2 = k.rnd() * 6, p3 = k.rnd() * 6;
  for (let i = 0; i < N; i++) { const a = i / N * 6.283; rad.push(1 + .2 * Math.sin(2 * a + p1) + .13 * Math.sin(3 * a + p2) + .08 * Math.sin(5 * a + p3) + (k.rnd() - .5) * .1); }
  const pos = [], col = [], idx = [], rot = o.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot);
  rings.forEach(rg => {
    const off = rg.off || [0, 0], c = new THREE.Color(rg.c);
    for (let i = 0; i < N; i++) {
      const a = i / N * 6.283, r = rad[i] * rg.s, lx = Math.cos(a) * r * rx + off[0], lz = Math.sin(a) * r * rz + off[1];
      pos.push(cx + lx * cr - lz * sr, y, cz + lx * sr + lz * cr); col.push(c.r, c.g, c.b);
    }
  });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const pm = { side: THREE.DoubleSide, ...(o.op ? { transparent: true, opacity: o.op } : {}) };   // layers are told apart by height, not depth offset (the camera's near plane is far enough out)
  const m = new THREE.Mesh(g, k.vertex(o.lit === false ? 'flat' : 'lit', pm));
  m.receiveShadow = true; k.out.add(m); return m;
}

/** A half-sunk lump: the bottom is below the road, so it reads as part of it. */
export function lump(k, x, z, s, c, sy = .7) {
  const { THREE } = k;
  const m = new THREE.Mesh(k.jitter(new THREE.IcosahedronGeometry(1, 0), .32), k.mat(c));
  m.scale.set(s * k.rr(1, 1.3), s * sy, s * k.rr(1, 1.3)); m.position.set(x, s * sy * .18, z); m.rotation.y = k.rnd() * 6;
  m.castShadow = true; m.receiveShadow = true; k.out.add(m); return m;
}

function crumbs(k, x, z, rx, rz, n, c, s0, s1) {
  for (let i = 0; i < n; i++) { const a = k.rnd() * 6.283, d = k.rr(.85, 1.25); lump(k, x + Math.cos(a) * rx * d, z + Math.sin(a) * rz * d, k.rr(s0, s1), new k.THREE.Color(c).multiplyScalar(k.rr(.85, 1.2)), .55); }
}

export function pothole(k, x, z) {
  const rot = k.rr(-.4, .4), rc = k.rc;
  ragMesh(k, x, z, 1.25, 1.55, [{ s: 1.18, c: rc(1.18) }, { s: 1.1, c: rc(1.45) }], .02, { rot, po: 1 });
  ragMesh(k, x, z, 1.05, 1.3, [{ s: 1, c: '#1a171c' }, { s: .8, c: '#0d0b10' }, { s: .4, c: '#050507', off: [.1, .1] }, { s: .02, c: '#030304' }], .035, { rot, po: 2 });
  for (let i = 0; i < 3; i++) { const a = k.rr(0, 6.28); ragMesh(k, x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.7, .07, k.rr(.5, .9), [{ s: 1, c: rc(.45) }, { s: .02, c: rc(.4) }], .03, { rot: a, po: 1, n: 8 }); }
  crumbs(k, x, z, 1.3, 1.6, 8, rc(1.5), .07, .16);
}

export function puddle(k, x, z) {
  const rot = k.rr(-.25, .25), rc = k.rc, lerpC = k.lerpC, night = k.paletteName === 'night', P = k.P;
  const deep = lerpC('#1d5f99', P.sky[0], .15).multiplyScalar(night ? .5 : 1), mid = lerpC('#62baf0', P.sky[1], .15).multiplyScalar(night ? .45 : 1), lite = lerpC('#ffffff', P.sky[2], .2).multiplyScalar(night ? .55 : 1);
  ragMesh(k, x, z, 1.12, 2.15, [{ s: 1.2, c: rc(.6) }, { s: 1.1, c: rc(.5) }], .02, { rot, po: 1 });               // wet road around it
  ragMesh(k, x, z, 1.0, 1.95, [{ s: 1, c: rc(1.4) }, { s: .95, c: rc(1.2) }], .03, { rot, po: 2 });                  // crumbled rim
  ragMesh(k, x, z, .94, 1.85, [{ s: 1, c: deep }, { s: .8, c: mid }, { s: .5, c: lerpC(mid, lite, .5), off: [-.1, -.35] }, { s: .02, c: lite, off: [-.16, -.5] }], .045, { rot, po: 3, lit: false });   // the water, with the sky in it
  ragMesh(k, x - .3, z - .6, .2, .75, [{ s: 1, c: lite }, { s: .02, c: '#ffffff' }], .055, { rot: rot * .5, po: 4, lit: false, op: .9, n: 10 });      // bright streak
  for (let i = 0; i < 2; i++) {                                                                                         // open ripple arcs, never full rings
    const arc = new k.THREE.Mesh(new k.THREE.RingGeometry(.45 + i * .4, .5 + i * .4, 28, 1, k.rr(0, 6), 2.1 + i * .6), k.basic('#e9f6ff', { transparent: true, opacity: .7 - i * .25, side: k.THREE.DoubleSide, depthWrite: false }));
    arc.rotation.x = -Math.PI / 2; arc.scale.y = 1.7; arc.position.set(x + .12, .06, z + .35); k.out.add(arc);
  }
  for (const [dx, dz, sx, sz] of [[.5, 3.15, .3, .5], [-.45, -3.2, .38, .55]]) ragMesh(k, x + dx, z + dz, sx, sz, [{ s: 1.15, c: rc(.58) }, { s: 1, c: deep }, { s: .65, c: mid }, { s: .02, c: lite }], .04, { po: 3, n: 12, lit: false });
  ragMesh(k, x + .05, z + 2.2, .16, .8, [{ s: 1, c: rc(.6) }, { s: .02, c: rc(.55) }], .035, { po: 2, n: 10 });         // trickle between the pools
  crumbs(k, x, z, 1.05, 2.0, 9, rc(1.5), .06, .15);
}

export function mud(k, x, z) {
  const rot = k.rr(-.3, .3), [mudC, mudL] = k.P.mud, rc = k.rc, lerpC = k.lerpC;
  ragMesh(k, x, z, 1.25, 2.0, [{ s: 1.18, c: lerpC(mudC, k.P.road, .45) }, { s: 1.08, c: lerpC(mudC, mudL, .5) }], .02, { rot, po: 1 });
  ragMesh(k, x, z, 1.12, 1.85, [{ s: 1, c: mudC }, { s: .75, c: lerpC(mudC, '#2a1d12', .5) }, { s: .45, c: mudL, off: [.15, -.3] }, { s: .02, c: lerpC(mudL, '#a07c4a', .5), off: [.2, -.4] }], .035, { rot, po: 2 });
  for (const sx of [-.5, .45]) ragMesh(k, x + sx, z, .12, 2.3, [{ s: 1, c: '#2a1d12' }, { s: .02, c: '#241810' }], .045, { rot: sx * .08, po: 3, n: 12 });   // wheel ruts
  crumbs(k, x, z, 1.3, 2.0, 12, mudC, .1, .24);
}

export function sand(k, x, z) {
  const sc = k.paletteName === 'night' ? '#6f6a64' : k.paletteName === 'forest' ? '#d8c488' : '#e6bf86';
  ragMesh(k, x, z, 1.45, 2.2, [{ s: 1.1, c: k.lerpC(k.P.road, sc, .4) }, { s: .95, c: sc }, { s: .5, c: k.lerpC(sc, '#fff3cf', .4), off: [.2, -.3] }, { s: .02, c: k.lerpC(sc, '#fff3cf', .55) }], .03, { rot: k.rr(-.3, .3), po: 2 });
  for (let i = 0; i < 22; i++) { const b = new k.THREE.Mesh(new k.THREE.BoxGeometry(.13, .1, .13), k.mat(['#f0d29a', '#e2bb7c', '#f6e0b0'][i % 3])); k.add(b, x + k.rr(-1.4, 1.4), .02, z + k.rr(-2, 2), k.rnd() * 3); }
}

export function gravel(k, x, z) {
  ragMesh(k, x, z, 1.4, 2.0, [{ s: 1.1, c: k.rc(1.0) }, { s: .9, c: k.rc(1.2) }, { s: .02, c: k.rc(1.25) }], .025, { rot: k.rr(-.3, .3), po: 1 });
  for (let i = 0; i < 34; i++) lump(k, x + k.rr(-1.4, 1.4), z + k.rr(-1.9, 1.9), k.rr(.08, .2), ['#6b7088', '#585d72', '#8c92ad', '#7a7f98'][i % 4], .6);
}

/** A boulder breaking up through the road: cracked, crumbled rim, sunk well below the surface, loose debris around the base. */
export function roadRock(k, x, z) {
  const rock0 = k.P.rock[0], rc = k.rc;
  ragMesh(k, x, z, 1.5, 1.7, [{ s: 1.2, c: rc(.5) }, { s: 1.1, c: rc(1.5) }], .02, { rot: k.rr(-.4, .4), po: 1 });
  for (let i = 0; i < 4; i++) { const a = k.rr(0, 6.28); ragMesh(k, x + Math.cos(a) * 1.3, z + Math.sin(a) * 1.4, .05, k.rr(.5, 1), [{ s: 1, c: rc(.4) }, { s: .02, c: rc(.35) }], .03, { rot: a, po: 1, n: 8 }); }
  const m = lump(k, x, z, 1.25, rock0, .85); m.position.y = .28;
  lump(k, x - 1.05, z + .9, .45, new k.THREE.Color(rock0).multiplyScalar(.9), .7);
  lump(k, x + 1.05, z - .8, .38, new k.THREE.Color(rock0).multiplyScalar(1.1), .7);
  lump(k, x + .5, z + 1.35, .28, rock0, .7);
  crumbs(k, x, z, 1.4, 1.6, 16, rc(1.6), .06, .17);
}

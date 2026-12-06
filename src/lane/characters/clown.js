// Character: the clown on a unicycle, turned to face the player (the camera sees his front: face, nose, bow tie). Wobbly: it leans hard, tips over easily and hops a lot.
export default {
  id: 'clown', title: 'Clown',
  tune: { lean: 2.6, spin: 1.2, hop: 1.1 },
  build(k) {
    const { THREE } = k, g = new THREE.Group();
    const M = c => k.mat(c);
    const part = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.rotation.set(rx, ry, rz); b.castShadow = true; g.add(b); return b; };
    const box = (w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0) => part(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c) : c, x, y, z, rx, ry, rz);
    // unicycle
    const tyre = part(new THREE.CylinderGeometry(.62, .62, .2, 14), M('#22202a'), 0, .62, 0, 0, 0, Math.PI / 2);
    part(new THREE.CylinderGeometry(.42, .42, .24, 14), M('#e83a3a'), 0, .62, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) box(.05, 1.1, .06, '#f4efe0', 0, .62, 0, i * Math.PI / 4, 0, 0).scale.set(1.5, 1, 1);
    box(.1, .95, .12, '#e83a3a', 0, 1.15, .02);                               // fork + seat post
    box(.2, .22, .12, '#e83a3a', 0, .62, 0);                                  // hub
    box(.5, .12, .34, '#2a1a44', 0, 1.62, 0);                                 // saddle
    for (const s of [-1, 1]) box(.34, .08, .16, '#ffd34d', s * .34, .62 + (s > 0 ? .0 : .0), 0);   // pedals
    // legs (rainbow patchwork trousers) and big red shoes
    const patch = ['#2f78d8', '#ff8a3d', '#4df08a', '#e83a3a', '#ffd34d', '#8a5cf0'];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) box(.3, .34, .32, patch[(i + (s > 0 ? 3 : 0)) % 6], s * .3, 1.45 - i * .3 + (s > 0 ? -.08 : .02), 0);
      box(.46, .22, .6, '#d8312c', s * .34, .62, -.08);
    }
    // body: rainbow jacket with tails, seen from behind
    box(.95, .85, .55, '#7a3fd0', 0, 2.25, 0);
    box(.42, .8, .08, '#fffdf4', 0, 2.25, -.3);                                // shirt front
    for (const x of [-.12, 0, .12]) box(.05, .8, .09, '#e83a3a', x, 2.25, -.31);   // vest stripes
    box(.3, .3, .1, '#ffd34d', -.32, 2.55, -.29); box(.26, .26, .1, '#4df08a', .33, 2.3, -.29); box(.24, .24, .1, '#2f78d8', -.34, 2.0, -.29);   // patches
    box(.26, .26, .12, '#e83a3a', 0, 2.72, -.33); box(.26, .2, .12, '#e83a3a', -.28, 2.72, -.32, 0, 0, .3); box(.26, .2, .12, '#e83a3a', .28, 2.72, -.32, 0, 0, -.3);   // bow tie
    for (const y of [2.5, 2.25, 2.0]) box(.09, .09, .1, '#ffd34d', 0, y, -.35);   // buttons
    for (let i = 0; i < 6; i++) box(.3, .26, .06, patch[i], -.32 + (i % 3) * .32, 2.5 - Math.floor(i / 3) * .36, .3);
    box(.8, .4, .5, '#ffd34d', 0, 1.78, .02);                                 // jacket tails
    box(.2, .5, .06, '#5a2aa0', -.25, 1.62, .3); box(.2, .5, .06, '#5a2aa0', .25, 1.62, .3);
    box(1.0, .1, .6, '#ffd34d', 0, 2.68, 0);                                  // collar band
    // arms up, reaching to catch (white gloves)
    for (const s of [-1, 1]) {
      box(.2, .75, .22, '#7a3fd0', s * .62, 2.85, -.12, -.5, 0, -s * .6);
      box(.3, .3, .26, '#ffffff', s * .86, 3.32, -.34);
    }
    // head, orange hair, top hat with a flower
    const head = new THREE.Mesh(k.jitter(new THREE.IcosahedronGeometry(.4, 0), .05), M('#f6e6d2')); head.position.set(0, 3.1, 0); head.castShadow = true; g.add(head);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(.3, .26, .3, '#ff7a1a', s * .46, 3.2 - i * .17, .02 + i * .04);
    box(.2, .3, .2, '#ff7a1a', 0, 3.1, .38);
    box(.7, .5, .12, '#ffffff', 0, 3.08, -.3);                                 // white face paint
    for (const x of [-.15, .15]) { box(.14, .1, .06, '#14110f', x, 3.17, -.37); box(.16, .05, .06, '#2f78d8', x, 3.3, -.37, 0, 0, x > 0 ? -.2 : .2); }   // eyes, brows
    const nose = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 6), M('#e83a3a')); nose.position.set(0, 3.06, -.42); g.add(nose);
    box(.3, .06, .06, '#e83a3a', 0, 2.93, -.37); box(.07, .08, .06, '#e83a3a', -.17, 2.97, -.37); box(.07, .08, .06, '#e83a3a', .17, 2.97, -.37);   // smile
    for (const x of [-.24, .24]) box(.1, .08, .05, '#ff8aa8', x, 3.02, -.37);  // cheeks
    box(.95, .1, .95, '#7a3fd0', 0, 3.42, 0);                                 // brim
    box(.62, .62, .62, '#8a4fe0', 0, 3.78, 0);                                // crown
    box(.64, .12, .64, '#ffd34d', 0, 3.58, 0);                                // hat band
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; box(.16, .06, .1, '#ffffff', Math.cos(a) * .17 + .22, 3.82 + Math.sin(a) * .14, -.3).rotation.z = a; }
    box(.12, .12, .12, '#ffd34d', .22, 3.82, -.3);
    const outer = new THREE.Group(); g.rotation.y = Math.PI; outer.add(g); return outer;   // turned round so he faces the camera
  },
};

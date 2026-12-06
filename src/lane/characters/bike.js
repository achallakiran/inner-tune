// Character: the bike. A narrow motorbike with a rider. Light and twitchy: it leans hard into lane changes and hops more over rough ground.
export default {
  id: 'bike', title: 'Bike',
  tune: { lean: 2.2, spin: 1.15, hop: 1.35 },
  build(k, { color = '#2a8fa0' } = {}) {
    const { THREE } = k, g = new THREE.Group(), dark = k.mat('#25222a'), body = k.mat(color);
    const box = (w, h, d, m, x, y, z, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; b.castShadow = true; b.receiveShadow = true; g.add(b); return b; };
    for (const z of [-.95, .95]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .2, 10), dark); w.rotation.z = Math.PI / 2; w.position.set(0, .5, z); w.castShadow = true; g.add(w); }
    box(.24, .3, 1.7, dark, 0, .85, 0);                 // frame
    box(.34, .32, .6, body, 0, 1.12, -.25);             // tank
    box(.32, .12, .7, dark, 0, 1.05, .4);               // seat
    box(.1, .8, .1, dark, 0, .95, -.95, -.3);           // fork
    box(.8, .08, .08, dark, 0, 1.4, -.85);              // handlebar
    box(.28, .2, .1, k.basic('#fff3c0'), 0, 1.15, -1.12);   // headlight
    box(.24, .1, .06, k.basic('#ff5a4d'), 0, 1.0, 1.05);    // tail light
    box(.5, .75, .4, k.mat('#ffd34d'), 0, 1.6, .15, -.35);   // rider's jacket
    box(.16, .6, .16, dark, -.28, 1.5, -.35, -.9); box(.16, .6, .16, dark, .28, 1.5, -.35, -.9);   // arms
    box(.2, .7, .22, dark, -.2, .95, .35); box(.2, .7, .22, dark, .2, .95, .35);                    // legs
    const head = new THREE.Mesh(k.jitter(new THREE.IcosahedronGeometry(.3, 0), .06), k.mat('#f4efe0')); head.position.set(0, 2.15, -.1); head.castShadow = true; g.add(head);
    return g;
  },
};

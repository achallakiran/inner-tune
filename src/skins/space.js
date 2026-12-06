// Space skin: a ship flying through a galaxy. Hard hazards are big dark asteroids, soft ones are drifting ice and debris.
import { registerSkin } from '../engine/skins.js';

const SOFT_ICE = new Set(['pothole', 'puddle', 'mud']);

function glowTex(THREE, inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const spaceSkin = registerSkin({
  id: 'space', label: 'Space', weather: [],
  build(THREE, { scene, rnd, hw, lanes, laneW, color = '#e8722a' }) {
    scene.fog = new THREE.Fog('#070a1c', 45, 250);
    scene.add(new THREE.HemisphereLight('#9db4ff', '#1a1030', 1.15));
    const sun = new THREE.DirectionalLight('#fff1d6', 2.1); sun.position.set(-30, 40, 20); scene.add(sun, sun.target);
    { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, '#03040c'); gr.addColorStop(.6, '#0b0f2a'); gr.addColorStop(1, '#1a1040'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }

    // far backdrop: stars, nebulae and a ringed planet. It rides with the camera so it never gets closer.
    const back = new THREE.Group(); scene.add(back);
    { const n = 1400, p = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u); p[i * 3] = Math.cos(a) * r * 320; p[i * 3 + 1] = Math.abs(u) * 320 * .9 + 8; p[i * 3 + 2] = Math.sin(a) * r * 320; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      back.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: .9 }))); }
    for (const [x, y, z, s, a, b] of [[-120, 70, -260, 260, 'rgba(255,80,200,.55)', 'rgba(255,80,200,0)'], [140, 50, -280, 300, 'rgba(60,200,255,.45)', 'rgba(60,200,255,0)'], [10, 120, -300, 240, 'rgba(150,90,255,.5)', 'rgba(150,90,255,0)']]) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(THREE, a, b), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      sp.position.set(x, y, z); sp.scale.set(s, s, 1); back.add(sp);
    }
    { const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(26, 2), new THREE.MeshLambertMaterial({ color: '#c9743a', flatShading: true, fog: false })); pl.position.set(95, 38, -250); back.add(pl);
      const ring = new THREE.Mesh(new THREE.RingGeometry(36, 50, 40), new THREE.MeshBasicMaterial({ color: '#e8c98a', side: THREE.DoubleSide, transparent: true, opacity: .55, fog: false })); ring.position.copy(pl.position); ring.rotation.x = 1.25; ring.rotation.y = .3; back.add(ring); }

    // lane strips: faint glowing lines on a plane that scrolls so the dashes stay fixed in the world
    const DASH = 8, lt = (() => { const c = document.createElement('canvas'); c.width = 128 * lanes; c.height = 128; const g = c.getContext('2d');
      g.fillStyle = 'rgba(90,160,255,.07)'; g.fillRect(0, 0, c.width, c.height);
      for (let l = 0; l <= lanes; l++) { g.fillStyle = l === 0 || l === lanes ? 'rgba(140,200,255,.9)' : 'rgba(140,200,255,.55)'; const x = l * 128; if (l === 0 || l === lanes) g.fillRect(Math.max(0, x - 3), 0, 3, 128); else g.fillRect(x - 1.5, 0, 3, 72); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 60 / DASH); return t; })();
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, 60 * 4), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false, fog: true }));
    strip.rotation.x = -Math.PI / 2; strip.position.y = -.4; scene.add(strip);

    // space dust that streams past, so speed is visible
    const dust = (() => { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (rnd() - .5) * 70; p[i * 3 + 1] = (rnd() - .35) * 24; p[i * 3 + 2] = -rnd() * 260; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#bcd4ff', size: 2, sizeAttenuation: false, transparent: true, opacity: .7 })); pts.frustumCulled = false; scene.add(pts); return { pts, p, n }; })();

    // the ship
    const player = new THREE.Group(), hull = new THREE.MeshLambertMaterial({ color, flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: '#2a2f45', flatShading: true });
    const body = new THREE.Mesh(new THREE.ConeGeometry(.55, 2.8, 6), hull); body.rotation.x = -Math.PI / 2; body.position.z = -.2; player.add(body);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.7, .1, 1.3), hull); w.position.set(s * 1, 0, .5); w.rotation.z = s * -.12; w.rotation.y = s * .35; player.add(w);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(.12, .5, .7), dark); tip.position.set(s * 1.75, .1, .8); player.add(tip);
    }
    const fin = new THREE.Mesh(new THREE.BoxGeometry(.1, .7, .9), dark); fin.position.set(0, .55, 1); player.add(fin);
    const cock = new THREE.Mesh(new THREE.SphereGeometry(.34, 8, 6), new THREE.MeshBasicMaterial({ color: '#8de9ff' })); cock.scale.set(1, .7, 1.5); cock.position.set(0, .3, -.3); player.add(cock);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(.3, 1.4, 6), new THREE.MeshBasicMaterial({ color: '#ffb347' })); flame.rotation.x = Math.PI / 2; flame.position.z = 1.9; player.add(flame);
    player.scale.setScalar(.62);

    const rockMat = new THREE.MeshLambertMaterial({ color: '#4a3b3b', flatShading: true }), hotMat = new THREE.MeshBasicMaterial({ color: '#ff6a2a' });
    const iceMat = new THREE.MeshLambertMaterial({ color: '#9fd6ff', flatShading: true }), dbMat = new THREE.MeshLambertMaterial({ color: '#8d8f9a', flatShading: true });
    const geo = [new THREE.IcosahedronGeometry(1, 0), new THREE.DodecahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 1)];
    // hazards are drawn as instances: one draw call per part type, however many rocks are on screen
    const parts = { rock: { geo: geo[2], mat: rockMat }, hot: { geo: geo[0], mat: hotMat }, ice: { geo: geo[0], mat: iceMat }, deb: { geo: geo[1], mat: dbMat } };
    const hazard = (kind, r) => {
      const out = [], hard = !(['pothole', 'puddle', 'mud', 'sand', 'gravel'].includes(kind));
      if (hard) {
        out.push({ t: 'rock', p: [0, 1.2, 0], s: [1.4 + r() * .4, 1.1 + r() * .4, 1.3 + r() * .3], r: [r() * 6, r() * 6, r() * 6] });
        for (let i = 0; i < 2; i++) out.push({ t: 'hot', p: [(r() - .5) * 1.6, 1.2 + (r() - .5) * 1.2, (r() - .5) * 1.6], s: [.2, .2, .2], r: [0, 0, 0] });
      } else {
        const t = SOFT_ICE.has(kind) ? 'ice' : 'deb';
        for (let i = 0; i < 2; i++) { const z = .3 + r() * .25; out.push({ t, p: [(r() - .5) * 2, .5 + r() * 1.1, (r() - .5) * 2], s: [z, z, z], r: [r() * 6, r() * 6, 0] }); }
      }
      return out;
    };

    return {
      scene, player, parts, hazard,
      update(z, t, camera) {
        back.position.copy(camera.position);
        strip.position.z = z - 120; strip.material.map.offset.y = (z / DASH) % 1; strip.position.x = 0;
        flame.scale.set(1, .8 + Math.sin(t * 40) * .25, 1);
        const a = dust.p; for (let i = 0; i < dust.n; i++) { const dz = a[i * 3 + 2] - z; if (dz > 30) a[i * 3 + 2] -= 290; else if (dz < -260) a[i * 3 + 2] += 290; }
        dust.pts.geometry.attributes.position.needsUpdate = true; dust.pts.position.set(0, 0, 0);
      },
      accent: 0,
    };
  },
});

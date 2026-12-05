// Soft drifting mist banks and floating light motes (fireflies, dust, petals...).
import * as THREE from 'three';
import { NOISE } from './noise.glsl.js';

export function createMist({ width, height, position, seed = 0 }) {
  const uniforms = { uTime: { value: 0 }, uCol: { value: new THREE.Color('#8090c0') }, uAmt: { value: 0.4 }, uSeed: { value: seed } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, fog: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uAmt, uSeed; uniform vec3 uCol; varying vec2 vUv;
      ${NOISE}
      void main(){
        float n = fbm(vec2(vUv.x * 5.0 + uTime * 0.03 + uSeed, vUv.y * 2.2 - uTime * 0.01));
        float bottom = 1.0 - smoothstep(0.0, 0.85, vUv.y);
        float sides = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
        float a = smoothstep(0.25, 0.85, n) * bottom * sides * uAmt;
        gl_FragColor = vec4(uCol, a);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.position.copy(position);
  mesh.position.y += height / 2;
  return { mesh, uniforms };
}

export function createMotes({ count = 40, bounds, colour = '#ffd88a', size = 14 }) {
  const pos = new Float32Array(count * 3), phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const b = bounds[i % bounds.length];
    pos[i * 3] = b.min.x + Math.random() * (b.max.x - b.min.x);
    pos[i * 3 + 1] = b.min.y + Math.random() * (b.max.y - b.min.y);
    pos[i * 3 + 2] = b.min.z + Math.random() * (b.max.z - b.min.z);
    phase[i] = Math.random() * 100;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const uniforms = { uTime: { value: 0 }, uCol: { value: new THREE.Color(colour) }, uAmt: { value: 1 }, uSize: { value: size }, uPR: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    vertexShader: /* glsl */`
      uniform float uTime, uSize, uPR; attribute float aPhase; varying float vA;
      void main(){
        vec3 p = position + vec3(sin(uTime*0.3+aPhase)*0.8, sin(uTime*0.5+aPhase*1.3)*0.4, cos(uTime*0.25+aPhase)*0.8);
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        vA = pow(0.5 + 0.5 * sin(uTime * 1.3 + aPhase * 2.0), 3.0);
        gl_PointSize = uSize * uPR / -mv.z * 10.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uCol; uniform float uAmt; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(uCol * 2.0, a * a * vA * uAmt); }`,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  return { mesh: points, uniforms };
}

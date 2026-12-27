// 特效：粒子池、地面光环、光柱、弹道、陨石、护盾
import * as THREE from 'three';
import { TIME, oct, cone, cyl, rock, surfMat, Kit } from './kit.js';
const N = 4200, C = new THREE.Color();

export class Fx {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.time = 0; this.i = 0;
    const g = new THREE.BufferGeometry(), mk = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(N * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.aP = mk('position', 3); this.aV = mk('vel', 3); this.aC = mk('col', 3); this.aD = mk('dat', 4); // dat: 出生, 寿命, 尺寸, 重力
    for (let i = 0; i < N; i++) this.aD.setXYZW(i, -99, 0.01, 0, 0);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uH: { value: 800 } },
      vertexShader: `attribute vec3 vel, col; attribute vec4 dat; uniform float uT, uH; varying vec3 c; varying float a;
        void main(){ float t = uT - dat.x, k = t / dat.y; if (k < 0. || k > 1.) { gl_Position = vec4(9., 9., 9., 1.); gl_PointSize = 0.; return; }
          vec3 p = position + vel * (1. - exp(-t * 2.2)) / 2.2 + vec3(0., -.5 * dat.w * t * t, 0.); c = col; a = min(1., k * 12.) * (1. - k) * (1. - k * .3); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = dat.z * (1. - k * .55) * uH * projectionMatrix[1][1] / -m.z; }`,
      fragmentShader: 'varying vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; float s = exp(-d * d * 5.) + .8 * smoothstep(.28, 0., d); gl_FragColor = vec4(c * s * a, 1.); if (d > 1.) discard; }' });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.g.add(this.pts);
    // 地面特效池
    this.quads = Array.from({ length: 48 }, () => { const m = new THREE.Mesh(QG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, c: { value: new THREE.Color() }, mode: { value: 0 }, uT: TIME }, vertexShader: 'varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: QF })); m.visible = false; m.renderOrder = 3; this.g.add(m); return m; });
    this.beams = Array.from({ length: 22 }, () => { const m = new THREE.Mesh(BG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, c: { value: new THREE.Color() }, uT: TIME }, vertexShader: 'varying vec2 v; varying float f; void main(){ v = uv; vec3 n = normalize(normalMatrix * normal); f = abs(n.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; varying float f; uniform float k, uT; uniform vec3 c; void main(){ float a = pow(1. - v.y, 1.6) * pow(f, 1.5) * (.7 + .3 * sin(v.x * 50. + uT * 9.)) * smoothstep(0., .12, k) * (1. - k); gl_FragColor = vec4(c * a * .75, 1.); }' })); m.visible = false; this.g.add(m); return m; });
    this.live = []; this.proj = new Map(); this.timers = [];
    this.arrow = (() => { const k = new Kit(); k.add(cyl(0.03, 0.03, 0.9, 6), '#fff0c8', { r: [Math.PI / 2, 0, 0], e: 0.6 }); k.add(cone(0.1, 0.28, 6), '#9dffc0', { p: [0, 0, 0.55], r: [Math.PI / 2, 0, 0], e: 2 }); k.add(oct(0.12), '#ffffff', { p: [0, 0, -0.42], s: [1, 0.3, 1.4], e: 0.8 }); return new THREE.Mesh(k.build(), surfMat()); })();
    this.orbs = {}; for (const [k, c, s] of [['arcane', '#b26bff', 0.24], ['holy', '#ffd76a', 0.2], ['shadow', '#8dff5a', 0.24]]) this.orbs[k] = new THREE.Mesh(new THREE.OctahedronGeometry(s, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.6) }));
    this.met = new THREE.Mesh(rock(0.95, 1, 3), new THREE.MeshStandardMaterial({ color: '#4a2f5e', emissive: '#c04bff', emissiveIntensity: 1.6, flatShading: true }));
  }
  p(x, y, z, vx, vy, vz, c, size, life, grav = 0) {
    const i = this.i = (this.i + 1) % N; C.set(c); this.aP.setXYZ(i, x, y, z); this.aV.setXYZ(i, vx, vy, vz); this.aC.setXYZ(i, C.r * 1.6, C.g * 1.6, C.b * 1.6); this.aD.setXYZW(i, this.time, life, size, grav); this.dirty = true;
  }
  burst(x, y, z, c, n = 12, sp = 3, size = 0.22, life = 0.6, grav = 3) { const cs = Array.isArray(c) ? c : [c]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random() * 1.6 - 0.5, s = sp * (0.4 + Math.random() * 0.8); this.p(x, y, z, Math.cos(a) * s, u * s, Math.sin(a) * s, cs[i % cs.length], size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.7), grav); } }
  rise(x, z, r, c, n = 14, h = 2.4, size = 0.2) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * r; this.p(x + Math.cos(a) * q, 0.1, z + Math.sin(a) * q, 0, h * (0.5 + Math.random()), 0, c, size, 0.7 + Math.random() * 0.7); } }
  // mode: 0 冲击环 1 法阵 2 刀光 3 预警圈 4 爆心 5 地裂
  quad(mode, x, z, r, c, dur, y = 0.12, rot = 0) { const m = this.quads.find(q => !q.visible); if (!m) return; m.visible = true; m.position.set(x, y, z); m.rotation.y = rot; m.scale.setScalar(r); m.material.uniforms.c.value.set(c); m.material.uniforms.mode.value = mode; this.live.push({ m, t: 0, dur }); }
  beam(x, z, r, h, c, dur) { const m = this.beams.find(q => !q.visible); if (!m) return; m.visible = true; m.position.set(x, 0, z); m.scale.set(r, h, r); m.material.uniforms.c.value.set(c); this.live.push({ m, t: 0, dur }); }
  meteor(x, z) { const m = this.met.clone(); this.g.add(m); this.quad(3, x, z, 3.4, '#c36bff', 1.05); this.quad(1, x, z, 3.6, '#a05bff', 1.4); let t = 0; this.timers.push(dt => { t += dt; const k = 1 - Math.min(1, t); m.position.set(x - k * 7, 0.4 + k * 17, z - k * 6); m.rotation.set(t * 5, t * 4, 0); for (let i = 0; i < 3; i++) this.p(m.position.x + Math.random() - 0.5, m.position.y + Math.random() - 0.5, m.position.z + Math.random() - 0.5, -2, 3, -1.5, i ? '#a04bff' : '#ffa45a', 0.9, 0.6); if (t >= 1) { m.removeFromParent(); return true; } }); }
  volley(x, z) { let t = 0, n = 0; this.quad(1, x, z, 4.2, '#4dff9a', 2.6); this.timers.push(dt => { t += dt; while (n < t * 26 && n < 56) { n++; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 3.9, m = this.arrow.clone(), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; this.g.add(m); let k = 0; this.timers.push(d => { k += d * 2.6; const h = (1 - k) * 12; m.position.set(px - h * 0.18, h + 0.3, pz + h * 0.1); m.lookAt(px, 0, pz); if (k >= 1) { m.removeFromParent(); this.burst(px, 0.3, pz, ['#7dffb0', '#fff2b0'], 5, 2.4, 0.2, 0.35); return true; } }); } return t > 2.4; }); }
  projectiles(list) {
    const seen = new Set();
    for (const p of list) { seen.add(p.id); let m = this.proj.get(p.id); if (!m) { m = (p.kind === 'arrow' ? this.arrow : this.orbs[p.kind]).clone(); this.g.add(m); this.proj.set(p.id, m); }
      const ty = p.target.isGoddess ? 3.6 : p.target.flying ? 2.3 : p.target.type === 'boss' ? 3 : 1.2, y = p.y + (ty - p.y) * p.p + Math.sin(p.p * Math.PI) * (p.kind === 'arrow' ? 0.8 : 1.3); const ox = m.position.x, oy = m.position.y, oz = m.position.z; m.position.set(p.x, y, p.z);
      if (p.kind === 'arrow') { if (oy) m.lookAt(p.x * 2 - ox, y * 2 - oy, p.z * 2 - oz); this.p(p.x, y, p.z, 0, 0, 0, '#5dff9c', 0.26, 0.22); } else { m.rotation.y += 0.3; const c = { arcane: '#a45bff', holy: '#ffc24a', shadow: '#6dff4a' }[p.kind]; this.p(p.x, y, p.z, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, c, 0.62, 0.35); this.p(p.x, y, p.z, 0, 0.4, 0, c, 0.3, 0.5); } }
    for (const [id, m] of this.proj) if (!seen.has(id)) { m.removeFromParent(); this.proj.delete(id); }
  }
  update(dt) {
    this.time += dt; this.mat.uniforms.uT.value = this.time;
    this.live = this.live.filter(l => { l.t += dt; const k = l.t / l.dur; l.m.material.uniforms.k.value = Math.min(1, k); if (k >= 1) l.m.visible = false; return k < 1; });
    const ts = this.timers; this.timers = []; for (const f of ts) if (!f(dt)) this.timers.push(f);
    if (this.dirty) { for (const a of [this.aP, this.aV, this.aC, this.aD]) a.needsUpdate = true; this.dirty = false; }
  }
}
const QG = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), BG = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
const QF = `varying vec2 v; uniform float k, mode, uT; uniform vec3 c;
float poly(vec2 p, float n, float r, float o){ float a = atan(p.y, p.x) + o, s = 6.2832 / n; return abs(cos(floor(.5 + a / s) * s - a) * length(p) - r); }
void main(){ float d = length(v), a = 0.; float ang = atan(v.y, v.x);
  if (mode < .5) { float r = 1. - pow(1. - k, 3.); a = smoothstep(.16, 0., abs(d - r * .92)) * (1. - k) + smoothstep(r, 0., d) * .25 * (1. - k) * (1. - k); }
  else if (mode < 1.5) { float w = .022; float t = uT * .8; a = smoothstep(w, 0., abs(d - .95)) + smoothstep(w, 0., abs(d - .8)) + smoothstep(w, 0., poly(v * mat2(cos(t), -sin(t), sin(t), cos(t)), 3., .4, 0.)) * step(d, .8) + smoothstep(w, 0., poly(v * mat2(cos(t), -sin(t), sin(t), cos(t)), 3., .4, 3.1416)) * step(d, .8); a += step(.8, d) * step(d, .95) * step(.55, fract(ang * 5.73 - t)) * .4 + smoothstep(1., .2, d) * .12; a *= smoothstep(0., .15, k) * (1. - smoothstep(.75, 1., k)); }
  else if (mode < 2.5) { float hd = -1.5 + min(1., k * 1.9) * 3.; float tr = (hd - ang) / 2.4; float w = .30 * (1. - tr) + .02; a = step(0., tr) * step(tr, 1.) * smoothstep(w, 0., .94 - d) * smoothstep(.97, .92, d) * pow(1. - tr, 1.4) * smoothstep(1., .55, k) * 2.4; }
  else if (mode < 3.5) { a = smoothstep(.05, 0., abs(d - .96)) + step(d, .96) * (.16 + .30 * step(d, k * .96)); a *= .8 + .2 * sin(k * 40.); }
  else if (mode > 4.5) { float cr = abs(sin(ang * 3.5 + sin(d * 9.) * .7)) ; a = smoothstep(.13 * (1.1 - d), 0., cr) * smoothstep(1., .3, d) * 1.5 + exp(-d * d * 9.) * .5; a *= pow(1. - k, 1.6); } // 地裂余烬
  else { a = exp(-d * d * 6.) * (1. - k) * 2.; a += smoothstep(.9, .0, d) * step(.75, fract(ang * 2.8 + .3)) * (1. - k) * .5; }
  if (d > 1.) a = 0.; gl_FragColor = vec4(c * a * 1.7, 1.); }`;

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, surfMat, sph, lathe, cone, tube, oct } from './kit.js';
import { heroGeometry } from './heroes.js';

const FILES = ['skel_minion', 'skel_warrior', 'skel_rogue', 'skel_mage', 'w_axe', 'w_blade', 'w_shield_large_a', 'w_staff'];
export const LIB = { geo: {}, clips: {} };

export async function loadUnits(onProgress) {
  const L = new GLTFLoader(), g = {}; let n = 0;
  await Promise.all(FILES.map(async f => { g[f] = await L.loadAsync(`./models/${f}.glb`); onProgress(++n / FILES.length); }));
  const base = g.skel_minion.scene; base.updateMatrixWorld(true);
  let sk; base.traverse(o => { if (o.isSkinnedMesh) sk ??= o; });
  const index = {}, rest = {}; sk.skeleton.bones.forEach((b, i) => { index[b.name] = i; rest[b.name] = sk.skeleton.boneInverses[i].clone().invert(); });
  for (const s of ['l', 'r']) if (index['handslot' + s] === undefined) throw new Error('缺少 handslot');
  LIB.rig = { index, rest }; LIB.map = await new THREE.TextureLoader().loadAsync('./models/skeleton.png'); LIB.map.flipY = false; LIB.map.colorSpace = THREE.SRGBColorSpace;
  for (const c of g.skel_minion.animations) LIB.clips[c.name] = c;
  // 干净的骨架模板（去掉网格）
  LIB.template = cloneRig(base); const rm = []; LIB.template.traverse(o => { if (o.isMesh) rm.push(o); }); rm.forEach(o => o.removeFromParent());
  LIB.boneNames = sk.skeleton.bones.map(b => b.name); LIB.inverses = sk.skeleton.boneInverses;

  const EN = {
    minion: ['skel_minion', { r: ['w_blade'] }, '#cfe3d8', '#59ffb0', 2.4],
    warrior: ['skel_warrior', { r: ['w_axe'], l: ['w_shield_large_a'] }, '#c9cfe6', '#ff8a3c', 2.6],
    rogue: ['skel_rogue', { r: ['w_blade'], l: ['w_blade'] }, '#cdbfe0', '#ff4d6d', 2.8],
    necro: ['skel_mage', { r: ['w_staff'] }, '#cbb8f2', '#c56bff', 3],
    boss: ['skel_warrior', { r: ['w_axe'], l: ['w_shield_large_a'] }, '#b9a2b8', '#ff3b3b', 4],
  };
  for (const [type, [file, weapons, tint, eye, glow]] of Object.entries(EN)) {
    const parts = [];
    g[file].scene.updateMatrixWorld(true);
    g[file].scene.traverse(o => { if (o.isSkinnedMesh) parts.push(prep(o.geometry, /glow/i.test(o.material.name) ? [eye, glow] : [tint, 0], o.skeleton.bones.map(b => index[b.name])));
      else if (o.isMesh) parts.push(prep(o.geometry.clone().applyMatrix4(o.matrixWorld), [tint, 0], null, index[o.parent.name])); }); // 帽子等刚性部件挂在骨骼下
    for (const [s, list] of Object.entries(weapons)) for (const w of list) g[w].scene.traverse(o => { if (!o.isMesh) return; o.updateWorldMatrix(true, false); const q = o.geometry.clone().applyMatrix4(o.matrixWorld); if (type === 'boss') q.scale(1.15, 1.15, 1.15); parts.push(prep(q.applyMatrix4(rest['handslot' + s]), [tint, 0], null, index['handslot' + s])); });
    if (type === 'boss') parts.push(bossExtras(LIB.rig));
    LIB.geo[type] = mergeGeometries(parts); LIB.geo[type].computeBoundingSphere();
  }
  for (const c of ['paladin', 'mage', 'ranger', 'priest']) LIB.geo[c] = heroGeometry(c, LIB.rig);
  LIB.geo.wraith = wraithGeometry();
}

function prep(src, [color, e], remap, bone) { // 统一属性布局以便合批
  const g = src.index ? src.toNonIndexed() : src.clone(), n = g.attributes.position.count, out = new THREE.BufferGeometry(), c = new THREE.Color(color);
  const f = (a, k) => { const o = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) o[i * k + j] = a.getComponent(i, j); return new THREE.BufferAttribute(o, k); };
  out.setAttribute('position', f(g.attributes.position, 3)); out.setAttribute('normal', f(g.attributes.normal, 3)); out.setAttribute('uv', g.attributes.uv ? f(g.attributes.uv, 2) : new THREE.BufferAttribute(new Float32Array(n * 2).fill(-1), 2));
  const col = new Float32Array(n * 3), surf = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); surf[i * 3 + 1] = e; for (let j = 0; j < 4; j++) { si[i * 4 + j] = remap ? remap[g.attributes.skinIndex.getComponent(i, j)] : j ? 0 : bone; sw[i * 4 + j] = remap ? g.attributes.skinWeight.getComponent(i, j) : j ? 0 : 1; } }
  out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('surf', new THREE.BufferAttribute(surf, 3)); out.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return out;
}
function bossExtras(rig) { // 首领：尖刺肩甲 + 燃魂王冠 + 破披风
  const k = new Kit(rig), D = '#5a4a5e', R = '#ff4a2e';
  for (const [s, b] of [[1, 'l'], [-1, 'r']]) { k.add(sph(0.27, 10, 7), D, { b: 'upperarm' + b, p: [s * 0.36, 1.18, 0], s: [1.1, 0.8, 1], flat: true, c2: '#241c30' }); for (let i = 0; i < 3; i++) k.add(cone(0.075, 0.42, 5), '#d8c4a8', { b: 'upperarm' + b, p: [s * (0.3 + i * 0.12), 1.46 - i * 0.05, (i - 1) * 0.1], r: [(i - 1) * 0.4, 0, -s * (0.1 + i * 0.32)], c2: '#5a3a3a', flat: true }); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.add(cone(0.07, i % 2 ? 0.34 : 0.52, 5), R, { b: 'head', p: [Math.sin(a) * 0.42, 2.12, Math.cos(a) * 0.42], r: [Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25], e: 1.7, flat: true }); }
  k.add(new THREE.BoxGeometry(2, 1, 1, 10, 8, 1).translate(0, 0.5, 0), '#8c1f2e', { b: v => v.y > 0.7 ? [['chest', 1]] : [['hips', 1]], c2: '#2a0a1c', w: (v, t) => t * t * 1.6, crease: 1.4, warp: v => { const t = v.y, u = v.x, w = 0.4 + 0.34 * t; v.set(u * w, 1.25 - 1.1 * t + (t > 0.9 ? Math.sin(u * 14) * 0.12 : 0), -0.24 - 0.32 * t + v.z * 0.03); } });
  k.add(oct(0.12), R, { b: 'chest', p: [0, 1.0, 0.36], e: 3, flat: true });
  const g = k.build().toNonIndexed(), n = g.attributes.position.count; g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(-1), 2)); // -1：不采样贴图
  return prepOrder(g);
}
const prepOrder = g => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color', 'surf', 'skinIndex', 'skinWeight']) o.setAttribute(k, g.attributes[k]); return o; };
function wraithGeometry() {
  const k = new Kit(), A = '#5b7fd6', B = '#101a48', G = '#7ff6ff';
  k.add(lathe([[0.02, 0.1], [0.16, 0.45], [0.36, 0.95], [0.42, 1.3], [0.38, 1.6], [0.26, 1.82], [0.01, 1.95]], 18), A, { c2: B, w: (v, t) => (1 - t) * 1.6, warp: v => { if (v.z > 0.12 && v.y > 1.2 && v.y < 1.75) v.z -= 0.16; } });
  k.add(sph(0.25, 12, 10), '#050816', { p: [0, 1.5, 0.12] }); for (const s of [1, -1]) { k.add(sph(0.065, 8, 6), G, { p: [s * 0.1, 1.54, 0.33], s: [1.3, 0.7, 0.6], r: [0, 0, s * 0.4], e: 3 });
    k.add(tube([[s * 0.3, 1.35, 0], [s * 0.6, 1.2, 0.2], [s * 0.68, 1.15, 0.6]], t => 0.13 + t * 0.06, 10, 7), A, { c2: B, w: 0.4 }); for (let i = 0; i < 3; i++) k.add(cone(0.035, 0.28, 4), G, { p: [s * (0.6 + i * 0.08), 1.1, 0.75], r: [1.7, 0, 0], e: 1.4 }); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; k.add(tube([[Math.sin(a) * 0.22, 0.75, Math.cos(a) * 0.22], [Math.sin(a) * 0.3, 0.35, Math.cos(a) * 0.3 - 0.15], [Math.sin(a) * 0.2, -0.1, Math.cos(a) * 0.2 - 0.5]], t => 0.11 * (1 - t), 8, 5), '#3d57b0', { c2: G, w: 1.2 }); }
  return k.build();
}

const LOOK = { boss: ['#ff5a3a', 0.6], wraith: ['#8ff4ff', 1.6], necro: ['#c58bff', 0.9], rogue: ['#ff9ab0', 0.6] };
export const SCALE = { paladin: 1.5, mage: 1.36, ranger: 1.36, priest: 1.36, minion: 1.14, warrior: 1.5, rogue: 1.24, necro: 1.4, wraith: 1.3, boss: 3.1 };
const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });

export class Unit {
  constructor(type, hero) {
    this.type = type; this.hero = hero; this.root = new THREE.Group(); this.acts = {}; this.cur = null; this.flash = 0; this.t = Math.random() * 9;
    const look = LOOK[type], textured = !hero && type !== 'wraith';
    this.mat = surfMat({ rim: look ? look[1] : hero ? 0.75 : 0.55, rimColor: look ? look[0] : hero ? '#fff0d0' : '#a9c4ff', map: textured ? LIB.map : null, ...(type === 'wraith' ? { emissive: '#2a50b8', emissiveIntensity: 0.5 } : {}) });
    if (textured) this.mat.customProgramCacheKey = () => 'surf-map';
    if (type === 'wraith') { this.mesh = new THREE.Mesh(LIB.geo.wraith, this.mat); this.root.add(this.mesh); }
    else {
      const rig = cloneRig(LIB.template), by = {}; rig.traverse(o => { by[o.name] = o; });
      this.mesh = new THREE.SkinnedMesh(LIB.geo[type], this.mat); this.mesh.bind(new THREE.Skeleton(LIB.boneNames.map(n => by[n]), LIB.inverses), new THREE.Matrix4()); this.mesh.frustumCulled = false; rig.add(this.mesh); this.root.add(rig); this.mixer = new THREE.AnimationMixer(rig); this.hand = by.handslotr;
    }
    this.mesh.castShadow = true; this.mesh.customDepthMaterial = depthMat; this.root.scale.setScalar(SCALE[type]);
  }
  play(name, { once = false, speed = 1, fade = 0.15, force = false } = {}) {
    if (!this.mixer) return; if (this.cur === name && !once && !force) return;
    if (this.lock > 0 && !once) { this.next = [name, { speed }]; return; }
    const a = this.acts[name] ??= this.mixer.clipAction(LIB.clips[name]); const prev = this.acts[this.cur];
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = true; a.timeScale = speed; a.setEffectiveWeight(1); a.play(); if (!once) a.time = Math.random() * a.getClip().duration;
    if (prev && prev !== a) prev.crossFadeTo(a, fade, false); this.cur = name; if (once) this.lock = a.getClip().duration / speed - fade;
  }
  update(dt, skip) {
    this.t += dt; this.lock = Math.max(0, (this.lock || 0) - dt); this.flash = Math.max(0, this.flash - dt * 6); this.mat.userData.flash.value = this.flash * 0.75;
    this.acc = (this.acc || 0) + dt; if (skip) return; this.mixer?.update(this.acc); this.acc = 0;
  }
  dispose() { this.mixer?.stopAllAction(); this.mesh.skeleton?.dispose(); this.mat.dispose(); this.root.removeFromParent(); }
}

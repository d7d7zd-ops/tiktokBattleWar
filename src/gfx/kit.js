// 程序化建模工具：把许多小几何体合并成一个网格（顶点色 + 金属/自发光/飘动属性 + 骨骼权重）
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export const TIME = { value: 0 };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _c = new THREE.Color(), _d = new THREE.Color();

export class Kit {
  constructor(rig) { this.parts = []; this.rig = rig; this.stack = [new THREE.Matrix4()]; }
  // o: p位置 r旋转 s缩放 | m金属 e自发光 w飘动(fn或数) | c2 渐变底色 | b 骨骼名或 fn(v)=>[[骨骼,权重]] | flat
  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const m = new THREE.Matrix4().compose(V(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), typeof o.s === 'number' ? V(o.s, o.s, o.s) : V(...(o.s || [1, 1, 1])));
    g.applyMatrix4(m);
    if (m.determinant() < 0) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } }
    if (o.warp) { const p = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.warp(v); p.setXYZ(i, v.x, v.y, v.z); } }
    if (o.flat) g.computeVertexNormals(); else { g.deleteAttribute('normal'); g = toCreasedNormals(g, o.crease ?? 0.9); }
    g.computeBoundingBox(); const bb = g.boundingBox, h = Math.max(1e-4, bb.max.y - bb.min.y);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), surf = new Float32Array(n * 3), v = V(0, 0, 0);
    _c.set(color); if (o.c2 !== undefined) _d.set(o.c2); else _d.copy(_c).multiplyScalar(o.ao ?? 0.72);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(g.attributes.position, i); const t = Math.min(1, (v.y - bb.min.y) / h), k = o.e ? 1 : t;
      col[i * 3] = _d.r + (_c.r - _d.r) * k; col[i * 3 + 1] = _d.g + (_c.g - _d.g) * k; col[i * 3 + 2] = _d.b + (_c.b - _d.b) * k;
      surf[i * 3] = o.m || 0; surf[i * 3 + 1] = o.e || 0; surf[i * 3 + 2] = typeof o.w === 'function' ? o.w(v, 1 - t) : (o.w || 0) * (1 - t);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('surf', new THREE.BufferAttribute(surf, 3));
    if (this.rig) this.skin(g, o.b || 'chest', o.slot);
    else g.applyMatrix4(this.stack.at(-1));
    this.parts.push(g); return this;
  }
  skin(g, bone, slot) {
    const { index, rest } = this.rig, n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = V(0, 0, 0);
    if (slot) { g.applyMatrix4(rest[slot]); bone = slot; }
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(g.attributes.position, i);
      const w = typeof bone === 'function' ? bone(v) : [[bone, 1]];
      w.forEach(([b, x], k) => { if (index[b] === undefined) throw new Error('no bone ' + b); si[i * 4 + k] = index[b]; sw[i * 4 + k] = x; });
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  }
  at(p = [0, 0, 0], ry = 0, s = 1, fn) { // 局部坐标系内批量添加（静态场景用）
    const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(Array.isArray(ry) ? new THREE.Euler(...ry) : new THREE.Euler(0, ry, 0)), V(s, s, s));
    this.stack.push(this.stack.at(-1).clone().multiply(m)); fn(this); this.stack.pop(); return this;
  }
  build() { const g = mergeVertices(mergeGeometries(this.parts), 1e-4); g.computeBoundingSphere(); return g; }
}

// ---- 常用形体 ----
export const sph = (r = 1, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
export const dome = (r = 1, a = Math.PI / 2, w = 18, h = 9) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, a);
export const cyl = (a, b, h, n = 12, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
export const cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cap = (r, l, n = 10) => new THREE.CapsuleGeometry(r, l, 4, n);
export const tor = (R, r, n = 24, a = Math.PI * 2, k = 8) => new THREE.TorusGeometry(R, r, k, n, a);
export const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
export const oct = (r = 1) => new THREE.OctahedronGeometry(r, 0);
export const rock = (r = 1, d = 1, seed = Math.random() * 99) => { const g = mergeVertices((() => { const q = new THREE.IcosahedronGeometry(r, d); q.deleteAttribute('uv'); q.deleteAttribute('normal'); return q; })()); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.4 * hash(i * 1.7 + seed); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
export const tube = (pts, r, n = 20, k = 8) => { // r 可为数或 t=>半径
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(c, n, 1, k), p = g.attributes.position, a = V(0, 0, 0), q = V(0, 0, 0);
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const R = typeof r === 'function' ? r(i / n) : r; for (let j = 0; j <= k; j++) { const x = i * (k + 1) + j; a.fromBufferAttribute(p, x).sub(q).multiplyScalar(R).add(q); p.setXYZ(x, a.x, a.y, a.z); } }
  return g;
};
export const ext = (pts, d = 0.05, bevel = 0.02, holes = []) => { // 折线轮廓挤出
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g;
};
export const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// ---- 统一材质：顶点色 PBR + 自发光 + 边缘光 + 布料飘动 + 受击闪白 ----
export function surfMat(o = {}) {
  const { rim = 0.5, rimColor = '#ffe2b8', map = null, ...rest } = o;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, map, ...rest });
  m.userData.flash = { value: 0 }; m.userData.fade = { value: 0 }; m.userData.rim = { value: new THREE.Color(rimColor).multiplyScalar(rim) }; m.userData.flashColor = { value: new THREE.Color('#ffffff') };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: TIME, uFlash: m.userData.flash, uFlashC: m.userData.flashColor, uRim: m.userData.rim, uFade: m.userData.fade });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf; varying vec3 vSurf; uniform float uT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; { float a = uT * 2.6 + position.x * 3. + position.y * 2.; transformed.z -= surf.z * (.10 + .10 * sin(a)); transformed.x += surf.z * .07 * sin(a * .7 + 1.); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurf; uniform float uFlash, uFade; uniform vec3 uRim, uFlashC;')
      .replace('#include <map_fragment>', '#ifdef USE_MAP\nif (vMapUv.x > -.5) {\n#include <map_fragment>\n}\n#endif') // uv=-1 的部件只用顶点色
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .30, vSurf.x);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.x * .85;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vSurf.y;')
      .replace('#include <opaque_fragment>', `{ float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6);
        outgoingLight += uRim * fr * (.35 + .65 * clamp(normal.y * .7 + .4, 0., 1.));
        outgoingLight = mix(outgoingLight, uFlashC, uFlash);
        if (uFade > 0.) { float n = fract(sin(dot(floor(gl_FragCoord.xy / 2.), vec2(12.9898, 78.233))) * 43758.5453); if (n < uFade) discard; } }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'surf';
  return m;
}

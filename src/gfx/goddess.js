// 中央女神像：圣洁羽翼、金冠光轮、长枪与圣光宝珠
import * as THREE from 'three';
import { Kit, sph, dome, cyl, cone, cap, tor, lathe, oct, tube, ext, surfMat, TIME } from './kit.js';
const PI = Math.PI;

export function makeGoddess() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const W = '#efe6e4', W2 = '#a892b8', GOLD = '#f7c558', SK = '#fbe0c8', HAIR = '#ffd98a';
  // ---- 神坛 ----
  const b = new Kit();
  for (const [r, h, y, c] of [[2.75, 0.22, 0.1, '#a79dbb'], [2.35, 0.24, 0.32, '#bdb2cc'], [1.9, 0.26, 0.56, '#d4cadd']]) { b.add(cyl(r, r + 0.07, h, 16), c, { p: [0, y, 0], c2: '#6f6590' }); b.add(tor(r + 0.01, 0.035, 48), GOLD, { p: [0, y + h / 2, 0], r: [PI / 2, 0, 0], m: 1 }); }
  b.add(lathe([[1.25, 0.65], [1.3, 0.78], [1.02, 0.92], [0.92, 1.3], [1.0, 1.42], [1.2, 1.5], [1.2, 1.6], [0.1, 1.62]], 12), '#e9e2ee', { c2: '#8a7ea6', flat: true });
  b.add(tor(1.2, 0.05, 36), GOLD, { p: [0, 1.57, 0], r: [PI / 2, 0, 0], m: 1 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.add(oct(0.13), '#7fe4ff', { p: [Math.sin(a) * 1.0, 1.12, Math.cos(a) * 1.0], s: [0.8, 1.4, 0.8], e: 1.6, flat: true }); if (i % 2) b.at([Math.sin(a) * 2.3, 0.44, Math.cos(a) * 2.3], a, 1, k => { k.add(cyl(0.12, 0.17, 0.4, 8), '#e9e2ee', { p: [0, 0.2, 0], c2: '#8a7ea6' }); k.add(cyl(0.24, 0.13, 0.16, 10), GOLD, { p: [0, 0.46, 0], m: 1 }); k.add(cone(0.16, 0.42, 8), '#ffcf6a', { p: [0, 0.72, 0], e: 2.2 }); }); }
  const base = new THREE.Mesh(b.build(), surfMat()); base.castShadow = base.receiveShadow = true; root.add(base);

  // ---- 女神本体 ----
  const k = new Kit(); const fold = (n, d) => v => { const a = Math.atan2(v.x, v.z), t = Math.max(0, 1.75 - v.y) / 1.75, f = 1 + Math.sin(a * n + v.y * 1.2) * d * t; v.x *= f; v.z *= f; v.z -= t * t * 0.12; };
  k.add(lathe([[0.95, 0], [0.9, 0.08], [0.7, 0.45], [0.5, 0.95], [0.38, 1.4], [0.3, 1.72], [0.27, 1.9]], 72), W, { c2: W2, warp: fold(12, 0.12) });
  k.add(lathe([[0.62, 0.85], [0.5, 1.15], [0.38, 1.55], [0.29, 1.86]], 60), '#ffe9c8', { c2: '#e3a86a', warp: v => { const a = Math.atan2(v.x, v.z); v.y += Math.cos(a) * 0.22 * (1.9 - v.y); const f = 1 + Math.sin(a * 9) * 0.05; v.x *= f; v.z *= f; } });
  k.add(tor(0.285, 0.05, 28), GOLD, { p: [0, 1.88, 0], r: [PI / 2, 0, 0], m: 1 });
  k.add(ext([[0, 0.16], [0.14, 0.04], [0.05, -0.05], [0, -0.3], [-0.05, -0.05], [-0.14, 0.04]], 0.05, 0.02), GOLD, { p: [0, 1.84, 0.29], m: 1 });
  k.add(lathe([[0.27, 1.88], [0.3, 2.05], [0.36, 2.24], [0.35, 2.4], [0.25, 2.52], [0.11, 2.58]], 28), W, { s: [1, 1, 0.78], c2: '#e6d3dc' });
  // 整体式金胸甲 + 竖棱 + 肩链
  k.add(lathe([[0.285, 1.96], [0.325, 2.08], [0.385, 2.24], [0.38, 2.36], [0.345, 2.42]], 32), GOLD, { s: [1, 1, 0.82], m: 1, c2: '#b9772a', warp: v => { const a = Math.abs(Math.atan2(v.x, v.z)); if (v.y > 2.3) v.y += Math.cos(a * 2) * 0.05; } });
  for (const x of [-0.16, 0, 0.16]) k.add(tube([[x * 0.75, 1.98, 0.255], [x, 2.2, 0.325 - Math.abs(x) * 0.3], [x * 1.15, 2.4, 0.3 - Math.abs(x) * 0.35]], 0.014, 8, 6), '#fff0c2', { m: 1 });
  for (const s of [1, -1]) k.add(ext([[-0.05, 0], [0.05, 0], [0.04, 0.26], [-0.04, 0.26]], 0.03, 0.01), GOLD, { p: [s * 0.22, 2.36, 0.2], r: [-0.6, 0, s * 0.12], m: 1 });
  k.add(oct(0.07), '#8fe9ff', { p: [0, 2.3, 0.345], e: 2, flat: true });
  k.add(cyl(0.085, 0.11, 0.26), SK, { p: [0, 2.66, 0] });
  // 头：闭目
  k.add(sph(0.29, 28, 20), SK, { p: [0, 2.95, 0], s: [0.94, 1.1, 0.95], c2: '#eab894' });
  for (const s of [1, -1]) { k.add(tor(0.05, 0.011, 10, PI, 5), '#8a5a36', { p: [s * 0.105, 2.95, 0.262], r: [0, s * 0.35, PI] }); k.add(cap(0.01, 0.07, 5), '#c98f3c', { p: [s * 0.11, 3.045, 0.258], r: [0, 0, PI / 2 + s * 0.2] }); k.add(sph(0.035, 8, 6), '#f5a894', { p: [s * 0.16, 2.88, 0.22], s: [1, 0.6, 0.4], c2: '#f5a894' }); }
  k.add(sph(0.022, 8, 6), SK, { p: [0, 2.905, 0.283] }); k.add(cap(0.016, 0.045, 6), '#d9736d', { p: [0, 2.83, 0.262], r: [0, 0, PI / 2] });
  // 长发
  k.add(sph(0.32, 26, 18), HAIR, { p: [0, 3.02, -0.05], s: [1, 1.05, 1], c2: '#e0963c', warp: v => { if (v.z > 0.12 && v.y < 3.17) v.z = 0.04; } });
  for (const s of [1, -1]) { k.add(tube([[s * 0.02, 3.3, 0.18], [s * 0.2, 3.18, 0.2], [s * 0.3, 2.9, 0.1], [s * 0.33, 2.5, 0.12], [s * 0.42, 2.1, 0.16], [s * 0.36, 1.7, 0.24]], t => 0.085 * (1 - t * 0.5), 24), HAIR, { c2: '#e0963c', w: 0.25 }); }
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.1; k.add(tube([[x * 0.7, 3.1, -0.26], [x * 1.3, 2.6, -0.38], [x * 1.9 + Math.sin(i) * 0.08, 1.9, -0.45], [x * 2.5, 1.1 + (i % 2) * 0.2, -0.62 - (i % 3) * 0.05]], t => 0.12 * (1 - t * 0.75), 22), i % 2 ? HAIR : '#ffe6ae', { c2: '#d98c3a', w: 0.7 }); }
  // 王冠
  k.add(tor(0.285, 0.026, 30), GOLD, { p: [0, 3.13, 0.0], r: [PI / 2 - 0.2, 0, 0], m: 1 });
  for (let i = -3; i <= 3; i++) k.add(cone(0.035, 0.3 - Math.abs(i) * 0.05, 6), GOLD, { p: [Math.sin(i * 0.42) * 0.29, 3.3 - Math.abs(i) * 0.02, Math.cos(i * 0.42) * 0.29 ], r: [0.18, 0, -i * 0.13], m: 1, e: 0.2 });
  k.add(oct(0.045), '#ff7f9f', { p: [0, 3.19, 0.3], e: 1.6, flat: true });
  // 右臂举枪，左臂托珠
  const arm = (pts, c) => k.add(tube(pts, t => 0.095 - t * 0.035, 20, 10), c, { c2: '#eab894' });
  arm([[-0.33, 2.42, 0], [-0.6, 2.2, 0.12], [-0.72, 2.35, 0.32], [-0.8, 2.62, 0.4]], SK); arm([[0.33, 2.42, 0], [0.58, 2.12, 0.1], [0.72, 2.15, 0.4], [0.76, 2.3, 0.6]], SK);
  for (const [s, p] of [[-1, [-0.36, 2.42, 0]], [1, [0.36, 2.42, 0]]]) { k.add(dome(0.19, PI * 0.55), GOLD, { p, r: [0, 0, -s * 0.75], m: 1 }); k.add(tube([[s * 0.4, 2.36, -0.02], [s * 0.62, 1.95, -0.1], [s * 0.8, 1.35, -0.18], [s * 0.85, 0.75, -0.1]], t => 0.06 + 0.12 * t, 18), W, { c2: '#f0c9d0', w: 0.8, s: [1, 1, 0.45] }); }
  k.add(tor(0.075, 0.025, 14), GOLD, { p: [-0.77, 2.5, 0.37], r: [PI / 2 - 0.3, 0, 0], m: 1 }); k.add(tor(0.075, 0.025, 14), GOLD, { p: [0.735, 2.2, 0.48], r: [0.6, 0, 0], m: 1 });
  k.add(sph(0.075), SK, { p: [-0.81, 2.66, 0.41] }); k.add(sph(0.07), SK, { p: [0.77, 2.33, 0.63], s: [1.2, 0.7, 1.2] });
  k.add(cyl(0.032, 0.032, 3.9, 10), '#ffeec4', { p: [-0.82, 2.05, 0.43], m: 0.7 });
  k.add(ext([[0, 0.62], [0.13, 0.12], [0.06, 0.1], [0.05, -0.08], [-0.05, -0.08], [-0.06, 0.1], [-0.13, 0.12]], 0.04, 0.02), '#fff6da', { p: [-0.82, 4.1, 0.43], m: 0.7, e: 0.5 });
  for (const s of [1, -1]) k.add(tube([[-0.82, 3.98, 0.43], [-0.82 + s * 0.2, 4.05, 0.43], [-0.82 + s * 0.26, 4.3, 0.43]], t => 0.035 * (1 - t * 0.8), 10), GOLD, { m: 1 });
  k.add(oct(0.075), '#8fe9ff', { p: [-0.82, 4.03, 0.43], e: 2, flat: true });
  const fig = new THREE.Mesh(k.build(), surfMat({ rim: 0.55, rimColor: '#ffd48a' })); fig.castShadow = true; body.add(fig);

  // ---- 羽翼（每片羽毛独立造型，三层） ----
  const wings = [];
  for (const s of [1, -1]) {
    const w = new Kit(); const feather = (L, wd) => ext([[0, 0], [wd * 0.7, L * 0.2], [wd, L * 0.6], [wd * 0.62, L * 0.9], [0, L], [-wd * 0.72, L * 0.75], [-wd * 0.8, L * 0.3]], 0.02, 0.016);
    const N = 13;
    for (const [layer, len, wd, c, c2, z] of [[0, 1.95, 0.15, '#f4eef2', '#e8b36e', 0], [1, 1.2, 0.15, '#eee4e4', '#dba062', 0.05], [2, 0.7, 0.13, '#f7f0ee', '#d8b494', 0.1]])
      for (let i = 0; i < N - layer * 2; i++) {
        const t = i / (N - layer * 2 - 1), ax = 0.1 + t * 1.35, ay = Math.sin(t * PI * 0.55) * 0.95, ang = 2.75 - t * 2.55, l = len * (0.55 + 0.55 * Math.sin(0.35 + t * 2));
        w.add(feather(l, wd), c2, { p: [s * ax, ay, z - t * 0.12], r: [0, 0, -s * ang], c2: c });
      }
    w.add(tube([[0, -0.1, 0.1], [s * 0.45, 0.5, 0.12], [s * 1.0, 0.92, 0.08], [s * 1.5, 0.95, 0]], t => 0.13 * (1 - t * 0.6), 18), '#fffdf6', { c2: '#f4d8b8' });
    const m = new THREE.Mesh(w.build(), surfMat({ rim: 0.4, rimColor: '#ffd9a0', side: THREE.DoubleSide, emissive: '#8a6a48', emissiveIntensity: 0.08 })); m.castShadow = true; m.position.set(s * 0.12, 2.2, -0.28); m.scale.setScalar(1.12); body.add(m); wings.push([m, s]);
  }
  // 光轮 + 宝珠
  const h = new Kit(); h.add(tor(0.62, 0.022, 64), '#ffe08a', { e: 2.2 }); h.add(tor(0.5, 0.01, 64), '#ffe08a', { e: 1.8 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, L = i % 2 ? 0.16 : 0.32; h.add(cone(0.035, L, 4), '#ffd773', { p: [Math.sin(a) * (0.66 + L / 2), Math.cos(a) * (0.66 + L / 2), 0], r: [0, 0, -a], e: 1.8 }); }
  const halo = new THREE.Mesh(h.build(), surfMat()); halo.position.set(0, 3.12, -0.32); body.add(halo);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe9a8').multiplyScalar(2.4) })); orb.position.set(0.77, 2.66, 0.66); body.add(orb);
  body.position.y = 1.62; body.rotation.x = -0.1; root.scale.setScalar(1.0); body.scale.setScalar(1.42);
  root.userData = { fig, wings, halo, orb, body, mats: [fig.material, ...wings.map(w => w[0].material)],
    update(t, hurt, fallen) {
      body.position.y = 1.72 + Math.sin(t * 1.1) * 0.07 - fallen * 0.9; body.rotation.x = -0.1 + fallen * 0.5;
      for (const [m, s] of wings) { m.rotation.y = s * (0.42 + Math.sin(t * 1.3) * 0.1 + fallen * 0.7); m.rotation.z = -s * (Math.sin(t * 1.3 + 0.5) * 0.045 + fallen * 0.7); }
      halo.rotation.z = t * 0.18; halo.scale.setScalar(1 - fallen * 0.99); orb.position.y = 2.66 + Math.sin(t * 2) * 0.04; orb.scale.setScalar((1 + Math.sin(t * 3) * 0.06) * (1 - fallen * 0.9));
      for (const m of this.mats) { m.userData.flash.value = hurt * 0.45; m.userData.flashColor.value.set('#ff4a5e'); }
    } };
  return root;
}

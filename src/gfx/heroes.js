// 四职业原创造型：绑定到 KayKit 骨架（T 姿势空间：身高约 2.2，面朝 +z，手臂沿 ±x，肩高 1.11）
import * as THREE from 'three';
import { Kit, sph, dome, cyl, cone, box, cap, tor, lathe, oct, tube, ext } from './kit.js';

const PI = Math.PI, SKIN = '#f6c9a2', SKIN2 = '#d99a78';
const both = f => { f(1, 'l'); f(-1, 'r'); };
const skirt = v => { const t = Math.min(1, Math.max(0, (0.72 - v.y) / 0.5)) * 0.62, s = Math.max(0, Math.min(1, 0.5 + v.x * 2.2)); return [['hips', 1 - t], ['upperlegl', t * s], ['upperlegr', t * (1 - s)]]; };

function limbs(k, { sleeve, sleeve2, glove, boot, boot2, pants, metal = 0, cuff }) {
  both((s, b) => {
    k.add(cap(0.125, 0.16), sleeve, { b: 'upperarm' + b, p: [s * 0.33, 1.11, 0], r: [0, 0, PI / 2], m: metal });
    k.add(cyl(0.105, 0.13, 0.27), sleeve2 || sleeve, { b: 'lowerarm' + b, p: [s * 0.58, 1.11, 0], r: [0, 0, -s * PI / 2], m: metal });
    if (cuff) k.add(cyl(0.155, 0.125, 0.12), cuff[0], { b: 'lowerarm' + b, p: [s * 0.66, 1.11, 0], r: [0, 0, -s * PI / 2], m: cuff[1] });
    k.add(sph(0.125, 12, 9), glove, { b: 'hand' + b, p: [s * 0.82, 1.11, 0], s: [1.1, 0.9, 1], m: metal });
    k.add(sph(0.05, 8, 6), glove, { b: 'hand' + b, p: [s * 0.8, 1.12, 0.12], m: metal });
    k.add(cyl(0.13, 0.115, 0.26), pants, { b: 'upperleg' + b, p: [s * 0.17, 0.42, 0] });
    k.add(cyl(0.135, 0.15, 0.24), boot, { b: 'lowerleg' + b, p: [s * 0.17, 0.2, 0], m: metal });
    k.add(tor(0.142, 0.032, 14), boot2, { b: 'lowerleg' + b, p: [s * 0.17, 0.31, 0], r: [PI / 2, 0, 0], m: metal });
    k.add(sph(0.16, 12, 8), boot, { b: 'foot' + b, p: [s * 0.17, 0.09, 0.08], s: [0.95, 0.62, 1.45], m: metal });
  });
}
function face(k, { iris = '#3a6ea8', brow = '#6b3f22', smile = true, skin = SKIN } = {}) {
  k.add(sph(0.4, 24, 18), skin, { b: 'head', p: [0, 1.6, 0], s: [1.02, 0.98, 0.95], c2: SKIN2 });
  k.add(cyl(0.12, 0.15, 0.2), SKIN2, { b: 'chest', p: [0, 1.22, 0] });
  both(s => {
    k.add(sph(0.07, 12, 10), '#fffaf2', { b: 'head', p: [s * 0.15, 1.6, 0.345], s: [0.95, 1.3, 0.45], c2: '#e8dcd0' });
    k.add(sph(0.052, 12, 10), iris, { b: 'head', p: [s * 0.145, 1.595, 0.368], s: [0.95, 1.35, 0.4], c2: '#101828' });
    k.add(sph(0.018, 8, 6), '#ffffff', { b: 'head', p: [s * 0.145 + 0.02, 1.63, 0.392], e: 0.6 });
    k.add(cap(0.017, 0.09, 6), brow, { b: 'head', p: [s * 0.155, 1.735, 0.355], r: [0, 0, PI / 2 + s * 0.18] });
    k.add(sph(0.045, 8, 6), '#f09a86', { b: 'head', p: [s * 0.235, 1.5, 0.305], s: [1.1, 0.6, 0.4], c2: '#f09a86' });
  });
  k.add(sph(0.03, 8, 6), skin, { b: 'head', p: [0, 1.545, 0.385] });
  if (smile) k.add(tor(0.05, 0.011, 8, PI, 5), '#8f4a3c', { b: 'head', p: [0, 1.475, 0.355], r: [0.25, 0, PI] });
}
// 布料：曲面披风
function cape(k, color, color2, { w0 = 0.32, w1 = 0.62, y0 = 1.2, y1 = 0.16, z0 = -0.2, z1 = -0.5, trim } = {}) {
  const mk = (d, c, c2, o = {}) => k.add(gridBox(12, 10), c, { b: v => { const t = Math.max(0, (0.8 - v.y)); return t > 0 ? [['chest', 1 - Math.min(0.6, t)], ['hips', Math.min(0.6, t)]] : [['chest', 1]]; }, c2, w: (v, t) => t * t * 1.5, crease: 1.4, ...o,
    warp: v => { const t = v.y, u = v.x, w = (w0 + (w1 - w0) * t) * d; const f = Math.sin(u * 7) * 0.035 * t; v.set(u * w, y0 + (y1 - y0) * t * (o.len || 1), z0 + (z1 - z0) * t + (1 - Math.cos(u * 1.15)) * 0.3 * (1 - t * 0.3) + f + v.z * 0.03 - (o.off || 0)); } });
  mk(1, color, color2); if (trim) k.add(gridBox(16, 1), trim, { b: 'hips', w: () => 1.4, m: 0.6, warp: v => { const u = v.x, w = w1 * 1.01, t = 0.97 + v.y * 0.045; v.set(u * w, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t + (1 - Math.cos(u * 1.15)) * 0.3 * 0.7 + Math.sin(u * 7) * 0.035 + v.z * 0.05); } });
}
const gridBox = (nx, ny) => new THREE.BoxGeometry(2, 1, 1, nx, ny, 1).translate(0, 0.5, 0);
const gem = (k, c, p, r, o = {}) => k.add(oct(r), c, { p, e: 1.6, flat: true, s: [1, 1.35, 0.7], ...o });

function paladin(k) {
  const ST = '#dfe6f2', ST2 = '#7e8cab', GOLD = '#f5bd48', BLUE = '#2f5fd0', BLUE2 = '#16296e';
  limbs(k, { sleeve: ST, sleeve2: ST, glove: '#c7d1e4', boot: ST, boot2: GOLD, pants: BLUE2, metal: 0.8, cuff: [GOLD, 1] });
  // 胸甲 + 战袍
  k.add(lathe([[0.02, 0.6], [0.3, 0.62], [0.31, 0.74], [0.38, 0.98], [0.36, 1.12], [0.24, 1.22], [0.1, 1.24]]), ST, { b: 'chest', s: [1, 1, 0.82], m: 0.8, c2: ST2 });
  k.add(lathe([[0.42, 0.34], [0.36, 0.5], [0.31, 0.7]], 22), BLUE, { b: skirt, s: [1, 1, 0.9], c2: BLUE2 });
  k.add(tor(0.415, 0.022, 26), GOLD, { b: skirt, p: [0, 0.345, 0], r: [PI / 2, 0, 0], s: [1, 0.9, 1], m: 1 });
  k.add(tor(0.315, 0.05, 22), '#6e4427', { b: 'hips', p: [0, 0.69, 0], r: [PI / 2, 0, 0], s: [1, 0.86, 1] });
  k.add(ext([[-0.17, 0], [0.17, 0], [0.19, -0.36], [0, -0.47], [-0.19, -0.36]], 0.03, 0.01), '#f3efe4', { b: 'hips', p: [0, 0.66, 0.33], r: [-0.16, 0, 0], c2: '#c9b98e' });
  k.add(ext([[0, 0.12], [0.03, 0.03], [0.11, 0.03], [0.03, -0.02], [0.03, -0.15], [-0.03, -0.15], [-0.03, -0.02], [-0.11, 0.03], [-0.03, 0.03]], 0.02, 0.008), GOLD, { b: 'hips', p: [0, 0.5, 0.385], r: [-0.16, 0, 0], m: 1 });
  // 胸前太阳纹
  k.add(cyl(0.1, 0.1, 0.05, 16), GOLD, { p: [0, 1.0, 0.31], r: [PI / 2 - 0.15, 0, 0], m: 1 }); gem(k, '#7fe0ff', [0, 1.0, 0.345], 0.055);
  // 肩甲
  both((s, b) => {
    k.add(dome(0.245, PI * 0.56), ST, { b: 'upperarm' + b, p: [s * 0.36, 1.14, 0], r: [0, 0, -s * 0.5], m: 0.8, c2: ST2 });
    k.add(tor(0.235, 0.032, 20), GOLD, { b: 'upperarm' + b, p: [s * 0.365, 1.11, 0], r: [PI / 2, s * 0.5, 0], m: 1 });
    k.add(cone(0.055, 0.2, 8), GOLD, { b: 'upperarm' + b, p: [s * 0.46, 1.4, 0], r: [0, 0, -s * 0.45], m: 1 });
  });
  // 翼盔：深色面甲缝 + 发光双眼
  k.add(sph(0.36, 20, 14), '#141a2e', { b: 'head', p: [0, 1.58, 0.02] });
  k.add(lathe([[0.4, 1.22], [0.44, 1.38], [0.445, 1.6], [0.42, 1.8], [0.33, 1.98], [0.17, 2.09], [0.01, 2.12]], 26), ST, { b: 'head', m: 0.8, c2: ST2, warp: v => { const a = Math.atan2(v.x, v.z), y = v.y; if (Math.abs(a) < 0.62 && y < 1.75 && y > 1.2 && v.z > 0) { const k2 = 0.8; v.x *= k2; v.z *= k2; } } });
  k.add(ext([[-0.045, 0.72], [-0.06, 0.4], [-0.36, 0.42], [-0.39, 0.3], [-0.3, -0.08], [-0.06, -0.2], [-0.05, 0.18], [0.05, 0.18], [0.06, -0.2], [0.3, -0.08], [0.39, 0.3], [0.36, 0.42], [0.06, 0.4], [0.045, 0.72]], 0.04, 0.015), GOLD, { b: 'head', p: [0, 1.42, 0], m: 1, warp: v => { const a = v.x * 2.1; const y = v.y, R = 0.455 - Math.max(0, y - 1.75) * 0.75; v.x = Math.sin(a) * R; v.z = Math.cos(a) * R + v.z * 0.6; } });
  k.add(ext([[-0.3, 0.075], [0.3, 0.075], [0.27, -0.055], [0.05, -0.075], [0.035, -0.34], [-0.035, -0.34], [-0.05, -0.075], [-0.27, -0.055]], 0.02, 0.01), '#0d1226', { b: 'head', p: [0, 1.63, 0], warp: v => { const a = v.x * 2.1; v.x = Math.sin(a) * 0.485; v.z = Math.cos(a) * 0.485 + v.z * 0.5; } });
  both(s => {
    k.add(sph(0.05, 10, 8), '#8fe9ff', { b: 'head', p: [s * 0.14, 1.63, 0.475], s: [1.5, 0.75, 0.4], r: [0, s * 0.3, -s * 0.15], e: 2.8 });
    for (let i = 0; i < 4; i++) k.add(ext([[0, 0], [0.06, 0.2], [0.03, 0.46 - i * 0.07], [-0.06, 0.18]], 0.03, 0.012), i % 2 ? '#ffffff' : '#fff1c9', { b: 'head', p: [s * (0.42 + i * 0.012), 1.68 - i * 0.06, -0.02 - i * 0.085], r: [-0.45 - i * 0.26, s * 0.25, -s * 0.22], m: 0.25, c2: GOLD });
    k.add(sph(0.075, 12, 8), GOLD, { b: 'head', p: [s * 0.43, 1.64, -0.02], m: 1 });
  });
  k.add(tube([[0, 2.08, 0.16], [0, 2.28, 0.0], [0, 2.22, -0.26], [0, 1.9, -0.46], [0, 1.55, -0.52]], t => 0.035 + 0.1 * Math.sin(Math.min(1, t * 1.15) * PI) , 18), '#4d86ff', { b: 'head', c2: BLUE2, s: [0.75, 1, 1], w: (v) => Math.max(0, -v.z - 0.2) * 1.2 });
  cape(k, BLUE, BLUE2, { w1: 0.6, trim: GOLD });
  // 阔剑（右手） 塔盾（左手）
  const R = { slot: 'handslotr' }, L = { slot: 'handslotl' };
  k.add(ext([[-0.085, 0.16], [-0.1, 0.9], [0, 1.18], [0.1, 0.9], [0.085, 0.16]], 0.035, 0.022), '#f4f8ff', { ...R, m: 0.75, e: 0.12, c2: '#9fc4ff' });
  k.add(box(0.03, 0.72, 0.075), '#9fe6ff', { ...R, p: [0, 0.52, 0], e: 1.5 });
  k.add(ext([[-0.27, 0.2], [-0.2, 0.08], [0.2, 0.08], [0.27, 0.2], [0.1, 0.17], [-0.1, 0.17]], 0.07, 0.015), GOLD, { ...R, m: 1 }); k.add(cyl(0.04, 0.04, 0.26), '#6e3b2a', { ...R, p: [0, -0.03, 0] }); k.add(sph(0.065, 10, 8), GOLD, { ...R, p: [0, -0.18, 0], m: 1 });
  const sh = q => [[0, 0.52 * q], [0.26 * q, 0.44 * q], [0.38 * q, 0.3 * q], [0.36 * q, -0.1 * q], [0.2 * q, -0.42 * q], [0, -0.62 * q], [-0.2 * q, -0.42 * q], [-0.36 * q, -0.1 * q], [-0.38 * q, 0.3 * q], [-0.26 * q, 0.44 * q]];
  const bend = v => { v.z -= v.x * v.x * 0.45; };
  k.add(ext(sh(1.12), 0.05, 0.02), GOLD, { ...L, p: [0, 0, 0.14], m: 1, warp: bend }); k.add(ext(sh(0.97), 0.05, 0.02), BLUE, { ...L, p: [0, 0, 0.17], m: 0.3, c2: BLUE2, warp: bend });
  k.add(ext([[0, 0.34], [0.05, 0.08], [0.24, 0.06], [0.05, -0.02], [0, -0.4], [-0.05, -0.02], [-0.24, 0.06], [-0.05, 0.08]], 0.03, 0.015), '#fff0c0', { ...L, p: [0, 0, 0.23], m: 0.9, warp: bend }); gem(k, '#7fe0ff', [0, 0.04, 0.28], 0.07, L);
}

function mage(k) {
  const P = '#6d3fd0', P2 = '#2a1564', GOLD = '#f0b84e', GLOW = '#c58bff', HAIR = '#e9e4ff';
  limbs(k, { sleeve: P, sleeve2: '#8a5cf0', glove: SKIN, boot: '#4a2a7e', boot2: GOLD, pants: P2 });
  both((s, b) => { // 喇叭袖
    k.add(lathe([[0.12, 0], [0.16, 0.12], [0.25, 0.3], [0.235, 0.3], [0.11, 0.05]], 16), P, { b: 'lowerarm' + b, p: [s * 0.48, 1.11, 0], r: [0, 0, -s * PI / 2], c2: '#8a5cf0' });
    k.add(tor(0.245, 0.02, 18), GOLD, { b: 'lowerarm' + b, p: [s * 0.78, 1.11, 0], r: [0, PI / 2, 0], m: 1 });
    k.add(dome(0.2, PI * 0.5), '#8a5cf0', { b: 'upperarm' + b, p: [s * 0.33, 1.14, 0], r: [0, 0, -s * 0.4], c2: P });
  });
  k.add(lathe([[0.02, 0.62], [0.26, 0.64], [0.27, 0.76], [0.34, 0.98], [0.31, 1.1], [0.18, 1.22], [0.12, 1.25]]), P, { s: [1, 1, 0.84], c2: '#4d2aa8' });
  k.add(lathe([[0.54, 0.1], [0.5, 0.16], [0.4, 0.42], [0.3, 0.66], [0.27, 0.74]], 26), P, { b: skirt, c2: P2, w: 0.25 });
  k.add(ext([[-0.1, 0], [0.1, 0], [0.17, -0.55], [-0.17, -0.55]], 0.02, 0.01), '#e9dcff', { b: skirt, p: [0, 0.68, 0.3], r: [-0.34, 0, 0], c2: '#b79bf2' });
  k.add(tor(0.52, 0.026, 30), GOLD, { b: skirt, p: [0, 0.125, 0], r: [PI / 2, 0, 0], m: 1 });
  k.add(tor(0.275, 0.045, 20), GOLD, { b: 'hips', p: [0, 0.71, 0], r: [PI / 2, 0, 0], m: 1 }); gem(k, GLOW, [0, 0.71, 0.31], 0.07, { b: 'hips' });
  k.add(tor(0.22, 0.06, 18), '#8a5cf0', { p: [0, 1.2, 0], r: [PI / 2, 0, 0] }); gem(k, GLOW, [0, 1.12, 0.29], 0.05);
  face(k, { iris: '#8a4dff', brow: '#b9aee8' });
  // 长发
  k.add(sph(0.425, 20, 14), HAIR, { b: 'head', p: [0, 1.65, -0.05], s: [1.05, 1, 1], c2: '#a99be0', warp: v => { if (v.z > 0.18 && v.y < 1.86) v.z = 0.12; } });
  both(s => { k.add(tube([[s * 0.36, 1.72, 0.16], [s * 0.42, 1.45, 0.17], [s * 0.34, 1.12, 0.22], [s * 0.3, 0.86, 0.26]], t => 0.085 * (1 - t * 0.65), 14), HAIR, { b: 'head', c2: '#b48cff', w: 0.3 }); });
  k.add(tube([[0, 1.75, -0.3], [0, 1.35, -0.42], [0.02, 0.95, -0.46], [0, 0.6, -0.52]], t => 0.26 * (1 - t * 0.7), 16, 10), HAIR, { b: 'chest', s: [1.25, 1, 0.8], c2: '#9a6cff', w: 1 });
  // 大尖帽
  const bend = v => { const t = Math.max(0, v.y - 2.05); v.z -= t * t * 0.75; v.x += t * t * 0.34; v.y -= t * t * 0.12; };
  k.add(lathe([[0.82, 1.79], [0.8, 1.82], [0.62, 1.86], [0.42, 1.9], [0.4, 1.86], [0.6, 1.82], [0.82, 1.79]], 30), P, { b: 'head', c2: P2, warp: v => { v.y += Math.sin(Math.atan2(v.z, v.x) * 2 + 0.6) * 0.07 * Math.hypot(v.x, v.z); } });
  k.add(lathe([[0.44, 1.84], [0.4, 1.98], [0.29, 2.2], [0.19, 2.45], [0.1, 2.7], [0.01, 2.92]], 22), P, { b: 'head', c2: '#4d2aa8', warp: bend });
  k.add(lathe([[0.445, 1.88], [0.45, 1.93], [0.42, 2.01], [0.4, 2.01]], 24), GOLD, { b: 'head', m: 1 });
  k.add(ext([[0, 0.12], [0.03, 0.035], [0.12, 0], [0.03, -0.035], [0, -0.12], [-0.03, -0.035], [-0.12, 0], [-0.03, 0.035]], 0.03, 0.01), '#ffe9a6', { b: 'head', p: [0, 1.97, 0.44], e: 1.1 });
  k.add(oct(0.07), '#ffe9a6', { b: 'head', p: [0.27, 2.75, -0.62], e: 1.6, flat: true });
  cape(k, '#4d2aa8', P2, { w0: 0.26, w1: 0.52, y1: 0.22 });
  // 法杖
  const R = { slot: 'handslotr' };
  k.add(tube([[0, -0.85, 0], [0.03, -0.3, 0], [-0.02, 0.3, 0], [0, 0.85, 0]], 0.04, 16), '#6b4426', { ...R, c2: '#3c2313' });
  for (const s of [1, -1]) k.add(tube([[0, 0.8, 0], [s * 0.2, 0.95, 0], [s * 0.2, 1.2, 0], [s * 0.05, 1.36, 0]], t => 0.045 * (1 - t * 0.7), 14), GOLD, { ...R, m: 1 });
  k.add(tor(0.06, 0.025, 12), GOLD, { ...R, p: [0, 0.6, 0], r: [PI / 2, 0, 0], m: 1 }); k.add(tor(0.06, 0.025, 12), GOLD, { ...R, p: [0, -0.5, 0], r: [PI / 2, 0, 0], m: 1 });
  k.add(oct(0.13), '#d9a8ff', { ...R, p: [0, 1.1, 0], s: [1, 1.5, 1], e: 3, flat: true });
}

function ranger(k) {
  const G = '#2f8a58', G2 = '#123d33', LE = '#8a5a34', LE2 = '#4b2e1c', GOLD = '#e8b552', LEAF = '#8fe08a';
  limbs(k, { sleeve: '#e8dcc0', sleeve2: LE, glove: LE2, boot: LE, boot2: GOLD, pants: '#3f4b3a', cuff: [G, 0] });
  k.add(lathe([[0.02, 0.6], [0.29, 0.62], [0.28, 0.76], [0.34, 0.98], [0.32, 1.1], [0.18, 1.22], [0.1, 1.24]]), LE, { s: [1, 1, 0.82], c2: LE2 });
  // 叶片下摆
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; k.add(ext([[-0.12, 0.05], [0.12, 0.05], [0.13, -0.15], [0, -0.36], [-0.13, -0.15]], 0.02, 0.012), i % 2 ? G : '#46a868', { b: skirt, c2: G2, warp: v => { const x = v.x, z = v.z, r = 0.31 + (0.05 - v.y) * 0.32; v.set(Math.sin(a) * r + Math.cos(a) * x + Math.sin(a) * z, v.y + 0.66, Math.cos(a) * r - Math.sin(a) * x + Math.cos(a) * z); } }); }
  k.add(tor(0.3, 0.045, 22), LE2, { b: 'hips', p: [0, 0.69, 0], r: [PI / 2, 0, 0], s: [1, 0.86, 1] }); k.add(cyl(0.075, 0.075, 0.05, 6), GOLD, { b: 'hips', p: [0, 0.69, 0.29], r: [PI / 2, 0, 0], m: 1 });
  k.add(cap(0.035, 0.62, 8), LE2, { p: [0, 0.96, 0.285], r: [0, 0, 0.75], s: [1.3, 1, 0.6] }); // 斜挎皮带
  both((s, b) => { k.add(ext([[-0.16, 0], [0, 0.2], [0.16, 0], [0, -0.22]], 0.04, 0.02), s > 0 ? '#46a868' : G, { b: 'upperarm' + b, p: [s * 0.36, 1.24, 0], r: [PI / 2, 0, s * 0.5 + PI / 2], c2: G2 }); });
  face(k, { iris: '#2fa36b', brow: '#c9792c' });
  // 兜帽 + 橙色刘海 + 面巾
  const hood = lathe([[0.36, 1.2], [0.45, 1.36], [0.49, 1.6], [0.45, 1.82], [0.33, 2.0], [0.15, 2.1], [0.01, 2.16]], 28);
  k.add(cut(hood, v => v.z > 0.2 && Math.hypot(v.x / 0.37, (v.y - 1.6) / 0.33) < 1), G, { b: 'head', c2: G2, warp: v => { if (v.y > 1.9) { v.z -= (v.y - 1.9) * 1.3; v.y -= 0.03; } } });
  k.add(tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI * 2; return [Math.sin(a) * 0.375, 1.6 + Math.cos(a) * 0.345, 0.3 - Math.abs(Math.sin(a)) * 0.1]; }), 0.04, 36), '#46a868', { b: 'head', c2: G });
  for (const [x, r, s] of [[-0.2, 0.7, 1], [-0.06, 0.35, 1.15], [0.1, -0.1, 1.05], [0.23, -0.6, 0.9]]) k.add(cone(0.1, 0.3, 7), '#f0913a', { b: 'head', p: [x, 1.84, 0.31], r: [PI - 0.35, 0, r], s: [s, s, 0.6], c2: '#ffc56b' });
  k.add(lathe([[0.42, 1.18], [0.4, 1.28], [0.3, 1.34], [0.2, 1.36]], 20), G, { c2: G2 });
  gem(k, LEAF, [0, 1.21, 0.4], 0.055);
  cape(k, G, G2, { w0: 0.34, w1: 0.58, y1: 0.3 });
  // 箭袋
  k.add(cyl(0.13, 0.1, 0.55, 10), LE, { p: [-0.12, 1.0, -0.4], r: [0.15, 0, 0.45], c2: LE2 });
  for (let i = 0; i < 4; i++) k.add(cone(0.05, 0.18, 4), i % 2 ? '#fff2d8' : '#ff7a59', { p: [-0.3 + i * 0.05, 1.36 + (i % 2) * 0.05, -0.42 - (i % 3) * 0.04], r: [0, 0, 0.45] });
  // 精灵长弓（左手）
  const L = { slot: 'handslotl' };
  k.add(tube([[0, -0.92, -0.2], [0, -0.72, 0.02], [0, -0.36, 0.13], [0, 0, 0.05], [0, 0.36, 0.13], [0, 0.72, 0.02], [0, 0.92, -0.2]], t => 0.024 + 0.03 * Math.sin(t * PI), 32), '#d9a04e', { ...L, m: 0.4, c2: '#a8632b' });
  k.add(cyl(0.05, 0.05, 0.22), G2, { ...L, p: [0, 0, 0.05] }); for (const s of [1, -1]) k.add(oct(0.07), LEAF, { ...L, p: [0, s * 0.36, 0.17], s: [0.6, 1.6, 1], e: 1.3, flat: true });
  k.add(cyl(0.008, 0.008, 1.84, 5), '#eafff0', { ...L, p: [0, 0, -0.2], e: 0.9 });
}
// 剔除落在条件内的三角面（给兜帽开口）
function cut(g, f) { g = g.toNonIndexed(); const p = g.attributes.position.array, o = []; for (let i = 0; i < p.length; i += 9) { const v = { x: (p[i] + p[i + 3] + p[i + 6]) / 3, y: (p[i + 1] + p[i + 4] + p[i + 7]) / 3, z: (p[i + 2] + p[i + 5] + p[i + 8]) / 3 }; if (!f(v)) for (let j = 0; j < 9; j++) o.push(p[i + j]); } const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); n.computeVertexNormals(); return n; }

function priest(k) {
  const W = '#fff6ea', W2 = '#cdb4b8', RO = '#e2637c', RO2 = '#8f2c4a', GOLD = '#f7c35c', HAIR = '#f7d27a';
  limbs(k, { sleeve: W, sleeve2: W, glove: SKIN, boot: '#f2dcc4', boot2: GOLD, pants: W2 });
  both((s, b) => {
    k.add(lathe([[0.12, 0], [0.16, 0.12], [0.23, 0.28], [0.215, 0.28], [0.11, 0.05]], 16), W, { b: 'lowerarm' + b, p: [s * 0.48, 1.11, 0], r: [0, 0, -s * PI / 2], c2: W2 });
    k.add(tor(0.225, 0.024, 18), GOLD, { b: 'lowerarm' + b, p: [s * 0.76, 1.11, 0], r: [0, PI / 2, 0], m: 1 });
  });
  k.add(lathe([[0.02, 0.62], [0.27, 0.64], [0.28, 0.76], [0.34, 0.98], [0.31, 1.1], [0.18, 1.22], [0.12, 1.25]]), W, { s: [1, 1, 0.84], c2: '#ead2cf' });
  k.add(lathe([[0.5, 0.1], [0.46, 0.18], [0.37, 0.44], [0.29, 0.68], [0.28, 0.74]], 26), W, { b: skirt, c2: W2, w: 0.2 });
  k.add(tor(0.485, 0.03, 30), GOLD, { b: skirt, p: [0, 0.13, 0], r: [PI / 2, 0, 0], m: 1 });
  // 圣带
  both(s => k.add(ext([[-0.075, 0.5], [0.075, 0.5], [0.095, -0.42], [0, -0.5], [-0.095, -0.42]], 0.025, 0.01), RO, { b: v => v.y > 0.7 ? [['chest', 1]] : skirt(v), p: [s * 0.13, 0.7, 0.33], c2: RO2, warp: v => { v.z += Math.max(0, 0.72 - v.y) * 0.3 - Math.max(0, v.y - 1.0) * 0.45; } }));
  both(s => k.add(ext([[0, 0.05], [0.015, 0.015], [0.05, 0], [0.015, -0.015], [0, -0.07], [-0.015, -0.015], [-0.05, 0], [-0.015, 0.015]], 0.015, 0.006), GOLD, { b: skirt, p: [s * 0.13, 0.36, 0.475], m: 1, e: 0.3 }));
  k.add(tor(0.28, 0.035, 20), GOLD, { b: 'hips', p: [0, 0.71, 0], r: [PI / 2, 0, 0], s: [1, 0.9, 1], m: 1 });
  k.add(lathe([[0.46, 1.0], [0.42, 1.1], [0.27, 1.22], [0.16, 1.27]], 24), RO, { c2: RO2 }); k.add(tor(0.455, 0.026, 28), GOLD, { p: [0, 1.0, 0], r: [PI / 2, 0, 0], m: 1 }); gem(k, '#fff0a8', [0, 1.13, 0.37], 0.06);
  face(k, { iris: '#3f9ad6', brow: '#c98f3c' });
  // 金色长发 + 头纱 + 圣冠
  k.add(sph(0.43, 22, 16), HAIR, { b: 'head', p: [0, 1.66, -0.05], s: [1.04, 1, 1], c2: '#d8923a', warp: v => { if (v.z > 0.16 && v.y < 1.84) v.z = 0.1; } });
  for (const [x, r] of [[-0.24, 0.75], [-0.1, 0.4], [0.1, -0.4], [0.24, -0.75]]) k.add(cone(0.11, 0.26, 7), HAIR, { b: 'head', p: [x, 1.87, 0.29], r: [PI - 0.4, 0, r], s: [1, 1, 0.55], c2: '#ffe6a6' });
  both(s => k.add(tube([[s * 0.37, 1.74, 0.12], [s * 0.43, 1.45, 0.14], [s * 0.36, 1.15, 0.24], [s * 0.38, 0.88, 0.24]], t => 0.095 * (1 - t * 0.55), 14), HAIR, { b: 'head', c2: '#e8a64a', w: 0.3 }));
  k.add(cut(lathe([[0.5, 0.95], [0.5, 1.2], [0.48, 1.55], [0.46, 1.75], [0.36, 1.98], [0.18, 2.1], [0.01, 2.13]], 26), v => v.z > 0.02 - Math.max(0, v.y - 1.8) * 0.4), W, { b: 'head', c2: '#f1c9cf', w: 0.6, side: 2 });
  k.add(tor(0.44, 0.03, 28), GOLD, { b: 'head', p: [0, 1.88, 0], r: [PI / 2 - 0.12, 0, 0], s: [1, 1, 1], m: 1 }); gem(k, '#ff8fa6', [0, 1.94, 0.44], 0.06, { b: 'head' });
  // 光环
  k.add(tor(0.36, 0.028, 36), '#ffe79a', { b: 'head', p: [0, 2.2, -0.12], r: [PI / 2 - 0.35, 0, 0], e: 2.2 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.add(oct(0.035), '#ffe79a', { b: 'head', p: [Math.sin(a) * 0.43, 2.2 - Math.cos(a) * 0.15, -0.12 + Math.cos(a) * 0.4], e: 2.2, flat: true }); }
  // 日轮权杖
  const R = { slot: 'handslotr' };
  k.add(cyl(0.035, 0.035, 1.6, 10), '#fff1d2', { ...R, p: [0, 0.02, 0], m: 0.4 });
  k.add(tor(0.21, 0.035, 26), GOLD, { ...R, p: [0, 1.04, 0], m: 1 }); k.add(sph(0.1, 14, 10), '#fff2b0', { ...R, p: [0, 1.04, 0], e: 2.4 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.add(cone(0.035, 0.15, 5), GOLD, { ...R, p: [Math.sin(a) * 0.3, 1.04 + Math.cos(a) * 0.3, 0], r: [0, 0, -a], m: 1 }); }
  // 圣典（左手）
  const L = { slot: 'handslotl' };
  k.add(box(0.36, 0.44, 0.1), RO, { ...L, p: [0, 0.05, 0.12], c2: RO2 }); k.add(box(0.33, 0.4, 0.07), '#fff6df', { ...L, p: [0.025, 0.05, 0.12] }); k.add(oct(0.08), '#ffe79a', { ...L, p: [0, 0.05, 0.18], s: [1, 1.3, 0.4], e: 1.4, flat: true });
}

export function heroGeometry(cls, rig) { const k = new Kit(rig); ({ paladin, mage, ranger, priest })[cls](k); return k.build(); }

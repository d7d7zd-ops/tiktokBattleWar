// 场景：云海之上的圣域浮岛
import * as THREE from 'three';
import { Kit, sph, dome, cyl, cone, box, tor, lathe, oct, tube, ext, rock, surfMat, hash, TIME } from './kit.js';
import { GATES } from '../config.js';
const PI = Math.PI;
const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}`;

let seed = 7; const R = (a = 0, b = 1) => a + (b - a) * hash(seed++);
export const islandR = a => { // a: atan2(x,z)
  const c = Math.cos(a), s = Math.sin(a), rx = 14.4, rz = c > 0 ? 20.5 : 23;
  return 1 / Math.pow(Math.pow(Math.abs(s) / rx, 2.4) + Math.pow(Math.abs(c) / rz, 2.4), 1 / 2.4) + Math.sin(a * 5 + 1) * 0.5 + Math.sin(a * 11) * 0.35;
};
const pathDist = (x, z) => { let d = 99; for (const g of GATES) { const t = Math.max(0, Math.min(g.len, x * g.dx + z * g.dz)); d = Math.min(d, Math.hypot(x - g.dx * t, z - g.dz * t)); } return d; };

// ---- 手绘风地表：草地、放射石砖广场、石板路、符文圈 ----
function groundTextures() {
  const S = 2048, U = 52, px = S / U, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d'); };
  const c = mk(), b = mk(), e = mk(); for (const g of [c, b, e]) g.setTransform(px, 0, 0, px, S / 2, S / 2);
  c.fillStyle = '#4c8657'; c.fillRect(-26, -26, 52, 52); b.fillStyle = '#606060'; b.fillRect(-26, -26, 52, 52); e.fillStyle = '#000'; e.fillRect(-26, -26, 52, 52);
  const blob = (g, x, z, r, col) => { const gr = g.createRadialGradient(x, z, 0, x, z, r); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(x - r, z - r, r * 2, r * 2); };
  const greens = ['rgba(126,176,92,.5)', 'rgba(38,98,86,.5)', 'rgba(90,150,80,.5)', 'rgba(44,84,92,.45)', 'rgba(170,186,96,.35)'];
  for (let i = 0; i < 420; i++) blob(c, R(-26, 26), R(-26, 26), R(1, 4), greens[i % 5]);
  for (let i = 0; i < 9000; i++) { const x = R(-24, 24), z = R(-26, 26), a = R(-0.5, 0.5), l = R(0.12, 0.36); c.strokeStyle = ['rgba(168,206,112,.4)', 'rgba(32,84,70,.4)', 'rgba(214,220,130,.25)'][i % 3]; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x, z); c.lineTo(x + Math.sin(a) * l, z - Math.cos(a) * l); c.stroke(); }
  for (let i = 0; i < 700; i++) { c.fillStyle = ['#ffd3e8', '#fff3b8', '#c9b8ff', '#ffffff'][i % 4]; c.globalAlpha = 0.75; c.beginPath(); c.arc(R(-15, 15), R(-22, 20), R(0.04, 0.09), 0, 7); c.fill(); } c.globalAlpha = 1;
  // 路基泥土
  c.lineCap = 'round';
  for (const [w, col] of [[4.6, 'rgba(52,58,66,.35)'], [4.0, 'rgba(92,80,86,.65)'], [3.5, '#5d5468']]) for (const g of GATES) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); for (let t = 0; t <= g.len; t += 1.2) { const o = Math.sin(t * 1.7 + g.id) * 0.16; c.lineTo(g.dx * t + g.dz * o, g.dz * t + g.dx * o); } c.stroke(); }
  // 单块石砖：底色 + 受光边 + 背光边 + 裂纹
  const pal = ['#8f84a6', '#7d7396', '#9b8fa8', '#736a90', '#8f8499', '#a3959f', '#69628a'];
  const stone = (pts, tint) => {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length, q = pts.map(p => [p[0] + (cx - p[0]) * 0.09 + R(-0.035, 0.035), p[1] + (cz - p[1]) * 0.09 + R(-0.035, 0.035)]);
    const tr = (g, k = 1, ox = 0, oz = 0) => { g.beginPath(); q.forEach((p, i) => { const n = q[(i + 1) % q.length], mx = (p[0] + n[0]) / 2, mz = (p[1] + n[1]) / 2, X = v => cx + (v - cx) * k + ox, Z = v => cz + (v - cz) * k + oz; i ? g.quadraticCurveTo(X(p[0]), Z(p[1]), X(mx), Z(mz)) : g.moveTo(X((q.at(-1)[0] + p[0]) / 2), Z((q.at(-1)[1] + p[1]) / 2)); if (!i) g.quadraticCurveTo(X(p[0]), Z(p[1]), X(mx), Z(mz)); }); g.closePath(); };
    c.lineJoin = 'round'; c.fillStyle = '#4a4258'; tr(c, 1.05, 0.03, 0.04); c.fill(); c.fillStyle = tint || pal[R(0, 7) | 0]; tr(c); c.fill();
    c.save(); tr(c); c.clip(); const gr = c.createLinearGradient(cx - 0.6, cz - 0.6, cx + 0.6, cz + 0.6); gr.addColorStop(0, 'rgba(255,232,200,.38)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(50,34,84,.38)'); c.fillStyle = gr; c.fillRect(cx - 3, cz - 3, 6, 6);
    if (R() < 0.35) { c.strokeStyle = 'rgba(60,48,80,.45)'; c.lineWidth = 0.03; c.beginPath(); let x = cx + R(-0.4, 0.4), z = cz + R(-0.4, 0.4); c.moveTo(x, z); for (let i = 0; i < 4; i++) c.lineTo(x += R(-0.25, 0.25), z += R(-0.05, 0.3)); c.stroke(); }
    if (R() < 0.25) blob(c, cx + R(-0.4, 0.4), cz + R(-0.4, 0.4), 0.45, 'rgba(88,140,92,.6)'); c.restore();
    c.strokeStyle = 'rgba(255,240,220,.22)'; c.lineWidth = 0.035; tr(c, 0.95, -0.01, -0.01); c.stroke();
    b.fillStyle = '#3a3a3a'; tr(b, 1.07); b.fill(); const l = 170 + R(0, 60) | 0; b.fillStyle = `rgb(${l},${l},${l})`; tr(b, 0.97); b.fill();
  };
  // 石板路
  for (const g of GATES) for (let t = 7.2; t < g.len + 0.6; t += 0.86) { const n = 3 + (R() < 0.35 ? 1 : 0), off = R(-0.25, 0.25), W = 3.1; for (let i = 0; i < n; i++) { if (R() < 0.05) continue; const a = -W / 2 + i / n * W + off, d = a + W / n; const P = (u, v) => [g.dx * u - g.dz * v, g.dz * u + g.dx * v]; stone([P(t, a), P(t, d), P(t + 0.84, d), P(t + 0.84, a)]); } }
  // 圆形广场：同心环砖
  blob(c, 0, 0, 9.2, 'rgba(60,48,84,.75)'); c.fillStyle = '#5a5170'; c.beginPath(); c.arc(0, 0, 7.5, 0, 7); c.fill();
  let ring = 0; for (const [r0, r1, n, p2] of [[2.6, 3.5, 18], [3.5, 4.35, 24], [4.35, 4.95, 40, 1], [4.95, 5.85, 32], [5.85, 6.7, 36], [6.7, 7.35, 56, 1]]) { ring++; for (let i = 0; i < n; i++) { const a = (i + (ring % 2) * 0.5) / n * PI * 2, a2 = a + PI * 2 / n; const P = (r, q) => [Math.sin(q) * r, Math.cos(q) * r]; stone([P(r0, a), P(r1, a), P(r1, (a + a2) / 2), P(r1, a2), P(r0, a2), P(r0, (a + a2) / 2)].filter((_, k) => k !== 5), p2 ? (i % 2 ? '#c49a55' : '#574c82') : undefined); } }
  // 发光符文
  const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'; e.textAlign = 'center'; e.textBaseline = 'middle';
  e.strokeStyle = '#ffcf7a'; e.shadowColor = '#ffb44a'; e.shadowBlur = 14;
  for (const [r, w] of [[4.36, 0.05], [4.94, 0.05], [6.72, 0.04]]) { e.lineWidth = w; e.beginPath(); e.arc(0, 0, r, 0, 7); e.stroke(); }
  for (let i = 0; i < 24; i++) { e.save(); e.rotate(i / 24 * PI * 2); e.translate(0, -4.65); drawRune(e, i); e.restore(); }
  e.lineWidth = 0.045; for (const k of [0, 1]) { e.beginPath(); for (let i = 0; i <= 4; i++) { const a = (i * 0.5 + k * 0.25) * PI; const x = Math.sin(a) * 6.7, z = Math.cos(a) * 6.7; i ? e.lineTo(x, z) : e.moveTo(x, z); } e.globalAlpha = 0.55; e.stroke(); e.globalAlpha = 1; }
  const T = (g, srgb) => { const t = new THREE.CanvasTexture(g.canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: T(c, 1), bump: T(b), glow: T(e, 1) };
}
function drawRune(e, i) { // 不依赖系统字体的线条符文
  e.lineWidth = 0.06; e.lineCap = 'round'; e.beginPath(); const P = [[-0.12, -0.2], [0.12, -0.2], [-0.12, 0], [0.12, 0], [-0.12, 0.2], [0.12, 0.2], [0, -0.2], [0, 0.2]];
  e.moveTo(-0.06, -0.2); e.lineTo(-0.06, 0.2); for (let k = 0; k < 2 + i % 2; k++) { const a = P[(i * 7 + k * 3) % 8], b = P[(i * 5 + k * 5 + 3) % 8]; e.moveTo(...a); e.lineTo(...b); } e.stroke();
}

export function makeWorld(scene) {
  const upd = [], world = new THREE.Group(); scene.add(world);
  // ---- 云海天幕 ----
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT: TIME, uA: { value: 1 }, uDark: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 v; uniform float uT, uA, uDark; ${NOISE}
    void main(){ vec2 p = (v - .5) * vec2(uA, 1.) * 3.2; float d = length((v - vec2(.22, .86)) * vec2(uA, 1.));
      vec2 q = vec2(fbm(p * 1.1 + uT * .012), fbm(p * 1.1 + vec2(5.2, 1.3) - uT * .009)); float f = fbm(p * 1.25 + q * 1.7 + vec2(uT * .02, 0.)); float f2 = fbm(p * 2.6 + q * 2.4 - vec2(uT * .03, uT * .01));
      vec3 deep = vec3(.014, .022, .095), mid = vec3(.080, .062, .25), rose = vec3(.52, .17, .30), gold = vec3(1.0, .66, .36);
      vec3 c = mix(deep, mid, smoothstep(.25, .62, f)); float lit = smoothstep(.45, .8, f * .7 + f2 * .42); float w = exp(-d * 1.35);
      c = mix(c, mix(vec3(.15, .15, .44), rose, clamp(w * 1.7, 0., 1.)), lit * .62); c += gold * w * w * (.2 + lit * .6);
      float st = pow(h2(floor(v * vec2(uA, 1.) * 420.)), 420.); c += st * (1. - lit) * .9 * (.6 + .4 * sin(uT * 2. + v.x * 90.));
      c = mix(c, c * vec3(.75, .32, .48) + vec3(.05, .0, .025), uDark); gl_FragColor = vec4(c, 1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---- 浮岛 ----
  const tex = groundTextures(), NA = 128, NR = 34, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) { const a = j / NA * PI * 2, t = i / NR, r = islandR(a) * t, x = Math.sin(a) * r, z = Math.cos(a) * r; const h = Math.max(0, pathDist(x, z) - 2.6), edge = t > 0.96 ? -(t - 0.96) * 12 : 0, plaza = Math.hypot(x, z) < 8 ? 0 : 1; const y = plaza * Math.min(1, h * 0.35) * (Math.sin(x * 0.7 + 1) * Math.cos(z * 0.55) * 0.22 + 0.16) + edge; pos.push(x, y, z); uv.push(x / 52 + 0.5, 0.5 - z / 52); }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
  const gm = new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bump, bumpScale: 3, roughness: 0.92, emissiveMap: tex.glow, emissive: '#ffbf62', emissiveIntensity: 1.2 });
  const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; world.add(ground);
  // 岩壁
  const cl = [], cc = [], ci = [], NL = 9, col = new THREE.Color();
  for (let i = 0; i <= NL; i++) for (let j = 0; j <= NA; j++) { const jj = j % NA, a = jj / NA * PI * 2, t = i / NL, n = hash(jj * 3.1 + i * 57.7); const r = islandR(a) * (1 - Math.pow(t, 1.5) * 0.82) + (i ? (n - 0.5) * 1.9 : 0) + (i === 1 ? 0.5 : 0); const y = -0.48 - Math.pow(t, 0.95) * (15 + 5 * Math.sin(a * 3) + 3 * hash(jj >> 2)) + (i ? (n - 0.5) * 0.9 : 0);
    cl.push(Math.sin(a) * r, y, Math.cos(a) * r); col.set(i < 1 ? '#5f9058' : i < 2 ? '#6d6a78' : ['#7a6788', '#665680', '#8a7090'][(jj + i) % 3]).lerp(new THREE.Color('#2a2358'), Math.min(0.85, t * 1.1)); cc.push(col.r, col.g, col.b); }
  for (let i = 0; i < NL; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; ci.push(a, b, a + 1, b, b + 1, a + 1); }
  let cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cl, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); cg.setIndex(ci); cg = cg.toNonIndexed(); cg.computeVertexNormals(); cg.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(cg.attributes.position.count * 3), 3));
  world.add(new THREE.Mesh(cg, surfMat({ rim: 0.5, rimColor: '#c78bd8', side: THREE.DoubleSide })));

  // ---- 静态道具 ----
  const k = new Kit(), ST = '#c9bfd6', ST2 = '#6a5f8c', GOLD = '#e9b04c', gate = Math.PI;
  const column = (x, z, h, broken) => k.at([x, 0, z], R(0, 6), 1, q => {
    q.add(box(1.15, 0.3, 1.15), ST, { p: [0, 0.15, 0], c2: ST2 }); q.add(cyl(0.48, 0.54, 0.2, 12), ST, { p: [0, 0.4, 0], c2: ST2 });
    q.add(cyl(0.36, 0.43, h, 10), ST, { p: [0, 0.5 + h / 2, 0], c2: ST2, flat: true, warp: broken ? v => { if (v.y > h) v.y -= hash(v.x * 9) * 0.8 + v.x * 0.5; } : null });
    if (!broken) { q.add(cyl(0.58, 0.38, 0.28, 12), ST, { p: [0, 0.62 + h, 0] }); q.add(box(1.1, 0.2, 1.1), ST, { p: [0, 0.86 + h, 0], c2: '#9a8fb4' }); q.add(tor(0.41, 0.045, 20), GOLD, { p: [0, 0.5 + h, 0], r: [PI / 2, 0, 0], m: 1 }); q.add(tor(0.44, 0.045, 20), GOLD, { p: [0, 0.62, 0], r: [PI / 2, 0, 0], m: 1 });
      q.add(oct(0.26), '#7fd8ff', { p: [0, 1.5 + h, 0], s: [0.8, 1.7, 0.8], e: 1.3, flat: true }); }
    else { q.add(cyl(0.36, 0.36, 1.2, 10), ST, { p: [1.1, 0.34, 0.5], r: [PI / 2, 0, 0.9], c2: ST2, flat: true }); q.add(rock(0.35, 1), ST2, { p: [0.8, 0.15, -0.6], flat: true }); }
  });
  for (const [x, z, h, b] of [[-5.9, -6.9, 3], [5.9, -6.9, 3], [-6.1, 6.9, 1.9, 1], [6.1, 6.9, 2.4], [-3.6, -13.2, 2.4, 1], [3.6, -13.2, 2.8], [-9.6, -3.8, 2.2], [9.6, -3.8, 1.5, 1], [-3.8, 12.6, 2.2], [3.8, 12.6, 1.4, 1]]) column(x, z, h, b);
  // 战旗：沿四条路悬挂，随风摆动
  for (const g of GATES) for (const s of [-1, 1]) { const t = g.len > 14 ? 10.9 : 8.9, x = g.dx * t - g.dz * 2.75 * s, z = g.dz * t + g.dx * 2.75 * s, c = ['#3f6fe0', '#d8506c', '#8a4be0', '#2f9a72'][g.id];
    k.at([x, 0, z], 0, 1, q => { q.add(cyl(0.055, 0.075, 4.1, 8), '#6b4a3a', { p: [0, 2.05, 0] }); q.add(cone(0.12, 0.42, 6), GOLD, { p: [0, 4.3, 0], m: 1 }); q.add(cyl(0.04, 0.04, 1.35, 6), GOLD, { p: [0.55, 3.8, 0], r: [0, 0, PI / 2], m: 1 });
      const cloth = (w, h, col2, c2, dz, o) => q.add(new THREE.BoxGeometry(w, h, 0.03, 6, 10, 1), col2, { p: [0.62, 3.78 - h / 2, dz], c2, w: (v, t2) => t2 * 0.9, crease: 1.3, warp: v => { const dn = Math.max(0, (3.78 - v.y) / h); if (dn > 0.86) v.y += Math.abs(v.x - 0.62) / w * 0.75; }, ...o });
      cloth(1.0, 2.0, c, '#1f1546', 0); cloth(0.82, 1.78, c, c, 0.03, { ao: 1 }); q.add(tor(0.2, 0.035, 20), '#ffe3a0', { p: [0.62, 3.1, 0.075], m: 0.6, w: 0.25 }); q.add(oct(0.11), '#ffe3a0', { p: [0.62, 3.1, 0.08], s: [0.8, 1.6, 0.4], e: 0.8, flat: true, w: 0.25 }); }); }
  // 断墙与哥特拱窗
  const wall = (x, z, ry, s = 1) => k.at([x, 0, z], ry, s, q => {
    for (const d of [-1, 1]) q.add(box(0.55, 3.4, 0.7), ST, { p: [d * 1.35, 1.7, 0], c2: ST2 });
    const o = [[-1.7, 3.2], [1.7, 3.2], [1.5, 4], [0.9, 4.6], [0.5, 4.3], [0, 4.9], [-0.7, 4.5], [-1.2, 4.7], [-1.7, 3.9]], arc = [[-1.08, 3.21]]; for (let i = 0; i <= 8; i++) { const t = i / 8 * 2 - 1; arc.push([t * 1.08, 3.21 + (1 - Math.pow(Math.abs(t), 1.6)) * 1.0]); }
    q.add(ext(o, 0.55, 0.04, [arc]), ST, { c2: '#9a8fb4', flat: true }); q.add(box(3.6, 0.35, 1), ST2, { p: [0, 0.17, 0] }); q.add(cyl(0.07, 0.07, 3.6, 6), GOLD, { p: [0, 1.9, 0], m: 0.9 }); q.add(cyl(0.05, 0.05, 2.2, 6), GOLD, { p: [0, 2.2, 0], r: [0, 0, PI / 2], m: 0.9 });
    for (let i = 0; i < 4; i++) q.add(box(0.5, 0.35, 0.5), ST2, { p: [R(-2.4, 2.4), 0.15, R(0.6, 1.4)], r: [R(), R(0, 3), R()], flat: true }); });
  wall(-9.3, -13.5, 0.55); wall(9.6, -13, -0.6, 0.95); wall(-10, 10.2, 2.4, 0.8);
  // 树：玉兰粉与金叶
  const tree = (x, z, s, pal) => k.at([x, 0, z], R(0, 6), s, q => {
    q.add(tube([[0, -0.2, 0], [0.1, 0.8, 0.05], [-0.08, 1.6, 0], [0.05, 2.4, 0.1]], t => 0.26 * (1 - t * 0.62), 10, 7), '#7a5560', { c2: '#40304c' });
    for (const [a, l] of [[0.5, 1], [2.6, 0.9], [4.4, 1.1]]) q.add(tube([[0, 1.35, 0], [Math.sin(a) * 0.5 * l, 1.9, Math.cos(a) * 0.5 * l], [Math.sin(a) * 1.0 * l, 2.4, Math.cos(a) * l]], t => 0.12 * (1 - t * 0.6), 6, 6), '#7a5560');
    for (const [px, py, pz, r] of [[0, 3.1, 0, 1.05], [0.75, 2.7, 0.45, 0.78], [-0.75, 2.75, 0.35, 0.8], [0.1, 2.6, -0.85, 0.8], [-0.2, 2.5, 0.95, 0.66], [0.65, 3.35, -0.35, 0.62], [-0.55, 3.45, -0.25, 0.6]]) q.add(rock(r, 2, R(0, 99)), pal[0], { p: [px, py, pz], s: [1, 0.82, 1], c2: pal[1], crease: 2, w: 0.25 }); });
  const pink = ['#ff9fc4', '#8a3f8c'], gold = ['#ffc862', '#b5503f'], teal = ['#6fd0a8', '#1f5a68'];
  for (const [x, z, s, p] of [[-8.6, -9.4, 1.15, pink], [8.9, -8.6, 1.2, gold], [-11.6, -9.2, 0.85, teal], [11.8, -9.4, 0.8, pink], [-9.4, 5.4, 1.1, gold], [9.8, 5.6, 1.15, pink], [10.6, 10.2, 0.85, teal], [-7.4, 13, 0.95, teal], [7.6, 13.2, 1.05, gold], [-5.7, -18.3, 1.05, gold], [5.9, -18, 1, teal], [-4.6, 17.2, 0.8, pink], [5.2, 17.4, 0.75, pink], [-12, 5.6, 0.75, pink]]) tree(x, z, s, p);
  // 灌木、岩石、水晶
  const free = (x, z, m = 1) => pathDist(x, z) > 2.3 + m && Math.hypot(x, z) > 8 && Math.hypot(x, z) < islandR(Math.atan2(x, z)) - 1;
  for (let i = 0; i < 260; i++) { const x = R(-15, 15), z = R(-22, 20), s = R(0.5, 1); if (!free(x, z, -0.1)) continue; const t = i % 5;
    if (t < 2) k.add(rock(0.42 * s, 1, i), ['#8d82a6', '#7b7397'][t], { p: [x, 0.1, z], c2: '#453c68', flat: true, s: [1.2, 0.8, 1] });
    else if (t < 4) { for (let j = 0; j < 3; j++) k.add(rock(0.36 * s, 1, i + j), ['#5fae6a', '#4a9a78', '#86b85c'][j], { p: [x + R(-0.35, 0.35), 0.22 * s, z + R(-0.35, 0.35)], c2: '#1f4f58', crease: 2 }); if (i % 3 === 0) for (let j = 0; j < 5; j++) k.add(sph(0.07, 6, 5), ['#ffb3d9', '#fff1a8'][i % 2], { p: [x + R(-0.4, 0.4), 0.5 * s, z + R(-0.4, 0.4)], e: 0.35 }); }
    else if (i % 10 === 4) for (let j = 0; j < 4; j++) k.add(oct(0.22 * s), j % 2 ? '#8fb4ff' : '#c39bff', { p: [x + R(-0.3, 0.3), 0.35, z + R(-0.3, 0.3)], r: [R(-0.5, 0.5), R(0, 3), R(-0.5, 0.5)], s: [0.7, 2.4 * R(0.6, 1), 0.7], e: 0.75, flat: true, c2: '#5a3fb8' }); }
  // 火盆灯柱
  const lamps = []; for (const g of GATES) for (const s of [-1, 1]) for (const t of [8.2, g.len - 3.2]) { const x = g.dx * t - g.dz * 2.35 * s, z = g.dz * t + g.dx * 2.35 * s; lamps.push([x, z]); k.at([x, 0, z], 0, 1, q => { q.add(cyl(0.2, 0.3, 0.25, 8), ST2, { p: [0, 0.12, 0] }); q.add(cyl(0.07, 0.1, 1.25, 8), '#4a4060', { p: [0, 0.8, 0], m: 0.5 }); q.add(lathe([[0.05, 1.35], [0.2, 1.42], [0.32, 1.65], [0.28, 1.65], [0.05, 1.5]], 10), GOLD, { m: 1 }); q.add(sph(0.2, 10, 8), '#ffb347', { p: [0, 1.72, 0], s: [1, 0.7, 1], e: 2.4 }); }); }
  const props = new THREE.Mesh(k.build(), surfMat({ rim: 0.55, rimColor: '#ffd2b0' })); props.castShadow = props.receiveShadow = true; world.add(props);

  // 草丛（实例化）
  const gk = new Kit(); for (let i = 0; i < 5; i++) gk.add(ext([[-0.045, 0], [0.045, 0], [0.02, 0.3], [0, 0.46]], 0.005, 0), '#b8d878', { p: [Math.sin(i * 2.4) * 0.12, 0, Math.cos(i * 2.4) * 0.12], r: [Math.cos(i) * 0.3, i * 1.3, Math.sin(i * 2) * 0.35], c2: '#2f7862', w: (v, t) => (1 - t) * 1.2 });
  const spots = []; for (let i = 0; i < 6000 && spots.length < 1300; i++) { const x = R(-16, 16), z = R(-23, 21); if (free(x, z, -0.45)) spots.push([x, z]); }
  const grass = new THREE.InstancedMesh(gk.build(), surfMat({ side: THREE.DoubleSide, rim: 0.2 }), spots.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  spots.forEach(([x, z], i) => { const s = R(0.7, 1.4); M.compose(new THREE.Vector3(x, 0.05, z), Q.setFromAxisAngle(UP, R(0, 6)), new THREE.Vector3(s, s, s)); grass.setMatrixAt(i, M); grass.setColorAt(i, col.setHSL(0.28 + R(-0.08, 0.12), 0.4, 0.75 + R(-0.12, 0.2))); }); grass.receiveShadow = true; world.add(grass);

  // ---- 传送门 ----
  const portals = GATES.map((g, gi) => {
    const p = new THREE.Group(), q = new Kit(), D = '#4c4168', D2 = '#1f1a3a';
    for (const s of [-1, 1]) {
      q.add(box(1.0, 0.5, 1.2), D, { p: [s * 1.75, 0.25, 0], c2: D2 }); q.add(tube([[s * 1.75, 0.4, 0], [s * 1.8, 1.8, 0], [s * 1.55, 2.9, 0], [s * 0.85, 3.8, 0], [0, 4.45, 0]], t => 0.42 - t * 0.14, 14, 5), D, { c2: D2, flat: true });
      for (let i = 0; i < 4; i++) q.add(cone(0.15, 0.85 - i * 0.1, 5), '#6a5a8c', { p: [s * (2.1 - i * 0.28 - (i > 2 ? 0.2 : 0)), 1.5 + i * 0.85, 0], r: [0, 0, -s * (1.15 - i * 0.2)], c2: D, flat: true });
      q.add(oct(0.17), '#b46bff', { p: [s * 1.8, 1.7, 0.42], s: [0.8, 1.7, 0.6], e: 2, flat: true }); q.add(oct(0.13), '#b46bff', { p: [s * 1.3, 3.2, 0.36], s: [0.8, 1.5, 0.6], e: 2, flat: true });
    }
    q.add(sph(0.42, 14, 10), '#d8cbb8', { p: [0, 4.5, 0.12], s: [0.9, 1, 0.9], c2: '#7a6a80' }); for (const s of [-1, 1]) { q.add(sph(0.1, 8, 6), '#c77bff', { p: [s * 0.15, 4.5, 0.46], e: 2.6 }); q.add(tube([[s * 0.3, 4.7, 0], [s * 0.75, 4.9, 0], [s * 0.95, 5.4, 0.05]], t => 0.13 * (1 - t * 0.9), 10, 6), '#d8cbb8', { c2: '#7a6a80' }); }
    q.add(cyl(2.5, 2.7, 0.18, 8), D, { p: [0, 0.03, 0], c2: D2, flat: true });
    const m = new THREE.Mesh(q.build(), surfMat({ rim: 0.8, rimColor: '#b98cff' })); m.castShadow = true; p.add(m);
    const sh = new THREE.Shape([[-1.6, 0.1], [1.6, 0.1], [1.62, 1.8], [1.4, 2.85], [0.8, 3.65], [0, 4.2], [-0.8, 3.65], [-1.4, 2.85], [-1.62, 1.8]].map(a => new THREE.Vector2(...a)));
    const u = { uT: TIME, uOn: { value: 0.25 } }, v = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 v; uniform float uT, uOn; ${NOISE} void main(){ vec2 p = v - vec2(0., 1.9); float r = length(p * vec2(1.15, .85)), a = atan(p.y, p.x); float w1 = a + r * 1.7 - uT * .9, w2 = a - r * 1.1 + uT * .7; float s = fbm(vec2(cos(w1), sin(w1)) * 1.9 + r * 2. - uT * .3); float s2 = fbm(vec2(cos(w2), sin(w2)) * 3.4 + r * 3.);
        vec3 c = mix(vec3(.05, .01, .14), vec3(.42, .10, .95), smoothstep(.25, .7, s)); c += vec3(.25, 1., .75) * pow(s2, 3.) * 2.2 * uOn; c += vec3(.75, .45, 1.) * smoothstep(1.1, 0., r) * (.25 + uOn * .9); gl_FragColor = vec4(c * (.45 + uOn * 1.1), .94); }` })); p.add(v);
    p.position.set(g.x + g.dx * 0.9, 0, g.z + g.dz * 0.9); p.rotation.y = Math.atan2(-g.dx, -g.dz); if (gi === 1) p.rotation.y += 0.62; if (gi === 3) p.rotation.y -= 0.62; if (gi === 2) p.rotation.y = 0; p.scale.setScalar(gi === 2 ? 0.8 : 1); world.add(p);
    return { on: 0, set: x => { u.uOn.value = x; } };
  });

  // ---- 远处漂浮小岛 ----
  const fk = [];
  for (const [x, y, z, s] of [[-25, -10, -22, 1.5], [24, -13, -26, 1.9], [-23, -16, 14, 1.4], [24, -12, 16, 1.2], [-15, -14, 34, 1], [13, -17, 38, 1.4], [2, -14, -42, 2]]) {
    const q = new Kit(); q.add(rock(2.4, 2, x), '#7a6788', { s: [1, 1.5, 1], p: [0, -2.6, 0], c2: '#2a2358', flat: true, warp: v => { if (v.y > -0.6) v.y = -0.6; const t = Math.max(0, -v.y / 6); v.x *= 1.15 - t * 0.7; v.z *= 1.15 - t * 0.7; } }); q.add(cyl(2.55, 2.2, 0.5, 11), '#3f7d62', { p: [0, -0.55, 0], c2: '#234a58', flat: true });
    q.add(cyl(0.12, 0.2, 1.3, 6), '#7a5560', { p: [0.6, 0.3, 0] }); for (const [a, b, c, r] of [[0.6, 1.4, 0, 0.9], [1.1, 1.1, 0.4, 0.6], [0.1, 1.15, 0.3, 0.65]]) q.add(rock(r, 1, a), x > 0 ? '#ffc862' : '#ff9fc4', { p: [a, b, c], c2: '#8a3f6c', crease: 2 }); q.add(cyl(0.22, 0.26, 1.6, 8), ST, { p: [-1.1, 0.4, 0.4], c2: ST2, flat: true });
    const m = new THREE.Mesh(q.build(), surfMat({ rim: 0.7, rimColor: '#e0a0ff' })); m.position.set(x, y, z); m.scale.setScalar(s); world.add(m); fk.push([m, y, x]);
  }
  // 云雾片：遮在岛缘下方，做出高度感
  const fogM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: TIME }, vertexShader: 'varying vec2 v; varying float s; void main(){ v = uv; s = instanceMatrix[3].x; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 v; varying float s; uniform float uT; ${NOISE} void main(){ float d = length(v - .5) * 2.; float f = fbm(v * 3.2 + s + uT * .04); float a = smoothstep(1., .25, d + (f - .5) * .9) * .55; gl_FragColor = vec4(mix(vec3(.30, .24, .55), vec3(.95, .62, .62), f * f * 1.6), a); }` });
  const fog = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), fogM, 26); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2, r = islandR(a) + R(2, 9), s = R(12, 20); M.compose(new THREE.Vector3(Math.sin(a) * r, R(-15, -7), Math.cos(a) * r), Q.setFromEuler(new THREE.Euler(-PI / 2, 0, 0)), new THREE.Vector3(s, s * 0.7, 1)); fog.setMatrixAt(i, M); } fog.frustumCulled = false; world.add(fog);

  // 环绕女神的符文水晶
  const ck = new Kit(); ck.add(oct(0.2), '#8fe4ff', { s: [0.75, 1.9, 0.75], e: 1.4, flat: true }); const cr = new THREE.InstancedMesh(ck.build(), surfMat(), 8); cr.frustumCulled = false; world.add(cr);
  const orbit = t => { for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + t * 0.25; M.compose(new THREE.Vector3(Math.sin(a) * 3.15, 2.1 + Math.sin(t * 1.3 + i * 1.7) * 0.28, Math.cos(a) * 3.15), Q.setFromAxisAngle(UP, t + i), new THREE.Vector3(1, 1, 1)); cr.setMatrixAt(i, M); } cr.instanceMatrix.needsUpdate = true; };
  return { sky, ground, portals, lamps, update(t, dark) { orbit(t); sky.material.uniforms.uDark.value = dark; gm.emissiveIntensity = 1.0 + Math.sin(t * 1.4) * 0.35; for (const [m, y, x] of fk) { m.position.y = y + Math.sin(t * 0.4 + x) * 0.5; m.rotation.y = t * 0.02 + x; } } };
}

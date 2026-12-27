// 渲染层：读取 Sim 状态，消费事件播放动画/特效
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { TIME } from './kit.js';
import { makeWorld } from './world.js';
import { makeGoddess } from './goddess.js';
import { Unit, SCALE } from './units.js';
import { Fx } from './fx.js';
import { CLASSES, ENEMIES, GATES } from '../config.js';

const lerp = (a, b, t) => a + (b - a) * t, V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export class View {
  constructor(el, sim) {
    this.el = el; this.sim = sim; this.units = new Map(); this.corpses = []; this.texts = []; this.bubbles = new Map(); this.shake = 0; this.dark = 0; this.zoom = 1; this.yaw = 0; this.hurt = 0; this.fallen = 0; this.scale = 1; this.stop = 0; this.slow = 0; this.focus = null; this.fw = 0; this.kick = 0; this.nums = new Map(); 
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.92; el.prepend(r.domElement);
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#2c2258', 84, 170);
    this.cam = new THREE.PerspectiveCamera(30, 1, 1, 200);
    // 暖金主光 + 冷紫环境光
    s.add(new THREE.HemisphereLight('#a9b2ff', '#3a2850', 0.85));
    const sun = this.sun = new THREE.DirectionalLight('#ffc48a', 3.9); sun.position.set(-17, 27, -9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 5, far: 70 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; s.add(sun);
    const fill = new THREE.DirectionalLight('#8fa0ff', 0.6); fill.position.set(12, 14, 20); s.add(fill);
    this.glow = new THREE.PointLight('#ffb65a', 11, 15, 1.3); this.glow.position.set(0, 6.2, 5); s.add(this.glow);
    // 环境反射（给金属甲胄）
    const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene(), eg = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 c = mix(vec3(.28,.2,.42), vec3(.55,.62,1.), smoothstep(-.4,.7,p.y)); c += vec3(3.2,2.,1.) * pow(max(0., dot(p, normalize(vec3(-.6,.6,-.3)))), 10.); c += vec3(1.,.9,1.2) * smoothstep(.1,0.,abs(p.y-.35)) * .7; gl_FragColor = vec4(c, 1.); }' })); es.add(eg); s.environment = pm.fromScene(es, 0.02).texture; s.environmentIntensity = 0.45; pm.dispose();

    this.world = makeWorld(s); this.goddess = makeGoddess(); s.add(this.goddess); this.fx = new Fx(s);
    // 女神护盾
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 40, 24, 0, 6.2832, 0, 1.75), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: TIME, a: { value: 0 }, c: { value: new THREE.Color('#ffd27a') } }, vertexShader: 'varying vec3 n, e, p; void main(){ p = position; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 n, e, p; uniform float uT, a; uniform vec3 c; void main(){ float f = pow(1. - abs(dot(n, e)), 2.5); vec2 h = vec2(atan(p.x, p.z) * 5., p.y * 3.); float g = smoothstep(.42, .5, max(abs(fract(h.x) - .5), abs(fract(h.y + floor(h.x) * .5) - .5))); gl_FragColor = vec4(c * (f * 1.1 + g * .22 * (.6 + .4 * sin(uT * 3. + p.y * 3.))) * a, 1.); }' })); this.dome.scale.y = 1.55; s.add(this.dome);
    // 单位脚下：职业光环（实例化）
    this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.62, 0.78, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false }), 40); this.rings.frustumCulled = false; this.rings.setColorAt(0, new THREE.Color()); s.add(this.rings);

    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(r, rt); this.comp.addPass(new RenderPass(s, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.45, 1.15); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass());
    this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uHurt: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D tDiffuse; uniform float uHurt; void main(){ vec3 c = texture2D(tDiffuse, v).rgb; float l = dot(c, vec3(.3, .59, .11)); c = max(vec3(0.), (c - .035) / .965); l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.2); c = mix(c, c * c * (3. - 2. * c), .55); c += vec3(.014, .002, .035) * (1. - l); float d = length((v - .5) * vec2(1.05, 1.)); c *= 1. - smoothstep(.36, .86, d) * .5; c = mix(c, vec3(.75, .05, .12), smoothstep(.3, .75, d) * uHurt * .6); gl_FragColor = vec4(c, 1.); }' }); this.comp.addPass(this.grade);
    this.cv = document.createElement('canvas'); this.cv.className = 'overlay'; el.querySelector('canvas').after(this.cv); this.g2 = this.cv.getContext('2d');
    new ResizeObserver(() => this.resize()).observe(el); this.resize();
    // 拖动旋转 / 滚轮缩放
    let drag = null; r.domElement.addEventListener('pointerdown', e => { drag = [e.clientX, this.yaw]; }); addEventListener('pointermove', e => { if (drag) this.yaw = Math.max(-0.7, Math.min(0.7, drag[1] - (e.clientX - drag[0]) * 0.004)); }); addEventListener('pointerup', () => { drag = null; }); el.addEventListener('wheel', e => { if (e.target.closest('.hud')) return; this.zoom = Math.max(0.5, Math.min(1.25, this.zoom * (1 + Math.sign(e.deltaY) * 0.06))); }, { passive: true });
  }
  resize() {
    const w = this.w = Math.max(2, this.el.clientWidth), h = this.h = Math.max(2, this.el.clientHeight), dpr = Math.min(devicePixelRatio, 2) * this.scale; this.r.setPixelRatio(dpr); this.r.setSize(w, h); this.comp.setPixelRatio(dpr); this.comp.setSize(w, h); this.bloom.setSize(w * dpr / 2, h * dpr / 2);
    const od = Math.min(devicePixelRatio, 2); this.cv.width = w * od; this.cv.height = h * od; this.od = od; this.cam.aspect = w / h; this.world.sky.material.uniforms.uA.value = w / h; this.fx.mat.uniforms.uH.value = h * dpr / 2; this.fitCamera();
  }
  fitCamera() { // 竖屏按宽度取景，横屏按高度取景
    const a = this.cam.aspect, half = Math.tan(this.cam.fov * Math.PI / 360); this.dist = Math.max(12 / (half * a), 21 / half); this.look = V3(0, 0, a < 0.8 ? 0.6 : 1.5); this.pitch = a < 0.8 ? 0.93 : 0.86; }

  // 顿帧 / 慢动作：返回本帧时间倍率
  timeScale(raw) { if (this.stop > 0) { this.stop -= raw; return 0.04; } if (this.slow > 0) { this.slow -= raw; return 0.28; } return 1; }
  lookAtFight(x, z, zoom, t) { this.focus = { x, z, zoom, t }; }

  // ---------- 事件 → 表现 ----------
  handle(e) {
    const fx = this.fx, U = id => this.units.get(id);
    switch (e.t) {
      case 'reset': for (const u of this.units.values()) u.dispose(); this.units.clear(); this.texts = []; this.bubbles.clear(); this.boss = null; break;
      case 'join': { const h = e.h, u = this.add(h, h.cls, true); u.play('Cheer', { once: true, speed: 1.2 }); fx.beam(h.x, h.z, 0.9, 9, CLASSES[h.cls].color, 1.1); fx.quad(1, h.x, h.z, 1.7, CLASSES[h.cls].color, 1.3); fx.rise(h.x, h.z, 0.7, CLASSES[h.cls].color, 14, 3); break; }
      case 'leave': U(e.id)?.dispose(); this.units.delete(e.id); break;
      case 'spawn': { const o = e.e, u = this.add(o, o.type, false); if (u.mixer) u.play(o.type === 'boss' ? 'Taunt' : 'Spawn_Ground_Skeletons', { once: true, speed: o.type === 'boss' ? 1 : 1.7, fade: 0 }); fx.burst(o.x, 0.6, o.z, ['#a04bff', '#5dffb0'], 8, 2, 0.35, 0.6, -1); break; }
      case 'boss': this.boss = e.e; this.shake = 0.7; this.lookAtFight(e.e.x * 0.9, e.e.z * 0.9 - 2, 0.6, 2.8); fx.beam(e.e.x, e.e.z, 2.6, 16, '#ff3b4a', 2); fx.quad(0, e.e.x, e.e.z, 8, '#ff4a4a', 1.2); break;
      case 'attack': { const u = U(e.h.id); if (!u) break; u.play({ paladin: Math.random() < 0.5 ? '1H_Melee_Attack_Chop' : '1H_Melee_Attack_Slice_Diagonal', mage: 'Spellcast_Shoot', ranger: '2H_Ranged_Shoot', priest: e.heal ? 'Spellcast_Raise' : 'Spellcast_Shoot' }[e.h.cls], { once: true, speed: { paladin: 1.7, mage: 1.3, ranger: 1.5, priest: 1.8 }[e.h.cls], fade: 0.08 }); break; }
      case 'eattack': { const u = U(e.e.id); if (!u) break; u.lunge = 1; u.play({ minion: '1H_Melee_Attack_Chop', warrior: '1H_Melee_Attack_Slice_Diagonal', rogue: 'Dualwield_Melee_Attack_Slice', necro: 'Spellcast_Shoot', boss: '2H_Melee_Attack_Chop' }[e.e.type], { once: true, speed: 1.35, fade: 0.08 }); break; }
      case 'slash': { const u = U(e.h.id), f = u ? u.root.rotation.y : 0; fx.quad(2, e.h.x, e.h.z, 2.7, '#ffd890', 0.24, 1.35, f - Math.PI / 2); } fx.burst(e.x, 1, e.z, ['#ffe9b0', '#ffffff'], 6, 3.4, 0.17, 0.3); break;
      case 'impact': { const y = e.g ? 3.4 : e.fly ? 2.3 : 1.1; if (e.kind === 'arcane') { fx.quad(0, e.x, e.z, 2.2, '#a65bff', 0.45); fx.quad(4, e.x, e.z, 1.7, '#d59bff', 0.3, 0.6); fx.burst(e.x, y, e.z, ['#b36bff', '#ff9bf0', '#8fb0ff'], 18, 4.4, 0.34, 0.55); } else if (e.kind === 'arrow') fx.burst(e.x, y, e.z, ['#8dffb8', '#ffffff'], 6, 3, 0.2, 0.3); else if (e.kind === 'holy') fx.burst(e.x, y, e.z, ['#ffd76a', '#fff6d0'], 9, 2.6, 0.26, 0.45, -1); else fx.burst(e.x, y, e.z, ['#7dff5a', '#3a8f4a'], 9, 2.4, 0.3, 0.45); break; }
      case 'detonate': fx.quad(4, e.x, e.z, 1.6, '#ffe27a', 0.35, 1.1); fx.burst(e.x, 1.3, e.z, ['#ffe27a', '#c58bff'], 14, 5.5, 0.26, 0.4); break;
      case 'dmg': {
        const u = e.id && U(e.id); if (u) { u.flash = 1; u.punch = Math.min(1.3, (u.punch || 0) + (e.kind === 'crit' ? 1 : 0.55)); }
        if (e.kind === 'immune') { if (this.texts.length < 20 && Math.random() < 0.25) this.texts.push({ x: e.x, y: 2.6, z: e.z, s: '免疫', kind: 'immune', t: 0 }); break; }
        // 同一目标短时间内的伤害合并成一个数字，越滚越大
        const q = this.nums.get(e.id); if (q && q.t < 0.3) { q.n += e.n; q.s = String(Math.round(q.n)); q.t = Math.min(q.t, 0.06); if (e.kind === 'crit') q.kind = 'crit'; }
        else if (this.texts.length < 34) { const n = { x: e.x + (Math.random() - 0.5) * 0.5, y: e.big ? 6 : 2.5, z: e.z, n: e.n, s: String(Math.max(1, Math.round(e.n))), kind: e.kind, t: 0, big: e.big }; this.texts.push(n); this.nums.set(e.id, n); } break; }
      case 'die': { const o = e.e, u = U(o.id); if (!u) break; this.units.delete(o.id); this.nums.delete(o.id); fx.burst(o.x, 0.9, o.z, ['#9affd0', '#7a5bff'], o.type === 'boss' ? 90 : 8, o.type === 'boss' ? 8 : 2.2, o.type === 'boss' ? 0.6 : 0.3, 0.9, -1.5); if (u.mixer) { u.lock = 0; u.play(Math.random() < 0.5 ? 'Death_A' : 'Death_C_Skeletons', { once: true, speed: 1.3 }); } { const s = o.type === 'boss' ? 0 : e.ult ? 0.75 : 0.45; this.corpses.push({ u, t: 0, dur: o.type === 'boss' ? 3.4 : 1.7, vx: e.kx * s, vz: e.kz * s, vy: s * (e.ult ? 9 : 4.5) * (0.7 + Math.random() * 0.6), spin: e.ult ? (Math.random() - 0.5) * 9 : 0 }); } if (o.type === 'boss') { this.boss = null; this.shake = 1; this.slow = 1.3; this.lookAtFight(o.x, o.z, 0.5, 2.6); fx.quad(0, o.x, o.z, 11, '#ffcf6a', 1.3); fx.beam(o.x, o.z, 2.4, 18, '#ffe08a', 1.8); } break; }
      case 'allyHit': { const u = U(e.id); if (u) { u.flash = Math.max(u.flash, 0.5); } break; }
      case 'fall': { const u = U(e.h.id); u.lock = 0; u.play('Death_A', { once: true, speed: 1.2 }); u.deadT = 0; break; }
      case 'revive': { const u = U(e.h.id); if (!u) break; u.lock = 0; u.mat.userData.fade.value = 0; u.deadT = null; u.root.position.set(e.h.x, 0, e.h.z); u.play('Cheer', { once: true, speed: 1.4 }); fx.beam(e.h.x, e.h.z, 0.9, 10, '#ffe08a', 1.1); fx.rise(e.h.x, e.h.z, 0.7, '#ffe9a0', 16, 3.4); break; }
      case 'heal': if (!e.g) { fx.rise(e.x, e.z, 0.45, '#a8ffb0', 4, 2, 0.24); if (this.texts.length < 40 && e.amt > 12) this.texts.push({ x: e.x, y: 2.8, z: e.z, s: '+' + e.amt, kind: 'heal', t: 0 }); } else fx.rise(0, 0, 2.2, '#ffe9a0', 6, 4, 0.3); break;
      case 'goddessHit': this.hurt = Math.min(1, this.hurt + e.amt / 90); break;
      case 'ult': { const h = e.h, u = U(h.id), c = CLASSES[h.cls]; u.lock = 0; u.punch = -1.1; u.play({ paladin: 'Block_Attack', mage: 'Spellcast_Long', ranger: '2H_Ranged_Shoot', priest: 'Spellcast_Raise' }[h.cls], { once: true, speed: 1.2 }); fx.quad(1, h.x, h.z, 2.4, c.color, 1.5); this.texts.push({ x: h.x, y: 3.6, z: h.z, s: c.skill + '!', kind: 'ult', color: c.color, t: 0 });
        if (h.cls === 'paladin') { fx.quad(0, h.x, h.z, 6, '#ffd97a', 0.8); fx.quad(4, h.x, h.z, 4, '#ffe9a8', 0.5); fx.beam(h.x, h.z, 1.3, 12, '#ffd97a', 1.2); fx.rise(h.x, h.z, 4.4, '#ffe08a', 46, 4, 0.3); this.shake = Math.max(this.shake, 0.45); this.stop = Math.max(this.stop, 0.05); this.kick = 0.6; }
        if (h.cls === 'priest') { fx.beam(h.x, h.z, 1.1, 14, '#ffc870', 1.6); fx.quad(0, h.x, h.z, 11, '#e8a860', 1.2); for (const a of this.sim.heroes.values()) if (!a.dead) { if (!(this.holyT > TIME.value)) fx.beam(a.x, a.z, 0.5, 6, '#b88a4a', 1.1); fx.rise(a.x, a.z, 0.6, '#9aff9a', 6, 3); } this.holyT = TIME.value + 1.2; } break; }
      case 'meteor': fx.meteor(e.x, e.z); break;
      case 'meteorHit': this.shake = Math.max(this.shake, 0.65); this.stop = Math.max(this.stop, 0.07); this.kick = 1; fx.quad(5, e.x, e.z, 3, '#8a3cff', 5, 0.1); fx.quad(0, e.x, e.z, 5, '#c36bff', 0.7); fx.quad(4, e.x, e.z, 5, '#ffb27a', 0.6, 0.4); fx.beam(e.x, e.z, 1.9, 9, '#b86bff', 0.8); fx.burst(e.x, 0.8, e.z, ['#ffa45a', '#c36bff', '#ff7be0'], 80, 8.5, 0.55, 0.95, 7); break;
      case 'volley': fx.volley(e.x, e.z); break;
      case 'nova': this.shake = Math.max(this.shake, 0.35); fx.quad(1, 0, 0, 7.4, '#ffd97a', 1.8); fx.beam(0, 0, 2.6, 22, '#fff0b8', 2); this.fx.timers.push((t => dt => { t += dt; if (t > 0.45) { fx.quad(0, 0, 0, 21, '#ffe09a', 1.4); for (let i = 0; i < 150; i++) { const a = Math.random() * 6.28; fx.p(Math.cos(a) * 2, 0.8, Math.sin(a) * 2, Math.cos(a) * 26, 2 + Math.random() * 4, Math.sin(a) * 26, i % 2 ? '#ffe9a8' : '#ffb95a', 0.45, 1.3); } return true; } })(0)); break;
      case 'summon': fx.quad(1, e.e.x, e.e.z, 1.8, '#7dff5a', 1.2); U(e.e.id)?.play('Spellcast_Summon', { once: true, speed: 1.6 }); break;
      case 'slam': fx.quad(3, e.x, e.z, 4.6, '#ff4a3a', 0.95, 0.16); { const u = U(e.e.id); if (u) { u.lock = 0; u.play('2H_Melee_Attack_Spin', { once: true, speed: 1.0 }); } } break;
      case 'slamHit': this.shake = Math.max(this.shake, 0.8); this.stop = Math.max(this.stop, 0.08); this.kick = 1; fx.quad(5, e.x, e.z, 4, '#ff5a2a', 5, 0.1); fx.quad(0, e.x, e.z, 6, '#ff7a4a', 0.7); fx.burst(e.x, 0.3, e.z, ['#ff8a4a', '#ffd08a'], 46, 7, 0.42, 0.8, 9); break;
      case 'doom': this.shake = 0.5; U(e.e.id)?.play('Spellcasting', { force: true }); fx.quad(1, e.e.x, e.e.z, 6, '#ff3a5a', 9); break;
      case 'doomEnd': { const u = U(e.e.id); if (u) { u.lock = 0; u.play(e.ok ? 'Hit_A' : 'Taunt', { once: true }); } if (e.ok) { this.slow = 0.7; this.lookAtFight(e.e.x, e.e.z, 0.6, 1.8); fx.quad(0, e.e.x, e.e.z, 8, '#8fe9ff', 0.9); fx.burst(e.e.x, 3, e.e.z, ['#8fe9ff', '#ffffff'], 60, 7, 0.4, 0.9); } else { this.shake = 1.2; this.hurt = 1; fx.quad(0, 0, 0, 22, '#ff2a4a', 1.5); fx.beam(0, 0, 4, 18, '#ff2a4a', 1.4); } break; }
      case 'over': if (e.won) for (let i = 0; i < 14; i++) this.fx.timers.push((t => dt => { t -= dt; if (t < 0) { const x = Math.random() * 18 - 9, z = Math.random() * 22 - 12, c = ['#ffd76a', '#ff8fb8', '#8fd8ff', '#b89bff'][i % 4]; fx.burst(x, 6 + Math.random() * 3, z, [c, '#ffffff'], 60, 7, 0.4, 1.4, 3); return true; } })(i * 0.45)); break;
    }
  }
  add(o, type, hero) { const u = new Unit(type, hero); u.ref = o; u.root.position.set(o.x, 0, o.z); u.root.rotation.y = o.face; this.scene.add(u.root); this.units.set(o.id, u); u.name = o.user; return u; }
  say(user, text) { this.bubbles.set(user, { text: text.slice(0, 14), t: 2.4 }); }

  update(dt) {
    TIME.value += dt; const t = TIME.value, sim = this.sim; this.frame = (this.frame || 0) + 1; const busy = this.units.size > 55;
    let n = 0; const M = new THREE.Matrix4(), C = new THREE.Color();
    for (const [id, u] of this.units) {
      const o = u.ref, p = u.root.position, k = Math.min(1, dt * 14); p.x = lerp(p.x, o.x, k); p.z = lerp(p.z, o.z, k); let d = o.face - u.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); u.root.rotation.y += d * Math.min(1, dt * 11);
      if (u.type === 'wraith') { p.y = 1.15 + Math.sin(u.t * 2.4) * 0.22; u.lunge = Math.max(0, (u.lunge || 0) - dt * 3); u.mesh.rotation.x = 0.25 + Math.sin((u.lunge || 0) * Math.PI) * 0.7; if ((this.frame + id) % 7 === 0) this.fx.p(p.x, 1.6, p.z, 0, 0.3, 0, '#4a8aff', 0.6, 0.8); }
      if (o.dead && u.hero) { u.deadT += dt; u.mat.userData.fade.value = Math.min(0.72, Math.max(0, u.deadT - 1) * 0.8); }
      else if (u.hero) u.play(sim.phase === 'over' ? (sim.won ? 'Cheer' : 'Idle') : o.moving ? (o.cls === 'paladin' ? 'Running_A' : 'Running_B') : sim.phase === 'wave' ? 'Idle_Combat' : 'Idle', { speed: o.moving ? 1.15 : 1 });
      else if (u.mixer && !(sim.doom && o.type === 'boss')) u.play(o.stun > 0 ? 'Idle' : o.moving ? (o.type === 'rogue' ? 'Running_A' : 'Walking_D_Skeletons') : sim.phase === 'over' ? 'Cheer' : 'Idle_Combat', { speed: o.type === 'rogue' ? 1.3 : o.type === 'warrior' ? 1 : 1.35 });
      if (o.stun > 0 && (this.frame + id) % 6 === 0) this.fx.p(p.x + Math.sin(t * 6) * 0.5, (o.type === 'boss' ? 6.4 : 2.8), p.z + Math.cos(t * 6) * 0.5, 0, 0.2, 0, '#ffe27a', 0.35, 0.5);
      if (o.mark > 0 && (this.frame + id) % 9 === 0) this.fx.p(p.x, 2.6, p.z, 0, 0.4, 0, '#b56bff', 0.45, 0.6);
      if (o.type === 'boss' && this.frame % 2 === 0) { const a = Math.random() * 6.28; this.fx.p(p.x + Math.cos(a) * 1.4, 0.4 + Math.random() * 4, p.z + Math.sin(a) * 1.4, 0, 2.2, 0, Math.random() < 0.5 ? '#ff4a3a' : '#ff9a4a', 0.55, 0.9); }
      if (u.hero && !o.dead) { const s = o.shield > 0 ? 1.5 : 1; M.makeScale(s, 1, s).setPosition(p.x, 0.09, p.z); this.rings.setMatrixAt(n, M); C.set(CLASSES[o.cls].color).multiplyScalar(o.ult >= 1 ? 1.7 + Math.sin(t * 7) * 0.5 : 0.75); this.rings.setColorAt(n++, C); if (o.ult >= 1 && (this.frame + id) % 10 === 0) this.fx.rise(p.x, p.z, 0.6, CLASSES[o.cls].color, 1, 2, 0.28); if (o.shield > 0 && (this.frame + id) % 5 === 0) this.fx.rise(p.x, p.z, 0.8, '#ffe08a', 1, 2.4, 0.26); }
      const pn = u.punch = (u.punch || 0) * Math.exp(-11 * dt), sc = SCALE[u.type]; u.root.scale.set(sc * (1 + pn * 0.13), sc * (1 - pn * 0.15), sc * (1 + pn * 0.13)); // 受击压扁、施法拉伸
      u.update(dt, busy && (this.frame + id) % 2);
    }
    this.rings.count = n; this.rings.instanceMatrix.needsUpdate = true; if (this.rings.instanceColor) this.rings.instanceColor.needsUpdate = true;
    this.corpses = this.corpses.filter(c => { c.t += dt; c.u.update(dt); const k = c.t / c.dur; c.u.mat.userData.fade.value = Math.max(0, k * 2 - 1); { const p = c.u.root.position; if (c.vy || p.y > 0) { p.x += c.vx * dt; p.z += c.vz * dt; c.vy -= 24 * dt; p.y += c.vy * dt; c.u.root.rotation.y += c.spin * dt; if (p.y <= 0 && c.vy < 0) { p.y = 0; c.vy = 0; } } } if (!c.u.mixer) { c.u.root.position.y += dt * 1.6; c.u.root.scale.multiplyScalar(1 - dt); c.u.mat.userData.fade.value = k; } if (k >= 1) c.u.dispose(); return k < 1; });
    // 环境粒子：金色萤光、火盆余烬
    if (Math.random() < dt * 26) { const a = Math.random() * 6.28, r = 3 + Math.random() * 14; this.fx.p(Math.cos(a) * r, 0.3 + Math.random() * 2, Math.sin(a) * r * 1.2, 0.4, 0.5, 0.2, Math.random() < 0.6 ? '#ffd98a' : '#9fe8ff', 0.2, 3.2); }
    if (this.frame % 3 === 0) { const l = this.world.lamps[Math.random() * this.world.lamps.length | 0]; this.fx.p(l[0], 1.8, l[1], 0, 1.7, 0, '#ff9a3a', 0.42, 0.8); }
    if (Math.random() < dt * 14) { const a = Math.random() * 6.28; this.fx.p(Math.cos(a) * 1.4, 1.4 + Math.random() * 4, Math.sin(a) * 1.4, 0, 0.6, 0, '#ffe9a8', 0.26, 1.8); }
    this.fx.projectiles(sim.projs); this.fx.update(dt);
    const lanes = sim.threat(), incoming = new Set(sim.queue.map(q => q.lane)); this.world.portals.forEach((p, i) => { p.on = lerp(p.on, incoming.has(i) ? 1 : lanes[i] > 0 ? 0.45 : 0.12, dt * 2); p.set(p.on); if (p.on > 0.6 && this.frame % 4 === 0) { const g = GATES[i], s = Math.random() * 2.4 - 1.2; this.fx.p(g.x - g.dz * s, 0.5 + Math.random() * 3, g.z + g.dx * s, -g.dx * 2.4, 0.6, -g.dz * 2.4, Math.random() < 0.6 ? '#9a4bff' : '#5dffb0', 0.42, 1); } });
    this.hurt = Math.max(0, this.hurt - dt * 1.8); this.fallen = lerp(this.fallen, sim.phase === 'over' && !sim.won ? 1 : 0, dt * 1.5); this.goddess.userData.update(t, this.hurt, this.fallen);
    this.dome.material.uniforms.a.value = lerp(this.dome.material.uniforms.a.value, sim.goddess.shield > 0 ? 1 : this.hurt * 0.6 + sim.goddess.grace * 0.18, dt * 6); this.glow.intensity = (11 + sim.goddess.grace * 12) * (1 - this.fallen * 0.85) * (1 + Math.sin(t * 2) * 0.06);
    this.dark = lerp(this.dark, sim.doom ? 1 : this.boss ? 0.45 : 0, dt * 1.6); this.world.update(t, this.dark); this.sun.color.set('#ffc48a').lerp(C.set('#ff7a7a'), this.dark * 0.55); this.sun.intensity = 3.9 - this.dark * 1.1; this.grade.uniforms.uHurt.value = Math.min(1, this.hurt * 0.55 + (sim.goddess.hp / sim.goddess.max < 0.3 && sim.phase === 'wave' ? 0.3 + Math.sin(t * 5) * 0.15 : 0));
    // 镜头：呼吸 + 震动
    this.shake = Math.max(0, this.shake - dt * 1.4); const sh = this.shake * this.shake * 0.7, yaw = this.yaw + Math.sin(t * 0.13) * 0.045, ph = this.pitch; this.kick = Math.max(0, this.kick - dt * 5);
    if (this.focus && (this.focus.t -= dt) <= 0) this.focus = null; this.fw = lerp(this.fw, this.focus ? 1 : 0, Math.min(1, dt * 3)); if (this.focus) this.fl = this.focus; // 镜头特写：平滑推近再拉回
    const F = this.fl || { x: 0, z: 0, zoom: 1 }, cx = F.x * this.fw, cz = lerp(this.look.z, F.z, this.fw), D = this.dist * this.zoom * lerp(1, F.zoom, this.fw) * (1 - this.kick * 0.022); this.cam.position.set(cx + Math.sin(yaw) * Math.cos(ph) * D + (Math.random() - 0.5) * sh, Math.sin(ph) * D, cz + Math.cos(yaw) * Math.cos(ph) * D + (Math.random() - 0.5) * sh); this.cam.lookAt(cx + (Math.random() - 0.5) * sh, 0.5 + this.fw * 2, cz);
    this.comp.render(dt); this.overlay(dt);
  }
  // 每一路的敌情标签：数量 + 对应指令，观众一眼知道该发哪个字
  laneTags(g, S, f, FF) {
    if (this.sim.phase !== 'wave') return; const n = [0, 0, 0, 0]; for (const e of this.sim.enemies) n[e.lane]++; for (const q of this.sim.queue) n[q.lane]++; const worst = Math.max(...n);
    GATES.forEach((gt, i) => { if (!n[i]) return; const k = i === 0 ? 0.76 : i === 2 ? 0.84 : 0.98; let [x, y] = S(gt.x * k, i % 2 ? 6 : 0.2, gt.z * k); if (i % 2 === 0) x += f * 6.4; const s = `${'上右下左'[i]}路 ${n[i]}`, hot = n[i] === worst && n[i] > 5, z = f * 0.98; g.font = `900 ${z}px ${FF}`; const w = g.measureText(s).width + z * 1.5; x = Math.max(w / 2 + 6, Math.min(this.w - w / 2 - 6, x));
      g.globalAlpha = hot ? 0.82 + Math.sin(TIME.value * 7) * 0.18 : 0.78; g.fillStyle = hot ? '#b3173f' : 'rgba(30,17,58,.88)'; g.strokeStyle = hot ? '#ffb59a' : '#a97b3c'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x - w / 2, y - z * 0.95, w, z * 1.7, 5); g.fill(); g.stroke(); g.fillStyle = '#fff4dc'; g.fillText(s, x, y + z * 0.26); }); g.globalAlpha = 1;
  }
  // ---------- 2D 叠加层：名字、血条、气泡、伤害数字 ----------
  overlay(dt) {
    const g = this.g2, od = this.od, W = this.w, H = this.h, v = V3(0, 0, 0); g.setTransform(od, 0, 0, od, 0, 0); g.clearRect(0, 0, W, H); this.cam.updateMatrixWorld();
    const S = (x, y, z) => { v.set(x, y, z).project(this.cam); return [(v.x + 1) * W / 2, (1 - v.y) * H / 2]; }; const a0 = S(0, 0, 0), a1 = S(1, 0, 0), px = a1[0] - a0[0], f = Math.max(10, Math.min(17, px * 0.48)); g.textAlign = 'center'; g.lineJoin = 'round';
    const bar = (x, y, w, h, k, c, bg = 'rgba(12,8,28,.8)') => { g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3, h); g.fill(); if (k > 0) { g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, y, Math.max(h, w * k), h, h / 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - w / 2 + 1, y + 0.6, Math.max(0, w * k - 2), h * 0.3); } };
    const FF = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif', hs = [];
    for (const u of this.units.values()) { const o = u.ref, p = u.root.position; if (u.hero) { hs.push(u); continue; } if (o.type === 'boss' || o.hp >= o.max || o.wake > 0) continue; const [x, y] = S(p.x, p.y + 2.35 * SCALE[u.type] , p.z); bar(x, y, px * 1.0, Math.max(2.5, px * 0.1), o.hp / o.max, o.broken > 0 ? '#ffb347' : '#ff5a6a'); }
    // 名字按优先级避让：真实玩家 > 正在说话 > 功勋高；重叠的只留血条
    const rank = u => (u.ref.bot ? 0 : 1e6) + (this.bubbles.has(u.ref.user) ? 1e5 : 0) + u.ref.score + (u.showName ? 60 : 0), boxes = [];
    for (const u of [...hs].sort((a, b) => rank(b) - rank(a))) { const p = u.root.position, [x, y] = S(p.x, 3.7, p.z), w = u.name.length * f * 0.33 + 6; const b = [x - w, y - f * 1.25, x + w, y + 7]; const hit = boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]); u.showName = !hit; if (!hit) boxes.push(b); u.na = lerp(u.na ?? 1, hit ? 0 : 1, Math.min(1, dt * 10)); }
    hs.sort((a, b) => a.ref.z - b.ref.z);
    this.laneTags(g, S, f, FF);
    for (const u of hs) { const o = u.ref, p = u.root.position, me = !o.bot, [x, y] = S(p.x, 3.7, p.z), c = CLASSES[o.cls].color; g.font = `600 ${me ? f * 1.15 : f}px ${FF}`;
      g.globalAlpha = o.dead ? 0.55 : 1; g.lineWidth = 3.4; g.strokeStyle = 'rgba(14,8,34,.88)'; if (u.na > 0.05) { const ga = g.globalAlpha; g.globalAlpha = ga * u.na; g.strokeText(u.name, x, y - 5); g.fillStyle = me ? '#fff3b0' : '#ffffff'; g.fillText(u.name, x, y - 5); g.globalAlpha = ga; }
      if (o.dead) { g.font = `700 ${f}px ${FF}`; const s = `复活 ${Math.ceil(o.respawn)}s`; g.strokeText(s, x, y + f); g.fillStyle = '#ff9aa8'; g.fillText(s, x, y + f); }
      else { const w = px * 1.5, h = Math.max(3.5, px * 0.13); bar(x, y, w, h, o.hp / o.max, o.hp / o.max > 0.5 ? '#6ee787' : o.hp / o.max > 0.25 ? '#ffc64a' : '#ff5a5a'); bar(x, y + h + 2.2, w, Math.max(2, h * 0.5), o.ult, o.ult >= 1 ? '#fff' : c); if (me) { const by = y - f * 1.7 + Math.sin(TIME.value * 5) * 2; g.fillStyle = '#ffd95a'; g.strokeStyle = '#4a2c00'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7, by - 9); g.lineTo(x + 7, by - 9); g.lineTo(x, by); g.closePath(); g.stroke(); g.fill(); } }
      const b = this.bubbles.get(o.user); if (b) { b.t -= dt; if (b.t <= 0) this.bubbles.delete(o.user); else { g.globalAlpha = Math.min(1, b.t * 2); g.font = `600 ${f}px ${FF}`; const w = g.measureText(b.text).width + 16, by = y - f * 3.1; g.fillStyle = 'rgba(255,250,238,.95)'; g.beginPath(); g.roundRect(x - w / 2, by - f, w, f * 1.65, 7); g.fill(); g.beginPath(); g.moveTo(x - 5, by + f * 0.62); g.lineTo(x + 5, by + f * 0.62); g.lineTo(x, by + f); g.fill(); g.fillStyle = '#3a2350'; g.fillText(b.text, x, by + f * 0.2); } } }
    g.globalAlpha = 1; const TC = { phys: '#ffe3a8', magic: '#d9a6ff', pierce: '#a8ffc4', holy: '#fff0a0', crit: '#ffcf3a', heal: '#8dff9c', immune: '#b8c0dc' };
    this.texts = this.texts.filter(q => { q.t += dt; const L = q.kind === 'ult' ? 1.5 : 0.8, k = q.t / L; if (k >= 1) return false; const [x, y] = S(q.x, q.y + (1 - (1 - k) ** 2) * 1.5, q.z), z = q.kind === 'ult' ? f * 1.5 : f * Math.min(1.7, (q.kind === 'crit' ? 1.15 : 0.78) + (q.n || 0) / 260), pop = k < 0.15 ? 0.7 + k * 3.3 : 1.2 - Math.min(0.2, (k - 0.15) * 1.5); g.globalAlpha = Math.min(1, (1 - k) * 2.2); g.font = `900 ${z * pop}px ${FF}`; g.lineWidth = 3.5; g.strokeStyle = 'rgba(20,8,40,.9)'; g.strokeText(q.s, x, y); g.fillStyle = q.color || TC[q.kind] || '#fff'; g.fillText(q.s, x, y); return true; }); g.globalAlpha = 1;
  }
}

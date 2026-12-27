import './style.css';
import * as THREE from 'three';
import { Sim } from './sim.js';
import { parse, SimulatedDanmaku } from './danmaku.js';
import { CLASSES, CLASS_IDS } from './config.js';
import { View } from './gfx/view.js';
import { loadUnits, Unit } from './gfx/units.js';
import { Hud, ME } from './hud.js';
import { Sfx } from './audio.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const frame = () => new Promise(r => setTimeout(r, 20));

function portraits(view) { // 用真实 3D 模型渲染职业立绘
  const r = view.r, s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 0.8, 0.1, 50), out = {}, bg = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() } }, vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform vec3 c; void main(){ float d = length(v - vec2(0., .06)); float a = atan(v.y - .06, v.x); vec3 k = mix(c * .62, vec3(.035, .018, .10), smoothstep(.02, .34, d)); k += c * .09 * step(.5, fract(a * 3.2)) * smoothstep(.36, .05, d); gl_FragColor = vec4(k, 1.); }' }));
  bg.position.set(0, 1.2, -2.4); s.add(bg, new THREE.HemisphereLight('#c9ceff', '#7a4a70', 1.7)); const k = new THREE.DirectionalLight('#ffe0b8', 3.4); k.position.set(-3, 5, 5); const b = new THREE.DirectionalLight('#9fb4ff', 2.6); b.position.set(4, 3, -4); s.add(k, b); s.environment = view.scene.environment; s.environmentIntensity = 0.7;
  r.setPixelRatio(1); r.setSize(320, 400, false);
  for (const c of CLASS_IDS) { const u = new Unit(c, true); u.root.scale.setScalar(1); u.root.rotation.y = c === 'ranger' ? 0.45 : -0.32; s.add(u.root); u.play({ paladin: 'Idle_Combat', mage: 'Idle', ranger: 'Idle', priest: 'Idle' }[c], { fade: 0 }); u.mixer.setTime(0.4); bg.material.uniforms.c.value.set(CLASSES[c].color); const t = c === 'mage' ? 1.45 : 1.12; cam.position.set(0, t + 0.5, c === 'mage' ? 6.6 : 5.9); cam.lookAt(0, t, 0); r.render(s, cam); out[c] = r.domElement.toDataURL('image/jpeg', 0.9); u.dispose(); }
  view.resize(); return out;
}

async function boot() {
  const stage = $('stage'); if (q.has('live')) stage.classList.add('live');
  const bar = k => { $('lp').style.transform = `scaleX(${k})`; };
  await loadUnits(k => bar(k * 0.6)); $('lt').textContent = '正在搭建浮空圣域…'; await frame();
  const sim = new Sim(), view = new View(stage, sim), sfx = new Sfx(); bar(0.85); await frame();
  const pics = portraits(view);
  let src; const onMsg = ({ user, text, bot }) => {
    const cmd = parse(text), res = sim.command(user, cmd, !!bot), h = sim.heroes.get(user);
    hud.feed(user, text, { me: !bot, color: h && CLASSES[h.cls].color, note: !bot ? res.note : '' }); if (h && (!bot || (cmd.type === 'chat' ? Math.random() < 0.35 : cmd.type === 'break'))) view.say(user, text);
    if (!bot && cmd.type === 'chat' && !h) hud.feed('', '发送 1 / 2 / 3 / 4 加入战场', { sys: 1 });
  };
  const hud = new Hud(sim, pics, text => { sfx.init(); onMsg({ user: ME, text }); $('msg').placeholder = '继续发弹幕：上下左右 · 5 · 破 · 666'; });
  src = new SimulatedDanmaku(sim, onMsg); if (q.has('n')) src.target = Math.min(34, +q.get('n') || 0);
  addEventListener('pointerdown', () => sfx.init(), { once: true });

  // 试玩工具
  const tools = $('tools'), btn = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => f(b); tools.append(b); return b; }; let speed = +q.get('speed') || 1;
  btn('试玩设置', () => tools.classList.toggle('open'));
  { const l = document.createElement('label'), n = document.createElement('span'), set = d => { src.target = Math.max(0, Math.min(34, src.target + d)); n.textContent = `模拟观众 ${src.target}`; }; for (const [t, d, a] of [['−', -4, '减少'], ['+', 4, '增加']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.ariaLabel = a + '模拟观众'; b.onclick = () => set(d); l.append(b); } l.insertBefore(n, l.lastChild); set(0); tools.append(l); }
  btn(`速度 ${speed}×`, b => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; b.textContent = `速度 ${speed}×`; });
  btn('跳过等待', () => { if (sim.phase !== 'wave') sim.timer = 0; });
  btn('音效 开', b => { sfx.init(); b.textContent = sfx.toggle() ? '音效 开' : '音效 关'; });
  btn('直播竖屏 9:16', b => { b.textContent = stage.classList.toggle('live') ? '全屏画面' : '直播竖屏 9:16'; });
  btn('重新开始', () => sim.reset());

  const SND = { join: 'join', slash: 'slash', die: 'die', heal: 'heal', goddessHit: 'hurt', ult: 'ult', meteorHit: 'boom', slamHit: 'boom', wave: 'horn', boss: 'doom', doom: 'doom', breakVote: 'vote', nova: 'nova' };
  let last = performance.now(), acc = 0, slow = 0, count = 0, el = 0;
  const step = dt => {
    acc += dt * speed; while (acc >= 1 / 30) { acc -= 1 / 30; sim.step(1 / 30); src.update(1 / 30); }
    for (const e of sim.events.splice(0)) { view.handle(e); hud.handle(e); if (e.t === 'doom') src.onDoom(); const s = e.t === 'impact' ? (e.kind === 'arrow' ? 'arrow' : e.kind === 'arcane' ? 'arcane' : 'holy') : e.t === 'over' ? (e.won ? 'win' : 'lose') : SND[e.t]; if (s) sfx.play(s); }
  };
  const loop = now => {
    const raw = (now - last) / 1000, dt = Math.min(0.1, raw) * view.timeScale(raw); last = now; step(dt); view.update(Math.min(0.05, dt * Math.min(speed, 1.5))); hud.update(); sfx.music(sim.phase === 'wave');
    if (raw < 0.5) { count++; el += raw; if (el > 2.5) { const fps = count / el; count = el = 0; if (fps < 42 && view.scale > 0.55 && !q.has('hq')) { if (++slow > 1) { slow = 0; view.scale -= 0.15; view.resize(); } } else slow = 0; } } // 自适应分辨率
    if (!q.has('manual')) requestAnimationFrame(loop);
  };
  window.game = { sim, view, src, step, loop }; // 调试入口
  bar(1); await frame(); view.update(0.016); $('load').classList.add('off'); last = performance.now(); if (!q.has('manual')) requestAnimationFrame(loop);
}
boot().catch(e => { console.error(e); $('lt').textContent = '加载失败：' + e.message + '（需要支持 WebGL2 的浏览器）'; });

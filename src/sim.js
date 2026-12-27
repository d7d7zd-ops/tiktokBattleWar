// 纯逻辑，不依赖 three.js / DOM；渲染层读状态 + 消费 events
import { GATES, CLASSES, CLASS_IDS, ENEMIES, WAVES, GODDESS_HP, MAX_HEROES, PREP_TIME, BREAK_TIME, ULT_TIME, RESPAWN } from './config.js';

const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rnd = (a, b) => a + Math.random() * (b - a);
let UID = 1;

export class Sim {
  constructor() { this.events = []; this.reset(); }
  reset() {
    this.heroes = new Map(); this.enemies = []; this.projs = []; this.delayed = []; this.queue = [];
    this.goddess = { x: 0, z: 0, hp: GODDESS_HP, max: GODDESS_HP, grace: 0, cd: 3, isGoddess: true, shield: 0 };
    this.phase = 'prep'; this.timer = PREP_TIME; this.wave = 0; this.time = 0; this.kills = 0; this.won = false; this.doom = null; this.waveTotal = 0;
    this.emit('reset');
  }
  emit(t, o = {}) { this.events.push({ t, ...o }); }
  count(cls) { let n = 0; for (const h of this.heroes.values()) if (h.cls === cls) n++; return n; }
  after(t, fn) { this.delayed.push({ t, fn }); }
  // 四职业齐聚 → 神圣同盟
  get alliance() { return CLASS_IDS.every(c => this.count(c) > 0); }
  threat() { const a = [0, 0, 0, 0]; for (const e of this.enemies) a[e.lane] += e.max * (1.6 - Math.min(1.2, d2(e, this.goddess) / 20)); return a; }

  // ---------- 弹幕指令 ----------
  command(user, cmd, bot = false) {
    const h = this.heroes.get(user);
    switch (cmd.type) {
      case 'join': return this.join(user, cmd.cls, bot);
      case 'move': if (h) { h.gate = cmd.gate; h.pinned = true; this.assignSlots(); return { ok: true, note: `前往${GATES[cmd.gate].name}` }; } return { ok: false, note: '先发 1-4 加入' };
      case 'free': if (h) { h.pinned = false; return { ok: true, note: '自由支援' }; } break;
      case 'ult': if (h && h.ult >= 1 && !h.dead && this.phase !== 'over') { this.ult(h); return { ok: true }; } return { ok: false, note: h ? (h.dead ? '等待复活' : `充能 ${Math.floor(h.ult * 100)}%`) : '先发 1-4 加入' };
      case 'break': if (this.doom && !this.doom.users.has(user)) {
        this.doom.users.add(user); this.emit('breakVote', { user, n: this.doom.users.size, need: this.doom.need });
        if (h) h.score += 60; if (this.doom.users.size >= this.doom.need) this.endDoom(true); return { ok: true }; } break;
      case 'pray': if (this.phase === 'wave') { this.goddess.grace = Math.min(1, this.goddess.grace + 0.07 / Math.sqrt(Math.max(1, this.heroes.size / 10))); if (h) h.score += 5; if (this.goddess.grace >= 1) this.nova(); return { ok: true, pray: true }; } break;
    }
    return { ok: false };
  }
  join(user, cls, bot) {
    if (this.phase === 'over') return { ok: false, note: '下一局再来' };
    let h = this.heroes.get(user);
    if (h) {
      if (h.cls === cls) return { ok: false, note: '已在战场' };
      if (this.phase === 'wave') return { ok: false, note: '波次间隙可转职' };
      this.emit('leave', { id: h.id }); this.heroes.delete(user);
    } else if (this.heroes.size >= MAX_HEROES) {
      const b = !bot && [...this.heroes.values()].find(x => x.bot); // 真实玩家优先于模拟玩家
      if (!b) return { ok: false, note: '战场已满' };
      this.emit('leave', { id: b.id }); this.heroes.delete(b.user);
    }
    const c = CLASSES[cls], per = [0, 0, 0, 0];
    for (const o of this.heroes.values()) per[o.gate] += o.cls === cls ? 3 : 1;
    const order = [2, 0, 1, 3]; const gate = order.reduce((a, b) => per[b] < per[a] ? b : a);
    const a = Math.random() * 6.28;
    const n = { id: UID++, user, bot, cls, x: Math.cos(a) * 3.2, z: Math.sin(a) * 3.2, face: a, hp: c.hp, max: c.hp, cd: 0.6, gate, slot: 0, pinned: false, ult: h ? h.ult : 0.05 + Math.random() * 0.45, ultHold: 0,
      dead: false, respawn: 0, score: h ? h.score : 0, dealt: 0, healed: 0, kills: 0, shield: 0, stun: 0, moving: false, haste: 0, hero: true };
    this.heroes.set(user, n); this.assignSlots(); this.emit('join', { h: n, swapped: !!h });
    return { ok: true, joined: true };
  }
  assignSlots() {
    const g = {};
    for (const h of this.heroes.values()) { const k = h.gate + h.cls; h.slot = g[k] = (g[k] ?? -1) + 1; }
  }
  home(h, gate) {
    const g = GATES[gate], c = CLASSES[h.cls], i = h.slot, side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.5 + ({ paladin: 0, mage: -1.1, ranger: 1.3, priest: 0.1 })[h.cls];
    const f = Math.max(3.9, g.len * c.front) - Math.floor(i / 5) * 1.2;
    return { x: g.dx * f - g.dz * side, z: g.dz * f + g.dx * side };
  }

  // ---------- 波次 ----------
  startWave() {
    this.wave++; this.phase = 'wave'; const w = WAVES[this.wave - 1];
    const n = this.heroes.size, amount = 0.1 + n * 0.11, few = 0.46 + 0.54 * Math.min(1, n / 10);
    this.hpMul = few * (0.85 + this.wave * 0.13) * (1 + Math.max(0, n - 8) * 0.042); this.dmgMul = few * (0.9 + this.wave * 0.12);
    const gates = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, w.gates); let t = 0;
    const list = [];
    for (const [type, c] of Object.entries(w.mix)) { const k = type === 'boss' ? 1 : Math.max(1, Math.round(c * amount)); for (let i = 0; i < k; i++) list.push(type); }
    if (list.length > 100) { this.hpMul *= list.length / 100; list.sort((a, b) => (b === 'boss') - (a === 'boss') || Math.random() - 0.5); list.length = 100; } // 同屏上限，多出的数量折算成血量
    list.sort(() => Math.random() - 0.5);
    const gap = Math.min(1.1, 26 / list.length);
    list.forEach((type, i) => { if (type === 'boss') this.queue.push({ t: 7, type, lane: gates.includes(0) ? 0 : gates[0] }); else { this.queue.push({ t, type, lane: gates[i % gates.length] }); t += gap * rnd(0.5, 1.5); } });
    this.waveTotal = list.length; this.waveTime = 0; this.rage = 1;
    this.emit('wave', { n: this.wave, w, gates });
  }
  spawn(type, lane, x, z, small) {
    const e = ENEMIES[type], g = GATES[lane];
    const hp = e.hp * this.hpMul * (type === 'boss' ? (0.35 + this.heroes.size * 0.075) * (this.wave > 6 ? 1.5 : 1) : 1);
    const o = { id: UID++, type, lane, x: x ?? g.x - g.dz * rnd(-1.4, 1.4), z: z ?? g.z + g.dx * rnd(-1.4, 1.4), face: Math.atan2(-g.dx, -g.dz), hp, max: hp, cd: 1, wake: type === 'boss' ? 2.2 : 1.1,
      stun: 0, slow: 0, mark: 0, broken: 0, dead: false, summon: 5, kx: 0, kz: 0, out: x !== undefined, doomAt: [0.7, 0.35], slam: 5, moving: false, off: rnd(-1.6, 1.6), small };
    this.enemies.push(o); this.emit('spawn', { e: o });
    if (type === 'boss') this.emit('boss', { e: o });
    return o;
  }

  // ---------- 伤害 ----------
  // o.kb 击退力度，o.from 击退来源点（默认攻击者位置）
  hitEnemy(e, amt, type, src, o = {}) {
    if (e.dead || !e.out) return 0;
    const c = ENEMIES[e.type]; let m = c.resist[type] ?? 1;
    if (m === 0) { this.emit('dmg', { x: e.x, z: e.z, text: '免疫', kind: 'immune' }); return 0; }
    if (c.armor && e.broken <= 0 && type !== 'holy') m *= 1 - c.armor;
    if (e.type === 'minion' && type !== 'magic') { // 骸群共鸣：成群的仆从互相庇护，只有魔法能击穿
      let n = 0; for (const q of this.enemies) if (q !== e && q.type === 'minion' && !q.dead && d2(q, e) < 3) n++;
      if (n >= 2) m *= 0.14;
    }
    if (e.stun > 0) m *= 1.3;
    let crit = false;
    if (type === 'pierce' && e.mark > 0 && !o.noMark) { m *= 2; e.mark = 0; crit = true; this.emit('detonate', { x: e.x, z: e.z }); }
    if (this.alliance) m *= 1.15;
    amt = Math.min(e.hp, amt * m); e.hp -= amt;
    if (src) { src.dealt += amt; src.score += amt * 0.1; if (!o.ult) src.ult = Math.min(1, src.ult + 0.004); }
    this.emit('dmg', { x: e.x, z: e.z, id: e.id, n: amt, kind: crit ? 'crit' : type, big: e.type === 'boss' });
    const f = o.from || src, kb = (o.kb ?? (crit ? 4 : type === 'phys' ? 3 : 1)) * (c.boss ? 0 : c.armor && e.broken <= 0 ? 0.4 : 1);
    if (f && kb) { const dx = e.x - f.x, dz = e.z - f.z, d = Math.hypot(dx, dz) || 1; e.kx += dx / d * kb; e.kz += dz / d * kb; }
    if (type === 'phys') e.broken = 5;       // 骑士近战 → 破甲
    if (type === 'magic') e.mark = 5;        // 法师 → 奥术印记
    if (e.hp <= 0.01) {
      e.dead = true; this.kills++; if (src) { src.kills++; src.score += c.score; }
      this.emit('die', { e, by: src, kx: e.kx, kz: e.kz, ult: !!o.ult });
      if (c.boss && this.doom) this.endDoom(true, true);
    }
    return amt;
  }
  hitAlly(a, amt, from) {
    if (a.dead || this.phase === 'over') return;
    if (a.isGoddess) {
      if (a.shield > 0) amt *= 0.3;
      a.hp = Math.max(0, a.hp - amt); this.emit('goddessHit', { amt });
      if (a.hp <= 0) this.finish(false);
      return;
    }
    amt *= 1 - CLASSES[a.cls].reduce; if (a.shield > 0) amt *= 0.35;
    a.hp -= amt; a.ult = Math.min(1, a.ult + (a.cls === 'paladin' ? 0.006 : 0.002)); if (a.cls === 'paladin') a.score += amt * 0.25;
    this.emit('allyHit', { id: a.id, x: a.x, z: a.z });
    if (a.hp <= 0) { a.hp = 0; a.dead = true; a.respawn = RESPAWN; this.emit('fall', { h: a }); }
  }
  heal(src, a, amt) {
    if (a.dead) return;
    if (src) { amt *= a.healT > this.time ? 0.4 : 1; a.healT = this.time + 1; } // 同一目标短时间重复治疗递减，堆祭司无意义
    amt = Math.min(a.max - a.hp, amt); if (amt <= 0) return;
    a.hp += amt; if (src) { src.healed += amt; src.score += amt * 0.16; src.ult = Math.min(1, src.ult + 0.004); }
    this.emit('heal', { x: a.x, z: a.z, id: a.id, g: a.isGoddess, amt: Math.round(amt) });
  }
  area(x, z, r, amt, type, src, o) { o = { from: { x, z }, kb: 1.6, ...o }; for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - x, e.z - z) < r + (e.type === 'boss' ? 1 : 0.3)) this.hitEnemy(e, amt, type, src, o); }
  shoot(kind, from, target, speed, hit, y = 1.3) { this.projs.push({ id: UID++, kind, x: from.x, z: from.z, y, sx: from.x, sz: from.z, target, tx: target.x, tz: target.z, speed, hit, p: 0 }); }

  // ---------- 大招 ----------
  ult(h) {
    h.ult = 0; h.ultHold = 0; h.score += 40; this.emit('ult', { h });
    if (h.cls === 'paladin') {
      for (const a of this.heroes.values()) if (d2(a, h) < 6) a.shield = 6;
      if (d2(h, this.goddess) < 7) this.goddess.shield = 6;
      for (const e of this.enemies) if (d2(e, h) < 5) { e.stun = Math.max(e.stun, ENEMIES[e.type].boss ? 0.8 : 2.4); e.broken = 6; this.hitEnemy(e, 45, 'holy', h, { ult: 1, kb: 13 }); }
    } else if (h.cls === 'mage') {
      const c = this.cluster(3.2, h, 16) || { x: h.x, z: h.z }; const p = { x: c.x, z: c.z };
      this.emit('meteor', p); this.after(1.0, () => { this.emit('meteorHit', p); this.area(p.x, p.z, 3.4, 125, 'magic', h, { ult: 1, kb: 12 }); });
    } else if (h.cls === 'ranger') {
      const c = this.cluster(4, h, 18, e => ENEMIES[e.type].flying || e.type === 'necro' ? 3 : 1) || { x: h.x, z: h.z }; const p = { x: c.x, z: c.z };
      this.emit('volley', p);
      for (let i = 0; i < 6; i++) this.after(0.45 + i * 0.3, () => { for (const e of this.enemies) if (d2(e, p) < 4) e.slow = 2; this.area(p.x, p.z, 4, 24, 'pierce', h, { ult: 1, kb: 0.8 }); });
    } else {
      for (const a of this.heroes.values()) {
        if (a.dead && d2(a, h) < 99) { this.revive(a, 0.5); h.score += 60; } else this.heal(h, a, 130);
      }
      this.heal(h, this.goddess, 110); this.area(h.x, h.z, 6, 40, 'holy', h, { ult: 1 });
    }
  }
  revive(a, frac) { a.dead = false; a.hp = a.max * frac; a.respawn = 0; a.stun = 0; this.emit('revive', { h: a }); }
  nova() {
    this.goddess.grace = 0; this.emit('nova');
    this.after(0.5, () => { for (const e of this.enemies) { this.hitEnemy(e, 55, 'holy', null, { from: this.goddess, kb: 12 }); e.stun = Math.max(e.stun, ENEMIES[e.type].boss ? 0.5 : 1.5); } for (const h of this.heroes.values()) this.heal(null, h, 80); });
  }
  cluster(r, from, max, w = () => 1) {
    let best = null, bs = 0;
    for (const e of this.enemies) { if (e.dead || !e.out || d2(e, from) > max) continue; let s = 0; for (const o of this.enemies) if (!o.dead && d2(e, o) < r) s += w(o) * (ENEMIES[o.type].boss ? 4 : 1); s -= d2(e, from) * 0.04; if (s > bs) { bs = s; best = e; } }
    return best;
  }

  // ---------- 首领禁咒：需要全场弹幕配合 ----------
  startDoom(b) { this.doom = { t: 9, max: 9, need: Math.max(1, Math.ceil(this.heroes.size * 0.35)), users: new Set(), boss: b }; this.emit('doom', { need: this.doom.need, e: b }); }
  endDoom(ok, silent) {
    const d = this.doom; this.doom = null; if (!d) return;
    if (!silent) this.emit('doomEnd', { ok, e: d.boss });
    if (ok) d.boss.stun = 5; else { this.hitAlly(this.goddess, GODDESS_HP * 0.2); for (const h of this.heroes.values()) if (!h.dead) this.hitAlly(h, h.max * 0.6 / (1 - CLASSES[h.cls].reduce)); }
  }
  finish(won) {
    if (this.phase === 'over') return;
    this.phase = 'over'; this.won = won; this.timer = 20; this.doom = null; this.queue = []; this.emit('over', { won });
    if (won) for (const h of this.heroes.values()) if (h.dead) this.revive(h, 1);
  }

  // ---------- 主循环 ----------
  step(dt) {
    this.time += dt;
    const g = this.goddess;
    const due = this.delayed.filter(d => (d.t -= dt) <= 0); this.delayed = this.delayed.filter(d => d.t > 0); due.forEach(d => d.fn());
    if (this.phase === 'over') { if ((this.timer -= dt) <= 0) this.reset(); }
    else if (this.phase === 'prep' || this.phase === 'break') {
      if (this.phase === 'break') g.hp = Math.min(g.max, g.hp + g.max * 0.008 * dt);
      if (this.heroes.size || this.phase === 'break') { if ((this.timer -= dt) <= 0) this.startWave(); }
    } else {
      this.waveTime += dt; // 拖太久 → 亡者狂暴
      if (this.waveTime > 58) { if (this.rage === 1) this.emit('rage'); this.rage = 1.01 + (this.waveTime - 58) * 0.075; }
      for (const q of this.queue) if ((q.t -= dt) <= 0) this.spawn(q.type, q.lane);
      this.queue = this.queue.filter(q => q.t > 0);
      if (!this.queue.length && !this.enemies.length) {
        if (this.wave >= WAVES.length) this.finish(true);
        else { this.phase = 'break'; this.timer = BREAK_TIME; this.emit('clear', { n: this.wave }); for (const h of this.heroes.values()) if (h.dead) this.revive(h, 0.7); else h.hp = Math.min(h.max, h.hp + h.max * 0.3); }
      }
    }
    g.shield = Math.max(0, g.shield - dt);
    if (this.phase === 'wave' && (g.cd -= dt) <= 0) { const e = this.nearest(g, 7.5); if (e) { g.cd = 2.6; this.shoot('holy', g, e, 16, t => this.hitEnemy(t, 26, 'holy', null), 4.2); } }
    if (this.doom && this.doom.t > 0 && (this.doom.t -= dt) <= 0) this.endDoom(false);

    const th = this.threat();
    for (const h of this.heroes.values()) this.stepHero(h, dt, th);
    for (const e of [...this.enemies]) if (!e.dead) this.stepEnemy(e, dt);
    this.enemies = this.enemies.filter(e => !e.dead);
    this.separate(dt);

    for (const p of this.projs) {
      if (!p.target.dead) { p.tx = p.target.x; p.tz = p.target.z; }
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), s = p.speed * dt;
      const total = Math.max(0.1, Math.hypot(p.tx - p.sx, p.tz - p.sz)); p.p = 1 - Math.min(1, d / total);
      if (d <= s) { p.done = true; p.hit(p.target, p.tx, p.tz); this.emit('impact', { kind: p.kind, x: p.tx, z: p.tz, fly: ENEMIES[p.target.type]?.flying, g: p.target.isGoddess }); }
      else { p.x += dx / d * s; p.z += dz / d * s; }
    }
    this.projs = this.projs.filter(p => !p.done);
  }
  nearest(a, r, f) { let b = null, bd = r; for (const e of this.enemies) { if (e.dead || !e.out || (f && !f(e))) continue; const d = d2(a, e); if (d < bd) { bd = d; b = e; } } return b; }
  moveTo(u, x, z, speed, dt, stop = 0.15) {
    const dx = x - u.x, dz = z - u.z, d = Math.hypot(dx, dz); if (d <= stop) { u.moving = false; return true; }
    let vx = dx / d, vz = dz / d; const r = Math.hypot(u.x, u.z);
    if (r < 3.4 && !u.flying) { // 绕开中央神坛
      const nx = u.x / r, nz = u.z / r; if (vx * nx + vz * nz < 0 && Math.hypot(x, z) > 2) { const s = Math.sign(nx * vz - nz * vx) || 1; vx = -nz * s + nx * 0.35; vz = nx * s + nz * 0.35; } }
    const s = Math.min(d, speed * dt); u.x += vx * s; u.z += vz * s; u.face = Math.atan2(vx, vz); u.moving = true; return false;
  }
  stepHero(h, dt, th) {
    const c = CLASSES[h.cls];
    h.shield = Math.max(0, h.shield - dt);
    if (h.dead) { const priests = this.count('priest') > 0 ? 1.5 : 1; if ((h.respawn -= dt * priests) <= 0 && this.phase !== 'over') { h.x = rnd(-1, 1); h.z = 3.6; this.revive(h, 0.8); } return; }
    h.cd -= dt;
    if (this.phase === 'wave') { h.ult = Math.min(1, h.ult + dt / ULT_TIME); if (h.ult >= 1 && this.enemies.length && (h.ultHold += dt) > 14) this.ult(h); } // 挂机也会释放，只是更晚
    if (this.phase === 'over') { h.moving = false; return; }
    // 自由状态：本路无敌人则支援最危险的一路
    let gate = h.gate; if (!h.pinned && th[gate] < 1) { const m = Math.max(...th); if (m > 0) gate = th.indexOf(m); }
    const home = this.home(h, gate); let tgt = null;
    if (h.cls === 'paladin') {
      tgt = this.nearest(this.goddess, 5.5, e => !ENEMIES[e.type].flying && d2(e, h) < 9) || this.nearest(h, 5.5, e => !ENEMIES[e.type].flying && d2(e, home) < 4.6);
    } else if (h.cls === 'mage') {
      const e = this.cluster(c.splash, h, c.range + 2); if (e) tgt = e;
    } else if (h.cls === 'ranger') {
      let bs = -1e9; for (const e of this.enemies) { const d = d2(e, h); if (!e.out || d > c.range + 1.5) continue; const k = ENEMIES[e.type];
        const s = -d * 0.5 + (e.mark > 0 ? 4 : 0) + (k.flying ? 6 : 0) + (k.caster ? 6 : 0) + (e.type === 'rogue' ? 4 : 0) - (k.armor && e.broken <= 0 ? 4 : 0) - d2(e, this.goddess) * 0.3; if (s > bs) { bs = s; tgt = e; } }
    } else {
      let bs = 0.88; for (const a of this.heroes.values()) if (!a.dead && d2(a, h) < c.range + 2) { const f = a.hp / a.max - (a.cls === 'paladin' ? 0.05 : 0); if (f < bs) { bs = f; tgt = a; } }
      if (!tgt && this.goddess.hp / this.goddess.max < 0.85 && d2(h, this.goddess) < c.range + 1) tgt = this.goddess;
      if (!tgt) tgt = this.nearest(h, c.range);
    }
    if (tgt) {
      const d = d2(h, tgt), rng = c.range + (tgt.type === 'boss' ? 1 : 0);
      if (d > rng) this.moveTo(h, tgt.x, tgt.z, c.speed, dt);
      else {
        if (tgt !== h) h.face = Math.atan2(tgt.x - h.x, tgt.z - h.z); h.moving = false;
        if (h.cd <= 0) this.attack(h, tgt, c);
        else if (h.cls !== 'paladin' && d2(h, home) > 2.5) this.moveTo(h, home.x, home.z, c.speed, dt);
      }
    } else if (this.moveTo(h, home.x, home.z, c.speed, dt)) h.face = Math.atan2(GATES[gate].dx, GATES[gate].dz);
  }
  attack(h, tgt, c) {
    h.cd = c.cd * rnd(0.92, 1.08); this.emit('attack', { h, heal: !!tgt.hero || tgt.isGoddess });
    if (h.cls === 'paladin') this.after(0.28, () => { if (!h.dead) { this.hitEnemy(tgt, c.dmg, 'phys', h); this.emit('slash', { x: tgt.x, z: tgt.z, h }); } });
    else if (h.cls === 'mage') this.after(0.3, () => this.shoot('arcane', h, tgt, 13, (t, x, z) => this.area(x, z, c.splash, c.dmg, 'magic', h)));
    else if (h.cls === 'ranger') this.after(0.22, () => this.shoot('arrow', h, tgt, 24, t => this.hitEnemy(t, c.dmg, 'pierce', h)));
    else if (tgt.hero || tgt.isGoddess) this.after(0.3, () => { this.heal(h, tgt, c.heal * (tgt.isGoddess ? 0.45 : 1)); });
    else this.after(0.3, () => this.shoot('holy', h, tgt, 15, t => this.hitEnemy(t, c.dmg, 'holy', h)));
  }
  stepEnemy(e, dt) {
    const c = ENEMIES[e.type]; e.flying = c.flying;
    e.mark -= dt; e.broken -= dt; e.slow -= dt;
    if (e.kx || e.kz) { e.x += e.kx * dt; e.z += e.kz * dt; const k = Math.exp(-7 * dt); e.kx *= k; e.kz *= k; if (Math.abs(e.kx) + Math.abs(e.kz) < 0.05) e.kx = e.kz = 0; }
    if (e.wake > 0) { e.wake -= dt; return; }
    if (e.stun > 0) { e.stun -= dt; e.moving = false; return; }
    if (this.phase === 'over') { e.moving = false; return; }
    if (!e.out) { // 传送门迷雾：走出来之前双方都无法攻击，保证战斗发生在场内
      const g = GATES[e.lane], prog = g.len - (e.x * g.dx + e.z * g.dz); if (prog > (c.boss ? 3.4 : g.len > 14 ? 3.8 : 1.9)) e.out = true;
      else { this.moveTo(e, 0, 0, Math.max(2.4, c.speed), dt); return; } }
    e.cd -= dt;
    if (c.boss) {
      if (this.doom) { e.moving = false; return; }
      if (e.doomAt.length && e.hp / e.max < e.doomAt[0]) { e.doomAt.shift(); this.startDoom(e); return; }
      if ((e.slam -= dt) <= 0 && this.near(e, 4.5)) { e.slam = 8; const p = { x: e.x, z: e.z }; this.emit('slam', { e, ...p }); e.cd = 2; this.after(0.9, () => { if (!e.dead) { this.emit('slamHit', p); for (const h of this.heroes.values()) if (!h.dead && d2(h, p) < 4.6) this.hitAlly(h, 120); if (d2(p, this.goddess) < 5) this.hitAlly(this.goddess, 90); } }); }
    }
    if (c.caster && (e.summon -= dt) <= 0) { e.summon = 11; if (this.enemies.length < 70) { this.emit('summon', { e }); this.spawn('minion', e.lane, e.x + rnd(-1, 1), e.z + rnd(-1, 1), true); } }
    // 选目标：骑士嘲讽 > 近身英雄 > 女神
    let tgt = this.goddess, bd = 1e9;
    for (const h of this.heroes.values()) {
      if (h.dead) continue; const d = d2(e, h);
      if (h.cls === 'paladin' && !c.flying && d < (c.sneaky ? 2.0 : CLASSES.paladin.taunt)) { if (d - 10 < bd) { bd = d - 10; tgt = h; } }
      else if (!c.sneaky && d < (c.caster ? 8.5 : 3) && d < bd) { bd = d; tgt = h; }
    }
    const reach = c.range + (tgt.isGoddess ? 1.9 : 0), d = d2(e, tgt);
    if (d > reach) {
      let x = tgt.x, z = tgt.z;
      if (tgt.isGoddess && d > 6) { const g = GATES[e.lane]; const f = Math.max(0, (g.dx * e.x + g.dz * e.z) - 3); x = g.dx * f - g.dz * e.off; z = g.dz * f + g.dx * e.off; } // 沿路推进
      this.moveTo(e, x, z, c.speed * (e.slow > 0 ? 0.45 : 1) * (e.small ? 1.1 : 1), dt, 0.05);
    } else {
      e.moving = false; e.face = Math.atan2(tgt.x - e.x, tgt.z - e.z);
      if (e.cd <= 0) {
        e.cd = c.cd * rnd(0.9, 1.1); this.emit('eattack', { e }); const dmg = c.dmg * this.dmgMul * this.rage;
        if (c.caster) this.after(0.35, () => this.shoot('shadow', e, tgt, 10, t => this.hitAlly(t, dmg)));
        else this.after(0.35, () => { if (!e.dead && e.stun <= 0) this.hitAlly(tgt, dmg); });
      }
    }
  }
  near(e, r) { for (const h of this.heroes.values()) if (!h.dead && d2(h, e) < r) return true; return d2(e, this.goddess) < r + 1; }
  separate() {
    const u = [...this.enemies]; for (const h of this.heroes.values()) if (!h.dead) u.push(h);
    for (let i = 0; i < u.length; i++) {
      const a = u[i], ra = a.type === 'boss' ? 1.4 : 0.5;
      for (let j = i + 1; j < u.length; j++) { const b = u[j]; if (!!a.flying !== !!b.flying) continue; const R = ra + (b.type === 'boss' ? 1.4 : 0.5), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01;
        if (d < R) { const p = (R - d) * 0.22 / d, wa = a.type === 'boss' ? 0.1 : 1, wb = b.type === 'boss' ? 0.1 : 1; a.x -= dx * p * wa; a.z -= dz * p * wa; b.x += dx * p * wb; b.z += dz * p * wb; } }
      const r = Math.hypot(a.x, a.z); if (r < 2.7 && !a.flying) { const k = 2.7 / (r || 0.01); a.x = a.x * k + (r ? 0 : 1); a.z *= k; }
    }
  }
}

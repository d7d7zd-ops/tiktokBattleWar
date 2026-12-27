import { CLASSES, CLASS_IDS, WAVES, ENEMIES } from './config.js';
const $ = id => document.getElementById(id), sx = (el, k) => { el.style.transform = `scaleX(${Math.max(0, Math.min(1, k))})`; };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const ME = '主播';

export class Hud {
  constructor(sim, pics, send) {
    this.sim = sim; this.pics = pics; this.send = send;
    this.teamEls = {}; for (const c of CLASS_IDS) { const k = CLASSES[c], r = el('div', 'cls'); r.style.setProperty('--c', k.color); const p = el('div', 'pic'); p.style.backgroundImage = `url(${pics[c]})`; const n = el('em', '', '0'); const nm = el('span', '', k.name); nm.append(el('i', '', ` · ${k.role}`)); r.append(p, nm, n); $('team').append(r); this.teamEls[c] = [r, n];
      const b = el('button', 'card'); b.type = 'button'; b.style.backgroundImage = `url(${pics[c]})`; b.title = k.desc; const s = el('span'); s.append(el('b', '', k.name), el('small', '', k.desc), el('small', 'role', k.role)); b.append(el('kbd', '', k.key), s); b.onclick = () => send(String(k.key)); $('cards').append(b); this.teamEls[c].push(b); }
    this.tip = el('p'); $('team').append(this.tip);
    for (const [a, b] of [['上下左右', '调防'], ['5', '大招'], ['破', '打断'], ['666', '祈祷']]) { const s = el('span'); s.append(el('u', '', a), b); $('cmds').append(s); }
    $('form').onsubmit = e => { e.preventDefault(); const v = $('msg').value.trim(); if (v) send(v); $('msg').value = ''; };
  }
  feed(user, text, { me, color, note, sys } = {}) {
    const d = el('div', sys ? 'sys' : me ? 'me' : ''); if (sys) d.textContent = text; else { const b = el('b', '', user); if (color) b.style.setProperty('--c', color); d.append(b, text); if (note) d.append(el('small', '', note)); }
    const f = $('feed'); f.append(d); while (f.children.length > 14) f.firstChild.remove();
  }
  // 大招特写：真实玩家必播，模拟观众限频
  cutin(h) {
    const now = performance.now(), me = !h.bot; if (!me && now < (this.cutT || 0)) return; this.cutT = now + (me ? 1600 : 6500); const c = CLASSES[h.cls], r = $('cutin');
    r.style.setProperty('--c', c.color); const p = el('div', 'pic'); p.style.backgroundImage = `url(${this.pics[h.cls]})`; const t = el('div', 'txt'); t.append(el('b', '', c.skill), el('span', '', h.user)); r.replaceChildren(p, t); r.classList.remove('show'); void r.offsetWidth; r.classList.add('show');
  }
  streak() { // 全队连斩
    const now = performance.now(); this.kn = now - (this.kt || 0) < 2200 ? this.kn + 1 : 1; this.kt = now; if (this.kn < 8) return; const s = $('streak'); s.replaceChildren(el('b', '', this.kn), el('span', '', this.kn >= 40 ? '势不可挡' : this.kn >= 20 ? '大杀四方' : '连斩')); s.classList.remove('show'); void s.offsetWidth; s.classList.add('show');
  }
  banner(h, p) { const b = $('banner'); b.replaceChildren(el('h2', '', h), el('p', '', p)); b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
  handle(e) {
    switch (e.t) {
      case 'reset': $('result').hidden = true; this.banner('集结勇士', '发送 1 2 3 4 选择职业加入战场'); break;
      case 'wave': this.banner(`第 ${e.n} 波 · ${e.w.title}`, e.w.hint); break; case 'clear': this.banner('守住了!', '阵亡者复活 · 可发 1-4 转职'); break;
      case 'doom': $('banner').classList.remove('show'); break;
      case 'rage': this.banner('亡者狂暴', '战斗拖得太久 敌人越来越强'); break;
      case 'nova': this.banner('女神降福', '圣光席卷战场'); break; case 'doomEnd': this.banner(e.ok ? '禁咒已打断!' : '禁咒降临…', e.ok ? '领主陷入眩晕 全力输出' : '女神与勇士遭受重创'); break;
      case 'ult': this.cutin(e.h); break; case 'die': this.streak(); break;
      case 'join': if (!e.swapped) this.feed('', `${e.h.user} 化身${CLASSES[e.h.cls].name}`, { sys: 1 }); break;
      case 'over': this.result(e.won); break;
    }
  }
  result(won) {
    const s = this.sim, r = $('result'), top = [...s.heroes.values()].sort((a, b) => b.score - a.score).slice(0, 3), v = el('div', 'mvps');
    for (const h of [top[1], top[0], top[2]]) if (h) { const m = el('div', 'mvp'), p = el('div', 'pic'); p.style.backgroundImage = `url(${this.pics[h.cls]})`; m.append(p, el('b', '', h.user), el('em', '', `${Math.round(h.score)} 功勋`)); v.append(m); }
    const b = el('button', '', '再来一局'); b.onclick = () => { s.timer = 0; }; this.again = b; r.className = won ? '' : 'lose';
    r.replaceChildren(el('h2', '', won ? '圣域永存' : '女神陨落'), el('p', '', won ? `八波亡灵尽数伏诛，共击杀 ${s.kills}` : `坚守至第 ${s.wave} 波，共击杀 ${s.kills}`), v, b); r.hidden = false; $('doom').hidden = true;
  }
  update() {
    const s = this.sim, g = s.goddess, k = g.hp / g.max;
    sx($('gHp'), k); sx($('gLag'), k); $('gHp').className = k < 0.3 ? 'low' : ''; sx($('gGrace'), g.grace); $('gNum').textContent = `${Math.ceil(g.hp)} / ${g.max}`;
    $('waveNo').textContent = s.wave ? `${s.wave} / ${WAVES.length}` : '序章'; $('waveName').textContent = s.wave ? WAVES[s.wave - 1].title : '集结勇士';
    if (s.phase === 'wave') { $('clock').textContent = s.enemies.length + s.queue.length; $('clockLab').textContent = '剩余敌人'; } else { $('clock').textContent = Math.max(0, Math.ceil(s.timer)); $('clockLab').textContent = s.phase === 'prep' ? '秒后开战' : s.phase === 'break' ? '下一波' : '新的一局'; }
    if (this.again && s.phase === 'over') this.again.textContent = `再来一局（${Math.ceil(s.timer)}）`;
    $('stage').classList.toggle('fight', s.phase === 'wave' && s.heroes.has(ME)); // 参战后职业卡收起，让出战场
    if (k < 0.3 && s.phase === 'wave') { if (!this.warned) { this.warned = 1; this.banner('女神危急', '回防中央 发 666 祈求神恩'); } } else if (k > 0.45) this.warned = 0;
    const miss = [], me = s.heroes.get(ME); for (const c of CLASS_IDS) { const n = s.count(c), [r, e, b] = this.teamEls[c]; e.textContent = n; r.classList.toggle('none', !n); b.classList.toggle('mine', me?.cls === c); if (!n) miss.push(CLASSES[c].name); }
    this.tip.className = miss.length ? '' : 'on'; this.tip.textContent = miss.length ? (miss.length === 4 ? '等待勇士加入' : `缺少 ${miss.join('、')}`) : '神圣同盟 · 全队伤害 +15%';
    const b = s.enemies.find(e => ENEMIES[e.type].boss); $('boss').hidden = !b; if (b) { $('bossName').textContent = ENEMIES.boss.name; $('bossPct').textContent = `${Math.ceil(b.hp / b.max * 100)}%`; sx($('bossHp'), b.hp / b.max); }
    $('doom').hidden = !s.doom; if (s.doom) { sx($('doomT'), s.doom.t / s.doom.max); $('doomN').textContent = `${s.doom.users.size} / ${s.doom.need} 人响应`; }
    const top = [...s.heroes.values()].sort((a, b) => b.score - a.score).slice(0, 5), key = top.map(h => h.user + Math.round(h.score / 5)).join(); if (key !== this.rk) { this.rk = key; const h = el('h3', '', '功勋榜'); $('rank').replaceChildren(h, ...top.map((p, i) => { const d = el('div'); const n = el('span', '', p.user); n.style.color = CLASSES[p.cls].color; d.append(el('i', '', i + 1), n, el('span', '', Math.round(p.score))); return d; })); }
  }
}

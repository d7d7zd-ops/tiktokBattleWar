// 弹幕层。以后接 TikTok 只需再写一个同样会调用 emit({user, text}) 的数据源，游戏逻辑不用改。
import { CLASS_IDS, GATES } from './config.js';

const JOIN = [
  ['paladin', /^(1|骑士|圣骑士?|坦克|knight|paladin|tank)$/i], ['mage', /^(2|法师|秘法师|魔法师|mage|wizard)$/i],
  ['ranger', /^(3|游侠|弓箭手|射手|ranger|archer)$/i], ['priest', /^(4|祭司|圣祭司|牧师|奶妈|priest|healer)$/i],
];
const MOVE = [/^(上|北|北门|up|n|north)$/i, /^(右|东|东门|right|e|east)$/i, /^(下|南|南门|down|s|south)$/i, /^(左|西|西门|left|w|west)$/i];

export function parse(raw) {
  const t = String(raw).trim().replace(/[!！。~～\s]+$/g, '');
  for (const [cls, re] of JOIN) if (re.test(t)) return { type: 'join', cls };
  const g = MOVE.findIndex(re => re.test(t));
  if (g >= 0) return { type: 'move', gate: g };
  if (/^(5|大招|放大|技能|ult|skill)$/i.test(t)) return { type: 'ult' };
  if (/^(破+|打断|7|break|stop)$/i.test(t)) return { type: 'break' };
  if (/^(自由|自动|auto)$/i.test(t)) return { type: 'free' };
  if (/^(6{2,}|加油|守护女神|女神|祈祷|❤+|♥+|pray|go)$/i.test(t)) return { type: 'pray' };
  return { type: 'chat' };
}

const NAMES = ['Aria_Moon', 'KingLeo', '小鱼干', 'nightowl', 'Sofia.x', '暴走萝莉', 'DragonBen', 'mika♪', 'Tommy77', '月下独酌', 'LunaStar', 'el_mateo',
  '咸鱼翻身', 'Frostbyte', 'Rosé', 'OldWarrior', '阿尔萨斯', 'Pixie', 'jayden_k', '奶茶不加糖', 'Valkyra', 'Captain.O', '风起', 'ZeroTwo', 'Yuki', 'BigMac',
  '守夜人', 'Nova', 'hugo.b', '兽人永不为奴', 'Eloise', 'Raven', '北极星', 'MisterT', 'Ivy', '星尘', 'Kenji', 'olivia_r', '老王', 'Zephyr'];
const CHAT = ['女神好美', '来了来了', 'this looks amazing', '骑士顶住!', '奶我一口', 'lets gooo', '法师输出好高', '守住啊', 'noob team 😂', '这波稳了', '前排!', 'healer pls'];
const pick = a => a[Math.random() * a.length | 0];

export class SimulatedDanmaku {
  constructor(sim, emit) { this.sim = sim; this.emit = emit; this.target = 16; this.enabled = true; this.t = 1; this.pool = [...NAMES].sort(() => Math.random() - 0.5); this.pending = []; }
  // 模拟观众：补位 → 应对首领 → 放技能 → 调防 → 闲聊
  update(dt) {
    for (const p of this.pending) if ((p.t -= dt) <= 0) this.emit({ user: p.user, text: p.text, bot: true });
    this.pending = this.pending.filter(p => p.t > 0);
    if (!this.enabled) return;
    if ((this.t -= dt) > 0) return;
    const s = this.sim, bots = [...s.heroes.values()].filter(h => h.bot);
    this.t = (s.phase === 'prep' ? 0.55 : 0.9) * (0.5 + Math.random());
    if (s.phase === 'over') { if (Math.random() < 0.4) this.say(pick(NAMES), s.won ? pick(['赢了!!', 'GG', '666']) : pick(['再来一把', '差一点', 'gg'])); return; }
    if (s.heroes.size < this.target) {
      const user = this.pool.find(n => !s.heroes.has(n));
      if (user) {
        // 大多补最缺的职业，偶尔随性
        const need = { paladin: 3, mage: 3.2, ranger: 3.2, priest: 2.2 };
        const cls = Math.random() < 0.2 ? pick(CLASS_IDS) : CLASS_IDS.reduce((a, b) => s.count(a) / need[a] <= s.count(b) / need[b] ? a : b);
        return this.say(user, pick({ paladin: ['1', '骑士', 'knight'], mage: ['2', '法师', 'mage'], ranger: ['3', '游侠', 'ranger'], priest: ['4', '祭司', 'priest'] }[cls]));
      }
    }
    if (!bots.length) return;
    const r = Math.random();
    const ready = bots.filter(h => h.ult >= 1 && !h.dead);
    if (ready.length && s.enemies.length > 4 && r < 0.6) return this.say(pick(ready).user, pick(['大招', '5', 'ult']));
    if (r < 0.72 && s.phase === 'wave') return this.say(pick(bots).user, pick(['666', '加油', '❤❤', 'pray']));
    if (r < 0.78 && s.phase === 'wave') { const th = s.threat(); const g = th.indexOf(Math.max(...th)); return this.say(pick(bots).user, pick([GATES[g].short, ['上', '右', '下', '左'][g]])); }
    if (r < 0.9) this.say(pick(bots).user, pick(CHAT));
  }
  onDoom() { // 首领读条：观众陆续响应
    for (const h of this.sim.heroes.values()) if (h.bot && Math.random() < 0.62) this.pending.push({ t: 1 + Math.random() * 6, user: h.user, text: pick(['破', '破!', 'break', '破破破']) });
  }
  say(user, text) { this.emit({ user, text, bot: true }); }
}

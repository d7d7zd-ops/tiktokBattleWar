// 无头平衡测试：混编应能通关，缺职业应明显吃力
import { Sim } from '../src/sim.js';
import { SimulatedDanmaku, parse } from '../src/danmaku.js';
import assert from 'node:assert';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

assert.equal(parse('1').cls, 'paladin'); assert.equal(parse(' 法师! ').cls, 'mage'); assert.equal(parse('ARCHER').cls, 'ranger');
assert.equal(parse('左').gate, 3); assert.equal(parse('破!').type, 'break'); assert.equal(parse('666').type, 'pray'); assert.equal(parse('<b>1').type, 'chat');

function game(comp) {
  const s = new Sim(); const d = new SimulatedDanmaku(s, ({ user, text }) => s.command(user, parse(text), true));
  d.target = 0; let i = 0;
  for (const [c, n] of Object.entries(comp)) for (let k = 0; k < n; k++) s.command('p' + i++, { type: 'join', cls: c }, true);
  let t = 0; while (s.phase !== 'over' && t < 1500) { s.step(0.05); d.update(0.05); for (const e of s.events) if (e.t === 'doom') d.onDoom(); s.events.length = 0; t += 0.05; }
  return { won: s.won, wave: s.wave, t, hp: s.goddess.hp / s.goddess.max };
}
const N = +(process.argv[2] || 10);
const comps = {
  '混编 4': { paladin: 1, mage: 1, ranger: 1, priest: 1 }, '混编 8': { paladin: 2, mage: 2, ranger: 2, priest: 2 }, '混编 16': { paladin: 4, mage: 5, ranger: 4, priest: 3 }, '混编 30': { paladin: 8, mage: 8, ranger: 8, priest: 6 },
  '全骑士 12': { paladin: 12 }, '全法师 12': { mage: 12 }, '全游侠 12': { ranger: 12 }, '全祭司 12': { priest: 12 },
  '缺骑士 12': { mage: 4, ranger: 5, priest: 3 }, '缺法师 12': { paladin: 4, ranger: 5, priest: 3 }, '缺游侠 12': { paladin: 4, mage: 5, priest: 3 }, '缺祭司 12': { paladin: 4, mage: 4, ranger: 4 }, '混编 12': { paladin: 3, mage: 3, ranger: 3, priest: 3 },
};
const row = c => { const r = Array.from({ length: N }, () => game(c)), av = f => r.reduce((a, x) => a + f(x), 0) / N; return { w: av(x => +x.won), wave: av(x => x.wave), t: av(x => x.t) / 60, hp: av(x => x.hp) * 100 }; };
if (!isMainThread) { for (const k of workerData) parentPort.postMessage([k, row(comps[k])]); process.exit(); }

const res = {}, W = Math.min(4, availableParallelism()), names = Object.keys(comps);
await Promise.all(Array.from({ length: W }, (_, i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { argv: [N], workerData: names.filter((_, k) => k % W === i) })
  .on('message', ([k, r]) => { res[k] = r.w; console.log(k.padEnd(10), `胜率 ${(r.w * 100).toFixed(0)}%`.padEnd(10), `平均波次 ${r.wave.toFixed(1)}`, `时长 ${r.t.toFixed(1)}分`, `女神血量 ${r.hp.toFixed(0)}%`); }).on('error', no).on('exit', ok))));
for (const k of Object.keys(res)) {
  if (k.startsWith('混编')) assert(res[k] >= (k === '混编 4' ? 0.3 : 0.6), `${k} 应大概率通关`);
  else if (k.startsWith('全')) assert(res[k] <= 0.1, `${k} 不应通关`);
  else assert(res[k] <= res['混编 12'] - 0.2, `${k} 应明显弱于混编`);
}
console.log('OK');

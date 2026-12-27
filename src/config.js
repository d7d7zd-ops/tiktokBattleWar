// 所有玩法数值都在这里，方便调平衡
export const GATES = [
  { id: 0, name: '北门', short: '北', x: 0, z: -19 },
  { id: 1, name: '东门', short: '东', x: 10.4, z: 0 },
  { id: 2, name: '南门', short: '南', x: 0, z: 17 },
  { id: 3, name: '西门', short: '西', x: -10.4, z: 0 },
];
for (const g of GATES) { g.len = Math.hypot(g.x, g.z); g.dx = g.x / g.len; g.dz = g.z / g.len; }

export const CLASSES = {
  paladin: {
    key: 1, name: '圣骑士', role: '守护', desc: '嘲讽敌人 · 破除重甲', skill: '神圣壁垒', color: '#f2c14e',
    hp: 560, dmg: 20, cd: 1.1, range: 1.9, speed: 3.6, reduce: 0.45, taunt: 4.6, type: 'phys', front: 0.46,
  },
  mage: {
    key: 2, name: '秘法师', role: '群攻', desc: '范围爆破 · 施加印记', skill: '陨星坠落', color: '#a779ff',
    hp: 190, dmg: 21, cd: 1.75, range: 8.5, speed: 3.1, reduce: 0, splash: 2.1, type: 'magic', front: 0.27,
  },
  ranger: {
    key: 3, name: '游侠', role: '狙击', desc: '克制飞行 · 引爆印记', skill: '破魔箭雨', color: '#5fd38a',
    hp: 230, dmg: 27, cd: 1.0, range: 11, speed: 3.8, reduce: 0.05, type: 'pierce', front: 0.25,
  },
  priest: {
    key: 4, name: '圣祭司', role: '治疗', desc: '治疗同伴 · 复活阵亡', skill: '圣光普照', color: '#ff9fb2',
    hp: 240, dmg: 9, heal: 34, cd: 1.35, range: 9, speed: 3.2, reduce: 0.05, type: 'holy', front: 0.22,
  },
};
export const CLASS_IDS = Object.keys(CLASSES);

// resist：各伤害类型的承伤倍率 —— 职业互相依赖的核心
export const ENEMIES = {
  minion:  { name: '骸骨仆从', hp: 62,  dmg: 9,  cd: 1.3, range: 1.6, speed: 1.75, resist: { pierce: 0.25, holy: 0.5, phys: 0.55 }, score: 10 },
  warrior: { name: '骸骨重甲', hp: 230, dmg: 24, cd: 1.7, range: 1.8, speed: 1.35, armor: 0.8, resist: { holy: 0.35 }, score: 30 },
  rogue:   { name: '骸骨刺客', hp: 92,  dmg: 20, cd: 1.0, range: 1.6, speed: 2.9, sneaky: true, resist: { magic: 0.4, phys: 0.7, holy: 0.5 }, score: 25 },
  necro:   { name: '亡灵巫师', hp: 130, dmg: 17, cd: 2.1, range: 9.5, speed: 1.45, caster: true, resist: { magic: 0.3, holy: 0.5 }, score: 40 },
  wraith:  { name: '怨灵',     hp: 84,  dmg: 17, cd: 1.4, range: 1.8, speed: 2.05, sneaky: true, flying: true, resist: { phys: 0, pierce: 1.3, holy: 0.6 }, score: 25 },
  boss:    { name: '骸骨领主·莫尔迦', hp: 2600, dmg: 60, cd: 2.4, range: 3.1, speed: 1.0, armor: 0.5, boss: true, resist: { holy: 0.5 }, score: 400 },
};

export const GODDESS_HP = 2600;
export const WAVES = [
  { title: '亡者初醒', hint: '仆从来袭 · 法师清场', gates: 2, mix: { minion: 18 } },
  { title: '铁骸进军', hint: '重甲需骑士破甲', gates: 2, mix: { minion: 14, warrior: 4 } },
  { title: '暗影疾行', hint: '刺客直扑女神 · 游侠拦截', gates: 3, mix: { minion: 14, rogue: 7, warrior: 2 } },
  { title: '怨灵之潮', hint: '怨灵免疫近战 · 远程集火', gates: 3, mix: { minion: 14, wraith: 11, warrior: 3 } },
  { title: '莫尔迦降临', hint: '首领施法时 发送「破」打断', gates: 4, mix: { minion: 18, warrior: 3, boss: 1 } },
  { title: '禁咒吟唱', hint: '巫师远程攻击 · 游侠优先', gates: 4, mix: { minion: 18, necro: 7, warrior: 5, rogue: 3 } },
  { title: '四门齐破', hint: '四面受敌 · 发「上下左右」调防', gates: 4, mix: { minion: 30, warrior: 6, rogue: 6, wraith: 9, necro: 4 } },
  { title: '终焉之战', hint: '守住女神 · 迎战领主', gates: 4, mix: { minion: 30, warrior: 7, rogue: 5, wraith: 8, necro: 4, boss: 1 } },
];
export const MAX_HEROES = 36;
export const PREP_TIME = 18;      // 开局招募
export const BREAK_TIME = 9;      // 波次间隔
export const ULT_TIME = 26;       // 大招充能秒数
export const RESPAWN = 16;

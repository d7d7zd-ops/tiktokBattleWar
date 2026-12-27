// 从 KayKit Skeletons (CC0) 源包生成精简模型：node tools/build-assets.mjs <源包 addons/kaykit_character_pack_skeletons 目录>
import { copyFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { resample, prune, dedup, quantize } from '@gltf-transform/functions';

const src = process.argv[2];
if (!src) { console.error('用法: npm run assets -- <源包目录>'); process.exit(1); }
const out = new URL('../public/models/', import.meta.url).pathname;
const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
const KEEP = new Set(['Idle', 'Idle_Combat', 'Walking_A', 'Walking_D_Skeletons', 'Running_A', 'Running_B',
  '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Spin',
  'Dualwield_Melee_Attack_Slice', 'Block', 'Block_Attack', 'Cheer', 'Death_A', 'Death_C_Skeletons', 'Hit_A', '2H_Ranged_Shoot', '2H_Ranged_Aiming',
  'Spellcast_Shoot', 'Spellcast_Raise', 'Spellcast_Long', 'Spellcasting', 'Spellcast_Summon', 'Spawn_Ground_Skeletons', 'Spawn_Air', 'Taunt', 'Unarmed_Melee_Attack_Punch_A']);
for (const n of ['Minion', 'Warrior', 'Rogue', 'Mage']) {
  const doc = await io.read(`${src}/Characters/gltf/Skeleton_${n}.glb`);
  for (const a of doc.getRoot().listAnimations()) {
    if (n !== 'Minion' || !KEEP.has(a.getName())) { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose(); continue; }
    // IK 控制骨骼不参与蒙皮；位移只保留髋部；不需要缩放轨道
    for (const c of a.listChannels()) {
      const node = c.getTargetNode()?.getName() || '', p = c.getTargetPath();
      if (/IK|control|root/.test(node) || p === 'scale' || (p === 'translation' && node !== 'hips')) { const s = c.getSampler(); c.dispose(); s.dispose(); }
    }
  }
  doc.getRoot().listTextures().forEach(t => t.dispose()); // 贴图单独存为 PNG，全员共用
  await doc.transform(resample(), dedup(), prune({ keepLeaves: true, keepAttributes: true }), quantize({ pattern: /^(NORMAL|TEXCOORD|JOINTS|WEIGHTS)(_\d+)?$/ }));
  await io.write(`${out}skel_${n.toLowerCase()}.glb`, doc);
}
copyFileSync(`${src}/Textures/skeleton_texture.png`, `${out}skeleton.png`);
for (const n of ['Axe', 'Blade', 'Shield_Large_A', 'Staff']) {
  const doc = await io.read(`${src}/Assets/gltf/Skeleton_${n}.gltf`);
  doc.getRoot().listTextures().forEach(t => t.dispose()); // 贴图与角色共用
  await doc.transform(prune({ keepAttributes: true }));
  await io.write(`${out}w_${n.toLowerCase()}.glb`, doc);
}

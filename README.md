# 女神守卫战（试玩 demo）

three.js 弹幕互动守卫游戏。观众发弹幕选职业加入，合作守护云海浮岛中央的女神，抵御 8 波亡灵。目前弹幕为本地模拟，未接 TikTok，未加礼物。

```bash
npm install
npm run dev
```

URL 参数：`?live` 9:16 直播竖屏，`?n=20` 模拟观众数，`?speed=2` 倍速。

## 弹幕指令

| 弹幕 | 作用 |
|---|---|
| `1` / 骑士 / knight | 圣骑士：嘲讽、破除重甲 |
| `2` / 法师 / mage | 秘法师：范围伤害、击穿骸群、施加奥术印记 |
| `3` / 游侠 / ranger | 游侠：克制怨灵和巫师，引爆印记造成双倍伤害 |
| `4` / 祭司 / priest | 圣祭司：治疗，加速复活 |
| `上` `下` `左` `右` | 固定防守一路；`自由` 恢复自动支援 |
| `5` / 大招 | 充能满后释放 |
| `破` / break | 首领读条时，需约 35% 玩家一起发送才能打断 |
| `666` / 加油 | 积攒神恩，满后女神全场清算 |

## 代码结构

- `src/config.js` 全部数值　`src/sim.js` 纯逻辑（无渲染依赖）
- `src/danmaku.js` 指令解析 + 模拟弹幕源。接 TikTok 时另写一个数据源，同样调用 `emit({ user, text })` 即可
- `src/gfx/` 场景、女神、英雄、特效、镜头　`src/hud.js` 界面　`src/audio.js` 合成音效
- `npm test` 无头平衡测试：混编应能通关，单一职业必败，缺职业胜率明显下降

## 素材

骷髅敌人与骨骼动画：[KayKit Skeletons](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0)（Kay Lousberg，CC0）。`npm run assets -- <源包目录>` 可重新生成。英雄、女神、场景、特效均为代码建模。

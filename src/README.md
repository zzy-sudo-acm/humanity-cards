# HUMANITY Cards 源码导航

从任务对应的入口读起。演出、工艺都按人物独立，查一个人物时，先在 data/charactersCatalog.ts 确认人物 ID、cardCraftId 和 revealCinematicId。

| 要改什么 | 先读 | 再按需看 |
| --- | --- | --- |
| 导航、页面切换、全局弹层 | components/HumanityApp.tsx | components/deferredView.tsx、components/deferredCards.ts |
| 撕包、翻牌、切页恢复、结果 | reveal/packRevealFlow.ts | components/DrawStageView.tsx、reveal/PackUnsealStage.tsx、reveal/StandardTierRevealStage.tsx |
| 卡包价格、保底、剩余池 | config/packs.ts、engine/packDraw.ts | hooks/useMuseumGameState.ts 里的 getPackAccess 和 openPack |
| 存档、导入和旧版兼容 | engine/museumSave.ts | hooks/useMuseumGameState.ts 里的 transactSave、withSave、importSaveJson |
| 领取奖励、弹窗和称号 | hooks/useMuseumGameState.ts | data/charactersCatalog.ts、components/CelebrationOverlay.tsx |
| UR 演出 | reveal/revealRegistry.ts、reveal/useRevealDirector.ts | reveal/cinematics/对应人物RevealStage.tsx、engine/urSoundThemes.ts |
| 演出计时、跳过、清理 | reveal/cinematics/shared/useUrTimeline.ts | 同目录 UrCinematicShell.tsx、reveal/cameraRig.ts |
| SSR 和 EX 演出 | reveal/cinematics/SsrDomainRevealStage.tsx、AnomalyExRevealStage.tsx | engine/ssrSoundThemes.ts、engine/soundEngine.ts |
| 3D 卡面、翻转、背面雷达图 | components/CharacterCard3D.tsx、CharacterCardBack.tsx | cards/cardCraftRegistry.ts、cards/CraftLayers.tsx、cards/crafts/对应人物URCraft.tsx |
| SSR、SR、R、N 工艺 | cards/ssr/ssrCraftFactory.tsx、cards/standard/standardCraftFactory.tsx | 对应目录的 profiles 和图案文件 |
| 图鉴与放映室 | components/CollectionVaultView.tsx、UrTheaterModal.tsx | components/dev/UrDebugStudioModal.tsx 仅供开发 |
| 星图位置、选中、绘制 | engine/constellationLayout.ts、hooks/useConstellationSelection.ts | components/BondConstellationGraph.tsx、engine/constellationCurves.ts、engine/constellationWebGL.ts |

## 修改时需要保持的行为

- 抽卡页切换标签时保留实例。切出后的恢复、事件过期检查与跳过逻辑看 packRevealFlow 和 DrawStageView，勿重复扣款或再次发卡。
- 新的演出入口沿用动态导入。普通卡、图鉴与放映室共用完整卡面，首屏入口通过 deferredCards 按需取用。不要从首屏直接导入包含全部卡面工艺的模块。
- UR 的每个关键帧、声音、相机冲击与粒子外形由人物文件控制。共享时钟用真实秒数触发事件，物理步长限制在 1–50 ms。绘制回调返回 false 后清画布并停帧。每次演出自己的粒子数组只放在 effect 内。
- 相机容器带缩放，Canvas 每帧测量显示尺寸。替换为只监听布局变化前，先验证镜头运动下的清晰度和对齐。
- 保存版本为 v2。解析与迁移是纯数据操作，浏览器存储和跨标签同步留在 Hook。旧存档的已领取奖励和已确认弹窗是两组不同状态。

## 验证入口

在仓库根目录运行。以下命令均在本地执行。浏览器脚本默认使用 Windows Chrome，也可通过 CHROME_PATH 指定浏览器路径。

| 场景 | 命令 |
| --- | --- |
| 类型、生产构建 | `pnpm typecheck`、`pnpm build` |
| 人物、图片、25 种卡包、旧存档 | `node scripts/verify-phase3.mjs` |
| 抽卡状态转换 | `node scripts/verify-pack-reveal.mjs` |
| 奖励与完整收集 | `node scripts/simulate-economy.mjs` |
| 卡面静态输出与肖像文件 | `node scripts/verify-card-markup.mjs` |
| 构建后桌面与窄屏抽卡 | `node scripts/verify-draw-browser.mjs` |
| 构建后领取等级、羁绊与成就奖励 | `node scripts/verify-rewards.mjs` |
| 构建后全部 UR 播放 | `node scripts/verify-theater.mjs`，可用 `node scripts/verify-theater.mjs dist skip` 单测跳过 |
| 文件、重复片段、模块图、构建体积 | `node scripts/audit-source.mjs` |
| 构建后首屏和翻卡 | `node scripts/bench-startup.mjs`、`node scripts/bench-card.mjs` |

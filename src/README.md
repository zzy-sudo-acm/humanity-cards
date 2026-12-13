# HUMANITY Cards 源码导航

从任务对应的入口读起。演出、工艺都按人物独立，查一个人物时，先在 `data/charactersCatalog.ts` 确认人物 ID、`cardCraftId` 和 `revealCinematicId`。

| 要改什么 | 先读 | 再按需看 |
| --- | --- | --- |
| 导航、页面切换、全局弹层 | `components/HumanityApp.tsx` | `components/deferredView.tsx`、`components/deferredCards.ts` |
| 撕包、翻牌、切页恢复、结果 | `reveal/packRevealFlow.ts` | `components/DrawStageView.tsx`、`reveal/PackUnsealStage.tsx`、`reveal/StandardTierRevealStage.tsx` |
| 卡包价格、保底、剩余池 | `config/packs.ts`、`engine/packDraw.ts` | `hooks/useMuseumGameState.ts` 里的 `getPackAccess` 和 `openPack` |
| 存档、导入和旧版兼容 | `engine/museumSave.ts` | `hooks/useMuseumGameState.ts` 里的 `transactSave`、`withSave`、`importSaveJson` |
| 领取奖励、弹窗和称号 | `hooks/useMuseumGameState.ts` | `data/charactersCatalog.ts`、`components/CelebrationOverlay.tsx` |
| UR 演出注册与调度 | `reveal/revealRegistry.ts`、`reveal/useRevealDirector.ts` | `reveal/cinematics/<人物>RevealStage.tsx`、`engine/urSoundThemes.ts` |
| UR 演出共享控制、帧循环与舞台壳 | `reveal/cinematics/shared/useUrStageController.ts`、`useUrTimeline.ts` | 同目录 `UrCinematicShell.tsx`、`urCanvasPrimitives.ts`、`reveal/cameraRig.ts`、`reveal/particleEngine.ts` |
| SSR 和 EX 演出 | `reveal/cinematics/SsrDomainRevealStage.tsx`、`AnomalyExRevealStage.tsx` | `engine/ssrSoundThemes.ts`、`engine/soundEngine.ts` |
| 3D 卡面交互、正面原语与缩略图 | `components/CharacterCard3D.tsx`、`CharacterCardFront.tsx`、`CharacterCardThumbnail.tsx` | `components/CharacterCardBack.tsx`、`components/deferredCards.ts` |
| UR 工艺动态分包、预加载与缓存 | `cards/urCraftLoaders.ts`、`cards/cardCraftRegistry.ts` | `cards/CraftLayers.tsx`、`cards/crafts/<人物>URCraft.tsx`、`vite.config.ts` |
| SSR、SR、R、N 工艺与镀金流光 | `cards/ssr/ssrCraftFactory.tsx`、`cards/standard/standardCraftFactory.tsx` | `cards/GildedFoilStampOverlay.tsx`、`cards/svgAssetCache.ts`、`styles/newtonPreview.css` |
| 145 张 Q 版人物插画 | `cards/chibi/ChibiPortraitArt.tsx`、`cards/chibi/chibiProfiles.ts` | `cards/svgAssetCache.ts` |
| 图鉴与放映室 | `components/CollectionVaultView.tsx`、`UrTheaterModal.tsx` | `components/dev/UrDebugStudioModal.tsx` 仅供开发 |
| 文明星图布局、渲染与侧栏 | `engine/constellationLayout.ts`、`engine/constellationRenderer.ts`、`components/BondConstellationGraph.tsx` | `engine/constellationWebGL.ts`、`engine/constellationCurves.ts`、`hooks/useConstellationSelection.ts`、`components/constellation/ConstellationDossierSidebar.tsx` |

## 修改时需要保持的行为

- 抽卡页切换标签时保留实例。切出后的恢复、事件过期检查与跳过逻辑看 `packRevealFlow` 和 `DrawStageView`，勿重复扣款或再次发卡。
- 18 套 UR 工艺按人物拆分为独立动态块，入口隔离在 `cards/urCraftLoaders.ts`（严禁从首页入口直接导入 `cardCraftRegistry.ts` 以免将 SSR/标准工艺工厂打入首屏）。SSR 校验由 `vite.config.ts` 的 `virtual:ur-craft-bootstrap` 插件同步预装，无需修改校验脚本。
- 缩略图走无交互的 `CharacterCardThumbnail` + 共享正面原语 `CharacterCardFront`，避免在图鉴中挂载 3D 弹簧与卡背 DOM；图鉴 `content-visibility: auto` 容器需保留 `contain-intrinsic-size` 样式。
- Q 版插画与 24K 镀金底纹通过 `cards/svgAssetCache.ts` 缓存为 SVG `<img>` 纹理，浏览器下使用 Blob URL、SSR 下自动回退 UTF-8 Data URI。项目不加载外部 Web 字体，如未来引入自定义网络字体需复核 SVG `<img>` 字体隔离影响。
- UR 演出的每个关键帧、声音、相机冲击与粒子外形由人物文件独立控制。连续背景遮罩/破晓/光晕/手稿淡入淡出由 `useUrStageController` 直接写 DOM ref 驱动，避免 rAF 中触发 React 重渲染；`useUrTimeline` 通过 `ResizeObserver` 监听画布真实布局尺寸，避免 `CameraRig` 缩放时每帧重建 GPU 画布缓冲。
- 文明星图由 WebGL 背景 + 3 层叠置 2D Canvas 组成（静态底图、动态特效、静态前景星体），按需唤醒 rAF 并在页面隐藏/离屏/减弱动态或低功耗静置时停帧。肖像圆徽与星冕使用 `ImageBitmap` 缓存，勿改回离屏 `HTMLCanvasElement`（Skia 跨画布同步较慢）。
- 保存版本为 v2。解析与迁移是纯数据操作，浏览器存储和跨标签同步留在 Hook。旧存档的已领取奖励和已确认弹窗是两组不同状态。

## 验证入口

在仓库根目录运行。以下命令均在本地执行。浏览器脚本默认使用 Windows Chrome，也可通过 `CHROME_PATH` 指定浏览器路径。

| 场景 | 命令 |
| --- | --- |
| 类型、生产构建 | `pnpm typecheck`、`pnpm build` |
| 人物、图片、25 种卡包、旧存档 | `node scripts/verify-phase3.mjs` |
| 抽卡状态转换 | `node scripts/verify-pack-reveal.mjs` |
| 奖励与完整收集 | `node scripts/simulate-economy.mjs` |
| 卡面静态输出与肖像文件 | `node scripts/verify-card-markup.mjs` |
| 构建后桌面与窄屏抽卡 | `node scripts/verify-draw-browser.mjs` |
| 构建后领取等级、羁绊与成就奖励 | `node scripts/verify-rewards.mjs` |
| 构建后全部 18 套 UR 播放 | `node scripts/verify-theater.mjs`（可用 `dist skip` 单测跳过） |
| 第二轮专项回归（UR 工艺分包、Q 版、镀金、星图停帧、窄屏） | `node scripts/verify-round2.mjs` |
| 文件、重复片段、模块图、构建体积 | `node scripts/audit-source.mjs` |
| 性能基准（首屏、翻卡、图鉴/镀金/星图/UR 综合基准） | `node scripts/bench-startup.mjs`、`scripts/bench-card.mjs`、`scripts/bench-round2.mjs` |

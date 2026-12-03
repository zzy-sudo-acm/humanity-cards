# HUMANITY — 人类群星闪耀时

以人类文明为主题的明亮博物馆美学纯前端虚拟收藏卡牌游戏。  
聚焦极简手稿纸桌台抽卡体验、25 款 3D 浮雕实体感卡包与双向撕包、牛顿旗舰级 3D 全息鎏金闪卡与五维破格档案、6.5 秒宇宙棱镜 UR/EX 出场演出，以及人物藏馆与互动羁绊星图。

---

## 核心模块结构

- **主界面（[src/components/HumanityApp.tsx](src/components/HumanityApp.tsx)）**：极简明亮博物馆三标签导航（抽卡 / 藏馆 / 星图与成就）与轻量顶栏 HUD。
- **抽卡桌台与出场特效（[src/components/DrawStageView.tsx](src/components/DrawStageView.tsx)）**：居中悬浮 3D 卡包、底部浮层货架抽屉、无缝卡包抽出动画、UR 异象突破、星河引力蓄力、光学三棱镜色散与超新星登场演出，支持一键试看牛顿 UR 演出与逐张翻牌。
- **3D 人物闪卡（[src/components/CharacterCard3D.tsx](src/components/CharacterCard3D.tsx)）**：以牛顿旗舰 UR 闪卡为美学基准，正面具备 3D 弹簧倾斜、24K 鎏金边框、衍射光栅与流光扫射，背面为手稿档案、五维超限突破雷达图与流光天赋徽章。
- **3D 浮雕卡包（[src/components/TactilePack3D.tsx](src/components/TactilePack3D.tsx)、[src/components/PackEmblem3D.tsx](src/components/PackEmblem3D.tsx)、[src/config/packs.ts](src/config/packs.ts)）**：25 款配置驱动卡包，8 种包装材质、真 3D 浮雕徽章与左右双向拖拽撕包交互。
- **人物藏馆与羁绊星图（[src/components/CollectionVaultView.tsx](src/components/CollectionVaultView.tsx)、[src/components/HonorsAndBondsView.tsx](src/components/HonorsAndBondsView.tsx)、[src/components/BondConstellationGraph.tsx](src/components/BondConstellationGraph.tsx)）**：20 位历史与异常人物图鉴（[src/data/charactersCatalog.ts](src/data/charactersCatalog.ts)）、馆长等级与成就、可拖拽互动羁绊连线星图及本地 JSON 存档导入导出（[src/hooks/useMuseumGameState.ts](src/hooks/useMuseumGameState.ts)）。
- **程序化 Web Audio 音效（[src/engine/soundEngine.ts](src/engine/soundEngine.ts)）**：零外部音频依赖，实时合成撕包、抽卡滑出、异象突破、棱镜折射与超新星登场音效。

---

## 本地运行与构建

```bash
pnpm install
pnpm run dev        # 启动本地开发服务器
pnpm run typecheck  # TypeScript 类型检查
pnpm run build      # 类型检查 + 生产构建 (dist/)
pnpm run preview    # 本地预览生产构建
```

## GitHub Pages 部署

项目已配置 `base: './'`（[vite.config.ts](vite.config.ts)）与自动部署工作流 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)，推送至 `main` 分支即可自动构建并发布至 GitHub Pages。

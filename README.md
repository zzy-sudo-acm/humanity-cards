# HUMANITY — 人类群星闪耀时

以人类文明为主题的明亮博物馆美学纯前端虚拟收藏卡牌游戏。  
聚焦极简手稿纸桌台抽卡体验、25 款 3D 浮雕实体感卡包与双向撕包、牛顿旗舰级 3D 全息鎏金闪卡与五维破格档案、6.5 秒宇宙棱镜 UR/EX 出场演出，以及人物藏馆与互动羁绊星图。

---

## 核心模块结构

- **主界面（[src/components/HumanityApp.tsx](src/components/HumanityApp.tsx)）**：极简明亮博物馆三标签导航（抽卡 / 藏馆 / 星图与成就）与轻量顶栏 HUD。
- **抽卡桌台与出场特效（[src/components/DrawStageView.tsx](src/components/DrawStageView.tsx)）**：居中悬浮 3D 卡包、底部浮层货架抽屉、无缝卡包抽出动画、UR 异象突破、星河引力蓄力、光学三棱镜色散与超新星登场演出，支持一键试看牛顿 UR 演出与逐张翻牌。
- **3D 人物闪卡（[src/components/CharacterCard3D.tsx](src/components/CharacterCard3D.tsx)）**：以牛顿旗舰 UR 闪卡为美学基准，正面具备 3D 弹簧倾斜、24K 鎏金边框、衍射光栅与流光扫射，背面为手稿档案、五维超限突破雷达图与流光天赋徽章。
- **3D 浮雕卡包（[src/components/TactilePack3D.tsx](src/components/TactilePack3D.tsx)、[src/components/PackEmblem3D.tsx](src/components/PackEmblem3D.tsx)、[src/config/packs.ts](src/config/packs.ts)）**：25 款配置驱动卡包，8 种包装材质、真 3D 浮雕徽章与左右双向拖拽撕包交互。
- **人物藏馆与羁绊星图（[src/components/CollectionVaultView.tsx](src/components/CollectionVaultView.tsx)、[src/components/HonorsAndBondsView.tsx](src/components/HonorsAndBondsView.tsx)、[src/components/BondConstellationGraph.tsx](src/components/BondConstellationGraph.tsx)）**：200 位历史与异常人物图鉴（[src/data/charactersCatalog.ts](src/data/charactersCatalog.ts)）、馆长等级与成就、可拖拽互动羁绊连线星图及本地 JSON 存档导入导出（[src/hooks/useMuseumGameState.ts](src/hooks/useMuseumGameState.ts)）。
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

## 第三阶段人物收藏

- 卡池包含 UR 18、SSR 35、SR 40、R 50、N 55、EX 2，共 200 位。SR、R、N 新条目使用原有样板工艺；阿达·洛芙莱斯沿用原档案 ID 并按名单归入 R。
- 一位人物只会入藏一次。同包与后续抽取均排除已入藏人物，先按剩余可用稀有度加权，再按领域、地域与年代加权。保底不足时保留库存与币。付费包遇到末期缩包时先显示实际张数和按比例向上取整的价格，无法拆满的奖励包保留在库存中。
- 本地存档和导入导出继续使用 v2。旧档的重复份数合并为一项收藏，已有材质和已经入账的币、经验、奖励均保留。馆藏币低于当前可拆的常驻口袋包价格时，可以继续领取原有津贴。
- 新增 140 张肖像的原文件、作者、许可或当代创作说明见[肖像与史料记录](public/portraits/phase3/credits.json)。132 张源自 Wikimedia Commons，8 张由项目使用 OpenAI ImageGen 创作，均在卡面标明“后世想象｜非历史肖像”。记录中的创作说明列出每张插画所用的提示要点。历史画像、纪念造像、争议归属和后世插图也注明了各自性质。
- 人物档案使用逐人资料入口及卡背注明的著作、论文、史籍或藏品来说明成就。正文中的“概述”使用编辑转述，签名栏是姓名或字号的排版文字。历史材料无法确认的年代用“约”或“不详”标示。本轮核对了原有肖像的文件路径和格式，逐图授权记录覆盖新增资源。

### 羁绊参考

- 黎曼、希尔伯特与哥德尔的关联属于两个研究问题。参见[希尔伯特原问题](https://mathshistory.st-andrews.ac.uk/Extras/Hilbert_Problems/)及[希尔伯特纲领](https://plato.stanford.edu/entries/hilbert-program/)。
- 布尔代数与继电器分析的联系见[香农论文档案](https://dspace.mit.edu/entities/publication/2dffdeb7-2862-4575-8a8e-b29fb59319e5)。图灵和香农在贝尔实验室的交流见[香农口述史](https://ethw.org/Oral-History%3AClaude_E._Shannon)。
- 傅里叶与拉格朗日、拉普拉斯的巴黎就学关系见[MacTutor 傅里叶传记](https://mathshistory.st-andrews.ac.uk/Biographies/Fourier/)。量子学派的关联见[哥本哈根大学尼尔斯·玻尔研究所](https://nbi.ku.dk/english/www/institute/History/The_Copenhagen_Interpretation/)。
- 中国算学的跨时代关联见[中国社会科学网](https://cssn.cn/skgz/bwyc/202403/t20240315_5738660.shtml)及各人物档案著作。李白和杜甫相识的记述见[央视《宗师列传》](https://www.youtube.com/watch?v=yaDMXscKmDg)，王维连线标示盛唐诗歌脉络。

第三阶段数据、资源、收集规则、存档和星图校验可运行 `node scripts/verify-phase3.mjs`。

## GitHub Pages 部署

项目已配置 `base: './'`（[vite.config.ts](vite.config.ts)）与自动部署工作流 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)，推送至 `main` 分支即可自动构建并发布至 GitHub Pages。

# AGENTS.md

给在本仓库工作的 AI 代理（含未来的我）的最小必要上下文。只写会影响判断的东西。

## 项目一句话

「全史库」：177 部中国古籍的阅读站。npm workspaces monorepo —— `apps/api`（Fastify + node:sqlite）、`apps/web`（Vite + React 19 + TS + Tailwind + Radix）、`packages/shared`（类型与领域常量）。

## 常用命令

```bash
npm install                 # 装依赖；workspace 的 prepare 会构建 shared
npm run dev                 # api:6167 + web:6166（Vite 代理 /api → 6167）
npm run typecheck           # shared + api + web 全量 tsc
npm run build               # shared → api → web（web 产物被 api 托管）
npm run audit:colors        # 配色卡口：核对每个 color/<opacity> 类是否真的生成（须在 build 之后跑，非 0 退出即不许发）
npm start                   # 生产：node apps/api/dist/server.js

# 单包
npm run dev -w @all-history/api
npm run dev -w @all-history/web
npm run build -w @all-history/web

# 抓取（断点续爬，已入库默认跳过）
npm run crawl -- --book songshi --from 1 --to 30
npm run crawl -- --cat 正史
npm run crawl -- --all [--force]

# 探测源站（新增书目前必跑，走真实适配器）
npm run probe -- https://www.zggdwx.com/songshi.html

# 字体切片（改了字体源或要加字体时跑；产出 public/fonts/*.woff2 + src/styles/fonts.css）
python tools/fonts/build-fonts.py
```

单测：**本项目不写测试用例**（用户明确要求）。验收靠 `npm run typecheck`、接口冒烟与浏览器实测。

## 关键路径

| 想改什么 | 改哪里 |
| --- | --- |
| 书目/分类/朝代 | `apps/api/books.json`（唯一事实源，前端不存书目） |
| 加书 / 换源 / 扩书目 | 先 `npm run probe -- <URL>`，流程见 `docs/catalog.md` |
| 接口 | `apps/api/src/routes/index.ts`（+ `lib/db.ts` 的查询） |
| 抓取规则 | `apps/api/src/lib/sources/{zggdwx,zdic,xuges}.ts` |
| 视觉基调 | `apps/web/tailwind.config.js` 色板 + `src/styles.css` |
| 动效 | `src/lib/motion.ts`（全站唯一来源，预设见 `docs/design.md` §7） |
| 滚动恢复 | `src/lib/scrollMemo.ts` + `src/hooks/useScrollRestore.ts` |
| 阅读器 | `src/routes/Reader.tsx` + `src/components/reader/*` |
| 竖排分页 | `src/hooks/usePaging.ts`（叶、滚轮、键盘）、`src/components/reader/PageTurn.tsx`（热区、书脚页码） |
| 竖排度量 | `src/lib/typography.ts`（列宽 = 字号 × 行高；列数 = 可用宽 ÷ 列宽，页宽必须是整数列） |
| 版式偏好 | `src/stores/prefs.ts`（键 `quanshi.v2`，`version` 变更需写迁移） |
| 立体书 | `src/components/Book3D.tsx` |
| 首页书脊墙 | `src/routes/Shelf.tsx` + `src/components/shelf/{SpineWall,CatRuler,JumpPanel,spine}.tsx`（设计见 `docs/design-v4-shelf.md`） |
| 前端常量 | `src/lib/constants.ts` |
| 领域常量（函序/朝代轴/卷次） | `packages/shared/src/index.ts` |

## 硬约束

1. **单文件 ≤300 行**。超了就拆：阅读器已拆为 `ReaderText / ReaderToolbar / ReaderToc / ReaderNav / NoteDrawer`。新增页面同样先拆再写。
2. **常量集中**。视图/交互常量进 `lib/constants.ts`；领域常量进 `packages/shared`。组件里不写魔法数字。
3. **前端零内嵌数据**。首页/书目/正文全部来自 `/api`；接口失败要显示原因与启动命令，**绝不回退到内置书目**（旧版因此出过"首页只剩 24 部"的事故）。
4. **编码 UTF-8 无 BOM**。Windows 下读写文件显式 `-Encoding utf8`；PowerShell 会吞掉含 `| > [ ]` 的单行 `node -e`，写 `.cjs` 脚本再执行。
5. **函序与朝代轴次序不可改**：正史→补史→编年→纪事本末→别史→政书→地理→史评→目录→传记→杂史→演义→小说→笔记→民国；朝代 上古→民国 25 节点。
6. **阅读偏好跨卷保持**：`layout/colSize/paperTone` 是全局偏好（zustand persist，键 `quanshi.v2`），不是某卷属性。
7. **位置用段落锚点**（`{ b: paraIndex }`），不存 `scrollLeft` 像素。竖排对齐 `right`，横排对齐 `top`。
8. **`paras` 下标是对外契约**：前端 `data-para`、批注 `block`、位置记忆共用，不可随意合并或重排段落。
9. **深底上的文字有对比度下限**：不用 `text-paper/2x~4x` 这类低透明度（在 `#1A3244` 上约 2:1，等于不可读）。次级用 `paper-dim #A9B3BC`，辅助用 `paper-mute #7C8894`，强调用 `zhu-lit #D0655A`。纸面上同理，最低 `ink/62`。
10. **立体书是 2D 分层，不是 `preserve-3d`**。任何带 `transform`/`opacity` 动画的祖先都会把真 3D 压平（书变薄、题签错位、卷数被裁）。同理，切页淡入只能用 CSS `.animate-page`，不能用 `motion.div` 包裹 `Outlet`。详见 `docs/design.md` §5。
11. **Tailwind 的 `border-<color>/<opacity>` 类在本项目不生成**（如 `border-ink/28` 会掉回 preflight 冷灰）。需要半透明边框时写内联 `rgba`。
12. **竖排的 `scrollLeft` 不能当位置用**。`vertical-rl` 容器的起点停在滚动区间一端（Chrome 是 `max`，多数引擎一致但语义是「从右往左」，一滚到底会被 clamp）；分页一律用「距起点距离」算，轴向挂载时探一次再记住。改 `usePaging` 前先看 `docs/design-ui.md` 的 REQ-042 段。
13. **页宽必须是列宽整数倍**。任意宽度会让翻页切出半截字，用户会说"夹缝里露字"。页宽只从 `vPaperW()` 出，不要在组件里手写 `max-w-[478px]` 这类值。
14. **竖排与横排的位置语义不同**：竖排对齐右缘（`rect.right`）、横排对齐上缘（`rect.top`）；`firstVisible` 取的是起点侧最后一段，不是 DOM 第一段。
15. **书脊上不排字**。fit 之后书脊只有 4–9 px 宽，竖排文字必溢出成乱码带；首页认书靠悬停卡与聚焦网格。要恢复书脊文字，先把 `SPINE.wMax` 与 fit 下限一起抬到能容 12 px。
16. **CSS 入场动画只能用 `animation-fill-mode: backwards`**。`both` / `forwards` 会把 `transform` 锁在终点，之后 inline 的悬停抬升永远不生效（首页书脊与书墙都踩过）。
17. **`AnimatePresence mode="wait"` 下不能定时长猜新元素挂载**。旧块要先播退场，新块的 DOM 尚未出现；要滚动到新块就用 `requestAnimationFrame` 轮询到元素存在为止（首页聚焦逻辑即此）。
18. **`color/<opacity>` 的 opacity 必须是 Tailwind 刻度内的整数**（0/5/10/20/25/30/40/50/60/70/75/80/90/95/100）。刻度外的值（如 `/62`、`/82`）JIT 直接丢弃、不报错，元素会继承 `body` 色 —— 在浅纸底上就是"隐形文字"。需要"淡一档"优先用 `ink2` / `ink3` / `paper-dim` / `paper-mute` 实色；确实要透明度就写刻度内值或 `/[.62]`。改完跑 `npm run build && npm run audit:colors`，退出码非 0 即不许发布。
19. **空态必须有出口**。任何"取不到 / 不存在 / 未入库"的页面，都要说明一句话原因并给出至少一个可点去向（回书架、检索、换一本），不许只留一行提示字。
20. **新增正文字体必须过许可关**：许可要同时允许"商用 + 修改 + 自托管再分发"（网页字体必须子集化，子集化即修改）。"禁止修改字形/禁止传播修改版"的字体一律不用——京华老宋体即因此排除。接入前在 `docs/design-v6-fonts.md` 准入表登记，字体文件用 `python tools/fonts/build-fonts.py` 生成，不手写 `@font-face`、不引外域 CDN。
21. **字体面板不得用未加载字体渲染预览**。用 `document.fonts.check()` 判定，未加载的行继承系统衬线体显示名字；否则"打开面板"就是一次 1.5 MB 下载。同理，`@font-face` 只声明不 `preload`。
22. **换字体必须并进布局签名**。`layoutSig` 要含 `prefs.font`，否则分页按旧度量算，页底溢出或漏行。

## 契约要点

- `/api/books` 返回 `{ books, stats }`（不是数组）；`/api/books/:slug/juan/:no` 是正文路径（不是 `/api/juan`）。
- `/api/*` 未命中必须返回 JSON 404；只有非 API 路径才做 SPA 回退，否则前端把 HTML 当 JSON 解析。
- `mode=ref` 的书只有目录，取正文返回 409。
- 章节连续性：阅读器必须有卷末"上一卷 / 目录 / 下一卷"；不允许"读完要回总目录再点下一卷"。

## 环境事实（Windows 本机）

- Node v22.23.2（`node:sqlite`、`TextDecoder('gbk')` 可用），npm 10.9.8，registry 为 npmmirror。
- Python 3.14.7；`pip` 命令不在 PATH 里，要用 `python -m pip`。`fontTools` 已装（4.69.1），字体切片脚本可直接跑；新装包记得 `--index-url` 走国内镜像。
- PowerShell：`curl` 是别名，要用 `curl.exe`；`&&` 非法，用 `;`。
- 起后端用**受管的后台任务**（`$env:PORT=6167; node apps/api/dist/server.js`）。用 `Start-Process` 起的进程会在命令会话结束时被回收，表现为截图/探活中途 `ERR_CONNECTION_REFUSED`。
- 视觉验收用 headless Chrome 截图：`chrome.exe --headless=new --no-sandbox --hide-scrollbars --window-size=1440,1040 --virtual-time-budget=12000 --user-data-dir=<temp> --screenshot=<png> "<url>"`；结构化验证用 `--dump-dom`（正文截图可能触发内容审核，优先用 DOM 断言）。
- **`--virtual-time-budget` 截图拍到的是动画起点**：headless 下 WAAPI/rAF 不随虚拟时钟推进，framer-motion 的进场元素会停在 `opacity: 0`（表现为书墙、汇总数字整体消失）。带动效的页面必须走 CDP（`Page.navigate` → 真实等待 → `Page.captureScreenshot`），脚本见 `_tmp/shot.mjs`（支持按选择器放大截取）。`_tmp/` 不入库。

## 数据操作注意

- 数据目录 `apps/api/data/`（`DATA_DIR` 可覆盖），SQLite WAL。已被 `.gitignore` 忽略，**不要提交库文件**。
- 复制/备份库前先 `PRAGMA wal_checkpoint(TRUNCATE)` 或用 `VACUUM INTO` 做快照，直接拷 `.db` 可能丢最新写入。
- `books.json` 增删书后重启会自动 upsert；删除某书需手工 `DELETE FROM books WHERE slug=?`（不会级联清 `juan/catalog`，按需处理）。
- **线上库 ≠ 本地库**：线上 `/opt/all-history/data/ershisi.db` 是抓满的大库（15,753 卷），仓库里的 `apps/api/data` 只是开发子集（3,280 卷）。补几部新书时按 `docs/deploy.md` §3.4 只导入增量，**绝不要用本地库整库覆盖线上**。

## 已知坑

1. `packages/shared` 必须先构建（`prepare` 已覆盖），否则 api 端 `tsc` 找不到 `dist/index.d.ts`；web 端已用 vite alias 直接指源码，不受影响。
2. 三个源站中 `xug` 是 GBK；`zdic` 有卷只用 `<br>` 断行，需按句读切块兜底。
3. `guoxue123.com`、`zhonghuadiancang.com`、`99lib.net`、`kanunu8.com`、`99csw.com`、wikisource 移动版等实测不可用或 403，勿重复尝试。
4. 检索当前是 LIKE 全表扫（4 万段约 60ms）；v3 的 REQ-048 计划换 FTS5 trigram，未落地前不要假定有 MATCH 能力。

## 交付习惯

- 改完先 `npm run typecheck`，再 `npm run build`，最后起服务实测接口与页面。
- 文档与代码同步：改接口 → `docs/api.md`；改视觉 → `docs/design.md`；改结构/数据流 → `docs/architecture.md`。
- 提交信息用中文、动词开头、说明"为什么"而不只是"改了什么"。
- **做 v3 之前先读三份**：`docs/requirements-v3.md`（做什么）→ `docs/design-v3-reader.md` / `docs/design-v3-serve.md`（怎么做）→ `docs/tasks-v3.md`（谁先谁后）。设计有争议处一律以 `docs/review-v3.md` 的裁断为准，不要再按被否掉的方案实现。
- 改首页先读 `docs/requirements-v4.md` → `docs/design-v4-shelf.md` → `docs/tasks-v4.md`；四态验收截图用 `node _tmp/shot-shelf.mjs "<url>" <default|hover|focus|jump> <out.png>`（脚本不入库）。
- **端口是硬约定**：前端 6166、后端 6167，本地与线上一致。不要用 5173 / 8787，也不要临时换端口验证（用户多次强调）。
- v3 的分包、懒加载、TTS、FTS5 都还没写一行代码；文档里描述的接口与表结构是**目标态**，与当前代码不符属正常。
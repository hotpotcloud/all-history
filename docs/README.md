# 全史库 · 文档索引

一个可部署的古籍阅读站：177 部古籍、十五函分类、横排/竖排刻本阅读、批注与书签。
前后端分离的 monorepo，生产环境单进程即可跑起来。

## 文档地图

| 文档 | 内容 | 什么时候看 |
| --- | --- | --- |
| [prd.md](./prd.md) | 产品定位、场景、页面需求、验收清单、非目标 | 要确认"做什么、做到什么程度" |
| [design.md](./design.md) | 色彩、字体、布局、立体书、组件、动效、反模式 | 要改视觉或新增界面 |
| [architecture.md](./architecture.md) | 仓库结构、技术选型、数据流、DB、抓取器、性能 | 要动数据或加接口 |
| [api.md](./api.md) | 每个接口的请求/响应/错误码与兼容说明 | 要接前端或写脚本 |
| [catalog.md](./catalog.md) | 书从哪来、怎么加书、怎么接新源站、扩书检查清单 | **要扩书目时先看这份** |
| [deploy.md](./deploy.md) | 构建、数据准备、systemd、Nginx、Docker、备份、排错 | 要上线 |
| [requirements-v2.md](./requirements-v2.md) | REQ-001~042 需求清单：编号、中文名、验收、成本、优先级 | **排期或接需求先看这份** |
| [design-v2.md](./design-v2.md) | 按 REQ 编号对应的交互流程、组件归属、接口与表结构 | 动手实现前看 |
| [design-ui.md](./design-ui.md) | REQ-030~042 界面精修：材质、版式、动效、语汇的具体做法 | 改视觉细节时看 |
| [tasks-v2.md](./tasks-v2.md) | 按 REQ 拆的任务卡：改动文件、依赖、完成标准、估时 | 领任务时看 |
| [requirements-v3.md](./requirements-v3.md) | REQ-043~053：版式面板、首屏瘦身、简繁、对开、手势、FTS5、缓存、听读 | **当前排在后面的活看这份** |
| [design-v3-reader.md](./design-v3-reader.md) | 批次 E 的实现约定：拖动与持久化分离、分包、转换方向、step 翻页 | 做前端 v3 时看 |
| [design-v3-serve.md](./design-v3-serve.md) | 批次 F/G：FTS5 表与查询分流、缓存头、单飞重试、TTS 契约与五步前端 | 做后端 v3 时看 |
| [review-v3.md](./review-v3.md) | v3 设计评审：12 条质疑、4 处必改、5 项残留风险 | 动手前先看裁断 |
| [requirements-v4.md](./requirements-v4.md) | REQ-054~056：书脊墙首页、快速跳、函目聚焦（首页重构） | 改首页先看这份 |
| [design-v4-shelf.md](./design-v4-shelf.md) | 书脊墙的换算公式、fit 算法、视觉参数、交互细则与踩坑 | 动首页视觉/交互前看 |
| [tasks-v4.md](./tasks-v4.md) | 批次 H 的任务卡：改动文件、依赖、完成标准、估时 | 领首页任务时看 |
| [requirements-v5.md](./requirements-v5.md) | REQ-057~058：配色必须真的落地、空态必须给出路 | 改任何文字颜色前看 |
| [design-v5-a11y.md](./design-v5-a11y.md) | opacity 类不生成的根因、实色替换表、审计脚本 | 写 UI 配色前看 |
| [tasks-v5.md](./tasks-v5.md) | 批次 I：补刻度、改实色、审计卡口、404 出口 | 领可读性任务时看 |
| [requirements-v6.md](./requirements-v6.md) | REQ-059~061：正文字体切换、字体自托管按需加载、字体准入规则 | **要加字体先看这份** |
| [design-v6-fonts.md](./design-v6-fonts.md) | 字体准入表、加载与版面规则、验收五步 | 要加字体或改阅读版面前看 |
| [tasks-v6.md](./tasks-v6.md) | 批次 J：调研、两档字体、面板、版面适配、验收、文档 | 领字体任务时看 |
| [requirements-v7.md](./requirements-v7.md) | REQ-062~063：字体扩到八档、紧凑阅读（摸鱼模式） | **要加字体或调窄窗版式看这份** |
| [design-v7-reader.md](./design-v7-reader.md) | 字体分组与行距、紧凑模式触发与收薄规则 | 改面板或窄窗布局前看 |
| [tasks-v7.md](./tasks-v7.md) | 批次 K：三档随站字体、两档本机字体、分组面板、紧凑模式 | 领这批活时看 |

界面效果图在 `docs/assets/`：`ui-reader.png`（竖排阅读器）、`ui-shelf.png`（旧长列表首页）。
v4 起以 `ui-shelf-v4*.png`（书脊墙四态）、`prod-shelf-v4.png`（线上首页）、`ui-reader-bar.png`（阅读器工具栏）、`ui-notfound.png`（404 出口）为当前基准。
v6 字体：`ui-font-panel.png`（字体面板，三项含体积与许可）、`ui-font-kai.png`（横排楷体正文）、`ui-font-kai-v.png`（竖排楷体正文）。
v7：`ui-font-8.png`（八档字体面板）、`ui-dense-620.png`（620px 紧凑阅读）、`ui-normal-1440.png`（常规对照）。

**配色有一条机械规则**：`color/<opacity>` 里 `<opacity>` 必须是 Tailwind 刻度内整数（0/5/10/20/25/30/40/50/60/70/75/80/90/95/100），否则类名不生成、文字继承 body 色而在浅底上隐形。新增刻度后跑 `npm run build && npm run audit:colors` 校验（详见 `design-v5-a11y.md`）。

**字体有一条许可规则**：新增正文字体必须允许"商用 + 修改 + 自托管再分发"——网页字体要子集化，子集化即修改，所以"禁止修改/禁止传播修改版"的字体一律不得使用（京华老宋体即因此被排除）。接入前先在 `design-v6-fonts.md` 的准入表登记，改字体文件后跑 `python tools/fonts/build-fonts.py` 重生成。

## 一分钟跑起来

```bash
npm install          # 会自动构建 packages/shared
npm run dev          # api:6167 + web:6166（Vite 代理 /api）
# 打开 http://127.0.0.1:6166
```

生产：

```bash
npm run build        # shared → api → web
npm start            # 单进程：API + 前端 dist，http://127.0.0.1:6167
```

端口：**本地与线上一致** —— 前端 `6166`（开发时 Vite，线上 nginx 静态 + 反代）、后端 `6167`（开发时 `tsx watch`，线上 systemd）。
`npm run dev` 起 6166 + 6167；`npm start` 单进程只起 6167（自带前端 dist）。

## 当前数据规模

| 项 | 数值 |
| --- | --- |
| 书目 | 177 部 |
| 分类 | 15 函（正史 → 民国） |
| 标称卷数 | 14,773 卷 |
| 已入库 | 15,753 卷 / 768,498 段 / 104,061,879 字（2026-12 线上库快照；仓库内 `apps/api/data` 是开发用子集） |

## 目录速览

```
apps/api       Fastify 后端：路由、SQLite、三源抓取器、批量爬取 CLI
apps/web       React 前端：书架、书目、阅读器、检索、批注簿、凡例
packages/shared 共享类型与领域常量（函序、朝代轴、卷次中文）
docs           本文档
legacy         旧单文件站点归档
```

## 相关约定

- 单文件不超过 300 行，超了按组件拆分；常量集中在 `lib/constants.ts` 与 `packages/shared`。
- 前端不内嵌任何书目/正文，一切走 `/api`；后端不可达就明确报错。
- 阅读偏好（竖/横、字号、纸色）跨卷保持；位置以段落为锚点，不用像素。
- 不改动 `books.json` 的函序与朝代轴次序——那是内容结构，不是配置。
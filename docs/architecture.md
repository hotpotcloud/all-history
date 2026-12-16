# 全史库 · 技术架构

> 可部署的前后端分离工程：npm workspaces monorepo，前端 Vite + React + TS，后端 Fastify + TS，数据 SQLite。

## 1. 仓库结构

```
all-history/
├─ apps/
│  ├─ api/                 后端（Fastify 5 + node:sqlite）
│  │  ├─ src/
│  │  │  ├─ config.ts      端口 / 数据目录 / 书目装载
│  │  │  ├─ app.ts         Fastify 装配：CORS、压缩、路由、静态托管
│  │  │  ├─ server.ts      监听与优雅退出
│  │  │  ├─ routes/index.ts 全部 HTTP 路由
│  │  │  └─ lib/
│  │  │     ├─ db.ts       SQLite 访问层（建表、读写、检索、统计）
│  │  │     ├─ http.ts     抓取用的 HTTP 客户端（超时、重试、GBK 解码）
│  │  │     ├─ catalog.ts  目录惰性抓取与落库
│  │  │     └─ sources/    四个源站适配器 + 统一接口
│  │  ├─ scripts/crawl.ts  批量抓取 CLI
│  │  ├─ books.json        177 部书目（唯一事实源）
│  │  └─ data/             SQLite 数据（gitignore）
│  └─ web/                 前端（Vite 6 + React 19 + Tailwind 3 + Radix）
│     └─ src/
│        ├─ main.tsx       QueryClient + Router 挂载
│        ├─ App.tsx        路由表与外壳（阅读器全屏）
│        ├─ styles.css     Tailwind 层 + 竖排/3D 书/界行
│        ├─ lib/           api / constants / utils / annotate
│        ├─ stores/prefs.ts 偏好与批注（zustand + persist）
│        ├─ hooks/useReaderPos.ts 段落锚点定位
│        ├─ components/    通用、书架、书、阅读器、ui 原语
│        └─ routes/        Shelf / BookPage / Reader / Search / Notes / About
├─ packages/shared/        前后端共享类型与常量（编译为 dist）
├─ docs/                   产品、设计、架构、接口、部署
└─ legacy/                 旧单文件站点归档（不再维护）
```

## 2. 技术选型与理由

| 选择 | 理由 | 放弃的方案 |
| --- | --- | --- |
| npm workspaces | 三包一仓，类型改一处两端同时生效 | pnpm（本机无）、多仓 |
| Fastify 5 | 路由快、schema 校验、插件生态成熟 | Express（慢）、Nest（重） |
| node:sqlite | Node 22 内置，零原生编译，服务器免装依赖 | better-sqlite3（需编译）、Postgres（部署重） |
| Vite + React 19 | 构建快、生态齐全、组件库可自持 | Next.js（本站在阅读器里不需要 SSR） |
| Tailwind + Radix | 组件可读可改、无运行时样式注入 | Ant/MUI（样式难覆写、体积大） |
| zustand + persist | 偏好与批注一线到底，localStorage 直接落 | Redux（样板多） |
| TanStack Query | 接口缓存、加载态、错误态标准化 | SWR（功能少） |

**为什么不 SSR**：阅读器是纯客户端交互（竖排滚动、选区、批注），首屏价值在书架，静态壳 + 接口足够；单进程托管 dist 让部署只剩一个服务。

## 3. 数据流

```
books.json ──┐
             ├─► upsertBook(启动时) ──► books 表
源站索引 ────┴─► catalog 表 ──► 目录接口 /api/books/:slug
源站正文 ──────► fetchJuan ──► juan + block 表 ──► /api/books/:slug/juan/:no
                                                       │
                          React Query 缓存 ◄───────────┘
                                                       │
                          ReaderText 渲染 ◄────────────┘（data-para 段落锚点）
```

**关键约定**：前端不内嵌任何书目或正文；后端不可达时首页显示错误，绝不回退到内置清单（旧版曾因此显示"只剩 24 部"）。

## 4. 后端

### 4.1 路由

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/books` | 全部书目 + 库况，按函序/朝代/ord 排序 |
| GET | `/api/books/:slug` | 元数据 + 全书卷目（缺目录时惰性抓一次） |
| GET | `/api/books/:slug/juan/:no` | 单卷正文（缺正文则按需抓取并落库） |
| GET | `/api/search?q=&limit=` | 全文检索（LIKE 扫描） |
| GET | `/api/stats` | 部 / 目录 / 卷 / 段 / 字 |
| GET | `/api/health` | 存活探针 |

### 4.2 数据库

```sql
books(slug PK, name, author, era, juan_total, ord, dyn, cat, src, mode)
catalog(book, no, title, url, PK(book,no))
juan(id PK, book, no, title, kind, chars, source, fetched_at, UNIQUE(book,no))
block(id PK, juan_id, ord, text)
索引：idx_block_juan(juan_id,ord)、idx_juan_book(book,no)
```

- WAL 模式，`synchronous=NORMAL`；写入用显式事务包住批量 `INSERT`。
- `block` 存段落而非整卷大文本：便于段落锚点定位、检索命中与增量更新。
- 迁移策略：启动时 `ALTER TABLE ... ADD COLUMN` 逐个 try/catch，兼容旧库（旧站数据可直接拷入）。

### 4.3 抓取器

统一接口 `Source.fetchIndex(book)` / `Source.fetchJuan(book, entry)`，三个实现：

| 源 | 取址规则 | 特点 |
| --- | --- | --- |
| `zgg` 古典文学网 | `/{slug}.html`、`/{slug}/{N}.html` | UTF-8、结构规整，主力源 |
| `zdic` 汉典古籍 | `/shibu/{pid}/`、`/shibu/{pid}/{cid}.html` | 部分卷只用 `<br>` 断行，需按句读切块兜底 |
| `xug` 虚阁 | `/{path}/index.htm`、`/{path}/{NNN}.htm` | GBK，需 `TextDecoder('gbk')`；`url` 用 `path|001.htm,002.htm` 合并多页；新旧两套版式（`class="jz"` 与新加书目的裸 `<td>`）都要认 |
| `dzg` 殆知阁 | `/{ref}.html`（整本一页） | UTF-8，一本 80 万字一页返回；适配器内做整页缓存 + 按回目切分，100 回只下载一次 |

抓取策略：先取目录（一次），再按卷抓正文；CLI 支持 `--all / --cat / --book / --from / --to / --force`，已入库默认跳过（断点续爬）；请求间 320–700ms 随机间隔，避免打站点。

### 4.4 部署形态

- 开发：`api:6167` + `web:6166`（Vite 代理 `/api`）。端口与线上完全一致，不再用 5173/8787 那一套。
- 生产：`web/dist` 存在时由 Fastify 用 `@fastify/static` 托管，并做 SPA 回退（`/api/*` 404 不走回退）。
- 压缩：`@fastify/compress`（>1KB 才压）；CORS 开启以便前后端分域部署。

## 5. 前端

### 5.1 状态分层

| 层 | 载体 | 内容 |
| --- | --- | --- |
| 服务端状态 | TanStack Query | books / book / juan / search |
| 本地偏好 | zustand persist（`quanshi.v2`） | layout、colSize、lineHeight、paperTone、last、pos、annotations、bookmarks |
| 组件内状态 | useState | 抽屉开合、草稿、筛选 |

**偏好跨卷保留**：`layout` 属于全局偏好而非某卷属性，切换版式后进下一卷仍是上次选择——这是早期的明确缺陷修复点。

### 5.2 段落锚点定位

`useReaderPos(key, layout, ready)`：

- 记录：滚动 220ms 防抖，取"最后一个起点在视口内的段落"序号 → `pos[key] = { b }`。
- 恢复：`requestAnimationFrame` 后把该段对齐视口起点；竖排对齐 `right`，横排对齐 `top`。
- 好处：不依赖 `scrollLeft` 的符号约定（竖排 RTL 下浏览器差异大），字号/版式/窗口变化都不丢位置。

### 5.3 批注

`{ block, start, end, text, note, color }`。渲染时 `slicePara()` 按区间切成"前段 / 高亮 / 后段"，重叠批注并入先出现者。删除即从数组移除，正文即时复原。

### 5.4 代码组织约束

- **单文件 ≤300 行**，超了就按"一个组件一个文件"拆（阅读器已拆为 Text / Toolbar / Toc / Nav / NoteDrawer）。
- **常量集中**：前端视图与交互常量在 `lib/constants.ts`；领域常量（函序、朝代轴、卷次中文）在 `packages/shared`。禁止在组件里散落魔法数字。
- 颜色只用 Tailwind 主题键（`ink / paper / indigo / zhu`），不写十六进制（读数器纸色除外，走 `PAPER_TONES`）。

## 6. 性能

| 项 | 现状 | 备注 |
| --- | --- | --- |
| 首页接口 | `/api/books` 单次返回 177 条 + 统计 | 约 70KB，gzip 后 ~14KB |
| 卷目接口 | 宋史 495 条 | 惰性抓目录后入库，二次请求直接读库 |
| 检索 | LIKE 全表扫 4 万段，实测 62ms | 规模到百万段再上 FTS5 |
| 前端包 | 440KB / gzip 140KB | 主要为 React + Radix + framer-motion |
| 书墙渲染 | 177 个 `Book3D`，`memo` | 单页 177 DOM 节点组，无需虚拟滚动 |

## 7. 已知边界

1. 批注只在浏览器本地，换设备不同步（后续可入库）。
2. `mode=ref` 的书打开正文会触发实时抓取，源站慢则首读等待。
3. 检索不支持繁简互检、不支持正则。
4. 竖排下超长卷（数万字）一次性渲染，滚动性能依赖浏览器；必要时再分片。
5. 源站结构变更会让抓取器失效，需改 `sources/*.ts`。
# 全史库 · 二十四史与历代史籍

![首页](docs/preview.png)

以二十四史为骨，旁收编年、纪事本末、政书、地理、史评、目录、传记，下及杂史、演义、小说、笔记与民国史著。
共 **177 部**、标称 **14,773 卷**；正文由自建后端统一抓取、清洗、落库，前端只读接口，不内嵌任何文本。

- 竖排刻本是默认版式，横排可切，**偏好跨卷保留**
- 位置以段落为锚点记录，切版式、改字号都不丢位置
- 卷末直达上一卷/下一卷，不必退回总目录
- 圈点批注（四色）、书签、续读，全部存本机

## 数据规模

| 项 | 数值 |
| --- | --- |
| 书目 | 177 部 |
| 分类 | 15 函 |
| 标称卷数 | 14,773 卷 |
| 已入库 | 15,753 卷 / 768,498 段 / 104,061,879 字（2026-12 线上库快照；仓库内 `apps/api/data` 是开发用子集） |

## 十五函

函序即读法：先立本纪，再补编年，旁及制度山川，终以小说笔记与民国。

| 函 | 类目 | 提要 | 部数 |
| --- | --- | --- | --- |
| 一 | 正史 | 纪传体官修国史 · 二十四部为骨 | 24 |
| 二 | 补史 | 清史稿 · 新元史，续正史之尾 | 2 |
| 三 | 编年 | 以年为经，以事为纬 | 11 |
| 四 | 纪事本末 | 一事一篇，首尾完具 | 5 |
| 五 | 别史 | 国别 · 载记 · 辑佚，正史之外 | 12 |
| 六 | 政书 | 典章制度 · 律令百官 | 15 |
| 七 | 地理 | 水道 · 伽蓝 · 行记 · 方志 | 9 |
| 八 | 史评 | 辨章学术，考镜源流 | 5 |
| 九 | 目录 | 书目 · 提要 · 版本 | 2 |
| 十 | 传记 | 碑传 · 谱录 · 人物 | 6 |
| 十一 | 杂史 | 野记 · 见闻 · 私史 | 15 |
| 十二 | 演义 | 以史为骨，敷演成篇 | 18 |
| 十三 | 小说 | 章回 · 拟话本 · 世情 | 17 |
| 十四 | 笔记 | 志怪 · 博物 · 见闻 | 7 |
| 十五 | 民国 | 民国 · 近现代史著 | 9 |

## 快速开始

```bash
npm install       # workspace 的 prepare 会自动构建 packages/shared
npm run dev       # api:8787 + web:5173，打开 http://127.0.0.1:5173
```

生产（单进程同时提供 API 与前端）：

```bash
npm run build     # shared → api → web
npm start         # http://127.0.0.1:8787
```

需要 Node ≥ 22.5（内置 `node:sqlite`）。端口与数据目录用环境变量：

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `PORT` | `8787` | 监听端口 |
| `HOST` | `127.0.0.1` | 反代后端建议只监听本机 |
| `DATA_DIR` | `apps/api/data` | SQLite 所在目录 |
| `LOG_LEVEL` | `info` | 日志级别 |

## 抓取正文

```bash
npm run crawl -- --cat 正史            # 按函抓
npm run crawl -- --book songshi        # 按书抓
npm run crawl -- --book songshi --from 1 --to 60
npm run crawl -- --all [--force]       # 全量；已入库默认跳过（断点续爬）
```

三源分工：古典文学网（主力，UTF-8 静态页）、汉典古籍（GBK 混杂，按句读切块兜底）、虚阁（GBK + 多页合并）。
抓取间隔 320–700ms，只读低频。

**新增一本书之前先探测源站**（会走真实适配器，直接告诉你能否列卷、能否取正文）：

```bash
npm run probe -- https://www.zggdwx.com/songshi.html
```

找书路径、字段规范、分类归属、接第四个源站的写法与扩书检查清单，见 **[docs/catalog.md](docs/catalog.md)**。

## 项目结构

```
apps/api          Fastify 5 + node:sqlite；路由、DB、三源适配器、爬取 CLI
apps/web          Vite 6 + React 19 + TS + Tailwind + Radix；书架/书目/阅读器/检索/批注簿
packages/shared   共享类型与领域常量（函序、朝代轴、卷次中文）
docs              PRD · 设计 · 架构 · API · 部署
legacy            旧单文件站点归档
deploy            systemd / nginx 示例
```

## API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/books` | 全部书目 + 库况 `{ books, stats }` |
| GET | `/api/books/:slug` | 元数据 + 全书卷目 |
| GET | `/api/books/:slug/juan/:no` | 单卷正文（缺则按需抓取落库） |
| GET | `/api/search?q=&limit=` | 全文检索 |
| GET | `/api/stats` | 部 / 目录 / 卷 / 段 / 字 |
| GET | `/api/health` | 探针 |

字段与错误码见 [docs/api.md](docs/api.md)。

## 数据表

```sql
books(slug PK, name, author, era, juan_total, ord, dyn, cat, src, mode)
catalog(book, no, title, url, PK(book,no))
juan(id PK, book, no, title, kind, chars, source, fetched_at, UNIQUE(book,no))
block(id PK, juan_id, ord, text)
```

```sql
-- 某部书已入库多少卷
SELECT book, COUNT(*) AS juan, SUM(chars) AS chars FROM juan GROUP BY book ORDER BY juan DESC LIMIT 10;
```

库文件 `apps/api/data/ershisi.db`（WAL），可直接用 DBeaver / DB Browser 打开。

## 部署

构建产物、数据准备、systemd、Nginx、Docker、备份与排错，见 [docs/deploy.md](docs/deploy.md)。

```bash
sudo cp deploy/all-history.service /etc/systemd/system/
sudo systemctl enable --now all-history
```

## 文档

| 文档 | 内容 |
| --- | --- |
| [docs/prd.md](docs/prd.md) | 定位、场景、页面需求、验收清单 |
| [docs/design.md](docs/design.md) | 色彩、字体、布局、立体书、组件、反模式 |
| [docs/architecture.md](docs/architecture.md) | 结构、选型、数据流、抓取器、性能 |
| [docs/api.md](docs/api.md) | 接口契约与兼容说明 |
| [docs/catalog.md](docs/catalog.md) | **书目维护**：找书、加书、接新源、扩书清单 |
| [docs/deploy.md](docs/deploy.md) | 上线与运维 |
| [AGENTS.md](AGENTS.md) | 给 AI 代理的工程约定 |

## 授权与出处

- 正文为公有领域古籍；标点与分段取自公开整理本（中国古典文学网、汉典古籍、虚阁），与原刻本断句或有出入。
- 本项目代码以 MIT 发布；转载正文请自行核对各源站条款。
- 站点定位为个人研读工具，不做商业分发。
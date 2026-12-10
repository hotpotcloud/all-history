# 全史库 · 文档索引

一个可部署的古籍阅读站：157 部史籍、十五函分类、横排/竖排刻本阅读、批注与书签。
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
| [requirements-v2.md](./requirements-v2.md) | REQ-001~041 需求清单：编号、中文名、验收、成本、优先级 | **排期或接需求先看这份** |
| [design-v2.md](./design-v2.md) | 按 REQ 编号对应的交互流程、组件归属、接口与表结构 | 动手实现前看 |
| [design-ui.md](./design-ui.md) | REQ-030~041 界面精修：材质、版式、动效、语汇的具体做法 | 改视觉细节时看 |
| [tasks-v2.md](./tasks-v2.md) | 按 REQ 拆的任务卡：改动文件、依赖、完成标准、估时 | 领任务时看 |

界面效果图在 `docs/assets/`：`ui-reader.png`（竖排阅读器）、`ui-shelf.png`（书架）。它们是 `design-ui.md` 量值表的视觉基准，改版式先对照这两张。

## 一分钟跑起来

```bash
npm install          # 会自动构建 packages/shared
npm run dev          # api:8787 + web:5173（Vite 代理 /api）
# 打开 http://127.0.0.1:5173
```

生产：

```bash
npm run build        # shared → api → web
npm start            # 单进程：API + 前端 dist，http://127.0.0.1:8787
```

## 当前数据规模

| 项 | 数值 |
| --- | --- |
| 书目 | 157 部 |
| 分类 | 15 函（正史 → 民国） |
| 标称卷数 | 12,695 卷 |
| 已入库 | 1,177 卷 / 40,209 段 / 6,913,690 字 |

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
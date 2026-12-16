# 全史库 · API 契约

> Base：`http://127.0.0.1:6167/api`（生产同源 `/api`）。全部返回 `application/json; charset=utf-8`。

## 通用约定

- 错误体：`{ "error": "人话描述", ...附加字段 }`，HTTP 状态码见表。
- 无鉴权（只读站点）。所有接口幂等，可安全重试。
- 时间字段为毫秒时间戳（`fetched_at` 仅入库，不下发）。

| 状态码 | 含义 |
| --- | --- |
| 200 | 成功 |
| 400 | 参数非法（如卷次 `< 1`） |
| 404 | 书不存在 / 目录无此卷 / 未知接口 |
| 409 | 该书仅存目，未录正文 |
| 502 | 源站暂未取到正文 |

## 1. 书目总表

`GET /api/books`

响应：

```json
{
  "books": [
    {
      "slug": "shiji", "name": "史记", "author": "司马迁", "era": "西汉",
      "dyn": "上古", "cat": "正史", "ord": 1, "juan": 130,
      "src": "zgg", "mode": "full", "done": 129, "chars": 512340
    }
  ],
  "stats": { "books": 177, "catalogued": 15985, "juan": 15753, "blocks": 768498, "chars": 104061879 }
}
```

- 排序：函序 → 存目置后 → 朝代起点（明清排明后清前）→ `ord`。
- 前端首页一次请求即渲染完整书墙，不逐函请求。

## 2. 单部书目

`GET /api/books/:slug`

```json
{
  "slug": "songshi", "name": "宋史", "author": "脱脱等", "dyn": "南宋", "cat": "正史",
  "juan": 496, "done": 13, "chars": 82411,
  "juanList": [{ "no": 1, "title": "本纪第一 太祖一", "has": 1, "chars": 6120 }]
}
```

- 首次请求若库内无目录，会向源站抓一次索引并落 `catalog` 表（有秒级延迟）。
- `juanList[].title` 已补全：原文缺题时用「卷N」占位。
- 前端再用 `shortTitle()` 去掉「卷第一」前缀做展示。

## 3. 单卷正文

`GET /api/books/:slug/juan/:no`

```json
{
  "book": "songshi", "name": "宋史", "author": "脱脱等", "era": "元",
  "no": 2, "title": "本纪第二 太祖二", "kind": "", "chars": 5635,
  "paras": ["三年春正月癸酉朔，以出师，不御殿。……", "……"]
}
```

行为：

1. 库内有 → 直接返回。
2. 库内无 → 抓目录（若无）→ 按 `catalog.url` 取正文 → 清洗分段 → 写 `juan` + `block` → 返回。
3. 取不到 → `502`，前端提示"源站暂未取到正文，可稍后重试"。
4. `mode=ref` → `409`。

`paras` 的**下标即段落锚点**，前端 `data-para` 与批注/位置记忆共用，属对外契约，不可随意合并或重排。

## 4. 检索

`GET /api/search?q=王安石&limit=24`

```json
{
  "q": "王安石", "total": 2, "took": 62,
  "hits": [
    {
      "book": "songshi", "bookname": "宋史", "juan": 12,
      "title": "本纪第十二 仁宗四", "para": 7,
      "snippet": "…己酉，王安石召入为三司度支判官。丁巳，录系囚…"
    }
  ]
}
```

- `limit` 取值 1–200，默认 40。
- `snippet` 已截取命中前后各约 18/24 字，两端以 `…` 标记；前端把 `q` 高亮。
- `took` 为服务端耗时（毫秒）。
- 空查询返回 `hits: []`，不报错。

## 5. 库况

`GET /api/stats`

```json
{ "books": 177, "catalogued": 15985, "juan": 15753, "blocks": 768498, "chars": 104061879 }
```

字段含义：`books` 书目数 / `catalogued` 已建目录条数 / `juan` 已入库卷数 / `blocks` 段落数 / `chars` 正文字数。

## 6. 健康检查

`GET /api/health` → `{ "ok": true, "at": 1765000000000 }`

用于容器 HEALTHCHECK 与反代探活。

## 7. 静态资源与 SPA 回退

- `apps/web/dist` 存在时，非 `/api/*` 请求由 Fastify 静态托管。
- 未命中文件且非 `/api/*` → 返回 `index.html`（前端路由接管）。
- `/api/*` 未命中 → `404 { "error": "no such api", "path": "..." }`，**不得**回退到 HTML，否则前端会把 HTML 当 JSON 解析。

## 8. 前端调用约定

```ts
// apps/web/src/lib/api.ts
api.books()            // GET /books
api.book(slug)         // GET /books/:slug
api.juan(slug, no)     // GET /books/:slug/juan/:no
api.search(q, limit)   // GET /search?q=&limit=
api.stats()            // GET /stats
```

- 统一 `fetch('/api' + path)`，非 2xx 抛 `Error(message)`，message 优先取响应体 `error` 字段。
- TanStack Query 键：`['books'] / ['book', slug] / ['juan', slug, no] / ['search', q]`。

## 9. 兼容与版本

当前为 v2（monorepo 重写）。相对旧单文件站点的两处不兼容：

| 旧 | 新 | 原因 |
| --- | --- | --- |
| `/api/book?slug=` | `/api/books/:slug` | 资源化，便于缓存与代理 |
| `/api/juan?book=&no=` | `/api/books/:slug/juan/:no` | 同上 |
| `/api/books` 返回数组 | 返回 `{ books, stats }` | 首页一次拿全，省一次往返 |

后续若需破坏性变更，改为 `/api/v3/*` 并保留旧路径一个版本周期。
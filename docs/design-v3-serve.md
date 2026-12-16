# 设计 v3 · 检索、服务与听读（REQ-048 ~ REQ-053）

对应 `requirements-v3.md` 批次 F/G。后端改动集中在 `apps/api`，接口只增不改。

## REQ-048 全文检索升级

**为什么换**：现在 `LIKE '%q%'` 全表扫 768,498 段、1.04 亿字，无排序、无分页、无相关性，这个量级下每次检索都是秒级全表扫描。

**表结构**（`apps/api/scripts/migrate-v3.ts` 建，可重跑）：

```sql
CREATE VIRTUAL TABLE IF NOT EXISTS block_fts
  USING fts5(text, content='block', content_rowid='id', tokenize='trigram');

INSERT INTO block_fts(rowid, text) SELECT id, text FROM block;
-- 触发器：block 的 INSERT/UPDATE/DELETE 同步三行，避免重建全表
```

`trigram` 对中文无需分词，子串匹配天然可用；代价是**查询串 <3 字时无效**，必须回落。

**查询策略**：

| 查询长度 | 走法 |
| --- | --- |
| ≥3 字 | `block_fts MATCH`，`ORDER BY bm25(block_fts)` |
| 1–2 字 | 回落现有 LIKE，带 `LIMIT`，结果标注 `mode: 'like'` |

**接口**（只扩 querystring，响应结构向后兼容）：

```
GET /api/search?q=项羽&page=1&per=20&slug=shiji
→ { q, page, per, total, took, mode:'fts'|'like', hits:[{ book, bookname, juan, title, para, snippet, score }] }
```

`snippet` 用 FTS5 的 `snippet(block_fts, 0, '《', '》', '…', 24)`，前端只需把 `《》` 渲染成 `<mark>`。原有 `limit` 参数继续生效（等价于 `per`）。

**启动自检**：`app.ts` 启动时查一次 `SELECT 1 FROM block_fts LIMIT 1`，缺失则日志告警并自动回落 LIKE——不允许接口 500。

## REQ-049 接口缓存

| 路径 | 策略 |
| --- | --- |
| `/api/books/:slug/juan/:no` | `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`；`ETag: W/"<slug>-<no>-<chars>"` |
| `/api/books`、`/api/stats` | `max-age=60` |
| `/api/search` | `no-store`（结果随库变） |

- ETag 命中走 `If-None-Match` → 304，正文不再序列化。
- 压缩用 `@fastify/compress`（br 优先，gzip 兜底）；正文 JSON 体积可降 60% 以上。
- 卷正文不可变（落库后不再改），缓存安全；重新抓取时 `chars` 变化会让 ETag 自动失效。

## REQ-050 抓取兜底

现在 `fetchJuan` 失败即 502，同卷并发会重复打源站。

**单飞**：`lib/sources/index.ts` 内 `Map<string, Promise<Result>>`，key = `${slug}#${no}`；同 key 的并发请求共享同一个 Promise，完成后 5 s 内仍复用。

**重试**：每个源最多 3 次，退避 300 / 900 / 2700 ms，仅对网络错误与 5xx 重试；404 直接换源。

**换源顺序**：`zggdwx → zdic → xuges → daizhige`（`book.src` 指定的源优先，失败再按序兜底）。全失败返回 502，但响应体带 `tried: [...]` 与建议。

> 注意事项（2026-12 实测）：`daizhige` 是整本一页，换源兜底时它的代价是 800KB；只在前三源都没有该书时才该落到它，不要放进常规兜底链条的前半段。

**埋点**：每次抓取记 `{ slug, no, source, ms, ok }` 到内存环形缓冲，`GET /api/stats` 附最近 50 条，便于判断哪个源在退化。

## REQ-051 卷内小节

长卷无节点，只能一屏屏翻。切节规则按"有把握才显示"：

1. 段落以纪年开头：`/^.{0,8}?(元|二|三|…|廿|三十)年/`
2. 段落含"某某曰"且长度 <40 字：视为对话转折，不单独成节（避免切太碎）。
3. 以上候选 <3 个时，按每 30 段均分兜底，标题用 `其 N`。

接口：

```
GET /api/books/:slug/juan/:no/sections
→ { sections: [{ para: 0, title: '元年' }, { para: 12, title: '三年' }] }
```

前端在目录抽屉里加"本卷"一级，点击复用 `jump(para)`。候选不足 3 个且总段数 <40 时返回空数组，前端不显示该级。

## REQ-052 服务端语音

**模型**：`sherpa-onnx-node` 进程内推理，纯 CPU。

| 角色 | 模型 | 体积 | 说明 |
| --- | --- | --- | --- |
| 主力 | Kokoro-82M v1.1-zh | ~330 MB | RTF ≈0.33（4 核），音色稳 |
| 备用 | vits-melo-tts-zh_en | 163 MB | MIT，中英混读好 |
| 备用 | matcha-icefall-zh-baker | — | 兜底，质量一般 |

模型目录由 `TTS_MODEL_DIR` 指定，**不入仓库**；`GET /api/tts/voices` 扫描目录返回 `[{ id, name, ready, bytes }]`，缺模型即 `ready:false`，前端置灰。

**接口**：

```
POST /api/tts  { text, voice?, speed? }  → audio/wav
  X-TTS-Cache: hit | miss
  X-TTS-Hash: <sha1(text|voice|speed)>
GET /api/tts/a/:hash  → audio/wav（直接取缓存，便于 <audio src> 复用）
```

需 `Access-Control-Expose-Headers: X-TTS-Cache, X-TTS-Hash`，否则前端读不到命中状态。

**缓存**：`data/tts/<前2位>/<hash>.wav` + 表

```sql
CREATE TABLE tts_cache(hash TEXT PRIMARY KEY, voice TEXT, speed REAL,
                       bytes INTEGER, path TEXT, hit INTEGER DEFAULT 0, created_at INTEGER);
```

启动时统计总量，超 `TTS_CACHE_MAX_GB`（默认 2）按 `created_at` 升序删到 80%，同时删表行与文件。

**并发**：`TTS_CONCURRENCY = min(2, cpus/2)`，超出排队，队列 >32 返回 429 并给 `Retry-After`。无 GPU，不追流式，整句合成后一次返回。

**文本前端**（`lib/tts/frontend.ts`，五步，顺序不可换）：繁→简 → 异体归一 → 多音字（按词表）→ 文言断句（补停顿）→ 年号转写（"建元三年"→"建元 三年"）。前端必须在 hash 之前执行，否则同一句话两种写法会生成两份缓存。

## REQ-053 听读界面

**组件**：`reader/AudioBar.tsx`（底部悬浮条）+ `hooks/useSpeech.ts`（播放队列）。

- 切句：`lib/tts/split.ts` 按 `。！？；` 切，超过 60 字二次按 `，、` 切；一句一个请求，`<audio>` 预取下一句。
- 高亮：`ReaderText` 暴露 `data-para` 与句内 `span[data-s]`，播放时给当前句加 `.tts-now`（底色 `rgba(156,43,34,.12)`），不改字号不引起重排。
- 跟随：仅当用户 3 s 内未手动滚动才 `alignPara` 到当前句；一旦手动滚动，本次会话不再抢滚动条（避免"看书被拽走"）。
- 断点续听：`prefs.listen = { key, para, s }`，进卷时提示"上次听到此处，继续？"。
- Media Session：设置 `metadata`（书名·卷）与 `previoustrack/nexttrack`，锁屏可暂停跳句。
- 语速 0.8–1.4，直接传给后端 `speed`（影响 hash，避免复用错误语速的缓存）。

**失败降级**：`/api/tts/voices` 全 `ready:false` 时，听读按钮显示"语音未就绪"并给一条到 `docs/deploy.md#语音模型` 的说明，不静默失败。
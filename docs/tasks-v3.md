# 任务拆分 v3（对应 REQ-043 ~ REQ-053）

任务 ID 规则同 v2：`T-需求号-序号`。估时单位天，以"熟悉本仓库"为前提。
设计见 `design-v3-reader.md` / `design-v3-serve.md`，裁断见 `review-v3.md`。

## 批次 E · 阅读体验（只动前端）

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-043-1 | REQ-043 | 版式面板：字号/行距/纸色三滑杆，draft 与 commit 分离 | `reader/TypePanel.tsx`、`ReaderToolbar.tsx` | — | 拖动即时重排，松手才落库 | 1 |
| T-043-2 | REQ-043 | 实时反馈"每叶 x 列 · 共 y 叶"；sig 只跟 commit 值 | `TypePanel.tsx`、`Reader.tsx` | T-043-1 | 拖动时页码不抖 | 0.5 |
| T-044-1 | REQ-044 | 六个路由 lazy + 阅读器空闲预取 + 纸色骨架 | `App.tsx`、`main.tsx` | — | 切页无闪白，书墙不动效回归 | 0.5 |
| T-044-2 | REQ-044 | vendor 分包与体积门禁 | `vite.config.ts`、`package.json` | T-044-1 | 首屏 gzip ≤150 KB，二次 ≤30 KB | 0.5 |
| T-045-1 | REQ-045 | 转换内核：opencc `cn→t` 动态加载 + 古籍用字表 20 组 | `lib/script.ts`、`data/script-overrides.json` | — | 四例全对；3 万字 ≤100 ms | 1 |
| T-045-2 | REQ-045 | 切换入口与按住 Alt 看原字 | `reader/ScriptToggle.tsx`、`ReaderToolbar.tsx` | T-045-1 | Alt 松手恢复原档，列宽不抖 | 0.5 |
| T-045-3 | REQ-045 | 按卷缓存 LRU(12) 与批注段级降级 | `lib/script.ts`、`reader/ReaderText.tsx` | T-045-1 | 切卷不重复转换；降级有角标提示 | 1 |
| T-046-1 | REQ-046 | `usePaging` 引入 step，`leafW/viewW` 正名 | `hooks/usePaging.ts` | — | 单叶行为与现状完全一致 | 1 |
| T-046-2 | REQ-046 | 对开纸面、脊影、页码 `3–4 ／62` | `Reader.tsx`、`reader/PageTurn.tsx`、`lib/typography.ts` | T-046-1 | ≥1440 自动对开；切单叶位置连续 | 1 |
| T-047-1 | REQ-047 | 滑动手势与边缘避让 | `hooks/useSwipe.ts`、`Reader.tsx` | T-046-1 | 与系统返回不冲突；有选区不翻 | 0.5 |
| T-047-2 | REQ-047 | 双击纸外空白进沉浸，Esc 退出 | `Reader.tsx`、`stores/prefs.ts` | T-047-1 | 与正文双击聚焦不冲突 | 0.5 |

**出口**：typecheck/build 通过；竖排 19 列、对开、单叶三种形态各截一张图比对；位置记忆与翻页不回归。

## 批次 F · 检索与数据（后端为主，可与 E 并行）

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-048-1 | REQ-048 | 迁移脚本：建 `block_fts`(trigram)、回填、三触发器 | `scripts/migrate-v3.ts` | — | 可重跑；体积实测记录 | 1 |
| T-048-2 | REQ-048 | 检索接口扩展：bm25 排序、分页、按书过滤、长短查询分流 | `lib/db.ts`、`routes/index.ts` | T-048-1 | 691 万字 ≤50 ms；2 字回落 | 1 |
| T-048-3 | REQ-048 | 前端检索页：分页、`《》`→高亮、约 N 条 | `routes/SearchPage.tsx` | T-048-2 | 翻页稳定，无重复条目 | 1 |
| T-049-1 | REQ-049 | 压缩 + ETag + 缓存头 | `app.ts`、`routes/index.ts` | — | 二次访问 304；体积 ≤1/3 | 0.5 |
| T-050-1 | REQ-050 | 单飞去重、退避重试、换源 | `lib/sources/index.ts` | — | 并发 5 只打 1 次；失败不缓存 | 1 |
| T-050-2 | REQ-050 | 抓取观测环形缓冲并入 `/api/stats` | `lib/sources/index.ts`、`routes/index.ts` | T-050-1 | 最近 50 条可查 | 0.5 |
| T-051-1 | REQ-051 | 切节算法与 `/sections` 接口 | `lib/sections.ts`、`routes/index.ts` | — | 《项羽本纪》≥8 节 | 1 |
| T-051-2 | REQ-051 | 目录抽屉加"本卷"一级 | `reader/ReaderToc.tsx` | T-051-1 | 跳转落点准确；无候选不显示 | 0.5 |

**出口**：旧接口全部保持兼容；`npm run probe` 与 `crawl` 不回归；迁移脚本在空库与满库各跑一次。

## 批次 G · 听读

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-052-1 | REQ-052 | 模型目录扫描、加载、预热，`/api/tts/voices` | `lib/tts/{sherpa,voices}.ts`、`routes/tts.ts` | — | 缺模型返回 `ready:false` 不抛错 | 2 |
| T-052-2 | REQ-052 | 合成接口与落盘缓存（含 `X-TTS-*` 头） | `routes/tts.ts`、`lib/tts/cache.ts`、`scripts/migrate-v3.ts` | T-052-1 | 同句重播 ≤50 ms | 2 |
| T-052-3 | REQ-052 | 并发队列（min(2,cpus/2)）与 LRU 淘汰 | `lib/tts/queue.ts`、`lib/tts/cache.ts` | T-052-2 | 队列 >32 返回 429 | 1 |
| T-052-4 | REQ-052 | 文本前端五步（繁简/异体/多音/断句/年号） | `lib/tts/frontend.ts` | T-052-2 | 同一句两种写法命中同一缓存 | 1.5 |
| T-053-1 | REQ-053 | 切句与播放队列、句间预取 2 句 | `lib/tts/split.ts`、`hooks/useSpeech.ts` | T-052-2 | 连续播报无空档 | 1.5 |
| T-053-2 | REQ-053 | 句级高亮与"3 秒不抢滚动"跟随 | `AudioBar.tsx`、`ReaderText.tsx` | T-053-1 | 手动滚动后不再被拽回 | 1 |
| T-053-3 | REQ-053 | 断点续听与 Media Session | `stores/prefs.ts`、`hooks/useSpeech.ts` | T-053-1 | 锁屏可暂停跳句 | 1 |

**出口**：无 GPU 机器上连续播完整卷；`/api/tts` 缓存命中率与磁盘占用可在 `/api/stats` 观测；RTF ≤1.0。

## 依赖与并行

```
E: T-043-1 → T-043-2
   T-044-1 → T-044-2
   T-045-1 → {T-045-2, T-045-3}
   T-046-1 → {T-046-2, T-047-1 → T-047-2}
   T-043 / T-044 / T-045 / T-046 四组互不依赖，可并行

F: T-048-1 → T-048-2 → T-048-3
   T-049-1 / T-050-1 → T-050-2 / T-051-1 → T-051-2   均独立

G: T-052-1 → T-052-2 → {T-052-3, T-052-4, T-053-1}
   T-053-1 → {T-053-2, T-053-3}
```

建议顺序：`T-044` 与 `T-043` 并行起手（一天内可见效果）→ `T-045` → `T-046` → `T-048`（单独提交迁移）→ `T-052` → `T-053`。

## 提交约定

- 一卡一 commit，格式 `feat(REQ-045): 简繁三档与原字对照`。
- 每批结束打 tag：`v3-e`、`v3-f`、`v3-g`。
- 完成即勾掉对应行，保留编号不删行。
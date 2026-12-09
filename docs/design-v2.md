# 设计 v2（对应 REQ-001 ~ REQ-041）

只写实现相关：交互流程、组件归属、状态存储、接口契约、边界处理。视觉基线见 `design.md`。
编号与 `requirements-v2.md`、`tasks-v2.md` 一一对应，改一条需求必须同步三份。

## 0. 通用约定

- 单文件 ≤300 行，超了先拆（`AGENTS.md` 硬约束）。
- 新增持久化字段进 `usePrefs`（键 `quanshi.v2`），`version` 升到 4，`migrate` 补默认值。
- 不用 `border-<color>/<n>` 透明度类，半透明边框写内联 `rgba`。
- 动效只从 `lib/motion.ts` 取；页面淡入用 `.animate-page`。
- 代码与文档里的路径一律相对仓库根（`apps/api/...`），不写绝对路径。

## 1. 数据与接口

### 1.1 接口

| 变更 | 契约 |
| --- | --- |
| 扩展 `GET /api/search` | 加 `scope=all\|book\|juan\|para`、`limit`；返回项加 `bookName`、`juanTitle`，供命令面板分组 |
| 新增 `GET /api/person/:name` | `{ name, total, books: [{ slug, name, count, hits: [{ juan, juanTitle, block, text }] }] }` |
| 新增 `POST /api/explain` | 入参 `{ slug, juan, blocks: number[], model }`；出参 `{ items: [{ block, text, model, at }] }`；命中缓存直返 |
| 新增 `GET /api/tts/voices` | `{ packs: VoicePack[] }`；`ready:false` 必须带 `reason` |
| 新增 `POST /api/tts` | 入参 `{ packId, text, rate?, voiceId?, pitch?, dict? }`；出 `audio/mpeg` 流 |
| 新增 `GET /api/tts/a/:hash` | 取已合成分片，`Cache-Control: public, max-age=2592000, immutable` |
| 新表 `person` / `mention` | `person(name, slug)`；`mention(person, book, juan, block, pos)`，索引 `(name)`、`(book,juan)` |
| 新表 `era` | `era(reign_title, start_year, end_year, note)`，人工校订并逐条标出处 |
| 新表 `translation` | `translation(book, juan, block, model, text, at)`，四列联合主键 |
| 新表 `tts_cache` | `tts_cache(hash PRIMARY KEY, pack, voice, bytes, dur_ms, hits, at)`，索引 `(at)` |
| 迁移 | `apps/api/scripts/migrate-v2.ts`，幂等，`npm run migrate` |

`POST /api/tts` 响应头：

| 头 | 用途 |
| --- | --- |
| `X-TTS-Cache` | `hit` / `miss`；前端据此决定是否写本地 Cache |
| `X-TTS-Hash` | 内容哈希，等于 `GET /api/tts/a/:hash` 的路径参数 |
| `Access-Control-Expose-Headers` | 必须暴露上面两个，否则前端读不到 |

### 1.2 环境变量

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `TTS_MODEL_DIR` | `apps/api/data/models` | 模型根目录，启动时扫描注册 |
| `TTS_DEFAULT_VOICE` | 首个就绪包 | 默认语音包 |
| `TTS_CONCURRENCY` | `min(2, cpus/2)` | 同时推理数，压测后再调 |
| `TTS_CACHE_DIR` | `apps/api/data/cache/tts` | 音频缓存目录 |
| `TTS_CACHE_MAX_GB` | `2` | 超限按 LRU 清理 |

模型目录约定，缺任一文件视为该包未安装：

```
data/models/kokoro-multi-lang-v1_0/{model.onnx, voices.bin, tokens.txt, lexicon-zh.txt}
data/models/vits-melo-tts-zh_en/{model.onnx, lexicon.txt, tokens.txt}
data/models/matcha-icefall-zh-baker/{model-steps-3.onnx, lexicon.txt, tokens.txt} + vocos-22khz-univ.onnx
```

## 2. 模块划分

### 2.1 前端

| 文件 | 职责 | 预算 |
| --- | --- | --- |
| `components/ui/CommandPalette.tsx` | 输入、分组、键盘导航 | ≤220 |
| `components/reader/MiniMap.tsx` | 卷内小地图，纯 CSS 变换，不读布局 | ≤120 |
| `components/reader/AudioBar.tsx` | 听读控制条：播放/语速/语音包/续听 | ≤180 |
| `components/reader/ScriptToggle.tsx` | 简繁切换与"看原字" | ≤60 |
| `lib/tts/engine.ts` | 引擎抽象与调度（system / server / custom） | ≤200 |
| `lib/tts/split.ts` | 句级切分 | ≤80 |
| `lib/tts/player.ts` | 单例 `<audio>`、Blob URL 生命周期、预取与 LRU | ≤160 |
| `lib/tts/dict.ts` | 收集用户词典差异项，随请求下发 | ≤60 |
| `lib/script.ts` | 简繁转换 + 用字表覆盖 + 按卷缓存 | ≤140 |
| `lib/commands.ts` | 命令注册表 | ≤120 |
| `routes/PersonPage.tsx` | 人物志 | ≤200 |

`prefs` 新增：`script: 'orig'|'trad'|'simp'`、`voicePack: string`、`voiceId: string`、`rate: number`、`autoNext: boolean`、`transOpen: boolean`、`dict: Record<string,string>`、`audioPos: {slug,juan,block,sentence} | null`。

### 2.2 后端

| 文件 | 职责 | 预算 |
| --- | --- | --- |
| `routes/tts.ts` | 协议层：校验、排队、命中判断、回吐流 | ≤120 |
| `lib/tts/engine.ts` | 模型扫描、加载、预热、单句合成 | ≤200 |
| `lib/tts/frontend.ts` | 五步文本前端管线 | ≤180 |
| `lib/tts/cache.ts` | 缓存读写、LRU、统计 | ≤120 |
| `lib/tts/queue.ts` | 串行队列与并发上限 | ≤100 |
| `scripts/prewarm-tts.ts` | 整卷预生成 | ≤120 |

## 3. 关键设计

### REQ-001 命令面板

- 触发：`⌘K` / `Ctrl+K` / 检索入口；`Esc` 关闭并把焦点还给原元素。
- 一次输入并行三路：本地书目（内存过滤 157 部）、`/api/search?scope=all`（防抖 200ms）、命令注册表（标题模糊匹配）。
- 分组顺序：动作 → 书 → 卷 → 段落；每项右侧内联快捷键。
- `↵` 执行，`Tab` 补全到当前项文本，`⌘↵` 新标签打开。
- 打开时 `body` 加 `overflow-hidden`，关闭移除。

### REQ-002 卷内小地图

- 位置：滚动容器右缘内 8px，宽 6px，只有自身 `pointer-events: auto`。
- 比例：`top = blockIndex / totalBlocks`，视口窗口高 = `可见段数 / 总段数`，用 `transform: translateY()` 绘制，不改 `top`（避免每帧布局）。
- 拖拽：`pointerdown` 捕获，`pointermove` 换算目标段，节流 60ms 调 `scrollToBlock(n)`。
- 窄屏（<768px）折叠为 3px 且不响应交互。

### REQ-003 键盘导航 / REQ-008 全屏

- 统一在 `hooks/useReaderKeys.ts` 注册；`isEditable(target)` 时全部跳过。
- `gg` 用 400ms 内二次 `g` 判定；`?` 打开快捷键浮层（复用命令面板的列表组件）。
- 全屏用 `requestFullscreen()`，失败时降级为"隐藏顶栏与工具栏"。

### REQ-004 引用卡

- 选区：`selectionchange` 节流 120ms；竖排下用 `Range.getClientRects()` 首矩形定位浮层。
- 取字符：以段落 DOM 的 `data-para` 为界，`Range` 相对段落文本算 `start/end`，与批注共用同一套偏移。
- 输出：`《{book}》{juanTitle}（段 {block+1}）：「{text}」`；多段选中用 `⇧` 合并，段间 `\n`。
- 兜底：`navigator.clipboard` 不可用时弹手动复制框。

### REQ-005 进度环

- 数据：`maxSeenBlock / totalBlocks`，`max` 存在 `prefs.pos[slug#no].max`。
- SVG `stroke-dasharray`，18px，朱色；hover 展开小卡，含"全书 N/M 卷"（来自 `/api/books`）。

### REQ-006 段落直链

- 渲染：每段 `id="p{i}"`、`data-para={i}`。
- 带 hash 打开：读 `location.hash`，`scrollIntoView({block:'center'})`，加 `.flash` 类 600ms 后移除。
- 越界（序号 ≥ 段数）：回落卷首并提示"该段不存在，已回到卷首"。

### REQ-011 简繁切换 / REQ-012 古籍用字表

- `opencc-js`，`cn → tw2`；转换在渲染层，`data-para`、批注偏移全基于原文，不受影响。
- 优先级：**自定义词组 > OpenCC 词组 > OpenCC 单字**。默认覆盖 20 组：后/後（皇后、太后、王后、后妃例外）、发/髮、干/乾/幹、里/裡、台/臺、云/雲、余/餘、斗/鬥、几/幾、松/鬆。
- 缓存：按 `slug#no` 存转换结果，LRU 20 卷。
- 原字：按住 `Alt` 临时显示原文，或长按 600ms。
- 繁体模式下批注仍存简体偏移，显示时同步转换，避免锚点错位。

### REQ-013 词条释义 / REQ-014 白话段译 / REQ-015 缓存

- 词条：本地 `data/glossary.json`（人名、地名、职官、年号），正文最长匹配高亮；未收录不显示下划线（宁缺勿错）。
- 段译：`POST /api/explain` 每段一次，单请求上限 20 段，前端 2 并发。
- Prompt 约束（写死在 `apps/api/src/lib/explain.ts`）：保留专名年号不改写、不增史实、逐句对应、不确定处保留原文并标"〔存疑〕"。
- 展示：原文下方浅底块，字号小一号，左上角标"机器译文 · {model} · {日期}"；开关关闭后整块隐藏。
- 缓存：`model` 变更即视为不同键；失败返回 502 且不落缓存。

### REQ-016 听读模式 / REQ-019 后台播放 / REQ-020 续听

- 状态机：`idle → loading → playing → paused → done`；切卷切书一律回 `idle` 并存断点。
- 切分：`。！？!?；;…` 为界（标点留句尾）；单句 >80 字再按 `，、：` 二次切；结果按段缓存。
- 播放：单例 `<audio>` + Blob URL，不用 Web Audio（省内存且支持 seek）；每段音频用完 `revokeObjectURL`。
- 预取：当前句播到 40% 时请求下一句；已到手的音频进 LRU（20 句），回跳不重算。
- 打断：切换或暂停时 `AbortController.abort()` 丢弃在途请求；队列清空但不取消服务端推理（服务端仍会落缓存，下次白拿）。
- 高亮：仅听读模式开启时把段落渲染成 `<span data-s={k}>`；关闭时整段渲染，避免常态损耗。
- 跟随：推进到新句 `scrollIntoView({block:'center',behavior:'smooth'})`；用户手动滚动则暂停跟随 3s。
- 自动进卷：`autoNext` 开启时卷末 `navigate` 下一卷，保留播放状态，不重载引擎。
- 后台：`navigator.mediaSession` 设 `metadata`（书名/卷名/封面）与 `play/pause/previoustrack/nexttrack`。
- 断点：每句写内存，每 5 句落一次盘写 `prefs.audioPos`。

### REQ-017 语音包

| 级别 | 引擎 | 体积 | 许可 | 用途 |
| --- | --- | --- | --- | --- |
| L1 | 浏览器 `speechSynthesis` | 0 | 随系统 | 秒开兜底，音质最差 |
| L2 | 服务端 Kokoro-zh | ~330MB | Apache-2.0 | 默认，多音色 |
| L3 | 服务端其它模型（VITS / Matcha） | 160–200MB | MIT / Apache-2.0 | 换嗓子的备选 |
| 自定义 | 用户填 `endpoint` | — | 用户自担 | 自建或局域网模型 |

```ts
interface VoicePack {
  id: string; label: string;
  engine: 'system' | 'server' | 'custom';
  lang: 'zh'; gender?: 'f' | 'm';
  voices: { id: string; label: string; gender?: string }[];
  license: string; sizeMb?: number;
  ready: boolean; reason?: string;
  endpoint?: string;
}
```

- 调度：`engine.speak(text, { rate, voiceId }) => { promise, cancel }`。
- 降级链：L2 失败 → L1，顶部提示一次（可关，记 7 天）；L1 也不可用 → 保留高亮滚动但不发声，明确提示"此设备无可用语音"。
- 自定义端点：设置页填 URL 与参数模板，试听通过才保存，保存前校验 `Content-Type` 为音频。
- 许可展示：列表每项标许可，`GPL` 类与闭源部署冲突时给警示文案。

#### 选型（只收免费开源，按服务器 CPU、无显卡过滤）

| 候选 | 许可 | 体积 | CPU 实时性 | 结论 |
| --- | --- | --- | --- | --- |
| Kokoro-82M v1.1-zh | Apache-2.0 | ~330MB | 第三方实测 RTF 0.33 | **主力**，100 个中文音色 |
| vits-melo-tts-zh_en | MIT | 163MB | 树莓派 4B 四线程 RTF 2.5，x86 服务器约 0.3–0.6（推算，需压测） | 备用，音色单一但稳 |
| matcha-icefall-zh-baker | Apache-2.0 | ~200MB | 与 VITS 同量级 | 备选，自带数字/日期 FST |
| CosyVoice2 / 3 | Apache-2.0 | 0.5B | 必须 GPU：RTX 5050 RTF 0.53、首声 5.4s，纯 CPU 判负 | 排除（无显卡） |
| IndexTTS2 | Apache-2.0 附"不得用于改进其他模型" | — | 需 GPU | 排除，许可不干净 |
| Fish Speech | Research License / 部分 CC-BY-NC-SA | — | 需 GPU | 排除，非商用 |
| MiniMax / 豆包 / 阿里云 | 商用按量 | — | — | 排除，与免费开源冲突 |

推理后端统一 sherpa-onnx（Apache-2.0，`sherpa-onnx-node` 直跑）：不装 Python、不装 torch、不依赖显卡，vits / matcha / kokoro 换模型只换配置。

### REQ-018 朗读词典与文本前端

模型只认字，古籍的坑全在喂进去之前，按顺序处理：

| 步骤 | 问题 | 处理 |
| --- | --- | --- |
| 繁→简 | 模型词表是简体，繁体直接喂会成片丢字 | 合成前转简体，显示仍用原字 |
| 异体归一 | 旣/既、敎/教、羣/群 不在词表 | 按 `data/variant.json` 映射到常用字 |
| 多音字 | onnx 模型不接受拼音标注 | 换成同音常用字（说→税、骑→记、阿房→婀旁），显示用原字 |
| 断句 | 文言无标点处切错就是断错气口 | 按虚词（之乎者也矣焉哉）与结构切 |
| 数字年号 | "熙宁三年"易读成"三 年" | 规则转写 |

- 位置：`apps/api/src/lib/tts/frontend.ts`，纯函数，入参原文 + 词典，出参可直接合成的串。
- 词典作用域：内置表在服务端（`data/polyphone.json`，约 200 条）；用户覆盖项存 `prefs.dict`，请求时随 `dict` 字段下发，合并规则**用户 > 内置**。
- 只下发差异项（用户改过或新增的词），避免每次传全量。

### REQ-021 人物志 / REQ-022 纪年 / REQ-023 批注地图

- 人名：抓取时跑"姓氏表 + 2–3 字名"候选，滤停用词写 `mention`；不做同名消歧，页面写明"同名未区分"。
- 纪年：正则 `(年号)(元|一二三…|数字)年` 查 `era` 换算；命中包 `<span class="era">`；卷内时间轴按段落取点，画在卷首折叠区。
- 批注地图：按 `book` 分组，`juan` 为横轴小格（6px），深浅按该卷批注数分档（1–2 / 3–5 / 6+）；点击跳 `/book/{slug}/{juan}#p{block}`。

### REQ-007 ~ REQ-010 阅读器细节

- 工具栏隐退：`scroll` 800ms 无操作 → `opacity .18`；`pointerenter` 顶部 60px 或按 `⌘` 恢复；隐退时 `pointer-events: none`。
- 排版：`READER` 增 `colMinV: 22`、`colMaxV: 34`；竖排列宽与水平字号解耦。
- 纸色过渡：正文容器加 `transition: background-color 240ms, color 240ms`；切换前 `requestAnimationFrame` 预置目标色，避免闪白。

### REQ-024 ~ REQ-028

- 双栏：CSS Grid 两列 + 中间 6px 拖拽条；联动用 `scroll` 比例映射，关闭时各滚各的。
- 导出：`Blob` 生成 Markdown，文件名 `全史库-批注-{yyyyMMdd}.md`；按书分节，每条带 `> 段 N`。
- 手势：`touchstart/move/end` 算位移方向，横向 >60px 且纵向 <40px 才判定，卷末才触发下一卷。
- 离线：Workbox `NetworkFirst` 缓存卷接口，`CacheStorage` 上限 200 卷；书架按 `caches.match` 显示角标。
- 翻页：仅横排桌面，`rotateY` 局部纸角 + 可选音效；`prefers-reduced-motion` 时禁用。

### REQ-029 服务端语音

- 协议层 `routes/tts.ts` 只做校验与回吐，推理在 `lib/tts/engine.ts`。
- 缓存键 `sha1(packId + voiceId + rate + normalizedText)`，落 `cache/tts/{hash前两位}/{hash}.mp3`，SQLite 记元数据；命中直接 `GET /api/tts/a/:hash` 语义，不发推理请求。
- 队列：`lib/tts/queue.ts` 串行执行，上限 `TTS_CONCURRENCY`；满了返回 429 + `retryAfter`，前端按位次提示，不给白屏。
- 预热：启动时加载模型并合成一句固定文本，消掉 1–2s 冷启。
- 预生成：`npm run tts:prewarm -- --books 史记,汉书` 按句合成该卷全部句子，产物与实时缓存共用同一 key，白天即为命中。
- 无 GPU 的取舍：
  - 音质上限锚定 Kokoro 这一档，不承诺声音克隆与情感控制。
  - 并发按核数封顶：RTF 0.33 约等于 1 核 1 路，2 核 2 路，超了排队。
  - 缓存即架构：浏览器 Cache → 服务端共享缓存 → 实时合成，命中率决定承载量。
  - 不留 GPU 分支，代码中不出现 `if (cuda)` 类配置。

界面精修（REQ-030 ~ REQ-041）的实现另见 `design-ui.md`。

## 4. 错误与降级

| 场景 | 服务端 | 前端表现 |
| --- | --- | --- |
| 模型未安装 | 503 `MODEL_MISSING` + `reason` | 该包置灰，悬停显示原因与安装路径 |
| 队列已满 | 429 `QUEUE_FULL` + `retry-after` | 提示"排在 N 位"，自动重试一次 |
| 推理异常 | 502 `SYNTH_FAILED` | 该句跳过并标红，继续下一句，不中断整卷 |
| 缓存写失败 | 照常返回音频 | 只在控制台告警，不影响播放 |
| 前端引擎不可用 | — | 依次降级 L2 → L1 → 静音高亮，每次只提示一次 |

## 5. 与既有约束的冲突处理

| 约束 | 处理 |
| --- | --- |
| 单文件 ≤300 行 | 按 §2 拆分；`Reader.tsx` 只保留编排 |
| 立体书不能用 3D | 新增动效不做 3D 变换；听读高亮只用背景色与透明度 |
| `border-*/opacity` 不生成 | 新边框一律内联 `rgba` |
| 无账号、不埋点 | 偏好与断点存 localStorage；服务端只记 `tts_cache.hits`，不含任何用户标识 |
| 前端零内嵌数据 | 语音包列表只从 `/api/tts/voices` 取，接口失败即报错，不在前端备一份 |
| 视觉求新 | 不做 3D 翻书、粒子、动态渐变背景；只在材质、版式、动效分寸上做加法 |

## 6. 验收方式

- 自动：`npm run typecheck`、`npm run build`、接口冒烟（`_tmp/probe.mjs` 扩新端点）。
- 语音性能：`npm run tts:bench -- --sentences 20` 输出每句 RTF 与首字延迟，落 `docs/bench-tts.md` 供后续对比。
- 并发：两路同时播放，观察第二路首字延迟是否 ≤ 单路 1.5 倍。
- 人工：按 `requirements-v2.md` 每条"验收"逐项过；视觉走 CDP 截图（`_tmp/shot.mjs`），不用 `--virtual-time-budget`。
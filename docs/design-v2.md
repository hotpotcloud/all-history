# 设计 v2（对应 REQ-001 ~ REQ-029）

只写实现相关：交互流程、组件归属、状态存储、边界处理。全局视觉基线仍见 `design.md`。

## 0. 通用约定

- 组件新增一律先拆分，单文件 ≤300 行（`AGENTS.md` 硬约束）。
- 新增持久化字段统一进 `usePrefs`（键 `quanshi.v2`），`version` 升到 4，`migrate` 补默认值。
- 一律不用 `border-<color>/<n>` 透明度类，半透明边框写内联 `rgba`。
- 动效只从 `lib/motion.ts` 取；页面淡入用 `.animate-page`。

## 1. 数据与接口

| 变更 | 内容 |
| --- | --- |
| 扩展 `GET /api/search` | 加 `scope=all\|book\|juan\|para`、`limit`；返回项加 `bookName`、`juanTitle`，供命令面板分组 |
| 新增 `GET /api/person/:name` | 返回 `{ name, total, books: [{ slug, name, count, hits: [{ juan, juanTitle, block, text }] }] }` |
| 新增 `POST /api/explain` | 入参 `{ slug, juan, blocks: number[], model }`；返回 `{ items: [{ block, text, model, at }] }`；命中缓存直接返回 |
| 新增 `GET /api/tts/voices` | 返回可用语音包元信息（含 `license`、`sizeMb`、`ready`）；`ready=false` 的包前端置灰并显示 `reason` |
| 新增 `POST /api/tts` | 服务端合成代理：入参 `{ packId, text, rate, pitch, voiceId }`，返回 `audio/mpeg` 流；密钥取环境变量，前端不接触；未配置返回 503 与原因 |
| 新表 `person` / `mention` | `person(name, slug)`；`mention(person, book, juan, block, pos)`，建 `(name)` 与 `(book,juan)` 索引 |
| 新表 `era` | `era(reign_title, start_year, end_year, note)`，人工校订，逐条标注出处 |
| 新表 `translation` | `translation(book, juan, block, model, text, at)`，主键四列联合 |
| 迁移 | `apps/api/scripts/migrate-v2.ts`，幂等，`npm run migrate` |

## 2. 新增前端模块

| 文件 | 职责 | 行数预算 |
| --- | --- | --- |
| `components/ui/CommandPalette.tsx` | 命令面板：输入、分组、键盘导航 | ≤220 |
| `components/reader/MiniMap.tsx` | 卷内小地图，纯 CSS 变换绘制，不读布局 | ≤120 |
| `components/reader/AudioBar.tsx` | 听读控制条：播放/语速/语音包/续听 | ≤180 |
| `components/reader/ScriptToggle.tsx` | 简繁切换按钮与"看原字"提示 | ≤60 |
| `lib/tts/engine.ts` | 语音引擎接口与调度（system / kokoro / http） | ≤200 |
| `lib/tts/split.ts` | 句级切分（含超长句二次切分） | ≤80 |
| `lib/script.ts` | 简繁转换封装 + 用字表覆盖 + 按卷缓存 | ≤140 |
| `lib/commands.ts` | 命令注册表（标题、快捷键、执行函数） | ≤120 |
| `routes/PersonPage.tsx` | 人物志 | ≤200 |

`prefs` 新增：`script: 'orig'|'trad'|'simp'`、`voicePack: string`、`rate: number`、`autoNext: boolean`、`transOpen: boolean`、`dict: Record<string,string>`、`audioPos: {slug,juan,block,sentence} | null`。

## 3. 关键设计

### REQ-001 命令面板

- 触发：`⌘K` / `Ctrl+K` / 检索入口；`Esc` 关闭并把焦点还给原元素。
- 一次输入并行三路：本地书目（内存过滤 157 部）、`/api/search?scope=all`（防抖 200ms）、命令注册表（标题模糊匹配）。
- 结果分组顺序：动作 → 书 → 卷 → 段落；每项右侧内联快捷键（Raycast 惯例）。
- `↵` 执行，`Tab` 补全到当前项文本，`⌘↵` 新标签打开。
- 面板不吃滚动：打开时 `body` 加 `overflow-hidden`，关闭移除。

### REQ-002 卷内小地图

- 位置：正文滚动容器右缘内 8px；宽 6px，`pointer-events: auto`，容器其余部分不拦截。
- 比例：`top = blockIndex / totalBlocks`，视口窗口高度 = `可见段数 / 总段数`，用 `transform: translateY()` 绘制，不改 `top`（避免每帧布局）。
- 拖拽：`pointerdown` 捕获，`pointermove` 按比例算出目标段，节流 60ms 调 `scrollToBlock(n)`。
- 窄屏（<768px）默认折叠为 3px 无交互，避免误触。

### REQ-003 键盘导航 / REQ-008 全屏

- 统一在 `hooks/useReaderKeys.ts` 注册；`isEditable(target)` 时全部跳过。
- `gg` 用 400ms 内二次 `g` 判定；`?` 打开快捷键浮层（复用 CommandPalette 的列表组件）。
- 全屏用 `document.documentElement.requestFullscreen()`，失败时静默降级为"隐藏顶栏/工具栏"。

### REQ-004 引用卡

- 选区：`selectionchange` 节流 120ms；竖排下用 `Range.getClientRects()` 取首个矩形定位浮层。
- 取字符：以段落 DOM 的 `data-para` 为界，`start/end` 由 `Range` 相对段落文本计算，与批注共用同一套偏移。
- 输出格式：`《{book}》{juanTitle}（段 {block+1}）：「{text}」`；多段用 `⇧` 合并，段间以 `\n` 分隔。
- 失败兜底：`navigator.clipboard` 不可用时弹出手动复制框。

### REQ-005 进度环

- 数据：`maxSeenBlock / totalBlocks`，`maxSeenBlock` 存在 `prefs.pos[slug#no]` 的扩展字段 `max`。
- 环用 SVG `stroke-dasharray`，18px，`stroke` 朱色；hover 展开小卡，含"全书 N/M 卷"（来自 `/api/books`）。

### REQ-006 段落直链

- 渲染：每段 `id={`p${i}`}`、`data-para={i}`，已有 `data-para` 复用。
- 打开带 hash：`useEffect` 读取 `location.hash`，`scrollIntoView({block:'center'})`，加 `.flash` 类 1 次（动画 600ms 后移除）。
- 越界（`p` 序号 ≥ 段数）：回落卷首，`toast` 提示"该段不存在，已回到卷首"。

### REQ-011 简繁切换 / REQ-012 古籍用字表

- 方案：`opencc-js`，`cn → tw2`（台湾正体，含词组转换）；转换在渲染层，`data-para`、批注偏移都基于原文，不受影响。
- 用字表优先级：**自定义词组 > OpenCC 词组 > OpenCC 单字**。默认覆盖 20 组：后/後（皇后、太后、王后、后妃例外）、发/髮、干/乾/幹、里/裡、台/臺、云/雲、余/餘、斗/鬥、几/幾、松/鬆。
- 缓存：按 `slug#no` 缓存转换结果，LRU 上限 20 卷，超出淘汰最旧。
- 原字：按住 `Alt` 临时显示原文（`onKeyDown/Up` 切换），或长按 600ms。
- 边界：繁体模式下若用户批注，批注存原文（简体）偏移，显示时同步转换，避免锚点错位。

### REQ-013 词条释义 / REQ-014 白话段译 / REQ-015 缓存

- 词条：本地点表 `data/glossary.json`（人名、地名、职官、年号各若干），正文用最长匹配高亮；未收录词不显示下划线（宁缺勿错）。
- 段译：`POST /api/explain` 每段一次，单次请求上限 20 段；前端串行 2 并发。
- Prompt 约束（写死在 `apps/api/src/lib/explain.ts`）：保留专名与年号不改写、不增补史实、逐句对应、不确定处保留原文并加"〔存疑〕"。
- 展示：原文下方浅底块，字号小一号，左上角标"机器译文 · {model} · {日期}"；全局开关关闭后整块隐藏。
- 缓存：命中直接返回；`model` 变更视为不同缓存键；失败返回 502 并提示"稍后再试"，不落缓存。

### REQ-016 听读模式 / REQ-019 后台播放 / REQ-020 续听

- 状态机：`idle → loading → playing → paused → idle`；切卷/切书一律回 `idle` 并保存断点。
- 句级切分：`。！？!?；;…` 为界（标点留在句尾）；单句 >80 字时再按 `，、：` 二次切；切分结果按段缓存。
- 高亮：仅在听读模式开启时，段落渲染为 `<span data-s={k}>`；关闭时整段渲染（避免常态性能损耗）。
- 滚动跟随：播放推进到新句时 `scrollIntoView({block:'center', behavior:'smooth'})`；用户手动滚动则暂停跟随 3s。
- 自动进卷：`autoNext` 开启时，卷末读完自动 `navigate` 到下一卷，并保留播放状态（不重载语音包）。
- 后台：`navigator.mediaSession` 设置 `metadata`（书名/卷名/封面）与 `play/pause/previoustrack/nexttrack`。
- 断点：每读完一句写 `prefs.audioPos`（每 5 句落一次盘，避免频繁写 localStorage）。

### REQ-017 语音包（三级供给）

| 级别 | 引擎 | 依赖 | 许可 | 体积 | 用途 |
| --- | --- | --- | --- | --- | --- |
| L1 | `speechSynthesis` 系统语音 | 浏览器 | 随系统 | 0 | 默认，零配置 |
| L2 | Kokoro-82M（`onnxruntime-web`） | 首次下载模型 | Apache-2.0 | ~80–120MB | 离线、可换音色 |
| L3 | 服务端开源引擎（sherpa-onnx） | 服务器 CPU | Apache-2.0 | 模型 160–330MB | 音色多、可离线、无外部依赖 |

- 接口：`interface VoicePack { id; label; engine: 'system'|'kokoro'|'http'; lang; gender?; sizeMb?; license; endpoint? }`。
- 调度：`engine.speak(text, {rate, pitch, voiceId})` 返回 `Promise<void>` 与 `cancel()`；L2/L3 播放分段音频时预取下一句（提前 1 句）。
- 回落：L2 加载失败或无网 → 自动切 L1，顶部提示一次（可关闭，记住 7 天）。
- 自定义：设置页允许填 `endpoint` 与参数模板，试听通过才保存；保存前校验返回音频 `Content-Type`。
- 许可展示：列表每项显示许可标签，`GPL` 类包与闭源部署冲突时给出警示文案。

#### L3 引擎选型（只收免费开源，按"服务器 CPU、无显卡"过滤）

| 候选 | 许可 | 体积 | CPU 实时性 | 结论 |
| --- | --- | --- | --- | --- |
| Kokoro-82M v1.1-zh | Apache-2.0 | ~330MB | 第三方实测 RTF 0.33 | **主力**，100 个中文音色 |
| vits-melo-tts-zh_en | MIT | 163MB | 树莓派 4B 四线程 RTF 2.5，x86 服务器约 0.3–0.6（推算，需压测） | 备用，音色单一但稳 |
| matcha-icefall-zh-baker | Apache-2.0 | ~200MB | 与 VITS 同量级 | 备选，自带数字/日期规则 FST |
| CosyVoice2 / 3 | Apache-2.0 | 0.5B | **必须 GPU**：RTX 5050 RTF 0.53、首声 5.4s；纯 CPU 被判负 | 排除（部署环境无 GPU） |
| IndexTTS2 | Apache-2.0 但附"不得用于改进其他模型" | — | 需 GPU | 排除，许可不干净 |
| Fish Speech | Research License / 部分 CC-BY-NC-SA | — | 需 GPU | 排除，非商用 |
| MiniMax / 豆包 / 阿里云 | 商用按量计费 | — | — | 排除，与"免费开源"冲突 |

推理后端统一用 sherpa-onnx（Apache-2.0，`sherpa-onnx-node` 直接跑）：不装 Python、不装 torch、不依赖显卡，vits / matcha / kokoro / zipvoice 换模型只换配置不换代码。这是选它而不是"每个模型写一套 Python 服务"的理由。

#### 真正难的不是模型，是文本前端

模型只认字，古籍的坑全在喂进去之前：

| 步骤 | 问题 | 处理 |
| --- | --- | --- |
| 繁→简 | 模型词表是简体，繁体直接喂会大量丢字 | 合成前先转简体，显示仍用原字 |
| 异体归一 | 旣/既、敎/教、羣/群 不在词表 | 按表映射到常用字，否则读音乱 |
| 多音字 | onnx 模型不接受拼音标注 | 替换为同音常用字（说→税、骑→记、阿房→婀旁），显示用原字 |
| 断句 | 文言无标点处切错就是断错气口 | 按虚词（之乎者也矣焉哉）与结构切 |
| 数字年号 | "熙宁三年"易读成"三 年" | 规则转写，或用 matcha 的 number/date FST |

五步写成 `apps/api/src/lib/tts/frontend.ts` 纯函数管线：入参原文 + 词典，出参可直接合成的串。

#### 缓存与队列（不做这层 CPU 会打满）

- 缓存键 `sha1(normalizedText + packId + rate)`，落 `apps/api/data/cache/tts/{前两位}/{hash}.mp3`，SQLite 记 `(hash, pack, bytes, at)` 做索引。
- 保留 30 天，超 2GB 按 LRU 清。
- 推理串行排队，并发上限 `min(2, cpus/2)`；按句请求，不整卷预生成。
- 启动时加载模型并合成一句预热，消掉首次 1–2s 冷启。

#### 无 GPU 的取舍（部署环境已确认无显卡）

算力只有 CPU，架构要围绕"少算"而不是"算得快"：

- **音质上限就是 Kokoro 这一档**。放弃声音克隆与情感控制，不对这两项作承诺。
- **并发是硬上限**：RTF 0.33 意味着 1 核约撑 1 路实时，2 核撑 2 路。第 3 个听众进队列，接口返回排队位次，而不是让他对着黑屏等。
- **缓存即架构**：书是公共内容，你听的段落别人也在听。一级命中走浏览器 Cache，二级命中走服务端共享缓存，三级才实时合成。命中率直接决定这台机器能供多少人。
- **夜间预生成**：`npm run tts:prewarm -- --books 史记,汉书 --voice kokoro-xiaobei` 整卷合成落盘，白天几乎不推理。按 8MB/卷估，100 卷约 800MB。
- **不留 GPU 分支**：代码里不写 `if (cuda)` 这类可选路径，避免长期挂着一个跑不起来的配置项。

### REQ-018 朗读词典

- 存储：`prefs.dict`，键为"词+上下文"（如 `说|游说` → `shuì`），作用域 `book:<slug>` 或 `global`。
- 应用：TTS 前对文本做替换——把多音字替换为同音常用字喂给引擎（引擎普遍不认拼音标注），同时保留原字用于高亮。
- 内置表：`data/polyphone.json` 约 200 条，来自常见史书用例，可编辑。
- 导入导出：JSON 文件，便于分享。

### REQ-021 人物志 / REQ-022 纪年 / REQ-023 批注地图

- 人名抽取：抓取时对段落跑"姓氏表 + 2–3 字名"候选，过滤停用词，写入 `mention`；不做同名消歧，页面明确写"同名未区分"。
- 纪年：正文正则 `(年号)(元|一二三…|数字)年`，查 `era` 表换算；命中即包 `<span class="era">`；卷内时间轴按段落顺序取点，绘制在卷首折叠区。
- 批注地图：按 `book` 分组，`juan` 为横轴小格（每格 6px），颜色深浅 = 该卷批注数分档（1–2 / 3–5 / 6+）；点击跳 `/book/{slug}/{juan}#p{block}`。

### REQ-007 ~ REQ-010 阅读器细节

- 工具栏隐退：`scroll` 监听 800ms 无操作 → `opacity .18`；`pointerenter` 顶部 60px 或按 `⌘` 恢复；隐退时 `pointer-events: none`。
- 排版：`READER` 增加 `colMinV: 22`、`colMaxV: 34`；竖排列宽与水平字号解耦。
- 纸色过渡：给正文容器加 `transition: background-color 240ms, color 240ms`；切换前先 `requestAnimationFrame` 预置目标色，避免闪白。

### REQ-024 ~ REQ-029

- 双栏：CSS Grid 两列 + 中间 6px 拖拽条；滚动联动用 `scroll` 比例映射，关闭联动时各滚各的。
- 导出：`Blob` 生成 Markdown，文件名 `全史库-批注-{yyyyMMdd}.md`；内容按书分节，每条带 `> 段 N` 引用块。
- 手势：`touchstart/move/end` 计算位移与方向，横向 >60px 且纵向 <40px 才判定滑动，卷末才触发下一卷。
- 离线：Workbox `NetworkFirst` 缓存 `/api/books/*/juan/*`，`CacheStorage` 上限 200 卷；书架按 `caches.match` 显示已下载角标。
- 翻页：仅横排桌面，`transform: rotateY` 局部纸角 + 可选音效；`prefers-reduced-motion` 时禁用。
- 服务端语音：`apps/api/src/routes/tts.ts` 只做协议层，推理在 `apps/api/src/lib/tts/engine.ts`（sherpa-onnx）；模型路径由环境变量给出，缺模型时该包 `ready:false`。

## 4. 与既有约束的冲突处理

| 约束 | 处理 |
| --- | --- |
| 单文件 ≤300 行 | 按 §2 拆分；`Reader.tsx` 只保留编排，新增逻辑进 hooks 与子组件 |
| 立体书不能用 3D | 新增动效一律不做 3D 变换；听读高亮只用背景色与透明度 |
| `border-*/opacity` 不生成 | 所有新边框写内联 `rgba` |
| 无账号、不埋点 | 所有偏好与断点存 localStorage；不上报行为 |

## 5. 验收方式

- 自动：`npm run typecheck`、`npm run build`、接口冒烟（`_tmp/probe.mjs` 扩展新端点）。
- 人工：按 `requirements-v2.md` 每条"验收"列逐项过；视觉走 CDP 截图（`_tmp/shot.mjs`），不用 `--virtual-time-budget`。
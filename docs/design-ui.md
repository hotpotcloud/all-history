# 界面精修（REQ-030 ~ REQ-041）

只写实现：材质、版式、动效、语汇四组。接口与数据结构见 `design-v2.md`，需求原文见 `requirements-v2.md` 第六、七节。

四组，从"表面像纸"到"用读书人的词"。

#### 材质：让表面读作纸

**REQ-030 纸面颗粒**

- 内联 SVG filter 生成，不加载图片：`<feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/>`，平铺 180×180。
- 混合按纸色分档：刻本 `multiply .06`、素纸 `multiply .04`、青简 `soft-light .05`。
- 只铺正文容器与书架背景，不铺浮层和按钮（会把字弄脏）。
- 静态，绝不加动画——动一次等于每帧重绘整屏，直接掉帧。
- 父容器加 `isolation: isolate`，否则 `mix-blend-mode` 会漏到全局，影响对比度。

**REQ-041 光影统一**

- 令牌：`--shadow-1: 2px 3px 8px rgba(23,22,20,.18)`、`--shadow-2: 4px 8px 20px rgba(23,22,20,.22)`。
- 光源固定在左上 135°，所有投影 x/y 偏移为正，不允许出现反向阴影。
- 书脊亮部在左、暗部在右；书口亮线在右缘。

#### 版式：古籍的骨

**REQ-031 界行（乌丝栏）**

- `repeating-linear-gradient(to left, var(--rule) 0 1px, transparent 1px var(--col-w))`，`background-position: right top`——必须从右缘起算，才和 `vertical-rl` 的列起点对齐。
- `--col-w` 由列宽计算后写入容器 style，随字号实时变；关闭时移除 background。
- 颜色随纸色：刻本 `rgba(138,106,74,.12)`、素纸 `rgba(184,166,142,.10)`、青简 `rgba(107,127,122,.14)`。

**REQ-059 正文用字**

- 三档，全在工具栏「字体」面板里选，互斥：系统宋体（0 KB）／思源宋体（刻本感）／霞鹜文楷（楷体，长文不累）。
- 族名写成"自定义族 + 系统回退"，如 `"Quanshi Kai", "Kaiti SC", KaiTi, serif`；字体没加载完也不会排版崩。
- 楷体字面小、字怀空，行距自动 +0.12（`FONT_LINE_ADJUST`），这是唯一按字体调的度量，不暴露给用户。
- 字体一变必须按新度量重分页：`layoutSig` 里要含 `prefs.font`，否则会漏行或页底半行。
- 面板里每行标出「首次 xxx KB · 许可」，让用户知道自己在为什么付费（流量）。
- **未加载的字体不得用自身字形渲染预览** —— 那会让"打开面板"变成一次 1.5 MB 下载。用 `document.fonts.check()` 判定，未加载就继承系统衬线体显示名字。

**REQ-032 标点挤压**

- `text-spacing-trim: trim-start`（Chrome 123+）、`hanging-punctuation: allow-end`（Safari）。
- 竖排加 `font-feature-settings: "palt" 1` 走比例字宽。
- 不支持就退回全宽标点，不做 JS 测量兜底——那会把每段都变成布局计算。

**REQ-033 专名号**

- 命中词包 `<span class="pn">`，竖排给 `border-right`、横排给 `border-bottom`，1px。
- 行内元素边框随行自动断开，天然实现"跨行断线"，不需要额外测量。
- 与词条点注冲突时专名号优先显示（静态可见），点击仍弹释义。

#### 动效：只解释，不装饰

**REQ-034 展开转场**

- `framer-motion` 的 `layoutId={slug}`，书墙书封与阅读器头部缩略共用同一个 id。
- 420ms，`[0.22,1,0.36,1]`；正文 `opacity` 延迟 120ms 起，先到位置再显字。
- 返回走同一 id 反向；路由切换前 `flushSync`，避免一帧空白。
- `prefers-reduced-motion` 降为 200ms 淡入。
- 坑：书墙有 `overflow: hidden`，书封飞出会被切边，过渡期间临时放开，结束复原。

**REQ-036 聚焦模式**

- 双击段落写 `data-focus="n"`，CSS `[data-focus] > p:not([data-focus="n"]) { opacity: .28 }`，过渡 180ms。
- `Esc` 或再次双击退出，退出不改 `scrollTop`。
- 听读进行中禁用聚焦——两套对比度同时生效会互相打架。

**REQ-040 读完钤印**

- 卷末哨兵用 `IntersectionObserver`，0.6 阈值触发一次。
- 朱印 SVG 28×28：`scale .92→1` 240ms，停 1.2s，`opacity→0` 400ms。
- 记 `prefs.stamped[slug#no]`，二次进入不显示；不累计、不排行。

#### 语汇：用读书人的词

**REQ-038 卷进度**

- 首页卡片"卷 12 / 130"，进度环 hover 才出百分比。
- 统计口径统一用"部 / 卷 / 万字"，不混用"篇"。

**REQ-037 书签带**

- 顶栏下方朱色条，宽 120px、高 3px，向下垂 18px 梯形（`clip-path`）。
- 文案 `续读《史记》卷十二`，点击跳 `/book/{slug}/{juan}#p{block}`，复用 `useScrollRestore`。
- 无 `prefs.last` 时不渲染，不留空位。

**REQ-039 句读朱点**

- 批注类型扩 `type: 'dot' | 'text'`，dot 只存位置不存文字。
- 渲染为字右下 3px 圆点（竖排换算坐标）；hover 出 220ms 气泡，显示时间与备注。
- 导出 Markdown 时转成 `〔·〕`，保留位置感。

**REQ-042 一叶一屏**

竖排不是"横向滚动条"，是翻阅一叶叶纸。做法是**不做 DOM 分页**——正文仍是一整条连续列流，只把滚动步进对齐到页宽；段落锚点、字号调整、跳段全沿用原坐标，于是与位置记忆、批注、目录天然兼容。

- 纸页结构：纸（`width = 列数 × 列宽 + 2 × gutter`）内含滚动区 + 34px 书脚。书脚在滚动区**外**，页码不会被正文压住；页宽是列宽整数倍，翻页就不会切出半截字（这是第一版最大的败笔：478 宽恰好是 8.39 列）。
- 列数不写死：`列数 = floor((min(视口宽 × .88, 1160) − 2 × 28) / 列宽)`，夹在 4–30。屏幕宽就多排，字号大就少排——一页始终铺满纸，1440 宽 30px 字号约 19 列，一叶 500 余字。用户按 `A±` 调字号后，页宽、列数、总叶数一起重算（版式签名驱动 `usePaging` / `useReaderPos` 重新测量），位置以首段为锚守住。
- 位置读取不用 `scrollLeft` 的绝对值：`vertical-rl` 容器的起点停在滚动区间的一端，Chrome 是 `max`、负值系是 `0`，一滚到底还会被 clamp。改为挂载时探一次"写 `-1` 能不能生效"定下轴向，之后一律算「距起点距离」。
- 滚轮：`{passive:false}` + `preventDefault`，`deltaY` 转整叶位移；触控板自带横向分量时让给浏览器；280ms 冷却 + 42px 累计，避免一次滚动连翻数页。
- 键盘：`→ / PageDown / Space` 下一叶，`← / PageUp` 上一叶；输入框内不接管。
- 吸附：正文异步落定后 700ms 把位置对齐到整叶起点（用 `floor` 不用 `round`，宁可留在包含锚点段的那一叶）。进入阅读器时段落贴住起点侧不留白，否则会顺移到下一叶。
- 书脚页码只在总叶数 > 1 时出现，单叶短卷只留白。

**REQ-035 边缘翻页**

- 桌面 ≥1024px，左右各 10% 宽透明热区，hover 显 12px chevron。
- 点击前判 `getSelection().isCollapsed`，有选区则忽略。
- 方向必须随 `writing-mode`：竖排右缘为上一卷（阅读方向从右起），横排左缘为上一卷。

## 量值对照

界面已按这组数字实现，改版先从 `apps/web/src/lib/constants.ts` 改，不要在组件里写魔数。

效果图两张，作视觉基准：

- `docs/assets/ui-reader.png` — 阅读器竖排，一屏 8 列写满
- `docs/assets/ui-shelf.png` — 书架，函目 + 书墙 + 书签带
- `docs/assets/ui-page-turn.png` — 竖排一叶（19 列自动排 + 书脚页码），REQ-042 定稿

| 项 | 值 | 令牌 |
| --- | --- | --- |
| 纸页宽 | 列数 × 列宽 + 2 × 28；列数自动排（4–30），可用宽 = min(视口 × .88, 1160) | `PAGE` + `lib/typography.ts` |
| 竖排列宽 | 字号 × 行高（默认 30 × 1.9 ≈ 57） | `vColPx()` |
| 字号 | 18–46，步长 2，工具栏 `A−/A+` | `READER.colMin/colMax` |
| 书脚高 | 34（一行正文的呼吸） | `FOOT.h` |
| 翻页热区 | `clamp(36px, 7%, 56px)` | `reader/PageTurn.tsx` |
| 界行周期 | 同列宽，从右缘起算 | `--leaf-col` |
| 界行色 | 刻本 `.13` / 素纸 `.11` / 青简 `.15` | `LEAF_RULE` |
| 颗粒强度 | 正文 `.06/.04/.05`，书架 `.035` | `GRAIN.ink` / `GRAIN.shelf` |
| 书封 | 116 × 176，窄屏 90 × 140 | `BOOK` |
| 卷数小字 | 数字 11px/600 `#54452F`，单位 10px `#7A6851` | 组件内联 |
| 书签带 | 10 × 30，距书封右缘 26 | `RIBBON` |
| 钤印 | 40 × 40，视口左下 36 / 96 | `PAGE.sealSize` |
| 投影 | s1 / s2 / book / page 四档 | `SHADOW` |

两条实现上的坑，写下来免得重犯：

1. 颗粒用 `::after` 覆盖而非 `z-index:-1`。父级有背景时负层会被背景盖住，覆盖层才能同时压在字与纸上；代价是必须 `pointer-events:none`，否则整屏不能点。
2. 钤印哨兵不能只给 1px。滚到底时，1px 哨兵正好落在底部导航条上方被判为不可见，`IntersectionObserver` 永不触发；给 8px 并配 `threshold .6` 才稳。

## 尚未实现

批次 D 里还差三项，均不阻塞当前版本：`REQ-032` 标点挤压（等 `text-spacing-trim` 在目标浏览器铺开）、`REQ-033` 专名号（依赖词条点注的实体表）、`REQ-034` 展开转场（要改路由层，单独做一次）、`REQ-039` 句读朱点（要扩批注数据结构）。`REQ-035` 的边缘热区已在竖排落地（`reader/PageTurn.tsx`，左缘为下一叶），横排仍待补。
# 设计 v3 · 阅读体验（REQ-043 ~ REQ-047）

对应 `requirements-v3.md` 批次 E。只动前端，不改接口与表。

## REQ-043 版式面板

**落点**：`components/reader/TypePanel.tsx`（Popover + Radix Slider），入口放工具栏"竖/横"右侧。

三项控件：字号 18–46（步长 1）、行距 1.5–2.6（步长 0.1）、纸色三档沿用现有色卡。

**关键：拖动与持久化分离。** zustand persist 每次 `set` 都写 localStorage，滑杆每秒几十次会卡。做法：

- 面板内部持 `draft`（本地 state），拖动时只更新 draft，`Reader` 用 `draft ?? prefs.colSize` 传给 `ReaderText`，正文即时重排。
- `onValueCommit`（松手）才写 store，同时更新版式签名 → 分页重算一次。
- `usePaging` 的 `layoutSig` **只能取 commit 后的值**，否则每帧重挂 effect（清定时器、重测量、再吸附），页码会抖。

面板底部给实时反馈：`每叶 19 列 · 共 31 叶`，数据取自 `pg.page/pg.total` 与 `vCols()`。

## REQ-044 首屏瘦身

`App.tsx` 的 6 个路由改 `React.lazy`，`Suspense` 的 fallback 用纸色骨架（不用 spinner，避免闪白）。

```tsx
const Reader = lazy(() => import('@/routes/Reader'));
```

- 书架挂载后 `requestIdleCallback` 预取阅读器 chunk，点书即到。
- `vite.config.ts` 加 `manualChunks`：`react`/`react-dom` 一包，`framer-motion` 一包（书墙要用，进不了懒加载），其余按路由自然分割。
- 目标：首屏 gzip ≤120 KB（现状 188 KB，阅读器与 NoteDrawer/ReaderToc 占大头）。

**坑**：`Suspense` 包裹会新增一层 DOM，`.animate-page` 的 key 必须仍在路由内容上，否则切页动画失效；书墙的 2D 分层不能被子组件的 `transform` 打断（见 `design.md` §5）。

## REQ-045 简繁切换

**选型**：`opencc-js`（Apache-2.0，浏览器端，`cn⇄tw` 词组模式）。动态 `import()`，首屏不加载；首次切换约 60 KB gzip。

**三档**：`orig`（原字）/ `simp`（简体）/ `trad`（繁体）。默认 `orig`，写作 `prefs.script`。

**古籍用字表** `data/script-overrides.json` 约 20 组，管 opencc 词组规则覆盖不到的专名与旧读，例：

| 原 | 错转 | 应作 | 场合 |
| --- | --- | --- | --- |
| 后 | 後 | 后 | 皇后、太后 |
| 干 | 幹 | 干 | 干戈、若干 |
| 余 | 餘 | 余 | 自称"余" |
| 丰 | 豐 | 丰 | 丰采（视上下文） |

转换后按表做二次替换，只在该书命中词表时生效。

**缓存**：`lib/script.ts` 内 `Map<string, string[]>`，key = `${slug}#${no}:${mode}`，上限 12 卷，超出按插入序淘汰。3 万字整卷转换实测目标 ≤100 ms（opencc-js 约 30 ms/万字）。

**批注锚点风险（必须写进代码注释）**：锚点是 `{ block, start, end }` 字符偏移，转换可能改变段长（个别词组 1→2 字）。策略是逐段记录 `lenDelta`；某段长度变化时，该段批注降级为段级标注（不画行内下划线，点段落时提示），不做偏移映射——映射做不准，降级比错位诚实。

**Alt 看原字**：`keydown` 时整卷切回 `orig`，`keyup` 恢复当前档。不逐字双写 DOM（会让竖排列宽抖动）。

## REQ-046 双页对开

不改"一屏一叶"的模型，只把步进从 1 叶改成 2 叶。

- `leafW = 每叶列数 × 列宽 + 2 × gutter`（沿用 `vPaperW`）。
- 对开时 `paperW = 2 × leafW + SPINE.w(24)`；滚动容器宽 = `paperW`，一次滚 `2 × leafW`。
- `usePaging` 增加 `step` 参数：`go(d)` 位移 `d × step × leafW`；页码 `floor(dist / (step×leafW)) × step + 1`，显示 `3–4 ／62`。
- 断点：`vw ≥ 1440` 自动对开；`prefs.spread: 'auto' | 'single'` 可强制单叶。
- 中间脊影：`linear-gradient(to right, rgba(0,0,0,.06), transparent 18%, transparent 82%, rgba(0,0,0,.06))` 叠在纸面上，不占布局。

**坑**：`cw` 有两个含义——"一叶宽"和"视口宽"。函数里一律叫 `leafW` 与 `viewW`，别再用 `cw`，否则叶数会算成一半。

## REQ-047 触屏手势

`hooks/useSwipe.ts`：`touchstart` 记 `(x, y, t)`，`touchend` 算 `dx / dy`。

- 触发：`|dx| > 40` 且 `|dx| > |dy| × 1.5` 且 `Δt < 600ms`。
- 方向：竖排左滑 = 下一叶（内容左移）；横排不做分页，手势不注册。
- 起始点距屏幕左右边缘 <24 px 时不接管，让系统返回手势先走。
- 正文有选区（`!getSelection().isCollapsed`）时不翻页。

**双击冲突**：正文双击已是聚焦模式（REQ-036）。沉浸改为双击纸外空白（深色区），`prefs.zen` 隐去工具栏与底部导航，`Esc` 或再次双击退出。两个手势不在同一目标上，不冲突。
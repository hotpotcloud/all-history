# 任务拆分 v2（对应 REQ-001 ~ REQ-029）

任务 ID 规则：`T-需求号-序号`。同一 REQ 的任务有先后依赖时串行，无依赖可并行。
估时以"熟悉本仓库"为前提，单位天。

## 批次 A · 第一批（2 周，P0）

### 轨道 1：阅读连续性

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-006-1 | REQ-006 | 段落 `id` 与 hash 定位 | `reader/ReaderText.tsx`、`hooks/useHashJump.ts` | — | 刷新后仍在同段；越界回落并提示 | 0.5 |
| T-002-1 | REQ-002 | 小地图静态绘制 | `reader/MiniMap.tsx` | T-006-1 | 比例与段数一致，不遮挡正文 | 1 |
| T-002-2 | REQ-002 | 小地图拖拽定位 | `reader/MiniMap.tsx`、`hooks/useReaderPos.ts` | T-002-1 | 落点误差 ≤1 段 | 1 |
| T-003-1 | REQ-003 | 键位注册与快捷键浮层 | `hooks/useReaderKeys.ts`、`ui/KeySheet.tsx` | — | 输入框内不触发 | 1 |
| T-005-1 | REQ-005 | 进度记录（`pos.max`） | `stores/prefs.ts`、`Reader.tsx` | — | 来回滚动不虚增 | 0.5 |
| T-005-2 | REQ-005 | 进度环组件 | `reader/ProgressRing.tsx` | T-005-1 | 本卷/全书两级信息 | 0.5 |
| T-004-1 | REQ-004 | 选区浮层与引文格式 | `reader/SelectionMenu.tsx` | — | 竖排偏移正确 | 1 |
| T-001-1 | REQ-001 | 命令注册表 | `lib/commands.ts` | T-003-1 | 动作可被检索并执行 | 0.5 |
| T-001-2 | REQ-001 | 面板 UI 与三路合并 | `ui/CommandPalette.tsx` | T-001-1 | 输入"宋"三组结果齐全 | 1.5 |

### 轨道 2：语言（简繁）

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-012-1 | REQ-012 | 古籍用字表（20 组） | `data/script-overrides.json` | — | 皇后/后来/头发/太后 全对 | 0.5 |
| T-011-1 | REQ-011 | 转换封装与按卷缓存 | `lib/script.ts` | T-012-1 | 3 万字 ≤100ms | 1 |
| T-011-2 | REQ-011 | 切换按钮与 Alt 看原字 | `reader/ScriptToggle.tsx`、`ReaderToolbar.tsx` | T-011-1 | 批注锚点不错位 | 0.5 |

### 轨道 3：听觉（先做 L1 可用版）

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-016-1 | REQ-016 | 句级切分与缓存 | `lib/tts/split.ts` | — | 超长句二次切分 | 0.5 |
| T-016-2 | REQ-016 | 系统语音引擎 | `lib/tts/engine.ts` | T-016-1 | 连续播放不中断 | 1 |
| T-016-3 | REQ-016 | 听读 UI：高亮 + 跟随滚动 | `reader/AudioBar.tsx`、`ReaderText.tsx` | T-016-2 | 用户手动滚动后 3s 内不抢滚动条 | 1.5 |
| T-020-1 | REQ-020 | 断点续听 | `stores/prefs.ts`、`Shelf.tsx` | T-016-2 | 重开浏览器从原句续 | 0.5 |
| T-019-1 | REQ-019 | Media Session | `lib/tts/engine.ts` | T-016-2 | 锁屏可暂停/跳段 | 0.5 |

### 轨道 4：阅读器细节

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-009-1 | REQ-009 | 竖排列宽与行高解耦 | `lib/constants.ts`、`ReaderToolbar.tsx` | — | 22–34 字可调，跨卷保留 | 0.5 |
| T-007-1 | REQ-007 | 工具栏隐退 | `ReaderToolbar.tsx`、`hooks/useAutoHide.ts` | — | 不影响正文点击 | 0.5 |
| T-008-1 | REQ-008 | 全屏 | `hooks/useReaderKeys.ts` | T-003-1 | Esc 退出后位置不变 | 0.5 |
| T-010-1 | REQ-010 | 纸色过渡 | `Reader.tsx`、`styles.css` | — | 无闪白 | 0.5 |

**批次 A 出口条件**：typecheck/build 通过；首页到正文 ≤3 次点击；任意一卷 3 秒内定位到上次段落；选中文字 2 次操作拿到引文；朗读 3 万字不中断。

## 批次 B · 第二批（第 3–4 周，P1）

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-017-1 | REQ-017 | 语音包抽象与列表 | `lib/tts/engine.ts`、`routes/AboutPage.tsx`（设置区） | T-016-2 | 试听、切换立即生效 | 1 |
| T-017-2 | REQ-017 | Kokoro 本地加载 | `lib/tts/kokoro.ts` | T-017-1 | 离线可用；失败回落 L1 | 2 |
| T-017-3 | REQ-017 | 语音包协议层 `POST /api/tts` + 自定义端点 | `api/routes/tts.ts`、`lib/tts/engine.ts` | T-017-1 | 缺模型返回 503 且该包置灰；保存前校验音频类型 | 1.5 |
| T-018-1 | REQ-018 | 朗读词典与替换 | `lib/tts/dict.ts`、`data/polyphone.json` | T-016-2 | 标注后本卷读音正确 | 1 |
| T-013-1 | REQ-013 | 词条点注最小版 | `api/scripts/build-glossary.ts`、`reader/Glossary.tsx` | — | 点词出卡，无把握不显示 | 2 |
| T-014-1 | REQ-014 | `POST /api/explain` | `api/lib/explain.ts`、`api/routes/index.ts` | — | 20 段/次，串行 2 并发 | 2 |
| T-015-1 | REQ-015 | 译文缓存表 | `api/lib/db.ts`、`api/scripts/migrate-v2.ts` | T-014-1 | 命中 ≤50ms | 0.5 |
| T-014-2 | REQ-014 | 段译展示与全局开关 | `reader/TransBlock.tsx` | T-014-1 | 标注模型与日期 | 1 |
| T-021-1 | REQ-021 | 人名倒排索引 | `api/scripts/build-persons.ts`、新表 | — | 跨书聚合正确 | 2 |
| T-021-2 | REQ-021 | 人物志页面 | `routes/PersonPage.tsx` | T-021-1 | 首屏 ≤400ms | 1.5 |
| T-022-1 | REQ-022 | 年号表与换算 | `data/era.json`、`lib/era.ts` | — | 常见年号正确，无把握不显示 | 1.5 |
| T-023-1 | REQ-023 | 批注密度条 | `routes/NotesPage.tsx` | — | 100 条 ≤50ms | 1 |

**批次 B 出口条件**：语音包可换可回落；简繁与白话可关；人物志与年号在 3 部书上抽样正确。

## 批次 C · 后续（P2）

| 任务 | REQ | 内容 | 估时 |
| --- | --- | --- | --- |
| T-024-1 | REQ-024 | 双栏对读与拖拽分栏 | 2 |
| T-025-1 | REQ-025 | 批注导出 Markdown | 0.5 |
| T-026-1 | REQ-026 | 移动端手势 | 2 |
| T-027-1 | REQ-027 | 离线缓存 | 3 |
| T-028-1 | REQ-028 | 翻页动效 | 2 |
| T-029-1 | REQ-029 | sherpa-onnx 接入：模型扫描、加载、启动预热、单句合成 + `tts:bench` 压测脚本 | 2 |
| T-029-2 | REQ-029 | 文本前端管线：繁简 / 异体 / 多音 / 断句 / 年号 | 2 |
| T-029-3 | REQ-029 | 服务端共享缓存 + 并发队列与排队反馈 | 1.5 |
| T-029-4 | REQ-029 | 废弃：CosyVoice2 接入（部署无 GPU，纯 CPU 不可实时） | — |
| T-029-5 | REQ-029 | 夜间预生成 CLI（整卷合成落盘） | 1 |

## 批次 D · 界面精修（穿插做，不改数据结构）

建议放在批次 A 之后：这批不动接口与表，纯前端，任何时刻可停。

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-030-1 ✅ | REQ-030 | 纸面颗粒与纸色混合 | `styles.css`、`lib/constants.ts` | — | 正文对比度降 <2%；无可见色带 | 0.5 |
| T-041-1 ✅ | REQ-041 | 光影令牌与统一投影 | `lib/constants.ts`、`Book3D.tsx` | — | 截图影向一致 | 0.5 |
| T-031-1 ✅ | REQ-031 | 界面界行 | `reader/ReaderText.tsx`、`styles.css` | T-009-1 | 改字号后线的列对齐 | 1 |
| T-032-1 | REQ-032 | 标点挤压与避头尾 | `styles.css` | — | 标点占位减半 | 0.5 |
| T-038-1 ✅ | REQ-038 | 卷进度语汇 | `CaseSection.tsx`、`Book3D.tsx`、`reader/ReaderToolbar.tsx` | — | 无 NaN，数字取自接口 | 0.5 |
| T-034-1 | REQ-034 | 书架到阅读的展开转场 | `Shelf.tsx`、`Reader.tsx`、`lib/motion.ts` | — | 任意位置无跳变 | 1.5 |
| T-036-1 ✅ | REQ-036 | 聚焦模式 | `reader/ReaderText.tsx`、`styles.css` | — | 退出后滚动位置不变 | 1 |
| T-035-1 | REQ-035 | 边缘翻页热区 | `reader/EdgeNav.tsx` | — | 有选区时不触发 | 1 |
| T-033-1 | REQ-033 | 专名号 | `reader/ReaderText.tsx`、`lib/annotate.ts` | T-013-1 | 跨行断开，不压字 | 1 |
| T-037-1 ✅ | REQ-037 | 首页书签带 | `Book3D.tsx`、`CaseSection.tsx` | — | 落点与离开时一致 | 0.5 |
| T-039-1 | REQ-039 | 句读朱点 | `reader/NoteDrawer.tsx`、`lib/annotate.ts` | — | 一屏 50 点不糊 | 1 |
| T-040-1 ✅ | REQ-040 | 读完钤印 | `reader/JuanSeal.tsx`、`stores/prefs.ts` | — | 只出现一次，可关 | 0.5 |
| T-042-1 ✅ | REQ-042 | 分页内核：轴向探测、整叶位移、滚轮与键盘 | `hooks/usePaging.ts` | T-009-1 | 滚轮一下翻一叶且方向正确 | 1.5 |
| T-042-2 ✅ | REQ-042 | 纸页整数列 + 书脚页码 + 左右热区 | `routes/Reader.tsx`、`reader/PageTurn.tsx`、`lib/typography.ts`、`hooks/useViewportW.ts` | T-042-1 | 翻页不切半截字 | 1 |
| T-042-3 ✅ | REQ-042 | 整叶吸附与位置恢复 | `hooks/usePaging.ts`、`hooks/useReaderPos.ts` | T-042-2 | 从书目返回仍在同一叶 | 0.5 |

## 依赖图（并行建议）

```
A: T-006 → T-002(1→2)      T-003 → T-001(1→2) → T-008
   T-005(1→2)  T-004        T-012 → T-011(1→2)
   T-016-1 → T-016-2 → {T-016-3, T-019, T-020}
   T-009  T-007  T-010   ← 可独立并行
B: T-014-1 → {T-015, T-014-2}
   T-017-1 → {T-017-2, T-017-3}
   T-021-1 → T-021-2
C: T-017-3 → T-029-1 → {T-029-2, T-029-3}
   T-029-3 → T-029-5
D: T-030/T-041/T-032/T-038 互不依赖，可同时开
   T-009-1 → T-031-1        T-003-1 → T-036-1
   T-013-1 → T-033-1        T-034/T-035/T-037/T-039/T-040 独立
   T-009-1 → T-042-1 → T-042-2 → T-042-3
```

## 提交约定

- 一个任务一个 commit，信息格式 `feat(REQ-016): 听读模式句级高亮与跟随`。
- 每个批次结束打 tag：`v2.0-a`、`v2.0-b`。
- 任务完成即勾掉本文件对应行（保留编号，不删行）。
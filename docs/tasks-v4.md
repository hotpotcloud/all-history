# 任务拆分 v4（对应 REQ-054 ~ REQ-056）

任务 ID 规则同前：`T-需求号-序号`。估时单位天，以"熟悉本仓库"为前提。
设计见 `design-v4-shelf.md`，需求见 `requirements-v4.md`。

## 批次 H · 首页重构（只动前端）

| 任务 | REQ | 内容 | 改动 | 依赖 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- | --- | --- |
| T-054-1 | REQ-054 | 尺寸换算：`span / spineW / spineH`，含 ±5px 错落 | `components/shelf/spine.ts`、`lib/constants.ts` | — | 528 卷最厚最高；同卷数一排不齐平 | 0.5 |
| T-054-2 | REQ-054 | 墙主体：按函分簇、簇缝与分隔线、架板、射灯、左右薄渐隐 | `components/shelf/SpineWall.tsx` | T-054-1 | 1440 宽下 177 根不横滑 | 1 |
| T-054-3 | REQ-054 | fit 自适应：`ResizeObserver` 量宽，压进容器（0.62–1.5），<900 不压 | `SpineWall.tsx` | T-054-2 | `boxScrollW == boxW` | 0.5 |
| T-054-4 | REQ-054 | 整条书脊按函上色 + 存目/已录两档透明度 | `SpineWall.tsx`、`constants.ts` 的 `CAT_TINT` | T-054-2 | 墙面出现十五道色带，存目不消失 | 0.5 |
| T-054-5 | REQ-054 | 悬停卡：贴脊侧浮动、右优先左兜底、纵向夹在墙内 | `SpineWall.tsx` | T-054-2 | 卡不压朝代轴；悬停不压暗整墙 | 0.5 |
| T-054-6 | REQ-054 | 抽书动效：`.spine-pull` + 延迟 20ms 跳转 | `styles.css`、`SpineWall.tsx` | T-054-2 | 点击有"抽出"位移再切页 | 0.5 |
| T-054-7 | REQ-054 | 卷首收窄：h1 压到 clamp(32,4.4vw,48)、提要一行、统计 + 三动作 | `routes/Shelf.tsx` | — | 整页高 ≤1100 | 0.5 |
| T-055-1 | REQ-055 | 跳面板：实底弹层、朝代 8 快选 + 15 函目、模糊过滤 | `components/shelf/JumpPanel.tsx` | — | 空输入可点选；输入"金"命中《金瓶梅》 | 1 |
| T-055-2 | REQ-055 | 键盘：J 开、↑↓ 选、↵ 进、ESC 关；输入框内不劫持 J | `routes/Shelf.tsx`、`JumpPanel.tsx` | T-055-1 | 全流程不摸鼠标 | 0.5 |
| T-056-1 | REQ-056 | 函目标尺：与墙共用 fit 后的宽度与缝；宽段显示函名、窄段退成竖线 | `components/shelf/CatRuler.tsx` | T-054-3 | 标尺首尾与墙首尾对齐（40 / 1400） | 0.5 |
| T-056-2 | REQ-056 | 聚焦：非当前簇 0.30、下方展开封面网格（首屏 18 部） | `Shelf.tsx`、`SpineWall.tsx` | T-056-1 | 聚焦与退出来回不丢筛选态 | 1 |
| T-056-3 | REQ-056 | 聚焦后视角下移：按帧等 section 挂载，锚点 135px | `Shelf.tsx` | T-056-2 | 标尺完整、首行封面完整 | 0.5 |
| T-056-4 | REQ-056 | 标尺悬停联动：扫过即亮对应簇 | `CatRuler.tsx`、`SpineWall.tsx` | T-056-1 | 移开即恢复 | 0.5 |

## 横切

| 任务 | 内容 | 改动 | 完成标准 |
| --- | --- | --- | --- |
| T-X-1 | 端口统一到 6166 / 6167（含 `strictPort`、proxy、后端默认值） | `vite.config.ts`、`api/src/config.ts`、文档 | 本地与线上一致，不再出现 5173 / 8787 |
| T-X-2 | 四态验收截图脚本 | `_tmp/shot-shelf.mjs`（不入库） | default / hover / focus / jump 各出一张 |

**出口**：`npm run build -w @all-history/web` 通过；四态截图对照 `requirements-v4.md` 验收列逐项签名；返回首页位置记忆不回归。
# 任务 v5（REQ-057 ~ 058）

| 编号 | 任务 | 文件 | 状态 |
| --- | --- | --- | --- |
| T-057-1 | 补 opacity 刻度（12/18/22/28/62/72/78/82/88/92） | `apps/web/tailwind.config.js` | 完成 |
| T-057-2 | 阅读器工具栏次要文字改实色（ink2/ink3/line，ring 提到 35） | `components/reader/ReaderToolbar.tsx` | 完成 |
| T-057-3 | 卷末导航禁用态 0.40 → 0.70，图标改 ink3 | `components/reader/ReaderNav.tsx` | 完成 |
| T-057-4 | 配色审计脚本（读 dist CSS 核对类是否生成）+ `npm run audit:colors` | `scripts/audit-colors.mjs`、`package.json` | 完成 |
| T-057-5 | 构建后跑审计，确认 72 类全生成 | — | 完成 |
| T-058-1 | 404 兜底页加标题/原因/双出口 | `App.tsx` | 完成 |
| T-X-1 | 文档三件齐（需求/设计/任务）与索引、AGENTS 硬约束同步 | `docs/`、`AGENTS.md` | 完成 |
| T-X-2 | 重新构建并发布，线上验证阅读页与 404 | — | 完成 |

## 横切注意

- 审计脚本必须在 build 之后跑；改完配色先 build 再 audit，否则读的是上一次的产物。
- 新写 UI 时若需要"比 ink 淡一档"，优先 `ink2` / `ink3` / `paper-dim` / `paper-mute` 四个实色；确实要透明度就用刻度内整数。
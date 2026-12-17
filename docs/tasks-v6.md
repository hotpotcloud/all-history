# 任务 v6（批次 J）

对应 REQ-059 ~ REQ-061。顺序即依赖顺序，J1 不做完不要动 J2。

| 卡片 | 任务 | 改动 | 完成标准 | 估时 |
| --- | --- | --- | --- | --- |
| J1 | 字体调研与准入 | 新建 `docs/design-v6-fonts.md` 准入表 | 每个候选字体标明许可证/覆盖/体积/结论；京华老宋体的排除理由写清 | 0.3 人日 |
| J2 | 字体切片脚本 | 新建 `tools/fonts/build-fonts.py`；`apps/web` 加 `@fontsource/noto-serif-sc`、`@fontsource/lxgw-wenkai`（devDependencies） | 跑一次产出 4 个 woff2 + `apps/web/src/styles/fonts.css`；单片 < 1 MB；`unicode-range` 为压缩区间 | 0.6 人日 |
| J3 | 常量与偏好 | `lib/constants.ts` 加 `FONTS`/`FontKey`/`FONT_LINE_ADJUST`；`stores/prefs.ts` 加 `font`、`setFont`、version 5、migrate、partialize | 老偏好升级后 `font` 补为 `system`；`npm run typecheck` 通过 | 0.2 人日 |
| J4 | 字体面板 | 新建 `components/reader/FontPicker.tsx`（≤ 300 行） | 三项列表含体积与许可；未加载字体不用自身字形渲染（开面板零下载）；选中时等 `document.fonts.load` 完成，4 秒超时兜底；ESC 与外点关闭 | 0.5 人日 |
| J5 | 工具栏接入与重分页 | `ReaderToolbar.tsx` 加按钮与面板挂载；`ReaderText.tsx` 加 `fontFamily`；`routes/Reader.tsx` 算 `lineH`、把 `font` 并进 `layoutSig` | 切换字体后页码按新度量重算、不溢出；竖排列高同步 | 0.4 人日 |
| J6 | 浏览器验收 | 脚本 `_tmp/shot-font.mjs`（不入库） | 清偏好后横排/竖排各一次：起始系统栈 → 开面板思源仍 `unloaded` → 选楷体后 `loaded`；截图 4 张 | 0.3 人日 |
| J7 | 文档与索引 | `docs/README.md` 加 v6 三行；`docs/design-ui.md` 补字体栈说明；`AGENTS.md` 补生成命令与「面板不得用未加载字体渲染预览」 | 索引能直接点到这里 | 0.2 人日 |

## 交付物清单

- 代码：`tools/fonts/build-fonts.py`、`apps/web/src/styles/fonts.css`、`apps/web/public/fonts/*.woff2`、`components/reader/FontPicker.tsx`；改动 `constants.ts`、`prefs.ts`、`styles.css`、`ReaderText.tsx`、`ReaderToolbar.tsx`、`routes/Reader.tsx`。
- 文档：`requirements-v6.md`、`design-v6-fonts.md`、`tasks-v6.md`。
- 验收证据：横排/竖排各一组"面板打开态 + 楷体正文态"截图。

## 后续可接

- 朱雀仿宋：找到可用下载源后按 J2 同一脚本加一个 `SOURCES` 条目即可，前端只需在 `FONTS` 加一并改 `FONT_LINE_ADJUST`。
- 字体与"日间/夜间纸色"的联动预设：属于偏好组合，不是新机制，等有人提再排。
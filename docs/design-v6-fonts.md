# 设计 v6：正文字体切换与自托管字体

对应 REQ-059 ~ REQ-061。本文只讲怎么做的，以及为什么不能那么做。

## 一、字体准入表

判定标准（REQ-061）：**许可允许商用 + 修改 + 自托管再分发**。中文字体上网页必须子集化切片，切片产物就是"修改版"，因此凡是"禁止修改字形"或"禁止传播修改版"的许可，无论多好看都不能用。

| 字体 | 许可证 | 简体覆盖 | 切片后体积 | 结论 |
| --- | --- | --- | --- | --- |
| 思源宋体 Source Han Serif SC / Noto Serif SC | SIL OFL 1.1 | 常用字全，GB18030 二级含 8105 通用规范汉字 | core 678 KB + ext 413 KB | **采用**（刻本感正文） |
| 霞鹜文楷 LXGW WenKai | SIL OFL 1.1 | GB 版约 46,490 字 | core 862 KB + ext 764 KB | **采用**（楷体正文） |
| 朱雀仿宋 Zhuque Fangsong | SIL OFL 1.1 | GB2312 6763 约 93%，生僻字缺 | — | 待接入：npm 无包、上游下载源当前不可达，缺字回落系统字体后可再评估 |
| 花园明朝 HanaMin A/B | 花園フォントライセンス + SIL OFL | 4.5 万 + 4.7 万字形，几乎全覆盖 | 极大 | 仅作生僻字兜底：字形按日式规范，部分字不合中文写法，不能当正文主字体 |
| 思源黑体 Source Han Sans | SIL OFL 1.1 | 同思源宋体 | — | 备用：只适合界面/标题，不做正文 |
| 京华老宋体 KingHwa_OldSong | 自定义"免费商用" | 常用字齐 | — | **排除**：许可要求"请勿修改字形、不许传播修改版"，与子集化分发冲突 |

排除项要留在表里，否则下一个人看到它"最像旧铅字"又会捡起来。

## 二、为什么自托管 + 切片

- **不自托管**：谷歌字体域国内不可达；任何第三方 CDN 都会把首屏字体依赖和访客 IP 一起外包出去。
- **不整包**：`@fontsource/lxgw-wenkai` 整包 woff2 约 8.8 MB，`@fontsource/noto-serif-sc` 简体单片 1.5 MB。直接上等于让选字体的用户下载一个 App。
- **切片策略**：按 GB2312 分级。`core` = 一级常用 3755 字 + ASCII(0x20–0x7E) + 中文标点集（`，。、；：？！“”‘’（）《》〈〉【】〔〕—…·．　`）；`ext` = 二级 3008 字。两片各自生成**按实际子集码点合并的紧凑 `unicode-range`**（连续码点压成 `U+X-Y`），浏览器只请求命中当前文本的那一片。
- 生僻字落在两片之外时，`@font-face` 不命中，自动回落字体栈里的下一个族（系统宋体），不会出现豆腐块。

实测产物（`apps/web/public/fonts/`）：

| 文件 | 体积 | 字数 |
| --- | --- | --- |
| `song-core.woff2` | 678.2 KB | 3876 |
| `song-ext.woff2` | 412.9 KB | 3034 |
| `kai-core.woff2` | 862.3 KB | 3876 |
| `kai-ext.woff2` | 764.1 KB | 3034 |

字体生成器：`tools/fonts/build-fonts.py`（`python tools/fonts/build-fonts.py`）。它读 `node_modules/@fontsource/*` 里的 woff2 作输入，用 fonttools 的 `Subsetter` + `flavor=woff2` 输出到 `apps/web/public/fonts/`，同时重写 `apps/web/src/styles/fonts.css`（4 个 `@font-face`，文件头注明"生成，勿手改"）。
`@fontsource/noto-serif-sc`、`@fontsource/lxgw-wenkai` 只在生成时用，运行时不需要 —— 它们属于开发依赖。

## 三、加载时序：用户不选就不下载

要点只有一句：**`@font-face` 只声明，不 `preload`**。浏览器只有在某个元素真的用到该族、且码点落在 `unicode-range` 内时才发起请求。

由此产生一个坑：字体面板每行都用各自字体族渲染预览名，看起来是好事，实际是**一打开面板就下载 1.5 MB**（实测 `document.fonts` 里立刻出现两个 `loaded`）。修法：

```
canPreview(key) = key === 'system' ? true
                : document.fonts.check(`16px "${firstFamily(family)}"`, '天地玄黄')
```

未加载的面板行**不把 `fontFamily` 写进 style**，继承系统衬线体显示名字；已加载（或正在加载）的行才用自己的字形预览。选中时用 `document.fonts.load('16px "族名"')` 真等下载完成再关面板，配 4 秒 `Promise.race` 超时兜底，期间按钮上一枚旋转的 `Loader2`。

## 四、切换后必须重分页

阅读器按"每页装多少字"分页，而这个量由字号、行距、页宽、**字体度量**共同决定。换字体不重算就会漏行或半行。实现上把字体并进布局签名：

```
lineH = +(prefs.lineHeight + FONT_LINE_ADJUST[prefs.font]).toFixed(2)
layoutSig = `${prefs.colSize}-${lineH}-${paperW}-${prefs.font}`
```

`FONT_LINE_ADJUST`：系统宋体 0、思源宋体 0、霞鹜文楷 **0.12**。楷体字面偏小、字怀空，行距不放松会显得挤。竖排时列高用同一个 `lineH`，所以横竖两态一起正确。

## 五、偏好与迁移

`prefs` 落盘在 `localStorage['quanshi.v2']`（注意不是 `quanshi.prefs`），persist `version` 4 → 5：

- 新增 `font: FontKey`，默认 `'system'`；
- `migrate` 里 `if (!s.font) s.font = 'system'`；
- `partialize` 补 `font`。

老用户升级后无感落到系统字体，不触发任何下载。

## 六、组件归属

| 组件 | 职责 |
| --- | --- |
| `components/reader/FontPicker.tsx` | 面板本体：三项列表、体积与许可标注、`canPreview` 零下载预览、选中等待下载、ESC/外点关闭 |
| `components/reader/ReaderToolbar.tsx` | 「字体」按钮（`Type` 图标，开时变朱色）与面板挂载点 |
| `components/reader/ReaderText.tsx` | 接 `fontFamily?` 并落到根 `style`，正文唯一字体出口 |
| `routes/Reader.tsx` | 解析 `FONTS[prefs.font].family`、算 `lineH`、把 `font` 并进 `layoutSig` |
| `stores/prefs.ts` | `font` 字段、`setFont`、版本迁移 |
| `lib/constants.ts` | `FONTS`（name/note/family/kb/license）、`FontKey`、`FONT_LINE_ADJUST` |

`FONTS` 里每个族都写成"自定义族名 + 系统回退"，例如 `"Quanshi Kai", "Kaiti SC", KaiTi, serif`，保证字体未加载时也不会排版崩。

## 七、验收方式

不写单测，用真实浏览器跑：CDP 起一个 headless Chrome，清 `quanshi.v2` 后重载 → 读正文 `font-family`（应为系统栈）→ 开面板 → 读 `document.fonts` 状态（思源必须仍是 `unloaded`）→ 选楷体 → 等 `document.fonts.ready` → 再读 family 与状态（应为 `Quanshi Kai loaded`、`Quanshi Song unloaded`）。横排、竖排各跑一遍，各存一张截图。

## 八、踩坑记录

- **PowerShell 的 `.Replace("…","…\n…")` 不会解释 `\n`**，会把两个字符字面写进源码，把 import 行搞坏。多行插桩一律用编辑器/Edit 工具，不要用 `-replace`。
- `@import` 必须位于 CSS 文件最前（`@font-face` 生成的 `styles/fonts.css` 要在 `@tailwind` 之前 import），否则 Vite 告警且可能被后置。
- fonttools 对 `feat/morx/FFTM` 表报 `NOT subset; dropped` 属正常，脚本仍然成功；PowerShell 会把 stderr 当错误、退出码 1，别误判失败。
- `@fontsource/lxgw-wenkai` 只有 300/500/700 三档字重，没有 400。取 500 作正文，并在 `@font-face` 里声明成 `font-weight: 400`，让正文统一用该字面。
- `document.fonts.check()` 是判断"某族是否已加载"的可用手段；对未加载的 web 字体返回 `false`，对系统字体返回 `true`。
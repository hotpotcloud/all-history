# 全史库 · 书目维护手册

> 这一份回答两个问题：**书从哪来**、**怎么加进来**。后期扩充书目（哪怕扩到三四百部）照此执行即可。

## 1. 书目的唯一事实源

`apps/api/books.json`，一个数组，每项一本书。前端不存书目，所有列表都由 `/api/books` 下发。

启动时后端把每项 `upsert` 进 `books` 表（按 `slug` 冲突更新），所以**改完 JSON 重启即生效**，不用手工写 SQL。

## 2. 字段规范

| 字段 | 必填 | 说明 | 示例 |
| --- | --- | --- | --- |
| `slug` | ✔ | 全站唯一，小写英文/拼音，决定 URL `/book/:slug` | `songshi` |
| `name` | ✔ | 书名，不带《》 | `宋史` |
| `author` | ✔ | 著者，多人用「等」或顿号 | `脱脱等` |
| `dyn` | ✔ | **必须命中 `DYSPAN` 字典**，决定朝代轴归属 | `南宋` |
| `era` | ✔ | 成书/成书所处时代，用于书目页副标题 | `元` |
| `juan` | ✔ | 标称卷数（用于书脊厚度与统计） | `496` |
| `cat` | ✔ | 十五函之一，必须与 `CAT_ORDER` 完全一致 | `正史` |
| `ord` | ✔ | 函内次序，同函同代时用它微调 | `1` |
| `src` | ✔ | 源站：`zgg` / `zdic` / `xug` | `zgg` |
| `ref` | ✔（zgg/xug） | 源站路径标识 | `songshi` |
| `pid` | ✔（zdic） | 汉典古籍的史部编号 | `1234` |
| `mode` | ✔ | `full` 全书可读；`ref` 只有书目与目录 | `full` |
| `note` | ✖ | 一句话题解，展示在书目页 | `纪传体北宋史` |

**硬约束**

- `dyn` 不在 `DYSPAN` 里 → 朝代轴筛不到它，书会"消失"（只在"全部"可见）。新增朝代写法要先补 `packages/shared/src/index.ts` 的 `DYSPAN`。
- `cat` 拼错一个字 → 该书不进任何函（`CAT_ORDER.indexOf` 返回 -1）。
- `slug` 重复 → 后一条覆盖前一条，静默丢书。

## 3. 三个源站怎么找书

| 源 | 目录页 | 正文页 | 编码 | 覆盖特征 |
| --- | --- | --- | --- | --- |
| `zgg` 古典文学网 | `https://www.zggdwx.com/{ref}.html` | `https://www.zggdwx.com/{ref}/{N}.html` | UTF-8 | 常见史书最全、结构最稳，**首选** |
| `zdic` 汉典古籍 | `https://gj.zdic.net/shibu/{pid}/` | `https://gj.zdic.net/shibu/{pid}/{cid}.html` | UTF-8 | 按四部分类，史部细目全，适合补稀见书 |
| `xug` 虚阁 | `https://www.xuges.com/{path}/index.htm` | `https://www.xuges.com/{path}/{NNN}.htm` | **GBK** | 笔记、别史、民国史著较多，部分卷多页合并 |

**选源优先级**：`zgg` → `zdic` → `xug`。同一本书能在 `zgg` 拿到就别用 `xug`（要处理 GBK 与多页）。

**找书路径**

1. 古典文学网：站内「史部/古典小说/诸子」分类页翻，或站内搜索书名，落到 `/{ref}.html` 即得 `ref`。
2. 汉典古籍：`gj.zdic.net/shibu/` 下列出 正史、编年、纪事本末、别史、杂史、诏令奏议、传记、史钞、载记、时令、地理、职官、政书、目录、史评 十五类，点进去看到 `/shibu/{pid}/` 即得 `pid`。
3. 虚阁：分类页找到书，URL 形如 `/gdwx/xxx/index.htm`，取中间段即得 `path`。

## 4. 探测一本新书（先验再录）

新增前先跑探测脚本，确认目录与正文都能取到、且段落不是空壳：

```bash
# 目录页
npm run probe -- https://www.zggdwx.com/songshi.html

# 正文页（顺带看首段与字数）
npm run probe -- https://www.zggdwx.com/songshi/1.html
```

脚本会打印：HTTP 状态、判定编码、页面标题、目录条数（若像目录页）、首段文本与前 3 条链接。
**判定标准**：目录页能解析出 ≥ 5 条卷链接；正文页首段 ≥ 50 字。

## 5. 新增一本书的标准流程

```bash
# ① 探测目录页，确认能列出卷
npm run probe -- <目录页URL>

# ② 追加到 books.json（建议放在对应 cat 的 ord 末尾，便于回看）

# ③ 重启后端，确认书目与朝代轴都认了它
curl.exe -s http://127.0.0.1:8787/api/books | findstr "新书名"

# ④ 抓目录（只索引，不抓正文）
npm run crawl -- --book <slug> --from 1 --to 0   # 0 表示不限

# ⑤ 抽三卷验证（首、中、末），字数过小即为空壳
curl.exe -s http://127.0.0.1:8787/api/books/<slug>/juan/1
```

第 ⑤ 步的判据：单卷 `chars` 低于 300，多半是源站改版或反爬（返回导航页），此时换源或标记 `mode=ref`。

## 6. 分类归属怎么定（十五函）

| 函 | 收什么 | 易错点 |
| --- | --- | --- |
| 正史 | 二十四史 | 只放 24 部，不加《清史稿》 |
| 补史 | 清史稿、新元史 | 与正史分函，不混 |
| 编年 | 资治通鉴、续资治通鉴长编、明实录类 | 「实录」归编年，不归政书 |
| 纪事本末 | 通鉴纪事本末、宋史纪事本末等 | 一事一篇的才归此函 |
| 别史 | 国语、战国策、逸周书、载记 | 国别体在此 |
| 政书 | 通典、文献通考、唐会要、大明会典 | 制度、律令、百官 |
| 地理 | 水经注、洛阳伽蓝记、徐霞客游记、方志 | 行记、伽蓝、水道 |
| 史评 | 史通、文史通义、读通鉴论 | 议论史法史事 |
| 目录 | 郡斋读书志、四库提要 | 书目与提要 |
| 传记 | 列女传、高僧传、名臣碑传 | 人物专书 |
| 杂史 | 野记、见闻、私史 | 与「小说」界限：有史实骨架归杂史 |
| 演义 | 三国演义、东周列国志 | 历史演义，非武侠 |
| 小说 | 章回、拟话本、世情 | 水浒、金瓶梅在此 |
| 笔记 | 世说新语、搜神记、聊斋、梦溪笔谈 | 志怪、博物、丛谈 |
| 民国 | 民国史著、近现代史 | 用 `dyn: 民国` 或 `清末民国` |

`dyn` 常用值（必须在 `DYSPAN` 内）：上古、夏商、商周、春秋、战国、秦汉、西汉、东汉、三国、两晋、南北朝、隋唐、唐、五代、十国、北宋、南宋、辽、金、西夏、元、明、明清、清、清末民国、民国、通代、专题。

## 7. `ord` 怎么用

函内排序优先级：**函序 → 存目置后 → 朝代起点 → ord**。
所以同一函同一朝代的书，靠 `ord` 决定先后；不同朝代的书不需要调 `ord`。
`明清` 是特例：排序键加 0.5，排在「明」之后、「清」之前。

## 8. 扩充到新源（写适配器）

若要接第四个源站，新增 `apps/api/src/lib/sources/xxx.ts`，实现统一接口：

```ts
export interface Source {
  fetchIndex(book: Book): Promise<Array<{ no: number; title: string; url: string }>>;
  fetchJuan(book: Book, entry: CatalogEntry & { url: string }): Promise<{ title: string; paras: string[]; source: string } | null>;
}
```

要点：

- 目录解析失败要抛错（上层会记录为 `fail`），不要返回空数组冒充成功。
- 正文切段优先按 `<p>`；若源站只用 `<br>`，按句读（。！？）切块兜底（`zdic.ts` 即此策略）。
- GBK 页面用 `new TextDecoder('gbk')`；多页卷用 `path|001.htm,002.htm` 形式在 `url` 里表达并在 `fetchJuan` 合并。
- 完成后在 `sources/index.ts` 注册，并把 `SourceKey` 联合类型加上新值。

## 9. 已废弃 / 不可用的源（勿重复试）

`guoxue123.com`、`zhonghuadiancang.com`、`99lib.net`、`kanunu8.com`、`99csw.com`（403）、`eywedu.com`（超时）、wikisource 移动版（超时）、`raw.githubusercontent.com`、jsDelivr。
虚阁 `gdwx/xs/bj/mjbl`（明季北略）已成空壳页，已下架。

## 10. 批量扩充的检查清单

- [ ] 每条 `dyn` 都在 `DYSPAN` 内，且朝代轴对应节点计数 +1
- [ ] 每条 `cat` 都在 `CAT_ORDER` 内，函目 chips 数目对得上
- [ ] `slug` 无重复（`node -e "const b=require('./apps/api/books.json');const s=new Set();b.filter(x=>s.size===s.add(x.slug).size&&console.log('dup',x.slug))"`）
- [ ] 新增书抓目录成功、抽 3 卷字数正常
- [ ] README 的「数据规模」与十五函部数表同步更新
- [ ] `docs/README.md` 的规模表同步更新
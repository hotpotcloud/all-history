// 源三：虚阁网 xuges.com。目录 /{path}/index.htm，正文 /{path}/{NNN}.htm（GBK 编码）。
// 特点：一回/一卷常拆成多页，页面链接后跟 (2)(3) 标记；这里把同回多页合并成一卷。
import { get, clean } from './http.mjs';

const HOST = 'https://www.xuges.com';

function pageUrl(path, file) {
  return `${HOST}/${path}/${file}`;
}

export async function indexOf(book) {
  const path = book.ref;
  const html = await get(`${HOST}/${path}/index.htm`);
  if (!html) throw new Error('虚阁目录不存在: ' + path);
  // 两种版式都有：有的按 <tr> 一行一回，有的整块密排；
  // 统一按链接文本判定——"(2)(3)" 之类是同一回的续页，其余即为新回/新卷标题。
  const list = [];
  const re = /<a[^>]+href="(\d+)\.(?:htm|html)"[^>]*>([^<]*)<\/a>/g;
  let cur = null, m;
  while ((m = re.exec(html))) {
    const file = m[1] + '.htm';
    const text = clean(m[2]);
    if (/^[（(]?\d+[)）]?$/.test(text)) {
      if (cur) cur.pages.push(file);
      continue;
    }
    if (!text) continue;
    if (/相关资料|提要与目录|^·?目录$|封面|版权页/.test(text)) continue;
    cur = { title: text, pages: [file] };
    list.push(cur);
  }
  if (!list.length) throw new Error('虚阁目录为空: ' + path);
  return list.map((x, i) => ({
    no: i + 1,
    url: path + '|' + x.pages.join(','),
    title: x.title
  }));
}

function bodyOf(html) {
  // 版式：<td class="jz">分隔线</td></tr><tr><td> 正文… </td></tr>
  const label = html.indexOf('class="jz"');
  if (label < 0) return '';
  const s = html.indexOf('<td>', label + 8);
  if (s < 0) return '';
  const from = s + 4;
  const m = /<tr[\s>]/i.exec(html.slice(from));
  return html.slice(from, m ? from + m.index : undefined);
}

export async function fetchJuan(book, entry) {
  const [path, pageList] = entry.url.split('|');
  const files = (pageList || '').split(',').filter(Boolean);
  const paras = [];
  let title = entry.title;
  const used = [];
  for (const f of files) {
    const html = await get(pageUrl(path, f), { enc: undefined });
    if (!html) continue;
    used.push(pageUrl(path, f));
    const t = (html.match(/class="t50">([\s\S]*?)<\/td>/) || [])[1];
    if (t) {
      const tt = clean(t).replace(/\(\d+\)$/, '').trim();
      if (tt && tt.length > title.length - 2) title = tt;
    }
    const seg = bodyOf(html);
    if (!seg) continue;
    const lines = seg
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .split(/<br\s*\/?>/i)
      .map((x) => clean(x))
      .filter((x) => x.length > 1);
    for (const x of lines) {
      if (/^(首页|末页|上一页|下一页|回目录|返回|打印|关闭)/.test(x)) continue;
      const key = x.replace(/[\s\p{P}]/gu, '');
      if (key.length < 2) continue;
      if (paras.length && paras[paras.length - 1].replace(/[\s\p{P}]/gu, '') === key) continue;
      paras.push(x);
    }
  }
  if (!paras.length) return null;
  return { title: title || entry.title, paras, source: used.join(' ') };
}
// 源二：汉典古籍 gj.zdic.net。史部书页 /shibu/{pid}/，单卷 /shibu/{pid}/{cid}.html。
// 优点：一页即一卷，卷题规范（卷第一 周紀一），正文含 <h2>/<h3>/<p>/<dd> 结构。
import { get, clean, divSlice } from './http.mjs';

const HOST = 'https://gj.zdic.net';

export async function indexOf(book) {
  const pid = book.ref || String(book.pid);
  const html = await get(`${HOST}/shibu/${pid}/`);
  if (!html) throw new Error('汉典书页不存在: ' + pid);
  const re = new RegExp(`<a[^>]+href="/shibu/${pid}/(\\d+)\\.html"[^>]*>([\\s\\S]{0,80}?)</a>`, 'g');
  const map = new Map();
  let m;
  while ((m = re.exec(html))) {
    const cid = +m[1];
    if (map.has(cid)) continue;
    // 卷题后面常跟 <span>字数</span>，一并剥掉
    const t = clean(m[2]).replace(/\(\d+\)$/, '').trim();
    map.set(cid, { no: 0, cid, url: `${HOST}/shibu/${pid}/${cid}.html`, title: t });
  }
  const list = [...map.values()].sort((a, b) => a.cid - b.cid);
  list.forEach((x, i) => { x.no = i + 1; });
  return list;
}

export async function fetchJuan(book, entry) {
  const html = await get(entry.url);
  if (!html) return null;
  const at = html.indexOf('class="article-body');
  if (at < 0) return null;
  const start = html.lastIndexOf('<div', at);
  const seg = divSlice(html, start);
  const title = (seg.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]
    || (html.match(/<h1 class="title-article">([\s\S]*?)<\/h1>/) || [])[1] || entry.title;

  const paras = [];
  const re = /<(h2|h3|p|dd)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(seg))) {
    let x = clean(m[2]);
    if (!x) continue;
    if (/^(上一章|下一章|上一页|下一页|返回|目录|首页|广告|作者：)/.test(x)) continue;
    if (m[1] === 'h2' || m[1] === 'h3') x = '〔' + x + '〕';
    paras.push(x);
  }
  if (!paras.length) {
    // 少数卷（如《台湾通史》）正文不分 <p>，只用 <br> 断行：按行合并成段
    const lines = seg.replace(/<br\s*\/?>/gi, '\n').split('\n')
      .map((s) => clean(s)).filter(Boolean);
    for (const ln of lines) {
      if (ln.length <= 220) { paras.push(ln); continue; }
      // 超长行按句读切块，避免整卷堆成一段
      const sents = ln.split(/(?<=[。！？；])/);
      let buf = '';
      for (const s of sents) {
        if (buf && buf.length + s.length > 180) { paras.push(buf); buf = ''; }
        buf += s;
      }
      if (buf) paras.push(buf);
    }
  }
  if (!paras.length) return null;
  return { title: clean(title) || entry.title, paras, source: entry.url };
}
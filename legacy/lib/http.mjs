// 统一抓取：编码自适应（GBK/UTF-8）+ 超时重试。三个源共用。
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ErshisiReader/1.0 (personal reading archive)';

let GBK_OK = true;
function decode(buf, hint) {
  if (hint === 'utf8') return buf.toString('utf8');
  if (hint === 'gbk') return decodeGbk(buf);
  // 自动判定：先当 UTF-8，出现替换符再回退 GBK
  const u8 = buf.toString('utf8');
  const bad = (u8.match(/\uFFFD/g) || []).length;
  if (bad <= 2) return u8;
  return decodeGbk(buf);
}

function decodeGbk(buf) {
  if (GBK_OK) {
    try { return new TextDecoder('gbk').decode(buf); } catch (e) { GBK_OK = false; }
  }
  return buf.toString('utf8');
}

export async function get(url, opt = {}) {
  const tries = opt.tries || 3;
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const c = new AbortController();
      const t = setTimeout(() => c.abort(), opt.timeout || 25000);
      const r = await fetch(url, {
        signal: c.signal, redirect: 'follow',
        headers: { 'User-Agent': UA, 'Accept-Language': 'zh-CN,zh;q=0.9' }
      });
      clearTimeout(t);
      if (r.status === 200) return decode(Buffer.from(await r.arrayBuffer()), opt.enc);
      if (r.status === 404) return null;
      throw new Error('HTTP ' + r.status);
    } catch (e) {
      lastErr = e;
      if (i < tries - 1) await new Promise(r => setTimeout(r, 700 * Math.pow(2, i)));
    }
  }
  throw lastErr;
}

const ENT = { nbsp: ' ', ldquo: '“', rdquo: '”', hellip: '……', mdash: '——', middot: '·', quot: '"', amp: '&', lt: '<', gt: '>', ensp: ' ' };

export function clean(s) {
  return String(s)
    .replace(/<br\s*\/?>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&([a-z]+);/gi, (m, k) => (ENT[k.toLowerCase()] !== undefined ? ENT[k.toLowerCase()] : m))
    .replace(/&#(\d+);/g, (m, d) => String.fromCharCode(+d))
    .replace(/[\u00a0\u3000]+/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

// 取某个 div 的完整内部 HTML（按 div 深度配对，避免正片被后面的推荐位污染）
export function divSlice(html, startIdx) {
  const re = /<(\/?)div\b[^>]*>/gi;
  re.lastIndex = startIdx;
  let depth = 0, m, end = html.length;
  while ((m = re.exec(html))) {
    if (m[1]) { depth--; if (depth === 0) { end = m.index; break; } }
    else if (m[0].endsWith('/>')) { /* 自闭合，不计 */ }
    else depth++;
  }
  return html.slice(startIdx, end);
}
/** 统一抓取：编码自适应（GBK/UTF-8）+ 超时重试。三个源共用。 */

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ' +
  'Chrome/122.0 Safari/537.36 ErshisiReader/2.0 (personal reading archive)';

let gbkOk = true;

function decodeGbk(buf: Uint8Array): string {
  if (gbkOk) {
    try {
      return new TextDecoder('gbk').decode(buf);
    } catch {
      gbkOk = false;
    }
  }
  return new TextDecoder('utf-8').decode(buf);
}

function decode(buf: Uint8Array, hint?: 'utf8' | 'gbk'): string {
  if (hint === 'utf8') return new TextDecoder('utf-8').decode(buf);
  if (hint === 'gbk') return decodeGbk(buf);
  // 自动判定：先当 UTF-8，替换符多则回退 GBK
  const u8 = new TextDecoder('utf-8').decode(buf);
  const bad = (u8.match(/\uFFFD/g) || []).length;
  return bad <= 2 ? u8 : decodeGbk(buf);
}

export interface GetOptions {
  tries?: number;
  timeout?: number;
  enc?: 'utf8' | 'gbk';
}

/** 取页面；404 返回 null，其余错误重试后抛出 */
export async function get(url: string, opt: GetOptions = {}): Promise<string | null> {
  const tries = opt.tries ?? 3;
  let lastErr: unknown;

  for (let i = 0; i < tries; i++) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), opt.timeout ?? 25_000);
    try {
      const res = await fetch(url, {
        signal: ctl.signal,
        redirect: 'follow',
        headers: { 'User-Agent': UA, 'Accept-Language': 'zh-CN,zh;q=0.9' }
      });
      clearTimeout(t);
      if (res.status === 200) return decode(new Uint8Array(await res.arrayBuffer()), opt.enc);
      if (res.status === 404) return null;
      throw new Error('HTTP ' + res.status);
    } catch (e) {
      clearTimeout(t);
      lastErr = e;
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 700 * 2 ** i));
    }
  }
  throw lastErr;
}

const ENT: Record<string, string> = {
  nbsp: ' ', ldquo: '“', rdquo: '”', hellip: '……', mdash: '——', middot: '·',
  quot: '"', amp: '&', lt: '<', gt: '>', ensp: ' ', apos: "'", lsquo: '‘', rsquo: '’'
};

/** 去标签、解实体、压空白 */
export function clean(s: string): string {
  return String(s)
    .replace(/<br\s*\/?>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&([a-z]+);/gi, (m, k: string) => ENT[k.toLowerCase()] ?? m)
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCharCode(+d))
    .replace(/[\u00a0\u3000]+/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/** 取某个 div 的完整内部 HTML（按 div 深度配对，避免正文被后面的推荐位污染） */
export function divSlice(html: string, startIdx: number): string {
  const re = /<(\/?)div\b[^>]*>/gi;
  re.lastIndex = startIdx;
  let depth = 0;
  let end = html.length;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[1]) {
      depth--;
      if (depth === 0) { end = m.index; break; }
    } else if (!m[0].endsWith('/>')) {
      depth++;
    }
  }
  return html.slice(startIdx, end);
}

/** 去重键：忽略空白与标点 */
export function dedupKey(s: string): string {
  return s.replace(/[\s\p{P}]/gu, '');
}
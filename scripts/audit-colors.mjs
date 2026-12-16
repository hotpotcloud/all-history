/**
 * 配色审计：源码里用了 `text-ink/62` 这种 color/<opacity> 类，
 * 但 Tailwind 只对自己 opacity 刻度内的值生成 CSS —— 落在刻度外的类名不会出现，
 * 元素于是继承 body 色，在浅纸底上就是一片"看不见的字"。
 *
 * 必须在 build 之后跑（读 apps/web/dist/assets/*.css）。
 * 有缺失时退出码 1，可直接当 CI 卡口。
 *
 *   node scripts/audit-colors.mjs
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = 'apps/web/src';
const DIST = 'apps/web/dist/assets';

if (!existsSync(DIST)) {
  console.error(`找不到 ${DIST}，先跑一次 npm run build。`);
  process.exit(2);
}

const css = readdirSync(DIST)
  .filter((f) => f.endsWith('.css'))
  .map((f) => readFileSync(join(DIST, f), 'utf8'))
  .join('\n');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|css)$/.test(name)) out.push(p);
  }
  return out;
}

/** color/<1-3 位数字> 或 color/[.xx] 两种写法都收 */
const RE =
  /\b(?:text|bg|border|ring|fill|stroke|from|to)-(?:ink|ink2|ink3|paper|paper-hi|paper-lo|zhu|line|line-p)\/(?:\[?\.?[0-9]+\]?|[0-9]{1,3})\b/g;

const used = new Map();
for (const file of walk(SRC)) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(RE)) {
    const cls = m[0];
    if (!used.has(cls)) used.set(cls, new Set());
    used.get(cls).add(relative('.', file).split('\\').join('/'));
  }
}

const missing = [];
/** CSS 里 / [ ] . 都会被转义成 \/ \[ \] \.，按同样规则还原后才能比对 */
const cssEscape = (cls) => cls.replace(/[/.[\]]/g, (c) => `\\${c}`);
for (const [cls, files] of used) {
  if (!css.includes(cssEscape(cls))) missing.push([cls, [...files]]);
}

if (missing.length === 0) {
  console.log(`配色审计通过：${used.size} 种 color/<opacity> 类全部已生成。`);
  process.exit(0);
}

console.error(`配色审计失败：${missing.length} 类未生成，这些字在页面上等于隐形。\n`);
for (const [cls, files] of missing.sort((a, b) => b[1].length - a[1].length)) {
  console.error(`  ${cls.padEnd(22)} ${files.length} 处  ${files.slice(0, 4).join(' ')}${files.length > 4 ? ' …' : ''}`);
}
console.error('\n改法二选一：换成 ink2/ink3/paper-dim/paper-mute 实色，或把该 opacity 值补进 apps/web/tailwind.config.js 的 extend.opacity。');
process.exit(1);
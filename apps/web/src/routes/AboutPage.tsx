/** 凡例：数据来源、技术栈、快捷键、授权 */
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fmtNum } from '@all-history/shared';
import { api } from '@/lib/api';

const ROWS: Array<[string, string]> = [
  ['书目', '二十四史为骨，补以清史稿、新元史；旁收编年、纪事本末、政书、地理、史评、目录、传记；下及杂史、演义、小说、笔记与民国史著。'],
  ['正文字源', '中国古典文学网、汉典古籍、虚阁三家公开整理本，经后端抓取、清洗、分段后落 SQLite，前端一律读 API。'],
  ['标点与分段', '取自公开整理本，与原刻本断句或有出入；遇明显讹误可自行批注，不上报。'],
  ['存目', '书目已备、正文未取的书，标注「存目」。配了源路径的，打开时由后端按卷现抓；没有源路径的只有书目，不提供正文，也不假装能读。'],
  ['批注与书签', '保存在浏览器本地（localStorage），不上传服务器，换设备不同步。'],
  ['快捷键', '⌘K / Ctrl+K 唤起检索；Alt + ← / → 在阅读器里翻上一卷、下一卷。']
];

export default function AboutPage() {
  const { data } = useQuery({ queryKey: ['books'], queryFn: api.books });
  const s = data?.stats;

  return (
    <div className="mx-auto max-w-[820px] px-5 py-12">
      <header className="border-b border-line-p pb-6">
        <span className="font-sans text-[10px] tracking-[.4em] text-paper-mute">PREFACE</span>
        <h1 className="mt-3 font-kai text-[30px] tracking-[.3em] text-paper-hi">凡例</h1>
      </header>

      <dl className="mt-8 space-y-5">
        {ROWS.map(([k, v]) => (
          <div key={k} className="grid gap-1.5 sm:grid-cols-[88px_1fr] sm:gap-4">
            <dt className="font-kai text-[13px] tracking-[.18em] text-paper-dim">{k}</dt>
            <dd className="font-serif text-[13px] leading-[2] text-paper/82">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-10 border-t border-line-p pt-6">
        <h2 className="font-kai text-[14px] tracking-[.24em] text-paper/72">库况</h2>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ['部', s?.books],
            ['卷', s?.juan],
            ['段', s?.blocks],
            ['字', s?.chars]
          ].map(([k, v]) => (
            <div key={k as string}>
              <div className="font-sans text-[9.5px] tracking-[.2em] text-paper-mute">{k}</div>
              <div className="mt-1 font-serif text-[18px] tabular-nums text-paper/85">
                {v == null ? '—' : fmtNum(v as number)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 border-t border-line-p pt-6">
        <h2 className="font-kai text-[14px] tracking-[.24em] text-paper/72">实现</h2>
        <p className="mt-3 font-serif text-[13px] leading-[2] text-paper/82">
          前端 Vite + React + TypeScript + Tailwind + Radix，后端 Fastify + TypeScript，数据存 SQLite。
          抓取器按源站结构分流：古典文学网取静态页，汉典按句读切块，虚阁处理 GBK 与多页合并。
        </p>
        <Link to="/" className="mt-6 inline-block border-b border-paper/25 pb-0.5 font-sans text-[11.5px] tracking-[.12em] text-paper/72 hover:text-paper">
          回书架
        </Link>
      </section>
    </div>
  );
}
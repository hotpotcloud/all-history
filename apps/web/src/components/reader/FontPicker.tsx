/** 正文字体选择（REQ-059）：列出开源字体，选中即切换；
 *  自托管字体在选中时才真正下载，下载期间给出进度态，不让用户以为没反应。 */
import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { FONTS, FONT_GROUPS, type FontKey } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface Props {
  current: FontKey;
  onPick: (k: FontKey) => void;
  onClose: () => void;
}

/** 取字体族里的第一个名字，用来问浏览器"这款下好了没" */
function firstFamily(css: string) {
  return css.split(',')[0].replace(/["']/g, '').trim();
}

/**
 * 能不能用真字体渲染这一行。
 * 关键：@font-face 只有被元素真正引用才会下载，所以没下过的字体绝不能写进 style，
 * 否则一开面板就白拉一两兆 —— 那就不叫"选中才加载"了。
 */
function canPreview(k: FontKey) {
  const f = FONTS[k];
  if (f.kb === 0) return true; // 系统栈，本来就在
  try {
    return document.fonts.check(`16px "${firstFamily(f.family)}"`, '天地玄黄');
  } catch {
    return false;
  }
}

export function FontPicker({ current, onPick, onClose }: Props) {
  const [busy, setBusy] = useState<FontKey | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) onClose();
    };
    window.addEventListener('keydown', onKey);
    // 延一帧再挂，避免触发打开它的那次点击把自己关掉
    const t = setTimeout(() => window.addEventListener('mousedown', onClick), 0);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
      clearTimeout(t);
    };
  }, [onClose]);

  async function pick(k: FontKey) {
    if (k === current) return onClose();
    const spec = FONTS[k];
    if (spec.kb === 0) {
      onPick(k);
      return onClose();
    }
    setBusy(k);
    try {
      // fonts.load 会真的拉 woff2 并等它可用；超时兜底，别让面板卡住
      await Promise.race([
        document.fonts.load(`16px "${firstFamily(spec.family)}"`, '天地玄黄宇宙洪荒'),
        new Promise((r) => setTimeout(r, 4000))
      ]);
    } catch {
      /* 下载失败也让用户切过去：会落到同族的系统楷体/宋体，不至于白屏 */
    }
    setBusy(null);
    onPick(k);
    onClose();
  }

  return (
    <div
      ref={boxRef}
      className="absolute right-2 top-[52px] z-40 max-h-[min(560px,72vh)] w-[300px] overflow-y-auto border border-line bg-paper-hi p-1 shadow-card"
    >
      <div className="flex items-center justify-between px-2 py-1.5">
        <span className="font-sans text-[10px] tracking-[.18em] text-ink3">正文字体</span>
        <button onClick={onClose} className="text-ink3 transition-colors hover:text-ink" title="关闭">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {FONT_GROUPS.map((g) => (
        <div key={g.key}>
          <div className="px-2 pb-1 pt-2 font-sans text-[9px] tracking-[.18em] text-ink3">{g.label}</div>
          {(Object.keys(FONTS) as FontKey[])
            .filter((k) => FONTS[k].group === g.key)
            .map((k) => {
              const f = FONTS[k];
              const active = current === k;
              return (
                <button
                  key={k}
                  onClick={() => pick(k)}
                  className={cn(
                    'group flex w-full items-start gap-2 border-t border-line px-2 py-2 text-left transition-colors',
                    active ? 'bg-ink/[.05]' : 'hover:bg-ink/[.04]'
                  )}
                >
                  <span className="mt-[3px] w-3 shrink-0">
                    {busy === k ? (
                      <Loader2 className="h-3 w-3 animate-spin text-zhu" />
                    ) : active ? (
                      <Check className="h-3 w-3 text-zhu" />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className="block font-serif text-[15px] leading-tight text-ink"
                      style={canPreview(k) ? { fontFamily: f.family } : undefined}
                    >
                      {f.name}
                    </span>
                    <span className="mt-1 block font-sans text-[10.5px] leading-relaxed text-ink3">{f.note}</span>
                    <span className="mt-0.5 block font-sans text-[9.5px] tracking-[.06em] text-ink3">
                      {f.kb === 0 ? '无需下载' : `首次 ${f.kb} KB`} · {f.license}
                    </span>
                  </span>
                </button>
              );
            })}
        </div>
      ))}

      <p className="px-2 py-2 font-sans text-[9.5px] leading-relaxed text-ink3">
        本机字体各设备略有差异，缺则退到系统衬线体；随站字体开源可商用，生僻字不在字表内时自动回落。
      </p>
    </div>
  );
}
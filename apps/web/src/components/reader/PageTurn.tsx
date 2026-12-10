/** 竖排纸页的翻页层：左右热区 + 独立书脚。
 *  方向随阅读方向 —— 竖排自右向左读，所以左缘是「往后一叶」。 */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FOOT } from '@/lib/constants';

interface Props {
  page: number;
  total: number;
  onTurn: (d: number) => void;
}

export function PageTurn({ page, total, onTurn }: Props) {
  const multi = total > 1;
  return (
    <>
      <button
        type="button"
        aria-label="下一叶"
        onClick={() => onTurn(1)}
        disabled={!multi || page >= total}
        className="group absolute bottom-0 left-0 top-0 z-10 cursor-w-resize disabled:cursor-default"
        style={{ width: 'clamp(36px, 7%, 56px)', paddingBottom: FOOT.h }}
      >
        <ChevronLeft className="mx-auto h-5 w-5 text-paper-hi/0 transition-colors group-enabled:group-hover:text-paper-hi/45" />
      </button>

      <button
        type="button"
        aria-label="上一叶"
        onClick={() => onTurn(-1)}
        disabled={!multi || page <= 1}
        className="group absolute bottom-0 right-0 top-0 z-10 cursor-e-resize disabled:cursor-default"
        style={{ width: 'clamp(36px, 7%, 56px)', paddingBottom: FOOT.h }}
      >
        <ChevronRight className="mx-auto h-5 w-5 text-paper-hi/0 transition-colors group-enabled:group-hover:text-paper-hi/45" />
      </button>

      {/* 书脚是纸页的独立下天地，正文滚不到这里；单叶短卷只留白不写数字 */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex select-none items-center justify-center"
        style={{ height: FOOT.h, fontFamily: 'var(--font-kai, "Kaiti SC", "KaiTi", serif)' }}
      >
        {multi && (
          <span
            className="flex items-baseline gap-2 text-[11px] tracking-[.3em]"
            style={{ color: 'rgba(74,70,60,.82)' }}
          >
            <i className="h-px w-4" style={{ background: 'rgba(74,70,60,.34)' }} />
            <b className="font-normal" style={{ color: 'rgba(23,22,20,.9)' }}>
              {page}
            </b>
            <span className="text-[9px] tracking-[.12em]">／{total}</span>
            <i className="h-px w-4" style={{ background: 'rgba(74,70,60,.34)' }} />
          </span>
        )}
      </div>
    </>
  );
}
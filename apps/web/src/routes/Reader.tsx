/** 阅读器：横排为默认，版式偏好写入本地并跨卷保持 */
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { juanLabel, shortTitle } from '@all-history/shared';
import { api } from '@/lib/api';
import { usePrefs } from '@/stores/prefs';
import { GRAIN, READER, PAPER_TONES, SHADOW, PAGE, FONTS, FONT_LINE_ADJUST, DENSE } from '@/lib/constants';
import { vColPx, vCols, vPaperW } from '@/lib/typography';
import { useViewportW } from '@/hooks/useViewportW';
import { useReaderPos, firstVisible } from '@/hooks/useReaderPos';
import { usePaging } from '@/hooks/usePaging';
import { selectionAnchor } from '@/lib/annotate';
import { ReaderText } from '@/components/reader/ReaderText';
import { JuanSeal } from '@/components/reader/JuanSeal';
import { PageTurn } from '@/components/reader/PageTurn';
import { ReaderToolbar } from '@/components/reader/ReaderToolbar';
import { ReaderToc } from '@/components/reader/ReaderToc';
import { ReaderNav } from '@/components/reader/ReaderNav';
import { NoteDrawer, type Draft } from '@/components/reader/NoteDrawer';
import { MOBILE_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';

export default function Reader() {
  const { slug = '', no } = useParams();
  const nav = useNavigate();
  const num = Number(no ?? 0);
  const mobile = useMediaQuery(MOBILE_QUERY);

  const prefs = usePrefs();
  const vw = useViewportW();
  /** 字体自带行距微调：楷体字面偏小，松一档才不挤（REQ-059） */
  const fontFamily = FONTS[prefs.font].family;
  const lineH = +(prefs.lineHeight + FONT_LINE_ADJUST[prefs.font]).toFixed(2);
  /** 纸宽按列宽取整：每叶正好整数列，翻页不会切半列；列数随屏幕与字号自动排 */
  const colPxNow = vColPx(prefs.colSize, lineH, mobile);
  const paperW = vPaperW(colPxNow, vCols(vw, colPxNow));
  /** 版式签名：字号、行高、纸宽、字体任一变化，分页与位置都要重算 */
  const layoutSig = `${prefs.colSize}-${lineH}-${paperW}-${prefs.font}`;
  const { setLayout, setColSize, setPaperTone, setFont, setDense, addAnnotation, removeAnnotation, addBookmark, removeBookmark, setLast } =
    prefs;

  /** 紧凑阅读（REQ-063）：窗口缩窄到一边时自动生效，也可手动钉住 */
  const narrow = vw <= DENSE.breakpoint;
  const dense = prefs.dense === 'on' || (prefs.dense === 'auto' && narrow);
  const toggleDense = () => setDense(dense ? 'off' : 'on');

  const [tocOpen, setTocOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);

  const detailQ = useQuery({ queryKey: ['book', slug], queryFn: () => api.book(slug) });
  const juanQ = useQuery({
    queryKey: ['juan', slug, num],
    queryFn: () => api.juan(slug, num),
    enabled: Boolean(slug && num)
  });

  const list = detailQ.data?.juanList ?? [];
  const idx = list.findIndex((j) => j.no === num);
  const prev = idx > 0 ? list[idx - 1] : undefined;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : undefined;

  const key = `${slug}#${num}`;
  const { boxRef, bodyRef, onScroll, jump } = useReaderPos(key, prefs.layout, Boolean(juanQ.data), layoutSig);
  /** 竖排按叶翻，横排仍是连续滚动 */
  const verticalNow = prefs.layout === 'v';
  const pg = usePaging(boxRef, verticalNow && Boolean(juanQ.data), layoutSig);

  /** 进卷即记为「续读」，并校正无卷号的入口 */
  useEffect(() => {
    if (!juanQ.data) return;
    setLast({ book: slug, juan: num, juanTitle: juanQ.data.title || juanLabel(num), at: Date.now() });
  }, [juanQ.data, slug, num, setLast]);

  useEffect(() => {
    if (!slug) return;
    if (!num && detailQ.data) {
      const s = prefs.pos[`${slug}#1`];
      nav(`/book/${slug}/${s ? 1 : detailQ.data.juanList[0]?.no ?? 1}`, { replace: true });
    }
  }, [slug, num, detailQ.data, nav, prefs.pos]);

  /** 选中即取锚点，供批注落点 */
  const capture = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const host = (range.startContainer.parentElement as HTMLElement | null)?.closest<HTMLElement>('[data-para]');
    if (!host) return;
    const block = Number(host.dataset.para);
    const a = selectionAnchor(block, range);
    if (a) setDraft(a);
  }, []);

  const anns = useMemo(
    () => prefs.annotations.filter((a) => a.book === slug && a.juan === num),
    [prefs.annotations, slug, num]
  );
  const bms = useMemo(
    () => prefs.bookmarks.filter((b) => b.book === slug && b.juan === num),
    [prefs.bookmarks, slug, num]
  );

  const addBm = () => {
    const box = boxRef.current;
    if (!box || !juanQ.data) return;
    const block = firstVisible(box, prefs.layout);
    const label = (juanQ.data.paras[block] ?? '').slice(0, 22);
    addBookmark({
      book: slug,
      juan: num,
      juanTitle: juanQ.data.title || juanLabel(num),
      label: label || `第 ${block + 1} 段`,
      block,
      offset: 0
    });
  };

  const go = (n: number) => nav(`/book/${slug}/${n}`);

  /** 键盘：Alt + ←/→ 翻卷 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === 'ArrowLeft' && prev) go(prev.no);
      if (e.key === 'ArrowRight' && next) go(next.no);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prev, next, slug]);

  if (detailQ.error || juanQ.error) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24">
        <p className="font-kai text-[16px] tracking-wide text-paper-hi">这一卷没取到</p>
        <p className="mt-3 font-sans text-[12px] leading-relaxed text-paper/72">
          {((detailQ.error || juanQ.error) as Error).message}
        </p>
        <Link to={`/book/${slug}`} className="mt-6 inline-block border-b border-paper/30 pb-0.5 font-sans text-[12px] text-paper/82">
          回到书目
        </Link>
      </div>
    );
  }

  const tone = prefs.paperTone;
  const paperBg = PAPER_TONES[tone].bg;
  const vertical = prefs.layout === 'v';
  const grain = {
    '--grain-op': GRAIN.ink[tone],
    '--grain-blend': tone === 'cool' ? GRAIN.coolBlend : 'multiply'
  } as CSSProperties;

  return (
    <div
      className={vertical ? 'flex h-screen flex-col overflow-hidden' : 'paper-grain flex h-screen flex-col overflow-hidden'}
      style={{ background: vertical ? '#0e1f2c' : paperBg, height: '100dvh', ...(vertical ? {} : grain) }}
    >
      <ReaderToolbar
        slug={slug}
        bookName={detailQ.data?.name ?? '…'}
        juanTitle={juanQ.data ? `${juanLabel(num)} ${shortTitle(juanQ.data.title, detailQ.data?.name)}` : '载入中'}
        chars={juanQ.data?.chars ?? 0}
        juanNo={num}
        juanTotal={detailQ.data?.juanList.length ?? 0}
        layout={prefs.layout}
        colSize={prefs.colSize}
        paper={tone}
        font={prefs.font}
        noteCount={anns.length}
        bookmarked={bms.length > 0}
        dense={dense}
        onToggleDense={toggleDense}
        onToggleLayout={() => setLayout(prefs.layout === 'v' ? 'h' : 'v')}
        onColSize={(n) => setColSize(Math.min(READER.colMax, Math.max(READER.colMin, n)))}
        onPaper={setPaperTone}
        onFont={setFont}
        onToc={() => setTocOpen(true)}
        onBookmark={addBm}
        onNote={() => setNoteOpen(true)}
      />

      <div
        className={
          vertical
            ? `relative flex min-h-0 flex-1 justify-center ${dense ? 'py-1' : 'py-3'}`
            : 'min-h-0 flex-1'
        }
        style={vertical ? { background: 'radial-gradient(120% 92% at 50% 0%,#193651 0%,#122435 58%,#0b1925 100%)' } : undefined}
      >
        {/* 纸页 = 滚动正文 + 书脚步（竖排专用）。横排仍是整块纵向滚动 */}
        <div
          className={
            vertical
              ? 'paper-grain relative flex h-full flex-col overflow-hidden'
              : 'h-full overflow-y-auto'
          }
          style={
            vertical
              ? {
                  background: paperBg,
                  boxShadow: SHADOW.page,
                  width: paperW,
                  paddingLeft: PAGE.gutter,
                  paddingRight: PAGE.gutter,
                  ...grain
                }
              : undefined
          }
        >
          <div
            ref={boxRef}
            onScroll={onScroll}
            onMouseUp={capture}
            onTouchEnd={capture}
            className={vertical ? 'min-h-0 flex-1 overflow-x-auto overflow-y-hidden' : 'h-full overflow-y-auto'}
          >
            {juanQ.isLoading && (
              <p className="py-24 text-center font-serif text-[13px] text-ink/62">正在取这一卷……</p>
            )}
            {juanQ.data && (
              <>
                <ReaderText
                  paras={juanQ.data.paras}
                  layout={prefs.layout}
                  colSize={prefs.colSize}
                  lineHeight={lineH}
                  fontFamily={fontFamily}
                  paper={tone}
                  anns={anns}
                  bodyRef={bodyRef}
                  compact={mobile || dense}
                  onPicked={() => undefined}
                />
                {/* 钤印只挂在横排的纵向滚动上：竖排是横向滚动，哨兵位置不稳定 */}
                {!vertical && <JuanSeal slug={slug} juan={num} />}
              </>
            )}
          </div>

          {vertical && juanQ.data && <PageTurn page={pg.page} total={pg.total} onTurn={pg.go} />}
        </div>
      </div>

      {juanQ.data && (
        <ReaderNav prev={prev} next={next} bookName={detailQ.data?.name ?? ''} onGo={go} onToc={() => setTocOpen(true)} dense={dense} />
      )}

      {detailQ.data && (
        <ReaderToc book={detailQ.data} cur={num} open={tocOpen} onOpenChange={setTocOpen} onGo={go} />
      )}

      <NoteDrawer
        open={noteOpen}
        onOpenChange={setNoteOpen}
        anns={anns}
        bookmarks={bms}
        draft={draft}
        onDraftClear={() => setDraft(null)}
        onSave={(note, color) => {
          if (!draft) return;
          addAnnotation({ book: slug, juan: num, text: draft.text, note, block: draft.block, start: draft.start, end: draft.end, color });
          setDraft(null);
          window.getSelection()?.removeAllRanges();
        }}
        onRemoveAnno={removeAnnotation}
        onJump={(b) => {
          jump(b);
          setNoteOpen(false);
        }}
        onRemoveBm={removeBookmark}
        onJumpBm={(bm) => {
          jump(bm.block);
          setNoteOpen(false);
        }}
      />
    </div>
  );
}
/** 批注与书签抽屉：选中正文后可写注、选色；书签可跳转、删改 */
import { useEffect, useState } from 'react';
import { Bookmark, PenLine, Trash2 } from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import type { Annotation, Bookmark as BM } from '@/stores/prefs';
import { ANNO_COLORS, type AnnoKey } from '@/lib/constants';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { colorOf } from '@/lib/annotate';
import { cn } from '@/lib/utils';

export interface Draft {
  block: number;
  start: number;
  end: number;
  text: string;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  anns: Annotation[];
  bookmarks: BM[];
  draft: Draft | null;
  onDraftClear: () => void;
  onSave: (note: string, color: AnnoKey) => void;
  onRemoveAnno: (id: string) => void;
  onJump: (block: number) => void;
  onRemoveBm: (id: string) => void;
  onJumpBm: (bm: BM) => void;
}

export function NoteDrawer(p: Props) {
  const [note, setNote] = useState('');
  const [color, setColor] = useState<AnnoKey>('zhu');

  useEffect(() => {
    if (p.draft) setNote('');
  }, [p.draft]);

  const save = () => {
    if (!p.draft) return;
    p.onSave(note.trim(), color);
    setNote('');
  };

  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent title="批注 · 书签" side="right">
        <Tabs.Root defaultValue={p.draft ? 'note' : 'anno'} className="flex h-[calc(100%_-_57px)] flex-col">
          <Tabs.List className="flex shrink-0 gap-1 border-b border-ink/10 px-4">
            {[
              ['note', '写批注', PenLine],
              ['anno', `本卷批注 ${p.anns.length}`, null],
              ['bm', `书签 ${p.bookmarks.length}`, Bookmark]
            ].map(([v, label, Icon]) => (
              <Tabs.Trigger
                key={v as string}
                value={v as string}
                className="group relative flex items-center gap-1.5 px-2.5 py-2.5 font-sans text-[11.5px] tracking-[.08em] text-ink/62 transition-colors data-[state=active]:text-zhu"
              >
                {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
                {label as string}
                <span className="absolute inset-x-1 -bottom-px h-px bg-transparent group-data-[state=active]:bg-zhu" />
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          <div className="flex-1 overflow-y-auto">
            {/* 写注 */}
            <Tabs.Content value="note" className="p-4 focus:outline-none">
              {p.draft ? (
                <>
                  <p className="mb-3 border-l-2 border-zhu/60 bg-ink/[.04] px-3 py-2 font-serif text-[12.5px] leading-relaxed text-ink/85">
                    {p.draft.text.length > 120 ? p.draft.text.slice(0, 120) + '…' : p.draft.text}
                  </p>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={5}
                    autoFocus
                    placeholder="写下你的按语、疑问或出处比对……"
                    className="w-full resize-none border border-ink/15 bg-paper-hi/70 p-3 font-serif text-[13px] leading-relaxed text-ink outline-none focus:border-zhu/60"
                  />
                  <div className="mt-3 flex items-center gap-2">
                    {ANNO_COLORS.map((c) => (
                      <button
                        key={c.key}
                        onClick={() => setColor(c.key)}
                        title={c.name}
                        className={cn(
                          'h-5 w-5 rounded-full ring-1 ring-ink/20 transition-transform hover:scale-110',
                          color === c.key && 'ring-2 ring-ink/70'
                        )}
                        style={{ background: c.dot }}
                      />
                    ))}
                    <button
                      onClick={save}
                      className="ml-auto bg-zhu px-4 py-2 font-sans text-[11.5px] tracking-[.14em] text-paper-hi transition-opacity hover:opacity-88"
                    >
                      存注
                    </button>
                  </div>
                  <button
                    onClick={p.onDraftClear}
                    className="mt-2 font-sans text-[10.5px] text-ink/62 underline-offset-2 hover:underline"
                  >
                    取消选区
                  </button>
                </>
              ) : (
                <p className="px-1 py-8 text-center font-serif text-[12.5px] leading-[2] text-ink/62">
                  在正文里选中一段文字，
                  <br />
                  再点工具栏的笔形按钮即可落注。
                </p>
              )}
            </Tabs.Content>

            {/* 本卷批注 */}
            <Tabs.Content value="anno" className="p-2 focus:outline-none">
              {p.anns.map((a) => {
                const c = colorOf(a.color);
                return (
                  <div key={a.id} className="group mb-1 px-2 py-2 hover:bg-ink/[.04]">
                    <button onClick={() => p.onJump(a.block)} className="w-full text-left">
                      <p
                        className="border-l-2 pl-2 font-serif text-[12px] leading-snug text-ink/60"
                        style={{ borderColor: c.dot }}
                      >
                        {a.text.length > 60 ? a.text.slice(0, 60) + '…' : a.text}
                      </p>
                      {a.note && (
                        <p className="mt-1 pl-2 font-serif text-[12.5px] leading-relaxed text-ink/85">
                          {a.note}
                        </p>
                      )}
                    </button>
                    <div className="mt-1 flex items-center gap-2 pl-2">
                      <span className="font-sans text-[9.5px] text-ink/62">
                        {new Date(a.at).toLocaleDateString('zh-CN')}
                      </span>
                      <button
                        onClick={() => p.onRemoveAnno(a.id)}
                        className="ml-auto text-ink/62 opacity-0 transition-opacity hover:text-zhu group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {!p.anns.length && (
                <p className="py-10 text-center font-serif text-[12px] text-ink/62">本卷还没有批注</p>
              )}
            </Tabs.Content>

            {/* 书签 */}
            <Tabs.Content value="bm" className="p-2 focus:outline-none">
              {p.bookmarks.map((b) => (
                <div key={b.id} className="group mb-1 flex items-start gap-2 px-2 py-2 hover:bg-ink/[.04]">
                  <button onClick={() => p.onJumpBm(b)} className="min-w-0 flex-1 text-left">
                    <p className="truncate font-serif text-[12.5px] text-ink/85">{b.label}</p>
                    <p className="mt-0.5 font-sans text-[10px] text-ink/62">
                      {b.juanTitle} · 第 {b.block + 1} 段
                    </p>
                  </button>
                  <button
                    onClick={() => p.onRemoveBm(b.id)}
                    className="mt-0.5 text-ink/62 opacity-0 transition-opacity hover:text-zhu group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {!p.bookmarks.length && (
                <p className="py-10 text-center font-serif text-[12px] text-ink/62">
                  还没有书签，阅读时点「书签」即可夹一枚
                </p>
              )}
            </Tabs.Content>
          </div>
        </Tabs.Root>
      </DialogContent>
    </Dialog>
  );
}
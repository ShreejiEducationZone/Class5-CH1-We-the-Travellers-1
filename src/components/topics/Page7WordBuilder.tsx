import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { GripHorizontal, Undo2, X } from 'lucide-react';

export interface WordBuilderChallenge {
  id: number;
  numberFormatted: string;
  wordName: string;
  clue: string;
}

export const WORD_BUILDER_CHALLENGES: WordBuilderChallenge[] = [
  {
    id: 1,
    numberFormatted: '345',
    wordName: 'Three hundred forty-five',
    clue: '3 in Hundreds, 4 in Tens (Forty), 5 in Ones (Five).',
  },
  {
    id: 2,
    numberFormatted: '708',
    wordName: 'Seven hundred eight',
    clue: '7 in Hundreds, 0 in Tens, 8 in Ones — skip Tens!',
  },
  {
    id: 3,
    numberFormatted: '2,460',
    wordName: 'Two thousand four hundred sixty',
    clue: '2 before the comma (Two thousand), then 460 (Four hundred sixty).',
  },
  {
    id: 4,
    numberFormatted: '7,209',
    wordName: 'Seven thousand two hundred nine',
    clue: '7 thousand, 2 hundred, 0 tens, and 9.',
  },
  {
    id: 5,
    numberFormatted: '10,005',
    wordName: 'Ten thousand five',
    clue: '10 before the comma (Ten thousand), then 005 (just Five).',
  },
  {
    id: 6,
    numberFormatted: '10,450',
    wordName: 'Ten thousand four hundred fifty',
    clue: '10 before the comma (Ten thousand), then 450 (Four hundred fifty).',
  },
  {
    id: 7,
    numberFormatted: '18,012',
    wordName: 'Eighteen thousand twelve',
    clue: '18 before the comma (Eighteen thousand), 0 hundreds, then Twelve.',
  },
  {
    id: 8,
    numberFormatted: '24,630',
    wordName: 'Twenty-four thousand six hundred thirty',
    clue: '24 before the comma (Twenty Four Thousand), then Six Hundred Thirty.',
  },
  {
    id: 9,
    numberFormatted: '50,809',
    wordName: 'Fifty thousand eight hundred nine',
    clue: '50 before the comma (Fifty thousand), then Eight Hundred Nine.',
  },
  {
    id: 10,
    numberFormatted: '87,419',
    wordName: 'Eighty-seven thousand four hundred nineteen',
    clue: '87 before the comma (Eighty Seven Thousand), then Four Hundred Nineteen.',
  },
];

const TRAY_GROUPS: Array<{
  title: string;
  chipClass: string;
  hoverClass: string;
  words: string[];
}> = [
  {
    title: 'Ones (1–9)',
    chipClass: 'bg-sky-50 border-sky-200 text-sky-900',
    hoverClass: 'hover:bg-sky-100 hover:border-sky-400',
    words: ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'],
  },
  {
    title: 'Teens (11–19)',
    chipClass: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    hoverClass: 'hover:bg-indigo-100 hover:border-indigo-400',
    words: [
      'Eleven',
      'Twelve',
      'Thirteen',
      'Fourteen',
      'Fifteen',
      'Sixteen',
      'Seventeen',
      'Eighteen',
      'Nineteen',
    ],
  },
  {
    title: 'Tens (10–90)',
    chipClass: 'bg-amber-50 border-amber-200 text-amber-950',
    hoverClass: 'hover:bg-amber-100 hover:border-amber-400',
    words: ['Ten', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'],
  },
  {
    title: 'Place Words',
    chipClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    hoverClass: 'hover:bg-emerald-100 hover:border-emerald-400',
    words: ['Hundred', 'Thousand', 'Ten Thousand'],
  },
];

export const normalizeWordBuilderText = (s: string) =>
  s.toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();

interface ActiveDrag {
  word: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

interface Page7WordBuilderProps {
  idx: number;
  completedIds: number[];
  placedWords: string[];
  status: 'idle' | 'wrong' | 'correct';
  shakeZone: boolean;
  onSelectChallenge: (targetIdx: number) => void;
  onAddWord: (word: string) => void;
  onRemoveWordAt: (pos: number) => void;
  onUndo: () => void;
}

export const Page7WordBuilder: React.FC<Page7WordBuilderProps> = ({
  idx,
  completedIds,
  placedWords,
  status,
  shakeZone,
  onSelectChallenge,
  onAddWord,
  onRemoveWordAt,
  onUndo,
}) => {
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [isHoveringDrop, setIsHoveringDrop] = useState<boolean>(false);
  const dropZoneRef = useRef<HTMLDivElement | null>(null);

  const currentChallenge = WORD_BUILDER_CHALLENGES[idx];

  const isPointInsideDropZone = (clientX: number, clientY: number) => {
    const el = dropZoneRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  };

  useEffect(() => {
    if (!activeDrag) return;

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - activeDrag.startX;
      const dy = e.clientY - activeDrag.startY;
      const hasMoved = activeDrag.hasMoved || Math.hypot(dx, dy) > 6;

      setActiveDrag((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              hasMoved,
            }
          : null
      );

      if (hasMoved) {
        setIsHoveringDrop(isPointInsideDropZone(e.clientX, e.clientY));
      }
    };

    const handleUp = (e: PointerEvent) => {
      if (!activeDrag.hasMoved || isPointInsideDropZone(e.clientX, e.clientY)) {
        onAddWord(activeDrag.word);
      }
      setActiveDrag(null);
      setIsHoveringDrop(false);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [activeDrag, onAddWord]);

  const startDrag = useCallback(
    (e: React.PointerEvent, word: string) => {
      if (status === 'correct') return;
      e.stopPropagation();
      e.preventDefault();
      setActiveDrag({
        word,
        startX: e.clientX,
        startY: e.clientY,
        currentX: e.clientX,
        currentY: e.clientY,
        hasMoved: false,
      });
    },
    [status]
  );

  const builtPreview = placedWords.join(' ');

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5">
      {/* Challenge Switcher Row */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <span className="text-sm font-semibold text-blue-700 tabular-nums">
          Word Builder · Challenge {idx + 1} of {WORD_BUILDER_CHALLENGES.length}
        </span>
        <div className="flex items-center gap-1">
          {WORD_BUILDER_CHALLENGES.map((c, cIdx) => {
            const isDone = completedIds.includes(c.id);
            const isCurrent = cIdx === idx;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectChallenge(cIdx)}
                className={`w-6 h-6 rounded-full text-[11px] font-semibold tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-blue-600 text-white'
                    : isDone
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-white/90 hover:bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {c.id}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Arena */}
      <div className="flex-1 min-h-0 grid grid-cols-[1.15fr_0.95fr] gap-4">
        {/* Left: Word Tray */}
        <div className="bg-white/95 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-2 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 shrink-0">
            <span className="text-sm font-semibold text-slate-600 flex items-center gap-1.5">
              <GripHorizontal size={15} className="text-slate-400" />
              Word Tray (Drag or Tap)
            </span>
            <span className="text-sm text-slate-500">
              Ones · Teens · Tens · Place Words
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
            {TRAY_GROUPS.map((group) => (
              <div key={group.title} className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-slate-600">
                  {group.title}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {group.words.map((word) => (
                    <div
                      key={word}
                      onPointerDown={(e) => startDrag(e, word)}
                      style={{ touchAction: 'none' }}
                      className={`px-2.5 py-1.5 rounded-lg border text-[13px] font-semibold select-none transition-colors ${group.chipClass} ${
                        status === 'correct'
                          ? 'opacity-50 cursor-default'
                          : `${group.hoverClass} cursor-grab active:cursor-grabbing`
                      }`}
                    >
                      {word}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Target Number Display + Drop Zone */}
        <div className="flex flex-col justify-between gap-3 overflow-hidden">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/95 border border-slate-200 px-4 py-3 shrink-0">
            <div>
              <span className="text-sm font-medium text-slate-600 block">
                Number to Write in Words
              </span>
              <div className="text-4xl font-bold text-blue-600 tabular-nums tracking-tight leading-none mt-1">
                {currentChallenge.numberFormatted}
              </div>
            </div>
            {status !== 'correct' && placedWords.length > 0 && (
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                <Undo2 size={14} />
                <span>Undo</span>
              </button>
            )}
          </div>

          <motion.div
            ref={dropZoneRef}
            animate={shakeZone ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
            transition={{ duration: 0.34 }}
            className={`flex-1 min-h-0 rounded-2xl border-2 border-dashed p-3.5 flex flex-col justify-between transition-colors ${
              status === 'correct'
                ? 'bg-emerald-50/85 border-emerald-500'
                : status === 'wrong'
                ? 'bg-rose-50/80 border-rose-400'
                : isHoveringDrop
                ? 'bg-blue-50/85 border-blue-500'
                : 'bg-white/80 border-slate-300'
            }`}
          >
            {placedWords.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 px-4">
                <p className="text-base font-semibold">
                  Drop words here (or tap them in the tray)
                </p>
                <p className="text-sm mt-1 tabular-nums">
                  Build the full word name for {currentChallenge.numberFormatted}
                </p>
              </div>
            ) : (
              <div className="flex-1 flex flex-wrap content-start gap-2 overflow-hidden py-1">
                {placedWords.map((word, pos) => (
                  <button
                    key={`${pos}-${word}`}
                    type="button"
                    disabled={status === 'correct'}
                    onClick={() => onRemoveWordAt(pos)}
                    title={status === 'correct' ? undefined : 'Tap to remove'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-base font-semibold transition-colors ${
                      status === 'correct'
                        ? 'bg-white border-emerald-400 text-emerald-800 cursor-default'
                        : status === 'wrong'
                        ? 'bg-white border-rose-300 text-rose-700 hover:bg-rose-50 cursor-pointer'
                        : 'bg-white border-blue-300 text-slate-900 hover:border-rose-300 hover:bg-rose-50 cursor-pointer'
                    }`}
                  >
                    <span>{word}</span>
                    {status !== 'correct' && <X size={14} className="text-slate-400" />}
                  </button>
                ))}
              </div>
            )}

            {placedWords.length > 0 && (
              <div className="pt-2 border-t border-slate-200/70 text-sm font-medium text-slate-600 truncate">
                Preview: <span className="font-semibold text-slate-900">{builtPreview}</span>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {activeDrag && activeDrag.hasMoved && createPortal(
        <div
          className="fixed left-0 top-0 pointer-events-none z-[9999] px-3 py-1.5 rounded-xl bg-blue-600 text-white text-sm font-bold shadow-lg"
          style={{
            transform: `translate(${activeDrag.currentX}px, ${activeDrag.currentY}px) translate(-50%, -50%)`,
          }}
        >
          {activeDrag.word}
        </div>,
        document.body
      )}
    </div>
  );
};

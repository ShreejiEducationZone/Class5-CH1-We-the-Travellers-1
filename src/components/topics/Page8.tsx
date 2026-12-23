import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { GripHorizontal, Flag, X, TrendingUp, TrendingDown } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  BottomActionDock,
} from '../ui/LessonLayout';

type OrderMode = 'asc' | 'desc';
const formatNumber = (n: number) => n.toLocaleString('en-IN');

interface OrderLevel {
  id: number;
  mode: OrderMode;
  numbers: number[];
  clue: string;
}

const ORDER_LEVELS: OrderLevel[] = [
  {
    id: 1,
    mode: 'asc',
    numbers: [40347, 34407, 40473, 34740, 73404, 74430, 47340, 18926],
    clue: 'Compare Ten Thousands first (18k → 34k → 40k → 47k → 73k → 74k), then check Hundreds!',
  },
  {
    id: 2,
    mode: 'asc',
    numbers: [5200, 1400, 8900, 3100, 7500, 2600, 9400, 4800],
    clue: 'Compare the Thousands digit from smallest (1,400) to largest (9,400)!',
  },
  {
    id: 3,
    mode: 'asc',
    numbers: [12500, 8400, 35000, 19200, 4200, 28700, 51000, 64000],
    clue: '4-digit numbers (4,200 & 8,400) come before 5-digit numbers!',
  },
  {
    id: 4,
    mode: 'asc',
    numbers: [21045, 21405, 21054, 21540, 21450, 21504, 20999, 22001],
    clue: 'Most start with 21 — check Hundreds (0, 4, 5) and Tens carefully!',
  },
  {
    id: 5,
    mode: 'asc',
    numbers: [65000, 15000, 45000, 25000, 75000, 35000, 55000, 5000],
    clue: 'Start from 5,000, then step up by 10,000 (15k → 25k → ... → 75k)!',
  },
  {
    id: 6,
    mode: 'asc',
    numbers: [38120, 38210, 38012, 38102, 38201, 38900, 38009, 39000],
    clue: 'All 38k numbers share the first two digits — compare Hundreds, Tens, and Ones!',
  },
  {
    id: 7,
    mode: 'asc',
    numbers: [10099, 9999, 10900, 10009, 11000, 10990, 9909, 10090],
    clue: 'Watch the 4-digit numbers (9,909 & 9,999), then compare 10,009 → 10,090 → 10,099!',
  },
  {
    id: 8,
    mode: 'asc',
    numbers: [56300, 53600, 65300, 35600, 36500, 63500, 50630, 60530],
    clue: 'Group by Ten Thousands first: 30k (35k, 36k) → 50k (50k, 53k, 56k) → 60k!',
  },
  {
    id: 9,
    mode: 'asc',
    numbers: [44100, 41400, 14400, 44010, 44001, 41040, 14040, 40440],
    clue: 'Compare 14k numbers first, then 40k, 41k, and 44k!',
  },
  {
    id: 10,
    mode: 'asc',
    numbers: [79005, 70905, 70095, 79500, 75900, 75090, 70590, 79050],
    clue: 'Order 70k (70,095 → 70,590 → 70,905), then 75k, then 79k!',
  },
  {
    id: 11,
    mode: 'desc',
    numbers: [2500, 7800, 1200, 9500, 4300, 6100, 3400, 8600],
    clue: 'Descending means Largest first! Start at 9,500 and go down to 1,200.',
  },
  {
    id: 12,
    mode: 'desc',
    numbers: [62000, 14000, 78000, 31000, 54000, 9000, 43000, 71000],
    clue: 'Start with the largest 5-digit number (78,000) and end with 4-digit 9,000!',
  },
  {
    id: 13,
    mode: 'desc',
    numbers: [33450, 34350, 35430, 34530, 33540, 35340, 30540, 36000],
    clue: 'Start at 36,000, then compare 35k → 34k → 33k → 30k!',
  },
  {
    id: 14,
    mode: 'desc',
    numbers: [50090, 50900, 59000, 50009, 50909, 59090, 49999, 51000],
    clue: 'Largest is 59,090 → 59,000 → 51,000 → 50,909... down to 49,999!',
  },
  {
    id: 15,
    mode: 'desc',
    numbers: [66540, 65232, 56380, 53231, 51336, 45858, 71200, 68400],
    clue: 'Compare Ten Thousands from 71k down to 45k!',
  },
  {
    id: 16,
    mode: 'desc',
    numbers: [19876, 19678, 19786, 19867, 19687, 19768, 20001, 18999],
    clue: '20,001 is biggest! Then order 19,8xx → 19,7xx → 19,6xx down to 18,999.',
  },
  {
    id: 17,
    mode: 'desc',
    numbers: [72410, 27410, 74210, 47210, 74120, 71240, 42710, 24710],
    clue: '74k comes first (74,210 > 74,120), then 72k, 71k, 47k, 42k, 27k, 24k!',
  },
  {
    id: 18,
    mode: 'desc',
    numbers: [80000, 79999, 79099, 79909, 79990, 70999, 69999, 75000],
    clue: 'Start at 80,000, then check each 79k number by Hundreds, Tens, and Ones!',
  },
  {
    id: 19,
    mode: 'desc',
    numbers: [48247, 48427, 48724, 48274, 48742, 48472, 49000, 47999],
    clue: '49,000 is largest, then 48,7xx → 48,4xx → 48,2xx, ending at 47,999!',
  },
  {
    id: 20,
    mode: 'desc',
    numbers: [77007, 70770, 77700, 70077, 77070, 70707, 78000, 69900],
    clue: 'Start at 78,000, then 77,700 → 77,070 → 77,007 → 70,770 → 70,707 → 70,077 → 69,900!',
  },
];

const NUMBER_LINE_MAX = 80000;
const AXIS_LEFT = 48;
const AXIS_RIGHT = 944;
const AXIS_WIDTH = AXIS_RIGHT - AXIS_LEFT;
const MAJOR_TICKS = [0, 20000, 40000, 60000, 80000];
const MINOR_TICKS = [10000, 30000, 50000, 70000];

const SLOT_COUNT = 8;
const SLOT_WIDTH = 96;
const TRAIL_LEFT = 46;
const TRAIL_WIDTH = 900;
const SLOT_CENTERS_X = Array.from({ length: SLOT_COUNT }, (_, i) =>
  TRAIL_LEFT + SLOT_WIDTH / 2 + i * ((TRAIL_WIDTH - SLOT_WIDTH) / (SLOT_COUNT - 1))
);
const SLOT_TOP_Y_ASC = [132, 126, 120, 114, 108, 102, 96, 90];
const SLOT_TOP_Y_DESC = [90, 96, 102, 108, 114, 120, 126, 132];
const SEZY_WIDTH = 58;

const valueToAxisX = (val: number) =>
  AXIS_LEFT + (Math.max(0, Math.min(NUMBER_LINE_MAX, val)) / NUMBER_LINE_MAX) * AXIS_WIDTH;

interface DragOrigin {
  source: 'tray' | 'slot';
  slotIndex?: number;
  value: number;
}

interface ActiveDrag extends DragOrigin {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

export const Page8: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [levelIdx, setLevelIdx] = useState(0);
  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [selectedOrigin, setSelectedOrigin] = useState<DragOrigin | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverTarget, setHoverTarget] = useState<'tray' | number | null>(null);
  const [previewNumber, setPreviewNumber] = useState<number | null>(null);

  const [climbState, setClimbState] = useState<'idle' | 'climbing' | 'failed' | 'won'>('idle');
  const [sezyStep, setSezyStep] = useState(-1);
  const [wrongSlotIndices, setWrongSlotIndices] = useState<number[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const slotRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const trayRef = useRef<HTMLDivElement | null>(null);
  const climbTimersRef = useRef<number[]>([]);

  const clearClimbTimers = useCallback(() => {
    climbTimersRef.current.forEach((id) => window.clearTimeout(id));
    climbTimersRef.current = [];
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearClimbTimers();
      stopTimer();
    };
  }, [setMascotVisible, stopTimer, clearClimbTimers]);

  const currentLevel = ORDER_LEVELS[levelIdx];
  const isAsc = currentLevel.mode === 'asc';
  const slotTopY = isAsc ? SLOT_TOP_Y_ASC : SLOT_TOP_Y_DESC;
  const expectedSorted = [...currentLevel.numbers].sort((a, b) => (isAsc ? a - b : b - a));

  const placedValuesSet = new Set(Object.values(placed));
  const availableTrayNumbers = currentLevel.numbers.filter((n) => !placedValuesSet.has(n));
  const allFilled = Object.keys(placed).length === SLOT_COUNT;
  const answerRibbonText = expectedSorted.map(formatNumber).join(isAsc ? ' < ' : ' > ');
  const activeAxisNumber = activeDrag?.value ?? selectedOrigin?.value ?? previewNumber;

  const applyMove = useCallback(
    (origin: DragOrigin, destination: 'tray' | number) => {
      if (climbState === 'climbing' || climbState === 'won') return;
      setWrongSlotIndices([]);
      setFeedbackMsg('');
      if (climbState === 'failed') {
        setClimbState('idle');
        setSezyStep(-1);
      }
      if (destination === 'tray') {
        if (origin.source === 'slot' && origin.slotIndex !== undefined) {
          setPlaced((prev) => {
            const next = { ...prev };
            delete next[origin.slotIndex!];
            return next;
          });
        }
        return;
      }
      if (destination < 0 || destination >= SLOT_COUNT) return;
      if (origin.source === 'tray') {
        setPlaced((prev) => ({ ...prev, [destination]: origin.value }));
      } else if (origin.source === 'slot' && origin.slotIndex !== undefined && origin.slotIndex !== destination) {
        setPlaced((prev) => {
          const next = { ...prev };
          const existingAtTarget = prev[destination];
          next[destination] = origin.value;
          if (existingAtTarget !== undefined) next[origin.slotIndex!] = existingAtTarget;
          else delete next[origin.slotIndex!];
          return next;
        });
      }
    },
    [climbState]
  );

  const hitTestTarget = useCallback((clientX: number, clientY: number): 'tray' | number | null => {
    const pad = 10;
    for (let i = 0; i < SLOT_COUNT; i++) {
      const el = slotRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        return i;
      }
    }
    const trayEl = trayRef.current;
    if (trayEl) {
      const rect = trayEl.getBoundingClientRect();
      if (
        clientX >= rect.left - 8 &&
        clientX <= rect.right + 8 &&
        clientY >= rect.top - 8 &&
        clientY <= rect.bottom + 8
      ) {
        return 'tray';
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!activeDrag) return;
    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - activeDrag.startX;
      const dy = e.clientY - activeDrag.startY;
      const moved = activeDrag.hasMoved || Math.hypot(dx, dy) > 6;
      setActiveDrag((prev) => (prev ? { ...prev, currentX: e.clientX, currentY: e.clientY, hasMoved: moved } : null));
      if (moved) setHoverTarget(hitTestTarget(e.clientX, e.clientY));
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (activeDrag.hasMoved) {
        const target = hitTestTarget(e.clientX, e.clientY);
        if (typeof target === 'number') applyMove(activeDrag, target);
        else if (target === 'tray' || activeDrag.source === 'slot') applyMove(activeDrag, 'tray');
        setSelectedOrigin(null);
      } else {
        if (!selectedOrigin) {
          setSelectedOrigin({ source: activeDrag.source, slotIndex: activeDrag.slotIndex, value: activeDrag.value });
        } else if (
          selectedOrigin.source === activeDrag.source &&
          selectedOrigin.slotIndex === activeDrag.slotIndex &&
          selectedOrigin.value === activeDrag.value
        ) {
          setSelectedOrigin(null);
        } else if (activeDrag.source === 'slot' && activeDrag.slotIndex !== undefined) {
          applyMove(selectedOrigin, activeDrag.slotIndex);
          setSelectedOrigin(null);
        } else {
          setSelectedOrigin({ source: activeDrag.source, slotIndex: activeDrag.slotIndex, value: activeDrag.value });
        }
      }
      setActiveDrag(null);
      setHoverTarget(null);
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [activeDrag, hitTestTarget, applyMove, selectedOrigin]);

  const startDrag = (e: React.PointerEvent, origin: DragOrigin) => {
    if (climbState === 'climbing' || climbState === 'won') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    e.preventDefault();
    setActiveDrag({
      ...origin,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      hasMoved: false,
    });
  };

  const handleCheckOrder = () => {
    if (!allFilled || climbState === 'climbing' || climbState === 'won') return;
    clearClimbTimers();
    setSelectedOrigin(null);
    setWrongSlotIndices([]);
    setFeedbackMsg('');
    setClimbState('climbing');

    const wrongIndices: number[] = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      if (placed[i] !== expectedSorted[i]) wrongIndices.push(i);
    }

    if (wrongIndices.length === 0) {
      const stepDelay = 175;
      for (let step = 0; step < SLOT_COUNT; step++) {
        const id = window.setTimeout(() => {
          setSezyStep(step);
          if (step === SLOT_COUNT - 1) {
            setClimbState('won');
            setCompletedIds((prev) =>
              prev.includes(currentLevel.id) ? prev : [...prev, currentLevel.id]
            );
            setFeedbackMsg(
              isAsc
                ? 'Awesome! Every number is arranged in increasing order!'
                : 'Awesome! Every number is arranged in descending order!'
            );
            if (levelIdx === ORDER_LEVELS.length - 1) {
              setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
              markCompleted('page-8');
            }
          }
        }, step * stepDelay + 60);
        climbTimersRef.current.push(id);
      }
    } else {
      const firstWrong = wrongIndices[0];
      const stepDelay = 165;
      for (let step = 0; step <= firstWrong; step++) {
        const id = window.setTimeout(() => {
          setSezyStep(step);
          if (step === firstWrong) {
            setWrongSlotIndices(wrongIndices);
            setClimbState('failed');
            setFeedbackMsg('Red tiles are out of order — hover any tile to check its spot on the number line, then swap!');
            const resetTimer = window.setTimeout(() => setSezyStep(-1), 650);
            climbTimersRef.current.push(resetTimer);
          }
        }, step * stepDelay + 60);
        climbTimersRef.current.push(id);
      }
    }
  };

  const selectLevel = useCallback(
    (targetIdx: number) => {
      clearClimbTimers();
      setLevelIdx(targetIdx);
      setPlaced({});
      setSelectedOrigin(null);
      setWrongSlotIndices([]);
      setFeedbackMsg('');
      setShowClue(false);
      setShowAnswer(false);
      setClimbState('idle');
      setSezyStep(-1);
    },
    [clearClimbTimers]
  );

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      selectLevel(0);
      setCompletedIds([]);
      setCompletedSlides([]);
    } else {
      selectLevel(levelIdx);
    }
  };

  const sezyX = sezyStep < 0 ? 4 : SLOT_CENTERS_X[sezyStep] - SEZY_WIDTH / 2;
  const sezyTopY = sezyStep < 0 ? (isAsc ? 78 : 48) : slotTopY[sezyStep] - 60;
  const sezyMood: MascotMood =
    climbState === 'won'
      ? 'dance'
      : climbState === 'failed'
      ? 'sad'
      : climbState === 'climbing' || allFilled
      ? 'happy'
      : 'curious';

  const effectiveShowAnswer = showAnswer || revealAnswers;

  let statusText = 'Tap Start Game to arrange numbers on the 0–80,000 number line (10 Ascending + 10 Descending).';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Game';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;
  let actionDisabled = false;

  if (slide === 2) {
    onPrevious = () => {
      if (levelIdx > 0) selectLevel(levelIdx - 1);
      else setSlide(1);
    };

    if (climbState === 'won') {
      statusTone = 'success';
      statusText = feedbackMsg;
      if (levelIdx < ORDER_LEVELS.length - 1) {
        actionLabel = 'Next Step';
        onAction = () => selectLevel(levelIdx + 1);
      } else {
        actionLabel = 'Next Page';
        onAction = () => {
          markCompleted('page-8');
          nextTopic();
        };
      }
    } else if (climbState === 'failed') {
      statusTone = 'error';
      statusText = feedbackMsg;
      actionLabel = isAsc ? 'Let Sezy Climb' : 'Let Sezy Walk';
      onAction = handleCheckOrder;
      actionDisabled = !allFilled;
    } else if (climbState === 'climbing') {
      statusText = 'Sezy is walking along your number trail...';
      actionLabel = 'Walking...';
      onAction = () => {};
      actionDisabled = true;
    } else {
      statusText = allFilled
        ? `All 8 numbers placed! Tap ${isAsc ? 'Let Sezy Climb' : 'Let Sezy Walk'} to check.`
        : `Hover any number to preview it on the 0–80,000 line · drag to place (${Object.keys(placed).length}/${SLOT_COUNT}).`;
      actionLabel = allFilled
        ? isAsc
          ? 'Let Sezy Climb'
          : 'Let Sezy Walk'
        : levelIdx < ORDER_LEVELS.length - 1
        ? 'Next Step'
        : 'Next Page';
      onAction = allFilled
        ? handleCheckOrder
        : levelIdx < ORDER_LEVELS.length - 1
        ? () => selectLevel(levelIdx + 1)
        : nextTopic;
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-8"
        subtitle={
          slide === 1
            ? 'Introduction'
            : `${isAsc ? 'Ascending' : 'Descending'} · ${levelIdx + 1} of ${ORDER_LEVELS.length}`
        }
        totalSlides={2}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          clearClimbTimers();
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={currentLevel.clue}
        answerText={`Correct order: ${answerRibbonText}`}
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Let Us Do · Q3 · Book p. 6"
          title="Increasing & Decreasing Order"
          description="Use the 0 to 80,000 number line to compare and arrange numbers in increasing (smallest to largest) and decreasing (largest to smallest) order!"
          mascotMood="wave"
          visual={
            <div className="flex flex-col gap-3 min-w-[260px]">
              <div className="rounded-2xl bg-white/95 border border-blue-200 p-3.5">
                <div className="flex items-center gap-1.5 text-sm font-bold text-blue-700 mb-2">
                  <TrendingUp size={15} />
                  <span>Increasing (Smallest → Largest)</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800 tabular-nums">
                  <span className="px-2 py-1 rounded bg-blue-50">120</span>
                  <span>&lt;</span>
                  <span className="px-2 py-1 rounded bg-blue-50">450</span>
                  <span>&lt;</span>
                  <span className="px-2 py-1 rounded bg-blue-50">1,200</span>
                  <span>&lt;</span>
                  <span className="px-2 py-1 rounded bg-blue-50">5,000</span>
                </div>
              </div>
              <div className="rounded-2xl bg-white/95 border border-indigo-200 p-3.5">
                <div className="flex items-center gap-1.5 text-sm font-bold text-indigo-700 mb-2">
                  <TrendingDown size={15} />
                  <span>Decreasing (Largest → Smallest)</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800 tabular-nums">
                  <span className="px-2 py-1 rounded bg-indigo-50">5,000</span>
                  <span>&gt;</span>
                  <span className="px-2 py-1 rounded bg-indigo-50">1,200</span>
                  <span>&gt;</span>
                  <span className="px-2 py-1 rounded bg-indigo-50">450</span>
                  <span>&gt;</span>
                  <span className="px-2 py-1 rounded bg-indigo-50">120</span>
                </div>
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader className="flex-1 min-w-0">
              {levelIdx === 0
                ? 'Arrange the following numbers in increasing order. You may use the number line.'
                : isAsc
                ? 'Arrange the numbers in ascending order (Smallest → Largest).'
                : 'Arrange the numbers in descending order (Largest → Smallest).'}
            </QuestionHeader>
            <div className="flex flex-wrap items-center justify-end gap-1 max-w-[280px] shrink-0">
              {ORDER_LEVELS.map((lvl, idx) => {
                const isDone = completedIds.includes(lvl.id);
                const isCurrent = idx === levelIdx;
                const isLvlAsc = lvl.mode === 'asc';
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => selectLevel(idx)}
                    title={`Challenge ${lvl.id} (${isLvlAsc ? 'Ascending' : 'Descending'})`}
                    className={`w-6 h-6 rounded-full text-[11px] font-bold tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                      isCurrent
                        ? isLvlAsc
                          ? 'bg-blue-600 text-white'
                          : 'bg-indigo-600 text-white'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-white/90 hover:bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {lvl.id}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
            {/* Trail & 0-80,000 Number Line Scene */}
            <div className="relative flex-1 min-h-[280px] rounded-2xl overflow-hidden border border-sky-200 bg-gradient-to-b from-[#CBEBFF] via-[#E6F5FF] to-[#DCFCE7] flex items-center justify-center">
              <div className="relative w-[992px] h-[296px] shrink-0">
                <svg
                  viewBox="0 0 992 296"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <path
                    d={`M ${SLOT_CENTERS_X[0]} ${slotTopY[0] + 28} L ${SLOT_CENTERS_X[7]} ${slotTopY[7] + 28}`}
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="12"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <path
                    d={`M ${SLOT_CENTERS_X[0]} ${slotTopY[0] + 28} L ${SLOT_CENTERS_X[7]} ${slotTopY[7] + 28}`}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                    strokeDasharray="8 8"
                    strokeLinecap="round"
                    opacity="0.85"
                  />

                  <line x1={AXIS_LEFT} y1="242" x2={AXIS_RIGHT} y2="242" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
                  {MINOR_TICKS.map((tick) => {
                    const tx = valueToAxisX(tick);
                    return (
                      <line key={tick} x1={tx} y1="234" x2={tx} y2="250" stroke="#64748B" strokeWidth="1.6" strokeLinecap="round" />
                    );
                  })}
                  {MAJOR_TICKS.map((tick) => {
                    const tx = valueToAxisX(tick);
                    return (
                      <g key={tick}>
                        <line x1={tx} y1="228" x2={tx} y2="256" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
                        <text
                          x={tx}
                          y="279"
                          textAnchor="middle"
                          fontSize="15"
                          fontWeight="700"
                          fill="#0F172A"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {formatNumber(tick)}
                        </text>
                      </g>
                    );
                  })}

                  {Object.entries(placed).map(([slotKey, rawVal]) => {
                    const slotIdx = Number(slotKey);
                    const val = Number(rawVal);
                    const px = valueToAxisX(val);
                    const isWrong = wrongSlotIndices.includes(slotIdx);
                    const isWon = climbState === 'won';
                    return (
                      <g key={`pin-${slotIdx}-${val}`}>
                        <line
                          x1={px}
                          y1="222"
                          x2={px}
                          y2="242"
                          stroke={isWon ? '#059669' : isWrong ? '#E11D48' : '#4F46E5'}
                          strokeWidth="2"
                          strokeOpacity="0.6"
                        />
                        <circle
                          cx={px}
                          cy="242"
                          r="5.5"
                          fill={isWon ? '#10B981' : isWrong ? '#F43F5E' : '#4F46E5'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                      </g>
                    );
                  })}

                  {activeAxisNumber !== null && (
                    <g>
                      <line
                        x1={valueToAxisX(activeAxisNumber)}
                        y1="208"
                        x2={valueToAxisX(activeAxisNumber)}
                        y2="242"
                        stroke="#2563EB"
                        strokeWidth="2.5"
                        strokeDasharray="3 3"
                      />
                      <circle
                        cx={valueToAxisX(activeAxisNumber)}
                        cy="242"
                        r="7"
                        fill="#2563EB"
                        stroke="#FFFFFF"
                        strokeWidth="2.5"
                      />
                      <rect
                        x={valueToAxisX(activeAxisNumber) - 34}
                        y="186"
                        width="68"
                        height="21"
                        rx="7"
                        fill="#2563EB"
                      />
                      <text
                        x={valueToAxisX(activeAxisNumber)}
                        y="201"
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill="#FFFFFF"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {formatNumber(activeAxisNumber)}
                      </text>
                    </g>
                  )}
                </svg>

                {/* Victory Flag */}
                <div className="pointer-events-none absolute right-[8px] top-[52px] z-10 flex flex-col items-center">
                  <div
                    className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center ${
                      climbState === 'won'
                        ? 'bg-amber-300 border-amber-500 text-amber-950'
                        : 'bg-white border-emerald-500 text-emerald-700'
                    }`}
                  >
                    <Flag size={14} />
                  </div>
                  <div className="w-1 h-4 bg-emerald-800 rounded-b-sm" />
                </div>

                {/* Animated Sezy */}
                <motion.div
                  animate={{
                    x: sezyX,
                    y: climbState === 'climbing' ? [sezyTopY, sezyTopY - 12, sezyTopY] : sezyTopY,
                  }}
                  transition={{
                    x: { type: 'spring', stiffness: 210, damping: 23 },
                    y: { duration: 0.2, ease: 'easeOut' },
                  }}
                  className="pointer-events-none absolute top-0 left-0 z-20"
                >
                  <Mascot3D mood={sezyMood} width={SEZY_WIDTH} height={64} />
                </motion.div>

                {/* 8 Slots */}
                {SLOT_CENTERS_X.map((cx, idx) => {
                  const placedVal = placed[idx];
                  const isOccupied = placedVal !== undefined;
                  const isWrong = wrongSlotIndices.includes(idx);
                  const isStepped = climbState === 'won' || (climbState === 'climbing' && sezyStep >= idx);
                  const isHoveredDrop = hoverTarget === idx && activeDrag?.hasMoved;
                  const isSelected = selectedOrigin?.source === 'slot' && selectedOrigin.slotIndex === idx;

                  return (
                    <React.Fragment key={idx}>
                      <motion.div
                        ref={(el) => {
                          slotRefs.current[idx] = el;
                        }}
                        animate={isWrong ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                        transition={{ duration: 0.34 }}
                        onMouseEnter={() => {
                          if (isOccupied) setPreviewNumber(placedVal);
                        }}
                        onMouseLeave={() => setPreviewNumber(null)}
                        onClick={() => {
                          if (!isOccupied && selectedOrigin) {
                            applyMove(selectedOrigin, idx);
                            setSelectedOrigin(null);
                          }
                        }}
                        style={{ left: cx - SLOT_WIDTH / 2, top: slotTopY[idx], width: SLOT_WIDTH }}
                        className={`absolute h-[54px] z-20 rounded-xl flex items-center justify-center transition-colors ${
                          isWrong
                            ? 'bg-rose-50 border-2 border-rose-500 text-rose-700'
                            : isStepped
                            ? 'bg-emerald-50 border-2 border-emerald-500 text-emerald-900'
                            : isHoveredDrop
                            ? 'bg-blue-100 border-2 border-dashed border-blue-600'
                            : isOccupied
                            ? isSelected
                              ? 'bg-indigo-50 border-2 border-indigo-500 text-indigo-900'
                              : 'bg-white border-2 border-purple-400 border-b-4 border-b-purple-500 text-slate-900'
                            : selectedOrigin
                            ? 'bg-white/85 border-2 border-dashed border-blue-500 cursor-pointer'
                            : 'bg-white/75 hover:bg-white border-2 border-dashed border-slate-400/70'
                        }`}
                      >
                        {isOccupied ? (
                          <div
                            onPointerDown={(e) => startDrag(e, { source: 'slot', slotIndex: idx, value: placedVal })}
                            style={{ touchAction: 'none' }}
                            className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing"
                          >
                            <span className="text-base font-bold tabular-nums">{formatNumber(placedVal)}</span>
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-slate-400 tabular-nums">#{idx + 1}</span>
                        )}

                        {isOccupied && climbState !== 'climbing' && climbState !== 'won' && (
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOrigin(null);
                              applyMove({ source: 'slot', slotIndex: idx, value: placedVal }, 'tray');
                            }}
                            aria-label={`Remove ${formatNumber(placedVal)}`}
                            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-white hover:bg-rose-50 border border-slate-300 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                          >
                            <X size={10} />
                          </button>
                        )}
                      </motion.div>

                      {idx < SLOT_COUNT - 1 && (
                        <div
                          style={{
                            left: (cx + SLOT_CENTERS_X[idx + 1]) / 2 - 9,
                            top: (slotTopY[idx] + slotTopY[idx + 1]) / 2 + 18,
                          }}
                          className={`pointer-events-none absolute z-10 w-[18px] h-[18px] rounded-full flex items-center justify-center text-[11px] font-bold ${
                            isStepped
                              ? 'bg-emerald-500 text-white'
                              : 'bg-white/95 text-slate-600 border border-slate-300'
                          }`}
                        >
                          {isAsc ? '<' : '>'}
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Number Tray */}
            <div
              ref={trayRef}
              onClick={() => {
                if (selectedOrigin && selectedOrigin.source === 'slot') {
                  applyMove(selectedOrigin, 'tray');
                  setSelectedOrigin(null);
                }
              }}
              className="shrink-0 rounded-2xl border border-slate-200 bg-white/95 px-5 py-3 flex items-center justify-between gap-4"
            >
              <span className="text-sm font-semibold text-slate-600 shrink-0 tabular-nums">
                Number Tray ({Object.keys(placed).length}/{SLOT_COUNT})
              </span>
              <div className="flex-1 flex flex-wrap items-center justify-center gap-2">
                {availableTrayNumbers.map((num) => {
                  const isSelectedThis = selectedOrigin?.source === 'tray' && selectedOrigin.value === num;
                  return (
                    <div
                      key={num}
                      onMouseEnter={() => setPreviewNumber(num)}
                      onMouseLeave={() => setPreviewNumber(null)}
                      onPointerDown={(e) => startDrag(e, { source: 'tray', value: num })}
                      style={{ touchAction: 'none' }}
                      className={`min-w-[96px] px-3 py-2 rounded-xl border-2 border-b-4 flex items-center justify-center gap-1.5 font-bold text-[15px] tabular-nums transition-colors ${
                        climbState === 'climbing' || climbState === 'won'
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-default'
                          : isSelectedThis
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-900 cursor-grab'
                          : 'bg-purple-50/75 hover:bg-purple-100/80 border-purple-300 text-slate-900 cursor-grab active:cursor-grabbing'
                      }`}
                    >
                      <GripHorizontal size={13} className="text-purple-400 shrink-0" />
                      <span>{formatNumber(num)}</span>
                    </div>
                  );
                })}
                {availableTrayNumbers.length === 0 && (
                  <span className="text-sm text-slate-500">
                    All 8 numbers placed! Drop any tile here to return it.
                  </span>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <BottomActionDock
        statusText={statusText}
        statusTone={statusTone}
        mascotMood={sezyMood}
        showMascot={slide === 1 ? false : false}
        actionLabel={actionLabel}
        onAction={onAction}
        actionDisabled={actionDisabled}
        onPrevious={onPrevious}
      />

      {activeDrag && activeDrag.hasMoved && createPortal(
        <div
          style={{
            position: 'fixed',
            left: activeDrag.currentX,
            top: activeDrag.currentY,
            transform: 'translate(-50%, -50%)',
            zIndex: 9999,
          }}
          className="pointer-events-none px-4 py-2 rounded-xl border-2 border-blue-500 bg-white text-blue-950 font-bold text-base tabular-nums shadow-lg flex items-center gap-1.5"
        >
          <GripHorizontal size={14} className="text-blue-400" />
          <span>{formatNumber(activeDrag.value)}</span>
        </div>,
        document.body
      )}
    </LessonStage>
  );
};

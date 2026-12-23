import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Minus,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  BottomActionDock,
} from '../ui/LessonLayout';

type WallName = 'top' | 'right' | 'bottom' | 'left';

const HORSE_PNG =
  'https://png.pngtree.com/png-vector/20240913/ourmid/pngtree-brown-horse-png-image_13243454.png';
const KING_PNG = 'https://www.pngall.com/wp-content/uploads/1/King-PNG.png';

// 12 rooms clockwise around the square Chopat:
// 0:TL, 1:T1, 2:T2, 3:TR, 4:R1, 5:R2, 6:BR, 7:B2, 8:B1, 9:BL, 10:L2, 11:L1
const CORNER_INDICES = new Set([0, 3, 6, 9]);
const EMPTY_ROOMS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

// Clean 18-horse Chopat example (1 in TL & 1 in BR corner, 2 in each side room)
const DEMO_18_ROOMS = [1, 2, 2, 0, 2, 2, 1, 2, 2, 0, 2, 2];

const ROOM_WALLS: Record<number, WallName[]> = {
  0: ['top', 'left'],
  1: ['top'],
  2: ['top'],
  3: ['top', 'right'],
  4: ['right'],
  5: ['right'],
  6: ['bottom', 'right'],
  7: ['bottom'],
  8: ['bottom'],
  9: ['bottom', 'left'],
  10: ['left'],
  11: ['left'],
};

interface PlayLevelConfig {
  slide: 3 | 4 | 5;
  title: string;
  question: string;
  target: number;
  initialRooms: number[];
  solutionRooms: number[];
  hintRooms: number[];
  clueText: string;
  winText: string;
}

const PLAY_LEVELS: Record<3 | 4 | 5, PlayLevelConfig> = {
  3: {
    slide: 3,
    title: 'Challenge 1 · 16 Horses',
    question:
      'Can you do the same with 16 horses so every wall still has 5 (King counts 20)?',
    target: 16,
    initialRooms: [0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1],
    solutionRooms: [1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1],
    hintRooms: [0, 3, 6, 9],
    clueText:
      'Put 1 horse in each of the 4 Golden Corners (★)! Each wall goes from 3 up to 5.',
    winText:
      'Brilliant! With only 16 horses, every wall has 5 — so the King still counts 20.',
  },
  4: {
    slide: 4,
    title: 'Challenge 2 · 12 Horses',
    question:
      'Can you arrange only 12 horses so all 4 walls still show 5 horses each?',
    target: 12,
    initialRooms: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    solutionRooms: [2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0],
    hintRooms: [0, 3, 6, 9],
    clueText:
      'Put 2 horses in each Golden Corner (★), or 4 in Top-Left and 4 in Bottom-Right.',
    winText:
      'Amazing! Only 12 horses inside, yet the King counts 5 + 5 + 5 + 5 = 20.',
  },
  5: {
    slide: 5,
    title: 'Final Challenge · 10 Horses',
    question:
      'Final Challenge: Can you fool the King with only 10 horses (the smallest number)?',
    target: 10,
    initialRooms: [...EMPTY_ROOMS],
    solutionRooms: [5, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0],
    hintRooms: [0, 6],
    clueText:
      'Put 5 horses in Top-Left Corner (★) and 5 horses in Bottom-Right Corner (★) — 0 anywhere else!',
    winText:
      'Incredible! 10 horses is the smallest possible number that still shows 5 on every wall.',
  },
};

const WALL_LABELS: Record<WallName, string> = {
  top: 'Top',
  right: 'Right',
  bottom: 'Bottom',
  left: 'Left',
};

const getSideSums = (r: number[]) => ({
  top: r[0] + r[1] + r[2] + r[3],
  right: r[3] + r[4] + r[5] + r[6],
  bottom: r[9] + r[8] + r[7] + r[6],
  left: r[0] + r[11] + r[10] + r[9],
  total: r.reduce((a, b) => a + b, 0),
});

interface CountingStep {
  wall: WallName;
  roomIdx: number;
  horseIdx: number;
  wallCount: number;
  kingTotal: number;
  isCornerTwice: boolean;
}

const WALL_ROOM_ORDER: Array<{ wall: WallName; rooms: number[] }> = [
  { wall: 'top', rooms: [0, 1, 2, 3] },
  { wall: 'right', rooms: [3, 4, 5, 6] },
  { wall: 'bottom', rooms: [6, 7, 8, 9] },
  { wall: 'left', rooms: [9, 10, 11, 0] },
];

const buildCountingSteps = (boardRooms: number[]): CountingStep[] => {
  const steps: CountingStep[] = [];
  const seenCorners = new Set<number>();
  let kingTotal = 0;

  for (const { wall, rooms } of WALL_ROOM_ORDER) {
    let wallCount = 0;
    for (const roomIdx of rooms) {
      const cnt = boardRooms[roomIdx] ?? 0;
      const isCorner = CORNER_INDICES.has(roomIdx);
      const isCornerTwice = isCorner && seenCorners.has(roomIdx) && cnt > 0;
      for (let h = 0; h < cnt; h++) {
        wallCount += 1;
        kingTotal += 1;
        steps.push({
          wall,
          roomIdx,
          horseIdx: h,
          wallCount,
          kingTotal,
          isCornerTwice,
        });
      }
      if (isCorner && cnt > 0) {
        seenCorners.add(roomIdx);
      }
    }
  }
  return steps;
};

const DEMO_18_STEPS = buildCountingSteps(DEMO_18_ROOMS);

const KingImage: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`${className} rounded-full bg-amber-100 border-2 border-amber-400 flex items-center justify-center text-2xl`}
      >
        👑
      </div>
    );
  }
  return (
    <img
      src={KING_PNG}
      alt="The King"
      onError={() => setFailed(true)}
      className={`${className} object-contain drop-shadow-sm select-none pointer-events-none`}
    />
  );
};

const HorseImage: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className={`${className} inline-flex items-center justify-center text-sm`}>
        🐎
      </span>
    );
  }
  return (
    <img
      src={HORSE_PNG}
      alt="Horse"
      onError={() => setFailed(true)}
      className={`${className} object-contain drop-shadow-2xs select-none pointer-events-none`}
    />
  );
};

export const Page24: React.FC = () => {
  const { revealAnswers, markCompleted, completeChapter } = useAppContext();

  const [slide, setSlide] = useState<number>(1); // 1: Intro, 2: Teach-18, 3: Play-16, 4: Play-12, 5: Play-10
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  // Teach-18 horse-by-horse counting state
  const [demoStepIdx, setDemoStepIdx] = useState<number | null>(null);
  const [demoDone, setDemoDone] = useState<boolean>(false);
  const demoTimersRef = useRef<number[]>([]);

  // Interactive rooms per level (3, 4, 5)
  const [levelRooms, setLevelRooms] = useState<Record<3 | 4 | 5, number[]>>({
    3: [...PLAY_LEVELS[3].initialRooms],
    4: [...PLAY_LEVELS[4].initialRooms],
    5: [...PLAY_LEVELS[5].initialRooms],
  });
  const [hoverRoom, setHoverRoom] = useState<number | null>(null);
  const [playCountStep, setPlayCountStep] = useState<CountingStep | null>(null);
  const playTimersRef = useRef<number[]>([]);

  const activeLevel =
    slide === 3 || slide === 4 || slide === 5 ? PLAY_LEVELS[slide] : null;
  const rooms = activeLevel ? levelRooms[activeLevel.slide] : EMPTY_ROOMS;
  const playSums = getSideSums(rooms);
  const waitingCount = activeLevel ? activeLevel.target - playSums.total : 0;
  const isPlayWon =
    !!activeLevel &&
    waitingCount === 0 &&
    playSums.top === 5 &&
    playSums.right === 5 &&
    playSums.bottom === 5 &&
    playSums.left === 5;

  const isLevelWon = (s: 3 | 4 | 5) => {
    const cfg = PLAY_LEVELS[s];
    const sums = getSideSums(levelRooms[s]);
    return (
      sums.total === cfg.target &&
      sums.top === 5 &&
      sums.right === 5 &&
      sums.bottom === 5 &&
      sums.left === 5
    );
  };

  const clearDemoTimers = useCallback(() => {
    demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    demoTimersRef.current = [];
  }, []);

  const clearPlayTimers = useCallback(() => {
    playTimersRef.current.forEach((id) => window.clearTimeout(id));
    playTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearDemoTimers();
      clearPlayTimers();
    };
  }, [clearDemoTimers, clearPlayTimers]);

  useEffect(() => {
    setShowClue(false);
    setShowAnswer(false);
    setHoverRoom(null);
  }, [slide]);

  const runDemoSweep = useCallback(() => {
    clearDemoTimers();
    setDemoDone(false);
    setDemoStepIdx(0);
    DEMO_18_STEPS.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setDemoStepIdx(idx);
      }, idx * 270);
      demoTimersRef.current.push(id);
    });
    const endId = window.setTimeout(() => {
      setDemoStepIdx(null);
      setDemoDone(true);
    }, DEMO_18_STEPS.length * 270 + 220);
    demoTimersRef.current.push(endId);
  }, [clearDemoTimers]);

  useEffect(() => {
    if (slide === 2) {
      const initTimer = window.setTimeout(() => runDemoSweep(), 300);
      demoTimersRef.current.push(initTimer);
    } else {
      clearDemoTimers();
      setDemoStepIdx(null);
      setDemoDone(false);
    }
  }, [slide, runDemoSweep, clearDemoTimers]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      clearDemoTimers();
      setDemoStepIdx(null);
      setDemoDone(true);
    } else if (activeLevel) {
      setLevelRooms((prev) => ({
        ...prev,
        [activeLevel.slide]: [...activeLevel.solutionRooms],
      }));
    }
  }, [revealAnswers, slide, activeLevel, clearDemoTimers]);

  useEffect(() => {
    clearPlayTimers();
    setPlayCountStep(null);
    if (!activeLevel || !isPlayWon) return;

    const steps = buildCountingSteps(rooms);
    steps.forEach((step, idx) => {
      const id = window.setTimeout(() => setPlayCountStep(step), idx * 200);
      playTimersRef.current.push(id);
    });
    const doneId = window.setTimeout(() => setPlayCountStep(null), steps.length * 200 + 280);
    playTimersRef.current.push(doneId);

    if (activeLevel.slide === 5) {
      markCompleted('page-24');
    }
  }, [activeLevel, isPlayWon, rooms, clearPlayTimers, markCompleted]);

  const handleAddHorse = (roomIdx: number) => {
    if (!activeLevel || isPlayWon) return;
    setLevelRooms((prev) => {
      const cur = prev[activeLevel.slide];
      const total = cur.reduce((a, b) => a + b, 0);
      if (total >= activeLevel.target || cur[roomIdx] >= 5) return prev;
      const next = [...cur];
      next[roomIdx] += 1;
      return { ...prev, [activeLevel.slide]: next };
    });
  };

  const handleRemoveHorse = (roomIdx: number) => {
    if (!activeLevel || isPlayWon) return;
    setLevelRooms((prev) => {
      const cur = prev[activeLevel.slide];
      if (cur[roomIdx] <= 0) return prev;
      const next = [...cur];
      next[roomIdx] -= 1;
      return { ...prev, [activeLevel.slide]: next };
    });
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setLevelRooms({
        3: [...PLAY_LEVELS[3].initialRooms],
        4: [...PLAY_LEVELS[4].initialRooms],
        5: [...PLAY_LEVELS[5].initialRooms],
      });
    } else if (slide === 2) {
      runDemoSweep();
    } else if (activeLevel) {
      clearPlayTimers();
      setPlayCountStep(null);
      setLevelRooms((prev) => ({
        ...prev,
        [activeLevel.slide]: [...activeLevel.initialRooms],
      }));
    }
  };

  const activeDemoStep = demoStepIdx !== null ? DEMO_18_STEPS[demoStepIdx] ?? null : null;
  const demoKingTotal = demoDone ? 20 : activeDemoStep ? activeDemoStep.kingTotal : 0;

  const renderChopatBoard = (
    boardRooms: number[],
    mode: 'demo' | 'play',
    activeStep: CountingStep | null,
    clueRooms: number[] = []
  ) => {
    const sums = getSideSums(boardRooms);
    const waiting = activeLevel ? activeLevel.target - sums.total : 0;
    const isInteractive = mode === 'play' && !isPlayWon;
    const hoveredWalls = hoverRoom !== null && isInteractive ? ROOM_WALLS[hoverRoom] : [];
    const activeWall = activeStep?.wall ?? null;

    const wallPill = (
      wall: WallName,
      label: string,
      val: number,
      arrowIcon: React.ReactNode
    ) => {
      const isActive = activeWall === wall || hoveredWalls.includes(wall);
      const isFive = val === 5;
      const isOver = val > 5;
      return (
        <div
          className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border-2 text-sm font-bold tabular-nums transition-colors ${
            isActive
              ? 'bg-blue-600 border-blue-700 text-white shadow-sm'
              : isFive
              ? 'bg-emerald-500 border-emerald-600 text-white'
              : isOver
              ? 'bg-rose-500 border-rose-600 text-white'
              : 'bg-white border-amber-300 text-amber-950'
          }`}
        >
          {arrowIcon}
          <span>{label}:</span>
          <span>{val}/5</span>
        </div>
      );
    };

    const renderRoom = (idx: number) => {
      const count = boardRooms[idx];
      const isCorner = CORNER_INDICES.has(idx);
      const isRoomWithActiveHorse = activeStep !== null && activeStep.roomIdx === idx;
      const isCornerPointed =
        isCorner &&
        (isRoomWithActiveHorse ||
          (mode === 'demo' && demoDone && (idx === 0 || idx === 6)));
      const isHint = showClue && clueRooms.includes(idx) && isInteractive;
      const canAdd = isInteractive && waiting > 0 && count < 5;
      const canRemove = isInteractive && count > 0;

      const horseSizeClass =
        count === 1
          ? 'w-9 h-9'
          : count === 2
          ? 'w-6 h-6'
          : count <= 4
          ? 'w-5 h-5'
          : 'w-[18px] h-[18px]';

      return (
        <div
          key={idx}
          onMouseEnter={() => isInteractive && setHoverRoom(idx)}
          onMouseLeave={() => isInteractive && setHoverRoom(null)}
          className={`relative rounded-xl border-2 p-1 flex flex-col items-center justify-between overflow-visible transition-colors ${
            isHint
              ? 'bg-amber-200 border-amber-500 ring-2 ring-amber-300'
              : isCorner
              ? 'bg-amber-100/90 border-amber-500/80'
              : 'bg-[#FFFDF7] border-amber-300/80'
          }`}
        >
          {isCorner && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-25 rounded-xl overflow-hidden"
              aria-hidden="true"
            >
              <line x1="0" y1="0" x2="100" y2="100" stroke="#B45309" strokeWidth="2.5" />
              <line x1="100" y1="0" x2="0" y2="100" stroke="#B45309" strokeWidth="2.5" />
            </svg>
          )}

          {isCornerPointed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap shadow-xs border ${
                activeStep?.isCornerTwice || (mode === 'demo' && demoDone)
                  ? 'bg-amber-500 border-amber-700 text-white'
                  : 'bg-blue-600 border-blue-800 text-white'
              }`}
            >
              {activeStep?.isCornerTwice || (mode === 'demo' && demoDone)
                ? '★ 2× Count!'
                : '↘ Corner'}
            </motion.div>
          )}

          <div className="relative z-10 w-full flex items-center justify-between px-0.5 min-h-[16px]">
            <div className="flex items-center gap-1">
              {isCorner && <Star size={10} className="fill-amber-600 text-amber-700 shrink-0" />}
              {count > 0 && (
                <span className="px-1.5 rounded-full bg-amber-900/10 text-[10px] font-bold text-amber-950 tabular-nums leading-tight">
                  {count}
                </span>
              )}
            </div>

            {canRemove && (
              <button
                type="button"
                onClick={() => handleRemoveHorse(idx)}
                title="Remove 1 horse"
                className="w-4 h-4 rounded-full bg-white/90 hover:bg-rose-100 border border-rose-300 text-rose-600 flex items-center justify-center cursor-pointer"
              >
                <Minus size={10} />
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={!canAdd}
            onClick={() => handleAddHorse(idx)}
            className={`relative z-10 w-full flex-1 flex items-center justify-center rounded-lg transition-colors ${
              canAdd ? 'hover:bg-amber-400/20 cursor-pointer' : 'cursor-default'
            }`}
          >
            {count === 0 ? (
              canAdd ? (
                <span className="text-xs font-bold text-amber-800/80">+ Drop</span>
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300/70" />
              )
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-0.5 max-w-[72px] px-0.5">
                {Array.from({ length: count }, (_, i) => {
                  const isThisHorseActive =
                    isRoomWithActiveHorse && activeStep?.horseIdx === i;
                  return (
                    <div
                      key={i}
                      className={`relative inline-flex items-center justify-center transition-colors duration-150 ${
                        isThisHorseActive
                          ? 'z-30 rounded-full bg-yellow-200 ring-2 ring-blue-600 p-0.5 shadow-md'
                          : ''
                      }`}
                    >
                      <HorseImage className={horseSizeClass} />
                      {isThisHorseActive && activeStep && (
                        <span className="absolute -top-2.5 -right-2 px-1 min-w-[16px] h-[16px] rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center shadow-xs tabular-nums">
                          {activeStep.kingTotal}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </button>
        </div>
      );
    };

    return (
      <div className="flex flex-col items-center gap-1.5">
        <div>{wallPill('top', 'Top', sums.top, <ArrowRight size={13} />)}</div>

        <div className="flex items-center gap-2.5">
          <div>{wallPill('left', 'Left', sums.left, <ArrowUp size={13} />)}</div>

          <div className="relative w-[396px] h-[396px]">
            {activeWall && (
              <svg
                viewBox="0 0 396 396"
                className="pointer-events-none absolute -inset-2 w-[412px] h-[412px] z-30 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="king-wall-arrow"
                    markerWidth="8"
                    markerHeight="8"
                    refX="5"
                    refY="4"
                    orient="auto"
                  >
                    <path d="M 0 1 L 7 4 L 0 7 Z" fill="#2563EB" />
                  </marker>
                </defs>
                {activeWall === 'top' && (
                  <motion.line
                    key="arr-top"
                    x1="30"
                    y1="-4"
                    x2="360"
                    y2="-4"
                    stroke="#2563EB"
                    strokeWidth="4"
                    strokeLinecap="round"
                    markerEnd="url(#king-wall-arrow)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                )}
                {activeWall === 'right' && (
                  <motion.line
                    key="arr-right"
                    x1="400"
                    y1="30"
                    x2="400"
                    y2="360"
                    stroke="#2563EB"
                    strokeWidth="4"
                    strokeLinecap="round"
                    markerEnd="url(#king-wall-arrow)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                )}
                {activeWall === 'bottom' && (
                  <motion.line
                    key="arr-bottom"
                    x1="360"
                    y1="400"
                    x2="30"
                    y2="400"
                    stroke="#2563EB"
                    strokeWidth="4"
                    strokeLinecap="round"
                    markerEnd="url(#king-wall-arrow)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                )}
                {activeWall === 'left' && (
                  <motion.line
                    key="arr-left"
                    x1="-4"
                    y1="360"
                    x2="-4"
                    y2="30"
                    stroke="#2563EB"
                    strokeWidth="4"
                    strokeLinecap="round"
                    markerEnd="url(#king-wall-arrow)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                )}
              </svg>
            )}

            <div className="w-full h-full rounded-3xl bg-gradient-to-br from-[#9A3412] via-[#78350F] to-[#451A03] border-4 border-amber-400/90 shadow-lg p-2.5 grid grid-cols-4 grid-rows-4 gap-1.5">
              {renderRoom(0)}
              {renderRoom(1)}
              {renderRoom(2)}
              {renderRoom(3)}

              {renderRoom(11)}
              <div className="relative col-span-2 row-span-2 rounded-2xl bg-gradient-to-b from-[#FFFBEB] to-[#FFFDF7] border-2 border-amber-500/80 p-2 flex flex-col items-center justify-center text-center shadow-inner overflow-hidden">
                <div className="pointer-events-none absolute inset-1.5 rounded-xl border border-dashed border-amber-400/60" />

                <KingImage className="w-20 h-20 relative z-10" />
                {mode === 'demo' ? (
                  <div className="relative z-10 mt-0.5">
                    <div className="text-sm font-bold text-amber-950 tabular-nums">
                      King counts: <span className="text-blue-700 text-base">{demoKingTotal}</span>
                    </div>
                    <div className="text-xs font-semibold text-amber-800/75 tabular-nums">
                      Real horses: 18
                    </div>
                  </div>
                ) : isPlayWon ? (
                  <div className="relative z-10 mt-0.5">
                    <div className="text-sm font-bold text-emerald-700">King counts 20!</div>
                    <div className="text-xs font-semibold text-slate-600 tabular-nums">
                      Real horses: {sums.total}
                    </div>
                  </div>
                ) : (
                  <div className="relative z-10 mt-0.5">
                    <div className="text-xs font-bold text-amber-950 tabular-nums">
                      Inside Chopat: {sums.total} / {activeLevel?.target}
                    </div>
                    <div className="text-[11px] font-semibold text-amber-700">
                      ★ Golden Corners count 2×
                    </div>
                  </div>
                )}
              </div>
              {renderRoom(4)}

              {renderRoom(10)}
              {renderRoom(5)}

              {renderRoom(9)}
              {renderRoom(8)}
              {renderRoom(7)}
              {renderRoom(6)}
            </div>
          </div>

          <div>{wallPill('right', 'Right', sums.right, <ArrowDown size={13} />)}</div>
        </div>

        <div>{wallPill('bottom', 'Bottom', sums.bottom, <ArrowLeft size={13} />)}</div>
      </div>
    );
  };

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  if (demoDone) completedSlides.push(2);
  if (isLevelWon(3)) completedSlides.push(3);
  if (isLevelWon(4)) completedSlides.push(4);
  if (isLevelWon(5)) completedSlides.push(5);

  const clueText =
    slide === 2
      ? 'Top-Left (1) and Bottom-Right (1) sit on two walls at once, so each corner horse is counted twice.'
      : activeLevel
      ? activeLevel.clueText
      : '';

  const answerText =
    slide === 2
      ? '18 real horses + 2 double-counted corner horses = 20 counted by the King!'
      : activeLevel
      ? activeLevel.winText
      : '';

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-24"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? 'Secret Trick · 18 Horses'
            : activeLevel?.title
        }
        totalSlides={5}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => setSlide(s)}
        clueText={clueText}
        answerText={answerText}
        showClue={showClue}
        showAnswer={showAnswer}
        onToggleClue={() => setShowClue((v) => !v)}
        onToggleAnswer={() => setShowAnswer((v) => !v)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="King's Horses · Stable Puzzle"
          title="The King's Horses Stable Puzzle"
          description="Watch how a clever caretaker arranges horses around a 4×4 Chopat stable so the King still counts 20 horses even when some are missing."
          mascotMood="wave"
          visual={
            <div className="flex items-center gap-3">
              <KingImage className="w-24 h-24" />
              <HorseImage className="w-20 h-20" />
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <QuestionHeader>
            The King has only <span className="text-blue-600 tabular-nums">18 horses</span> — why
            does he count <span className="text-emerald-600 tabular-nums">20</span>?
          </QuestionHeader>

          <div className="flex-1 min-h-0 grid grid-cols-[1.15fr_0.95fr] gap-6 items-center px-2">
            <div className="flex items-center justify-center">
              {renderChopatBoard(DEMO_18_ROOMS, 'demo', activeDemoStep)}
            </div>

            <div className="flex flex-col items-start text-left gap-4 pr-2">
              <div className="w-full rounded-2xl bg-amber-50/90 border border-amber-200 p-4 text-base font-medium text-amber-950 space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <Star size={17} className="fill-amber-500 text-amber-600 shrink-0" />
                  <span>Corner horses are counted twice!</span>
                </div>
                <p className="text-[15px] text-amber-900 leading-relaxed">
                  Every horse in a Golden Corner sits on two walls at once. Watch Top-Left (
                  <strong>1</strong>) and Bottom-Right (<strong>1</strong>) get counted twice,
                  making 18 horses look like <strong>20</strong>.
                </p>
              </div>

              {activeDemoStep && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-base font-semibold tabular-nums">
                  <span>
                    Counting {WALL_LABELS[activeDemoStep.wall]} wall: Horse #
                    {activeDemoStep.kingTotal}
                    {activeDemoStep.isCornerTwice ? ' (Corner counted a 2nd time)' : ''}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={runDemoSweep}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-sm font-semibold text-blue-700 cursor-pointer transition-colors"
              >
                <RotateCcw size={14} />
                <span>Count Again</span>
              </button>
            </div>
          </div>
        </>
      )}

      {activeLevel && (
        <>
          <QuestionHeader>{activeLevel.question}</QuestionHeader>

          <div className="flex-1 min-h-0 grid grid-cols-[1.15fr_0.95fr] gap-6 items-center px-2">
            <div className="flex items-center justify-center">
              {renderChopatBoard(rooms, 'play', playCountStep, activeLevel.hintRooms)}
            </div>

            <div className="flex flex-col items-start text-left gap-4 pr-2">
              <div className="w-full rounded-2xl bg-white/95 border border-slate-200 p-4 shadow-2xs">
                <div className="flex items-center justify-between text-sm font-semibold text-slate-600 mb-2.5">
                  <span>Horses Outside (Tap a room inside Chopat to place):</span>
                  <span
                    className={`tabular-nums ${
                      waitingCount === 0 ? 'text-emerald-600' : 'text-blue-600'
                    }`}
                  >
                    {waitingCount === 0 ? 'All Placed' : `${waitingCount} left`}
                  </span>
                </div>

                {waitingCount === 0 ? (
                  <div className="min-h-[42px] flex items-center">
                    <span className="text-base font-semibold text-emerald-700 tabular-nums">
                      All {activeLevel.target} horses are inside the Chopat!
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: waitingCount }, (_, i) => (
                      <div
                        key={i}
                        className="h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center"
                      >
                        <HorseImage className="w-7 h-7" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {!isPlayWon ? (
                <button
                  type="button"
                  onClick={() =>
                    setLevelRooms((prev) => ({
                      ...prev,
                      [activeLevel.slide]: [...activeLevel.solutionRooms],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-emerald-50 border border-emerald-200 text-sm font-semibold text-emerald-700 cursor-pointer transition-colors"
                >
                  <Sparkles size={14} />
                  <span>Auto Place Solution</span>
                </button>
              ) : (
                <div className="w-full p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-900 font-semibold text-base">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>{activeLevel.winText}</span>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mascotMood={
          (slide === 2 && demoDone) || (activeLevel && isPlayWon) ? 'dance' : 'idle'
        }
        statusTone={
          (slide === 2 && demoDone) || (activeLevel && isPlayWon)
            ? 'success'
            : 'neutral'
        }
        statusText={
          slide === 1
            ? 'Ready to explore the secret of the Chopat corners?'
            : slide === 2
            ? demoDone
              ? '18 horses counted twice at 2 corners = 20!'
              : 'Watch the King count around each wall...'
            : isPlayWon
            ? activeLevel!.winText
            : `Place all ${activeLevel!.target} horses so every wall equals 5 (${waitingCount} left).`
        }
        onPrevious={slide > 1 ? () => setSlide((s) => s - 1) : undefined}
        actionLabel={
          slide === 1
            ? 'Start Game'
            : slide === 5
            ? 'Finish Chapter'
            : 'Next Slide'
        }
        onAction={() => {
          if (slide < 5) {
            setSlide((s) => s + 1);
          } else {
            markCompleted('page-24');
            completeChapter();
          }
        }}
      />
    </LessonStage>
  );
};

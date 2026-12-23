import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Play,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { MascotMood } from '../mascot/mascotTypes';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  BottomActionDock,
} from '../ui/LessonLayout';

type Bank = 'left' | 'right';
type ItemId = 'lion' | 'sheep' | 'grass';

interface GameSnapshot {
  positions: Record<ItemId, Bank>;
  boatSide: Bank;
  passenger: ItemId | null;
  trips: number;
}

const ALL_ITEMS: ItemId[] = ['lion', 'sheep', 'grass'];

const ITEM_META: Record<ItemId, { label: string }> = {
  lion: { label: 'Lion' },
  sheep: { label: 'Sheep' },
  grass: { label: 'Grass' },
};

const INITIAL_STATE: GameSnapshot = {
  positions: { lion: 'left', sheep: 'left', grass: 'left' },
  boatSide: 'left',
  passenger: null,
  trips: 0,
};

const SOLUTION_STEPS: Array<{ passenger: ItemId | null; to: Bank; label: string }> = [
  { passenger: 'sheep', to: 'right', label: '1. Take Sheep across (Lion & Grass stay safe).' },
  { passenger: null, to: 'left', label: '2. Boatman rows back alone.' },
  { passenger: 'lion', to: 'right', label: '3. Take Lion across.' },
  { passenger: 'sheep', to: 'left', label: '4. Bring Sheep back so Lion cannot eat it.' },
  { passenger: 'grass', to: 'right', label: '5. Take Grass across (Lion & Grass stay safe).' },
  { passenger: null, to: 'left', label: '6. Boatman rows back alone.' },
  { passenger: 'sheep', to: 'right', label: '7. Take Sheep across — everyone is safe in 7 trips!' },
];

const checkHazard = (positions: Record<ItemId, Bank>, boatSide: Bank): string | null => {
  const unattendedBank: Bank = boatSide === 'left' ? 'right' : 'left';
  const leftAlone = ALL_ITEMS.filter((id) => positions[id] === unattendedBank);

  if (leftAlone.includes('lion') && leftAlone.includes('sheep')) {
    return 'Oh no! The Lion was left alone with the Sheep — the Lion ate the Sheep!';
  }
  if (leftAlone.includes('sheep') && leftAlone.includes('grass')) {
    return 'Oh no! The Sheep was left alone with the Grass — the Sheep ate the Grass!';
  }
  return null;
};

const CharacterSprite: React.FC<{ id: ItemId; size?: number }> = ({ id, size = 72 }) => {
  if (id === 'lion') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M56 54 C68 50 72 38 66 32" stroke="#B45309" strokeWidth="3.5" strokeLinecap="round" />
        <ellipse cx="66" cy="31" rx="4" ry="5" fill="#78350F" />
        <ellipse cx="42" cy="54" rx="18" ry="13" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
        <ellipse cx="32" cy="66" rx="5.5" ry="3.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.6" />
        <ellipse cx="50" cy="66" rx="5.5" ry="3.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.6" />
        <circle cx="36" cy="32" r="19" fill="#92400E" />
        <circle cx="36" cy="32" r="16" fill="#B45309" />
        <circle cx="24" cy="18" r="4.5" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
        <circle cx="48" cy="18" r="4.5" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
        <circle cx="36" cy="33" r="12.5" fill="#FBBF24" />
        <circle cx="31.5" cy="30" r="2" fill="#0F172A" />
        <circle cx="40.5" cy="30" r="2" fill="#0F172A" />
        <path d="M33 35 L39 35 L36 39 Z" fill="#78350F" />
        <path d="M32 40 Q36 43 40 40" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'sheep') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <line x1="30" y1="54" x2="29" y2="67" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        <line x1="39" y1="55" x2="39" y2="67" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        <line x1="48" y1="55" x2="48" y2="67" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="54" x2="56" y2="67" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        <circle cx="34" cy="43" r="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
        <circle cx="46" cy="40" r="13" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
        <circle cx="55" cy="45" r="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
        <circle cx="44" cy="48" r="12" fill="#FFFFFF" />
        <circle cx="33" cy="48" r="10" fill="#FFFFFF" />
        <circle cx="27" cy="27" r="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <ellipse cx="19" cy="32" rx="5.5" ry="3" transform="rotate(-20 19 32)" fill="#1E293B" />
        <ellipse cx="36" cy="32" rx="5.5" ry="3" transform="rotate(20 36 32)" fill="#1E293B" />
        <ellipse cx="27.5" cy="37" rx="9" ry="10.5" fill="#1E293B" />
        <circle cx="24" cy="35" r="2" fill="#FFFFFF" />
        <circle cx="31" cy="35" r="2" fill="#FFFFFF" />
        <circle cx="24.4" cy="35" r="1" fill="#0F172A" />
        <circle cx="31.4" cy="35" r="1" fill="#0F172A" />
        <path d="M25 41 Q27.5 43.5 30 41" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      <path d="M16 58 L24 22 L32 58 Z" fill="#16A34A" />
      <path d="M25 58 L35 16 L44 58 Z" fill="#22C55E" />
      <path d="M36 58 L46 18 L55 58 Z" fill="#15803D" />
      <path d="M46 58 L57 24 L64 58 Z" fill="#22C55E" />
      <path d="M15 48 Q40 42 65 48 L62 63 Q40 67 18 63 Z" fill="#16A34A" stroke="#15803D" strokeWidth="2" />
      <rect x="17" y="47" width="46" height="6" rx="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1.6" />
      <circle cx="40" cy="50" r="3.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.4" />
    </svg>
  );
};

export const Page18: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [game, setGame] = useState<GameSnapshot>(INITIAL_STATE);
  const [history, setHistory] = useState<GameSnapshot[]>([]);
  const [isRowing, setIsRowing] = useState(false);
  const [hazardMsg, setHazardMsg] = useState<string | null>(null);
  const [isAutoSolving, setIsAutoSolving] = useState(false);
  const [autoStepLabel, setAutoStepLabel] = useState<string | null>(null);

  const rowTimerRef = useRef<number | null>(null);
  const autoTimersRef = useRef<number[]>([]);
  const effectiveShowAnswer = showAnswer || revealAnswers;

  const clearTimers = useCallback(() => {
    if (rowTimerRef.current) {
      window.clearTimeout(rowTimerRef.current);
      rowTimerRef.current = null;
    }
    autoTimersRef.current.forEach((t) => window.clearTimeout(t));
    autoTimersRef.current = [];
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearTimers();
      stopTimer();
    };
  }, [setMascotVisible, stopTimer, clearTimers]);

  const handleResetGame = useCallback(() => {
    clearTimers();
    setIsAutoSolving(false);
    setAutoStepLabel(null);
    setIsRowing(false);
    setHazardMsg(null);
    setHistory([]);
    setGame(INITIAL_STATE);
  }, [clearTimers]);

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    handleResetGame();
    if (slide === 1) {
      setCompletedSlides([]);
    } else if (slide === 3) {
      setSlide(2);
    }
  };

  const handleUndo = () => {
    if (isRowing || isAutoSolving || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setGame(prev);
    setHazardMsg(null);
  };

  const handleToggleItem = (item: ItemId) => {
    if (isRowing || isAutoSolving || hazardMsg) return;

    if (game.passenger === item) {
      setGame((prev) => ({
        ...prev,
        passenger: null,
        positions: { ...prev.positions, [item]: prev.boatSide },
      }));
      return;
    }

    if (game.positions[item] !== game.boatSide) return;

    setGame((prev) => {
      const nextPositions = { ...prev.positions };
      if (prev.passenger) {
        nextPositions[prev.passenger] = prev.boatSide;
      }
      return {
        ...prev,
        passenger: item,
        positions: nextPositions,
      };
    });
  };

  const allCrossed =
    game.positions.lion === 'right' &&
    game.positions.sheep === 'right' &&
    game.positions.grass === 'right';

  const handleCrossRiver = () => {
    if (isRowing || isAutoSolving || hazardMsg) return;

    const snapshot = {
      ...game,
      positions: { ...game.positions },
    };
    const nextSide: Bank = game.boatSide === 'left' ? 'right' : 'left';

    setHistory((h) => [...h, snapshot]);
    setIsRowing(true);
    setShowClue(false);

    rowTimerRef.current = window.setTimeout(() => {
      const nextPositions = { ...snapshot.positions };
      if (snapshot.passenger) {
        nextPositions[snapshot.passenger] = nextSide;
      }

      const nextTrips = snapshot.trips + 1;
      const hazard = checkHazard(nextPositions, nextSide);

      setGame({
        positions: nextPositions,
        boatSide: nextSide,
        passenger: null,
        trips: nextTrips,
      });
      setIsRowing(false);

      if (hazard) {
        setHazardMsg(hazard);
      } else if (
        nextPositions.lion === 'right' &&
        nextPositions.sheep === 'right' &&
        nextPositions.grass === 'right'
      ) {
        setCompletedSlides((cs) => (cs.includes(2) ? cs : [...cs, 2]));
        markCompleted('page-18');
      }
    }, 760);
  };

  const handlePlayAutoSolution = () => {
    if (isAutoSolving) {
      handleResetGame();
      return;
    }
    handleResetGame();
    setShowAnswer(false);
    setShowClue(false);
    setIsAutoSolving(true);

    let currentPos: Record<ItemId, Bank> = { lion: 'left', sheep: 'left', grass: 'left' };
    let currentSide: Bank = 'left';

    SOLUTION_STEPS.forEach((step, idx) => {
      const stepBase = idx * 1700;
      const loadTime = stepBase + 250;
      const rowStartTime = stepBase + 650;
      const arriveTime = stepBase + 1400;

      const t1 = window.setTimeout(() => {
        setAutoStepLabel(step.label);
        if (step.passenger) {
          setGame((g) => ({ ...g, passenger: step.passenger }));
        }
      }, loadTime);

      const t2 = window.setTimeout(() => {
        setIsRowing(true);
      }, rowStartTime);

      const t3 = window.setTimeout(() => {
        if (step.passenger) {
          currentPos = { ...currentPos, [step.passenger]: step.to };
        }
        currentSide = step.to;
        setIsRowing(false);
        setGame({
          positions: { ...currentPos },
          boatSide: currentSide,
          passenger: null,
          trips: idx + 1,
        });
        if (idx === SOLUTION_STEPS.length - 1) {
          setIsAutoSolving(false);
          setAutoStepLabel(null);
          setCompletedSlides((cs) => (cs.includes(2) ? cs : [...cs, 2]));
          markCompleted('page-18');
        }
      }, arriveTime);

      autoTimersRef.current.push(t1, t2, t3);
    });
  };

  const dynamicClue = (() => {
    const { positions, boatSide } = game;
    if (positions.lion === 'left' && positions.sheep === 'left' && positions.grass === 'left') {
      return 'Take the Sheep across first! That leaves the Lion and Grass together — and Lions do not eat Grass.';
    }
    if (boatSide === 'right' && positions.sheep === 'right' && positions.lion === 'left' && positions.grass === 'left') {
      return 'Row back alone to the left shore to fetch either the Lion or the Grass.';
    }
    if (boatSide === 'right' && positions.sheep === 'right' && (positions.lion === 'right' || positions.grass === 'right')) {
      return 'Be careful! Do not leave the Sheep on the right shore with the Lion or Grass — bring the Sheep back with you!';
    }
    if (boatSide === 'left' && positions.sheep === 'left' && (positions.lion === 'right' || positions.grass === 'right')) {
      return 'Take the remaining item (Grass or Lion) to the right shore so it stays safely with the other!';
    }
    if (positions.lion === 'right' && positions.grass === 'right' && positions.sheep === 'left') {
      return boatSide === 'right'
        ? 'Almost done! Row back alone to bring the Sheep across.'
        : 'Last trip! Take the Sheep across to complete the puzzle in 7 trips!';
    }
    return 'Remember: The Sheep is the only one that cannot be left alone with either the Lion or the Grass!';
  })();

  const leftShoreItems = ALL_ITEMS.filter(
    (id) => game.positions[id] === 'left' && game.passenger !== id
  );
  const rightShoreItems = ALL_ITEMS.filter(
    (id) => game.positions[id] === 'right' && game.passenger !== id
  );

  const boatTargetX = isRowing
    ? game.boatSide === 'left'
      ? 670
      : 260
    : game.boatSide === 'left'
    ? 260
    : 670;

  const sezyMood: MascotMood =
    slide === 3 || allCrossed ? 'dance' : hazardMsg ? 'sad' : game.passenger ? 'happy' : 'curious';

  let statusText = 'Tap Start Game to help the boatman carry the Lion, Sheep, and Grass safely across the river.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Game';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => setSlide(1);
    if (hazardMsg) {
      statusTone = 'error';
      statusText = hazardMsg;
    } else if (allCrossed) {
      statusTone = 'success';
      statusText = `Everyone crossed safely in ${game.trips} trips!`;
    } else if (isAutoSolving) {
      statusText = autoStepLabel ?? 'Auto mode: watching the 7-trip solution...';
    } else if (game.passenger) {
      statusText = `${ITEM_META[game.passenger].label} is in the boat — click Row Across River!`;
    } else {
      statusText = `Tap an item on the ${game.boatSide} bank to load it, or row across empty.`;
    }
    actionLabel = allCrossed ? 'See Solution Recap' : 'Next Slide';
    onAction = () => {
      setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
      setSlide(3);
      setShowClue(false);
      setShowAnswer(false);
    };
  } else if (slide === 3) {
    onPrevious = () => setSlide(2);
    statusTone = 'success';
    statusText = 'The river crossing puzzle can always be solved in at least 7 trips!';
    actionLabel = 'Next Page';
    onAction = () => {
      markCompleted('page-18');
      nextTopic();
    };
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-18"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? `River Crossing · Trips: ${game.trips} (Best: 7)`
            : '7-Trip Solution Recap'
        }
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={slide === 2 ? dynamicClue : 'Always keep the Sheep away from both the Lion and the Grass when unattended.'}
        answerText="7-Trip Solution: (1) Sheep →, (2) Empty ←, (3) Lion →, (4) Sheep ←, (5) Grass →, (6) Empty ←, (7) Sheep →."
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Pastime Mathematics · Q1 · Book p. 11"
          title="The River Crossing Puzzle"
          description="Carry the Lion, the Sheep, and the Grass across the river one at a time. Never leave the Lion with the Sheep, or the Sheep with the Grass unattended!"
          mascotMood="wave"
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader className="flex-1 min-w-0">
              1. Carry Lion, Sheep &amp; Grass across 1 at a time — don&apos;t leave{' '}
              <span className="text-rose-700">Lion + Sheep</span> or{' '}
              <span className="text-rose-700">Sheep + Grass</span> alone!
            </QuestionHeader>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePlayAutoSolution}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-sm font-semibold transition-colors cursor-pointer ${
                  isAutoSolving
                    ? 'bg-blue-600 border-blue-700 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Play size={14} />
                <span>{isAutoSolving ? 'Stop Demo' : 'Watch 7-Trip Demo'}</span>
              </button>

              <button
                type="button"
                disabled={history.length === 0 || isRowing || isAutoSolving}
                onClick={handleUndo}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-700 disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <Undo2 size={14} />
                <span>Undo</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 relative rounded-2xl overflow-hidden border border-sky-300 bg-gradient-to-b from-sky-200 via-sky-100 to-cyan-100 flex items-end justify-center">
            {/* Trips pill + Row action button inside top-center of river scene */}
            <div className="absolute top-3 inset-x-0 flex items-center justify-center gap-3 z-30">
              <span className="px-4 py-1.5 rounded-full bg-white/90 border border-sky-200 text-sm font-bold text-slate-800 tabular-nums">
                Trips: {game.trips} (Best: 7)
              </span>
              <button
                type="button"
                disabled={isRowing || Boolean(hazardMsg) || isAutoSolving || allCrossed}
                onClick={handleCrossRiver}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold transition-colors cursor-pointer disabled:cursor-default"
              >
                {game.boatSide === 'right' && <ArrowLeft size={15} />}
                <span>{game.boatSide === 'left' ? 'Row Across River' : 'Row Back'}</span>
                {game.boatSide === 'left' && <ArrowRight size={15} />}
              </button>
            </div>

            <div className="relative w-[1120px] h-[420px] shrink-0">
              <svg viewBox="0 0 1120 420" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                <defs>
                  <linearGradient id="p18WaterClean" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="55%" stopColor="#0284C7" />
                    <stop offset="100%" stopColor="#0369A1" />
                  </linearGradient>
                  <linearGradient id="p18MountainClean" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2DD4BF" />
                    <stop offset="100%" stopColor="#0F766E" />
                  </linearGradient>
                </defs>

                <g fill="#FFFFFF" fillOpacity="0.88">
                  <ellipse cx="190" cy="68" rx="58" ry="18" />
                  <ellipse cx="220" cy="56" rx="38" ry="20" />
                  <ellipse cx="890" cy="74" rx="64" ry="18" />
                  <ellipse cx="858" cy="60" rx="40" ry="20" />
                </g>

                <path d="M 90 250 L 270 130 L 405 220 L 560 95 L 750 250 Z" fill="url(#p18MountainClean)" fillOpacity="0.82" />
                <path d="M 440 250 L 640 120 L 860 250 Z" fill="#14B8A6" fillOpacity="0.65" />
                <path d="M -100 250 Q 180 195 360 235 T 800 230 T 1220 215 L 1220 260 L -100 260 Z" fill="#99F6E4" fillOpacity="0.55" />

                <rect x="-100" y="246" width="1320" height="180" fill="url(#p18WaterClean)" />

                {[
                  [310, 282, 80],
                  [500, 312, 100],
                  [710, 288, 75],
                  [380, 355, 95],
                  [640, 368, 105],
                ].map(([wx, wy, ww], i) => (
                  <motion.line
                    key={i}
                    x1={wx}
                    y1={wy}
                    x2={wx + ww}
                    y2={wy}
                    stroke="#E0F2FE"
                    strokeOpacity="0.48"
                    strokeWidth="3"
                    strokeLinecap="round"
                    animate={{ x: [-12, 12, -12] }}
                    transition={{ duration: 3.5 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}
                  />
                ))}

                <path d="M -100 238 L 254 246 C 270 248 270 266 248 272 L 204 426 L -100 426 Z" fill="#D97706" />
                <path d="M -100 234 L 245 244 C 260 246 256 260 236 262 L -100 262 Z" fill="#4ADE80" />

                <path d="M 1220 238 L 866 246 C 850 248 850 266 872 272 L 916 426 L 1220 426 Z" fill="#D97706" />
                <path d="M 1220 234 L 875 244 C 860 246 864 260 884 262 L 1220 262 Z" fill="#4ADE80" />
              </svg>

            {/* LEFT SHORE CHARACTERS */}
            <div className="absolute left-4 top-[148px] w-[240px] flex items-end justify-start gap-2 z-20">
              {leftShoreItems.map((id) => {
                const canBoard = game.boatSide === 'left' && !isRowing && !hazardMsg && !isAutoSolving;
                return (
                  <motion.button
                    key={`left-${id}`}
                    layout
                    type="button"
                    onClick={() => handleToggleItem(id)}
                    disabled={!canBoard}
                    whileHover={canBoard ? { y: -4 } : undefined}
                    className={`flex flex-col items-center p-1 rounded-2xl transition-colors ${
                      canBoard ? 'cursor-pointer hover:bg-white/40' : 'cursor-default'
                    }`}
                  >
                    <CharacterSprite id={id} size={64} />
                    <span className="px-2.5 py-0.5 rounded-full bg-white/90 text-xs font-bold text-slate-800 -mt-1">
                      {ITEM_META[id].label}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* RIGHT SHORE CHARACTERS */}
            <div className="absolute right-4 top-[148px] w-[240px] flex items-end justify-end gap-2 z-20">
              {rightShoreItems.map((id) => {
                const canBoard = game.boatSide === 'right' && !isRowing && !hazardMsg && !isAutoSolving;
                return (
                  <motion.button
                    key={`right-${id}`}
                    layout
                    type="button"
                    onClick={() => handleToggleItem(id)}
                    disabled={!canBoard}
                    whileHover={canBoard ? { y: -4 } : undefined}
                    className={`flex flex-col items-center p-1 rounded-2xl transition-colors ${
                      canBoard ? 'cursor-pointer hover:bg-white/40' : 'cursor-default'
                    }`}
                  >
                    <CharacterSprite id={id} size={64} />
                    <span className="px-2.5 py-0.5 rounded-full bg-white/90 text-xs font-bold text-slate-800 -mt-1">
                      {ITEM_META[id].label}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* BOAT + BOATMAN + PASSENGER */}
            <motion.div
              animate={{
                x: boatTargetX,
                y: isRowing ? [220, 214, 222, 216, 220] : 220,
              }}
              transition={{
                x: { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
                y: { duration: 0.72, ease: 'easeInOut' },
              }}
              className="absolute top-0 left-0 w-[195px] h-[112px] z-20"
            >
              {game.passenger && (
                <button
                  type="button"
                  disabled={isRowing || isAutoSolving}
                  onClick={() => handleToggleItem(game.passenger!)}
                  title={`Tap to unload ${ITEM_META[game.passenger].label}`}
                  className={`absolute left-5 top-0 z-30 flex flex-col items-center ${
                    isRowing || isAutoSolving ? 'cursor-default' : 'cursor-pointer hover:-translate-y-1'
                  } transition-transform`}
                >
                  <CharacterSprite id={game.passenger} size={58} />
                </button>
              )}

              <svg viewBox="0 0 190 110" className="w-full h-full pointer-events-none">
                <g transform="translate(104, 14)">
                  <path d="M 10 24 C 10 17 24 17 25 24 L 27 42 L 8 42 Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.5" />
                  <circle cx="17" cy="12" r="6" fill="#FDBA74" />
                  <path d="M 10 10 C 10 3 24 3 24 10 C 24 12 10 12 10 10 Z" fill="#DC2626" />
                  <path d="M 13 26 L 2 35" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
                </g>
                <path
                  d="M 14 52 L 176 52 L 154 80 C 130 84 60 84 36 80 Z"
                  fill="#92400E"
                  stroke="#451A03"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path d="M 22 52 L 168 52 L 160 60 L 30 60 Z" fill="#B45309" />
                <motion.g
                  animate={isRowing ? { rotate: [-14, 16, -14] } : { rotate: 0 }}
                  transition={{ duration: 0.36, repeat: isRowing ? Infinity : 0 }}
                  style={{ originX: '106px', originY: '48px' }}
                >
                  <line x1="106" y1="48" x2="72" y2="96" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
                  <ellipse cx="70" cy="96" rx="7" ry="3.5" transform="rotate(-55 70 96)" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
                </motion.g>
              </svg>
            </motion.div>
            </div>

            {/* HAZARD OVERLAY */}
            <AnimatePresence>
              {hazardMsg && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-900/45 backdrop-blur-xs z-40 flex items-center justify-center p-4"
                >
                  <div className="bg-white rounded-2xl border-2 border-rose-300 p-5 max-w-md text-center">
                    <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
                      <AlertTriangle size={22} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-1">Watch Out!</h3>
                    <p className="text-base font-medium text-rose-700 mb-4">{hazardMsg}</p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleUndo}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer"
                      >
                        <Undo2 size={15} />
                        <span>Undo Last Trip</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetGame}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold cursor-pointer"
                      >
                        <RotateCcw size={15} />
                        <span>Restart</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            How to Solve the River Crossing Puzzle in 7 Trips
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-2.5">
              {SOLUTION_STEPS.map((s) => (
                <div
                  key={s.label}
                  className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base font-semibold text-slate-800 tabular-nums"
                >
                  {s.label}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <BottomActionDock
        statusText={statusText}
        statusTone={statusTone}
        mascotMood={sezyMood}
        showMascot={slide > 1}
        actionLabel={actionLabel}
        onAction={onAction}
        onPrevious={onPrevious}
      />
    </LessonStage>
  );
};

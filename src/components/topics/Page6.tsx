import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { ArrowRight, GripHorizontal, Flag, X } from 'lucide-react';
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

type BridgeAccent = 'rose' | 'emerald' | 'amber' | 'blue' | 'purple';

const formatNumber = (n: number) => n.toLocaleString('en-IN');

interface BridgeSlotDef {
  index: number;
  fixedValue: number | null;
  expectedValue: number;
}

interface BridgeLevel {
  id: string;
  letter: string;
  ruleText: string;
  ruleHint: string;
  accent: BridgeAccent;
  slots: BridgeSlotDef[];
  trayNumbers: number[];
}

function makeSlots(expected: number[], fixedIndices: number[]): BridgeSlotDef[] {
  const fixedSet = new Set(fixedIndices);
  return expected.map((val, index) => ({
    index,
    fixedValue: fixedSet.has(index) ? val : null,
    expectedValue: val,
  }));
}

// All 9 NCERT Class 5 Q1 pattern chains (a) through (i) from Book p. 5
const BRIDGE_LEVELS: BridgeLevel[] = [
  {
    id: 'bridge-a',
    letter: 'a',
    ruleText: '+111 each step',
    ruleHint: '456 → 567 → 678: every step adds 111!',
    accent: 'rose',
    slots: makeSlots([456, 567, 678, 789, 900, 1011, 1122], [0, 1, 2]),
    trayNumbers: [900, 1122, 890, 789, 1010, 1011],
  },
  {
    id: 'bridge-b',
    letter: 'b',
    ruleText: '+1,050 each step',
    ruleHint: 'Compare 3,150 and 4,200 — every step adds 1,050!',
    accent: 'emerald',
    slots: makeSlots([1050, 2100, 3150, 4200, 5250, 6300, 7350], [0, 2, 3]),
    trayNumbers: [6300, 2100, 5200, 7350, 2050, 5250],
  },
  {
    id: 'bridge-c',
    letter: 'c',
    ruleText: '+900 each step',
    ruleHint: '5,501 → 6,401 → 7,301: every step adds 900!',
    accent: 'amber',
    slots: makeSlots([5501, 6401, 7301, 8201, 9101, 10001, 10901], [0, 1, 2]),
    trayNumbers: [9101, 10901, 8301, 8201, 10101, 10001],
  },
  {
    id: 'bridge-d',
    letter: 'd',
    ruleText: '+100 each step',
    ruleHint: '10,100 → 10,200 → 10,300: every step adds 100!',
    accent: 'blue',
    slots: makeSlots([10100, 10200, 10300, 10400, 10500, 10600, 10700, 10800, 10900, 11000], [0, 1, 2, 8]),
    trayNumbers: [10600, 11000, 10400, 10800, 10500, 10700, 10950, 11100],
  },
  {
    id: 'bridge-e',
    letter: 'e',
    ruleText: '+20 each step',
    ruleHint: '10,105 → 10,125: every step adds 20!',
    accent: 'emerald',
    slots: makeSlots([10105, 10125, 10145, 10165, 10185, 10205, 10225, 10245, 10265, 10285], [0, 1]),
    trayNumbers: [10205, 10145, 10265, 10185, 10245, 10165, 10285, 10225],
  },
  {
    id: 'bridge-f',
    letter: 'f',
    ruleText: '+1 each step',
    ruleHint: '10,992 → 10,993: count forward by 1 (watch 10,999 → 11,000)!',
    accent: 'purple',
    slots: makeSlots([10992, 10993, 10994, 10995, 10996, 10997, 10998, 10999, 11000, 11001], [0, 1]),
    trayNumbers: [10997, 10994, 11000, 10996, 10999, 10995, 11001, 10998],
  },
  {
    id: 'bridge-g',
    letter: 'g',
    ruleText: '+2 each step',
    ruleHint: '10,794 → 10,796 → 10,798: skip-count forward by 2!',
    accent: 'rose',
    slots: makeSlots([10794, 10796, 10798, 10800, 10802, 10804, 10806, 10808, 10810, 10812], [0, 1, 2]),
    trayNumbers: [10804, 10800, 10810, 10802, 10808, 10806, 10812, 10814],
  },
  {
    id: 'bridge-h',
    letter: 'h',
    ruleText: '−1,001 each step',
    ruleHint: '73,005 → 72,004: subtract 1,001 each step!',
    accent: 'blue',
    slots: makeSlots([73005, 72004, 71003, 70002, 69001, 68000, 66999, 65998, 64997, 63996], [0, 1]),
    trayNumbers: [69001, 71003, 65998, 70002, 66999, 63996, 68000, 64997],
  },
  {
    id: 'bridge-i',
    letter: 'i',
    ruleText: '+1,000 each step',
    ruleHint: '82,350 → 83,350: add 1,000 at every step!',
    accent: 'purple',
    slots: makeSlots([82350, 83350, 84350, 85350, 86350, 87350, 88350, 89350, 90350, 91350], [0, 1]),
    trayNumbers: [87350, 84350, 90350, 85350, 89350, 86350, 91350, 88350],
  },
];

const FIXED_PLANK_THEMES: Record<BridgeAccent, string> = {
  rose: 'bg-rose-50 border-rose-300 border-b-rose-400 text-slate-900',
  emerald: 'bg-emerald-50 border-emerald-300 border-b-emerald-400 text-slate-900',
  amber: 'bg-amber-50 border-amber-300 border-b-amber-400 text-slate-900',
  blue: 'bg-sky-50 border-sky-300 border-b-sky-400 text-slate-900',
  purple: 'bg-purple-50 border-purple-300 border-b-purple-400 text-slate-900',
};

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

const DECK_LEFT = 110;
const DECK_RIGHT = 1090;
const DECK_WIDTH = DECK_RIGHT - DECK_LEFT; // 980px inside 1200px SVG
const SEZY_WIDTH = 66;
const SEZY_LEFT_X = 18;
const SEZY_RIGHT_X = 1110;

export const Page6: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [levelIdx, setLevelIdx] = useState(0);
  const [solvedBridges, setSolvedBridges] = useState<number[]>([]);
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [selectedOrigin, setSelectedOrigin] = useState<DragOrigin | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverTarget, setHoverTarget] = useState<'tray' | number | null>(null);
  const [walkState, setWalkState] = useState<'idle' | 'crossing' | 'failed' | 'crossed'>('idle');
  const [sezyStep, setSezyStep] = useState(-1);
  const [wrongSlotIndices, setWrongSlotIndices] = useState<number[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const slotRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const trayRef = useRef<HTMLDivElement | null>(null);
  const walkTimersRef = useRef<number[]>([]);

  const currentLevel = BRIDGE_LEVELS[levelIdx];
  const slotCount = currentLevel.slots.length;
  const isLongBridge = slotCount > 7;
  const plankWidth = isLongBridge ? 82 : 114;

  const plankCenters = currentLevel.slots.map((_, i) =>
    DECK_LEFT + plankWidth / 2 + i * ((DECK_WIDTH - plankWidth) / (slotCount - 1))
  );

  const clearWalkTimers = useCallback(() => {
    walkTimersRef.current.forEach((id) => window.clearTimeout(id));
    walkTimersRef.current = [];
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearWalkTimers();
      stopTimer();
    };
  }, [setMascotVisible, stopTimer, clearWalkTimers]);

  const placedValuesSet = new Set(Object.values(placed));
  const availableTrayNumbers = currentLevel.trayNumbers.filter((n) => !placedValuesSet.has(n));
  const blankSlots = currentLevel.slots.filter((s) => s.fixedValue === null);
  const allBlanksFilled = blankSlots.every((s) => placed[s.index] !== undefined);
  const answerSequenceText = blankSlots.map((s) => formatNumber(s.expectedValue)).join(', ');

  const applyMove = useCallback(
    (origin: DragOrigin, destination: 'tray' | number) => {
      if (walkState === 'crossing' || walkState === 'crossed') return;
      setWrongSlotIndices([]);
      setFeedbackMsg('');
      if (walkState === 'failed') {
        setWalkState('idle');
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
      const targetSlotDef = currentLevel.slots[destination];
      if (!targetSlotDef || targetSlotDef.fixedValue !== null) return;
      if (origin.source === 'tray') {
        setPlaced((prev) => ({ ...prev, [destination]: origin.value }));
      } else if (origin.source === 'slot' && origin.slotIndex !== undefined && origin.slotIndex !== destination) {
        setPlaced((prev) => {
          const next = { ...prev };
          const existing = prev[destination];
          next[destination] = origin.value;
          if (existing !== undefined) next[origin.slotIndex!] = existing;
          else delete next[origin.slotIndex!];
          return next;
        });
      }
    },
    [currentLevel, walkState]
  );

  const hitTestTarget = useCallback(
    (clientX: number, clientY: number): 'tray' | number | null => {
      const pad = 10;
      for (const slot of currentLevel.slots) {
        if (slot.fixedValue !== null) continue;
        const el = slotRefs.current[slot.index];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left - pad &&
          clientX <= rect.right + pad &&
          clientY >= rect.top - pad &&
          clientY <= rect.bottom + pad
        ) {
          return slot.index;
        }
      }
      const trayEl = trayRef.current;
      if (trayEl) {
        const rect = trayEl.getBoundingClientRect();
        if (clientX >= rect.left - 8 && clientX <= rect.right + 8 && clientY >= rect.top - 8 && clientY <= rect.bottom + 8) {
          return 'tray';
        }
      }
      return null;
    },
    [currentLevel]
  );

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
    if (walkState === 'crossing' || walkState === 'crossed') return;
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

  const handleStartCrossing = () => {
    if (!allBlanksFilled || walkState === 'crossing' || walkState === 'crossed') return;
    clearWalkTimers();
    setSelectedOrigin(null);
    setWrongSlotIndices([]);
    setFeedbackMsg('');
    setWalkState('crossing');

    const wrongSlots = currentLevel.slots
      .filter((s) => s.fixedValue === null && placed[s.index] !== s.expectedValue)
      .map((s) => s.index);

    if (wrongSlots.length === 0) {
      const stepDelay = isLongBridge ? 170 : 210;
      for (let step = 0; step <= slotCount; step++) {
        const timerId = window.setTimeout(() => {
          setSezyStep(step);
          if (step === slotCount) {
            setWalkState('crossed');
            setFeedbackMsg(`Awesome! Sezy crossed Pattern (${currentLevel.letter})! (${currentLevel.ruleText})`);
            setSolvedBridges((prev) => (prev.includes(levelIdx) ? prev : [...prev, levelIdx]));
            if (levelIdx === BRIDGE_LEVELS.length - 1) {
              setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
              markCompleted('page-6');
            }
          }
        }, step * stepDelay + 60);
        walkTimersRef.current.push(timerId);
      }
    } else {
      const firstWrong = wrongSlots[0];
      const stepDelay = isLongBridge ? 160 : 190;
      for (let step = 0; step <= firstWrong; step++) {
        const timerId = window.setTimeout(() => {
          setSezyStep(step);
          if (step === firstWrong) {
            setWrongSlotIndices(wrongSlots);
            setWalkState('failed');
            setFeedbackMsg('That red plank wobbles! Drag it out or swap it to fix the pattern.');
            const returnTimer = window.setTimeout(() => setSezyStep(-1), 650);
            walkTimersRef.current.push(returnTimer);
          }
        }, step * stepDelay + 60);
        walkTimersRef.current.push(timerId);
      }
    }
  };

  const selectBridgeLevel = (targetIdx: number) => {
    clearWalkTimers();
    slotRefs.current = {};
    setLevelIdx(targetIdx);
    setPlaced({});
    setSelectedOrigin(null);
    setWrongSlotIndices([]);
    setFeedbackMsg('');
    setShowClue(false);
    setShowAnswer(false);
    setWalkState('idle');
    setSezyStep(-1);
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      selectBridgeLevel(0);
      setSolvedBridges([]);
      setCompletedSlides([]);
    } else {
      selectBridgeLevel(levelIdx);
    }
  };

  const sezyX =
    sezyStep < 0
      ? SEZY_LEFT_X
      : sezyStep >= slotCount
      ? SEZY_RIGHT_X
      : plankCenters[sezyStep] - SEZY_WIDTH / 2;

  const sezyMood: MascotMood =
    walkState === 'crossed'
      ? 'dance'
      : walkState === 'failed'
      ? 'sad'
      : walkState === 'crossing' || allBlanksFilled
      ? 'happy'
      : 'curious';

  const fixedPlankTheme = FIXED_PLANK_THEMES[currentLevel.accent];
  const effectiveShowAnswer = showAnswer || revealAnswers;

  let statusText = 'Tap Start Game to complete all 9 number pattern bridges (a)–(i).';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Game';
  let onAction = () => setSlide(2);
  let onPrevious: (() => void) | undefined = undefined;
  let actionDisabled = false;

  if (slide === 2) {
    onPrevious = () => {
      if (levelIdx > 0) selectBridgeLevel(levelIdx - 1);
      else setSlide(1);
    };

    if (walkState === 'crossed') {
      statusTone = 'success';
      statusText = feedbackMsg;
      if (levelIdx < BRIDGE_LEVELS.length - 1) {
        actionLabel = 'Next Step';
        onAction = () => selectBridgeLevel(levelIdx + 1);
      } else {
        actionLabel = 'Next Page';
        onAction = () => {
          markCompleted('page-6');
          nextTopic();
        };
      }
    } else if (walkState === 'failed') {
      statusTone = 'error';
      statusText = feedbackMsg;
      actionLabel = 'Let Sezy Cross';
      onAction = handleStartCrossing;
      actionDisabled = !allBlanksFilled;
    } else if (walkState === 'crossing') {
      statusText = 'Sezy is walking across your bridge...';
      actionLabel = 'Crossing...';
      onAction = () => {};
      actionDisabled = true;
    } else {
      statusText = allBlanksFilled
        ? 'All planks filled! Tap Let Sezy Cross to test your pattern.'
        : `Pattern (${currentLevel.letter}): drag or tap planks to fill all ${blankSlots.length} gaps (${Object.keys(placed).length}/${blankSlots.length}).`;
      actionLabel = allBlanksFilled
        ? 'Let Sezy Cross'
        : levelIdx < BRIDGE_LEVELS.length - 1
        ? 'Next Step'
        : 'Next Page';
      onAction = allBlanksFilled
        ? handleStartCrossing
        : levelIdx < BRIDGE_LEVELS.length - 1
        ? () => selectBridgeLevel(levelIdx + 1)
        : nextTopic;
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-6"
        subtitle={slide === 1 ? 'Introduction' : `Pattern (${currentLevel.letter})`}
        totalSlides={2}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={currentLevel.ruleHint}
        answerText={`Pattern (${currentLevel.letter}) missing planks (${currentLevel.ruleText}): ${answerSequenceText}`}
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Let Us Do · Q1 (a)–(i) · Book p. 5"
          title="Observe the Pattern and Complete the Sequence"
          description="Drag the missing number planks onto each bridge to complete patterns (a) through (i), then watch Sezy walk safely across!"
          mascotMood="wave"
          visual={
            <div className="p-4 rounded-2xl bg-white/90 border border-slate-200 flex items-center gap-2">
              {[456, 567, 678].map((n) => (
                <div
                  key={n}
                  className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-300 font-bold text-slate-900 tabular-nums"
                >
                  {n}
                </div>
              ))}
              <div className="px-4 py-2 rounded-xl bg-sky-50 border-2 border-dashed border-blue-400 font-bold text-blue-600">
                ?
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-4 shrink-0">
            <QuestionHeader className="flex-1 min-w-0">
              Observe the pattern and complete the sequence — Pattern ({currentLevel.letter}).
            </QuestionHeader>
            <div className="flex items-center gap-1 shrink-0">
              {BRIDGE_LEVELS.map((lvl, idx) => {
                const isDone = solvedBridges.includes(idx);
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => selectBridgeLevel(idx)}
                    className={`w-7 h-7 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                      idx === levelIdx
                        ? 'bg-blue-600 text-white'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-white/90 hover:bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {lvl.letter}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-between gap-3">
            {/* Suspension Bridge Scene (1200 x 300 unified coordinate space) */}
            <div className="relative flex-1 min-h-[300px] rounded-2xl overflow-hidden border border-sky-200 bg-gradient-to-b from-[#CBEBFF] via-[#E6F5FF] to-[#7DD3FC] flex items-end justify-center">
              <div className="relative w-[1200px] h-[300px] shrink-0">
                <svg
                  viewBox="0 0 1200 300"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  {/* Suspension Towers */}
                  <rect x="88" y="46" width="14" height="156" rx="4" fill="#78350F" />
                  <rect x="1098" y="46" width="14" height="156" rx="4" fill="#78350F" />

                  {/* Cables */}
                  <path d="M 95 56 Q 600 144 1105 56" fill="none" stroke="#92400E" strokeWidth="3.5" opacity="0.72" />
                  {plankCenters.map((cx, i) => {
                    const t = (cx - 95) / (1105 - 95);
                    const cableY = 56 + 176 * t * (1 - t);
                    return (
                      <line
                        key={i}
                        x1={cx}
                        y1={cableY}
                        x2={cx}
                        y2={156}
                        stroke="#92400E"
                        strokeWidth="1.5"
                        strokeOpacity="0.34"
                      />
                    );
                  })}

                  {/* Deck Beam */}
                  <rect x="94" y="206" width="1012" height="14" rx="5" fill="#78350F" />
                  <rect x="94" y="206" width="1012" height="4" rx="2" fill="#B45309" opacity="0.85" />

                  {/* Water (extended horizontally to cover wide sky edges) */}
                  <rect x="-40" y="244" width="1280" height="60" fill="#38BDF8" opacity="0.45" />

                  {/* Cliffs (extended horizontally to cover wide sky edges) */}
                  <path d="M -40 172 L 96 172 Q 108 172 108 190 L 108 304 L -40 304 Z" fill="#8B5324" />
                  <path d="M -40 172 L 96 172 Q 108 172 108 190 L 108 208 L -40 208 Z" fill="#22C55E" />
                  <path d="M 1104 172 L 1240 172 L 1240 304 L 1092 304 L 1092 190 Q 1092 172 1104 172 Z" fill="#8B5324" />
                  <path d="M 1104 172 L 1240 172 L 1240 208 L 1092 208 L 1092 190 Q 1092 172 1104 172 Z" fill="#22C55E" />
                </svg>

                {/* Goal Flag */}
                <div className="pointer-events-none absolute right-4 top-[118px] z-10 flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-lg border-2 flex items-center justify-center ${
                      walkState === 'crossed'
                        ? 'bg-amber-300 border-amber-500 text-amber-950'
                        : 'bg-white border-emerald-500 text-emerald-700'
                    }`}
                  >
                    <Flag size={15} />
                  </div>
                  <div className="w-1 h-5 bg-emerald-800 rounded-b-sm" />
                </div>

                {/* Animated Sezy */}
                <motion.div
                  animate={{
                    x: sezyX,
                    y: walkState === 'crossing' ? [-10, -24, -10] : sezyStep >= 0 && sezyStep < slotCount ? -10 : 0,
                  }}
                  transition={{ x: { type: 'spring', stiffness: 220, damping: 24 }, y: { duration: 0.2 } }}
                  className="pointer-events-none absolute top-[102px] left-0 z-20"
                >
                  <Mascot3D mood={sezyMood} width={SEZY_WIDTH} height={70} />
                </motion.div>

                {/* Planks Row */}
                <div
                  style={{ left: DECK_LEFT, width: DECK_WIDTH }}
                  className="absolute top-[152px] z-20 flex items-center justify-between"
                >
                {currentLevel.slots.map((slot, idx) => {
                  const isFixed = slot.fixedValue !== null;
                  const placedVal = placed[slot.index];
                  const isOccupied = !isFixed && placedVal !== undefined;
                  const isWrong = wrongSlotIndices.includes(slot.index);
                  const isStepped = walkState === 'crossed' || (walkState === 'crossing' && sezyStep >= idx);
                  const isHoveredDrop = hoverTarget === slot.index && activeDrag?.hasMoved;
                  const isSelected = selectedOrigin?.source === 'slot' && selectedOrigin.slotIndex === slot.index;

                  return (
                    <React.Fragment key={slot.index}>
                      <motion.div
                        ref={(el) => {
                          slotRefs.current[slot.index] = el;
                        }}
                        animate={isWrong ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                        transition={{ duration: 0.34 }}
                        onClick={() => {
                          if (!isFixed && !isOccupied && selectedOrigin) {
                            applyMove(selectedOrigin, slot.index);
                            setSelectedOrigin(null);
                          }
                        }}
                        style={{ width: plankWidth }}
                        className={`relative h-[58px] shrink-0 rounded-xl flex items-center justify-center transition-colors ${
                          isFixed
                            ? isStepped
                              ? 'bg-emerald-50 border-2 border-emerald-500 text-emerald-900'
                              : `border-2 border-b-4 ${fixedPlankTheme}`
                            : isWrong
                            ? 'bg-rose-50 border-2 border-rose-500 text-rose-700'
                            : isStepped
                            ? 'bg-emerald-50 border-2 border-emerald-500 text-emerald-900'
                            : isHoveredDrop
                            ? 'bg-blue-100 border-2 border-dashed border-blue-600'
                            : isOccupied
                            ? isSelected
                              ? 'bg-indigo-50 border-2 border-indigo-500 text-indigo-900'
                              : 'bg-white border-2 border-blue-400 border-b-4 border-b-blue-600 text-blue-950'
                            : selectedOrigin
                            ? 'bg-white/80 border-2 border-dashed border-blue-500 cursor-pointer'
                            : 'bg-sky-50/85 hover:bg-white border-2 border-dashed border-amber-700/45'
                        }`}
                      >
                        {isFixed ? (
                          <span className={`font-bold tabular-nums ${isLongBridge ? 'text-sm' : 'text-lg'}`}>
                            {formatNumber(slot.fixedValue!)}
                          </span>
                        ) : isOccupied ? (
                          <div
                            onPointerDown={(e) =>
                              startDrag(e, { source: 'slot', slotIndex: slot.index, value: placedVal })
                            }
                            style={{ touchAction: 'none' }}
                            className="w-full h-full flex flex-col items-center justify-center cursor-grab active:cursor-grabbing"
                          >
                            <span className={`font-bold tabular-nums leading-none ${isLongBridge ? 'text-sm' : 'text-lg'}`}>
                              {formatNumber(placedVal)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-semibold text-base text-amber-900/55">?</span>
                        )}

                        {isOccupied && walkState !== 'crossing' && walkState !== 'crossed' && (
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOrigin(null);
                              applyMove({ source: 'slot', slotIndex: slot.index, value: placedVal }, 'tray');
                            }}
                            aria-label="Remove plank"
                            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-white hover:bg-rose-50 border border-slate-300 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                          >
                            <X size={10} />
                          </button>
                        )}
                      </motion.div>

                      {idx < slotCount - 1 && (
                        <ArrowRight size={isLongBridge ? 10 : 13} className="text-amber-900/60 shrink-0" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
              </div>
            </div>

            {/* Number Plank Tray */}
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
              <span className="text-sm font-semibold text-slate-600 shrink-0">
                Number Planks ({Object.keys(placed).length}/{blankSlots.length} placed)
              </span>
              <div className="flex-1 flex flex-wrap items-center justify-center gap-2.5">
                {availableTrayNumbers.map((num) => {
                  const isSelectedThis = selectedOrigin?.source === 'tray' && selectedOrigin.value === num;
                  return (
                    <div
                      key={num}
                      onPointerDown={(e) => startDrag(e, { source: 'tray', value: num })}
                      style={{ touchAction: 'none' }}
                      className={`px-4 py-2 rounded-xl border-2 border-b-4 flex items-center gap-1.5 font-bold text-base tabular-nums transition-colors ${
                        walkState === 'crossing' || walkState === 'crossed'
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-default'
                          : isSelectedThis
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-900 cursor-grab'
                          : 'bg-slate-50 hover:bg-blue-50 border-slate-300 text-slate-900 cursor-grab active:cursor-grabbing'
                      }`}
                    >
                      <GripHorizontal size={13} className="text-slate-400 shrink-0" />
                      <span>{formatNumber(num)}</span>
                    </div>
                  );
                })}
                {availableTrayNumbers.length === 0 && (
                  <span className="text-sm text-slate-500">
                    All needed planks are placed! Drop any plank here to swap.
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
        showMascot={slide > 1}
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
          className="pointer-events-none px-4 py-2 rounded-xl border-2 border-blue-500 bg-white text-blue-950 font-bold text-lg tabular-nums shadow-lg flex items-center gap-1.5"
        >
          <GripHorizontal size={14} className="text-blue-400" />
          <span>{formatNumber(activeDrag.value)}</span>
        </div>,
        document.body
      )}
    </LessonStage>
  );
};

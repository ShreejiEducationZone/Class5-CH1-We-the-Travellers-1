import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  GripHorizontal,
  RotateCcw,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { MascotMood } from '../mascot/mascotTypes';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  StepDots,
  BottomActionDock,
} from '../ui/LessonLayout';

type PlayPhase = 'pick' | 'swapping' | 'subtract' | 'won';

interface ChainStep {
  dHigh: number;
  dLow: number;
  big: number;
  small: number;
  diff: number;
}

interface ActiveDrag {
  digit: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const buildChain = (aInput: number, bInput: number): ChainStep[] => {
  const steps: ChainStep[] = [];
  let d1 = aInput;
  let d2 = bInput;

  for (let i = 0; i < 8; i++) {
    const dHigh = Math.max(d1, d2);
    const dLow = Math.min(d1, d2);
    const big = dHigh * 10 + dLow;
    const small = dLow * 10 + dHigh;
    const diff = big - small;
    steps.push({ dHigh, dLow, big, small, diff });
    if (diff < 10) break;
    d1 = Math.floor(diff / 10);
    d2 = diff % 10;
  }
  return steps;
};

export const Page20: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  // Slide 2: Guided Learn (3 steps: 0=pick, 1=swap, 2=subtract)
  const [learnStep, setLearnStep] = useState(0);
  const [learnDigits, setLearnDigits] = useState<number[]>([4, 5]);
  const learnChain =
    learnDigits.length === 2 ? buildChain(learnDigits[0], learnDigits[1]) : buildChain(4, 5);
  const learnFirst = learnChain[0];

  // Slide 3: Interactive Play Mode
  const [slots, setSlots] = useState<[number | null, number | null]>([null, null]);
  const [playPhase, setPlayPhase] = useState<PlayPhase>('pick');
  const [playChain, setPlayChain] = useState<ChainStep[]>([]);
  const [playStepIdx, setPlayStepIdx] = useState(0);
  const [diffShown, setDiffShown] = useState(false);
  const [duplicateToast, setDuplicateToast] = useState(false);

  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverSlot, setHoverSlot] = useState<0 | 1 | null>(null);

  const slotRefs = [useRef<HTMLDivElement | null>(null), useRef<HTMLDivElement | null>(null)];
  const swapTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const effectiveShowAnswer = showAnswer || revealAnswers;

  const clearTimers = useCallback(() => {
    if (swapTimerRef.current) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearTimers();
      stopTimer();
    };
  }, [setMascotVisible, stopTimer, clearTimers]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 3 && playChain.length > 0) {
      setPlayPhase('won');
      setPlayStepIdx(playChain.length - 1);
      setDiffShown(true);
      setCompletedSlides((cs) => (cs.includes(3) ? cs : [...cs, 3]));
      markCompleted('page-20');
    }
  }, [revealAnswers, slide, playChain.length, markCompleted]);

  const handleLearnDigitPick = (d: number) => {
    if (learnDigits.includes(d)) {
      setLearnDigits((prev) => prev.filter((x) => x !== d));
      return;
    }
    if (learnDigits.length < 2) {
      setLearnDigits((prev) => [...prev, d]);
    } else {
      setLearnDigits([learnDigits[1], d]);
    }
  };

  const triggerPlayWithDigits = useCallback(
    (d0: number, d1: number) => {
      clearTimers();
      const chain = buildChain(d0, d1);
      setPlayChain(chain);
      setPlayStepIdx(0);
      setDiffShown(false);
      setPlayPhase('swapping');

      swapTimerRef.current = window.setTimeout(() => {
        setPlayPhase('subtract');
      }, 900);
    },
    [clearTimers]
  );

  const placeDigitInSlot = useCallback(
    (digit: number, targetSlot?: 0 | 1) => {
      if (playPhase !== 'pick') return;

      const idx: 0 | 1 =
        targetSlot !== undefined ? targetSlot : slots[0] === null ? 0 : slots[1] === null ? 1 : 1;
      const otherIdx: 0 | 1 = idx === 0 ? 1 : 0;

      if (slots[otherIdx] === digit) {
        setDuplicateToast(true);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setDuplicateToast(false), 1500);
        return;
      }

      const nextSlots: [number | null, number | null] = [...slots];
      nextSlots[idx] = digit;
      setSlots(nextSlots);

      if (nextSlots[0] !== null && nextSlots[1] !== null) {
        triggerPlayWithDigits(nextSlots[0], nextSlots[1]);
      }
    },
    [playPhase, slots, triggerPlayWithDigits]
  );

  const findSlotAtPoint = useCallback((x: number, y: number): 0 | 1 | null => {
    const pad = 20;
    for (const idx of [0, 1] as const) {
      const el = slotRefs[idx].current;
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        x >= rect.left - pad &&
        x <= rect.right + pad &&
        y >= rect.top - pad &&
        y <= rect.bottom + pad
      ) {
        return idx;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!activeDrag) return;

    const handleMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const moved = activeDrag.hasMoved || dist > 6;
      setActiveDrag((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              hasMoved: moved,
            }
          : null
      );
      if (moved) {
        setHoverSlot(findSlotAtPoint(e.clientX, e.clientY));
      }
    };

    const handleUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const didDrag = activeDrag.hasMoved || dist > 6;

      if (didDrag) {
        const hitSlot = findSlotAtPoint(e.clientX, e.clientY);
        if (hitSlot !== null) {
          placeDigitInSlot(activeDrag.digit, hitSlot);
        }
      } else {
        placeDigitInSlot(activeDrag.digit);
      }

      setActiveDrag(null);
      setHoverSlot(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [activeDrag, findSlotAtPoint, placeDigitInSlot]);

  const handlePlaySubtract = () => {
    if (playPhase !== 'subtract' || diffShown) return;
    setDiffShown(true);
    if (playStepIdx === playChain.length - 1) {
      setPlayPhase('won');
      setCompletedSlides((cs) => (cs.includes(3) ? cs : [...cs, 3]));
      markCompleted('page-20');
    }
  };

  const handlePlayNextStep = () => {
    if (playStepIdx >= playChain.length - 1) return;
    const nextIdx = playStepIdx + 1;
    setPlayStepIdx(nextIdx);
    setDiffShown(false);
    setPlayPhase('swapping');
    if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
    swapTimerRef.current = window.setTimeout(() => {
      setPlayPhase('subtract');
    }, 850);
  };

  const handleRestartPlay = () => {
    clearTimers();
    setSlots([null, null]);
    setPlayChain([]);
    setPlayStepIdx(0);
    setDiffShown(false);
    setDuplicateToast(false);
    setPlayPhase('pick');
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setCompletedSlides([]);
      setLearnStep(0);
      setLearnDigits([4, 5]);
      handleRestartPlay();
    } else if (slide === 2) {
      setLearnStep(0);
      setLearnDigits([4, 5]);
    } else {
      handleRestartPlay();
    }
  };

  const currentPlayStep = playChain[playStepIdx];

  const sezyMood: MascotMood =
    slide === 3 && playPhase === 'won'
      ? 'dance'
      : duplicateToast
      ? 'sad'
      : slide === 2 && learnStep === 2
      ? 'happy'
      : 'curious';

  let statusText = "Tap Start Activity to see how Mira's subtraction trick always ends at 9!";
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Activity';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (learnStep > 0) setLearnStep((s) => s - 1);
      else setSlide(1);
    };
    if (learnStep === 0) {
      statusText = 'Pick any 2 different digits from 1 to 9 (default: 4 and 5).';
      actionLabel = 'Next Step';
      onAction = () => setLearnStep(1);
    } else if (learnStep === 1) {
      statusText = `Swapping ${learnFirst.dLow}${learnFirst.dHigh} gives ${learnFirst.dHigh}${learnFirst.dLow}.`;
      actionLabel = 'Next Step';
      onAction = () => setLearnStep(2);
    } else {
      statusTone = 'success';
      statusText = 'Keep swapping and subtracting — every pair reaches 9!';
      actionLabel = 'Play Your Turn';
      onAction = () => {
        setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
        handleRestartPlay();
        setSlide(3);
        setShowClue(false);
        setShowAnswer(false);
      };
    }
  } else if (slide === 3) {
    onPrevious = () => setSlide(2);
    if (duplicateToast) {
      statusTone = 'error';
      statusText = 'Pick two DIFFERENT digits!';
    } else if (playPhase === 'won') {
      statusTone = 'success';
      statusText = 'Magic 9 reached! Every pair of different digits ends at 9.';
    } else if (playPhase === 'pick') {
      statusText = 'Drag or tap any 2 different digits from the tray into the boxes.';
    } else if (playPhase === 'swapping') {
      statusText = 'Swapping your two digits to build the bigger and smaller numbers...';
    } else {
      statusText = diffShown
        ? 'Tap Swap Next to continue subtracting until you reach 9!'
        : `Click Subtract (${currentPlayStep?.big} − ${currentPlayStep?.small})!`;
    }
    actionLabel = 'Next Page';
    onAction = () => {
      markCompleted('page-20');
      nextTopic();
    };
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-20"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? `Learn · Step ${learnStep + 1} of 3`
            : 'Play · Drag & Subtract'
        }
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText="Always form the bigger 2-digit number minus the smaller 2-digit number, then swap the answer’s digits and repeat."
        answerText="No matter which 2 different digits you start with, repeated swapping and subtracting always ends at 9!"
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Pastime Mathematics · Q3 · Book p. 12"
          title="Mira's Magic 9 Puzzle"
          description="Pick any 2 different digits, swap them to make two 2-digit numbers, and subtract the smaller from the bigger. Repeat until a single digit remains — you always land on 9!"
          mascotMood="wave"
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-end gap-3 shrink-0">
            <StepDots
              total={3}
              current={learnStep}
              completed={[0, 1, 2].filter((i) => i < learnStep)}
              onSelect={setLearnStep}
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6">
            <QuestionHeader centered>
              {learnStep === 0 && 'Step 1: Take any 2 different digits.'}
              {learnStep === 1 && 'Step 2: Swap the digits to make two 2-digit numbers.'}
              {learnStep === 2 && 'Step 3: Subtract smaller from bigger until you reach 9!'}
            </QuestionHeader>
            {learnStep === 0 && (
              <div className="flex flex-col items-center gap-6">
                <div className="flex items-center gap-4">
                  {[0, 1].map((idx) => (
                    <div
                      key={idx}
                      className={`w-18 h-18 rounded-2xl border-2 flex items-center justify-center text-3xl font-bold tabular-nums ${
                        learnDigits[idx] !== undefined
                          ? idx === 0
                            ? 'bg-blue-50 border-blue-400 text-blue-700'
                            : 'bg-amber-50 border-amber-400 text-amber-700'
                          : 'bg-white border-dashed border-slate-300 text-slate-300'
                      }`}
                    >
                      {learnDigits[idx] ?? '?'}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {DIGITS.map((d) => {
                    const selected = learnDigits.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleLearnDigitPick(d)}
                        className={`w-12 h-12 rounded-2xl border-2 text-xl font-bold tabular-nums transition-colors cursor-pointer ${
                          selected
                            ? 'bg-blue-600 border-blue-700 text-white'
                            : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-300 text-slate-800'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {learnStep === 1 && (
              <div className="flex items-center justify-center gap-6">
                <div className="px-6 py-5 rounded-3xl bg-white border-2 border-slate-200 text-center">
                  <div className="text-sm font-semibold text-slate-600 mb-1">Number 1</div>
                  <div className="text-5xl font-bold tabular-nums flex items-center gap-1">
                    <span className="text-amber-600">{learnFirst.dLow}</span>
                    <span className="text-blue-600">{learnFirst.dHigh}</span>
                  </div>
                </div>

                <motion.div
                  animate={{ rotate: [0, 180, 180] }}
                  transition={{ duration: 0.9, delay: 0.2 }}
                  className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center"
                >
                  <ArrowLeftRight size={22} />
                </motion.div>

                <div className="px-6 py-5 rounded-3xl bg-indigo-50/70 border-2 border-indigo-300 text-center">
                  <div className="text-sm font-semibold text-indigo-700 mb-1">Swapped (Bigger)</div>
                  <div className="text-5xl font-bold tabular-nums flex items-center gap-1">
                    <span className="text-blue-600">{learnFirst.dHigh}</span>
                    <span className="text-amber-600">{learnFirst.dLow}</span>
                  </div>
                </div>
              </div>
            )}

            {learnStep === 2 && (
              <div className="w-full max-w-3xl flex flex-wrap items-center justify-center gap-3">
                {learnChain.map((st, idx) => {
                  const isNine = st.diff === 9;
                  return (
                    <React.Fragment key={idx}>
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: idx * 0.2 }}
                        className={`px-5 py-4 rounded-2xl border-2 text-center ${
                          isNine ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="text-lg font-bold text-slate-700 tabular-nums">
                          {st.big} − {st.small}
                        </div>
                        <div className={`text-3xl font-bold tabular-nums ${isNine ? 'text-emerald-700' : 'text-blue-600'}`}>
                          = {st.diff}
                        </div>
                      </motion.div>
                      {idx < learnChain.length - 1 && (
                        <ArrowRight size={18} className="text-slate-400 shrink-0" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            {playPhase === 'pick'
              ? 'Drag or tap any 2 different digits into the boxes!'
              : playPhase === 'swapping'
              ? 'Swapping your 2 digits...'
              : playPhase === 'won'
              ? 'Magic 9! Every pair ends at 9!'
              : `Step ${playStepIdx + 1}: Subtract the smaller number from the bigger number!`}
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-between py-2">
            <div className="flex-1 w-full flex flex-col items-center justify-center">
              <AnimatePresence mode="wait">
                {playPhase === 'pick' && (
                  <motion.div
                    key="phase-pick"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center gap-3"
                  >
                    <div className="flex items-center gap-5">
                      {[0, 1].map((idx) => {
                        const val = slots[idx as 0 | 1];
                        const isHover = hoverSlot === idx;
                        return (
                          <div
                            key={idx}
                            ref={slotRefs[idx as 0 | 1]}
                            onClick={() => {
                              if (val !== null) {
                                setSlots((prev) => {
                                  const next: [number | null, number | null] = [...prev];
                                  next[idx as 0 | 1] = null;
                                  return next;
                                });
                              }
                            }}
                            className={`w-24 h-24 rounded-3xl border-2 flex flex-col items-center justify-center transition-colors ${
                              val !== null
                                ? 'bg-blue-600 border-blue-700 text-white cursor-pointer'
                                : isHover
                                ? 'bg-blue-50 border-blue-500'
                                : 'bg-white border-dashed border-slate-300 text-slate-300'
                            }`}
                          >
                            <span className="text-4xl font-bold tabular-nums">{val ?? '?'}</span>
                            <span className={`text-xs font-semibold mt-1 ${val !== null ? 'text-blue-100' : 'text-slate-400'}`}>
                              {val !== null ? 'Tap to clear' : `Digit ${idx + 1}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {playPhase === 'swapping' && currentPlayStep && (
                  <motion.div
                    key={`phase-swap-${playStepIdx}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-6"
                  >
                    <div className="px-5 py-4 rounded-2xl bg-white border-2 border-slate-200 text-center">
                      <div className="text-sm font-semibold text-slate-600 mb-1">Number 1</div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-12 h-14 rounded-xl bg-amber-100 text-amber-800 text-3xl font-bold flex items-center justify-center tabular-nums">
                          {currentPlayStep.dLow}
                        </span>
                        <span className="w-12 h-14 rounded-xl bg-blue-100 text-blue-800 text-3xl font-bold flex items-center justify-center tabular-nums">
                          {currentPlayStep.dHigh}
                        </span>
                      </div>
                    </div>

                    <motion.div
                      animate={{ rotate: [0, 180] }}
                      transition={{ duration: 0.6, ease: 'easeInOut' }}
                      className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center"
                    >
                      <ArrowLeftRight size={22} />
                    </motion.div>

                    <div className="px-5 py-4 rounded-2xl bg-indigo-50 border-2 border-indigo-300 text-center">
                      <div className="text-sm font-semibold text-indigo-700 mb-1">Swapped</div>
                      <div className="flex items-center gap-1.5">
                        <motion.span
                          initial={{ x: 40, opacity: 0.4 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ duration: 0.5 }}
                          className="w-12 h-14 rounded-xl bg-blue-600 text-white text-3xl font-bold flex items-center justify-center tabular-nums"
                        >
                          {currentPlayStep.dHigh}
                        </motion.span>
                        <motion.span
                          initial={{ x: -40, opacity: 0.4 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ duration: 0.5 }}
                          className="w-12 h-14 rounded-xl bg-amber-500 text-white text-3xl font-bold flex items-center justify-center tabular-nums"
                        >
                          {currentPlayStep.dLow}
                        </motion.span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {(playPhase === 'subtract' || playPhase === 'won') && currentPlayStep && (
                  <motion.div
                    key={`phase-sub-${playStepIdx}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center gap-3.5"
                  >
                    <div className="flex items-center justify-center gap-3.5 py-2">
                      <div className="px-5 py-2.5 rounded-xl bg-blue-50/95 border border-blue-200 text-center">
                        <div className="text-sm font-semibold text-blue-600">Bigger</div>
                        <div className="text-3xl font-bold text-slate-900 tabular-nums">
                          {currentPlayStep.big}
                        </div>
                      </div>

                      <span className="text-2xl font-bold text-slate-400">−</span>

                      <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-center">
                        <div className="text-sm font-semibold text-amber-700">Swapped</div>
                        <div className="text-3xl font-bold text-slate-900 tabular-nums">
                          {currentPlayStep.small}
                        </div>
                      </div>

                      <span className="text-2xl font-bold text-slate-400">=</span>

                      <div
                        className={`min-w-[82px] px-4 py-2 rounded-xl border-2 text-center ${
                          diffShown
                            ? currentPlayStep.diff === 9
                              ? 'bg-emerald-50 border-emerald-500'
                              : 'bg-indigo-50 border-indigo-400'
                            : 'bg-slate-50 border-dashed border-slate-300'
                        }`}
                      >
                        <div className="text-sm font-semibold text-slate-600">Answer</div>
                        <div
                          className={`text-3xl font-bold tabular-nums ${
                            diffShown
                              ? currentPlayStep.diff === 9
                                ? 'text-emerald-700'
                                : 'text-indigo-700'
                              : 'text-slate-300'
                          }`}
                        >
                          {diffShown ? currentPlayStep.diff : '?'}
                        </div>
                      </div>
                    </div>

                    {playStepIdx > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-slate-600 tabular-nums">
                        {playChain.slice(0, playStepIdx).map((st, idx) => (
                          <span key={idx} className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold">
                            {st.big} − {st.small} = {st.diff}
                          </span>
                        ))}
                      </div>
                    )}

                    {!diffShown ? (
                      <button
                        type="button"
                        onClick={handlePlaySubtract}
                        className="px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Subtract ({currentPlayStep.big} − {currentPlayStep.small})
                      </button>
                    ) : playPhase === 'won' ? (
                      <div className="flex items-center gap-3">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-base font-semibold">
                          <CheckCircle2 size={17} className="text-emerald-600" />
                          <span>Answer is 9! {playChain.length === 1 ? '(Reached in 1 step!)' : ''}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRestartPlay}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                        >
                          <RotateCcw size={14} />
                          <span>Try Another Pair</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handlePlayNextStep}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
                      >
                        <span>
                          Swap {Math.floor(currentPlayStep.diff / 10)} &amp; {currentPlayStep.diff % 10} Next
                        </span>
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 px-4 py-2.5 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-600 flex items-center gap-1.5">
                  <GripHorizontal size={15} />
                  <span>Digit Tray (Drag or tap any 2 digits)</span>
                </span>
                {playPhase !== 'pick' && (
                  <button
                    type="button"
                    onClick={handleRestartPlay}
                    className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    Pick New Digits
                  </button>
                )}
              </div>

              <div className="grid grid-cols-9 gap-2">
                {DIGITS.map((d) => {
                  const used = slots[0] === d || slots[1] === d;
                  const disabled = playPhase !== 'pick' || used;
                  return (
                    <div
                      key={d}
                      onPointerDown={(e) => {
                        if (disabled) return;
                        e.preventDefault();
                        setActiveDrag({
                          digit: d,
                          startX: e.clientX,
                          startY: e.clientY,
                          currentX: e.clientX,
                          currentY: e.clientY,
                          hasMoved: false,
                        });
                      }}
                      className={`h-10 rounded-xl border-2 flex items-center justify-center text-lg font-bold tabular-nums touch-none transition-colors ${
                        used
                          ? 'bg-blue-50 border-blue-200 text-blue-300 cursor-default'
                          : playPhase !== 'pick'
                          ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-default'
                          : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-grab active:cursor-grabbing'
                      }`}
                    >
                      {d}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {activeDrag && activeDrag.hasMoved && createPortal(
            <div
              style={{
                left: activeDrag.currentX,
                top: activeDrag.currentY,
                transform: 'translate(-50%, -50%)',
              }}
              className="fixed z-[9999] pointer-events-none w-12 h-12 rounded-2xl bg-blue-600 border-2 border-blue-700 text-white text-2xl font-bold flex items-center justify-center shadow-lg tabular-nums"
            >
              {activeDrag.digit}
            </div>,
            document.body
          )}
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

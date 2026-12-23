import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Flag, Delete, Sparkles } from 'lucide-react';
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

const EXPECTED_STEPS = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000];
const MISSING_VALUES = [3000, 4000, 5000, 6000, 7000, 8000];
const INITIAL_SHUFFLED_BRICKS = [5000, 3000, 8000, 4000, 7000, 6000];

const STEP_WIDTH = 104;
const STEP_HEIGHT = 38;
const STEP_START_X = 20;
const STEP_DX = 74;
const STEP_START_Y = 20;
const STEP_DY = 38;
const SEZY_W = 72;
const SEZY_H = 76;

const formatNumber = (n: number) => n.toLocaleString('en-IN');

export const Page3: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  // Slide 2: Staircase game state
  const [placedSlots, setPlacedSlots] = useState<(number | null)[]>([
    1000, 2000, null, null, null, null, null, null, 9000,
  ]);
  const [trayBricks] = useState<number[]>(INITIAL_SHUFFLED_BRICKS);
  const [activeSlot, setActiveSlot] = useState<number | null>(2);
  const [climbState, setClimbState] = useState<'building' | 'climbing' | 'broken' | 'won'>('building');
  const [sezyStep, setSezyStep] = useState<number>(0);
  const [sezyFallen, setSezyFallen] = useState<boolean>(false);
  const [sezyMood, setSezyMood] = useState<MascotMood>('idle');
  const [verifiedUpTo, setVerifiedUpTo] = useState<number>(1);
  const [brokenStepIndex, setBrokenStepIndex] = useState<number | null>(null);
  const [brokenStepValue, setBrokenStepValue] = useState<number | null>(null);

  // Slide 3: Gift reveal state
  const [giftOpened, setGiftOpened] = useState(false);

  // Slide 4: Write 10,000 challenge state
  const [enteredDigits, setEnteredDigits] = useState('');
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [verifyHint, setVerifyHint] = useState('');
  const [shakeInput, setShakeInput] = useState(false);

  const climbTimersRef = useRef<number[]>([]);
  const shakeTimerRef = useRef<number | null>(null);

  const clearClimbTimers = () => {
    climbTimersRef.current.forEach((id) => window.clearTimeout(id));
    climbTimersRef.current = [];
  };

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearClimbTimers();
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      stopTimer();
    };
  }, [setMascotVisible, stopTimer]);

  const markSlideDone = (s: number) => {
    setCompletedSlides((prev) => (prev.includes(s) ? prev : [...prev, s]));
  };

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      clearClimbTimers();
      setPlacedSlots([...EXPECTED_STEPS]);
      setActiveSlot(null);
      setBrokenStepIndex(null);
      setBrokenStepValue(null);
      setSezyFallen(false);
      setVerifiedUpTo(8);
      setSezyStep(8);
      setSezyMood('dance');
      setClimbState('won');
    } else if (slide === 3) {
      setGiftOpened(true);
    } else if (slide === 4) {
      setEnteredDigits('10000');
      setVerifyStatus('correct');
      setVerifyHint('');
    }
  }, [revealAnswers, slide]);

  // Keyboard support on slide 4
  useEffect(() => {
    if (slide !== 4 || verifyStatus === 'correct') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '0') {
        handleAppendDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && enteredDigits.length > 0) {
        handleVerifyNumber();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slide, verifyStatus, enteredDigits]);

  const placedMissingCount = placedSlots.slice(2, 8).filter((v) => v !== null).length;
  const isAllPlaced = placedMissingCount === 6;

  const findNextEmptySlot = (slots: (number | null)[], preferred: number | null): number | null => {
    if (preferred !== null && preferred >= 2 && preferred <= 7 && slots[preferred] === null) {
      return preferred;
    }
    for (let i = 2; i <= 7; i++) {
      if (slots[i] === null) return i;
    }
    return null;
  };

  const resetClimbFeedback = () => {
    clearClimbTimers();
    setClimbState('building');
    setSezyStep(0);
    setSezyFallen(false);
    setSezyMood('idle');
    setVerifiedUpTo(1);
    setBrokenStepIndex(null);
    setBrokenStepValue(null);
  };

  const handlePlaceBrick = (brickValue: number) => {
    if (climbState === 'climbing' || climbState === 'won') return;
    if (climbState === 'broken') resetClimbFeedback();

    const existingIndex = placedSlots.indexOf(brickValue);
    if (existingIndex >= 2 && existingIndex <= 7) {
      const nextSlots = [...placedSlots];
      nextSlots[existingIndex] = null;
      setPlacedSlots(nextSlots);
      setActiveSlot(existingIndex);
      return;
    }

    const targetSlot = findNextEmptySlot(placedSlots, activeSlot);
    if (targetSlot === null) return;

    const nextSlots = [...placedSlots];
    nextSlots[targetSlot] = brickValue;
    setPlacedSlots(nextSlots);
    setActiveSlot(findNextEmptySlot(nextSlots, null));
    setSezyMood('curious');
  };

  const handleSlotClick = (slotIndex: number) => {
    if (slotIndex < 2 || slotIndex > 7) return;
    if (climbState === 'climbing' || climbState === 'won') return;
    if (climbState === 'broken') resetClimbFeedback();

    if (placedSlots[slotIndex] !== null) {
      const nextSlots = [...placedSlots];
      nextSlots[slotIndex] = null;
      setPlacedSlots(nextSlots);
      setActiveSlot(slotIndex);
    } else {
      setActiveSlot(slotIndex);
    }
  };

  const handleClimb = () => {
    if (!isAllPlaced || climbState === 'climbing') return;
    clearClimbTimers();
    setClimbState('climbing');
    setSezyFallen(false);
    setBrokenStepIndex(null);
    setBrokenStepValue(null);
    setVerifiedUpTo(1);
    setSezyStep(0);
    setSezyMood('run');

    let stepDelay = 300;
    const STEP_INTERVAL = 380;

    for (let i = 1; i <= 8; i++) {
      const currentVal = placedSlots[i];
      const expectedVal = EXPECTED_STEPS[i];
      const isWrong = currentVal !== expectedVal;

      const t = window.setTimeout(() => {
        setSezyStep(i);
        if (isWrong) {
          const breakTimer = window.setTimeout(() => {
            setBrokenStepIndex(i);
            setBrokenStepValue(currentVal);
            setClimbState('broken');
            setSezyMood('sad');
            setSezyFallen(true);
          }, 200);
          climbTimersRef.current.push(breakTimer);
        } else {
          setVerifiedUpTo(i);
          if (i === 8) {
            const winTimer = window.setTimeout(() => {
              setClimbState('won');
              setSezyMood('dance');
              markSlideDone(2);
            }, 240);
            climbTimersRef.current.push(winTimer);
          }
        }
      }, stepDelay);

      climbTimersRef.current.push(t);
      if (isWrong) break;
      stepDelay += STEP_INTERVAL;
    }
  };

  const handleAppendDigit = (digit: '1' | '0') => {
    if (verifyStatus === 'correct' || enteredDigits.length >= 7) return;
    setEnteredDigits((prev) => prev + digit);
    if (verifyStatus === 'wrong') {
      setVerifyStatus('idle');
      setVerifyHint('');
    }
  };

  const handleBackspace = () => {
    if (verifyStatus === 'correct') return;
    setEnteredDigits((prev) => prev.slice(0, -1));
    if (verifyStatus === 'wrong') {
      setVerifyStatus('idle');
      setVerifyHint('');
    }
  };

  const handleVerifyNumber = () => {
    if (enteredDigits.length === 0 || verifyStatus === 'correct') return;
    if (enteredDigits === '10000') {
      setVerifyStatus('correct');
      setVerifyHint('');
      markSlideDone(4);
      markCompleted('page-3');
    } else {
      setVerifyStatus('wrong');
      if (enteredDigits === '1000') {
        setVerifyHint('1,000 is one thousand. Try adding one more zero!');
      } else if (enteredDigits.startsWith('1') && enteredDigits.length > 5) {
        setVerifyHint('Too many zeros! Check carefully and try again.');
      } else if (!enteredDigits.startsWith('1')) {
        setVerifyHint('Start with 1, then count how many zeros make Ten Thousand.');
      } else {
        setVerifyHint('Not quite right — try again using 1 and 0!');
      }
      setShakeInput(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShakeInput(false), 420);
    }
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      resetClimbFeedback();
      setPlacedSlots([1000, 2000, null, null, null, null, null, null, 9000]);
      setActiveSlot(2);
      setGiftOpened(false);
      setEnteredDigits('');
      setVerifyStatus('idle');
      setVerifyHint('');
      setCompletedSlides([]);
    } else if (slide === 2) {
      resetClimbFeedback();
      setPlacedSlots([1000, 2000, null, null, null, null, null, null, 9000]);
      setActiveSlot(2);
    } else if (slide === 3) {
      setGiftOpened(false);
    } else if (slide === 4) {
      setEnteredDigits('');
      setVerifyStatus('idle');
      setVerifyHint('');
    }
  };

  const selectSlide = (s: number) => {
    setSlide(s);
    setShowClue(false);
    setShowAnswer(false);
  };

  const getStepX = (index: number) => STEP_START_X + index * STEP_DX;
  const getStepY = (index: number) => STEP_START_Y + index * STEP_DY;
  const sezyX = getStepX(sezyStep) + (STEP_WIDTH - SEZY_W) / 2;
  const sezyY = sezyFallen ? Math.max(8, getStepY(sezyStep) - 56) : getStepY(sezyStep) + STEP_HEIGHT - 4;
  const isNumberSolved = verifyStatus === 'correct' || (slide === 4 && revealAnswers);
  const effectiveShowAnswer = showAnswer || revealAnswers;

  // Slide metadata for TopBar & BottomActionDock
  const clueMap: Record<number, string> = {
    2: 'Keep adding 1,000 at every step: 1,000 → 2,000 → 3,000 → ... → 9,000.',
    3: 'When we add 1,000 to 9,000, we get Ten Thousand.',
    4: '1,000 has 3 zeros. Ten Thousand has 4 zeros after 1.',
  };
  const answerMap: Record<number, string> = {
    2: '1,000, 2,000, 3,000, 4,000, 5,000, 6,000, 7,000, 8,000, 9,000.',
    3: '9,000 + 1,000 = Ten Thousand (10,000).',
    4: 'Ten Thousand is written as 10,000 (1 followed by four 0s).',
  };

  let statusText = 'Tap Start Activity to help Sezy climb from 1,000 to 9,000.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let dockMood: MascotMood = 'wave';
  let actionLabel = 'Start Activity';
  let onAction = () => selectSlide(2);
  let actionDisabled = false;
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => selectSlide(1);
    if (climbState === 'won') {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = 'You reached 9,000! Tap Next Slide to see what comes after 9,000.';
      actionLabel = 'Next Slide';
      onAction = () => selectSlide(3);
    } else if (climbState === 'broken') {
      statusTone = 'error';
      dockMood = 'sad';
      statusText =
        brokenStepValue !== null
          ? `Step broke at ${formatNumber(brokenStepValue)}! Tap the wrong brick to replace it.`
          : 'Check the order of your bricks and try again.';
      actionLabel = 'Climb Stairs';
      onAction = handleClimb;
      actionDisabled = !isAllPlaced;
    } else if (climbState === 'climbing') {
      statusText = 'Sezy is climbing the stairs...';
      dockMood = 'run';
      actionLabel = 'Climbing...';
      onAction = () => {};
      actionDisabled = true;
    } else {
      statusText = isAllPlaced
        ? 'All 6 bricks placed! Tap Climb Stairs to test your staircase.'
        : `Place the missing bricks on the staircase (${placedMissingCount}/6 placed).`;
      dockMood = 'curious';
      actionLabel = isAllPlaced ? 'Climb Stairs' : 'Next Slide';
      onAction = isAllPlaced ? handleClimb : () => selectSlide(3);
    }
  } else if (slide === 3) {
    onPrevious = () => selectSlide(2);
    if (giftOpened) {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = '9,000 + 1,000 = Ten Thousand!';
      actionLabel = 'Next Slide';
      onAction = () => {
        markSlideDone(3);
        selectSlide(4);
      };
    } else {
      dockMood = 'curious';
      statusText = 'Tap the gift box to reveal what comes when we add 1,000 to 9,000.';
      actionLabel = 'Open Gift';
      onAction = () => {
        setGiftOpened(true);
        markSlideDone(3);
      };
    }
  } else if (slide === 4) {
    onPrevious = () => selectSlide(3);
    if (isNumberSolved) {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = 'Great! Ten Thousand is written as 10,000.';
      actionLabel = 'Next Page';
      onAction = () => {
        markSlideDone(4);
        markCompleted('page-3');
        nextTopic();
      };
    } else if (verifyStatus === 'wrong') {
      statusTone = 'error';
      dockMood = 'sad';
      statusText = verifyHint || 'Not quite right — try again using 1 and 0!';
      actionLabel = 'Check Answer';
      onAction = handleVerifyNumber;
      actionDisabled = enteredDigits.length === 0;
    } else {
      dockMood = 'thinking';
      statusText =
        enteredDigits.length > 0
          ? 'Tap Check Answer to verify your number.'
          : 'Tap 1 and 0 to write Ten Thousand.';
      actionLabel = 'Check Answer';
      onAction = handleVerifyNumber;
      actionDisabled = enteredDigits.length === 0;
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-3"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? 'Climb to 9,000'
            : slide === 3
            ? '9,000 + 1,000'
            : 'Write Ten Thousand'
        }
        totalSlides={4}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={selectSlide}
        clueText={clueMap[slide]}
        answerText={answerMap[slide]}
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Reading & Writing Large Numbers · Book p. 1"
          title="Can You Do the Same with Big Numbers?"
          description="Let us start with 1,000 and climb step by step up to 9,000 — and then discover what happens when we add 1,000 more!"
          mascotMood="wave"
          visual={
            <div className="flex flex-col items-end gap-2 p-4 rounded-2xl bg-white/85 border border-white">
              {[9000, 3000, 2000, 1000].map((v, i) => (
                <div
                  key={v}
                  style={{ width: 96 + i * 24 }}
                  className="py-1.5 px-3 rounded-lg bg-slate-800 text-white text-base font-bold tabular-nums text-center"
                >
                  {formatNumber(v)}
                </div>
              ))}
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <QuestionHeader>
            Let us start with 1,000 and add 1,000 at each step to climb to 9,000.
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex flex-row gap-5">
            {/* Left: Staircase Canvas */}
            <div className="flex-1 bg-white/95 border border-slate-200 rounded-2xl p-4 relative overflow-hidden">
              <div className="relative w-full h-full">
                <motion.div
                  animate={{ left: sezyX, bottom: sezyY, rotate: sezyFallen ? -14 : 0 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                  className="absolute z-20 pointer-events-none"
                  style={{ width: SEZY_W, height: SEZY_H }}
                >
                  <Mascot3D
                    mood={sezyMood}
                    runDirection={climbState === 'climbing' ? 1 : 0}
                    width={SEZY_W}
                    height={SEZY_H}
                  />
                </motion.div>

                {placedSlots.map((val, idx) => {
                  const isFixed = idx === 0 || idx === 1 || idx === 8;
                  const isGoal = idx === 8;
                  const isActiveTarget = !isFixed && activeSlot === idx && climbState === 'building';
                  const isBroken = brokenStepIndex === idx;
                  const isVerified =
                    !isFixed &&
                    (climbState === 'climbing' || climbState === 'won' || climbState === 'broken') &&
                    idx <= verifiedUpTo &&
                    !isBroken;
                  const x = getStepX(idx);
                  const y = getStepY(idx);

                  return (
                    <div
                      key={idx}
                      style={{ left: x, bottom: y, width: STEP_WIDTH, height: STEP_HEIGHT }}
                      className="absolute z-10"
                    >
                      {isFixed && (
                        <div
                          aria-hidden="true"
                          className="absolute top-full left-1/2 -translate-x-1/2 w-2 bg-slate-200"
                          style={{ height: `${y + 6}px` }}
                        />
                      )}

                      {isBroken ? (
                        <div className="relative w-full h-full flex items-center justify-center">
                          <motion.div
                            animate={{ rotate: -16, y: 20, x: -5 }}
                            className="w-1/2 h-full bg-rose-500 rounded-l-lg flex items-center justify-end pr-0.5 text-sm font-bold text-white tabular-nums"
                          >
                            {val !== null ? formatNumber(val).slice(0, 2) : ''}
                          </motion.div>
                          <motion.div
                            animate={{ rotate: 18, y: 24, x: 5 }}
                            className="w-1/2 h-full bg-rose-600 rounded-r-lg flex items-center justify-start pl-0.5 text-sm font-bold text-white tabular-nums"
                          >
                            {val !== null ? formatNumber(val).slice(2) : ''}
                          </motion.div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isFixed || climbState === 'climbing' || climbState === 'won'}
                          onClick={() => handleSlotClick(idx)}
                          className={`relative w-full h-full rounded-lg flex items-center justify-center gap-1 text-sm font-bold tabular-nums transition-colors ${
                            isGoal
                              ? 'bg-indigo-600 text-white border border-indigo-700 cursor-default'
                              : isFixed
                              ? 'bg-slate-800 text-white border border-slate-900 cursor-default'
                              : isVerified
                              ? 'bg-emerald-500 text-white border border-emerald-600'
                              : val !== null
                              ? 'bg-amber-500 hover:bg-amber-600 text-white border border-amber-600 cursor-pointer'
                              : isActiveTarget
                              ? 'bg-blue-50 border-2 border-dashed border-blue-500 text-blue-600 cursor-pointer'
                              : 'bg-slate-50 hover:bg-blue-50/50 border-2 border-dashed border-slate-300 text-slate-400 cursor-pointer'
                          }`}
                        >
                          {isGoal && <Flag size={13} className="shrink-0" />}
                          <span>{val !== null ? formatNumber(val) : '?'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Missing Bricks Tray */}
            <div className="w-[310px] shrink-0 bg-white/95 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <h3 className="text-lg font-semibold text-slate-900">Missing Bricks</h3>
                  <span className="text-sm font-medium text-slate-500 tabular-nums">
                    {placedMissingCount} / 6 placed
                  </span>
                </div>
                <p className="text-sm text-slate-600 mb-4 leading-snug">
                  Tap a brick to place it on the staircase. Tap any placed brick to return it.
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  {trayBricks.map((brick) => {
                    const isPlaced = placedSlots.includes(brick);
                    const isDisabled = climbState === 'climbing' || climbState === 'won';

                    return (
                      <button
                        key={brick}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handlePlaceBrick(brick)}
                        className={`py-3 px-3 rounded-xl text-base font-bold tabular-nums border transition-colors ${
                          isPlaced
                            ? 'bg-slate-50 border-slate-200 text-slate-400 line-through hover:bg-slate-100 cursor-pointer'
                            : 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100 cursor-pointer'
                        } ${isDisabled ? 'opacity-60 cursor-default' : ''}`}
                      >
                        {formatNumber(brick)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-600 leading-relaxed tabular-nums">
                Start at <strong className="text-slate-900">1,000</strong> and add{' '}
                <strong className="text-slate-900">1,000</strong> at every step until you reach{' '}
                <strong className="text-indigo-700">9,000</strong>!
              </div>
            </div>
          </div>
        </>
      )}

      {slide === 3 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-5 px-4">
          <QuestionHeader centered>
            When we add 1,000 to 9,000, what number do we get?
          </QuestionHeader>

          <AnimatePresence>
            {giftOpened && (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: -4 }}
                transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                className="px-8 py-5 rounded-2xl bg-white border-2 border-blue-200 shadow-sm flex flex-col items-center"
              >
                <span className="text-base font-medium text-slate-500 tabular-nums mb-1">
                  9,000 + 1,000
                </span>
                <span className="text-4xl font-bold text-blue-600 tracking-tight">
                  Ten Thousand
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => {
              setGiftOpened(true);
              markSlideDone(3);
            }}
            aria-label="Open gift box"
            className="relative p-3 rounded-2xl cursor-pointer focus-visible:outline-none"
          >
            {giftOpened && (
              <div className="pointer-events-none absolute -top-5 inset-x-0 flex justify-center gap-8">
                <Sparkles size={20} className="text-amber-500" />
                <Sparkles size={20} className="text-blue-500" />
              </div>
            )}

            <div className="relative w-40 h-36 flex flex-col items-center justify-end">
              <motion.div
                animate={
                  giftOpened
                    ? { y: -36, x: 22, rotate: 20, opacity: 0 }
                    : { y: [0, -3, 0], rotate: 0, opacity: 1 }
                }
                transition={
                  giftOpened ? { duration: 0.4 } : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                }
                className="relative z-20 w-[108%] flex flex-col items-center"
              >
                <div className="flex items-end justify-center -mb-1">
                  <div className="w-7 h-5 rounded-tl-full rounded-tr-full rounded-bl-full border-4 border-amber-400 bg-amber-300/60 -mr-1.5" />
                  <div className="w-7 h-5 rounded-tl-full rounded-tr-full rounded-br-full border-4 border-amber-400 bg-amber-300/60 -ml-1.5" />
                </div>
                <div className="w-full h-9 rounded-xl bg-blue-600 border border-blue-700 flex items-center justify-center">
                  <div className="w-6 h-full bg-amber-400" />
                </div>
              </motion.div>

              <div className="relative z-10 w-full h-24 rounded-b-2xl bg-blue-500 border border-blue-600 flex items-center justify-center overflow-hidden -mt-0.5">
                <div className="w-6 h-full bg-amber-400" />
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-4 bg-amber-400/90" />
              </div>
            </div>
          </button>

          <p className="text-base font-medium text-slate-600">
            {giftOpened
              ? 'When we add 1,000 to 9,000, we get Ten Thousand!'
              : 'Tap the gift box to open your surprise'}
          </p>
        </div>
      )}

      {slide === 4 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6 px-4">
          <QuestionHeader centered>
            Can you write Ten Thousand in numbers using 1 and 0?
          </QuestionHeader>

          <motion.div
            animate={shakeInput ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
            transition={{ duration: 0.36 }}
            className={`w-full max-w-md h-24 rounded-2xl border-2 flex items-center justify-center px-6 transition-colors ${
              isNumberSolved
                ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                : verifyStatus === 'wrong'
                ? 'bg-rose-50/70 border-rose-400 text-rose-700'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {isNumberSolved ? (
              <span className="text-5xl font-bold tabular-nums tracking-wider">10,000</span>
            ) : enteredDigits.length > 0 ? (
              <span className="text-5xl font-bold tabular-nums tracking-widest">
                {enteredDigits}
              </span>
            ) : (
              <span className="text-xl font-medium text-slate-400">Tap 1 and 0 below</span>
            )}
          </motion.div>

          {!isNumberSolved && (
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => handleAppendDigit('1')}
                className="w-24 h-20 rounded-2xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-400 text-4xl font-bold text-slate-900 tabular-nums transition-colors cursor-pointer"
              >
                1
              </button>
              <button
                type="button"
                onClick={() => handleAppendDigit('0')}
                className="w-24 h-20 rounded-2xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-400 text-4xl font-bold text-slate-900 tabular-nums transition-colors cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                disabled={enteredDigits.length === 0}
                aria-label="Delete last digit"
                className="w-20 h-20 rounded-2xl bg-slate-50 hover:bg-slate-100 disabled:opacity-40 border border-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Delete size={24} />
              </button>
            </div>
          )}
        </div>
      )}

      <BottomActionDock
        statusText={statusText}
        statusTone={statusTone}
        mascotMood={dockMood}
        showMascot={slide > 1}
        actionLabel={actionLabel}
        onAction={onAction}
        actionDisabled={actionDisabled}
        onPrevious={onPrevious}
      />
    </LessonStage>
  );
};

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  BottomActionDock,
} from '../ui/LessonLayout';
import { MascotMood } from '../mascot/mascotTypes';

interface Challenge {
  id: string;
  taskNum: number;
  original: string;
  goalText: string;
  clue: string;
  answerExplanation: string;
  validator: (digits: string[]) => boolean;
}

const bestOneSwap = (original: string, mode: 'min' | 'max'): number => {
  const arr = original.split('');
  let best = mode === 'min' ? Infinity : -Infinity;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      const copy = [...arr];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      const n = parseInt(copy.join(''), 10);
      best = mode === 'min' ? Math.min(best, n) : Math.max(best, n);
    }
  }
  return best;
};

const CHALLENGES: Challenge[] = [
  {
    id: 't1',
    taskNum: 1,
    original: '37',
    goalText: 'Swap two digits (only 1 time) of 37 to make a larger number.',
    clue: 'Put the bigger digit (7) in the Tens place.',
    answerExplanation: 'Swap 3 and 7 once to get 73.',
    validator: (digits) => parseInt(digits.join(''), 10) > 37,
  },
  {
    id: 't2',
    taskNum: 2,
    original: '82',
    goalText: 'Swap two digits (only 1 time) of 82 to make a smaller number.',
    clue: 'Put the smaller digit (2) in the Tens place.',
    answerExplanation: 'Swap 8 and 2 once to get 28.',
    validator: (digits) => parseInt(digits.join(''), 10) < 82,
  },
  {
    id: 't3',
    taskNum: 3,
    original: '49',
    goalText: 'Swap two digits (only 1 time) of 49 to make the largest possible number.',
    clue: 'Move 9 to the Tens place.',
    answerExplanation: 'Swap 4 and 9 once to get 94.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('49', 'max'),
  },
  {
    id: 'h1',
    taskNum: 4,
    original: '385',
    goalText: 'Swap two digits (only 1 time) of 385 to make the largest possible number.',
    clue: 'Put the largest digit (8) in the Hundreds place.',
    answerExplanation: 'Swap 3 and 8 once to get 835.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('385', 'max'),
  },
  {
    id: 'h2',
    taskNum: 5,
    original: '619',
    goalText: 'Swap two digits (only 1 time) of 619 to make the smallest possible number.',
    clue: 'Put the smallest digit (1) in the Hundreds place.',
    answerExplanation: 'Swap 6 and 1 once to get 169.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('619', 'min'),
  },
  {
    id: 'h3',
    taskNum: 6,
    original: '472',
    goalText: 'Swap two digits (only 1 time) of 472 to make a number between 700 and 750.',
    clue: 'Put 7 in the Hundreds place so it becomes 742.',
    answerExplanation: 'Swap 4 and 7 once to get 742.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num >= 700 && num <= 750;
    },
  },
  {
    id: 'h4',
    taskNum: 7,
    original: '528',
    goalText: 'Swap two digits (only 1 time) of 528 to make the smallest possible number.',
    clue: 'Move 2 to the Hundreds place.',
    answerExplanation: 'Swap 5 and 2 once to get 258.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('528', 'min'),
  },
  {
    id: 'a',
    taskNum: 8,
    original: '1478',
    goalText: 'Swap any two digits of 1,478 to make a number larger than 5,500.',
    clue: 'To make a number larger than 5,500, the first digit must be 7 or 8.',
    answerExplanation: 'Swap 1 and 7 once to get 7,418 (or swap 1 and 8 to get 8,471).',
    validator: (digits) => parseInt(digits.join(''), 10) > 5500,
  },
  {
    id: 'th1',
    taskNum: 9,
    original: '5291',
    goalText: 'Swap two digits (only 1 time) of 5,291 to make the smallest possible number.',
    clue: 'Put the smallest digit (1) in the Thousands place.',
    answerExplanation: 'Swap 5 and 1 once to get 1,295.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('5291', 'min'),
  },
  {
    id: 'th2',
    taskNum: 10,
    original: '3649',
    goalText: 'Swap two digits (only 1 time) of 3,649 to make the largest possible number.',
    clue: 'Put the largest digit (9) in the Thousands place.',
    answerExplanation: 'Swap 3 and 9 once to get 9,643.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('3649', 'max'),
  },
  {
    id: 'th3',
    taskNum: 11,
    original: '4083',
    goalText: 'Swap two digits (only 1 time) of 4,083 to make a number between 8,000 and 8,500.',
    clue: 'Move 8 into the Thousands place at the front.',
    answerExplanation: 'Swap 4 and 8 once to get 8,043.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num >= 8000 && num <= 8500;
    },
  },
  {
    id: 'th4',
    taskNum: 12,
    original: '7319',
    goalText: 'Swap two digits (only 1 time) of 7,319 to make the smallest possible number.',
    clue: 'Put the smallest digit (1) in the Thousands place.',
    answerExplanation: 'Swap 7 and 1 once to get 1,379.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('7319', 'min'),
  },
  {
    id: 'b1',
    taskNum: 13,
    original: '10593',
    goalText: 'Swap two digits of 10,593 to make a number between 11,000 and 15,000.',
    clue: 'Look for a swap that puts 3 in the Thousands place (13,590).',
    answerExplanation: 'Swapping 0 and 3 once gives 13,590.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num >= 11000 && num <= 15000;
    },
  },
  {
    id: 'b2',
    taskNum: 14,
    original: '10593',
    goalText: 'Swap two digits of 10,593 to make a number more than 35,000.',
    clue: 'Put 5 or 9 in the Ten Thousands place.',
    answerExplanation: 'Swapping 1 and 5 once gives 50,193 (or swap 1 and 9 to get 90,513).',
    validator: (digits) => parseInt(digits.join(''), 10) > 35000,
  },
  {
    id: 'c1',
    taskNum: 15,
    original: '48247',
    goalText: 'Swap two digits of 48,247 to make the smallest possible number.',
    clue: 'Put the smallest digit (2) in the Ten Thousands place at the front.',
    answerExplanation: 'Swapping 4 and 2 once gives 28,447.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('48247', 'min'),
  },
  {
    id: 'c2',
    taskNum: 16,
    original: '48247',
    goalText: 'Swap two digits of 48,247 to make the largest possible number.',
    clue: 'Put the largest digit (8) in the Ten Thousands place at the front.',
    answerExplanation: 'Swapping 4 and 8 once gives 84,247.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('48247', 'max'),
  },
  {
    id: 'tth1',
    taskNum: 17,
    original: '63185',
    goalText: 'Swap two digits (only 1 time) of 63,185 to make the smallest possible number.',
    clue: 'Move the smallest digit (1) to the Ten Thousands place.',
    answerExplanation: 'Swapping 6 and 1 once gives 13,685.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('63185', 'min'),
  },
  {
    id: 'tth2',
    taskNum: 18,
    original: '35294',
    goalText: 'Swap two digits (only 1 time) of 35,294 to make the largest possible number.',
    clue: 'Move the largest digit (9) to the Ten Thousands place.',
    answerExplanation: 'Swapping 3 and 9 once gives 95,234.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('35294', 'max'),
  },
  {
    id: 'tth3',
    taskNum: 19,
    original: '20764',
    goalText: 'Swap two digits of 20,764 to make a number between 40,000 and 65,000.',
    clue: 'Swap 2 with 4 or 6 at the Ten Thousands place.',
    answerExplanation: 'Swapping 2 and 4 gives 40,762 (or 2 and 6 gives 60,724).',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num >= 40000 && num <= 65000;
    },
  },
  {
    id: 'tth4',
    taskNum: 20,
    original: '59138',
    goalText: 'Swap two digits (only 1 time) of 59,138 to make the smallest possible number.',
    clue: 'Move the smallest digit (1) into the Ten Thousands place.',
    answerExplanation: 'Swapping 5 and 1 once gives 19,538.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('59138', 'min'),
  },
];

const fmtNum = (str: string) => {
  const n = parseInt(str, 10);
  return isNaN(n) ? str : n.toLocaleString('en-IN');
};

const PLACE_LABELS_ALL = ['Ten Thousands', 'Thousands', 'Hundreds', 'Tens', 'Ones'];
const PLACE_CODES_ALL = ['10,000s', '1,000s', '100s', '10s', '1s'];
const getPlaceLabels = (len: number) => PLACE_LABELS_ALL.slice(5 - len);
const getPlaceCodes = (len: number) => PLACE_CODES_ALL.slice(5 - len);
const CARD_COLORS = [
  'bg-blue-50 border-blue-200 text-blue-900',
  'bg-emerald-50 border-emerald-200 text-emerald-900',
  'bg-amber-50 border-amber-200 text-amber-900',
  'bg-rose-50 border-rose-200 text-rose-900',
  'bg-purple-50 border-purple-200 text-purple-900',
];

interface ActiveDrag {
  sourceIndex: number;
  digit: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

export const Page10: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const activeChallenge = CHALLENGES[currentIndex];
  const [digits, setDigits] = useState<string[]>(activeChallenge.original.split(''));
  const [swapCount, setSwapCount] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>({});

  const cardRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => stopTimer();
  }, [setMascotVisible, stopTimer]);

  const selectChallenge = useCallback((idx: number) => {
    setCurrentIndex(idx);
    setDigits(CHALLENGES[idx].original.split(''));
    setSwapCount(0);
    setSelectedIndex(null);
    setActiveDrag(null);
    setHoverIndex(null);
    setShowClue(false);
    setShowAnswer(false);
  }, []);

  const isCurrentSolved = !!solvedMap[activeChallenge.id];
  const isLockedWrong = swapCount >= 1 && !isCurrentSolved;

  const handleResetTask = useCallback(() => {
    setDigits(activeChallenge.original.split(''));
    setSwapCount(0);
    setSelectedIndex(null);
    setActiveDrag(null);
    setHoverIndex(null);
    setSolvedMap((m) => {
      if (!m[activeChallenge.id]) return m;
      const copy = { ...m };
      delete copy[activeChallenge.id];
      return copy;
    });
  }, [activeChallenge]);

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setSolvedMap({});
      setCompletedSlides([]);
      selectChallenge(0);
    } else {
      handleResetTask();
    }
  };

  const performSwap = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (fromIdx === toIdx || solvedMap[activeChallenge.id] || swapCount >= 1) return;
      const nextDigits = [...digits];
      [nextDigits[fromIdx], nextDigits[toIdx]] = [nextDigits[toIdx], nextDigits[fromIdx]];
      setDigits(nextDigits);
      setSwapCount(1);
      setSelectedIndex(null);

      if (activeChallenge.validator(nextDigits)) {
        setSolvedMap((m) => ({ ...m, [activeChallenge.id]: true }));
        if (currentIndex === CHALLENGES.length - 1) {
          setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
          markCompleted('page-10');
        }
      }
    },
    [activeChallenge, solvedMap, swapCount, digits, currentIndex, markCompleted]
  );

  const findCardAtPoint = useCallback(
    (clientX: number, clientY: number, ignoreIdx: number): number | null => {
      let bestIdx: number | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < digits.length; i++) {
        if (i === ignoreIdx) continue;
        const el = cardRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const pad = 14;
        if (
          clientX >= rect.left - pad &&
          clientX <= rect.right + pad &&
          clientY >= rect.top - pad &&
          clientY <= rect.bottom + pad
        ) {
          const dist = Math.hypot(clientX - (rect.left + rect.width / 2), clientY - (rect.top + rect.height / 2));
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = i;
          }
        }
      }
      return bestIdx;
    },
    [digits.length]
  );

  const handleCardPointerDown = (e: React.PointerEvent<HTMLButtonElement>, idx: number) => {
    if (isCurrentSolved || isLockedWrong) return;
    e.preventDefault();
    setActiveDrag({
      sourceIndex: idx,
      digit: digits[idx],
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      hasMoved: false,
    });
    setHoverIndex(null);
  };

  useEffect(() => {
    if (!activeDrag) return;
    const handlePointerMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const hasMoved = activeDrag.hasMoved || dist > 6;
      setActiveDrag((prev) => (prev ? { ...prev, currentX: e.clientX, currentY: e.clientY, hasMoved } : null));
      if (hasMoved) setHoverIndex(findCardAtPoint(e.clientX, e.clientY, activeDrag.sourceIndex));
    };
    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const didDrag = activeDrag.hasMoved || dist > 6;
      if (didDrag) {
        const target = findCardAtPoint(e.clientX, e.clientY, activeDrag.sourceIndex);
        if (target !== null && target !== activeDrag.sourceIndex) {
          performSwap(activeDrag.sourceIndex, target);
        }
      } else {
        const tappedIdx = activeDrag.sourceIndex;
        if (selectedIndex === null) setSelectedIndex(tappedIdx);
        else if (selectedIndex === tappedIdx) setSelectedIndex(null);
        else performSwap(selectedIndex, tappedIdx);
      }
      setActiveDrag(null);
      setHoverIndex(null);
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [activeDrag, findCardAtPoint, performSwap, selectedIndex]);

  const effectiveShowAnswer = showAnswer || revealAnswers;
  const mascotMood: MascotMood = isCurrentSolved ? 'dance' : isLockedWrong ? 'sad' : 'curious';

  let statusText = 'Tap Start Game to try all 20 Digit Swap challenges (only 1 swap per task!).';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Game';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (currentIndex > 0) selectChallenge(currentIndex - 1);
      else setSlide(1);
    };
    if (isCurrentSolved) {
      statusTone = 'success';
      statusText = `Correct! Number is now ${fmtNum(digits.join(''))}.`;
      if (currentIndex < CHALLENGES.length - 1) {
        actionLabel = 'Next Step';
        onAction = () => selectChallenge(currentIndex + 1);
      } else {
        actionLabel = 'Next Page';
        onAction = () => {
          markCompleted('page-10');
          nextTopic();
        };
      }
    } else if (isLockedWrong) {
      statusTone = 'error';
      statusText = `You swapped 1 time to get ${fmtNum(digits.join(''))} — tap Try Again or Reset!`;
      actionLabel = 'Try Again';
      onAction = handleResetTask;
    } else {
      statusText = 'Drag any digit card onto another (or tap two cards) to swap them once.';
      actionLabel = currentIndex < CHALLENGES.length - 1 ? 'Next Step' : 'Next Page';
      onAction =
        currentIndex < CHALLENGES.length - 1
          ? () => selectChallenge(currentIndex + 1)
          : () => {
              markCompleted('page-10');
              nextTopic();
            };
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-10"
        subtitle={
          slide === 1
            ? 'Introduction'
            : `Task ${activeChallenge.taskNum} of ${CHALLENGES.length} · Swaps: ${swapCount}/1`
        }
        totalSlides={2}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={activeChallenge.clue}
        answerText={activeChallenge.answerExplanation}
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Let Us Do · Q5 (a)–(c) · Book p. 7"
          title="Digit Swap Challenges"
          description="Swap any two digits — just 1 time! — to make the largest, smallest, or target number across 2-digit to 5-digit challenges."
          mascotMood="wave"
          visual={
            <div className="p-4 rounded-2xl bg-white/95 border border-slate-200 flex items-center gap-2.5">
              {['1', '4', '7', '8'].map((d, i) => (
                <div
                  key={d}
                  className={`w-12 h-16 rounded-xl border-2 border-b-4 flex items-center justify-center text-2xl font-bold tabular-nums ${CARD_COLORS[i]}`}
                >
                  {d}
                </div>
              ))}
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-end gap-1 shrink-0">
            {CHALLENGES.map((ch, idx) => {
              const done = !!solvedMap[ch.id];
              const active = idx === currentIndex;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => selectChallenge(idx)}
                  title={`Task ${ch.taskNum}: ${ch.original}`}
                  className={`w-7 h-7 rounded-full text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : done
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-white/90 hover:bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {ch.taskNum}
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6 px-4">
            <QuestionHeader centered>{activeChallenge.goalText}</QuestionHeader>

            <div className="flex flex-wrap items-center justify-center gap-4">
              {digits.map((digit, idx) => {
                const isSelected = selectedIndex === idx;
                const isDraggingThis = activeDrag?.hasMoved && activeDrag.sourceIndex === idx;
                const isDropTarget =
                  activeDrag?.hasMoved && hoverIndex === idx && activeDrag.sourceIndex !== idx;
                const placeLabels = getPlaceLabels(digits.length);
                const placeCodes = getPlaceCodes(digits.length);
                const colorStyle = CARD_COLORS[idx % CARD_COLORS.length];

                return (
                  <div key={idx} className="flex flex-col items-center">
                    <span className="text-sm font-semibold text-slate-500 mb-1.5 tabular-nums">
                      {placeCodes[idx]}
                    </span>
                    <button
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      type="button"
                      disabled={isCurrentSolved || isLockedWrong}
                      onPointerDown={(e) => handleCardPointerDown(e, idx)}
                      style={{ touchAction: 'none' }}
                      className={`w-24 h-28 rounded-2xl border-2 border-b-4 flex items-center justify-center text-5xl font-bold tabular-nums transition-colors ${
                        isCurrentSolved
                          ? 'bg-emerald-50 border-emerald-500 border-b-emerald-600 text-emerald-900 cursor-default'
                          : isLockedWrong
                          ? 'bg-rose-50 border-rose-400 border-b-rose-500 text-rose-800 cursor-default'
                          : isDropTarget
                          ? 'bg-blue-100 border-dashed border-blue-600 text-blue-900'
                          : isSelected
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-900 cursor-grab'
                          : `${colorStyle} hover:border-blue-400 cursor-grab active:cursor-grabbing`
                      } ${isDraggingThis ? 'opacity-30' : 'opacity-100'}`}
                    >
                      {digit}
                    </button>
                    <span className="text-sm font-medium text-slate-600 mt-2">
                      {placeLabels[idx]}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="px-6 py-3 rounded-2xl bg-white/95 border border-slate-200 flex items-center gap-3">
              <span className="text-base font-semibold text-slate-500">Current Number:</span>
              <span className="text-3xl font-bold text-slate-900 tabular-nums">
                {fmtNum(digits.join(''))}
              </span>
            </div>
          </div>
        </>
      )}

      <BottomActionDock
        statusText={statusText}
        statusTone={statusTone}
        mascotMood={mascotMood}
        showMascot={slide > 1}
        actionLabel={actionLabel}
        onAction={onAction}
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
          className="pointer-events-none w-24 h-28 rounded-2xl border-2 border-blue-500 bg-white text-blue-950 font-bold text-5xl tabular-nums shadow-lg flex items-center justify-center"
        >
          {activeDrag.digit}
        </div>,
        document.body
      )}
    </LessonStage>
  );
};

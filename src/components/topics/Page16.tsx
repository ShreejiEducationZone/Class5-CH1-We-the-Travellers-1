import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Bike,
  Bus,
  Car,
  CheckCircle2,
  Delete,
  Plane,
  Ship,
  Users,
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

type OpSymbol = '+' | '−' | '×' | '÷';

interface VehicleStep {
  letter: string;
  name: string;
  pluralName: string;
  capacity: number;
  needed: number;
  options: string[];
  accentColor: string;
  badgeClass: string;
  renderIcon: (cls: string) => React.ReactNode;
}

const CYCLIST_OPTIONS = ['45 km', '75 km', '60 km', '55 km'] as const;
const CYCLIST_ANSWER = '60 km';

const TOTAL_OPTIONS = ['900', '890', '1,000', '910'] as const;
const TOTAL_ANSWER = '900';

const AutoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M5 16v-5a6 6 0 0 1 6-6h3l4 6v5H5Z" />
    <circle cx="8" cy="17.5" r="2" />
    <circle cx="16" cy="17.5" r="2" />
  </svg>
);

const VEHICLE_STEPS: VehicleStep[] = [
  {
    letter: 'a',
    name: 'Bicycle',
    pluralName: 'Bicycles',
    capacity: 2,
    needed: 450,
    options: ['460', '400', '500', '450'],
    accentColor: 'text-emerald-600',
    badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    renderIcon: (cls) => <Bike className={cls} />,
  },
  {
    letter: 'b',
    name: 'Autorickshaw',
    pluralName: 'Autorickshaws',
    capacity: 3,
    needed: 300,
    options: ['350', '300', '450', '250'],
    accentColor: 'text-amber-600',
    badgeClass: 'bg-amber-50 border-amber-200 text-amber-700',
    renderIcon: (cls) => <AutoIcon className={cls} />,
  },
  {
    letter: 'c',
    name: 'Car',
    pluralName: 'Cars',
    capacity: 4,
    needed: 225,
    options: ['225', '250', '200', '220'],
    accentColor: 'text-blue-600',
    badgeClass: 'bg-blue-50 border-blue-200 text-blue-700',
    renderIcon: (cls) => <Car className={cls} />,
  },
  {
    letter: 'd',
    name: 'Big car',
    pluralName: 'Big cars',
    capacity: 6,
    needed: 150,
    options: ['180', '120', '150', '140'],
    accentColor: 'text-indigo-600',
    badgeClass: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    renderIcon: (cls) => <Car className={cls} />,
  },
  {
    letter: 'e',
    name: 'Tempo traveller',
    pluralName: 'Tempo travellers',
    capacity: 10,
    needed: 90,
    options: ['100', '80', '110', '90'],
    accentColor: 'text-orange-600',
    badgeClass: 'bg-orange-50 border-orange-200 text-orange-700',
    renderIcon: (cls) => <Bus className={cls} />,
  },
  {
    letter: 'f',
    name: 'Boat',
    pluralName: 'Boats',
    capacity: 20,
    needed: 45,
    options: ['50', '45', '60', '40'],
    accentColor: 'text-cyan-600',
    badgeClass: 'bg-cyan-50 border-cyan-200 text-cyan-700',
    renderIcon: (cls) => <Ship className={cls} />,
  },
  {
    letter: 'g',
    name: 'Minibus',
    pluralName: 'Minibuses',
    capacity: 25,
    needed: 36,
    options: ['40', '32', '36', '45'],
    accentColor: 'text-teal-600',
    badgeClass: 'bg-teal-50 border-teal-200 text-teal-700',
    renderIcon: (cls) => <Bus className={cls} />,
  },
  {
    letter: 'h',
    name: 'Aeroplane',
    pluralName: 'Aeroplanes',
    capacity: 180,
    needed: 5,
    options: ['6', '8', '4', '5'],
    accentColor: 'text-sky-600',
    badgeClass: 'bg-sky-50 border-sky-200 text-sky-700',
    renderIcon: (cls) => <Plane className={cls} />,
  },
];

const TOTAL_STEPS = 2 + VEHICLE_STEPS.length; // 10 steps in Slide 2

const applyOp = (a: number, b: number, op: OpSymbol): number | 'Error' => {
  switch (op) {
    case '+':
      return a + b;
    case '−':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return b === 0 ? 'Error' : a / b;
  }
};

const formatCalcNum = (val: number): string => {
  const rounded = Math.round(val * 1e6) / 1e6;
  const str = String(rounded);
  return str.length > 11 ? rounded.toExponential(4) : str;
};

const TeddyCalculator: React.FC<{ resetKey: string }> = ({ resetKey }) => {
  const [display, setDisplay] = useState('0');
  const [storedVal, setStoredVal] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<OpSymbol | null>(null);
  const [freshEntry, setFreshEntry] = useState(true);
  const [exprLine, setExprLine] = useState('');

  useEffect(() => {
    setDisplay('0');
    setStoredVal(null);
    setPendingOp(null);
    setFreshEntry(true);
    setExprLine('');
  }, [resetKey]);

  const handleDigit = (d: string) => {
    if (display === 'Error' || freshEntry) {
      setDisplay(d);
      setFreshEntry(false);
    } else if (display.length < 10) {
      setDisplay((prev) => (prev === '0' ? d : prev + d));
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setStoredVal(null);
    setPendingOp(null);
    setFreshEntry(true);
    setExprLine('');
  };

  const handleBackspace = () => {
    if (freshEntry || display === 'Error') {
      setDisplay('0');
      setFreshEntry(true);
      return;
    }
    setDisplay((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  };

  const handleOperator = (op: OpSymbol) => {
    if (display === 'Error') return;
    const current = parseFloat(display);

    if (storedVal !== null && pendingOp !== null && !freshEntry) {
      const res = applyOp(storedVal, current, pendingOp);
      if (res === 'Error') {
        setDisplay('Error');
        setStoredVal(null);
        setPendingOp(null);
        setFreshEntry(true);
        setExprLine('');
        return;
      }
      setStoredVal(res);
      setDisplay(formatCalcNum(res));
      setExprLine(`${formatCalcNum(res)} ${op}`);
    } else {
      setStoredVal(current);
      setExprLine(`${formatCalcNum(current)} ${op}`);
    }

    setPendingOp(op);
    setFreshEntry(true);
  };

  const handleEquals = () => {
    if (display === 'Error' || storedVal === null || pendingOp === null) return;
    const current = parseFloat(display);
    const res = applyOp(storedVal, current, pendingOp);
    setExprLine(`${formatCalcNum(storedVal)} ${pendingOp} ${formatCalcNum(current)} =`);
    if (res === 'Error') {
      setDisplay('Error');
    } else {
      setDisplay(formatCalcNum(res));
    }
    setStoredVal(null);
    setPendingOp(null);
    setFreshEntry(true);
  };

  const numBtnClass =
    'h-10 rounded-xl bg-[#FFFDF8] hover:bg-amber-50 border border-amber-200 border-b-[3px] border-b-amber-300 text-slate-800 font-bold text-base tabular-nums transition-colors cursor-pointer flex items-center justify-center';
  const opBtnClass =
    'h-10 rounded-xl bg-amber-100 hover:bg-amber-200/80 border border-amber-300 border-b-[3px] border-b-amber-400 text-amber-950 font-bold text-base transition-colors cursor-pointer flex items-center justify-center';

  return (
    <div className="relative pt-7 select-none w-[280px] mx-auto shrink-0">
      <div className="absolute top-1 left-7 w-14 h-14 rounded-full bg-[#B4692E] border-2 border-[#8D4C1B] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full bg-[#FDE1B8]" />
      </div>
      <div className="absolute top-1 right-7 w-14 h-14 rounded-full bg-[#B4692E] border-2 border-[#8D4C1B] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full bg-[#FDE1B8]" />
      </div>

      <div className="relative z-10 rounded-[26px] bg-[#C87A3B] border-2 border-[#8D4C1B] p-3.5">
        <div className="flex flex-col items-center mb-2">
          <div className="flex items-center justify-center gap-10 mb-0.5">
            <div className="w-3 h-3 rounded-full bg-slate-900 relative">
              <div className="w-1 h-1 rounded-full bg-white absolute top-0.5 left-0.5" />
            </div>
            <div className="w-3 h-3 rounded-full bg-slate-900 relative">
              <div className="w-1 h-1 rounded-full bg-white absolute top-0.5 left-0.5" />
            </div>
          </div>

          <div className="w-14 h-8 rounded-full bg-[#FDE1B8] border border-[#B4692E]/40 flex flex-col items-center justify-center -mt-1">
            <div className="w-3.5 h-2 rounded-full bg-[#5C2E0E]" />
            <svg viewBox="0 0 24 10" className="w-4 h-2 mt-0.5">
              <path d="M 4 2 Q 12 9 20 2" fill="none" stroke="#5C2E0E" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFF8EB] border border-[#9E5620]/30 p-2.5">
          <div className="rounded-xl bg-[#ECFDF5] border-2 border-[#A7D7C5] px-3 py-1.5 mb-2.5 text-right">
            <div className="h-4 text-xs font-semibold text-emerald-700/80 tabular-nums truncate">
              {exprLine || 'Bear Calculator'}
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums leading-tight truncate">
              {display}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={handleClear}
              className="h-10 col-span-2 rounded-xl bg-rose-100 hover:bg-rose-200/80 border border-rose-300 border-b-[3px] border-b-rose-400 text-rose-800 font-bold text-sm transition-colors cursor-pointer"
            >
              AC
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              title="Backspace"
              className="h-10 rounded-xl bg-amber-100 hover:bg-amber-200/80 border border-amber-300 border-b-[3px] border-b-amber-400 text-amber-900 font-bold transition-colors cursor-pointer flex items-center justify-center"
            >
              <Delete size={16} />
            </button>
            <button type="button" onClick={() => handleOperator('÷')} className={opBtnClass}>
              ÷
            </button>

            <button type="button" onClick={() => handleDigit('7')} className={numBtnClass}>7</button>
            <button type="button" onClick={() => handleDigit('8')} className={numBtnClass}>8</button>
            <button type="button" onClick={() => handleDigit('9')} className={numBtnClass}>9</button>
            <button type="button" onClick={() => handleOperator('×')} className={opBtnClass}>×</button>

            <button type="button" onClick={() => handleDigit('4')} className={numBtnClass}>4</button>
            <button type="button" onClick={() => handleDigit('5')} className={numBtnClass}>5</button>
            <button type="button" onClick={() => handleDigit('6')} className={numBtnClass}>6</button>
            <button type="button" onClick={() => handleOperator('−')} className={opBtnClass}>−</button>

            <button type="button" onClick={() => handleDigit('1')} className={numBtnClass}>1</button>
            <button type="button" onClick={() => handleDigit('2')} className={numBtnClass}>2</button>
            <button type="button" onClick={() => handleDigit('3')} className={numBtnClass}>3</button>
            <button type="button" onClick={() => handleOperator('+')} className={opBtnClass}>+</button>

            <button type="button" onClick={() => handleDigit('0')} className={`${numBtnClass} col-span-2`}>0</button>
            <button
              type="button"
              onClick={handleEquals}
              className="h-10 col-span-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 border border-emerald-600 border-b-[3px] border-b-emerald-700 text-white font-bold text-lg transition-colors cursor-pointer flex items-center justify-center"
            >
              =
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Page16: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [stepIdx, setStepIdx] = useState(0); // 0 = Q1 cyclist, 1 = Q2 total, 2..9 = vehicles
  const [solvedSteps, setSolvedSteps] = useState<Record<number, boolean>>({});
  const [wrongOpt, setWrongOpt] = useState<string | null>(null);
  const wrongTimerRef = useRef<number | null>(null);

  const isCyclist = stepIdx === 0;
  const isTotal = stepIdx === 1;
  const vehicleIdx = stepIdx - 2;
  const currentVehicle = VEHICLE_STEPS[Math.max(0, vehicleIdx)];
  const isCurrentSolved = !!solvedSteps[stepIdx] || revealAnswers;
  const effectiveShowAnswer = showAnswer || revealAnswers;

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
    };
  }, [setMascotVisible, stopTimer]);

  const activeExpected = isCyclist
    ? CYCLIST_ANSWER
    : isTotal
    ? TOTAL_ANSWER
    : String(currentVehicle.needed);

  const activeOptions: readonly string[] = isCyclist
    ? CYCLIST_OPTIONS
    : isTotal
    ? TOTAL_OPTIONS
    : currentVehicle.options;

  const handleOptionPick = (opt: string) => {
    if (isCurrentSolved) return;
    if (opt === activeExpected) {
      setWrongOpt(null);
      setSolvedSteps((prev) => {
        const next = { ...prev, [stepIdx]: true };
        if (Object.keys(next).length === TOTAL_STEPS) {
          setCompletedSlides((cs) => (cs.includes(2) ? cs : [...cs, 2]));
          markCompleted('page-16');
        }
        return next;
      });
    } else {
      setWrongOpt(opt);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setWrongOpt(null), 1500);
    }
  };

  const selectStep = (idx: number) => {
    setStepIdx(idx);
    setWrongOpt(null);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    setWrongOpt(null);
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setSolvedSteps({});
      setCompletedSlides([]);
      setStepIdx(0);
    } else if (slide === 2) {
      setSolvedSteps((prev) => {
        const next = { ...prev };
        delete next[stepIdx];
        return next;
      });
    } else {
      setSlide(2);
    }
  };

  const solvedText = isCyclist
    ? 'Great! 15 km × 4 = 60 km.'
    : isTotal
    ? 'Spot on! 461 girls + 439 boys = 900 students!'
    : `900 ÷ ${currentVehicle.capacity} = ${currentVehicle.needed} ${currentVehicle.pluralName}!`;

  const clueText = isCyclist
    ? 'Multiply 15 km by 4 hours on the Bear Calculator.'
    : isTotal
    ? 'Add 461 girls and 439 boys on the Bear Calculator.'
    : `Divide 900 total students by ${currentVehicle.capacity} people per ${currentVehicle.name.toLowerCase()}.`;

  const answerText = isCyclist
    ? '15 × 4 = 60 km'
    : isTotal
    ? '461 + 439 = 900 students'
    : `900 ÷ ${currentVehicle.capacity} = ${currentVehicle.needed} ${currentVehicle.pluralName}`;

  const sezyMood: MascotMood =
    slide === 3 ? 'dance' : isCurrentSolved ? 'dance' : wrongOpt ? 'sad' : 'curious';

  let statusText = 'Tap Start Activity to solve Let Us Do Q1 and Q2 with the Bear Calculator.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Activity';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (stepIdx > 0) selectStep(stepIdx - 1);
      else setSlide(1);
    };
    if (wrongOpt) {
      statusTone = 'error';
      statusText = clueText;
    } else if (isCurrentSolved) {
      statusTone = 'success';
      statusText = solvedText;
    } else {
      statusText = 'Tap an answer card on the left or compute it with the Bear Calculator.';
    }

    if (stepIdx < TOTAL_STEPS - 1) {
      actionLabel = 'Next Step';
      onAction = () => selectStep(stepIdx + 1);
    } else {
      actionLabel = 'Next Slide';
      onAction = () => {
        setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
        setSlide(3);
        setShowClue(false);
        setShowAnswer(false);
      };
    }
  } else if (slide === 3) {
    onPrevious = () => setSlide(2);
    statusTone = 'success';
    statusText = 'School trip vehicle planning complete for all 900 students!';
    actionLabel = 'Next Page';
    onAction = () => {
      markCompleted('page-16');
      nextTopic();
    };
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-16"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? isCyclist
              ? 'Q1 · Cyclist Distance'
              : isTotal
              ? 'Q2 · Total Students'
              : `Q2 (${currentVehicle.letter}) · ${currentVehicle.name}`
            : 'School Trip Summary'
        }
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={slide === 2 ? clueText : 'Divide 900 students by each vehicle’s seating capacity.'}
        answerText={
          slide === 2
            ? answerText
            : 'Q1: 60 km | Q2 Total: 900 students -> Bicycle 450, Auto 300, Car 225, Big car 150, Tempo 90, Boat 45, Minibus 36, Aeroplane 5'
        }
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Let Us Do · Q1 & Q2 · Book p. 10"
          title="Speed, Distance & School Trip"
          description="Find how far a cyclist rides in 4 hours at 15 km/h, then plan vehicles for a school trip of 461 girls and 439 boys!"
          mascotMood="wave"
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader className="flex-1 min-w-0">
              {isCyclist && (
                <>
                  1. A cyclist can cover <span className="text-blue-600 tabular-nums">15 km</span> in one hour. How much distance will she cover in{' '}
                  <span className="text-emerald-600 tabular-nums">4 hours</span>, if she maintains the same speed?
                </>
              )}
              {isTotal && (
                <>
                  2. A school has <span className="text-blue-600 tabular-nums">461 girls</span> and{' '}
                  <span className="text-indigo-600 tabular-nums">439 boys</span>. How many total students are going on the trip?
                </>
              )}
              {!isCyclist && !isTotal && (
                <>
                  2. ({currentVehicle.letter}) All <span className="text-blue-600 tabular-nums">900 students</span> travel by{' '}
                  <span className={currentVehicle.accentColor}>{currentVehicle.name}</span> ({currentVehicle.capacity} per vehicle). How many{' '}
                  {currentVehicle.pluralName.toLowerCase()} are needed?
                </>
              )}
            </QuestionHeader>
            <StepDots
              total={TOTAL_STEPS}
              current={stepIdx}
              completed={Array.from({ length: TOTAL_STEPS }, (_, i) => (solvedSteps[i] ? i : -1)).filter((i) => i >= 0)}
              onSelect={selectStep}
            />
          </div>

          <div className="flex-1 min-h-0 grid grid-cols-[1.35fr_auto] gap-8 items-center">
            <div className="flex flex-col justify-center gap-4">
              <div className="flex items-center gap-2">
                {isCyclist && (
                  <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-sm font-semibold">
                    <Bike size={15} />
                    <span>Q1 · Speed &amp; Distance</span>
                  </span>
                )}
                {isTotal && (
                  <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-sm font-semibold">
                    <Users size={15} />
                    <span>Q2 · Total Students</span>
                  </span>
                )}
                {!isCyclist && !isTotal && (
                  <>
                    <span className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full border text-sm font-semibold ${currentVehicle.badgeClass}`}>
                      {currentVehicle.renderIcon('w-4 h-4')}
                      <span>
                        Q2 ({currentVehicle.letter}) · {currentVehicle.name} ({currentVehicle.capacity} people)
                      </span>
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-sm font-semibold tabular-nums">
                      Total: 900 students
                    </span>
                  </>
                )}
              </div>

              <div className="w-full max-w-lg grid grid-cols-2 gap-3">
                {activeOptions.map((opt) => {
                  const isCorrect = opt === activeExpected;
                  const isWrong = wrongOpt === opt;

                  return (
                    <motion.button
                      key={opt}
                      type="button"
                      disabled={isCurrentSolved}
                      onClick={() => handleOptionPick(opt)}
                      animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                      transition={{ duration: 0.28 }}
                      className={`px-5 py-4 rounded-2xl border-2 text-2xl font-bold tabular-nums transition-colors ${
                        isCurrentSolved && isCorrect
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                          : isWrong
                          ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                          : isCurrentSolved
                          ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                          : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                      }`}
                    >
                      {opt}
                    </motion.button>
                  );
                })}
              </div>

              {isCurrentSolved && (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-base font-semibold tabular-nums max-w-lg">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                  <span>{solvedText}</span>
                </div>
              )}
            </div>

            <TeddyCalculator resetKey={`p16-${stepIdx}`} />
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            Vehicles Needed for 900 Students (461 Girls + 439 Boys)
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-3xl grid grid-cols-2 gap-3">
              {VEHICLE_STEPS.map((v) => (
                <div
                  key={v.letter}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg border ${v.badgeClass}`}>
                      {v.renderIcon('w-4 h-4')}
                    </div>
                    <div>
                      <div className="text-base font-bold text-slate-900">
                        ({v.letter}) {v.name}
                      </div>
                      <div className="text-sm text-slate-600 tabular-nums">
                        {v.capacity} people per vehicle
                      </div>
                    </div>
                  </div>
                  <span className="text-xl font-bold text-emerald-700 tabular-nums">
                    {v.needed}
                  </span>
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

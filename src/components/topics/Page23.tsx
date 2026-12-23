import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Banknote, CheckCircle2, Layers, RotateCcw, XCircle } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  StepDots,
  BottomActionDock,
} from '../ui/LessonLayout';

interface Q7Item {
  letter: string;
  num: number;
  parts: number[];
  tray: number[];
}

const Q7_ITEMS: Q7Item[] = [
  { letter: 'b', num: 8062, parts: [8000, 60, 2], tray: [800, 60, 8000, 2, 600, 20] },
  { letter: 'c', num: 9980, parts: [9000, 900, 80], tray: [9000, 80, 90, 900, 8, 90000] },
  { letter: 'd', num: 10304, parts: [10000, 300, 4], tray: [1000, 300, 10000, 30, 4, 40] },
  { letter: 'e', num: 23004, parts: [20000, 3000, 4], tray: [3000, 20000, 4, 2000, 300, 40] },
  { letter: 'f', num: 70405, parts: [70000, 400, 5], tray: [400, 7000, 5, 70000, 40, 50] },
  { letter: 'g', num: 47, parts: [40, 7], tray: [400, 40, 70, 7, 4, 470] },
  { letter: 'h', num: 309, parts: [300, 9], tray: [30, 300, 90, 9, 3000, 900] },
  { letter: 'i', num: 650, parts: [600, 50], tray: [60, 500, 600, 5, 50, 6000] },
  { letter: 'j', num: 842, parts: [800, 40, 2], tray: [80, 400, 2, 800, 20, 40] },
  { letter: 'k', num: 1050, parts: [1000, 50], tray: [100, 500, 1000, 5, 50, 10000] },
  { letter: 'l', num: 4009, parts: [4000, 9], tray: [400, 90, 4000, 9, 40, 900] },
  { letter: 'm', num: 6320, parts: [6000, 300, 20], tray: [600, 30, 6000, 2, 300, 20] },
  { letter: 'n', num: 15240, parts: [10000, 5000, 200, 40], tray: [1000, 5000, 20, 10000, 200, 40] },
  { letter: 'o', num: 30502, parts: [30000, 500, 2], tray: [3000, 500, 20, 30000, 50, 2] },
  { letter: 'p', num: 40809, parts: [40000, 800, 9], tray: [4000, 80, 9, 40000, 800, 90] },
  { letter: 'q', num: 48205, parts: [40000, 8000, 200, 5], tray: [4000, 8000, 20, 40000, 200, 5] },
  { letter: 'r', num: 52070, parts: [50000, 2000, 70], tray: [5000, 200, 70, 50000, 2000, 700] },
  { letter: 's', num: 64518, parts: [60000, 4000, 500, 10, 8], tray: [6000, 60000, 4000, 500, 10, 8] },
  { letter: 't', num: 81006, parts: [80000, 1000, 6], tray: [8000, 100, 60, 80000, 1000, 6] },
  { letter: 'u', num: 90340, parts: [90000, 300, 40], tray: [9000, 30, 400, 90000, 300, 40] },
];

interface Q8Blank {
  expected: number;
  unitLabel: string;
  multiplier: number;
  options: number[];
}

interface Q8Segment {
  text?: string;
  blankIndex?: number;
}

interface Q8Item {
  letter: string;
  total: number;
  fixedSum: number;
  blanks: Q8Blank[];
  segments: Q8Segment[];
  clue: string;
  explanation: string;
}

const Q8_ITEMS: Q8Item[] = [
  {
    letter: 'b',
    total: 68,
    fixedSum: 18,
    blanks: [{ expected: 5, unitLabel: 'Tens', multiplier: 10, options: [4, 5, 6, 7] }],
    segments: [{ blankIndex: 0 }, { text: 'Tens + 18\u00A0Ones' }],
    clue: 'Subtract 18 from 68: 68 − 18 = 50. How many Tens make 50?',
    explanation: '5 Tens (50) + 18 Ones = 68!',
  },
  {
    letter: 'c',
    total: 607,
    fixedSum: 400,
    blanks: [{ expected: 207, unitLabel: 'Ones', multiplier: 1, options: [7, 107, 207, 607] }],
    segments: [{ text: '4\u00A0Hundreds +' }, { blankIndex: 0 }, { text: 'Ones' }],
    clue: '4 Hundreds = 400. What is left from 607? (607 − 400)',
    explanation: '400 + 207 Ones = 607!',
  },
  {
    letter: 'd',
    total: 5621,
    fixedSum: 4020,
    blanks: [
      { expected: 16, unitLabel: 'Hundreds', multiplier: 100, options: [6, 16, 15, 26] },
      { expected: 1, unitLabel: 'Ones', multiplier: 1, options: [1, 10, 21, 5] },
    ],
    segments: [
      { text: '4\u00A0Thousand +' },
      { blankIndex: 0 },
      { text: 'Hundreds + 2\u00A0Tens +' },
      { blankIndex: 1 },
      { text: 'Ones' },
    ],
    clue: '5 Thousand = 4 Thousand + 10 Hundreds. Add the remaining 6 Hundreds -> 16 Hundreds.',
    explanation: '4,000 + 1,600 + 20 + 1 = 5,621!',
  },
  {
    letter: 'e',
    total: 7069,
    fixedSum: 2000,
    blanks: [
      { expected: 5, unitLabel: 'Thousand', multiplier: 1000, options: [4, 5, 6, 7] },
      { expected: 69, unitLabel: 'Ones', multiplier: 1, options: [9, 60, 69, 169] },
    ],
    segments: [
      { blankIndex: 0 },
      { text: 'Thousand + 20\u00A0Hundreds +' },
      { blankIndex: 1 },
      { text: 'Ones' },
    ],
    clue: '20 Hundreds = 2,000. So 7,069 − 2,000 leaves 5,069 = 5 Thousand + 69 Ones.',
    explanation: '5,000 + 2,000 + 69 = 7,069!',
  },
  {
    letter: 'f',
    total: 37608,
    fixedSum: 17008,
    blanks: [
      { expected: 2, unitLabel: 'Ten Thousand', multiplier: 10000, options: [1, 2, 3, 4] },
      { expected: 6, unitLabel: 'Hundreds', multiplier: 100, options: [0, 6, 16, 60] },
    ],
    segments: [
      { blankIndex: 0 },
      { text: 'Ten\u00A0Thousand + 17\u00A0Thousand +' },
      { blankIndex: 1 },
      { text: 'Hundreds + 8\u00A0Ones' },
    ],
    clue: '37,608 − 17,000 = 20,608, so we need 2 Ten Thousand and 6 Hundreds.',
    explanation: '20,000 + 17,000 + 600 + 8 = 37,608!',
  },
  {
    letter: 'g',
    total: 43001,
    fixedSum: 30001,
    blanks: [
      { expected: 13, unitLabel: 'Thousand', multiplier: 1000, options: [3, 10, 13, 43] },
      { expected: 0, unitLabel: 'Hundreds', multiplier: 100, options: [0, 1, 10, 30] },
    ],
    segments: [
      { text: '3\u00A0Ten\u00A0Thousand +' },
      { blankIndex: 0 },
      { text: 'Thousand +' },
      { blankIndex: 1 },
      { text: 'Hundreds + 1\u00A0Ones' },
    ],
    clue: '3 Ten Thousand = 30,000. Remaining 13,000 = 13 Thousand + 0 Hundreds.',
    explanation: '30,000 + 13,000 + 0 + 1 = 43,001!',
  },
];

interface Q9Item {
  letter: string;
  amount: number;
  isCurrency: boolean;
  unitLabel: string;
  question: string;
  options: string[];
  correct: string;
  clue: string;
  note: string;
}

const Q9_ITEMS: Q9Item[] = [
  {
    letter: 'b',
    amount: 7934,
    isCurrency: true,
    unitLabel: '₹100 notes',
    question: 'How many notes of ₹100 are there in ₹7,934?',
    options: ['7', '79', '793', '9'],
    correct: '79',
    clue: '₹7,000 has 70 notes of ₹100, and ₹900 has 9 notes -> 70 + 9.',
    note: '79 × ₹100 = ₹7,900 (plus ₹34 remaining).',
  },
  {
    letter: 'c',
    amount: 7934,
    isCurrency: false,
    unitLabel: 'Thousands',
    question: 'How many thousands are there in 7,934?',
    options: ['7', '79', '9', '70'],
    correct: '7',
    clue: 'Look at the Thousands digit of 7,934.',
    note: '7 thousands = 7,000.',
  },
  {
    letter: 'd',
    amount: 7934,
    isCurrency: true,
    unitLabel: '₹500 notes',
    question: 'How many ₹500 notes are there in ₹7,934?',
    options: ['14', '15', '16', '7'],
    correct: '15',
    clue: 'Each 1,000 has two ₹500 notes: 7 thousands -> 14 notes, plus 1 more from ₹934.',
    note: '14 + 1 = 15 notes (15 × ₹500 = ₹7,500)!',
  },
  {
    letter: 'e',
    amount: 65342,
    isCurrency: true,
    unitLabel: '₹10 notes',
    question: 'How many notes of ₹10 are there in ₹65,342?',
    options: ['653', '6,534', '65,342', '65'],
    correct: '6,534',
    clue: 'Every digit before the Ones place (2) makes complete groups of 10.',
    note: '6,534 × ₹10 = ₹65,340 (plus ₹2 remaining).',
  },
  {
    letter: 'f',
    amount: 65342,
    isCurrency: true,
    unitLabel: '₹100 notes',
    question: 'How many notes of ₹100 are there in ₹65,342?',
    options: ['65', '6,534', '653', '342'],
    correct: '653',
    clue: 'Look at all digits from Hundreds to the left: 65,300 ÷ 100.',
    note: '653 × ₹100 = ₹65,300 (plus ₹42 remaining).',
  },
  {
    letter: 'g',
    amount: 65342,
    isCurrency: false,
    unitLabel: 'Thousands',
    question: 'How many thousands are there in 65,342?',
    options: ['6', '65', '5', '653'],
    correct: '65',
    clue: '60,000 is 60 thousands, plus 5 thousands = 65 thousands.',
    note: '65 thousands = 65,000.',
  },
  {
    letter: 'h',
    amount: 65342,
    isCurrency: true,
    unitLabel: '₹500 notes',
    question: 'How many ₹500 notes are there in ₹65,342?',
    options: ['65', '130', '131', '120'],
    correct: '130',
    clue: '65 thousands × 2 notes per thousand = 130 (remaining ₹342 is less than ₹500).',
    note: '130 × ₹500 = ₹65,000 (₹342 remaining < ₹500)!',
  },
];

const fmt = (n: number) => n.toLocaleString('en-IN');

export const Page23: React.FC = () => {
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1); // 1: Intro, 2: Q7, 3: Q8, 4: Q9
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  // Q7 state
  const [q7Idx, setQ7Idx] = useState<number>(0);
  const [q7Slots, setQ7Slots] = useState<Array<number | null>>(() =>
    Array(Q7_ITEMS[0].parts.length).fill(null)
  );
  const [q7Checked, setQ7Checked] = useState<boolean>(false);
  const [q7SolvedMap, setQ7SolvedMap] = useState<Record<string, boolean>>({});

  // Q8 state
  const [q8Idx, setQ8Idx] = useState<number>(0);
  const [q8Values, setQ8Values] = useState<Record<number, number>>({});
  const [q8ActiveBlank, setQ8ActiveBlank] = useState<number>(0);
  const [q8WrongOpt, setQ8WrongOpt] = useState<number | null>(null);
  const [q8Completed, setQ8Completed] = useState<number[]>([]);

  // Q9 state
  const [q9Idx, setQ9Idx] = useState<number>(0);
  const [q9Solved, setQ9Solved] = useState<boolean>(false);
  const [q9WrongOpt, setQ9WrongOpt] = useState<string | null>(null);
  const [q9Completed, setQ9Completed] = useState<number[]>([]);

  const wrongTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setShowClue(false);
    setShowAnswer(false);
  }, [slide, q7Idx, q8Idx, q9Idx]);

  const currentQ7 = Q7_ITEMS[q7Idx];
  const currentQ8 = Q8_ITEMS[q8Idx];
  const currentQ9 = Q9_ITEMS[q9Idx];

  const q7AllFilled =
    q7Slots.length === currentQ7.parts.length && q7Slots.every((v) => v !== null);
  const q7UserSum = q7Slots.reduce<number>((acc, v) => acc + (v ?? 0), 0);
  const q7IsExact =
    q7AllFilled && q7Slots.every((v, idx) => v === currentQ7.parts[idx]);
  const q7Solved = q7Checked && q7IsExact;
  const q8Solved = currentQ8.blanks.every((b, idx) => q8Values[idx] === b.expected);

  const selectQ7Index = (nextIdx: number) => {
    setQ7Idx(nextIdx);
    setQ7Slots(Array(Q7_ITEMS[nextIdx].parts.length).fill(null));
    setQ7Checked(false);
  };

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setQ7Slots([...currentQ7.parts]);
      setQ7Checked(true);
      setQ7SolvedMap((prev) => ({ ...prev, [currentQ7.letter]: true }));
    } else if (slide === 3) {
      const next: Record<number, number> = {};
      currentQ8.blanks.forEach((b, i) => {
        next[i] = b.expected;
      });
      setQ8Values(next);
      setQ8Completed((prev) => (prev.includes(q8Idx) ? prev : [...prev, q8Idx]));
    } else if (slide === 4) {
      setQ9Solved(true);
      setQ9WrongOpt(null);
      setQ9Completed((prev) => (prev.includes(q9Idx) ? prev : [...prev, q9Idx]));
    }
  }, [revealAnswers, slide, currentQ7, currentQ8, q8Idx, q9Idx]);

  const handleQ7Pick = (val: number) => {
    if (q7Solved || q7Slots.includes(val)) return;
    const emptyIdx = q7Slots.findIndex((v) => v === null);
    if (emptyIdx === -1) return;
    setQ7Slots((prev) => {
      const next = [...prev];
      next[emptyIdx] = val;
      return next;
    });
    setQ7Checked(false);
  };

  const handleQ7RemoveSlot = (slotIdx: number) => {
    if (q7Solved || q7Slots[slotIdx] === null) return;
    setQ7Slots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
    setQ7Checked(false);
  };

  const handleQ7Check = () => {
    if (!q7AllFilled) return;
    setQ7Checked(true);
    if (q7IsExact) {
      setQ7SolvedMap((prev) => ({ ...prev, [currentQ7.letter]: true }));
    }
  };

  const handleQ7TryAgain = () => {
    setQ7Slots(Array(currentQ7.parts.length).fill(null));
    setQ7Checked(false);
  };

  const handleQ8OptionPick = (opt: number) => {
    if (q8Solved) return;
    const blank = currentQ8.blanks[q8ActiveBlank];
    if (!blank) return;

    if (opt === blank.expected) {
      const nextVals = { ...q8Values, [q8ActiveBlank]: opt };
      setQ8Values(nextVals);
      setQ8WrongOpt(null);
      const nextUnfilled = currentQ8.blanks.findIndex((b, idx) => nextVals[idx] !== b.expected);
      if (nextUnfilled !== -1) {
        setQ8ActiveBlank(nextUnfilled);
      } else {
        setQ8Completed((prev) => (prev.includes(q8Idx) ? prev : [...prev, q8Idx]));
      }
    } else {
      setQ8WrongOpt(opt);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setQ8WrongOpt(null), 1000);
    }
  };

  const selectQ8 = (idx: number) => {
    setQ8Idx(idx);
    setQ8Values({});
    setQ8ActiveBlank(0);
    setQ8WrongOpt(null);
  };

  const handleQ9Pick = (opt: string) => {
    if (q9Solved) return;
    if (opt === currentQ9.correct) {
      setQ9Solved(true);
      setQ9WrongOpt(null);
      setQ9Completed((prev) => (prev.includes(q9Idx) ? prev : [...prev, q9Idx]));
      if (q9Idx === Q9_ITEMS.length - 1) {
        markCompleted('page-23');
      }
    } else {
      setQ9WrongOpt(opt);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setQ9WrongOpt(null), 1000);
    }
  };

  const selectQ9 = (idx: number) => {
    setQ9Idx(idx);
    setQ9Solved(false);
    setQ9WrongOpt(null);
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setQ7Idx(0);
      setQ7Slots(Array(Q7_ITEMS[0].parts.length).fill(null));
      setQ7Checked(false);
      setQ7SolvedMap({});
      selectQ8(0);
      setQ8Completed([]);
      selectQ9(0);
      setQ9Completed([]);
    } else if (slide === 2) {
      handleQ7TryAgain();
    } else if (slide === 3) {
      setQ8Values({});
      setQ8ActiveBlank(0);
      setQ8WrongOpt(null);
    } else {
      setQ9Solved(false);
      setQ9WrongOpt(null);
    }
  };

  const q8CurrentSum =
    currentQ8.fixedSum +
    currentQ8.blanks.reduce((acc, b, idx) => acc + (q8Values[idx] ?? 0) * b.multiplier, 0);

  const completedSlides: number[] = [];
  if (slide > 1) completedSlides.push(1);
  if (Object.keys(q7SolvedMap).length > 0) completedSlides.push(2);
  if (q8Completed.length === Q8_ITEMS.length) completedSlides.push(3);
  if (q9Completed.length === Q9_ITEMS.length) completedSlides.push(4);

  const clueText =
    slide === 2
      ? `Break ${fmt(currentQ7.num)} into Ten-Thousands, Thousands, Hundreds, Tens, and Ones (skip zeros).`
      : slide === 3
      ? currentQ8.clue
      : currentQ9.clue;

  const answerText =
    slide === 2
      ? `${fmt(currentQ7.num)} = ${currentQ7.parts.map(fmt).join(' + ')}`
      : slide === 3
      ? currentQ8.explanation
      : `${currentQ9.correct} — ${currentQ9.note}`;

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-23"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? `Q7 (${currentQ7.letter}) · ${q7Idx + 1}/${Q7_ITEMS.length}`
            : slide === 3
            ? `Q8 (${currentQ8.letter}) · ${q8Idx + 1}/${Q8_ITEMS.length}`
            : `Q9 (${currentQ9.letter}) · ${q9Idx + 1}/${Q9_ITEMS.length}`
        }
        totalSlides={4}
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
          badgeText="Let Us Do · Q7–Q9"
          title="Expanded Form, Regrouping & Rupee Notes"
          description="Break large numbers into place-value blocks, regroup thousands into hundreds or tens into ones, and count how many ₹10, ₹100, and ₹500 notes make a total."
          mascotMood="curious"
          visual={
            <div className="rounded-3xl bg-white/85 border border-slate-200/90 p-5 shadow-xs space-y-3 w-76 tabular-nums">
              <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
                <Layers size={16} />
                <span>23,004 = 20,000 + 3,000 + 4</span>
              </div>
              <div className="h-px bg-slate-200/80" />
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <Banknote size={16} />
                <span>₹7,934 = 79 × ₹100 + ₹34</span>
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-end gap-2 shrink-0">
            <div className="flex flex-wrap items-center justify-end gap-1">
              {Q7_ITEMS.map((item, idx) => {
                const done = !!q7SolvedMap[item.letter];
                const active = idx === q7Idx;
                return (
                  <button
                    key={item.letter}
                    type="button"
                    onClick={() => selectQ7Index(idx)}
                    title={`Q7 (${item.letter}): ${fmt(item.num)}`}
                    className={`w-7 h-7 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer border ${
                      active
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : done
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4 px-4">
            <QuestionHeader centered>
              Q7 ({currentQ7.letter}). Write{' '}
              <span className="text-blue-600 tabular-nums whitespace-nowrap">
                {fmt(currentQ7.num)}
              </span>{' '}
              in expanded form.
            </QuestionHeader>

            <div className="px-4 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold tabular-nums">
              Example (a): 783 = 700 + 80 + 3
            </div>

            {/* Expanded Form Equation Card */}
            <div className="w-full max-w-3xl rounded-3xl bg-white/95 border border-slate-200 shadow-xs p-5 flex flex-wrap items-center justify-center gap-2.5">
              <span className="text-2xl font-bold text-slate-900 tabular-nums mr-1 whitespace-nowrap">
                {fmt(currentQ7.num)} =
              </span>

              {currentQ7.parts.map((part, idx) => {
                const placedVal = q7Slots[idx] ?? null;
                const isFilled = placedVal !== null;
                const firstEmpty = q7Slots.findIndex((v) => v === null);
                const isActive = !isFilled && idx === firstEmpty;
                const isRightSlot = q7Checked && placedVal === part;
                const isWrongSlot = q7Checked && placedVal !== null && placedVal !== part;

                return (
                  <React.Fragment key={idx}>
                    <button
                      type="button"
                      disabled={!isFilled || q7Solved}
                      onClick={() => handleQ7RemoveSlot(idx)}
                      title={isFilled && !q7Solved ? 'Tap to remove block' : undefined}
                      className={`min-w-[96px] h-12 px-3 rounded-xl border-2 text-lg font-bold tabular-nums flex items-center justify-center transition-colors whitespace-nowrap ${
                        isRightSlot
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                          : isWrongSlot
                          ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer hover:bg-rose-100'
                          : isFilled
                          ? 'bg-blue-50 border-blue-400 text-blue-900 cursor-pointer hover:bg-blue-100'
                          : isActive
                          ? 'bg-blue-50/70 border-blue-400 border-dashed text-blue-600 cursor-default'
                          : 'bg-slate-50 border-slate-200 text-slate-300 cursor-default'
                      }`}
                    >
                      {isFilled ? fmt(placedVal) : '?'}
                    </button>
                    {idx < currentQ7.parts.length - 1 && (
                      <span className="text-xl font-bold text-slate-400">+</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Tray */}
            {!q7Solved && (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {currentQ7.tray.map((num) => {
                  const alreadyPicked = q7Slots.includes(num);
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={alreadyPicked || q7AllFilled}
                      onClick={() => handleQ7Pick(num)}
                      className={`px-4 py-2.5 rounded-xl border-2 text-lg font-bold tabular-nums transition-colors whitespace-nowrap ${
                        alreadyPicked
                          ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-default'
                          : q7AllFilled
                          ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                      }`}
                    >
                      {fmt(num)}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Check / Comparison Area */}
            {q7Solved ? (
              <div className="w-full max-w-2xl rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-base font-semibold text-emerald-900 tabular-nums flex flex-wrap items-center justify-center gap-3">
                <div className="inline-flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                  <span>
                    {q7Slots.map((v) => fmt(v!)).join(' + ')} = {fmt(q7UserSum)}
                  </span>
                </div>
                <span className="text-emerald-300">|</span>
                <span className="text-emerald-700">Expected: {fmt(currentQ7.num)} (Exact Match)</span>
              </div>
            ) : q7Checked && !q7IsExact ? (
              <div className="w-full max-w-2xl rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex flex-col items-center gap-2.5">
                <div className="grid grid-cols-2 gap-3 w-full text-base tabular-nums">
                  <div className="rounded-xl bg-white border border-rose-200 px-3 py-2 text-center">
                    <div className="text-sm font-medium text-rose-600">Your Number</div>
                    <div className="font-bold text-rose-800">
                      {q7Slots.map((v) => fmt(v!)).join(' + ')} = {fmt(q7UserSum)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-emerald-200 px-3 py-2 text-center">
                    <div className="text-sm font-medium text-emerald-600">Expected Number</div>
                    <div className="font-bold text-emerald-800">{fmt(currentQ7.num)}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleQ7TryAgain}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  <RotateCcw size={14} />
                  <span>Try Again</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {q7Slots.some((v) => v !== null) && (
                  <button
                    type="button"
                    onClick={handleQ7TryAgain}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    <span>Clear</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!q7AllFilled}
                  onClick={handleQ7Check}
                  className="inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <CheckCircle2 size={15} />
                  <span>Check Answer</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {slide === 3 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-5 px-4">
          <QuestionHeader centered>
            Q8 ({currentQ8.letter}). Fill in the blanks for{' '}
            <span className="text-indigo-600 tabular-nums">{fmt(currentQ8.total)}</span>.
          </QuestionHeader>

          <div className="px-4 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold tabular-nums">
            Example (a): 983 = 90 Tens + 83 Ones (900 + 83)
          </div>

          <div className="w-full max-w-3xl rounded-3xl bg-white/95 border border-slate-200 shadow-xs p-6">
            <div className="flex items-center justify-between text-sm font-semibold text-slate-600 mb-3">
              <span>Tap the highlighted ? box</span>
              <span className="tabular-nums text-indigo-600">
                Live Sum: {fmt(q8CurrentSum)} / {fmt(currentQ8.total)}
              </span>
            </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-xl font-bold text-slate-900">
                <span className="text-blue-600 tabular-nums">{fmt(currentQ8.total)} =</span>
                {currentQ8.segments.map((seg, i) =>
                  seg.text ? (
                    <span key={i} className="tabular-nums">
                      {seg.text}
                    </span>
                  ) : (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setQ8ActiveBlank(seg.blankIndex!)}
                      className={`min-w-[68px] h-11 px-3 rounded-xl border-2 font-bold tabular-nums transition-colors cursor-pointer ${
                        q8Values[seg.blankIndex!] !== undefined
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : q8ActiveBlank === seg.blankIndex!
                          ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-200 text-amber-700'
                          : 'bg-slate-50 border-dashed border-slate-300 text-slate-400'
                      }`}
                    >
                      {q8Values[seg.blankIndex!] !== undefined ? q8Values[seg.blankIndex!] : '?'}
                    </button>
                  )
                )}
              </div>
            </div>

            {!q8Solved ? (
              <div className="flex flex-col items-center gap-2.5">
                <p className="text-sm font-semibold text-slate-600">
                  Pick value for {currentQ8.blanks[q8ActiveBlank]?.unitLabel}:
                </p>
                <div className="grid grid-cols-4 gap-3">
                  {currentQ8.blanks[q8ActiveBlank]?.options.map((opt) => {
                    const isWrong = q8WrongOpt === opt;
                    return (
                      <motion.button
                        key={opt}
                        type="button"
                        onClick={() => handleQ8OptionPick(opt)}
                        animate={isWrong ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                        className={`min-w-[82px] py-3 px-4 rounded-xl border-2 text-xl font-bold tabular-nums transition-colors cursor-pointer ${
                          isWrong
                            ? 'bg-rose-50 border-rose-400 text-rose-700'
                            : 'bg-white hover:bg-indigo-50 border-slate-200 hover:border-indigo-400 text-slate-900'
                        }`}
                      >
                        {opt}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-base font-semibold tabular-nums">
                <CheckCircle2 size={18} className="text-emerald-600" />
                <span>{currentQ8.explanation}</span>
              </div>
            )}

            <StepDots
              total={Q8_ITEMS.length}
              current={q8Idx}
              completed={q8Completed}
              onSelect={selectQ8}
            />
        </div>
      )}

      {slide === 4 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-5 px-4">
          <QuestionHeader centered>
            Q9 ({currentQ9.letter}). {currentQ9.question}
          </QuestionHeader>

          <div className="px-4 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold tabular-nums">
            Example (a): ₹10 notes in ₹7,934 = 793 (since 793 × ₹10 = ₹7,930)
          </div>

          <div className="w-full max-w-lg grid grid-cols-2 gap-3.5">
            {currentQ9.options.map((opt) => {
              const isCorrect = opt === currentQ9.correct;
              const isWrong = q9WrongOpt === opt;

              return (
                <motion.button
                  key={opt}
                  type="button"
                  disabled={q9Solved}
                  onClick={() => handleQ9Pick(opt)}
                  animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                  className={`px-5 py-4 rounded-2xl border-2 text-2xl font-bold tabular-nums transition-colors ${
                    q9Solved && isCorrect
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                      : isWrong
                      ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                      : q9Solved
                      ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                      : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-emerald-400 text-slate-900 cursor-pointer'
                  }`}
                >
                  {opt}
                </motion.button>
              );
            })}
          </div>

          <div className="min-h-[48px] flex items-center justify-center">
            {q9WrongOpt && !q9Solved && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-base font-medium">
                <XCircle size={18} />
                <span>Try again — tap Clue above if you need a hint.</span>
              </div>
            )}
            {q9Solved && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-base font-semibold tabular-nums">
                <CheckCircle2 size={18} className="text-emerald-600" />
                <span>{currentQ9.note}</span>
              </div>
            )}
          </div>

          <StepDots
            total={Q9_ITEMS.length}
            current={q9Idx}
            completed={q9Completed}
            onSelect={selectQ9}
          />
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mascotMood={
          (slide === 2 && q7Solved) ||
          (slide === 3 && q8Solved) ||
          (slide === 4 && q9Solved)
            ? 'dance'
            : (slide === 2 && q7Checked && !q7IsExact) ||
              (slide === 3 && q8WrongOpt !== null) ||
              (slide === 4 && q9WrongOpt !== null)
            ? 'sad'
            : 'idle'
        }
        statusTone={
          (slide === 2 && q7Solved) ||
          (slide === 3 && q8Solved) ||
          (slide === 4 && q9Solved)
            ? 'success'
            : (slide === 2 && q7Checked && !q7IsExact) ||
              (slide === 3 && q8WrongOpt !== null) ||
              (slide === 4 && q9WrongOpt !== null)
            ? 'error'
            : 'neutral'
        }
        statusText={
          slide === 1
            ? 'Let us master expanded form, regrouping, and rupee notes!'
            : slide === 2
            ? q7Solved
              ? `Exact match: ${fmt(currentQ7.num)} = ${currentQ7.parts.map(fmt).join(' + ')}`
              : q7Checked && !q7IsExact
              ? `Your sum (${fmt(q7UserSum)}) does not match ${fmt(currentQ7.num)} — try again.`
              : `Q7 (${currentQ7.letter}): Tap blocks to fill left to right, then click Check Answer.`
            : slide === 3
            ? q8Solved
              ? currentQ8.explanation
              : `Q8 (${currentQ8.letter}): Pick the value for ${currentQ8.blanks[q8ActiveBlank]?.unitLabel}.`
            : q9Solved
            ? currentQ9.note
            : `Q9 (${currentQ9.letter}): Choose the correct count for ${currentQ9.unitLabel}.`
        }
        onPrevious={
          slide === 2 && q7Idx > 0
            ? () => selectQ7Index(q7Idx - 1)
            : slide === 3 && q8Idx > 0
            ? () => selectQ8(q8Idx - 1)
            : slide === 4 && q9Idx > 0
            ? () => selectQ9(q9Idx - 1)
            : slide > 1
            ? () => setSlide((s) => s - 1)
            : undefined
        }
        actionLabel={
          slide === 1
            ? 'Start Activity'
            : slide === 2
            ? q7Idx < Q7_ITEMS.length - 1
              ? 'Next Challenge'
              : 'Next Slide'
            : slide === 3
            ? q8Idx < Q8_ITEMS.length - 1
              ? 'Next Step'
              : 'Next Slide'
            : q9Idx < Q9_ITEMS.length - 1
            ? 'Next Step'
            : 'Next Page'
        }
        onAction={() => {
          if (slide === 1) {
            setSlide(2);
          } else if (slide === 2) {
            if (q7Idx < Q7_ITEMS.length - 1) selectQ7Index(q7Idx + 1);
            else setSlide(3);
          } else if (slide === 3) {
            if (q8Idx < Q8_ITEMS.length - 1) selectQ8(q8Idx + 1);
            else setSlide(4);
          } else {
            if (q9Idx < Q9_ITEMS.length - 1) {
              selectQ9(q9Idx + 1);
            } else {
              markCompleted('page-23');
              nextTopic();
            }
          }
        }}
      />
    </LessonStage>
  );
};

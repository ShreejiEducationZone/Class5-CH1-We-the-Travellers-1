import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Plus, Minus } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { MascotMood } from '../mascot/mascotTypes';
import { CommaPlacementBox } from '../ui/CommaPlacementBox';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  StepDots,
  BottomActionDock,
} from '../ui/LessonLayout';

const formatNumber = (n: number) => n.toLocaleString('en-IN');

interface PlaceLevel {
  value: number;
  label: string;
  column: string;
  digits: [string, string, string, string, string];
  equation: string;
  note: string;
}

const PLACE_LEVELS: PlaceLevel[] = [
  {
    value: 1,
    label: '1 One',
    column: 'O',
    digits: ['', '', '', '', '1'],
    equation: '1 One = 1',
    note: 'Start with a single unit cube in the Ones (O) column.',
  },
  {
    value: 10,
    label: '1 Ten',
    column: 'T',
    digits: ['', '', '', '1', '0'],
    equation: '10 Ones = 1 Ten = 10',
    note: 'Multiply by 10: ten unit cubes join into 1 Ten rod.',
  },
  {
    value: 100,
    label: '1 Hundred',
    column: 'H',
    digits: ['', '', '1', '0', '0'],
    equation: '10 Tens = 1 Hundred = 100',
    note: 'Multiply by 10 again: ten rods form a 10 × 10 Hundred flat.',
  },
  {
    value: 1000,
    label: '1 Thousand',
    column: 'Th',
    digits: ['', '1', '0', '0', '0'],
    equation: '10 Hundreds = 1 Thousand = 1,000',
    note: 'Multiply by 10 again: ten flats stack into a 1,000 cube.',
  },
  {
    value: 10000,
    label: 'Ten Thousand',
    column: 'TTh',
    digits: ['1', '0', '0', '0', '0'],
    equation: '10 Thousands = Ten Thousand = 10,000',
    note: 'We add a new column, TTh, which stands for Ten Thousand!',
  },
];

interface ChoiceQuestion {
  promptPrefix: string;
  highlight: string;
  promptSuffix: string;
  options: string[];
  correctAnswer: string;
  successNote: string;
  isNumericOptions?: boolean;
}

const COMMA_COUNT_QUESTIONS: ChoiceQuestion[] = [
  {
    promptPrefix: 'How many commas come in ',
    highlight: '100',
    promptSuffix: '?',
    options: ['1', '2', '0', '3'],
    correctAnswer: '0',
    successNote: '100 has only 3 digits, so it needs 0 commas.',
    isNumericOptions: true,
  },
  {
    promptPrefix: 'How many commas come in ',
    highlight: '1000',
    promptSuffix: '?',
    options: ['0', '1', '2', '3'],
    correctAnswer: '1',
    successNote: '1000 has 4 digits, so it has 1 comma: 1,000.',
    isNumericOptions: true,
  },
];

interface CommaRound {
  raw: string;
  formatted: string;
  words: string;
  correctGapIndex: number;
}

const COMMA_ROUNDS: CommaRound[] = [
  { raw: '1000', formatted: '1,000', words: 'One Thousand', correctGapIndex: 0 },
  { raw: '10000', formatted: '10,000', words: 'Ten Thousand', correctGapIndex: 1 },
  { raw: '1380', formatted: '1,380', words: 'One Thousand Three Hundred Eighty', correctGapIndex: 0 },
  { raw: '9123', formatted: '9,123', words: 'Nine Thousand One Hundred Twenty-Three', correctGapIndex: 0 },
  { raw: '14520', formatted: '14,520', words: 'Fourteen Thousand Five Hundred Twenty', correctGapIndex: 1 },
];

type PlaceKey = 'tth' | 'th' | 'h' | 't' | 'o';
type PlaceMode = 'h' | 'th' | 'tth';

interface TokenRound {
  target: number;
  placeMode: PlaceMode;
  counts: Record<PlaceKey, number>;
  expandedText: string;
}

const buildTokenRound = (target: number): TokenRound => {
  const tth = Math.floor(target / 10000);
  const th = Math.floor((target % 10000) / 1000);
  const h = Math.floor((target % 1000) / 100);
  const t = Math.floor((target % 100) / 10);
  const o = target % 10;
  const placeMode: PlaceMode = target >= 10000 ? 'tth' : target >= 1000 ? 'th' : 'h';

  const parts: string[] = [];
  if (placeMode === 'tth') parts.push(`${tth} Ten Thousand`);
  if (placeMode !== 'h') parts.push(`${th} Thousand`);
  parts.push(`${h} Hundred`, `${t} Ten`, `${o} One`);

  return {
    target,
    placeMode,
    counts: { tth, th, h, t, o },
    expandedText: parts.join(' + '),
  };
};

const TOKEN_ROUNDS: TokenRound[] = [
  buildTokenRound(245),
  buildTokenRound(1380),
  buildTokenRound(9123),
  buildTokenRound(3050),
  buildTokenRound(10245),
  buildTokenRound(40070),
];

const WORD_NUM_QUESTIONS: ChoiceQuestion[] = [
  {
    promptPrefix: 'How do we read ',
    highlight: '4,506',
    promptSuffix: ' in words?',
    options: [
      'Four Thousand Five Hundred Six',
      'Four Thousand Five Hundred Sixty',
      'Forty-Five Thousand Six',
      'Four Hundred Fifty-Six',
    ],
    correctAnswer: 'Four Thousand Five Hundred Six',
    successNote: '4,506 is read as Four Thousand Five Hundred Six.',
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Seven Thousand Two Hundred Forty',
    promptSuffix: ' in numbers?',
    options: ['7,024', '7,240', '72,400', '7,420'],
    correctAnswer: '7,240',
    successNote: 'Seven Thousand Two Hundred Forty is written as 7,240.',
    isNumericOptions: true,
  },
  {
    promptPrefix: 'How do we read ',
    highlight: '10,305',
    promptSuffix: ' in words?',
    options: [
      'Ten Thousand Three Hundred Fifty',
      'One Thousand Three Hundred Five',
      'Ten Thousand Three Hundred Five',
      'Ten Thousand Thirty-Five',
    ],
    correctAnswer: 'Ten Thousand Three Hundred Five',
    successNote: '10,305 is read as Ten Thousand Three Hundred Five.',
  },
  {
    promptPrefix: 'How do we read ',
    highlight: '3,070',
    promptSuffix: ' in words?',
    options: [
      'Three Thousand Seven',
      'Three Thousand Seven Hundred',
      'Three Thousand Seventy',
      'Thirty Thousand Seventy',
    ],
    correctAnswer: 'Three Thousand Seventy',
    successNote: '3,070 is read as Three Thousand Seventy.',
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Twelve Thousand Sixty',
    promptSuffix: ' in numbers?',
    options: ['1,260', '12,600', '12,006', '12,060'],
    correctAnswer: '12,060',
    successNote: 'Twelve Thousand Sixty is written as 12,060.',
    isNumericOptions: true,
  },
  {
    promptPrefix: 'How do we read ',
    highlight: '47,208',
    promptSuffix: ' in words?',
    options: [
      'Forty-Seven Thousand Two Hundred Eighty',
      'Forty-Seven Thousand Two Hundred Eight',
      'Four Thousand Seven Hundred Twenty-Eight',
      'Seventy-Four Thousand Two Hundred Eight',
    ],
    correctAnswer: 'Forty-Seven Thousand Two Hundred Eight',
    successNote: '47,208 is read as Forty-Seven Thousand Two Hundred Eight.',
  },
];

const PLACE_META: Record<
  PlaceKey,
  {
    short: string;
    name: string;
    valueLabel: string;
    chipBg: string;
    chipBorder: string;
    chipText: string;
    colBg: string;
    colHeaderText: string;
  }
> = {
  tth: {
    short: 'TTh',
    name: 'Ten Thousands',
    valueLabel: '10,000',
    chipBg: 'bg-purple-100',
    chipBorder: 'border-purple-300',
    chipText: 'text-purple-900',
    colBg: 'bg-purple-50/45',
    colHeaderText: 'text-purple-700',
  },
  th: {
    short: 'Th',
    name: 'Thousands',
    valueLabel: '1,000',
    chipBg: 'bg-lime-100',
    chipBorder: 'border-lime-400',
    chipText: 'text-lime-900',
    colBg: 'bg-lime-50/45',
    colHeaderText: 'text-lime-800',
  },
  h: {
    short: 'H',
    name: 'Hundreds',
    valueLabel: '100',
    chipBg: 'bg-orange-100',
    chipBorder: 'border-orange-300',
    chipText: 'text-orange-900',
    colBg: 'bg-orange-50/45',
    colHeaderText: 'text-orange-800',
  },
  t: {
    short: 'T',
    name: 'Tens',
    valueLabel: '10',
    chipBg: 'bg-sky-100',
    chipBorder: 'border-sky-300',
    chipText: 'text-sky-900',
    colBg: 'bg-sky-50/45',
    colHeaderText: 'text-sky-800',
  },
  o: {
    short: 'O',
    name: 'Ones',
    valueLabel: '1',
    chipBg: 'bg-pink-100',
    chipBorder: 'border-pink-300',
    chipText: 'text-pink-900',
    colBg: 'bg-pink-50/45',
    colHeaderText: 'text-pink-800',
  },
};

const EMPTY_COUNTS: Record<PlaceKey, number> = { tth: 0, th: 0, h: 0, t: 0, o: 0 };

const BaseTenModel: React.FC<{ level: number }> = ({ level }) => {
  if (level === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-md bg-amber-300 border-2 border-amber-700/80" />
        <span className="text-sm font-semibold text-slate-700 tabular-nums">1 unit cube</span>
      </div>
    );
  }
  if (level === 1) {
    return (
      <div className="flex flex-col items-center justify-center gap-3">
        <div className="flex items-center border-2 border-amber-700/80 rounded-sm overflow-hidden">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className={`w-6 h-6 bg-amber-300 ${i < 9 ? 'border-r border-amber-700/60' : ''}`}
            />
          ))}
        </div>
        <span className="text-sm font-semibold text-slate-700 tabular-nums">10 Ones = 1 Ten rod</span>
      </div>
    );
  }
  if (level === 2) {
    return (
      <div className="flex flex-col items-center justify-center gap-2">
        <svg viewBox="0 0 120 120" className="w-28 h-28" aria-label="10 by 10 grid">
          <rect x="4" y="4" width="112" height="112" rx="3" fill="#FDE047" stroke="#92400E" strokeWidth="2.2" />
          {Array.from({ length: 9 }).map((_, idx) => {
            const pos = 4 + (idx + 1) * 11.2;
            return (
              <g key={idx}>
                <line x1={pos} y1="4" x2={pos} y2="116" stroke="#92400E" strokeWidth="1" strokeOpacity="0.65" />
                <line x1="4" y1={pos} x2="116" y2={pos} stroke="#92400E" strokeWidth="1" strokeOpacity="0.65" />
              </g>
            );
          })}
        </svg>
        <span className="text-sm font-semibold text-slate-700 tabular-nums">10 Tens = 1 Hundred flat</span>
      </div>
    );
  }
  if (level === 3) {
    const frontX = 24;
    const frontY = 44;
    const size = 90;
    const dx = 32;
    const dy = -26;
    const steps = 10;
    return (
      <div className="flex flex-col items-center justify-center gap-1.5">
        <svg viewBox="0 0 170 150" className="w-36 h-32" aria-label="10 by 10 by 10 cube">
          <polygon
            points={`${frontX},${frontY} ${frontX + size},${frontY} ${frontX + size + dx},${frontY + dy} ${frontX + dx},${frontY + dy}`}
            fill="#FEF08A"
            stroke="#92400E"
            strokeWidth="1.8"
          />
          <polygon
            points={`${frontX + size},${frontY} ${frontX + size + dx},${frontY + dy} ${frontX + size + dx},${frontY + size + dy} ${frontX + size},${frontY + size}`}
            fill="#F59E0B"
            stroke="#92400E"
            strokeWidth="1.8"
          />
          <rect x={frontX} y={frontY} width={size} height={size} fill="#FCD34D" stroke="#92400E" strokeWidth="1.8" />
          {Array.from({ length: steps - 1 }).map((_, idx) => {
            const t = (idx + 1) / steps;
            return (
              <g key={idx} stroke="#92400E" strokeWidth="0.75" strokeOpacity="0.6">
                <line x1={frontX + size * t} y1={frontY} x2={frontX + size * t} y2={frontY + size} />
                <line x1={frontX} y1={frontY + size * t} x2={frontX + size} y2={frontY + size * t} />
              </g>
            );
          })}
        </svg>
        <span className="text-sm font-semibold text-slate-700 tabular-nums">10 Hundreds = 1 Thousand cube</span>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 w-full px-2">
      <div className="grid grid-cols-5 gap-1.5 w-full">
        {Array.from({ length: 10 }).map((_, idx) => (
          <div
            key={idx}
            className="py-1 rounded-lg bg-lime-100 border border-lime-400 text-lime-900 text-xs font-bold tabular-nums text-center"
          >
            1,000
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-slate-600">10 tokens =</span>
        <ArrowRight size={14} className="text-indigo-500" />
        <div className="px-3 py-1 rounded-xl bg-purple-100 border-2 border-purple-400 text-purple-900 text-base font-bold tabular-nums">
          10,000
        </div>
      </div>
    </div>
  );
};

export const Page4: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  // Slide 2: Place Value Chart
  const [unlockedLevel, setUnlockedLevel] = useState(0);
  const [selectedLevel, setSelectedLevel] = useState(0);

  // Slide 3: Comma rules (2 count MCQs + 5 comma placements = 7 steps)
  const [commaStep, setCommaStep] = useState(0);
  const [commaSolvedSteps, setCommaSolvedSteps] = useState<number[]>([]);
  const [commaWrongOpt, setCommaWrongOpt] = useState<string | null>(null);
  const [wrongGapIdx, setWrongGapIdx] = useState<number | null>(null);
  const [commaHint, setCommaHint] = useState('');

  // Slide 4: Token Builder
  const [tokenRoundIdx, setTokenRoundIdx] = useState(0);
  const [tokenSolvedRounds, setTokenSolvedRounds] = useState<number[]>([]);
  const [tokenCounts, setTokenCounts] = useState<Record<PlaceKey, number>>({ ...EMPTY_COUNTS });
  const [tokenStatus, setTokenStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [tokenFeedback, setTokenFeedback] = useState('');

  // Slide 5: Word/Number Quiz
  const [wordQuizIdx, setWordQuizIdx] = useState(0);
  const [wordSolvedSteps, setWordSolvedSteps] = useState<number[]>([]);
  const [wordQuizWrongOpt, setWordQuizWrongOpt] = useState<string | null>(null);
  const [wordQuizShakeOpt, setWordQuizShakeOpt] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      stopTimer();
    };
  }, [setMascotVisible, stopTimer]);

  const markSlideDone = (s: number) => {
    setCompletedSlides((prev) => (prev.includes(s) ? prev : [...prev, s]));
  };

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setUnlockedLevel(4);
      setSelectedLevel(4);
    } else if (slide === 3) {
      setCommaSolvedSteps((prev) => (prev.includes(commaStep) ? prev : [...prev, commaStep]));
      setCommaWrongOpt(null);
      setWrongGapIdx(null);
      setCommaHint('');
    } else if (slide === 4) {
      const round = TOKEN_ROUNDS[tokenRoundIdx];
      setTokenCounts({ ...round.counts });
      setTokenStatus('correct');
      setTokenFeedback(`${formatNumber(round.target)} = ${round.expandedText}.`);
      setTokenSolvedRounds((prev) => (prev.includes(tokenRoundIdx) ? prev : [...prev, tokenRoundIdx]));
    } else if (slide === 5) {
      setWordSolvedSteps((prev) => (prev.includes(wordQuizIdx) ? prev : [...prev, wordQuizIdx]));
      setWordQuizWrongOpt(null);
    }
  }, [revealAnswers, slide, commaStep, tokenRoundIdx, wordQuizIdx]);

  const selectSlide = (s: number) => {
    setSlide(s);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setUnlockedLevel(0);
      setSelectedLevel(0);
      setCommaStep(0);
      setCommaSolvedSteps([]);
      setTokenRoundIdx(0);
      setTokenSolvedRounds([]);
      setTokenCounts({ ...EMPTY_COUNTS });
      setTokenStatus('idle');
      setTokenFeedback('');
      setWordQuizIdx(0);
      setWordSolvedSteps([]);
      setCompletedSlides([]);
    } else if (slide === 2) {
      setUnlockedLevel(0);
      setSelectedLevel(0);
    } else if (slide === 3) {
      setCommaSolvedSteps((prev) => prev.filter((i) => i !== commaStep));
      setCommaWrongOpt(null);
      setWrongGapIdx(null);
      setCommaHint('');
    } else if (slide === 4) {
      setTokenCounts({ ...EMPTY_COUNTS });
      setTokenStatus('idle');
      setTokenFeedback('');
      setTokenSolvedRounds((prev) => prev.filter((i) => i !== tokenRoundIdx));
    } else if (slide === 5) {
      setWordSolvedSteps((prev) => prev.filter((i) => i !== wordQuizIdx));
      setWordQuizWrongOpt(null);
      setWordQuizShakeOpt(null);
    }
  };

  const totalCommaSteps = COMMA_COUNT_QUESTIONS.length + COMMA_ROUNDS.length;
  const isCommaStepSolved = commaSolvedSteps.includes(commaStep) || revealAnswers;
  const isCommaQuiz = commaStep < COMMA_COUNT_QUESTIONS.length;
  const activeCommaQuiz = COMMA_COUNT_QUESTIONS[commaStep];
  const activeCommaRound = COMMA_ROUNDS[commaStep - COMMA_COUNT_QUESTIONS.length];

  const handleCommaQuizPick = (opt: string) => {
    if (isCommaStepSolved) return;
    if (opt === activeCommaQuiz.correctAnswer) {
      setCommaSolvedSteps((prev) => [...prev, commaStep]);
      setCommaWrongOpt(null);
      if (commaStep === totalCommaSteps - 1) markSlideDone(3);
    } else {
      setCommaWrongOpt(opt);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCommaWrongOpt(null), 650);
    }
  };

  const handleGapClick = (gapIdx: number) => {
    if (isCommaStepSolved) return;
    if (gapIdx === activeCommaRound.correctGapIndex) {
      setCommaSolvedSteps((prev) => [...prev, commaStep]);
      setWrongGapIdx(null);
      setCommaHint('');
      if (commaStep === totalCommaSteps - 1) markSlideDone(3);
    } else {
      setWrongGapIdx(gapIdx);
      setCommaHint('Wrong! Count 3 digits from the right and place the comma.');
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setWrongGapIdx(null), 650);
    }
  };

  const currentTokenRound = TOKEN_ROUNDS[tokenRoundIdx];
  const activePlaces: PlaceKey[] =
    currentTokenRound.placeMode === 'tth'
      ? ['tth', 'th', 'h', 't', 'o']
      : currentTokenRound.placeMode === 'th'
      ? ['th', 'h', 't', 'o']
      : ['h', 't', 'o'];

  const builtTotal =
    tokenCounts.tth * 10000 +
    tokenCounts.th * 1000 +
    tokenCounts.h * 100 +
    tokenCounts.t * 10 +
    tokenCounts.o;

  const isTokenSolved = tokenStatus === 'correct' || tokenSolvedRounds.includes(tokenRoundIdx);

  const handleAdjustToken = (key: PlaceKey, delta: number) => {
    if (isTokenSolved) return;
    setTokenCounts((prev) => ({
      ...prev,
      [key]: Math.max(0, Math.min(9, prev[key] + delta)),
    }));
    if (tokenStatus === 'wrong') {
      setTokenStatus('idle');
      setTokenFeedback('');
    }
  };

  const handleCheckTokens = () => {
    const target = currentTokenRound.counts;
    const isExactMatch = activePlaces.every((k) => tokenCounts[k] === target[k]);
    if (isExactMatch) {
      setTokenStatus('correct');
      setTokenFeedback(`${formatNumber(currentTokenRound.target)} = ${currentTokenRound.expandedText}.`);
      setTokenSolvedRounds((prev) => (prev.includes(tokenRoundIdx) ? prev : [...prev, tokenRoundIdx]));
      if (tokenRoundIdx === TOKEN_ROUNDS.length - 1) markSlideDone(4);
    } else {
      const mismatchKey = activePlaces.find((k) => tokenCounts[k] !== target[k]);
      setTokenStatus('wrong');
      if (mismatchKey) {
        const meta = PLACE_META[mismatchKey];
        const have = tokenCounts[mismatchKey];
        const need = target[mismatchKey];
        if (need === 0) {
          setTokenFeedback(`Look at ${meta.short} — it is 0, so remove ${meta.valueLabel} tokens.`);
        } else if (have < need) {
          setTokenFeedback(`Add more ${meta.valueLabel} tokens in ${meta.name} (need ${need}).`);
        } else {
          setTokenFeedback(`Too many ${meta.valueLabel} tokens in ${meta.name} (need ${need}).`);
        }
      }
    }
  };

  const currentWordQuestion = WORD_NUM_QUESTIONS[wordQuizIdx];
  const isWordSolved = wordSolvedSteps.includes(wordQuizIdx) || revealAnswers;

  const handleWordQuizPick = (opt: string) => {
    if (isWordSolved) return;
    if (opt === currentWordQuestion.correctAnswer) {
      setWordSolvedSteps((prev) => [...prev, wordQuizIdx]);
      setWordQuizWrongOpt(null);
      setWordQuizShakeOpt(null);
      if (wordQuizIdx === WORD_NUM_QUESTIONS.length - 1) {
        markSlideDone(5);
        markCompleted('page-4');
      }
    } else {
      setWordQuizWrongOpt(opt);
      setWordQuizShakeOpt(opt);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setWordQuizShakeOpt(null), 500);
    }
  };

  const activePlaceLevel = PLACE_LEVELS[selectedLevel];
  const effectiveShowAnswer = showAnswer || revealAnswers;

  // Compute Clue & Answer strings per slide
  let clueText = '';
  let answerText = '';
  if (slide === 2) {
    clueText = 'Notice the ×10 pattern: every column to the left is 10 times bigger.';
    answerText = '10 Ones = 10, 10 Tens = 100, 10 Hundreds = 1,000, 10 Thousands = 10,000 (TTh).';
  } else if (slide === 3) {
    clueText = 'Count 3 digits from the right (Ones, Tens, Hundreds) and put the comma before Thousands.';
    answerText = isCommaQuiz
      ? activeCommaQuiz.successNote
      : `${activeCommaRound.formatted} (${activeCommaRound.words}).`;
  } else if (slide === 4) {
    clueText = `Break ${formatNumber(currentTokenRound.target)} into each place column (${activePlaces.map((k) => PLACE_META[k].short).join(', ')}).`;
    answerText = `${formatNumber(currentTokenRound.target)} = ${currentTokenRound.expandedText}.`;
  } else if (slide === 5) {
    clueText = 'Read the thousands part before the comma, then hundreds, tens, and ones.';
    answerText = currentWordQuestion.successNote;
  }

  // Bottom dock logic
  let statusText = 'Tap Start Activity to explore the ×10 Place Value Chart.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let dockMood: MascotMood = 'wave';
  let actionLabel = 'Start Activity';
  let onAction = () => selectSlide(2);
  let onPrevious: (() => void) | undefined = undefined;
  let actionDisabled = false;

  if (slide === 2) {
    onPrevious = () => {
      if (unlockedLevel > 0) {
        const prev = unlockedLevel - 1;
        setUnlockedLevel(prev);
        setSelectedLevel(prev);
      } else {
        selectSlide(1);
      }
    };
    if (unlockedLevel < 4) {
      dockMood = 'curious';
      statusText = `${activePlaceLevel.equation} — tap Next Step to multiply by 10.`;
      actionLabel = 'Next Step';
      onAction = () => {
        const next = unlockedLevel + 1;
        setUnlockedLevel(next);
        setSelectedLevel(next);
        if (next === 4) markSlideDone(2);
      };
    } else {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = '10 Thousands = Ten Thousand = 10,000 (TTh unlocked)!';
      actionLabel = 'Next Slide';
      onAction = () => {
        markSlideDone(2);
        selectSlide(3);
      };
    }
  } else if (slide === 3) {
    onPrevious = () => {
      if (commaStep > 0) {
        setCommaStep((p) => p - 1);
        setCommaWrongOpt(null);
        setWrongGapIdx(null);
        setCommaHint('');
      } else {
        selectSlide(2);
      }
    };
    if (isCommaStepSolved) {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = isCommaQuiz
        ? activeCommaQuiz.successNote
        : `Great! ${activeCommaRound.formatted} is read as ${activeCommaRound.words}.`;
    } else if (commaWrongOpt || commaHint) {
      statusTone = 'error';
      dockMood = 'sad';
      statusText = commaHint || 'Wrong answer — count 3 digits from the right and try again!';
    } else {
      dockMood = 'curious';
      statusText = isCommaQuiz
        ? 'Choose the correct number of commas.'
        : `Hover between digits of ${activeCommaRound.raw} and tap the comma spot.`;
    }
    if (commaStep < totalCommaSteps - 1) {
      actionLabel = 'Next Step';
      onAction = () => {
        setCommaStep((p) => p + 1);
        setCommaWrongOpt(null);
        setWrongGapIdx(null);
        setCommaHint('');
      };
    } else {
      actionLabel = 'Next Slide';
      onAction = () => {
        markSlideDone(3);
        selectSlide(4);
      };
    }
  } else if (slide === 4) {
    onPrevious = () => {
      if (tokenRoundIdx > 0) {
        setTokenRoundIdx((p) => p - 1);
        setTokenCounts({ ...EMPTY_COUNTS });
        setTokenStatus('idle');
        setTokenFeedback('');
      } else {
        selectSlide(3);
      }
    };
    if (isTokenSolved) {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = tokenFeedback || `${formatNumber(currentTokenRound.target)} = ${currentTokenRound.expandedText}.`;
      if (tokenRoundIdx < TOKEN_ROUNDS.length - 1) {
        actionLabel = 'Next Step';
        onAction = () => {
          setTokenRoundIdx((p) => p + 1);
          setTokenCounts({ ...EMPTY_COUNTS });
          setTokenStatus('idle');
          setTokenFeedback('');
        };
      } else {
        actionLabel = 'Next Slide';
        onAction = () => {
          markSlideDone(4);
          selectSlide(5);
        };
      }
    } else if (tokenStatus === 'wrong') {
      statusTone = 'error';
      dockMood = 'sad';
      statusText = tokenFeedback;
      actionLabel = 'Check Number';
      onAction = handleCheckTokens;
      actionDisabled = builtTotal === 0;
    } else {
      dockMood = 'curious';
      statusText = `Challenge ${tokenRoundIdx + 1} of ${TOKEN_ROUNDS.length}: use tokens to build ${formatNumber(currentTokenRound.target)}.`;
      actionLabel = builtTotal > 0 ? 'Check Number' : tokenRoundIdx < TOKEN_ROUNDS.length - 1 ? 'Next Step' : 'Next Slide';
      onAction =
        builtTotal > 0
          ? handleCheckTokens
          : tokenRoundIdx < TOKEN_ROUNDS.length - 1
          ? () => setTokenRoundIdx((p) => p + 1)
          : () => selectSlide(5);
    }
  } else if (slide === 5) {
    onPrevious = () => {
      if (wordQuizIdx > 0) {
        setWordQuizIdx((p) => p - 1);
        setWordQuizWrongOpt(null);
      } else {
        selectSlide(4);
      }
    };
    if (isWordSolved) {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = `Great! ${currentWordQuestion.successNote}`;
    } else if (wordQuizWrongOpt) {
      statusTone = 'error';
      dockMood = 'sad';
      statusText = 'Not quite right — check each place value digit carefully!';
    } else {
      dockMood = 'thinking';
      statusText = `Question ${wordQuizIdx + 1} of ${WORD_NUM_QUESTIONS.length} — choose the matching option.`;
    }
    if (wordQuizIdx < WORD_NUM_QUESTIONS.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => {
        setWordQuizIdx((p) => p + 1);
        setWordQuizWrongOpt(null);
      };
    } else {
      actionLabel = 'Next Page';
      onAction = () => {
        markSlideDone(5);
        markCompleted('page-4');
        nextTopic();
      };
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-4"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? '×10 Place Value Chart'
            : slide === 3
            ? 'Commas in Numbers'
            : slide === 4
            ? 'Token Builder'
            : 'Number & Word Quiz'
        }
        totalSlides={5}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={selectSlide}
        clueText={clueText}
        answerText={answerText}
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Place Value Chart · Book p. 2"
          title="Every Digit Has a Home — Meet TTh!"
          description="In a place value chart, each column moving left becomes 10 times bigger (×10). After Thousands (Th), we add Ten Thousands (TTh) and use commas to read big numbers easily."
          mascotMood="wave"
          visual={
            <div className="p-4 rounded-2xl bg-white/90 border border-slate-200 w-72">
              <div className="grid grid-cols-5 gap-1.5 text-center">
                {[
                  { short: 'TTh', highlight: true },
                  { short: 'Th', highlight: false },
                  { short: 'H', highlight: false },
                  { short: 'T', highlight: false },
                  { short: 'O', highlight: false },
                ].map((c) => (
                  <div
                    key={c.short}
                    className={`py-2.5 rounded-xl border text-sm font-bold ${
                      c.highlight
                        ? 'bg-purple-50 border-purple-300 text-purple-800'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    {c.short}
                  </div>
                ))}
              </div>
              <div className="text-center text-2xl font-bold text-slate-900 tabular-nums mt-3">
                10,000
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <QuestionHeader>
            Notice the ×10 pattern as we move left in the place value chart up to Ten Thousand (TTh).
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex flex-row gap-5">
            {/* Left: Place Value Table */}
            <div className="flex-1 bg-white/95 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between overflow-hidden">
              <div>
                <svg viewBox="0 0 600 44" className="w-full h-[40px] overflow-visible" aria-hidden="true">
                  {[
                    { fromX: 540, toX: 420, requiredLevel: 1 },
                    { fromX: 420, toX: 300, requiredLevel: 2 },
                    { fromX: 300, toX: 180, requiredLevel: 3 },
                    { fromX: 180, toX: 60, requiredLevel: 4 },
                  ].map((arc, idx) => {
                    const isLit = unlockedLevel >= arc.requiredLevel;
                    const isLatest = selectedLevel === arc.requiredLevel;
                    const midX = (arc.fromX + arc.toX) / 2;
                    const strokeColor = isLatest ? '#2563EB' : isLit ? '#D97706' : '#CBD5E1';
                    return (
                      <g key={idx}>
                        <text
                          x={midX}
                          y={12}
                          textAnchor="middle"
                          fontSize="13"
                          fontWeight={isLit ? '700' : '500'}
                          fill={isLatest ? '#1D4ED8' : isLit ? '#B45309' : '#94A3B8'}
                        >
                          ×10
                        </text>
                        <path
                          d={`M ${arc.fromX - 6} 38 C ${arc.fromX - 24} 14, ${arc.toX + 24} 14, ${arc.toX + 8} 36`}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={isLatest ? '2.5' : '2'}
                          strokeDasharray={isLit ? undefined : '4 4'}
                          strokeLinecap="round"
                        />
                        <path
                          d={`M ${arc.toX + 4} 29 L ${arc.toX + 7} 38 L ${arc.toX + 16} 34`}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={isLatest ? '2.5' : '2'}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    );
                  })}
                </svg>

                <div className="border border-slate-300 rounded-xl overflow-hidden">
                  <div className="grid grid-cols-5 bg-slate-50 border-b border-slate-300">
                    {[
                      { short: 'TTh', sub: 'Ten Thousand' },
                      { short: 'Th', sub: 'Thousand' },
                      { short: 'H', sub: 'Hundred' },
                      { short: 'T', sub: 'Ten' },
                      { short: 'O', sub: 'One' },
                    ].map((col, idx) => {
                      const isCurrentCol = activePlaceLevel.column === col.short;
                      return (
                        <div
                          key={col.short}
                          className={`py-2 px-2 text-center ${
                            idx < 4 ? 'border-r border-slate-300' : ''
                          } ${
                            idx === 0 && unlockedLevel === 4
                              ? 'bg-purple-50 text-purple-900'
                              : isCurrentCol
                              ? 'bg-blue-50 text-blue-900'
                              : 'text-slate-900'
                          }`}
                        >
                          <div className="text-base font-bold leading-tight">{col.short}</div>
                          <div className="text-xs font-medium text-slate-500">{col.sub}</div>
                        </div>
                      );
                    })}
                  </div>

                  {PLACE_LEVELS.map((row, rowIdx) => {
                    const isUnlocked = rowIdx <= unlockedLevel;
                    const isSelected = rowIdx === selectedLevel;
                    return (
                      <button
                        key={row.value}
                        type="button"
                        disabled={!isUnlocked}
                        onClick={() => isUnlocked && setSelectedLevel(rowIdx)}
                        className={`w-full grid grid-cols-5 text-center transition-colors ${
                          rowIdx < 4 ? 'border-b border-slate-200' : ''
                        } ${
                          isSelected
                            ? rowIdx === 4
                              ? 'bg-purple-50/70'
                              : 'bg-blue-50/70'
                            : isUnlocked
                            ? 'bg-white hover:bg-slate-50 cursor-pointer'
                            : 'bg-slate-50/40 cursor-default'
                        }`}
                      >
                        {row.digits.map((digit, colIdx) => (
                          <div
                            key={colIdx}
                            className={`h-[50px] flex items-center justify-center text-2xl font-bold tabular-nums ${
                              colIdx < 4 ? 'border-r border-slate-200' : ''
                            } ${
                              !isUnlocked
                                ? 'text-transparent'
                                : digit === '1'
                                ? rowIdx === 4
                                  ? 'text-purple-700'
                                  : 'text-blue-700'
                                : 'text-slate-800'
                            }`}
                          >
                            {isUnlocked ? digit : '·'}
                          </div>
                        ))}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between text-sm text-slate-600 tabular-nums">
                <span>Tap any unlocked row to inspect its Base-10 model.</span>
                <span className="font-semibold text-slate-700">{unlockedLevel + 1} / 5 unlocked</span>
              </div>
            </div>

            {/* Right: Base-10 Block Explorer */}
            <div className="w-[360px] shrink-0 bg-white/95 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-lg font-semibold text-slate-900">{activePlaceLevel.label}</h3>
                <span className="text-base font-bold text-blue-600 tabular-nums">
                  {formatNumber(activePlaceLevel.value)}
                </span>
              </div>

              <div className="flex-1 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center p-3">
                <BaseTenModel level={selectedLevel} />
              </div>

              <div
                className={`p-3.5 rounded-xl border text-center ${
                  selectedLevel === 4 ? 'bg-purple-50 border-purple-200' : 'bg-blue-50/70 border-blue-200'
                }`}
              >
                <p
                  className={`text-base font-bold tabular-nums ${
                    selectedLevel === 4 ? 'text-purple-900' : 'text-blue-900'
                  }`}
                >
                  {activePlaceLevel.equation}
                </p>
                <p className="text-sm text-slate-600 mt-1">{activePlaceLevel.note}</p>
              </div>
            </div>
          </div>
        </>
      )}

      {slide === 3 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6 px-4">
          <QuestionHeader centered>
            {isCommaQuiz
              ? `${activeCommaQuiz.promptPrefix}${activeCommaQuiz.highlight}${activeCommaQuiz.promptSuffix}`
              : `Where does the comma go in ${activeCommaRound.raw}?`}
          </QuestionHeader>

          <AnimatePresence mode="wait">
            {isCommaQuiz ? (
              <motion.div
                key={`cq-${commaStep}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-5"
              >
                <p className="text-base font-medium text-slate-600">
                  Remember: put a comma after 3 digits from the right (before Thousands).
                </p>
                <div className="grid grid-cols-4 gap-4">
                  {activeCommaQuiz.options.map((opt) => {
                    const isCorrect = opt === activeCommaQuiz.correctAnswer;
                    const isWrong = commaWrongOpt === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isCommaStepSolved}
                        onClick={() => handleCommaQuizPick(opt)}
                        className={`w-24 h-24 rounded-2xl border-2 text-3xl font-bold tabular-nums transition-colors ${
                          isCommaStepSolved && isCorrect
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-700 cursor-default'
                            : isWrong
                            ? 'bg-rose-50 border-rose-400 text-rose-600 cursor-pointer'
                            : isCommaStepSolved
                            ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                            : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`cg-${commaStep}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="w-full max-w-2xl"
              >
                <CommaPlacementBox
                  compact
                  roundKey={`p4-c-${commaStep}`}
                  raw={activeCommaRound.raw}
                  formatted={activeCommaRound.formatted}
                  words={activeCommaRound.words}
                  correctGapIndex={activeCommaRound.correctGapIndex}
                  solved={isCommaStepSolved}
                  wrongGapIdx={wrongGapIdx}
                  hint={commaHint}
                  onGapClick={handleGapClick}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <StepDots
            total={totalCommaSteps}
            current={commaStep}
            completed={commaSolvedSteps}
            onSelect={(idx) => {
              setCommaStep(idx);
              setCommaWrongOpt(null);
              setWrongGapIdx(null);
              setCommaHint('');
            }}
          />
        </div>
      )}

      {slide === 4 && (
        <>
          <QuestionHeader>
            Use the place-value tokens (TTh, Th, H, T, O) to build {formatNumber(currentTokenRound.target)}.
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex flex-col gap-2">
            <div className="flex-1 min-h-0 flex flex-row gap-5">
              {/* Left: Place Value Token Mat */}
              <div className="flex-1 bg-white/95 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-baseline gap-3">
                    <span className="text-sm font-medium text-slate-500">Target Number</span>
                    <span className="text-3xl font-bold text-slate-900 tabular-nums">
                      {formatNumber(currentTokenRound.target)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-medium text-slate-500 mr-2">Your Total</span>
                    <span
                      className={`text-2xl font-bold tabular-nums ${
                        isTokenSolved
                          ? 'text-emerald-600'
                          : builtTotal === currentTokenRound.target
                          ? 'text-blue-600'
                          : 'text-slate-900'
                      }`}
                    >
                      {formatNumber(builtTotal)}
                    </span>
                  </div>
                </div>

                <div
                  className={`flex-1 grid gap-2.5 min-h-0 ${
                    currentTokenRound.placeMode === 'tth'
                      ? 'grid-cols-5'
                      : currentTokenRound.placeMode === 'th'
                      ? 'grid-cols-4'
                      : 'grid-cols-3'
                  }`}
                >
                  {activePlaces.map((placeKey) => {
                    const meta = PLACE_META[placeKey];
                    const count = tokenCounts[placeKey];
                    return (
                      <div
                        key={placeKey}
                        className={`rounded-xl border border-slate-200 ${meta.colBg} p-2.5 flex flex-col overflow-hidden`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-sm font-bold ${meta.colHeaderText}`}>
                            {meta.short}
                          </span>
                          <span className="text-sm font-semibold text-slate-600 tabular-nums">
                            {count}
                          </span>
                        </div>
                        <div className="flex-1 flex flex-wrap content-start justify-center gap-1.5 overflow-hidden">
                          {count === 0 ? (
                            <div className="w-full h-full flex items-center justify-center">
                              <span className="text-sm text-slate-400">Empty (0)</span>
                            </div>
                          ) : (
                            Array.from({ length: count }).map((_, idx) => (
                              <button
                                key={idx}
                                type="button"
                                disabled={isTokenSolved}
                                onClick={() => handleAdjustToken(placeKey, -1)}
                                className={`px-2.5 py-1 rounded-lg border text-sm font-bold tabular-nums ${meta.chipBg} ${meta.chipBorder} ${meta.chipText} ${
                                  isTokenSolved ? 'cursor-default' : 'hover:opacity-75 cursor-pointer'
                                }`}
                              >
                                {meta.valueLabel}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Token Tray */}
              <div className="w-[340px] shrink-0 bg-white/95 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between mb-1">
                    <h3 className="text-lg font-semibold text-slate-900">Token Tray</h3>
                    <span className="text-sm font-medium text-slate-500">Max 9 per place</span>
                  </div>
                  <p className="text-sm text-slate-600 mb-3">
                    Tap + or a token chip to add it to the mat.
                  </p>

                  <div className="flex flex-col gap-2">
                    {activePlaces.map((placeKey) => {
                      const meta = PLACE_META[placeKey];
                      const count = tokenCounts[placeKey];
                      return (
                        <div
                          key={placeKey}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                        >
                          <button
                            type="button"
                            disabled={isTokenSolved || count >= 9}
                            onClick={() => handleAdjustToken(placeKey, 1)}
                            className={`min-w-[74px] px-2.5 py-1 rounded-lg border text-sm font-bold tabular-nums ${meta.chipBg} ${meta.chipBorder} ${meta.chipText} ${
                              isTokenSolved || count >= 9 ? 'opacity-60 cursor-default' : 'cursor-pointer'
                            }`}
                          >
                            {meta.valueLabel}
                          </button>
                          <span className="text-sm font-medium text-slate-600 flex-1 truncate">
                            {meta.name}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isTokenSolved || count === 0}
                              onClick={() => handleAdjustToken(placeKey, -1)}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-5 text-center text-base font-bold text-slate-900 tabular-nums">
                              {count}
                            </span>
                            <button
                              type="button"
                              disabled={isTokenSolved || count >= 9}
                              onClick={() => handleAdjustToken(placeKey, 1)}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-blue-50 disabled:opacity-40 border border-slate-200 flex items-center justify-center text-blue-700 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-600 tabular-nums leading-snug">
                  Example: 1,380 uses 1 Thousand (1,000), 3 Hundreds (100), 8 Tens (10), and 0 Ones.
                </div>
              </div>
            </div>

            <StepDots
              total={TOKEN_ROUNDS.length}
              current={tokenRoundIdx}
              completed={tokenSolvedRounds}
              onSelect={(idx) => {
                setTokenRoundIdx(idx);
                setTokenCounts({ ...EMPTY_COUNTS });
                setTokenStatus('idle');
                setTokenFeedback('');
              }}
            />
          </div>
        </>
      )}

      {slide === 5 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-7 px-4">
          <QuestionHeader centered>
            {currentWordQuestion.promptPrefix}
            <span className="text-blue-600 tabular-nums">{currentWordQuestion.highlight}</span>
            {currentWordQuestion.promptSuffix}
          </QuestionHeader>

          <div className="w-full max-w-3xl grid grid-cols-2 gap-4">
            {currentWordQuestion.options.map((opt) => {
              const isCorrect = opt === currentWordQuestion.correctAnswer;
              const isWrong = wordQuizWrongOpt === opt;
              const isShaking = wordQuizShakeOpt === opt;

              return (
                <motion.button
                  key={opt}
                  type="button"
                  disabled={isWordSolved}
                  onClick={() => handleWordQuizPick(opt)}
                  animate={isShaking ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`px-6 py-5 rounded-2xl border-2 font-semibold transition-colors ${
                    currentWordQuestion.isNumericOptions ? 'text-3xl tabular-nums' : 'text-lg'
                  } ${
                    isWordSolved && isCorrect
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                      : isWrong
                      ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                      : isWordSolved
                      ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                      : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                  }`}
                >
                  {opt}
                </motion.button>
              );
            })}
          </div>

          <StepDots
            total={WORD_NUM_QUESTIONS.length}
            current={wordQuizIdx}
            completed={wordSolvedSteps}
            onSelect={(idx) => {
              setWordQuizIdx(idx);
              setWordQuizWrongOpt(null);
            }}
          />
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

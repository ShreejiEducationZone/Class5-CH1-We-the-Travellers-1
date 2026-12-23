import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Minus } from 'lucide-react';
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

type PlaceKey = 'tth' | 'th' | 'h' | 't' | 'o';

const formatNumber = (n: number) => n.toLocaleString('en-IN');

const ONES_WORDS = [
  '', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS_WORDS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function twoDigitWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES_WORDS[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones > 0 ? `${TENS_WORDS[tens]}-${ONES_WORDS[ones]}` : TENS_WORDS[tens];
}

function numberToWords(n: number): string {
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const thousands = Math.floor(n / 1000);
  const remainder = n % 1000;
  const hundreds = Math.floor(remainder / 100);
  const lastTwo = remainder % 100;
  if (thousands > 0) parts.push(`${twoDigitWords(thousands)} thousand`);
  if (hundreds > 0) parts.push(`${ONES_WORDS[hundreds]} hundred`);
  if (lastTwo > 0) parts.push(twoDigitWords(lastTwo));
  const raw = parts.join(' ');
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

const TOKEN_PLACES: {
  key: PlaceKey;
  short: string;
  fullName: string;
  value: number;
  valueLabel: string;
  cardBg: string;
  cardBorder: string;
  textColor: string;
  reelActiveBg: string;
  reelActiveBorder: string;
  reelText: string;
  chipBg: string;
  chipBorder: string;
}[] = [
  {
    key: 'tth',
    short: 'TTh',
    fullName: 'Ten Thousands',
    value: 10000,
    valueLabel: '10,000',
    cardBg: 'bg-purple-50 hover:bg-purple-100',
    cardBorder: 'border-purple-300',
    textColor: 'text-purple-900',
    reelActiveBg: 'bg-purple-50',
    reelActiveBorder: 'border-purple-400',
    reelText: 'text-purple-700',
    chipBg: 'bg-purple-100',
    chipBorder: 'border-purple-300',
  },
  {
    key: 'th',
    short: 'Th',
    fullName: 'Thousands',
    value: 1000,
    valueLabel: '1,000',
    cardBg: 'bg-lime-50 hover:bg-lime-100',
    cardBorder: 'border-lime-400',
    textColor: 'text-lime-900',
    reelActiveBg: 'bg-lime-50',
    reelActiveBorder: 'border-lime-500',
    reelText: 'text-lime-800',
    chipBg: 'bg-lime-100',
    chipBorder: 'border-lime-400',
  },
  {
    key: 'h',
    short: 'H',
    fullName: 'Hundreds',
    value: 100,
    valueLabel: '100',
    cardBg: 'bg-orange-50 hover:bg-orange-100',
    cardBorder: 'border-orange-300',
    textColor: 'text-orange-900',
    reelActiveBg: 'bg-orange-50',
    reelActiveBorder: 'border-orange-400',
    reelText: 'text-orange-700',
    chipBg: 'bg-orange-100',
    chipBorder: 'border-orange-300',
  },
  {
    key: 't',
    short: 'T',
    fullName: 'Tens',
    value: 10,
    valueLabel: '10',
    cardBg: 'bg-sky-50 hover:bg-sky-100',
    cardBorder: 'border-sky-300',
    textColor: 'text-sky-900',
    reelActiveBg: 'bg-sky-50',
    reelActiveBorder: 'border-sky-400',
    reelText: 'text-sky-700',
    chipBg: 'bg-sky-100',
    chipBorder: 'border-sky-300',
  },
  {
    key: 'o',
    short: 'O',
    fullName: 'Ones',
    value: 1,
    valueLabel: '1',
    cardBg: 'bg-pink-50 hover:bg-pink-100',
    cardBorder: 'border-pink-300',
    textColor: 'text-pink-900',
    reelActiveBg: 'bg-pink-50',
    reelActiveBorder: 'border-pink-400',
    reelText: 'text-pink-700',
    chipBg: 'bg-pink-100',
    chipBorder: 'border-pink-300',
  },
];

// NCERT PDF p.3-4 exact token table values
const NCERT_TOKEN_TARGETS = [10001, 10010, 10024, 10458, 11214, 13520, 20000, 45867];

interface TokenGameLevel {
  target: number;
  wordName: string;
  targetCounts: Record<PlaceKey, number>;
}

const GAME_LEVELS: TokenGameLevel[] = NCERT_TOKEN_TARGETS.map((target) => ({
  target,
  wordName: numberToWords(target),
  targetCounts: {
    tth: Math.floor(target / 10000),
    th: Math.floor((target % 10000) / 1000),
    h: Math.floor((target % 1000) / 100),
    t: Math.floor((target % 100) / 10),
    o: target % 10,
  },
}));

const EMPTY_COUNTS: Record<PlaceKey, number> = { tth: 0, th: 0, h: 0, t: 0, o: 0 };

const TABLE_MCQ_QUESTIONS = [
  {
    promptPrefix: 'Which number has ',
    highlight: '1 TTh, 1 Th, 2 H, 1 T, 4 O',
    promptSuffix: '?',
    options: ['1,124', '11,214', '11,241', '12,114'],
    correctAnswer: '11,214',
    successNote: '1 TTh, 1 Th, 2 H, 1 T, 4 O makes 11,214.',
    isNumericOptions: true,
  },
  {
    promptPrefix: 'How do we write ',
    highlight: '11,214',
    promptSuffix: ' in words?',
    options: [
      'Eleven thousand two hundred forty',
      'Eleven thousand two hundred fourteen',
      'One thousand two hundred fourteen',
      'Eleven thousand one hundred twenty-four',
    ],
    correctAnswer: 'Eleven thousand two hundred fourteen',
    successNote: '11,214 is written as Eleven thousand two hundred fourteen.',
    isNumericOptions: false,
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Thirteen thousand five hundred twenty',
    promptSuffix: ' in numbers?',
    options: ['1,352', '13,502', '13,520', '31,520'],
    correctAnswer: '13,520',
    successNote: 'Thirteen thousand five hundred twenty is written as 13,520.',
    isNumericOptions: true,
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Twenty thousand',
    promptSuffix: ' in numbers?',
    options: ['2,000', '20,000', '20,002', '200,000'],
    correctAnswer: '20,000',
    successNote: 'Twenty thousand is written as 20,000.',
    isNumericOptions: true,
  },
  {
    promptPrefix: 'How do we write ',
    highlight: '45,867',
    promptSuffix: ' in words?',
    options: [
      'Forty-five thousand eight hundred seventy-six',
      'Fifty-four thousand eight hundred sixty-seven',
      'Forty-five thousand eight hundred sixty-seven',
      'Four thousand five hundred eighty-seven',
    ],
    correctAnswer: 'Forty-five thousand eight hundred sixty-seven',
    successNote: '45,867 is written as Forty-five thousand eight hundred sixty-seven.',
    isNumericOptions: false,
  },
];

const TABLE_COMMA_ROUNDS = [
  { raw: '11214', formatted: '11,214', words: 'Eleven thousand two hundred fourteen', correctGapIndex: 1 },
  { raw: '13520', formatted: '13,520', words: 'Thirteen thousand five hundred twenty', correctGapIndex: 1 },
  { raw: '20000', formatted: '20,000', words: 'Twenty thousand', correctGapIndex: 1 },
  { raw: '45867', formatted: '45,867', words: 'Forty-five thousand eight hundred sixty-seven', correctGapIndex: 1 },
  { raw: '38915', formatted: '38,915', words: 'Thirty-eight thousand nine hundred fifteen', correctGapIndex: 1 },
  { raw: '89104', formatted: '89,104', words: 'Eighty-nine thousand one hundred four', correctGapIndex: 1 },
];

export const Page5: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  // Slide 2: Token Machine state
  const [levelIdx, setLevelIdx] = useState(0);
  const [solvedTokenLevels, setSolvedTokenLevels] = useState<number[]>([]);
  const [counts, setCounts] = useState<Record<PlaceKey, number>>({ ...EMPTY_COUNTS });
  const [checkStatus, setCheckStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [checkedTotal, setCheckedTotal] = useState<number | null>(null);
  const [shakeDisplay, setShakeDisplay] = useState(false);

  // Slide 3: MCQ state
  const [mcqIdx, setMcqIdx] = useState(0);
  const [solvedMcqs, setSolvedMcqs] = useState<number[]>([]);
  const [mcqWrongOpt, setMcqWrongOpt] = useState<string | null>(null);
  const [mcqShakeOpt, setMcqShakeOpt] = useState<string | null>(null);

  // Slide 4: Comma Placement state
  const [commaIdx, setCommaIdx] = useState(0);
  const [solvedCommas, setSolvedCommas] = useState<number[]>([]);
  const [wrongGapIdx, setWrongGapIdx] = useState<number | null>(null);
  const [commaHint, setCommaHint] = useState('');

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      stopTimer();
    };
  }, [setMascotVisible, stopTimer]);

  const currentLevel = GAME_LEVELS[levelIdx];
  const currentTotal =
    counts.tth * 10000 + counts.th * 1000 + counts.h * 100 + counts.t * 10 + counts.o;

  const markSlideDone = (s: number) => {
    setCompletedSlides((prev) => (prev.includes(s) ? prev : [...prev, s]));
  };

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setCounts({ ...currentLevel.targetCounts });
      setCheckStatus('correct');
      setCheckedTotal(currentLevel.target);
      setSolvedTokenLevels((prev) => (prev.includes(levelIdx) ? prev : [...prev, levelIdx]));
    } else if (slide === 3) {
      setSolvedMcqs((prev) => (prev.includes(mcqIdx) ? prev : [...prev, mcqIdx]));
      setMcqWrongOpt(null);
    } else if (slide === 4) {
      setSolvedCommas((prev) => (prev.includes(commaIdx) ? prev : [...prev, commaIdx]));
      setWrongGapIdx(null);
      setCommaHint('');
    }
  }, [revealAnswers, slide, currentLevel, levelIdx, mcqIdx, commaIdx]);

  const selectSlide = (s: number) => {
    setSlide(s);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setLevelIdx(0);
      setSolvedTokenLevels([]);
      setCounts({ ...EMPTY_COUNTS });
      setCheckStatus('idle');
      setCheckedTotal(null);
      setMcqIdx(0);
      setSolvedMcqs([]);
      setCommaIdx(0);
      setSolvedCommas([]);
      setCompletedSlides([]);
    } else if (slide === 2) {
      setCounts({ ...EMPTY_COUNTS });
      setCheckStatus('idle');
      setCheckedTotal(null);
      setSolvedTokenLevels((prev) => prev.filter((i) => i !== levelIdx));
    } else if (slide === 3) {
      setSolvedMcqs((prev) => prev.filter((i) => i !== mcqIdx));
      setMcqWrongOpt(null);
    } else if (slide === 4) {
      setSolvedCommas((prev) => prev.filter((i) => i !== commaIdx));
      setWrongGapIdx(null);
      setCommaHint('');
    }
  };

  const isTokenSolved = checkStatus === 'correct' || solvedTokenLevels.includes(levelIdx);

  const handleLaunchToken = (key: PlaceKey) => {
    if (isTokenSolved || counts[key] >= 9) return;
    setCounts((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    if (checkStatus !== 'idle') {
      setCheckStatus('idle');
      setCheckedTotal(null);
    }
  };

  const handleRemoveToken = (key: PlaceKey) => {
    if (isTokenSolved || counts[key] <= 0) return;
    setCounts((prev) => ({ ...prev, [key]: prev[key] - 1 }));
    if (checkStatus !== 'idle') {
      setCheckStatus('idle');
      setCheckedTotal(null);
    }
  };

  const handleCheckNumber = () => {
    if (isTokenSolved || currentTotal === 0) return;
    setCheckedTotal(currentTotal);
    if (currentTotal === currentLevel.target) {
      setCheckStatus('correct');
      setSolvedTokenLevels((prev) => (prev.includes(levelIdx) ? prev : [...prev, levelIdx]));
      if (levelIdx === GAME_LEVELS.length - 1) markSlideDone(2);
    } else {
      setCheckStatus('wrong');
      setShakeDisplay(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setShakeDisplay(false), 380);
    }
  };

  const currentMcq = TABLE_MCQ_QUESTIONS[mcqIdx];
  const isMcqSolved = solvedMcqs.includes(mcqIdx) || revealAnswers;

  const handleMcqPick = (opt: string) => {
    if (isMcqSolved) return;
    if (opt === currentMcq.correctAnswer) {
      setSolvedMcqs((prev) => [...prev, mcqIdx]);
      setMcqWrongOpt(null);
      setMcqShakeOpt(null);
      if (mcqIdx === TABLE_MCQ_QUESTIONS.length - 1) markSlideDone(3);
    } else {
      setMcqWrongOpt(opt);
      setMcqShakeOpt(opt);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setMcqShakeOpt(null), 500);
    }
  };

  const currentCommaRound = TABLE_COMMA_ROUNDS[commaIdx];
  const isCommaSolved = solvedCommas.includes(commaIdx) || revealAnswers;

  const handleGapClick = (gapIdx: number) => {
    if (isCommaSolved) return;
    if (gapIdx === currentCommaRound.correctGapIndex) {
      setSolvedCommas((prev) => [...prev, commaIdx]);
      setWrongGapIdx(null);
      setCommaHint('');
      if (commaIdx === TABLE_COMMA_ROUNDS.length - 1) {
        markSlideDone(4);
        markCompleted('page-5');
      }
    } else {
      setWrongGapIdx(gapIdx);
      setCommaHint('Wrong! Count 3 digits from the right and place the comma.');
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setWrongGapIdx(null), 650);
    }
  };

  const effectiveShowAnswer = showAnswer || revealAnswers;

  let clueText = '';
  let answerText = '';
  if (slide === 2) {
    clueText = `Match each digit of ${formatNumber(currentLevel.target)} to its column (TTh, Th, H, T, O).`;
    answerText = `${formatNumber(currentLevel.target)} = ${currentLevel.targetCounts.tth} TTh, ${currentLevel.targetCounts.th} Th, ${currentLevel.targetCounts.h} H, ${currentLevel.targetCounts.t} T, ${currentLevel.targetCounts.o} O (${currentLevel.wordName}).`;
  } else if (slide === 3) {
    clueText = 'Check the digits in each place column carefully before choosing.';
    answerText = currentMcq.successNote;
  } else if (slide === 4) {
    clueText = 'Count 3 digits from the right (Ones, Tens, Hundreds) and put the comma before Thousands.';
    answerText = `${currentCommaRound.formatted} — ${currentCommaRound.words}.`;
  }

  let statusText = 'Tap Start Game to build numbers beyond 10,000 using tokens.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let dockMood: MascotMood = 'wave';
  let actionLabel = 'Start Game';
  let onAction = () => selectSlide(2);
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (levelIdx > 0) {
        setLevelIdx((p) => p - 1);
        setCounts({ ...EMPTY_COUNTS });
        setCheckStatus('idle');
        setCheckedTotal(null);
      } else {
        selectSlide(1);
      }
    };
    if (isTokenSolved) {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = `Correct! ${formatNumber(currentLevel.target)} is "${currentLevel.wordName}".`;
      if (levelIdx < GAME_LEVELS.length - 1) {
        actionLabel = 'Next Step';
        onAction = () => {
          setLevelIdx((p) => p + 1);
          setCounts({ ...EMPTY_COUNTS });
          setCheckStatus('idle');
          setCheckedTotal(null);
        };
      } else {
        actionLabel = 'Next Slide';
        onAction = () => {
          markSlideDone(2);
          selectSlide(3);
        };
      }
    } else if (checkStatus === 'wrong' && checkedTotal !== null) {
      statusTone = 'error';
      dockMood = 'sad';
      statusText = `You built ${formatNumber(checkedTotal)} (${numberToWords(checkedTotal)}) — adjust tokens and check again!`;
      actionLabel = 'Check Number';
      onAction = handleCheckNumber;
    } else {
      dockMood = currentTotal > 0 ? 'happy' : 'curious';
      statusText = `Level ${levelIdx + 1} of ${GAME_LEVELS.length}: tap tokens to build ${formatNumber(currentLevel.target)}.`;
      actionLabel = currentTotal > 0 ? 'Check Number' : levelIdx < GAME_LEVELS.length - 1 ? 'Next Step' : 'Next Slide';
      onAction =
        currentTotal > 0
          ? handleCheckNumber
          : levelIdx < GAME_LEVELS.length - 1
          ? () => setLevelIdx((p) => p + 1)
          : () => selectSlide(3);
    }
  } else if (slide === 3) {
    onPrevious = () => {
      if (mcqIdx > 0) {
        setMcqIdx((p) => p - 1);
        setMcqWrongOpt(null);
      } else {
        selectSlide(2);
      }
    };
    if (isMcqSolved) {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = `Great! ${currentMcq.successNote}`;
    } else if (mcqWrongOpt) {
      statusTone = 'error';
      dockMood = 'sad';
      statusText = 'Not quite right — check the TTh, Th, H, T, O places and try again!';
    } else {
      dockMood = 'curious';
      statusText = `Question ${mcqIdx + 1} of ${TABLE_MCQ_QUESTIONS.length} — select the matching answer.`;
    }
    if (mcqIdx < TABLE_MCQ_QUESTIONS.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => {
        setMcqIdx((p) => p + 1);
        setMcqWrongOpt(null);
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
      if (commaIdx > 0) {
        setCommaIdx((p) => p - 1);
        setWrongGapIdx(null);
        setCommaHint('');
      } else {
        selectSlide(3);
      }
    };
    if (isCommaSolved) {
      statusTone = 'success';
      dockMood = 'dance';
      statusText = `Great! ${currentCommaRound.formatted} is read as ${currentCommaRound.words}.`;
    } else if (commaHint) {
      statusTone = 'error';
      dockMood = 'sad';
      statusText = commaHint;
    } else {
      dockMood = 'curious';
      statusText = `Question ${commaIdx + 1} of ${TABLE_COMMA_ROUNDS.length} — tap the comma spot in ${currentCommaRound.raw}.`;
    }
    if (commaIdx < TABLE_COMMA_ROUNDS.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => {
        setCommaIdx((p) => p + 1);
        setWrongGapIdx(null);
        setCommaHint('');
      };
    } else {
      actionLabel = 'Next Page';
      onAction = () => {
        markSlideDone(4);
        markCompleted('page-5');
        nextTopic();
      };
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-5"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? 'Token Machine'
            : slide === 3
            ? 'Table Quiz'
            : 'Comma Practice'
        }
        totalSlides={4}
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
          badgeText="Beyond 10,000 · Book p. 3–4"
          title="Are You Ready to Play the Token Game?"
          description="Let us represent numbers beyond 10,000 — from 10,001 and 11,214 to 45,867 — using 10,000, 1,000, 100, 10, and 1 tokens!"
          mascotMood="wave"
          visual={
            <div className="grid grid-cols-2 gap-2.5 p-4 rounded-2xl bg-white/90 border border-slate-200 w-72 text-center">
              {['10,001', '11,214', '20,000', '45,867'].map((n) => (
                <div
                  key={n}
                  className="py-2.5 px-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 font-bold text-lg tabular-nums"
                >
                  {n}
                </div>
              ))}
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <QuestionHeader>
            Represent {formatNumber(currentLevel.target)} ({currentLevel.wordName}) using tokens.
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex flex-col gap-2">
            <div
              className={`flex-1 min-h-0 bg-white/95 border-2 rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                isTokenSolved
                  ? 'border-emerald-400'
                  : checkStatus === 'wrong'
                  ? 'border-rose-300'
                  : 'border-slate-200'
              }`}
            >
              {/* 5 Place-Value Reels */}
              <motion.div
                animate={shakeDisplay ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
                transition={{ duration: 0.34 }}
                className="flex-1 min-h-0 rounded-2xl border border-slate-200 bg-slate-50/75 p-4 flex flex-col justify-between"
              >
                <div className="flex items-center justify-center gap-3 pt-1">
                  {TOKEN_PLACES.map((place, idx) => {
                    const digit = counts[place.key];
                    const isNonZero = digit > 0;
                    const isPartOfNumber = currentTotal >= place.value;

                    return (
                      <React.Fragment key={place.key}>
                        <div className="flex-1 max-w-[165px]">
                          <div
                            className={`rounded-xl border-2 py-2.5 px-2 text-center transition-colors ${
                              isTokenSolved
                                ? 'bg-white border-emerald-400'
                                : checkStatus === 'wrong'
                                ? 'bg-rose-50/70 border-rose-300'
                                : isNonZero
                                ? `${place.reelActiveBg} ${place.reelActiveBorder}`
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="text-sm font-bold text-slate-500">{place.short}</div>
                            <div className="h-14 flex items-center justify-center">
                              <span
                                className={`text-5xl font-bold tabular-nums leading-none ${
                                  isTokenSolved
                                    ? 'text-emerald-700'
                                    : checkStatus === 'wrong' && isNonZero
                                    ? 'text-rose-600'
                                    : isNonZero
                                    ? place.reelText
                                    : isPartOfNumber
                                    ? 'text-slate-900'
                                    : 'text-slate-300'
                                }`}
                              >
                                {digit}
                              </span>
                            </div>
                            <div className="text-xs font-medium text-slate-600">
                              {place.fullName}
                            </div>
                          </div>
                        </div>

                        {idx === 1 && (
                          <span
                            className={`text-4xl font-bold pb-2 ${
                              isTokenSolved
                                ? 'text-emerald-600'
                                : currentTotal >= 1000
                                ? 'text-slate-900'
                                : 'text-slate-300'
                            }`}
                          >
                            ,
                          </span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Live Addition Equation */}
                <div className="flex flex-col items-center justify-center text-center py-2">
                  {currentTotal === 0 ? (
                    <span className="text-lg font-medium text-slate-500">
                      Tap token cards below to add tokens, then click Check Number
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-baseline justify-center gap-2 text-2xl font-bold tabular-nums">
                      {TOKEN_PLACES.filter((p) => counts[p.key] > 0).map((p, i, arr) => (
                        <React.Fragment key={p.key}>
                          {i > 0 && <span className="text-slate-400 text-xl">+</span>}
                          <span className={p.reelText}>{formatNumber(counts[p.key] * p.value)}</span>
                          {arr.length > 1 && i === arr.length - 1 && (
                            <span className="text-slate-400 text-xl">=</span>
                          )}
                        </React.Fragment>
                      ))}
                      <span
                        className={`text-3xl ${
                          isTokenSolved
                            ? 'text-emerald-700'
                            : checkStatus === 'wrong'
                            ? 'text-rose-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {formatNumber(currentTotal)}
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Lower Zone: 5 Token Cards */}
              <div className="flex items-center justify-center gap-3 shrink-0">
                {TOKEN_PLACES.map((token) => {
                  const count = counts[token.key];
                  const isDisabled = isTokenSolved || count >= 9;

                  return (
                    <div key={token.key} className="relative flex-1 max-w-[210px]">
                      <button
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleLaunchToken(token.key)}
                        className={`w-full py-3.5 px-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition-colors ${token.cardBg} ${token.cardBorder} ${
                          isDisabled ? 'opacity-60 cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className={`text-2xl font-bold tabular-nums leading-none ${token.textColor}`}>
                          {token.valueLabel}
                        </span>
                        <span className="text-sm font-semibold text-slate-700 mt-1">
                          {token.short} · {token.fullName}
                        </span>
                        <span className="text-xs font-medium text-slate-500 tabular-nums">
                          {count > 0 ? `${count} added` : 'Tap to add'}
                        </span>
                      </button>

                      {count > 0 && !isTokenSolved && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveToken(token.key);
                          }}
                          aria-label={`Remove one ${token.valueLabel} token`}
                          className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-slate-600 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Minus size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <StepDots
              total={GAME_LEVELS.length}
              current={levelIdx}
              completed={solvedTokenLevels}
              onSelect={(idx) => {
                setLevelIdx(idx);
                setCounts({ ...EMPTY_COUNTS });
                setCheckStatus('idle');
                setCheckedTotal(null);
              }}
            />
          </div>
        </>
      )}

      {slide === 3 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-7 px-4">
          <QuestionHeader centered>
            {currentMcq.promptPrefix}
            <span className="text-blue-600 tabular-nums">{currentMcq.highlight}</span>
            {currentMcq.promptSuffix}
          </QuestionHeader>

          <div className="w-full max-w-3xl grid grid-cols-2 gap-4">
            {currentMcq.options.map((opt) => {
              const isCorrect = opt === currentMcq.correctAnswer;
              const isWrong = mcqWrongOpt === opt;
              const isShaking = mcqShakeOpt === opt;

              return (
                <motion.button
                  key={opt}
                  type="button"
                  disabled={isMcqSolved}
                  onClick={() => handleMcqPick(opt)}
                  animate={isShaking ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`px-6 py-5 rounded-2xl border-2 font-semibold transition-colors ${
                    currentMcq.isNumericOptions ? 'text-3xl tabular-nums' : 'text-lg'
                  } ${
                    isMcqSolved && isCorrect
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                      : isWrong
                      ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                      : isMcqSolved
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
            total={TABLE_MCQ_QUESTIONS.length}
            current={mcqIdx}
            completed={solvedMcqs}
            onSelect={(idx) => {
              setMcqIdx(idx);
              setMcqWrongOpt(null);
            }}
          />
        </div>
      )}

      {slide === 4 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6 px-4">
          <QuestionHeader centered>
            Where does the comma go in {currentCommaRound.raw}?
          </QuestionHeader>

          <AnimatePresence mode="wait">
            <motion.div
              key={`p5-c-${commaIdx}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-2xl"
            >
              <CommaPlacementBox
                compact
                roundKey={`p5-${commaIdx}`}
                raw={currentCommaRound.raw}
                formatted={currentCommaRound.formatted}
                words={currentCommaRound.words}
                correctGapIndex={currentCommaRound.correctGapIndex}
                solved={isCommaSolved}
                wrongGapIdx={wrongGapIdx}
                hint={commaHint}
                onGapClick={handleGapClick}
              />
            </motion.div>
          </AnimatePresence>

          <StepDots
            total={TABLE_COMMA_ROUNDS.length}
            current={commaIdx}
            completed={solvedCommas}
            onSelect={(idx) => {
              setCommaIdx(idx);
              setWrongGapIdx(null);
              setCommaHint('');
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
        onPrevious={onPrevious}
      />
    </LessonStage>
  );
};

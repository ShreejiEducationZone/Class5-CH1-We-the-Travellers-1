import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  StepDots,
  BottomActionDock,
} from '../ui/LessonLayout';

type PlaceKey = 'TTh' | 'Th' | 'H' | 'T' | 'O';

interface PlaceColumn {
  key: PlaceKey;
  fullName: string;
  multiplier: number;
  val9990: number;
  val49014: number;
  summary: string;
}

const PLACE_COLUMNS: PlaceColumn[] = [
  {
    key: 'TTh',
    fullName: 'Ten Thousands',
    multiplier: 10000,
    val9990: 0,
    val49014: 4,
    summary:
      'In Ten Thousands (TTh), 49,014 has 4 (= 40,000) while 9,990 has 0 (= 0). Since 40,000 > 0, 49,014 is much greater!',
  },
  {
    key: 'Th',
    fullName: 'Thousands',
    multiplier: 1000,
    val9990: 9,
    val49014: 9,
    summary: 'The 9 in 9,990 sits in Thousands (= 9,000), which is far smaller than 40,000.',
  },
  {
    key: 'H',
    fullName: 'Hundreds',
    multiplier: 100,
    val9990: 9,
    val49014: 0,
    summary: '900 vs 0 — smaller places only matter if all higher places on the left are equal.',
  },
  {
    key: 'T',
    fullName: 'Tens',
    multiplier: 10,
    val9990: 9,
    val49014: 1,
    summary: '90 vs 10 — Tens are much smaller than Ten Thousands.',
  },
  {
    key: 'O',
    fullName: 'Ones',
    multiplier: 1,
    val9990: 0,
    val49014: 4,
    summary: '0 vs 4 — always start comparing from the leftmost (highest) place value.',
  },
];

interface NumberLineSpec {
  id: number;
  title: string;
  values: number[];
  givenIndices: number[];
  compareA: { value: number };
  compareB: { value: number };
  clue: string;
  takeaway: string;
}

const NUMBER_LINES: NumberLineSpec[] = [
  {
    id: 1,
    title: 'Line 1 · Compare 9,990 & 49,014 (+5,000)',
    values: [5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000, 45000, 50000],
    givenIndices: [0, 1, 9],
    compareA: { value: 9990 },
    compareB: { value: 49014 },
    clue: 'Each tick increases by 5,000: 5,000 → 10,000 → 15,000 → 20,000...',
    takeaway: '9,990 sits just before 10,000, while 49,014 sits near 50,000!',
  },
  {
    id: 2,
    title: 'Line 2 · Missing Middle Numbers (+5,000)',
    values: [15000, 20000, 25000, 30000, 35000, 40000, 45000, 50000, 55000, 60000],
    givenIndices: [0, 2, 5, 8, 9],
    compareA: { value: 19800 },
    compareB: { value: 54900 },
    clue: 'Look at 55,000 and 60,000 at the end — each step adds 5,000.',
    takeaway: '19,800 sits just before 20,000, while 54,900 sits near 55,000!',
  },
  {
    id: 3,
    title: 'Line 3 · Count Forward by 1,000',
    values: [21000, 22000, 23000, 24000, 25000, 26000, 27000, 28000, 29000, 30000],
    givenIndices: [0, 1, 2],
    compareA: { value: 23500 },
    compareB: { value: 29400 },
    clue: '21,000 → 22,000 → 23,000: every step adds 1,000.',
    takeaway: '23,500 is halfway between 23,000 and 24,000, while 29,400 is near 30,000!',
  },
  {
    id: 4,
    title: 'Line 4 · Step Forward by 2,000',
    values: [42000, 44000, 46000, 48000, 50000, 52000, 54000, 56000, 58000, 60000],
    givenIndices: [1, 4, 7],
    compareA: { value: 43100 },
    compareB: { value: 58750 },
    clue: 'From 44,000 to 50,000 takes 3 equal jumps — each step adds 2,000.',
    takeaway: '43,100 lies between 42,000 and 44,000, while 58,750 lies near 60,000!',
  },
];

const valueToPercent = (val: number, minVal: number, maxVal: number) =>
  Math.max(0, Math.min(100, ((val - minVal) / (maxVal - minVal)) * 100));
const fmt = (n: number) => n.toLocaleString('en-IN');

export const Page9: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [choice, setChoice] = useState<'right' | 'wrong' | null>(null);
  const [activePlace, setActivePlace] = useState<PlaceKey>('TTh');
  const [nlIdx, setNlIdx] = useState(0);
  const [revealedBoxes, setRevealedBoxes] = useState<Record<number, boolean>>({});

  const currentLine = NUMBER_LINES[nlIdx];
  const givenSet = new Set(currentLine.givenIndices);
  const blankIndices = currentLine.values.map((_, i) => i).filter((i) => !givenSet.has(i));
  const minLineVal = currentLine.values[0];
  const maxLineVal = currentLine.values[currentLine.values.length - 1];
  const selectedCol = PLACE_COLUMNS.find((c) => c.key === activePlace) ?? PLACE_COLUMNS[0];

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => stopTimer();
  }, [setMascotVisible, stopTimer]);

  const effectiveShowAnswer = showAnswer || revealAnswers;
  const allBoxesRevealed = blankIndices.every((idx) => revealedBoxes[idx] || effectiveShowAnswer);

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setChoice(null);
      setActivePlace('TTh');
      setNlIdx(0);
      setRevealedBoxes({});
      setCompletedSlides([]);
    } else if (slide === 2) {
      setChoice(null);
    } else if (slide === 3) {
      setActivePlace('TTh');
    } else {
      setRevealedBoxes({});
    }
  };

  let clueText = '';
  let answerText = '';
  if (slide === 2) {
    clueText = 'Count the number of digits in 9,990 vs 49,014 — which one reaches Ten Thousands?';
    answerText = 'The student is wrong! 49,014 is a 5-digit number (40,000+), while 9,990 is a 4-digit number (< 10,000).';
  } else if (slide === 3) {
    clueText = 'Start from the leftmost column (TTh) and compare 0 Ten Thousands vs 4 Ten Thousands.';
    answerText = '49,014 > 9,990 because 4 Ten Thousands (40,000) > 0 Ten Thousands.';
  } else if (slide === 4) {
    clueText = currentLine.clue;
    answerText = currentLine.values.map(fmt).join(' · ');
  }

  let statusText = 'Tap Start Activity to examine the claim 9,990 > 49,014.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let mascotMood: 'wave' | 'idle' | 'happy' | 'sad' | 'dance' = 'idle';
  let actionLabel = 'Start Activity';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => setSlide(1);
    if (choice === 'wrong') {
      statusTone = 'success';
      statusText = 'Correct! 9,990 has 4 digits while 49,014 has 5 digits — place value matters!';
      mascotMood = 'happy';
    } else if (choice === 'right') {
      statusTone = 'error';
      statusText = 'Not quite! Look at how many digits each number has.';
      mascotMood = 'sad';
    } else {
      statusText = 'Decide whether the student’s claim (9,990 > 49,014) is right or wrong.';
    }
    actionLabel = 'Next Slide';
    onAction = () => {
      setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
      setSlide(3);
      setShowClue(false);
      setShowAnswer(false);
    };
  } else if (slide === 3) {
    onPrevious = () => setSlide(2);
    statusTone = 'success';
    statusText = 'Therefore, 49,014 > 9,990. Tap any place column above to compare values.';
    mascotMood = 'happy';
    actionLabel = 'Next Slide';
    onAction = () => {
      setCompletedSlides((prev) => (prev.includes(3) ? prev : [...prev, 3]));
      setNlIdx(0);
      setRevealedBoxes({});
      setSlide(4);
      setShowClue(false);
      setShowAnswer(false);
    };
  } else if (slide === 4) {
    onPrevious = () => {
      if (nlIdx > 0) {
        setNlIdx(nlIdx - 1);
        setRevealedBoxes({});
      } else {
        setSlide(3);
      }
    };
    if (allBoxesRevealed) {
      statusTone = 'success';
      statusText = currentLine.takeaway;
      mascotMood = 'dance';
    } else {
      statusText = 'Tap each "?" box under the number line to reveal its value.';
    }
    if (nlIdx < NUMBER_LINES.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => {
        setNlIdx(nlIdx + 1);
        setRevealedBoxes({});
        setShowClue(false);
        setShowAnswer(false);
      };
    } else {
      actionLabel = 'Next Page';
      onAction = () => {
        markCompleted('page-9');
        nextTopic();
      };
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-9"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? 'Think & Decide'
            : slide === 3
            ? 'Place Value Chart'
            : currentLine.title
        }
        totalSlides={4}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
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
          badgeText="Let Us Do · Q4 · Book p. 7"
          title="Compare 9,990 and 49,014"
          description="A student says 9,990 is greater than 49,014 as 9 is greater than 4. Let's check why place value and the number line prove otherwise!"
          mascotMood="wave"
          visual={
            <div className="p-5 rounded-2xl bg-white/95 border border-slate-200 flex items-center gap-4">
              <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-center">
                <div className="text-2xl font-bold text-rose-700 tabular-nums">9,990</div>
                <div className="text-sm font-medium text-slate-600">4 digits</div>
              </div>
              <span className="text-2xl font-bold text-slate-400">vs</span>
              <div className="px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-center">
                <div className="text-2xl font-bold text-blue-700 tabular-nums">49,014</div>
                <div className="text-sm font-medium text-slate-600">5 digits</div>
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6 px-4">
          <QuestionHeader centered>
            A student says 9,990 is greater than 49,014 as 9 is greater than 4. Is the student right or wrong? Why or why not?
          </QuestionHeader>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setChoice('right')}
              className={`min-w-[200px] px-6 py-4 rounded-2xl border-2 text-lg font-bold transition-colors cursor-pointer ${
                choice === 'right'
                  ? 'bg-rose-50 border-rose-500 text-rose-700'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              Student is Right
            </button>
            <button
              type="button"
              onClick={() => setChoice('wrong')}
              className={`min-w-[200px] px-6 py-4 rounded-2xl border-2 text-lg font-bold transition-colors cursor-pointer ${
                choice === 'wrong'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              Student is Wrong
            </button>
          </div>

          {choice && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-2xl flex flex-col items-center gap-4"
            >
              <div
                className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl border text-base font-bold ${
                  choice === 'wrong'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {choice === 'wrong' ? (
                  <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                ) : (
                  <XCircle size={20} className="text-rose-600 shrink-0" />
                )}
                <span>
                  {choice === 'wrong'
                    ? 'Right! Look at the digit positions (Place Value):'
                    : 'Not quite! We must compare digit positions (Place Value), not just first digits:'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 w-full">
                <div className="bg-white rounded-2xl border border-rose-200 p-4 text-center">
                  <p className="text-3xl font-bold text-rose-600 tabular-nums mb-1">9,990</p>
                  <p className="text-base font-medium text-slate-600">
                    Only <strong className="text-slate-900">4 digits</strong> (up to Thousands)
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-blue-200 p-4 text-center">
                  <p className="text-3xl font-bold text-blue-600 tabular-nums mb-1">49,014</p>
                  <p className="text-base font-medium text-slate-600">
                    Has <strong className="text-slate-900">5 digits</strong> (up to Ten Thousands)
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            Compare both numbers in the Place Value Chart — tap any column (TTh to O).
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex flex-col justify-center gap-4 max-w-4xl mx-auto w-full">
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="grid grid-cols-6 border-b border-slate-200 bg-slate-100/90">
                <div className="py-3 px-3 text-sm font-bold text-slate-700 flex items-center justify-center">
                  Place
                </div>
                {PLACE_COLUMNS.map((col) => {
                  const isSelected = activePlace === col.key;
                  return (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => setActivePlace(col.key)}
                      className={`py-3 text-base font-bold border-l border-slate-200 transition-colors cursor-pointer ${
                        isSelected ? 'bg-blue-600 text-white' : 'hover:bg-blue-50 text-slate-900'
                      }`}
                    >
                      {col.key}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-6 border-b border-slate-200">
                <div className="py-3.5 px-3 text-lg font-bold text-rose-700 bg-rose-50/50 tabular-nums flex items-center justify-center">
                  9,990
                </div>
                {PLACE_COLUMNS.map((col) => {
                  const isSelected = activePlace === col.key;
                  return (
                    <button
                      key={`row1-${col.key}`}
                      type="button"
                      onClick={() => setActivePlace(col.key)}
                      className={`py-3.5 text-2xl font-bold tabular-nums border-l border-slate-200 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-rose-50 text-rose-700'
                          : col.key === 'TTh'
                          ? 'text-slate-400 hover:bg-slate-50'
                          : 'text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      {col.val9990}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-6">
                <div className="py-3.5 px-3 text-lg font-bold text-blue-700 bg-blue-50/50 tabular-nums flex items-center justify-center">
                  49,014
                </div>
                {PLACE_COLUMNS.map((col) => {
                  const isSelected = activePlace === col.key;
                  return (
                    <button
                      key={`row2-${col.key}`}
                      type="button"
                      onClick={() => setActivePlace(col.key)}
                      className={`py-3.5 text-2xl font-bold tabular-nums border-l border-slate-200 transition-colors cursor-pointer ${
                        isSelected ? 'bg-blue-50 text-blue-700' : 'text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      {col.val49014}
                    </button>
                  );
                })}
              </div>
            </div>

            <motion.div
              key={selectedCol.key}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-blue-700">
                  {selectedCol.fullName} ({selectedCol.key})
                </span>
                <span className="text-sm font-medium text-slate-500 tabular-nums">
                  Each unit = {fmt(selectedCol.multiplier)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-rose-50/60 border border-rose-200">
                  <span className="text-sm font-semibold text-rose-700 tabular-nums">In 9,990</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    {selectedCol.val9990} × {fmt(selectedCol.multiplier)} = {fmt(selectedCol.val9990 * selectedCol.multiplier)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-blue-50/60 border border-blue-200">
                  <span className="text-sm font-semibold text-blue-700 tabular-nums">In 49,014</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    {selectedCol.val49014} × {fmt(selectedCol.multiplier)} = {fmt(selectedCol.val49014 * selectedCol.multiplier)}
                  </span>
                </div>
              </div>

              <p className="text-base text-slate-700">{selectedCol.summary}</p>
            </motion.div>
          </div>
        </>
      )}

      {slide === 4 && (
        <>
          <div className="flex items-center justify-between gap-4 shrink-0">
            <QuestionHeader>
              Use the number line below to find the position of the numbers. Fill in the blanks.
            </QuestionHeader>
            <StepDots
              total={NUMBER_LINES.length}
              current={nlIdx}
              onSelect={(idx) => {
                setNlIdx(idx);
                setRevealedBoxes({});
                setShowClue(false);
                setShowAnswer(false);
              }}
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center max-w-5xl mx-auto w-full gap-4">
            <div className="w-full bg-white rounded-2xl border border-slate-200 px-10 py-12">
              <div className="relative h-12 flex items-center">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-amber-600/85 rounded-full" />
                <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[6px] border-y-transparent border-r-[9px] border-r-amber-600/85" />
                <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[6px] border-y-transparent border-l-[9px] border-l-amber-600/85" />

                {currentLine.values.map((_, tickIdx) => {
                  const pct = (tickIdx / (currentLine.values.length - 1)) * 100;
                  return (
                    <div
                      key={tickIdx}
                      style={{ left: `${pct}%` }}
                      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[3px] h-7 bg-amber-600/85 rounded-full"
                    />
                  );
                })}

                {allBoxesRevealed && (
                  <>
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      style={{
                        left: `${valueToPercent(currentLine.compareA.value, minLineVal, maxLineVal)}%`,
                      }}
                      className="absolute -top-10 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                    >
                      <span className="px-2.5 py-0.5 rounded-md bg-rose-600 text-white text-sm font-bold tabular-nums whitespace-nowrap">
                        {fmt(currentLine.compareA.value)}
                      </span>
                      <div className="w-0.5 h-3.5 bg-rose-600" />
                      <div className="w-2.5 h-2.5 rounded-full bg-rose-600 border-2 border-white -mt-0.5" />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                      style={{
                        left: `${valueToPercent(currentLine.compareB.value, minLineVal, maxLineVal)}%`,
                      }}
                      className="absolute -top-10 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                    >
                      <span className="px-2.5 py-0.5 rounded-md bg-blue-600 text-white text-sm font-bold tabular-nums whitespace-nowrap">
                        {fmt(currentLine.compareB.value)}
                      </span>
                      <div className="w-0.5 h-3.5 bg-blue-600" />
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-600 border-2 border-white -mt-0.5" />
                    </motion.div>
                  </>
                )}
              </div>

              <div className="relative h-12 mt-3">
                {currentLine.values.map((val, tickIdx) => {
                  const pct = (tickIdx / (currentLine.values.length - 1)) * 100;
                  const isGiven = givenSet.has(tickIdx);
                  const isRevealed = isGiven || !!revealedBoxes[tickIdx] || effectiveShowAnswer;

                  if (isGiven) {
                    return (
                      <div
                        key={tickIdx}
                        style={{ left: `${pct}%` }}
                        className="absolute top-0 -translate-x-1/2 w-[72px] h-11 rounded-lg border-2 border-dashed border-amber-500/80 bg-amber-50/40 flex items-center justify-center text-[15px] font-bold text-slate-900 tabular-nums"
                      >
                        {fmt(val)}
                      </div>
                    );
                  }

                  return (
                    <button
                      key={tickIdx}
                      type="button"
                      onClick={() => setRevealedBoxes((prev) => ({ ...prev, [tickIdx]: true }))}
                      className={`absolute top-0 -translate-x-1/2 w-[72px] h-11 rounded-lg border-2 flex items-center justify-center text-[15px] font-bold tabular-nums transition-colors ${
                        isRevealed
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 cursor-default'
                          : 'border-dashed border-amber-500/80 bg-white hover:bg-amber-50 text-amber-700 cursor-pointer'
                      }`}
                      style={{ left: `${pct}%` }}
                    >
                      {isRevealed ? fmt(val) : '?'}
                    </button>
                  );
                })}
              </div>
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
    </LessonStage>
  );
};

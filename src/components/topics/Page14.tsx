import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';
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

interface PairLineSpec {
  option: string;
  start: number;
  mid: number;
  end: number;
  points: [number, number];
}

interface RoundingQnaItem {
  id: '2a' | '2b' | '2c' | '3a' | '3b' | '3c';
  tag: string;
  promptPrefix: string;
  highlight: string;
  promptSuffix: string;
  options: string[];
  correctAnswer: string;
  clueNote: string;
  successNote: string;
  pairLines?: PairLineSpec[];
}

const QNA_QUESTIONS: RoundingQnaItem[] = [
  {
    id: '2a',
    tag: 'Q2 (a)',
    promptPrefix: '2. (a) Which two numbers have the same ',
    highlight: 'nearest ten',
    promptSuffix: '?',
    options: ['42 and 44', '42 and 47', '34 and 38', '51 and 56'],
    correctAnswer: '42 and 44',
    clueNote: 'Check which pair lies on the same side of the halfway mark 45.',
    successNote: 'Both 42 and 44 have 40 as their nearest ten!',
    pairLines: [
      { option: '42 and 44', start: 40, mid: 45, end: 50, points: [42, 44] },
      { option: '42 and 47', start: 40, mid: 45, end: 50, points: [42, 47] },
      { option: '34 and 38', start: 30, mid: 35, end: 40, points: [34, 38] },
      { option: '51 and 56', start: 50, mid: 55, end: 60, points: [51, 56] },
    ],
  },
  {
    id: '2b',
    tag: 'Q2 (b)',
    promptPrefix: '2. (b) Which two numbers have the same ',
    highlight: 'nearest hundred',
    promptSuffix: '?',
    options: ['230 and 270', '315 and 342', '445 and 465', '620 and 680'],
    correctAnswer: '315 and 342',
    clueNote: 'Look for a pair where both numbers are below the halfway mark 350.',
    successNote: 'Both 315 and 342 have 300 as their nearest hundred!',
    pairLines: [
      { option: '230 and 270', start: 200, mid: 250, end: 300, points: [230, 270] },
      { option: '315 and 342', start: 300, mid: 350, end: 400, points: [315, 342] },
      { option: '445 and 465', start: 400, mid: 450, end: 500, points: [445, 465] },
      { option: '620 and 680', start: 600, mid: 650, end: 700, points: [620, 680] },
    ],
  },
  {
    id: '2c',
    tag: 'Q2 (c)',
    promptPrefix: '2. (c) Which two numbers have the same ',
    highlight: 'nearest thousand',
    promptSuffix: '?',
    options: ['2,300 and 2,700', '4,400 and 4,600', '5,120 and 5,480', '7,250 and 7,890'],
    correctAnswer: '5,120 and 5,480',
    clueNote: 'Both 5,120 and 5,480 sit below 5,500 on the number line.',
    successNote: 'Both 5,120 and 5,480 have 5,000 as their nearest thousand!',
    pairLines: [
      { option: '2,300 and 2,700', start: 2000, mid: 2500, end: 3000, points: [2300, 2700] },
      { option: '4,400 and 4,600', start: 4000, mid: 4500, end: 5000, points: [4400, 4600] },
      { option: '5,120 and 5,480', start: 5000, mid: 5500, end: 6000, points: [5120, 5480] },
      { option: '7,250 and 7,890', start: 7000, mid: 7500, end: 8000, points: [7250, 7890] },
    ],
  },
  {
    id: '3a',
    tag: 'Q3 (a)',
    promptPrefix: '3. (a) Which number has the same ',
    highlight: 'nearest ten and nearest hundred',
    promptSuffix: '?',
    options: ['426', '438', '402', '463'],
    correctAnswer: '402',
    clueNote: '402 is between 400 and 410, so its nearest ten is 400 and its nearest hundred is also 400.',
    successNote: 'For 402, the nearest ten is 400 and the nearest hundred is also 400!',
  },
  {
    id: '3b',
    tag: 'Q3 (b)',
    promptPrefix: '3. (b) Which number has the same ',
    highlight: 'nearest hundred and nearest thousand',
    promptSuffix: '?',
    options: ['3,025', '3,140', '3,620', '4,310'],
    correctAnswer: '3,025',
    clueNote: '3,025 is close to 3,000, so both its nearest hundred and nearest thousand are 3,000.',
    successNote: 'For 3,025, the nearest hundred is 3,000 and the nearest thousand is also 3,000!',
  },
  {
    id: '3c',
    tag: 'Q3 (c)',
    promptPrefix: '3. (c) Which number has the same ',
    highlight: 'nearest ten, hundred and thousand',
    promptSuffix: '?',
    options: ['2,030', '2,104', '2,003', '2,498'],
    correctAnswer: '2,003',
    clueNote: 'Look for a number within 4 units of 2,000 so even the nearest ten is 2,000.',
    successNote: 'For 2,003, the nearest ten, hundred, and thousand are all 2,000!',
  },
];

const fmt = (n: number) => n.toLocaleString('en-IN');

interface BareRulerProps {
  caption?: string;
  start: number;
  end: number;
  step: number;
  mid?: number;
  markers: Array<{
    value: number;
    label: string;
    optKey: string;
    labelOffsetY?: number;
  }>;
  hoveredOpt: string | null;
  solved: boolean;
  correctOpt: string;
}

const BareNumberLine: React.FC<BareRulerProps> = ({
  caption,
  start,
  end,
  step,
  mid,
  markers,
  hoveredOpt,
  solved,
  correctOpt,
}) => {
  const leftX = 36;
  const rightX = 444;
  const span = rightX - leftX;
  const lineY = 54;
  const toX = (val: number) => leftX + ((val - start) / (end - start)) * span;

  const ticks: number[] = [];
  for (let v = start; v <= end; v += step) {
    ticks.push(v);
  }

  return (
    <div className="w-full">
      {caption && (
        <div className="text-sm font-semibold text-slate-600 mb-0.5 pl-2">
          {caption}
        </div>
      )}
      <svg viewBox="0 0 480 90" className="w-full h-auto overflow-visible">
        <line
          x1={leftX - 8}
          y1={lineY}
          x2={rightX + 8}
          y2={lineY}
          stroke="#475569"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {ticks.map((v) => {
          const x = toX(v);
          const isEnd = v === start || v === end;
          const isMid = mid !== undefined && v === mid;
          const isMain = isEnd || isMid;

          return (
            <g key={v}>
              <line
                x1={x}
                y1={lineY - (isMain ? 7 : 4)}
                x2={x}
                y2={lineY + (isMain ? 10 : 6)}
                stroke={isMid ? '#94A3B8' : isEnd ? '#1E293B' : '#94A3B8'}
                strokeWidth={isMain ? '2' : '1.4'}
                strokeDasharray={isMid ? '3 2' : undefined}
              />
              {isMain && (
                <text
                  x={x}
                  y={lineY + 25}
                  textAnchor="middle"
                  fontSize={isEnd ? '12.5' : '11'}
                  fontWeight={isEnd ? '800' : '600'}
                  fill={isEnd ? '#0F172A' : '#64748B'}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmt(v)}
                </text>
              )}
            </g>
          );
        })}

        {markers.map((m) => {
          const x = toX(m.value);
          const isCorrect = m.optKey === correctOpt;
          const isHovered = hoveredOpt === m.optKey;
          const dotColor =
            solved && isCorrect
              ? '#059669'
              : isHovered
              ? '#2563EB'
              : solved
              ? '#CBD5E1'
              : '#1D4ED8';
          const textColor =
            solved && isCorrect
              ? '#065F46'
              : isHovered
              ? '#1D4ED8'
              : solved
              ? '#94A3B8'
              : '#1E293B';
          const dy = m.labelOffsetY ?? 0;

          return (
            <g key={`${m.optKey}-${m.value}`}>
              <line
                x1={x}
                y1={lineY}
                x2={x}
                y2={lineY - 14 + dy}
                stroke={dotColor}
                strokeWidth={isHovered || (solved && isCorrect) ? '2' : '1.4'}
              />
              <circle
                cx={x}
                cy={lineY}
                r={isHovered || (solved && isCorrect) ? 6.5 : 5}
                fill={dotColor}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <text
                x={x}
                y={lineY - 20 + dy}
                textAnchor="middle"
                fontSize={isHovered || (solved && isCorrect) ? '13.5' : '12'}
                fontWeight="800"
                fill={textColor}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const LeftNumberLineViz: React.FC<{
  item: RoundingQnaItem;
  hoveredOpt: string | null;
  solved: boolean;
}> = ({ item, hoveredOpt, solved }) => {
  if (item.pairLines) {
    return (
      <div className="w-full flex flex-col gap-1 py-1">
        {item.pairLines.map((line) => (
          <BareNumberLine
            key={line.option}
            start={line.start}
            end={line.end}
            step={(line.end - line.start) / 10}
            mid={line.mid}
            markers={[
              { value: line.points[0], label: fmt(line.points[0]), optKey: line.option },
              { value: line.points[1], label: fmt(line.points[1]), optKey: line.option },
            ]}
            hoveredOpt={hoveredOpt}
            solved={solved}
            correctOpt={item.correctAnswer}
          />
        ))}
      </div>
    );
  }

  if (item.id === '3a') {
    return (
      <div className="w-full flex flex-col gap-4 py-1">
        <BareNumberLine
          caption="Between 400 and 500 (tens ticked)"
          start={400}
          end={500}
          step={10}
          mid={450}
          markers={[
            { value: 402, label: '402', optKey: '402' },
            { value: 426, label: '426', optKey: '426', labelOffsetY: -12 },
            { value: 438, label: '438', optKey: '438' },
            { value: 463, label: '463', optKey: '463' },
          ]}
          hoveredOpt={hoveredOpt}
          solved={solved}
          correctOpt={item.correctAnswer}
        />
        <BareNumberLine
          caption="Zoom in on 400 to 410 (nearest ten check)"
          start={400}
          end={410}
          step={1}
          mid={405}
          markers={[{ value: 402, label: '402', optKey: '402' }]}
          hoveredOpt={hoveredOpt}
          solved={solved}
          correctOpt={item.correctAnswer}
        />
      </div>
    );
  }

  if (item.id === '3b') {
    return (
      <div className="w-full flex flex-col gap-4 py-1">
        <BareNumberLine
          caption="From 3,000 to 4,000 (hundreds ticked)"
          start={3000}
          end={4000}
          step={100}
          mid={3500}
          markers={[
            { value: 3025, label: '3,025', optKey: '3,025' },
            { value: 3140, label: '3,140', optKey: '3,140', labelOffsetY: -14 },
            { value: 3620, label: '3,620', optKey: '3,620' },
          ]}
          hoveredOpt={hoveredOpt}
          solved={solved}
          correctOpt={item.correctAnswer}
        />
        <BareNumberLine
          caption="From 4,000 to 5,000 (hundreds ticked)"
          start={4000}
          end={5000}
          step={100}
          mid={4500}
          markers={[{ value: 4310, label: '4,310', optKey: '4,310' }]}
          hoveredOpt={hoveredOpt}
          solved={solved}
          correctOpt={item.correctAnswer}
        />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-4 py-1">
      <BareNumberLine
        caption="Thousands & Hundreds (2,000 to 3,000)"
        start={2000}
        end={3000}
        step={100}
        mid={2500}
        markers={[
          { value: 2003, label: '2,003', optKey: '2,003', labelOffsetY: -14 },
          { value: 2030, label: '2,030', optKey: '2,030', labelOffsetY: 2 },
          { value: 2104, label: '2,104', optKey: '2,104', labelOffsetY: -14 },
          { value: 2498, label: '2,498', optKey: '2,498' },
        ]}
        hoveredOpt={hoveredOpt}
        solved={solved}
        correctOpt={item.correctAnswer}
      />
      <BareNumberLine
        caption="Zoomed Tens Scale (2,000 to 2,050)"
        start={2000}
        end={2050}
        step={5}
        mid={2025}
        markers={[
          { value: 2003, label: '2,003', optKey: '2,003' },
          { value: 2030, label: '2,030', optKey: '2,030' },
        ]}
        hoveredOpt={hoveredOpt}
        solved={solved}
        correctOpt={item.correctAnswer}
      />
    </div>
  );
};

export const Page14: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [questionIdx, setQuestionIdx] = useState(0);
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>({});
  const [wrongOpt, setWrongOpt] = useState<string | null>(null);
  const [hoveredOpt, setHoveredOpt] = useState<string | null>(null);
  const wrongTimerRef = useRef<number | null>(null);

  const currentQ = QNA_QUESTIONS[questionIdx];
  const isCurrentSolved = !!solvedMap[currentQ.id] || revealAnswers;
  const effectiveShowAnswer = showAnswer || revealAnswers;

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
    };
  }, [setMascotVisible, stopTimer]);

  const handleOptionPick = (opt: string) => {
    if (isCurrentSolved) return;
    if (opt === currentQ.correctAnswer) {
      setWrongOpt(null);
      setSolvedMap((prev) => {
        const next = { ...prev, [currentQ.id]: true };
        if (Object.keys(next).length === QNA_QUESTIONS.length) {
          setCompletedSlides((cs) => (cs.includes(2) ? cs : [...cs, 2]));
          markCompleted('page-14');
        }
        return next;
      });
    } else {
      setWrongOpt(opt);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setWrongOpt(null), 1500);
    }
  };

  const selectQuestion = (idx: number) => {
    setQuestionIdx(idx);
    setWrongOpt(null);
    setHoveredOpt(null);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    setWrongOpt(null);
    setHoveredOpt(null);
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setSolvedMap({});
      setCompletedSlides([]);
      setQuestionIdx(0);
    } else if (slide === 2) {
      setSolvedMap((prev) => {
        const next = { ...prev };
        delete next[currentQ.id];
        return next;
      });
    } else {
      setSlide(2);
    }
  };

  const sezyMood: MascotMood =
    slide === 3 ? 'dance' : isCurrentSolved ? 'dance' : wrongOpt ? 'sad' : 'curious';

  let statusText = 'Tap Start Activity to solve Q2 and Q3 rounding challenges using the number lines.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Activity';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (questionIdx > 0) selectQuestion(questionIdx - 1);
      else setSlide(1);
    };
    if (wrongOpt) {
      statusTone = 'error';
      statusText = 'Not quite! Check the number line positions around the halfway mark.';
    } else if (isCurrentSolved) {
      statusTone = 'success';
      statusText = currentQ.successNote;
    } else {
      statusText = 'Inspect the number lines on the left and tap the correct option.';
    }

    if (questionIdx < QNA_QUESTIONS.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => selectQuestion(questionIdx + 1);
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
    statusText = 'All 6 rounding challenges in Q2 and Q3 are complete!';
    actionLabel = 'Next Page';
    onAction = () => {
      markCompleted('page-14');
      nextTopic();
    };
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-14"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? `${currentQ.tag} (${questionIdx + 1} of ${QNA_QUESTIONS.length})`
            : 'Completed Summary'
        }
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={slide === 2 ? currentQ.clueNote : 'Compare numbers to their nearest 10, 100, and 1,000.'}
        answerText={
          slide === 2
            ? `${currentQ.tag}: ${currentQ.correctAnswer} — ${currentQ.successNote}`
            : 'Q2: 42 & 44, 315 & 342, 5,120 & 5,480 | Q3: 402, 3,025, 2,003'
        }
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Let Us Do · Q2 & Q3 · Book p. 8–9"
          title="Pairs & Same-Rounding Numbers"
          description="Use the number lines to find pairs of numbers with the same nearest 10, 100, or 1,000, and discover numbers that round to the exact same value across multiple places!"
          mascotMood="wave"
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader className="flex-1 min-w-0">
              {currentQ.promptPrefix}
              <span className="text-blue-600">{currentQ.highlight}</span>
              {currentQ.promptSuffix}
            </QuestionHeader>
            <StepDots
              total={QNA_QUESTIONS.length}
              current={questionIdx}
              completed={QNA_QUESTIONS.map((q, i) => (solvedMap[q.id] ? i : -1)).filter((i) => i >= 0)}
              onSelect={selectQuestion}
            />
          </div>

          <div className="flex-1 min-h-0 grid grid-cols-[1.08fr_1fr] gap-6 items-center">
            <div className="w-full flex flex-col items-start">
              <LeftNumberLineViz
                item={currentQ}
                hoveredOpt={hoveredOpt}
                solved={isCurrentSolved}
              />
            </div>

            <div className="w-full flex flex-col justify-center gap-3">
              <div className="grid grid-cols-2 gap-3">
                {currentQ.options.map((opt) => {
                  const isCorrect = opt === currentQ.correctAnswer;
                  const isWrong = wrongOpt === opt;

                  return (
                    <motion.button
                      key={opt}
                      type="button"
                      disabled={isCurrentSolved}
                      onMouseEnter={() => setHoveredOpt(opt)}
                      onMouseLeave={() => setHoveredOpt(null)}
                      onClick={() => handleOptionPick(opt)}
                      animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                      transition={{ duration: 0.28 }}
                      className={`px-4 py-4 rounded-2xl border-2 text-xl font-bold tabular-nums transition-colors ${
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
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-base font-medium">
                  <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
                  <span>{currentQ.successNote}</span>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            Summary of Rounding Pairs & Multi-Place Numbers (Q2 & Q3)
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-3xl grid grid-cols-2 gap-3">
              {QNA_QUESTIONS.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white px-5 py-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-sm font-bold text-blue-600">{q.tag}</span>
                    <div className="text-base font-medium text-slate-700 capitalize">
                      {q.highlight}
                    </div>
                  </div>
                  <span className="text-lg font-bold text-emerald-700 tabular-nums shrink-0">
                    {q.correctAnswer}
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

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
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

type RoundUnit = 'tens' | 'hundreds' | 'thousands';
type Side = 'left' | 'right';
type HillStatus = 'idle' | 'rolling' | 'wrong' | 'won';

interface RoundingQuestion {
  id: string;
  questionNumber: number;
  num: number;
  unit: RoundUnit;
  unitSingular: string;
  unitLabel: string;
  questionText: string;
  decidingPlaceName: string;
  decidingDigit: number;
  low: number;
  mid: number;
  high: number;
  answer: number;
  correctSide: Side;
  startU: number;
}

const HILL_VIEW_W = 680;
const HILL_VIEW_H = 264;
const HILL_LEFT_X = 76;
const HILL_SPAN_X = 528;
const HILL_BASE_Y = 212;
const HILL_HEIGHT = 104;

const TABLE_NUMBERS = [3176, 4017, 5789, 8203] as const;

const UNIT_CONFIG: Record<
  RoundUnit,
  {
    step: number;
    singular: string;
    label: string;
    decidingPlaceIndex: number;
    decidingPlaceName: string;
  }
> = {
  tens: { step: 10, singular: 'Ten', label: 'Nearest Tens', decidingPlaceIndex: 3, decidingPlaceName: 'Ones' },
  hundreds: { step: 100, singular: 'Hundred', label: 'Nearest Hundreds', decidingPlaceIndex: 2, decidingPlaceName: 'Tens' },
  thousands: { step: 1000, singular: 'Thousand', label: 'Nearest Thousands', decidingPlaceIndex: 1, decidingPlaceName: 'Hundreds' },
};

const UNIT_ORDER: RoundUnit[] = ['tens', 'hundreds', 'thousands'];
const fmt = (n: number) => n.toLocaleString('en-IN');
const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

const buildQuestion = (num: number, unit: RoundUnit, rowIndex: number, colIndex: number): RoundingQuestion => {
  const cfg = UNIT_CONFIG[unit];
  const low = Math.floor(num / cfg.step) * cfg.step;
  const high = low + cfg.step;
  const mid = low + cfg.step / 2;
  const digits = String(num).padStart(4, '0').split('').map(Number);
  const decidingDigit = digits[cfg.decidingPlaceIndex];
  const correctSide: Side = decidingDigit >= 5 ? 'right' : 'left';
  const answer = correctSide === 'right' ? high : low;
  const rawFraction = (num - low) / cfg.step;
  const startU = rawFraction < 0.5 ? clamp(rawFraction, 0.12, 0.45) : clamp(rawFraction, 0.55, 0.88);

  return {
    id: `${num}-${unit}`,
    questionNumber: rowIndex * 3 + colIndex + 1,
    num,
    unit,
    unitSingular: cfg.singular,
    unitLabel: cfg.label,
    questionText: `What is the nearest ${cfg.singular} of ${fmt(num)}?`,
    decidingPlaceName: cfg.decidingPlaceName,
    decidingDigit,
    low,
    mid,
    high,
    answer,
    correctSide,
    startU,
  };
};

const ALL_QUESTIONS: RoundingQuestion[] = TABLE_NUMBERS.flatMap((num, rowIndex) =>
  UNIT_ORDER.map((unit, colIndex) => buildQuestion(num, unit, rowIndex, colIndex))
);

const getHillPoint = (u: number) => {
  const clamped = clamp(u, 0, 1);
  const s = Math.sin(Math.PI * clamped);
  return {
    x: HILL_LEFT_X + HILL_SPAN_X * clamped,
    y: HILL_BASE_Y - HILL_HEIGHT * s * s,
  };
};

const getHillAngleDeg = (u: number) => {
  const clamped = clamp(u, 0, 1);
  const dydx = (-HILL_HEIGHT * Math.PI * Math.sin(2 * Math.PI * clamped)) / HILL_SPAN_X;
  return (Math.atan(dydx) * 180) / Math.PI;
};

const buildHillRoadPath = () => {
  const pts: string[] = [];
  for (let i = 0; i <= 64; i++) {
    const p = getHillPoint(i / 64);
    pts.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`);
  }
  return pts.join(' ');
};

const HILL_ROAD_PATH = buildHillRoadPath();
const HILL_FILL_PATH = `${HILL_ROAD_PATH} L ${HILL_LEFT_X + HILL_SPAN_X} ${HILL_BASE_Y} L ${HILL_LEFT_X} ${HILL_BASE_Y} Z`;

export const Page12: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const activeQ = ALL_QUESTIONS[activeIndex];
  const [solvedMap, setSolvedMap] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<HillStatus>('idle');
  const [wrongSide, setWrongSide] = useState<Side | null>(null);
  const [carU, setCarU] = useState(ALL_QUESTIONS[0].startU);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragMetaRef = useRef<{ startU: number; lastU: number; moved: boolean }>({
    startU: 0,
    lastU: 0,
    moved: false,
  });

  const stopAnim = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopAnim();
      stopTimer();
    };
  }, [setMascotVisible, stopTimer, stopAnim]);

  const animateCarTo = useCallback(
    (fromU: number, toU: number, durationMs: number, onDone?: () => void) => {
      stopAnim();
      const startTime = performance.now();
      const baseWheel = wheelDeg;
      const tick = (now: number) => {
        const t = clamp((now - startTime) / durationMs, 0, 1);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const nextU = fromU + (toU - fromU) * eased;
        setCarU(nextU);
        setWheelDeg(baseWheel + (nextU - fromU) * 720);
        if (t < 1) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          onDone?.();
        }
      };
      rafRef.current = window.requestAnimationFrame(tick);
    },
    [stopAnim, wheelDeg]
  );

  const selectQuestion = useCallback(
    (index: number) => {
      stopAnim();
      const q = ALL_QUESTIONS[index];
      const alreadySolved = solvedMap[q.id] !== undefined;
      setActiveIndex(index);
      setShowClue(false);
      setShowAnswer(false);
      setWrongSide(null);
      setIsDragging(false);
      if (alreadySolved) {
        setStatus('won');
        setCarU(q.correctSide === 'left' ? 0.03 : 0.97);
      } else {
        setStatus('idle');
        setCarU(q.startU);
      }
    },
    [solvedMap, stopAnim]
  );

  const handleChooseSide = useCallback(
    (side: Side, startFromU?: number) => {
      if (status === 'rolling') return;
      const originU = startFromU ?? carU;

      if (side === activeQ.correctSide) {
        const targetU = side === 'left' ? 0.03 : 0.97;
        setStatus('rolling');
        setWrongSide(null);
        animateCarTo(originU, targetU, 500, () => {
          setStatus('won');
          setSolvedMap((prev) => {
            const next = { ...prev, [activeQ.id]: activeQ.answer };
            if (Object.keys(next).length === ALL_QUESTIONS.length) {
              setCompletedSlides((cs) => (cs.includes(2) ? cs : [...cs, 2]));
              markCompleted('page-12');
            }
            return next;
          });
        });
      } else {
        const nudgeU = side === 'left' ? 0.24 : 0.76;
        setStatus('rolling');
        setWrongSide(side);
        animateCarTo(originU, nudgeU, 240, () => {
          animateCarTo(nudgeU, activeQ.startU, 380, () => setStatus('wrong'));
        });
      }
    },
    [activeQ, animateCarTo, carU, status, markCompleted]
  );

  const handleReset = () => {
    stopAnim();
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setSolvedMap({});
      setCompletedSlides([]);
      setActiveIndex(0);
      setStatus('idle');
      setWrongSide(null);
      setCarU(ALL_QUESTIONS[0].startU);
    } else if (slide === 2) {
      setStatus('idle');
      setWrongSide(null);
      setCarU(activeQ.startU);
    } else {
      setSlide(2);
    }
  };

  const pointerToU = (clientX: number) => {
    if (!svgRef.current) return carU;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / rect.width) * HILL_VIEW_W;
    return clamp((svgX - HILL_LEFT_X) / HILL_SPAN_X, 0.03, 0.97);
  };

  const handleCarPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    if (status === 'rolling' || status === 'won') return;
    stopAnim();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setWrongSide(null);
    setStatus('idle');
    dragMetaRef.current = { startU: carU, lastU: carU, moved: false };
  };

  const handleCarPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!isDragging) return;
    const nextU = pointerToU(e.clientX);
    const delta = nextU - dragMetaRef.current.lastU;
    if (Math.abs(nextU - dragMetaRef.current.startU) > 0.025) dragMetaRef.current.moved = true;
    dragMetaRef.current.lastU = nextU;
    setCarU(nextU);
    setWheelDeg((d) => d + delta * 720);
  };

  const handleCarPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setIsDragging(false);
    const releasedU = dragMetaRef.current.lastU;
    const movedEnough =
      Math.abs(releasedU - activeQ.startU) >= 0.08 || releasedU <= 0.25 || releasedU >= 0.75;
    if (!dragMetaRef.current.moved || !movedEnough) {
      animateCarTo(releasedU, activeQ.startU, 260);
      return;
    }
    handleChooseSide(releasedU < 0.5 ? 'left' : 'right', releasedU);
  };

  const carPoint = getHillPoint(carU);
  const carAngle = getHillAngleDeg(carU);
  const startPoint = getHillPoint(activeQ.startU);
  const peakPoint = getHillPoint(0.5);
  const isCurrentSolved = solvedMap[activeQ.id] !== undefined;
  const activeDragSide: Side | null = isDragging ? (carU < 0.5 ? 'left' : 'right') : null;
  const effectiveShowAnswer = showAnswer || revealAnswers;

  const sezyMood: MascotMood =
    slide === 3
      ? 'dance'
      : status === 'won'
      ? 'dance'
      : status === 'wrong'
      ? 'sad'
      : isDragging || status === 'rolling'
      ? 'happy'
      : 'curious';

  const sezyTip = useMemo(() => {
    if (status === 'won') {
      return `Great job! ${activeQ.decidingDigit} is ${
        activeQ.decidingDigit >= 5 ? '5 or more' : 'less than 5'
      }, so the nearest ${activeQ.unitSingular} of ${fmt(activeQ.num)} is ${fmt(activeQ.answer)}.`;
    }
    if (status === 'wrong') {
      return `Look at the ${activeQ.decidingPlaceName} digit (${activeQ.decidingDigit}): ${
        activeQ.decidingDigit >= 5
          ? `${activeQ.decidingDigit} ≥ 5 rolls forward to ${fmt(activeQ.high)}.`
          : `${activeQ.decidingDigit} < 5 rolls back to ${fmt(activeQ.low)}.`
      }`;
    }
    return `Check the ${activeQ.decidingPlaceName} digit (${activeQ.decidingDigit}): < 5 rolls left, ≥ 5 rolls right.`;
  }, [activeQ, status]);

  let statusText = 'Tap Start Game to practice rounding 3,176, 4,017, 5,789, and 8,203 on the hill.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Game';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (activeIndex > 0) selectQuestion(activeIndex - 1);
      else setSlide(1);
    };
    statusText = sezyTip;
    statusTone = status === 'won' ? 'success' : status === 'wrong' ? 'error' : 'neutral';
    if (activeIndex < ALL_QUESTIONS.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => selectQuestion(activeIndex + 1);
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
    statusText = 'Here is the completed NCERT rounding table from Book p. 8!';
    actionLabel = 'Next Page';
    onAction = () => {
      markCompleted('page-12');
      nextTopic();
    };
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-12"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? `Question ${activeQ.questionNumber} of ${ALL_QUESTIONS.length} · ${activeQ.unitLabel}`
            : 'Completed Rounding Table'
        }
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          stopAnim();
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={
          slide === 2
            ? `Check the ${activeQ.decidingPlaceName} digit (${activeQ.decidingDigit}). Midpoint is ${fmt(activeQ.mid)}.`
            : 'Compare each number against its halfway midpoint for Tens, Hundreds, and Thousands.'
        }
        answerText={
          slide === 2
            ? `Nearest ${activeQ.unitSingular} of ${fmt(activeQ.num)} is ${fmt(activeQ.answer)} (${activeQ.decidingPlaceName} digit ${activeQ.decidingDigit} ${activeQ.decidingDigit >= 5 ? '≥ 5' : '< 5'}).`
            : '3,176 → 3,180 / 3,200 / 3,000 | 4,017 → 4,020 / 4,000 / 4,000 | 5,789 → 5,790 / 5,800 / 6,000 | 8,203 → 8,200 / 8,200 / 8,000'
        }
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Rounding Table · Book p. 8"
          title="Practice Nearest 10s, 100s & 1,000s"
          description="Roll the car down the Rounding Hill to find the nearest Ten, Hundred, and Thousand for 3,176, 4,017, 5,789, and 8,203!"
          mascotMood="wave"
          visual={
            <div className="p-4 rounded-2xl bg-white/95 border border-slate-200 flex flex-col gap-2 min-w-[240px]">
              <div className="text-sm font-semibold text-slate-600 text-center">Table Numbers (Book p. 8)</div>
              <div className="grid grid-cols-2 gap-2">
                {TABLE_NUMBERS.map((n) => (
                  <div key={n} className="px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-center font-bold text-blue-900 tabular-nums">
                    {fmt(n)}
                  </div>
                ))}
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader className="flex-1 min-w-0">{activeQ.questionText}</QuestionHeader>
            <StepDots
              total={ALL_QUESTIONS.length}
              current={activeIndex}
              completed={ALL_QUESTIONS.map((q, i) => (solvedMap[q.id] !== undefined ? i : -1)).filter((i) => i >= 0)}
              onSelect={selectQuestion}
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
            <div className="relative flex-1 min-h-[290px]">
              <div className="pointer-events-none absolute top-1 inset-x-0 flex justify-center z-10">
                <span className="px-3.5 py-1 rounded-full bg-white/95 border border-slate-200 text-sm font-medium text-slate-600 tabular-nums">
                  {isCurrentSolved
                    ? `Nearest ${activeQ.unitSingular}: ${fmt(activeQ.answer)}`
                    : 'Drag the car down the hill or tap a number below'}
                </span>
              </div>

              <svg ref={svgRef} viewBox={`0 0 ${HILL_VIEW_W} ${HILL_VIEW_H}`} className="w-full h-full touch-none select-none overflow-visible">
                <defs>
                  <linearGradient id="p12CleanHill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#D1FAE5" stopOpacity="0.65" />
                  </linearGradient>
                </defs>
                <path d={HILL_FILL_PATH} fill="url(#p12CleanHill)" />
                <line
                  x1={HILL_LEFT_X - 46}
                  y1={HILL_BASE_Y}
                  x2={HILL_LEFT_X + HILL_SPAN_X + 46}
                  y2={HILL_BASE_Y}
                  stroke="#94A3B8"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path d={HILL_ROAD_PATH} fill="none" stroke="#334155" strokeWidth="15" strokeLinecap="round" />
                <path d={HILL_ROAD_PATH} fill="none" stroke="#F8FAFC" strokeWidth="1.8" strokeDasharray="6 7" strokeLinecap="round" strokeOpacity="0.85" />

                {Array.from({ length: 11 }, (_, i) => {
                  const pt = getHillPoint(i / 10);
                  const isCenter = i === 5;
                  return (
                    <circle
                      key={`tick-${i}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={isCenter ? 4.2 : 2}
                      fill={isCenter ? '#F59E0B' : '#94A3B8'}
                      stroke={isCenter ? '#FFFFFF' : 'none'}
                      strokeWidth={isCenter ? 1.5 : 0}
                    />
                  );
                })}

                <g>
                  <line x1={peakPoint.x} y1={peakPoint.y - 4} x2={peakPoint.x} y2={peakPoint.y - 36} stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
                  <rect x={peakPoint.x - 48} y={peakPoint.y - 59} width="96" height="24" rx="8" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.5" />
                  <text
                    x={peakPoint.x}
                    y={peakPoint.y - 42.5}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="700"
                    fill="#92400E"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    Peak {fmt(activeQ.mid)}
                  </text>
                </g>

                {Math.abs(carU - activeQ.startU) > 0.04 && (
                  <circle cx={startPoint.x} cy={startPoint.y} r="4.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.8" />
                )}

                <g onClick={() => !isCurrentSolved && handleChooseSide('left')} className={isCurrentSolved ? 'cursor-default' : 'cursor-pointer'}>
                  <rect
                    x={HILL_LEFT_X - 44}
                    y={HILL_BASE_Y + 12}
                    width="88"
                    height="28"
                    rx="9"
                    fill={activeDragSide === 'left' || (isCurrentSolved && activeQ.correctSide === 'left') ? '#EFF6FF' : '#FFFFFF'}
                    stroke={
                      activeDragSide === 'left' || (isCurrentSolved && activeQ.correctSide === 'left')
                        ? '#2563EB'
                        : wrongSide === 'left'
                        ? '#E11D48'
                        : '#CBD5E1'
                    }
                    strokeWidth="1.8"
                  />
                  <text
                    x={HILL_LEFT_X}
                    y={HILL_BASE_Y + 31}
                    textAnchor="middle"
                    fontSize="13.5"
                    fontWeight="700"
                    fill="#1E293B"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {fmt(activeQ.low)}
                  </text>
                </g>

                <g onClick={() => !isCurrentSolved && handleChooseSide('right')} className={isCurrentSolved ? 'cursor-default' : 'cursor-pointer'}>
                  <rect
                    x={HILL_LEFT_X + HILL_SPAN_X - 44}
                    y={HILL_BASE_Y + 12}
                    width="88"
                    height="28"
                    rx="9"
                    fill={activeDragSide === 'right' || (isCurrentSolved && activeQ.correctSide === 'right') ? '#ECFDF5' : '#FFFFFF'}
                    stroke={
                      activeDragSide === 'right' || (isCurrentSolved && activeQ.correctSide === 'right')
                        ? '#059669'
                        : wrongSide === 'right'
                        ? '#E11D48'
                        : '#CBD5E1'
                    }
                    strokeWidth="1.8"
                  />
                  <text
                    x={HILL_LEFT_X + HILL_SPAN_X}
                    y={HILL_BASE_Y + 31}
                    textAnchor="middle"
                    fontSize="13.5"
                    fontWeight="700"
                    fill="#1E293B"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {fmt(activeQ.high)}
                  </text>
                </g>

                <g
                  transform={`translate(${carPoint.x}, ${carPoint.y}) rotate(${carAngle})`}
                  onPointerDown={handleCarPointerDown}
                  onPointerMove={handleCarPointerMove}
                  onPointerUp={handleCarPointerUp}
                  onPointerCancel={handleCarPointerUp}
                  className={isCurrentSolved ? 'cursor-default' : isDragging ? 'cursor-grabbing' : 'cursor-grab'}
                >
                  <rect x="-56" y="-68" width="112" height="72" fill="transparent" />
                  <ellipse cx="0" cy="-1" rx="41" ry="4" fill="#0F172A" fillOpacity="0.16" />
                  <path d="M -29 -31 C -25 -47 -15 -52 2 -52 C 17 -52 26 -46 31 -31 Z" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M -22 -32 C -19 -43 -12 -46 -2 -46 L -2 -32 Z" fill="#E0F2FE" />
                  <path d="M 3 -46 C 13 -46 20 -42 24 -32 L 3 -32 Z" fill="#E0F2FE" />
                  <path d="M -45 -16 C -45 -26 -39 -32 -28 -32 L 30 -32 C 40 -32 46 -26 46 -17 L 46 -11 C 46 -8 43 -6 39 -6 L -39 -6 C -43 -6 -45 -8 -45 -11 Z" fill="#2563EB" stroke="#1D4ED8" strokeWidth="2" strokeLinejoin="round" />
                  <rect x="41" y="-22" width="5" height="7" rx="2.5" fill="#FEF08A" />
                  <rect x="-45.5" y="-22" width="4.5" height="7" rx="2" fill="#FCA5A5" />
                  <rect x="-32" y="-28.5" width="64" height="20" rx="6" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.2" />
                  <text
                    x="0"
                    y="-13.5"
                    textAnchor="middle"
                    fontSize="14.5"
                    fontWeight="800"
                    fill="#0F172A"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {fmt(activeQ.num)}
                  </text>
                  <g transform={`translate(-24, -7) rotate(${wheelDeg})`}>
                    <circle r="9" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
                    <circle r="4.5" fill="#E2E8F0" />
                    <circle r="1.6" fill="#475569" />
                    <line x1="-4" y1="0" x2="4" y2="0" stroke="#64748B" strokeWidth="1.3" />
                    <line x1="0" y1="-4" x2="0" y2="4" stroke="#64748B" strokeWidth="1.3" />
                  </g>
                  <g transform={`translate(24, -7) rotate(${wheelDeg})`}>
                    <circle r="9" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
                    <circle r="4.5" fill="#E2E8F0" />
                    <circle r="1.6" fill="#475569" />
                    <line x1="-4" y1="0" x2="4" y2="0" stroke="#64748B" strokeWidth="1.3" />
                    <line x1="0" y1="-4" x2="0" y2="4" stroke="#64748B" strokeWidth="1.3" />
                  </g>
                </g>
              </svg>
            </div>

            <div className="grid grid-cols-2 gap-3 shrink-0">
              <button
                type="button"
                disabled={status === 'rolling' || isCurrentSolved}
                onClick={() => handleChooseSide('left')}
                className={`px-5 py-3 rounded-xl border-2 flex items-center justify-center gap-2.5 transition-colors ${
                  isCurrentSolved && activeQ.correctSide === 'left'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900 cursor-default'
                    : wrongSide === 'left'
                    ? 'bg-rose-50 border-rose-300 text-rose-800 cursor-pointer'
                    : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-300 text-slate-900 cursor-pointer'
                }`}
              >
                <ArrowLeft size={18} className="text-blue-600" />
                <span className="text-2xl font-bold tabular-nums">{fmt(activeQ.low)}</span>
              </button>

              <button
                type="button"
                disabled={status === 'rolling' || isCurrentSolved}
                onClick={() => handleChooseSide('right')}
                className={`px-5 py-3 rounded-xl border-2 flex items-center justify-center gap-2.5 transition-colors ${
                  isCurrentSolved && activeQ.correctSide === 'right'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900 cursor-default'
                    : wrongSide === 'right'
                    ? 'bg-rose-50 border-rose-300 text-rose-800 cursor-pointer'
                    : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-emerald-300 text-slate-900 cursor-pointer'
                }`}
              >
                <span className="text-2xl font-bold tabular-nums">{fmt(activeQ.high)}</span>
                <ArrowRight size={18} className="text-emerald-600" />
              </button>
            </div>
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            Completed NCERT Rounding Table (Nearest Tens, Hundreds, and Thousands).
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-3xl rounded-2xl overflow-hidden border border-slate-200 bg-white">
              <table className="w-full border-collapse text-center">
                <thead>
                  <tr className="bg-[#4585A8] text-white text-base font-semibold">
                    <th className="py-4 px-4 border-r border-white/20">Number</th>
                    <th className="py-4 px-4 border-r border-white/20">Nearest Tens</th>
                    <th className="py-4 px-4 border-r border-white/20">Nearest Hundreds</th>
                    <th className="py-4 px-4">Nearest Thousands</th>
                  </tr>
                </thead>
                <tbody>
                  {TABLE_NUMBERS.map((num, rowIdx) => (
                    <tr key={num} className="border-t border-slate-200 even:bg-slate-50/50">
                      <td className="py-4 px-4 text-xl font-bold text-slate-900 border-r border-slate-200 tabular-nums">
                        {fmt(num)}
                      </td>
                      {UNIT_ORDER.map((_, colIdx) => {
                        const q = ALL_QUESTIONS[rowIdx * 3 + colIdx];
                        return (
                          <td
                            key={q.id}
                            className="py-4 px-4 text-xl font-bold text-emerald-700 border-r last:border-r-0 border-slate-200 tabular-nums"
                          >
                            {fmt(q.answer)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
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

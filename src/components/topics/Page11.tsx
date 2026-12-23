import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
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

type RoundStatus = 'idle' | 'jumping' | 'wrong' | 'won';

const LINE_LEFT_X = 112;
const LINE_RIGHT_X = 880;
const LINE_WIDTH = LINE_RIGHT_X - LINE_LEFT_X;
const LINE_Y = 178;
const SEZY_WIDTH = 64;

const fmt = (n: number) => n.toLocaleString('en-IN');

interface CarrotRound {
  id: string;
  unitSingular: 'ten' | 'hundred' | 'thousand' | 'ten thousand';
  unitPlural: string;
  startNum: number;
  questionText: string;
  leftVal: number;
  midVal: number;
  rightVal: number;
  minorStep: number;
  correctSide: 'left' | 'right';
  correctTarget: number;
  wrongTarget: number;
  correctJumps: number;
  wrongJumps: number;
  hopWaypointsLeft: Array<{ from: number; to: number; label: string }>;
  hopWaypointsRight: Array<{ from: number; to: number; label: string }>;
  clueText: string;
  answerText: string;
}

const buildWaypoints = (
  startNum: number,
  target: number,
  unitByOne: boolean
): Array<{ from: number; to: number; label: string }> => {
  const dir = target >= startNum ? 1 : -1;
  const total = Math.abs(target - startNum);
  if (unitByOne) {
    return Array.from({ length: total }, (_, i) => ({
      from: startNum + dir * i,
      to: startNum + dir * (i + 1),
      label: fmt(i + 1),
    }));
  }
  const p1 = startNum + Math.round((target - startNum) / 3);
  const p2 = startNum + Math.round(((target - startNum) * 2) / 3);
  return [
    { from: startNum, to: p1, label: fmt(Math.abs(p1 - startNum)) },
    { from: p1, to: p2, label: fmt(Math.abs(p2 - startNum)) },
    { from: p2, to: target, label: fmt(total) },
  ];
};

const ROUND_SPECS: Array<{
  id: string;
  unitSingular: 'ten' | 'hundred' | 'thousand' | 'ten thousand';
  unitPlural: string;
  stepSize: number;
  startNum: number;
  introNote?: boolean;
}> = [
  { id: 'tens-1', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 2346, introNote: true },
  { id: 'hundreds-1', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 2346 },
  { id: 'thousands-1', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 2346 },
  { id: 'tens-2', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 14 },
  { id: 'tens-3', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 27 },
  { id: 'tens-4', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 52 },
  { id: 'tens-5', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 89 },
  { id: 'tens-6', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 472 },
  { id: 'tens-7', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 6848 },
  { id: 'tens-8', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 14323 },
  { id: 'hundreds-2', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 138 },
  { id: 'hundreds-3', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 583 },
  { id: 'hundreds-4', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 824 },
  { id: 'hundreds-5', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 1470 },
  { id: 'hundreds-6', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 4218 },
  { id: 'hundreds-7', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 9675 },
  { id: 'hundreds-8', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 23140 },
  { id: 'thousands-2', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 1240 },
  { id: 'thousands-3', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 3780 },
  { id: 'thousands-4', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 5190 },
  { id: 'thousands-5', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 7640 },
  { id: 'thousands-6', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 12380 },
  { id: 'thousands-7', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 46820 },
  { id: 'tth-1', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 12400 },
  { id: 'tth-2', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 18600 },
  { id: 'tth-3', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 23500 },
  { id: 'tth-4', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 37800 },
  { id: 'tth-5', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 54200 },
  { id: 'tth-6', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 66900 },
  { id: 'tth-7', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 82350 },
];

const CARROT_ROUNDS: CarrotRound[] = ROUND_SPECS.map((spec) => {
  const { id, unitSingular, unitPlural, stepSize, startNum, introNote } = spec;
  const leftVal = Math.floor(startNum / stepSize) * stepSize;
  const rightVal = leftVal + stepSize;
  const midVal = leftVal + stepSize / 2;
  const minorStep = stepSize / 10;
  const leftDist = startNum - leftVal;
  const rightDist = rightVal - startNum;
  const correctSide: 'left' | 'right' = leftDist <= rightDist ? 'left' : 'right';
  const correctTarget = correctSide === 'left' ? leftVal : rightVal;
  const wrongTarget = correctSide === 'left' ? rightVal : leftVal;
  const correctJumps = Math.min(leftDist, rightDist);
  const wrongJumps = Math.max(leftDist, rightDist);
  const compareWord = startNum > midVal ? 'past' : 'before';

  return {
    id,
    unitSingular,
    unitPlural,
    startNum,
    questionText: `Sezy is ${introNote ? 'hungry ' : ''}at ${fmt(startNum)}! Its food is at its neighbouring ${unitSingular}s ${fmt(leftVal)} and ${fmt(rightVal)}. Which ${unitSingular} is closer?`,
    leftVal,
    midVal,
    rightVal,
    minorStep,
    correctSide,
    correctTarget,
    wrongTarget,
    correctJumps,
    wrongJumps,
    hopWaypointsLeft: buildWaypoints(startNum, leftVal, minorStep === 1),
    hopWaypointsRight: buildWaypoints(startNum, rightVal, minorStep === 1),
    clueText: `${fmt(midVal)} is halfway between ${fmt(leftVal)} and ${fmt(rightVal)}. Since ${fmt(startNum)} is ${compareWord} ${fmt(midVal)}, it only needs ${fmt(correctJumps)} jumps to reach ${fmt(correctTarget)} (vs ${fmt(wrongJumps)} jumps to ${fmt(wrongTarget)}).`,
    answerText: `${fmt(correctTarget)} is the nearest ${unitSingular} of ${fmt(startNum)}. It will need ${fmt(correctJumps)} jumps to reach ${fmt(correctTarget)}.`,
  };
});

const CarrotIcon: React.FC<{ size?: number; eaten?: boolean }> = ({ size = 48, eaten = false }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    className={`transition-opacity duration-300 ${eaten ? 'opacity-25' : 'opacity-100'}`}
  >
    <path d="M44 18C46 10 53 7 57 9C55 14 50 18 45 20Z" fill="#16A34A" />
    <path d="M42 16C39 9 43 4 47 4C48 9 46 14 43 18Z" fill="#22C55E" />
    <path d="M46 21C52 17 58 18 60 22C55 24 49 24 45 22Z" fill="#15803D" />
    <path
      d="M43 17C47 21 46 27 41 33L18 54C14 57 9 56 8 53C7 50 9 45 13 41L34 19C37 15 40 14 43 17Z"
      fill="#F97316"
      stroke="#C2410C"
      strokeWidth="2.4"
    />
    <path d="M33 23C35 25 37 27 38 30" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M25 31C27 33 29 35 30 38" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M17 40C19 41 20 43 21 45" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const Page11: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [roundIdx, setRoundIdx] = useState(0);
  const currentRound = CARROT_ROUNDS[roundIdx];
  const [sezyPos, setSezyPos] = useState(CARROT_ROUNDS[0].startNum);
  const [status, setStatus] = useState<RoundStatus>('idle');
  const [pickedSide, setPickedSide] = useState<'left' | 'right' | null>(null);
  const [hopTrail, setHopTrail] = useState<Array<{ from: number; to: number; label: string }>>([]);
  const [wonMap, setWonMap] = useState<Record<string, boolean>>({});
  const [revealedBlanks, setRevealedBlanks] = useState<[boolean, boolean, boolean]>([false, false, false]);

  const hopTimersRef = useRef<number[]>([]);

  const clearHopTimers = useCallback(() => {
    hopTimersRef.current.forEach((id) => window.clearTimeout(id));
    hopTimersRef.current = [];
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearHopTimers();
      stopTimer();
    };
  }, [setMascotVisible, stopTimer, clearHopTimers]);

  const numToX = useCallback(
    (val: number) =>
      LINE_LEFT_X + ((val - currentRound.leftVal) / (currentRound.rightVal - currentRound.leftVal)) * LINE_WIDTH,
    [currentRound]
  );

  const handleSelectRound = useCallback(
    (idx: number) => {
      clearHopTimers();
      setRoundIdx(idx);
      setSezyPos(CARROT_ROUNDS[idx].startNum);
      setStatus('idle');
      setPickedSide(null);
      setHopTrail([]);
      setRevealedBlanks([false, false, false]);
      setShowClue(false);
      setShowAnswer(false);
    },
    [clearHopTimers]
  );

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setWonMap({});
      setCompletedSlides([]);
      handleSelectRound(0);
    } else {
      handleSelectRound(roundIdx);
    }
  };

  const handlePickCarrot = (side: 'left' | 'right') => {
    if (status === 'jumping' || status === 'won') return;
    clearHopTimers();
    setPickedSide(side);
    setSezyPos(currentRound.startNum);
    setHopTrail([]);
    setStatus('jumping');

    const waypoints = side === 'left' ? currentRound.hopWaypointsLeft : currentRound.hopWaypointsRight;
    waypoints.forEach((wp, idx) => {
      const timerId = window.setTimeout(() => {
        setSezyPos(wp.to);
        setHopTrail((prev) => [...prev, wp]);
        if (idx === waypoints.length - 1) {
          if (side === currentRound.correctSide) {
            setStatus('won');
            setWonMap((prev) => ({ ...prev, [currentRound.id]: true }));
            setRevealedBlanks([false, false, false]);
            if (roundIdx === CARROT_ROUNDS.length - 1) {
              setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
              markCompleted('page-11');
            }
          } else {
            setStatus('wrong');
          }
        }
      }, (idx + 1) * 260);
      hopTimersRef.current.push(timerId);
    });
  };

  const effectiveShowAnswer = showAnswer || revealAnswers;
  const expectedBlankValues: [number, number, number] = [
    currentRound.correctTarget,
    currentRound.correctJumps,
    currentRound.correctTarget,
  ];
  const allBlanksSolved =
    (revealedBlanks[0] && revealedBlanks[1] && revealedBlanks[2]) || effectiveShowAnswer;

  const sezyMood: MascotMood =
    status === 'won' ? 'dance' : status === 'wrong' ? 'sad' : status === 'jumping' ? 'happy' : 'curious';
  const sezyX = numToX(sezyPos) - SEZY_WIDTH / 2;
  const lastHopLabel = hopTrail.length > 0 ? hopTrail[hopTrail.length - 1].label : '';

  let statusText = 'Tap Start Game to help hungry Sezy hop to the nearest carrot (Tens, Hundreds, Thousands).';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Game';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;
  let actionDisabled = false;

  if (slide === 2) {
    onPrevious = () => {
      if (roundIdx > 0) handleSelectRound(roundIdx - 1);
      else setSlide(1);
    };
    if (status === 'jumping') {
      statusText = 'Sezy is hopping along the number line...';
      actionLabel = 'Hopping...';
      onAction = () => {};
      actionDisabled = true;
    } else if (status === 'won') {
      statusTone = 'success';
      statusText = allBlanksSolved
        ? currentRound.answerText
        : 'Yum! Now tap each "?" box above to complete the NCERT sentence.';
      actionLabel = roundIdx < CARROT_ROUNDS.length - 1 ? 'Next Step' : 'Next Page';
      onAction =
        roundIdx < CARROT_ROUNDS.length - 1
          ? () => handleSelectRound(roundIdx + 1)
          : () => {
              markCompleted('page-11');
              nextTopic();
            };
    } else if (status === 'wrong') {
      statusTone = 'error';
      statusText = `${fmt(currentRound.wrongTarget)} took ${fmt(currentRound.wrongJumps)} jumps! Try the closer carrot at ${fmt(currentRound.correctTarget)}.`;
      actionLabel = roundIdx < CARROT_ROUNDS.length - 1 ? 'Next Step' : 'Next Page';
      onAction =
        roundIdx < CARROT_ROUNDS.length - 1
          ? () => handleSelectRound(roundIdx + 1)
          : nextTopic;
    } else {
      statusText = `Tap a carrot on the line (or a button below) to send Sezy to ${fmt(currentRound.leftVal)} or ${fmt(currentRound.rightVal)}.`;
      actionLabel = roundIdx < CARROT_ROUNDS.length - 1 ? 'Next Step' : 'Next Page';
      onAction =
        roundIdx < CARROT_ROUNDS.length - 1
          ? () => handleSelectRound(roundIdx + 1)
          : nextTopic;
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-11"
        subtitle={
          slide === 1
            ? 'Introduction'
            : `Challenge ${roundIdx + 1} of ${CARROT_ROUNDS.length} · Nearest ${currentRound.unitPlural}`
        }
        totalSlides={2}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          clearHopTimers();
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={currentRound.clueText}
        answerText={currentRound.answerText}
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Nearest 10s, 100s & 1,000s · Book p. 7–8"
          title="Hungry Rabbit at 2,346"
          description="Help Sezy reach the nearest carrot using the fewest jumps! Explore rounding to the nearest Tens (10s), Hundreds (100s), Thousands (1,000s), and Ten Thousands."
          mascotMood="wave"
          visual={
            <div className="p-4 rounded-2xl bg-white/95 border border-slate-200 flex items-center gap-4">
              <CarrotIcon size={46} />
              <div className="text-center">
                <div className="text-sm font-semibold text-slate-600">At</div>
                <div className="text-3xl font-bold text-blue-600 tabular-nums">2,346</div>
              </div>
              <CarrotIcon size={46} />
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader>{currentRound.questionText}</QuestionHeader>
            <div className="flex flex-wrap items-center gap-1 max-w-[420px] justify-end shrink-0">
              {CARROT_ROUNDS.map((round, idx) => {
                const isActive = idx === roundIdx;
                const isSolved = !!wonMap[round.id];
                return (
                  <button
                    key={round.id}
                    type="button"
                    onClick={() => handleSelectRound(idx)}
                    title={`Challenge ${idx + 1}: ${fmt(round.startNum)} (${round.unitPlural})`}
                    className={`w-6 h-6 rounded-full text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : isSolved
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-white/90 hover:bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
            {/* Number Line + Carrots + Animated Sezy */}
            <div className="relative flex-1 min-h-[265px] rounded-2xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center">
              <div className="relative w-[992px] h-[270px] shrink-0">
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 992 270">
                  <rect x="0" y={LINE_Y + 4} width="992" height={270 - (LINE_Y + 4)} fill="#F8FAFC" />

                  {hopTrail.map((hop) => {
                    const x1 = numToX(hop.from);
                    const x2 = numToX(hop.to);
                    const midX = (x1 + x2) / 2;
                    const badgeW = Math.max(28, hop.label.length * 7 + 12);
                    const isCorrectDir = pickedSide === currentRound.correctSide;
                    const arcColor = isCorrectDir ? '#059669' : '#E11D48';
                    return (
                      <g key={`${hop.from}-${hop.to}`}>
                        <path
                          d={`M ${x1} ${LINE_Y - 2} Q ${midX} ${LINE_Y - 44} ${x2} ${LINE_Y - 2}`}
                          fill="none"
                          stroke={arcColor}
                          strokeWidth="2.8"
                          strokeDasharray="5 4"
                          strokeLinecap="round"
                        />
                        <rect x={midX - badgeW / 2} y={LINE_Y - 38} width={badgeW} height="18" rx="9" fill={arcColor} />
                        <text
                          x={midX}
                          y={LINE_Y - 25}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight="700"
                          fill="#FFFFFF"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {hop.label}
                        </text>
                      </g>
                    );
                  })}

                  <rect x={LINE_LEFT_X - 4} y={LINE_Y} width={LINE_WIDTH + 8} height="8" rx="4" fill="#334155" />

                  {Array.from({ length: 11 }, (_, i) => currentRound.leftVal + i * currentRound.minorStep).map((val) => {
                    const tx = numToX(val);
                    const isMajor =
                      val === currentRound.leftVal ||
                      val === currentRound.midVal ||
                      val === currentRound.rightVal;
                    return (
                      <g key={`minor-${val}`}>
                        <line
                          x1={tx}
                          y1={LINE_Y + 4}
                          x2={tx}
                          y2={isMajor ? LINE_Y + 22 : LINE_Y + 14}
                          stroke={isMajor ? '#1E293B' : '#94A3B8'}
                          strokeWidth={isMajor ? '3.5' : '1.8'}
                          strokeLinecap="round"
                        />
                        <text
                          x={tx}
                          y={isMajor ? LINE_Y + 42 : LINE_Y + 34}
                          textAnchor="middle"
                          fontSize={isMajor ? '15' : '11'}
                          fontWeight={isMajor ? '800' : '500'}
                          fill={isMajor ? '#0F172A' : '#64748B'}
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {fmt(val)}
                        </text>
                      </g>
                    );
                  })}

                  {(() => {
                    const startText = fmt(currentRound.startNum);
                    const pillW = Math.max(54, startText.length * 10 + 18);
                    const startX = numToX(currentRound.startNum);
                    return (
                      <g>
                        <line
                          x1={startX}
                          y1={LINE_Y + 4}
                          x2={startX}
                          y2={LINE_Y + 52}
                          stroke="#2563EB"
                          strokeWidth="2.5"
                          strokeDasharray="3 3"
                        />
                        <circle cx={startX} cy={LINE_Y + 4} r="5.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2" />
                        <rect
                          x={startX - pillW / 2}
                          y={LINE_Y + 50}
                          width={pillW}
                          height="24"
                          rx="12"
                          fill="#EFF6FF"
                          stroke="#3B82F6"
                          strokeWidth="1.5"
                        />
                        <text
                          x={startX}
                          y={LINE_Y + 66}
                          textAnchor="middle"
                          fontSize="13.5"
                          fontWeight="800"
                          fill="#1D4ED8"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {startText}
                        </text>
                      </g>
                    );
                  })()}
                </svg>

                <button
                  type="button"
                  disabled={status === 'jumping' || status === 'won'}
                  onClick={() => handlePickCarrot('left')}
                  style={{ left: LINE_LEFT_X - 36, top: LINE_Y - 68 }}
                  title={`Send Sezy to ${fmt(currentRound.leftVal)}`}
                  className={`absolute z-20 w-[72px] h-[66px] rounded-2xl flex items-center justify-center transition-colors ${
                    status === 'jumping' || status === 'won'
                      ? 'cursor-default'
                      : 'cursor-pointer hover:bg-slate-100/80'
                  }`}
                >
                  <CarrotIcon size={46} eaten={status === 'won' && currentRound.correctSide === 'left'} />
                </button>

                <button
                  type="button"
                  disabled={status === 'jumping' || status === 'won'}
                  onClick={() => handlePickCarrot('right')}
                  style={{ left: LINE_RIGHT_X - 36, top: LINE_Y - 68 }}
                  title={`Send Sezy to ${fmt(currentRound.rightVal)}`}
                  className={`absolute z-20 w-[72px] h-[66px] rounded-2xl flex items-center justify-center transition-colors ${
                    status === 'jumping' || status === 'won'
                      ? 'cursor-default'
                      : 'cursor-pointer hover:bg-slate-100/80'
                  }`}
                >
                  <CarrotIcon size={46} eaten={status === 'won' && currentRound.correctSide === 'right'} />
                </button>

                <motion.div
                  key={`${currentRound.id}-${sezyPos}`}
                  initial={false}
                  animate={{
                    x: sezyX,
                    y: status === 'jumping' ? [LINE_Y - 98, LINE_Y - 128, LINE_Y - 98] : LINE_Y - 98,
                  }}
                  transition={{
                    x: { type: 'spring', stiffness: 240, damping: 24 },
                    y: { duration: 0.22, ease: 'easeOut' },
                  }}
                  className="pointer-events-none absolute top-0 left-0 z-30 flex flex-col items-center"
                >
                  <div
                    className={`mb-1 px-2.5 py-0.5 rounded-full text-xs font-bold whitespace-nowrap border tabular-nums ${
                      status === 'won'
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : status === 'wrong'
                        ? 'bg-rose-600 border-rose-700 text-white'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    {status === 'won'
                      ? `Yum! ${fmt(currentRound.correctJumps)} jumps!`
                      : status === 'wrong'
                      ? `Phew! ${fmt(currentRound.wrongJumps)} jumps!`
                      : status === 'jumping'
                      ? `${lastHopLabel} jumps...`
                      : `At ${fmt(currentRound.startNum)}`}
                  </div>
                  <Mascot3D mood={sezyMood} width={SEZY_WIDTH} height={68} />
                </motion.div>
              </div>
            </div>

            {/* Choice Buttons or NCERT Fill-in-the-Blank Sentence */}
            <div className="shrink-0 rounded-2xl border border-slate-200 bg-white/95 px-6 py-3 flex items-center justify-between gap-4 min-h-[70px]">
              {status !== 'won' ? (
                <>
                  <span className="text-base font-semibold text-slate-700 tabular-nums">
                    Which carrot is closer to {fmt(currentRound.startNum)}?
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={status === 'jumping'}
                      onClick={() => handlePickCarrot('left')}
                      className={`px-6 py-2.5 rounded-xl border-2 text-base font-bold tabular-nums transition-colors cursor-pointer ${
                        pickedSide === 'left' && status === 'wrong'
                          ? 'bg-rose-50 border-rose-300 text-rose-700'
                          : 'bg-slate-50 hover:bg-blue-50 border-slate-300 hover:border-blue-400 text-slate-900'
                      }`}
                    >
                      Go to {fmt(currentRound.leftVal)}
                    </button>
                    <button
                      type="button"
                      disabled={status === 'jumping'}
                      onClick={() => handlePickCarrot('right')}
                      className={`px-6 py-2.5 rounded-xl border-2 text-base font-bold tabular-nums transition-colors cursor-pointer ${
                        pickedSide === 'right' && status === 'wrong'
                          ? 'bg-rose-50 border-rose-300 text-rose-700'
                          : 'bg-slate-50 hover:bg-emerald-50 border-slate-300 hover:border-emerald-400 text-slate-900'
                      }`}
                    >
                      Go to {fmt(currentRound.rightVal)}
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-full flex flex-wrap items-center justify-center gap-2 text-lg font-bold text-slate-900 tabular-nums">
                  {([0] as const).map((i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setRevealedBlanks((p) => [true, p[1], p[2]])}
                      className={`min-w-[76px] h-9 px-3 rounded-xl border-2 inline-flex items-center justify-center transition-colors ${
                        revealedBlanks[0] || effectiveShowAnswer
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 cursor-default'
                          : 'bg-amber-50 hover:bg-amber-100 border-dashed border-amber-500 text-amber-800 cursor-pointer'
                      }`}
                    >
                      {revealedBlanks[0] || effectiveShowAnswer ? fmt(expectedBlankValues[0]) : '?'}
                    </button>
                  ))}
                  <span>
                    is the nearest {currentRound.unitSingular} of {fmt(currentRound.startNum)}. It will need
                  </span>
                  <button
                    type="button"
                    onClick={() => setRevealedBlanks((p) => [p[0], true, p[2]])}
                    className={`min-w-[60px] h-9 px-3 rounded-xl border-2 inline-flex items-center justify-center transition-colors ${
                      revealedBlanks[1] || effectiveShowAnswer
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 cursor-default'
                        : 'bg-amber-50 hover:bg-amber-100 border-dashed border-amber-500 text-amber-800 cursor-pointer'
                    }`}
                  >
                    {revealedBlanks[1] || effectiveShowAnswer ? fmt(expectedBlankValues[1]) : '?'}
                  </button>
                  <span>jumps to reach</span>
                  <button
                    type="button"
                    onClick={() => setRevealedBlanks((p) => [p[0], p[1], true])}
                    className={`min-w-[76px] h-9 px-3 rounded-xl border-2 inline-flex items-center justify-center transition-colors ${
                      revealedBlanks[2] || effectiveShowAnswer
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 cursor-default'
                        : 'bg-amber-50 hover:bg-amber-100 border-dashed border-amber-500 text-amber-800 cursor-pointer'
                    }`}
                  >
                    {revealedBlanks[2] || effectiveShowAnswer ? fmt(expectedBlankValues[2]) : '?'}
                  </button>
                  <span>.</span>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <BottomActionDock
        statusText={statusText}
        statusTone={statusTone}
        mascotMood={sezyMood}
        showMascot={false}
        actionLabel={actionLabel}
        onAction={onAction}
        actionDisabled={actionDisabled}
        onPrevious={onPrevious}
      />
    </LessonStage>
  );
};

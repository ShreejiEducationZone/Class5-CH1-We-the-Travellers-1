import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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

interface BallOption {
  value: number;
  bgClass: string;
  hoverClass: string;
}

interface NumberRound {
  id: number;
  sequence: number[];
  answer: number;
  clue: string;
  balls: BallOption[];
}

const ROUNDS: NumberRound[] = [
  {
    id: 1,
    sequence: [1, 2, 3],
    answer: 4,
    clue: 'Count forward by 1: 1, 2, 3, ...',
    balls: [
      { value: 6, bgClass: 'bg-rose-500', hoverClass: 'hover:bg-rose-600' },
      { value: 7, bgClass: 'bg-amber-500', hoverClass: 'hover:bg-amber-600' },
      { value: 4, bgClass: 'bg-emerald-500', hoverClass: 'hover:bg-emerald-600' },
      { value: 2, bgClass: 'bg-blue-500', hoverClass: 'hover:bg-blue-600' },
    ],
  },
  {
    id: 2,
    sequence: [10, 20, 30],
    answer: 40,
    clue: 'Count forward by 10: 10, 20, 30, ...',
    balls: [
      { value: 60, bgClass: 'bg-rose-500', hoverClass: 'hover:bg-rose-600' },
      { value: 40, bgClass: 'bg-blue-500', hoverClass: 'hover:bg-blue-600' },
      { value: 70, bgClass: 'bg-amber-500', hoverClass: 'hover:bg-amber-600' },
      { value: 20, bgClass: 'bg-emerald-500', hoverClass: 'hover:bg-emerald-600' },
    ],
  },
];

export const Page2: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [roundIndex, setRoundIndex] = useState(0);
  const [solvedRounds, setSolvedRounds] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [wrongAttempts, setWrongAttempts] = useState<number[]>([]);
  const [shakeBall, setShakeBall] = useState<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const currentRound = ROUNDS[roundIndex];
  const isLastRound = roundIndex === ROUNDS.length - 1;
  const isSolved = status === 'correct' || solvedRounds.includes(roundIndex) || revealAnswers;
  const effectiveShowAnswer = showAnswer || revealAnswers;

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      stopTimer();
    };
  }, [setMascotVisible, stopTimer]);

  const handleBallClick = (value: number) => {
    if (isSolved) return;

    if (value === currentRound.answer) {
      setStatus('correct');
      setSolvedRounds((prev) => (prev.includes(roundIndex) ? prev : [...prev, roundIndex]));
      if (isLastRound) {
        setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
        markCompleted('page-2');
      }
    } else {
      setStatus('wrong');
      setWrongAttempts((prev) => (prev.includes(value) ? prev : [...prev, value]));
      setShakeBall(value);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShakeBall(null), 420);
    }
  };

  const selectRound = (idx: number) => {
    setRoundIndex(idx);
    setStatus(solvedRounds.includes(idx) ? 'correct' : 'idle');
    setWrongAttempts([]);
    setShakeBall(null);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setRoundIndex(0);
      setSolvedRounds([]);
      setStatus('idle');
      setWrongAttempts([]);
      setCompletedSlides([]);
    } else {
      setSolvedRounds((prev) => prev.filter((r) => r !== roundIndex));
      setStatus('idle');
      setWrongAttempts([]);
    }
  };

  let statusText = 'Tap Start Game to find the next number in each pattern.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let mascotMood: MascotMood = 'curious';
  let actionLabel = 'Start Game';
  let onAction = () => setSlide(2);
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (roundIndex > 0) {
        selectRound(roundIndex - 1);
      } else {
        setSlide(1);
      }
    };

    if (isSolved) {
      statusTone = 'success';
      mascotMood = 'dance';
      statusText = `Great! ${currentRound.sequence.join(', ')}, ${currentRound.answer}.`;
      if (!isLastRound) {
        actionLabel = 'Next Step';
        onAction = () => selectRound(roundIndex + 1);
      } else {
        actionLabel = 'Next Page';
        onAction = () => {
          markCompleted('page-2');
          nextTopic();
        };
      }
    } else if (status === 'wrong') {
      statusTone = 'error';
      mascotMood = 'sad';
      statusText = 'Not quite right — check the pattern and try another number!';
      actionLabel = isLastRound ? 'Next Page' : 'Next Step';
      onAction = isLastRound ? nextTopic : () => selectRound(roundIndex + 1);
    } else {
      statusTone = 'neutral';
      mascotMood = 'curious';
      statusText = `Question ${roundIndex + 1} of ${ROUNDS.length} — tap the ball that comes next.`;
      actionLabel = isLastRound ? 'Next Page' : 'Next Step';
      onAction = isLastRound ? nextTopic : () => selectRound(roundIndex + 1);
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-2"
        subtitle={slide === 1 ? 'Introduction' : `Round ${roundIndex + 1} of ${ROUNDS.length}`}
        totalSlides={2}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={currentRound.clue}
        answerText={`The next number in ${currentRound.sequence.join(', ')} is ${currentRound.answer}.`}
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Reading and Writing Large Numbers"
          title="Warm-up: Which Number Comes Next?"
          description="Before jumping into thousands and ten thousands, let us spot quick counting patterns in 1s and 10s!"
          mascotMood="curious"
          visual={
            <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-white/85 border border-white">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="w-14 h-14 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-2xl font-bold text-slate-900 tabular-nums"
                >
                  {n}
                </div>
              ))}
              <div className="w-14 h-14 rounded-xl bg-blue-50 border-2 border-dashed border-blue-400 flex items-center justify-center text-2xl font-bold text-blue-600">
                ?
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6 px-4">
          <QuestionHeader centered>
            Which number comes next in the sequence {currentRound.sequence.join(', ')}, ___?
          </QuestionHeader>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentRound.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="flex flex-col items-center gap-7"
            >
              {/* Number Sequence Row */}
              <div className="flex items-center justify-center gap-4">
                {currentRound.sequence.map((num, idx) => (
                  <React.Fragment key={num}>
                    <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-4xl font-bold text-slate-900 tabular-nums">
                      {num}
                    </div>
                    <span className="text-3xl font-semibold text-slate-400 self-end pb-1">,</span>
                    {idx === currentRound.sequence.length - 1 && (
                      <div
                        className={`w-20 h-20 rounded-2xl flex items-center justify-center text-4xl font-bold tabular-nums transition-colors ${
                          isSolved
                            ? 'bg-emerald-50 border-2 border-emerald-500 text-emerald-700'
                            : 'bg-white/85 border-2 border-dashed border-blue-400 text-blue-500'
                        }`}
                      >
                        {isSolved ? currentRound.answer : '?'}
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Colored Number Balls */}
              <div className="flex items-center justify-center gap-6">
                {currentRound.balls.map((ball) => {
                  const isCorrectBall = ball.value === currentRound.answer;
                  const wasWrong = wrongAttempts.includes(ball.value);
                  const isShaking = shakeBall === ball.value;

                  return (
                    <motion.button
                      key={ball.value}
                      type="button"
                      onClick={() => handleBallClick(ball.value)}
                      disabled={isSolved}
                      animate={isShaking ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
                      transition={{ duration: 0.32 }}
                      className={`relative w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold text-white tabular-nums transition-colors ${
                        isSolved
                          ? isCorrectBall
                            ? `${ball.bgClass} ring-4 ring-emerald-200`
                            : `${ball.bgClass} opacity-35 cursor-default`
                          : wasWrong
                          ? `${ball.bgClass} opacity-55 ${ball.hoverClass} cursor-pointer`
                          : `${ball.bgClass} ${ball.hoverClass} cursor-pointer`
                      }`}
                    >
                      {ball.value}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          <StepDots
            total={ROUNDS.length}
            current={roundIndex}
            completed={solvedRounds}
            onSelect={selectRound}
          />
        </div>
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

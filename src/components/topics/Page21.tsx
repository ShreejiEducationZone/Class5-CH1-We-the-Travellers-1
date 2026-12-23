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

const MIRA_ROWS = [
  { digits: '3, 7', dHigh: 7, dLow: 3, diff: 4, big: 73, small: 37, numDiff: 36 },
  { digits: '1, 9', dHigh: 9, dLow: 1, diff: 8, big: 91, small: 19, numDiff: 72 },
  { digits: '2, 8', dHigh: 8, dLow: 2, diff: 6, big: 82, small: 28, numDiff: 54 },
  { digits: '4, 5', dHigh: 5, dLow: 4, diff: 1, big: 54, small: 45, numDiff: 9 },
] as const;

const EXTEND_TARGETS = [
  { targetDiff: 2, examplePair: [3, 5] as [number, number] },
  { targetDiff: 3, examplePair: [2, 5] as [number, number] },
  { targetDiff: 5, examplePair: [2, 7] as [number, number] },
  { targetDiff: 7, examplePair: [1, 8] as [number, number] },
] as const;

interface StepsQuizItem {
  id: string;
  prompt: string;
  options: string[];
  correct: string;
  chainLabels: string[];
  note: string;
}

const STEPS_QUIZ: StepsQuizItem[] = [
  {
    id: 'third-step',
    prompt: 'Which pair of digits gives 9 in the 3rd subtraction?',
    options: ['4 and 5', '2 and 8', '2 and 5', '3 and 5'],
    correct: '2 and 5',
    chainLabels: ['52 − 25 = 27', '72 − 27 = 45', '54 − 45 = 9'],
    note: 'Pairs with difference 3 (like 14, 25, 36, 47, 58, 69) or difference 8 (19) reach 9 in 3 steps!',
  },
  {
    id: 'max-steps',
    prompt: 'Which pair takes the maximum possible steps (5 subtractions) to reach 9?',
    options: ['5 and 6', '2 and 7', '1 and 9', '3 and 5'],
    correct: '3 and 5',
    chainLabels: [
      '53 − 35 = 18',
      '81 − 18 = 63',
      '63 − 36 = 27',
      '72 − 27 = 45',
      '54 − 45 = 9',
    ],
    note: 'Any pair with difference 2 (13, 24, 35, 46, 57, 68, 79) takes the maximum 5 steps!',
  },
];

export const Page21: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  // Slide 2: Discover 9 × diff rule
  const [ruleSolved, setRuleSolved] = useState(false);
  const [ruleWrong, setRuleWrong] = useState<string | null>(null);

  // Slide 3: Extend table for diffs 2, 3, 5, 7
  const [extIdx, setExtIdx] = useState(0);
  const [extPicked, setExtPicked] = useState<number[]>([]);
  const [extSolvedMap, setExtSolvedMap] = useState<Record<number, boolean>>({});
  const [extError, setExtError] = useState<string | null>(null);
  const [extendedRows, setExtendedRows] = useState<
    Array<{ dLow: number; dHigh: number; diff: number; big: number; small: number; numDiff: number }>
  >([]);

  // Slide 4: 3rd step & max step quiz
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizSolvedMap, setQuizSolvedMap] = useState<Record<string, boolean>>({});
  const [quizWrong, setQuizWrong] = useState<string | null>(null);

  const wrongTimerRef = useRef<number | null>(null);
  const currentExtend = EXTEND_TARGETS[extIdx];
  const currentQuiz = STEPS_QUIZ[quizIdx];

  const isRuleSolved = ruleSolved || revealAnswers;
  const isExtSolved = !!extSolvedMap[currentExtend.targetDiff] || revealAnswers;
  const isQuizSolved = !!quizSolvedMap[currentQuiz.id] || revealAnswers;
  const effectiveShowAnswer = showAnswer || revealAnswers;

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
    };
  }, [setMascotVisible, stopTimer]);

  const handleRulePick = (opt: string) => {
    if (isRuleSolved) return;
    if (opt === '9 × diff') {
      setRuleSolved(true);
      setRuleWrong(null);
      setCompletedSlides((cs) => (cs.includes(2) ? cs : [...cs, 2]));
    } else {
      setRuleWrong(opt);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setRuleWrong(null), 1300);
    }
  };

  const handleExtDigitClick = (d: number) => {
    if (isExtSolved) return;
    setExtError(null);

    if (extPicked.includes(d)) {
      setExtPicked((prev) => prev.filter((x) => x !== d));
      return;
    }

    if (extPicked.length === 0) {
      setExtPicked([d]);
      return;
    }

    const first = extPicked[0];
    const diff = Math.abs(d - first);
    if (diff === currentExtend.targetDiff) {
      const dLow = Math.min(first, d);
      const dHigh = Math.max(first, d);
      const big = dHigh * 10 + dLow;
      const small = dLow * 10 + dHigh;
      setExtPicked([dLow, dHigh]);
      setExtSolvedMap((prev) => {
        const next = { ...prev, [diff]: true };
        if (Object.keys(next).length === EXTEND_TARGETS.length) {
          setCompletedSlides((cs) => (cs.includes(3) ? cs : [...cs, 3]));
        }
        return next;
      });
      setExtendedRows((prev) => {
        if (prev.some((r) => r.diff === diff)) return prev;
        return [...prev, { dLow, dHigh, diff, big, small, numDiff: big - small }];
      });
    } else {
      setExtPicked([first, d]);
      setExtError(
        `${Math.max(first, d)} − ${Math.min(first, d)} = ${diff}, not ${currentExtend.targetDiff}!`
      );
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => {
        setExtPicked([first]);
      }, 900);
    }
  };

  const selectExtend = (idx: number) => {
    setExtIdx(idx);
    setExtPicked([]);
    setExtError(null);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleQuizPick = (opt: string) => {
    if (isQuizSolved) return;
    if (opt === currentQuiz.correct) {
      setQuizWrong(null);
      setQuizSolvedMap((prev) => {
        const next = { ...prev, [currentQuiz.id]: true };
        if (Object.keys(next).length === STEPS_QUIZ.length) {
          setCompletedSlides((cs) => (cs.includes(4) ? cs : [...cs, 4]));
          markCompleted('page-21');
        }
        return next;
      });
    } else {
      setQuizWrong(opt);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setQuizWrong(null), 1300);
    }
  };

  const selectQuiz = (idx: number) => {
    setQuizIdx(idx);
    setQuizWrong(null);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    setShowClue(false);
    setShowAnswer(false);
    setRuleWrong(null);
    setExtError(null);
    setQuizWrong(null);
    if (slide === 1) {
      setCompletedSlides([]);
      setRuleSolved(false);
      setExtIdx(0);
      setExtPicked([]);
      setExtSolvedMap({});
      setExtendedRows([]);
      setQuizIdx(0);
      setQuizSolvedMap({});
    } else if (slide === 2) {
      setRuleSolved(false);
    } else if (slide === 3) {
      setExtIdx(0);
      setExtPicked([]);
      setExtSolvedMap({});
      setExtendedRows([]);
    } else {
      setQuizSolvedMap((prev) => {
        const next = { ...prev };
        delete next[currentQuiz.id];
        return next;
      });
    }
  };

  const sezyMood: MascotMood =
    (slide === 2 && isRuleSolved) || (slide === 3 && isExtSolved) || (slide === 4 && isQuizSolved)
      ? 'dance'
      : ruleWrong || extError || quizWrong
      ? 'sad'
      : 'curious';

  let statusText = "Tap Start Activity to explore Mira's subtraction table and secret 9× pattern.";
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Activity';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => setSlide(1);
    if (ruleWrong) {
      statusTone = 'error';
      statusText = 'Check 4 → 36 and 8 → 72! Which number times 4 equals 36?';
    } else if (isRuleSolved) {
      statusTone = 'success';
      statusText = 'Yes! Number Difference = 9 × Digit Difference!';
    } else {
      statusText = 'Look at the table and pick the pattern linking Digit Difference to Number Difference.';
    }
    actionLabel = 'Next Slide';
    onAction = () => {
      setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
      setSlide(3);
      setShowClue(false);
      setShowAnswer(false);
    };
  } else if (slide === 3) {
    onPrevious = () => {
      if (extIdx > 0) selectExtend(extIdx - 1);
      else setSlide(2);
    };
    if (extError) {
      statusTone = 'error';
      statusText = extError;
    } else if (isExtSolved) {
      statusTone = 'success';
      statusText = `9 × ${currentExtend.targetDiff} = ${9 * currentExtend.targetDiff}!`;
    } else {
      statusText = `Tap 2 digits whose difference is ${currentExtend.targetDiff}.`;
    }

    if (extIdx < EXTEND_TARGETS.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => selectExtend(extIdx + 1);
    } else {
      actionLabel = 'Next Slide';
      onAction = () => {
        setCompletedSlides((prev) => (prev.includes(3) ? prev : [...prev, 3]));
        setSlide(4);
        setShowClue(false);
        setShowAnswer(false);
      };
    }
  } else if (slide === 4) {
    onPrevious = () => {
      if (quizIdx > 0) selectQuiz(quizIdx - 1);
      else setSlide(3);
    };
    if (quizWrong) {
      statusTone = 'error';
      statusText = 'Try again! Count how many subtraction steps that pair takes.';
    } else if (isQuizSolved) {
      statusTone = 'success';
      statusText = currentQuiz.note;
    } else {
      statusText = 'Choose the digit pair that matches the subtraction step count.';
    }

    if (quizIdx < STEPS_QUIZ.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => selectQuiz(quizIdx + 1);
    } else {
      actionLabel = 'Next Page';
      onAction = () => {
        markCompleted('page-21');
        nextTopic();
      };
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-21"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? 'Part 1 · Find the 9× Pattern'
            : slide === 3
            ? `Part 2 · Extend Table (${extIdx + 1} of ${EXTEND_TARGETS.length})`
            : `Part 3 · Step Challenges (${quizIdx + 1} of ${STEPS_QUIZ.length})`
        }
        totalSlides={4}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={
          slide === 2
            ? 'Divide 36 by 4, 72 by 8, 54 by 6, and 9 by 1!'
            : slide === 3
            ? `Pick any two digits ${currentExtend.targetDiff} apart — for example ${currentExtend.examplePair[0]} and ${currentExtend.examplePair[1]}.`
            : 'Start with a pair and trace the subtractions until you hit 9.'
        }
        answerText={
          slide === 2
            ? 'Number Difference = 9 × Digit Difference (36 = 9×4, 72 = 9×8, 54 = 9×6, 9 = 9×1).'
            : slide === 3
            ? `Example for difference ${currentExtend.targetDiff}: ${currentExtend.examplePair[0]} and ${currentExtend.examplePair[1]} → 9 × ${currentExtend.targetDiff} = ${9 * currentExtend.targetDiff}.`
            : `${currentQuiz.prompt} Answer: ${currentQuiz.correct}.`
        }
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Let Us Explore · Book p. 12–13"
          title="Spot Mira's Secret Pattern"
          description="Discover why Mira's subtraction puzzle always gives a multiple of 9, extend the table for other differences, and find which pairs take 3 or 5 steps!"
          mascotMood="wave"
        />
      )}

      {slide === 2 && (
        <>
          <QuestionHeader>
            Compare the <span className="text-blue-600">Digit Difference</span> with the{' '}
            <span className="text-emerald-600">Number Difference</span>!
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4">
            <div className="w-full max-w-3xl rounded-2xl overflow-hidden border border-slate-200 bg-white">
              <table className="w-full border-collapse text-center">
                <thead>
                  <tr className="bg-amber-100 text-amber-950 text-base font-bold">
                    <th className="py-2.5 px-4 border-r border-amber-200">Digits</th>
                    <th className="py-2.5 px-4 border-r border-amber-200">Difference in Digits</th>
                    <th className="py-2.5 px-4">Difference in Numbers</th>
                  </tr>
                </thead>
                <tbody>
                  {MIRA_ROWS.map((row) => (
                    <tr key={row.digits} className="border-t border-slate-200 even:bg-slate-50/50 text-base">
                      <td className="py-2.5 px-4 font-bold text-slate-800 border-r border-slate-200 tabular-nums">
                        {row.digits}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-blue-700 border-r border-slate-200 tabular-nums">
                        {row.dHigh} − {row.dLow} ={' '}
                        <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 font-bold">
                          {row.diff}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-800 tabular-nums">
                        {row.big} − {row.small} = <strong className="text-emerald-700">{row.numDiff}</strong>
                        {isRuleSolved && (
                          <span className="ml-2 text-sm font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                            9 × {row.diff}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-lg font-semibold text-slate-700">
              How do we get <strong className="text-emerald-700">36, 72, 54, 9</strong> from{' '}
              <strong className="text-blue-700">4, 8, 6, 1</strong>?
            </p>

            <div className="w-full max-w-xl grid grid-cols-4 gap-3">
              {['5 × diff', '9 × diff', '10 × diff', '2 × diff'].map((opt) => {
                const isCorrect = opt === '9 × diff';
                const isWrong = ruleWrong === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    disabled={isRuleSolved}
                    onClick={() => handleRulePick(opt)}
                    animate={isWrong ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                    className={`py-3 rounded-xl border-2 text-base font-bold transition-colors ${
                      isRuleSolved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                        : isRuleSolved
                        ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                        : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                    }`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader className="flex-1 min-w-0">
              Choose any 2 digits whose difference is{' '}
              <span className="text-blue-600 tabular-nums">{currentExtend.targetDiff}</span> (9 × {currentExtend.targetDiff} ={' '}
              {9 * currentExtend.targetDiff}).
            </QuestionHeader>
            <StepDots
              total={EXTEND_TARGETS.length}
              current={extIdx}
              completed={EXTEND_TARGETS.map((t, i) => (extSolvedMap[t.targetDiff] ? i : -1)).filter((i) => i >= 0)}
              onSelect={selectExtend}
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-5">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                const picked = extPicked.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={isExtSolved}
                    onClick={() => handleExtDigitClick(d)}
                    className={`w-12 h-12 rounded-xl border-2 text-xl font-bold tabular-nums transition-colors cursor-pointer disabled:cursor-default ${
                      picked
                        ? isExtSolved
                          ? 'bg-emerald-600 border-emerald-700 text-white'
                          : 'bg-blue-600 border-blue-700 text-white'
                        : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-300 text-slate-800'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>

            {extendedRows.length > 0 && (
              <div className="w-full max-w-2xl rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <table className="w-full border-collapse text-center text-base">
                  <thead>
                    <tr className="bg-amber-100 text-amber-950 font-bold">
                      <th className="py-2 px-3 border-r border-amber-200">Your Digits</th>
                      <th className="py-2 px-3 border-r border-amber-200">Digit Difference</th>
                      <th className="py-2 px-3">Number Difference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extendedRows.map((r, i) => (
                      <tr key={i} className="border-t border-slate-200">
                        <td className="py-2 px-3 font-bold text-slate-800 border-r border-slate-200 tabular-nums">
                          {r.dLow}, {r.dHigh}
                        </td>
                        <td className="py-2 px-3 font-semibold text-blue-700 border-r border-slate-200 tabular-nums">
                          {r.dHigh} − {r.dLow} = <strong>{r.diff}</strong>
                        </td>
                        <td className="py-2 px-3 font-bold text-emerald-700 tabular-nums">
                          {r.big} − {r.small} = {r.numDiff} (9 × {r.diff})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {slide === 4 && (
        <>
          <div className="flex items-center justify-end gap-3 shrink-0">
            <StepDots
              total={STEPS_QUIZ.length}
              current={quizIdx}
              completed={STEPS_QUIZ.map((q, i) => (quizSolvedMap[q.id] ? i : -1)).filter((i) => i >= 0)}
              onSelect={selectQuiz}
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6">
            <QuestionHeader centered>{currentQuiz.prompt}</QuestionHeader>

            <div className="w-full max-w-xl grid grid-cols-2 gap-4">
              {currentQuiz.options.map((opt) => {
                const isCorrect = opt === currentQuiz.correct;
                const isWrong = quizWrong === opt;

                return (
                  <motion.button
                    key={opt}
                    type="button"
                    disabled={isQuizSolved}
                    onClick={() => handleQuizPick(opt)}
                    animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                    className={`px-5 py-5 rounded-2xl border-2 text-2xl font-bold tabular-nums transition-colors ${
                      isQuizSolved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                        : isQuizSolved
                        ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                        : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                    }`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>

            {isQuizSolved && (
              <div className="flex flex-col items-center gap-2.5">
                <div className="flex flex-wrap items-center justify-center gap-2 text-sm font-bold text-emerald-800 tabular-nums">
                  {currentQuiz.chainLabels.map((lbl, idx) => (
                    <span key={lbl} className="px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200">
                      {idx + 1}. {lbl}
                    </span>
                  ))}
                </div>
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-base font-semibold">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                  <span>{currentQuiz.note}</span>
                </div>
              </div>
            )}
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

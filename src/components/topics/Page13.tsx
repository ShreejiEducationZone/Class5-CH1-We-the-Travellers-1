import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Circle, XCircle } from 'lucide-react';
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

interface RoundingView {
  low: number;
  mid: number;
  high: number;
  result: number;
  startPct: number;
  endPct: number;
  decidingLabel: string;
}

interface CandidateNumber {
  num: number;
  isCorrect: boolean;
  vijay: RoundingView;
  suma: RoundingView;
}

const fmt = (n: number) => n.toLocaleString('en-IN');

const buildRoundingView = (num: number, step: 100 | 1000): RoundingView => {
  const low = Math.floor(num / step) * step;
  const high = low + step;
  const mid = low + step / 2;
  const digits = String(num).padStart(4, '0').split('').map(Number);
  const decidingDigit = step === 100 ? digits[2] : digits[1];
  const decidingPlace = step === 100 ? 'Tens' : 'Hundreds';
  const roundUp = decidingDigit >= 5;
  const result = roundUp ? high : low;
  const startPct = ((num - low) / step) * 100;
  const endPct = roundUp ? 100 : 0;

  return {
    low,
    mid,
    high,
    result,
    startPct,
    endPct,
    decidingLabel: `${decidingPlace} digit is ${decidingDigit} (${roundUp ? '≥ 5 → Up' : '< 5 → Down'})`,
  };
};

const CANDIDATE_NUMS = [7126, 7835, 7030, 6999] as const;

const CANDIDATES: CandidateNumber[] = CANDIDATE_NUMS.map((num) => {
  const vijay = buildRoundingView(num, 100);
  const suma = buildRoundingView(num, 1000);
  return {
    num,
    isCorrect: vijay.result === suma.result,
    vijay,
    suma,
  };
});

interface RoundingPanelProps {
  person: string;
  roleLabel: string;
  pronoun: 'he' | 'she';
  accent: 'blue' | 'indigo';
  num: number;
  view: RoundingView;
  revealed: boolean;
  onReveal: () => void;
}

const RoundingVisualCard: React.FC<RoundingPanelProps> = ({
  person,
  roleLabel,
  pronoun,
  accent,
  num,
  view,
  revealed,
  onReveal,
}) => {
  const isBlue = accent === 'blue';
  const mainHex = isBlue ? '#2563EB' : '#4F46E5';
  const softBg = isBlue ? 'bg-blue-50/70 border-blue-200' : 'bg-indigo-50/70 border-indigo-200';
  const pillStyle = isBlue ? 'bg-blue-600 text-white' : 'bg-indigo-600 text-white';

  const leftX = 44;
  const rightX = 396;
  const span = rightX - leftX;
  const lineY = 72;
  const startX = leftX + (view.startPct / 100) * span;
  const endX = leftX + (view.endPct / 100) * span;
  const midX = (leftX + rightX) / 2;
  const arcCtrlX = (startX + endX) / 2;
  const arcCtrlY = lineY - 44;

  return (
    <div
      className={`rounded-2xl border bg-white p-4 flex flex-col justify-between h-full ${
        revealed
          ? isBlue
            ? 'border-blue-300'
            : 'border-indigo-300'
          : 'border-slate-200'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className={`px-3 py-1 rounded-full text-sm font-bold ${pillStyle}`}>
            {person} · {roleLabel}
          </span>
          <span className="text-sm font-semibold text-slate-600 tabular-nums">
            {view.decidingLabel}
          </span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 leading-snug tabular-nums">
          If {person} rounds{' '}
          <span className={isBlue ? 'text-blue-600' : 'text-indigo-600'}>{fmt(num)}</span> to the{' '}
          {roleLabel.toLowerCase()}, what will {pronoun} get?
        </h3>
      </div>

      <div className={`my-2 rounded-xl border px-3 py-1.5 ${softBg}`}>
        <svg viewBox="0 0 440 116" className="w-full h-auto overflow-visible">
          <line
            x1={leftX}
            y1={lineY}
            x2={rightX}
            y2={lineY}
            stroke="#CBD5E1"
            strokeWidth="5"
            strokeLinecap="round"
          />

          <line
            x1={midX}
            y1={lineY - 12}
            x2={midX}
            y2={lineY + 13}
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeDasharray="4 3"
          />
          <text
            x={midX}
            y={lineY + 30}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#B45309"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            Half: {fmt(view.mid)}
          </text>

          <circle
            cx={leftX}
            cy={lineY}
            r={revealed && view.result === view.low ? 6.5 : 5}
            fill={revealed && view.result === view.low ? mainHex : '#94A3B8'}
          />
          <text
            x={leftX}
            y={lineY + 30}
            textAnchor="middle"
            fontSize="14.5"
            fontWeight="800"
            fill={revealed && view.result === view.low ? mainHex : '#334155'}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {fmt(view.low)}
          </text>

          <circle
            cx={rightX}
            cy={lineY}
            r={revealed && view.result === view.high ? 6.5 : 5}
            fill={revealed && view.result === view.high ? mainHex : '#94A3B8'}
          />
          <text
            x={rightX}
            y={lineY + 30}
            textAnchor="middle"
            fontSize="14.5"
            fontWeight="800"
            fill={revealed && view.result === view.high ? mainHex : '#334155'}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {fmt(view.high)}
          </text>

          {revealed && (
            <motion.path
              key={`arc-${num}-${person}`}
              d={`M ${startX} ${lineY - 6} Q ${arcCtrlX} ${arcCtrlY} ${endX} ${lineY - 8}`}
              fill="none"
              stroke={mainHex}
              strokeWidth="4"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.3 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          )}

          <circle cx={startX} cy={lineY} r="7" fill={mainHex} stroke="#FFFFFF" strokeWidth="2.5" />
          <rect
            x={Math.min(Math.max(startX - 31, 6), 440 - 68)}
            y={lineY - 44}
            width="62"
            height="24"
            rx="12"
            fill="#FFFFFF"
            stroke={mainHex}
            strokeWidth="2"
          />
          <text
            x={Math.min(Math.max(startX, 37), 440 - 37)}
            y={lineY - 27.5}
            textAnchor="middle"
            fontSize="13.5"
            fontWeight="800"
            fill={mainHex}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {fmt(num)}
          </text>
        </svg>
      </div>

      <button
        type="button"
        onClick={onReveal}
        className={`w-full h-12 rounded-xl border-2 flex items-center justify-center gap-2.5 transition-colors tabular-nums ${
          revealed
            ? isBlue
              ? 'bg-blue-50 border-blue-400 text-blue-800 cursor-default'
              : 'bg-indigo-50 border-indigo-400 text-indigo-800 cursor-default'
            : 'bg-amber-50 hover:bg-amber-100 border-dashed border-amber-500 text-amber-800 cursor-pointer'
        }`}
      >
        {revealed ? (
          <div className="flex items-center gap-2 text-xl font-bold">
            <span>{person}&apos;s Answer:</span>
            <span>{fmt(view.result)}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-base font-bold">
            <span className="w-7 h-7 rounded-lg bg-amber-400 text-white flex items-center justify-center text-base font-bold">
              ?
            </span>
            <span>Tap to reveal {person}&apos;s answer</span>
          </div>
        )}
      </button>
    </div>
  );
};

export const Page13: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [activeIdx, setActiveIdx] = useState(0);
  const [vijayRevealed, setVijayRevealed] = useState<Record<number, boolean>>({});
  const [sumaRevealed, setSumaRevealed] = useState<Record<number, boolean>>({});
  const [verdictMap, setVerdictMap] = useState<Record<number, 'same' | 'different'>>({});
  const [wrongVerdict, setWrongVerdict] = useState<string | null>(null);
  const wrongTimerRef = useRef<number | null>(null);

  const current = CANDIDATES[activeIdx];
  const isVijayOpen = !!vijayRevealed[current.num];
  const isSumaOpen = !!sumaRevealed[current.num];
  const bothOpen = isVijayOpen && isSumaOpen;
  const verdict = verdictMap[current.num] ?? null;
  const allChecked = CANDIDATES.every((c) => verdictMap[c.num] !== undefined);
  const effectiveShowAnswer = showAnswer || revealAnswers;

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
    };
  }, [setMascotVisible, stopTimer]);

  useEffect(() => {
    if (!revealAnswers || slide !== 2) return;
    setVijayRevealed((prev) => ({ ...prev, [current.num]: true }));
    setSumaRevealed((prev) => ({ ...prev, [current.num]: true }));
    setVerdictMap((prev) => ({
      ...prev,
      [current.num]: current.isCorrect ? 'same' : 'different',
    }));
    setWrongVerdict(null);
  }, [revealAnswers, slide, current]);

  useEffect(() => {
    if (allChecked) {
      setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
      markCompleted('page-13');
    }
  }, [allChecked, markCompleted]);

  const handleVerdictPick = (pick: 'same' | 'different') => {
    if (!bothOpen || verdict !== null) return;
    const expected = current.isCorrect ? 'same' : 'different';
    if (pick === expected) {
      setWrongVerdict(null);
      setVerdictMap((prev) => ({ ...prev, [current.num]: expected }));
    } else {
      setWrongVerdict(
        current.isCorrect
          ? `Both Vijay and Suma got ${fmt(current.vijay.result)} — tap "Same — Circle It!"`
          : `${fmt(current.vijay.result)} ≠ ${fmt(current.suma.result)} — they are different!`
      );
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setWrongVerdict(null), 2600);
    }
  };

  const selectCandidate = (idx: number) => {
    setActiveIdx(idx);
    setWrongVerdict(null);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    setShowClue(false);
    setShowAnswer(false);
    setWrongVerdict(null);
    if (slide === 1) {
      setCompletedSlides([]);
      setActiveIdx(0);
      setVijayRevealed({});
      setSumaRevealed({});
      setVerdictMap({});
    } else if (slide === 2) {
      setVijayRevealed((prev) => {
        const next = { ...prev };
        delete next[current.num];
        return next;
      });
      setSumaRevealed((prev) => {
        const next = { ...prev };
        delete next[current.num];
        return next;
      });
      setVerdictMap((prev) => {
        const next = { ...prev };
        delete next[current.num];
        return next;
      });
    } else {
      setSlide(2);
    }
  };

  const sezyMood: MascotMood =
    slide === 3
      ? 'dance'
      : verdict === 'same'
      ? 'dance'
      : verdict === 'different' || wrongVerdict
      ? 'sad'
      : bothOpen
      ? 'happy'
      : 'curious';

  let statusText = 'Tap Start Activity to compare Vijay (nearest 100) and Suma (nearest 1,000) for all 4 numbers.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Activity';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (activeIdx > 0) selectCandidate(activeIdx - 1);
      else setSlide(1);
    };
    if (wrongVerdict) {
      statusTone = 'error';
      statusText = wrongVerdict;
    } else if (verdict === 'same') {
      statusTone = 'success';
      statusText = `Match! Both Vijay and Suma got ${fmt(current.vijay.result)} for ${fmt(current.num)}.`;
    } else if (verdict === 'different') {
      statusTone = 'error';
      statusText = `Different! Vijay got ${fmt(current.vijay.result)} while Suma got ${fmt(current.suma.result)}.`;
    } else if (bothOpen) {
      statusText = `Vijay got ${fmt(current.vijay.result)} and Suma got ${fmt(current.suma.result)} — do they match?`;
    } else {
      statusText = `Tap both ? boxes above to compare ${fmt(current.num)}.`;
    }

    if (activeIdx < CANDIDATES.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => selectCandidate(activeIdx + 1);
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
    statusText = 'Both 7,030 and 6,999 round to 7,000 for Vijay and Suma!';
    actionLabel = 'Next Page';
    onAction = () => {
      markCompleted('page-13');
      nextTopic();
    };
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-13"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? `Testing ${fmt(current.num)} (${activeIdx + 1} of ${CANDIDATES.length})`
            : 'Comparison Summary'
        }
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={
          slide === 2
            ? 'Tap both ? boxes to reveal Vijay’s nearest 100 and Suma’s nearest 1,000, then check whether both answers match.'
            : 'Numbers very close to 7,000 round to 7,000 for both nearest 100 and nearest 1,000.'
        }
        answerText="7,030 and 6,999 give 7,000 for BOTH Vijay and Suma! (7,126 gives 7,100 vs 7,000; 7,835 gives 7,800 vs 8,000.)"
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Let Us Do · Q1 · Book p. 8"
          title="Vijay & Suma's Rounding Puzzle"
          description="Vijay rounds a number to the nearest hundred and Suma rounds the same number to the nearest thousand. Both get the same answer! Which of these numbers could they have used?"
          mascotMood="wave"
          visual={
            <div className="p-4 rounded-2xl bg-white/95 border border-slate-200 flex flex-col gap-2 min-w-[230px]">
              <div className="text-sm font-semibold text-slate-600 text-center">Candidate Numbers</div>
              <div className="grid grid-cols-2 gap-2">
                {CANDIDATE_NUMS.map((num) => (
                  <div
                    key={num}
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-center text-lg font-bold text-slate-900 tabular-nums"
                  >
                    {fmt(num)}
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
            <QuestionHeader>
              1. Vijay rounded a number to the nearest hundred and Suma rounded it to the nearest thousand, getting the same answer. Test {fmt(current.num)}:
            </QuestionHeader>
            <StepDots
              total={CANDIDATES.length}
              current={activeIdx}
              completed={CANDIDATES.map((c, i) => (verdictMap[c.num] !== undefined ? i : -1)).filter((i) => i >= 0)}
              onSelect={selectCandidate}
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-center gap-3 shrink-0">
              <span className="text-base font-semibold text-slate-600">Testing Number:</span>
              <div
                className={`relative px-6 py-1 rounded-xl border-2 transition-colors ${
                  verdict === 'same'
                    ? 'bg-emerald-50 border-emerald-400'
                    : verdict === 'different'
                    ? 'bg-rose-50 border-rose-300'
                    : 'bg-white border-blue-300'
                }`}
              >
                <span
                  className={`text-2xl font-bold tabular-nums ${
                    verdict === 'same'
                      ? 'text-emerald-800'
                      : verdict === 'different'
                      ? 'text-rose-700 line-through'
                      : 'text-slate-900'
                  }`}
                >
                  {fmt(current.num)}
                </span>
              </div>

              {bothOpen && verdict === null && (
                <div className="flex items-center gap-2 ml-4">
                  <button
                    type="button"
                    onClick={() => handleVerdictPick('same')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-400 text-slate-800 hover:text-emerald-800 text-sm font-semibold cursor-pointer transition-colors"
                  >
                    <Circle size={15} />
                    <span>Same — Circle It!</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerdictPick('different')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-400 text-slate-800 hover:text-rose-700 text-sm font-semibold cursor-pointer transition-colors"
                  >
                    <XCircle size={15} />
                    <span>Different Results</span>
                  </button>
                </div>
              )}

              {verdict !== null && (
                <div
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold ml-3 ${
                    verdict === 'same'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {verdict === 'same' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  <span>{verdict === 'same' ? 'Same Result' : 'Different Results'}</span>
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-2 gap-4">
              <RoundingVisualCard
                person="Vijay"
                roleLabel="Nearest 100"
                pronoun="he"
                accent="blue"
                num={current.num}
                view={current.vijay}
                revealed={isVijayOpen}
                onReveal={() => setVijayRevealed((prev) => ({ ...prev, [current.num]: true }))}
              />

              <RoundingVisualCard
                person="Suma"
                roleLabel="Nearest 1,000"
                pronoun="she"
                accent="indigo"
                num={current.num}
                view={current.suma}
                revealed={isSumaOpen}
                onReveal={() => setSumaRevealed((prev) => ({ ...prev, [current.num]: true }))}
              />
            </div>
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            7,030 and 6,999 give 7,000 for both Vijay (nearest 100) and Suma (nearest 1,000).
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-3xl grid grid-cols-2 gap-4">
              {CANDIDATES.map((c) => (
                <div
                  key={c.num}
                  className={`rounded-2xl border p-5 ${
                    c.isCorrect
                      ? 'bg-emerald-50/80 border-emerald-300'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl font-bold text-slate-900 tabular-nums">
                      {fmt(c.num)}
                    </span>
                    <span
                      className={`text-sm font-bold px-3 py-1 rounded-full ${
                        c.isCorrect
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {c.isCorrect ? 'Same Answer' : 'Different'}
                    </span>
                  </div>
                  <div className="text-base text-slate-700 tabular-nums">
                    Vijay (Nearest 100): <strong>{fmt(c.vijay.result)}</strong> · Suma (Nearest 1,000):{' '}
                    <strong>{fmt(c.suma.result)}</strong>
                  </div>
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

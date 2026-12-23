import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Delete, Undo2 } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';
import {
  Page7WordBuilder,
  WORD_BUILDER_CHALLENGES,
  normalizeWordBuilderText,
} from './Page7WordBuilder';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  BottomActionDock,
} from '../ui/LessonLayout';

type ChallengeMode = 'to-words' | 'to-number';
type TrainPhase = 'ready' | 'departing';

interface TrainChallenge {
  id: number;
  mode: ChallengeMode;
  numberFormatted: string;
  numberRaw: string;
  wordName: string;
  clue: string;
  wordParts?: string[];
  wordBank?: string[];
}

// All 14 fill-in-the-blank rows from NCERT Class 5 Q2 (Book p. 6)
const TRAIN_CHALLENGES: TrainChallenge[] = [
  {
    id: 1,
    mode: 'to-words',
    numberFormatted: '7,209',
    numberRaw: '7209',
    wordName: 'Seven thousand two hundred nine',
    clue: '7 is in Thousands, 2 in Hundreds, 0 in Tens, and 9 in Ones.',
    wordParts: ['Seven thousand', 'two hundred', 'nine'],
    wordBank: ['two hundred', 'ninety', 'Seven thousand', 'nine', 'twenty'],
  },
  {
    id: 2,
    mode: 'to-words',
    numberFormatted: '10,599',
    numberRaw: '10599',
    wordName: 'Ten thousand five hundred ninety-nine',
    clue: '10 is before the comma (Ten thousand), followed by 599.',
    wordParts: ['Ten thousand', 'five hundred', 'ninety-nine'],
    wordBank: ['ninety-nine', 'Ten thousand', 'nine hundred', 'five hundred', 'nineteen'],
  },
  {
    id: 3,
    mode: 'to-number',
    numberFormatted: '10,743',
    numberRaw: '10743',
    wordName: 'Ten thousand seven hundred forty-three',
    clue: 'Write 10, then a comma, then 743 (3 digits after the comma).',
  },
  {
    id: 4,
    mode: 'to-words',
    numberFormatted: '13,579',
    numberRaw: '13579',
    wordName: 'Thirteen thousand five hundred seventy-nine',
    clue: '13 is before the comma (Thirteen thousand), followed by 579.',
    wordParts: ['Thirteen thousand', 'five hundred', 'seventy-nine'],
    wordBank: ['five hundred', 'Thirty thousand', 'seventy-nine', 'Thirteen thousand', 'ninety-seven'],
  },
  {
    id: 5,
    mode: 'to-number',
    numberFormatted: '10,010',
    numberRaw: '10010',
    wordName: 'Ten thousand ten',
    clue: '10 before the comma, 0 in Hundreds, then 10 → 10,010.',
  },
  {
    id: 6,
    mode: 'to-number',
    numberFormatted: '56,491',
    numberRaw: '56491',
    wordName: 'Fifty-six thousand four hundred ninety-one',
    clue: '56 before the comma, then 491 after the comma.',
  },
  {
    id: 7,
    mode: 'to-words',
    numberFormatted: '45,045',
    numberRaw: '45045',
    wordName: 'Forty-five thousand forty-five',
    clue: 'Notice the 0 in the Hundreds place — skip "hundred"!',
    wordParts: ['Forty-five thousand', 'forty-five'],
    wordBank: ['four hundred', 'Forty-five thousand', 'fifty-four', 'forty-five', 'five hundred'],
  },
  {
    id: 8,
    mode: 'to-words',
    numberFormatted: '39,593',
    numberRaw: '39593',
    wordName: 'Thirty-nine thousand five hundred ninety-three',
    clue: '39 before the comma (Thirty-nine thousand), then 593.',
    wordParts: ['Thirty-nine thousand', 'five hundred', 'ninety-three'],
    wordBank: ['ninety-three', 'Thirty-nine thousand', 'thirty-nine', 'five hundred', 'Thirty thousand'],
  },
  {
    id: 9,
    mode: 'to-words',
    numberFormatted: '50,005',
    numberRaw: '50005',
    wordName: 'Fifty thousand five',
    clue: '50 before the comma, 0 Hundreds, 0 Tens, and 5 Ones.',
    wordParts: ['Fifty thousand', 'five'],
    wordBank: ['five hundred', 'fifty', 'Fifty thousand', 'five', 'Five thousand'],
  },
  {
    id: 10,
    mode: 'to-words',
    numberFormatted: '26,050',
    numberRaw: '26050',
    wordName: 'Twenty-six thousand fifty',
    clue: '26 before the comma, 0 in Hundreds, and 50 at the end.',
    wordParts: ['Twenty-six thousand', 'fifty'],
    wordBank: ['five hundred', 'Twenty-six thousand', 'fifteen', 'fifty', 'five'],
  },
  {
    id: 11,
    mode: 'to-words',
    numberFormatted: '81,200',
    numberRaw: '81200',
    wordName: 'Eighty-one thousand two hundred',
    clue: '81 before the comma, then 200 (two hundred) with 0 Tens and 0 Ones.',
    wordParts: ['Eighty-one thousand', 'two hundred'],
    wordBank: ['twenty', 'Eighty-one thousand', 'two', 'two hundred', 'Eighteen thousand'],
  },
  {
    id: 12,
    mode: 'to-number',
    numberFormatted: '90,009',
    numberRaw: '90009',
    wordName: 'Ninety thousand nine',
    clue: '90 before the comma, then 009 (two zeros before 9) → 90,009.',
  },
  {
    id: 13,
    mode: 'to-number',
    numberFormatted: '23,230',
    numberRaw: '23230',
    wordName: 'Twenty-three thousand two hundred thirty',
    clue: '23 before the comma, then 230 after the comma.',
  },
  {
    id: 14,
    mode: 'to-number',
    numberFormatted: '36,001',
    numberRaw: '36001',
    wordName: 'Thirty-six thousand one',
    clue: '36 before the comma, 0 Hundreds, 0 Tens, 1 One → 36,001.',
  },
];

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0'] as const;

const TrainWheel: React.FC<{ spinning: boolean; size?: number }> = ({
  spinning,
  size = 40,
}) => (
  <motion.div
    animate={spinning ? { rotate: -360 } : { rotate: 0 }}
    transition={
      spinning
        ? { repeat: Infinity, duration: 0.42, ease: 'linear' }
        : { duration: 0.25 }
    }
    style={{ width: size, height: size }}
    className="rounded-full bg-slate-800 border-4 border-slate-500 flex items-center justify-center relative"
  >
    <div className="w-3/5 h-3/5 rounded-full border-2 border-slate-400/80 flex items-center justify-center">
      <div className="w-2 h-2 rounded-full bg-amber-300" />
    </div>
    <div className="absolute inset-x-1.5 h-0.5 bg-slate-400/70" />
    <div className="absolute inset-y-1.5 w-0.5 bg-slate-400/70" />
  </motion.div>
);

export const Page7: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [trainIdx, setTrainIdx] = useState(0);
  const [completedTrainIds, setCompletedTrainIds] = useState<number[]>([]);
  const [selectedWordIndices, setSelectedWordIndices] = useState<number[]>([]);
  const [typedNumber, setTypedNumber] = useState('');
  const [trainStatus, setTrainStatus] = useState<'idle' | 'wrong' | 'go'>('idle');
  const [trainPhase, setTrainPhase] = useState<TrainPhase>('ready');
  const [trainFeedback, setTrainFeedback] = useState('');
  const [shakeTrain, setShakeTrain] = useState(false);

  const [wbIdx, setWbIdx] = useState(0);
  const [wbCompletedIds, setWbCompletedIds] = useState<number[]>([]);
  const [wbPlacedWords, setWbPlacedWords] = useState<string[]>([]);
  const [wbStatus, setWbStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [wbShakeZone, setWbShakeZone] = useState(false);

  const shakeTimerRef = useRef<number | null>(null);
  const departTimersRef = useRef<number[]>([]);

  const currentTrain = TRAIN_CHALLENGES[trainIdx];
  const wordBank = currentTrain.wordBank ?? [];
  const expectedParts = currentTrain.wordParts ?? [];
  const currentWb = WORD_BUILDER_CHALLENGES[wbIdx];

  const clearDepartTimers = useCallback(() => {
    departTimersRef.current.forEach((id) => window.clearTimeout(id));
    departTimersRef.current = [];
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      clearDepartTimers();
      stopTimer();
    };
  }, [setMascotVisible, stopTimer, clearDepartTimers]);

  const triggerShake = useCallback(() => {
    setShakeTrain(true);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => setShakeTrain(false), 380);
  }, []);

  const jumpToTrain = useCallback(
    (idx: number) => {
      clearDepartTimers();
      setTrainIdx(idx);
      setSelectedWordIndices([]);
      setTypedNumber('');
      setTrainStatus('idle');
      setTrainPhase('ready');
      setTrainFeedback('');
      setShowClue(false);
      setShowAnswer(false);
      setShakeTrain(false);
    },
    [clearDepartTimers]
  );

  const selectWordBuilder = useCallback((targetIdx: number) => {
    setWbIdx(targetIdx);
    setWbPlacedWords([]);
    setWbStatus('idle');
    setWbShakeZone(false);
    setShowClue(false);
    setShowAnswer(false);
  }, []);

  const handlePickWordTile = (bankIdx: number) => {
    if (trainStatus === 'go') return;
    if (selectedWordIndices.includes(bankIdx)) return;
    if (selectedWordIndices.length >= expectedParts.length) return;
    setSelectedWordIndices((prev) => [...prev, bankIdx]);
    if (trainStatus === 'wrong') {
      setTrainStatus('idle');
      setTrainFeedback('');
    }
  };

  const handleRemoveWordSlot = (slotPos: number) => {
    if (trainStatus === 'go') return;
    setSelectedWordIndices((prev) => prev.filter((_, i) => i !== slotPos));
    if (trainStatus === 'wrong') {
      setTrainStatus('idle');
      setTrainFeedback('');
    }
  };

  const handleUndoWord = () => {
    if (trainStatus === 'go' || selectedWordIndices.length === 0) return;
    setSelectedWordIndices((prev) => prev.slice(0, -1));
    if (trainStatus === 'wrong') {
      setTrainStatus('idle');
      setTrainFeedback('');
    }
  };

  const handleKeyPress = useCallback(
    (key: string) => {
      if (trainStatus === 'go') return;
      if (typedNumber.length >= 8) return;
      if (key === ',' && (typedNumber.length === 0 || typedNumber.endsWith(','))) return;
      setTypedNumber((prev) => prev + key);
      if (trainStatus === 'wrong') {
        setTrainStatus('idle');
        setTrainFeedback('');
      }
    },
    [trainStatus, typedNumber]
  );

  const handleBackspace = useCallback(() => {
    if (trainStatus === 'go' || typedNumber.length === 0) return;
    setTypedNumber((prev) => prev.slice(0, -1));
    if (trainStatus === 'wrong') {
      setTrainStatus('idle');
      setTrainFeedback('');
    }
  }, [trainStatus, typedNumber]);

  const launchSuccessDeparture = useCallback(
    (successText: string) => {
      clearDepartTimers();
      setTrainStatus('go');
      setTrainFeedback(successText);
      setCompletedTrainIds((prev) =>
        prev.includes(currentTrain.id) ? prev : [...prev, currentTrain.id]
      );

      const t1 = window.setTimeout(() => {
        setTrainPhase('departing');
      }, 380);

      const t2 = window.setTimeout(() => {
        if (trainIdx < TRAIN_CHALLENGES.length - 1) {
          jumpToTrain(trainIdx + 1);
        } else {
          setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
          setSlide(3);
          setShowClue(false);
          setShowAnswer(false);
        }
      }, 1150);

      departTimersRef.current = [t1, t2];
    },
    [clearDepartTimers, currentTrain.id, trainIdx, jumpToTrain]
  );

  const handleStartTrain = useCallback(() => {
    if (trainStatus === 'go') return;

    if (currentTrain.mode === 'to-words') {
      const builtParts = selectedWordIndices.map((i) => wordBank[i]);
      if (builtParts.length < expectedParts.length) return;
      const isMatch = expectedParts.every((part, i) => builtParts[i] === part);
      if (isMatch) {
        launchSuccessDeparture(
          `All aboard! ${currentTrain.numberFormatted} = ${currentTrain.wordName}!`
        );
      } else {
        setTrainStatus('wrong');
        setTrainFeedback('Not quite right — tap any word tile on the coach to remove it and try again!');
        triggerShake();
      }
    } else {
      const cleaned = typedNumber.trim();
      if (!cleaned) return;
      if (cleaned === currentTrain.numberFormatted) {
        launchSuccessDeparture(
          `All aboard! ${currentTrain.wordName} = ${currentTrain.numberFormatted}!`
        );
      } else if (cleaned.replace(/,/g, '') === currentTrain.numberRaw) {
        setTrainStatus('wrong');
        setTrainFeedback(
          cleaned.includes(',')
            ? 'Your digits are right, but the comma is in the wrong spot — count 3 digits from the right!'
            : 'Your digits are right! Add the comma (,) 3 digits from the right.'
        );
        triggerShake();
      } else {
        setTrainStatus('wrong');
        setTrainFeedback('Check each place value carefully — watch out for zeros in the middle!');
        triggerShake();
      }
    }
  }, [
    trainStatus,
    currentTrain,
    selectedWordIndices,
    wordBank,
    expectedParts,
    typedNumber,
    launchSuccessDeparture,
    triggerShake,
  ]);

  useEffect(() => {
    if (slide !== 2 || currentTrain.mode !== 'to-number') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (trainStatus === 'go') return;
      if (/^[0-9]$/.test(e.key) || e.key === ',') {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleStartTrain();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slide, currentTrain.mode, trainStatus, handleKeyPress, handleBackspace, handleStartTrain]);

  const handleWbAddWord = useCallback(
    (word: string) => {
      if (wbStatus === 'correct' || wbPlacedWords.length >= 10) return;
      setWbPlacedWords((prev) => [...prev, word]);
      if (wbStatus === 'wrong') setWbStatus('idle');
    },
    [wbStatus, wbPlacedWords.length]
  );

  const handleWbCheck = () => {
    if (wbStatus === 'correct' || wbPlacedWords.length === 0) return;
    const built = normalizeWordBuilderText(wbPlacedWords.join(' '));
    const expected = normalizeWordBuilderText(currentWb.wordName);
    if (built === expected) {
      setWbStatus('correct');
      setWbCompletedIds((prev) =>
        prev.includes(currentWb.id) ? prev : [...prev, currentWb.id]
      );
      if (wbIdx === WORD_BUILDER_CHALLENGES.length - 1) {
        setCompletedSlides((prev) => (prev.includes(3) ? prev : [...prev, 3]));
        markCompleted('page-7');
      }
    } else {
      setWbStatus('wrong');
      setWbShakeZone(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setWbShakeZone(false), 380);
    }
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      jumpToTrain(0);
      selectWordBuilder(0);
      setCompletedTrainIds([]);
      setWbCompletedIds([]);
      setCompletedSlides([]);
    } else if (slide === 2) {
      jumpToTrain(trainIdx);
    } else {
      selectWordBuilder(wbIdx);
    }
  };

  const canStartTrain =
    currentTrain.mode === 'to-words'
      ? selectedWordIndices.length === expectedParts.length
      : typedNumber.length > 0;

  const sezyMood: MascotMood =
    slide === 2
      ? trainStatus === 'go'
        ? 'dance'
        : trainStatus === 'wrong'
        ? 'sad'
        : canStartTrain
        ? 'happy'
        : 'curious'
      : wbStatus === 'correct'
      ? 'dance'
      : wbStatus === 'wrong'
      ? 'sad'
      : wbPlacedWords.length > 0
      ? 'happy'
      : 'curious';

  const effectiveShowAnswer = showAnswer || revealAnswers;
  const clueText = slide === 2 ? currentTrain.clue : currentWb.clue;
  const answerText =
    slide === 2
      ? currentTrain.mode === 'to-words'
        ? `${currentTrain.numberFormatted} = ${currentTrain.wordName}`
        : `${currentTrain.wordName} = ${currentTrain.numberFormatted}`
      : `${currentWb.numberFormatted} = ${currentWb.wordName}`;

  let statusText = 'Tap Start Game to fill all 14 numbers and number names from Book p. 6.';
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
      if (trainIdx > 0) jumpToTrain(trainIdx - 1);
      else setSlide(1);
    };
    if (trainStatus === 'go') {
      statusTone = 'success';
      statusText = trainFeedback;
      actionLabel = 'Departing...';
      onAction = () => {};
      actionDisabled = true;
    } else if (trainStatus === 'wrong') {
      statusTone = 'error';
      statusText = trainFeedback;
      actionLabel = 'Start Train';
      onAction = handleStartTrain;
      actionDisabled = !canStartTrain;
    } else {
      statusText = canStartTrain
        ? 'Ready! Tap Start Train to send this express down the track.'
        : currentTrain.mode === 'to-words'
        ? `Tap ${expectedParts.length} word tiles in order to load the coach.`
        : 'Type the number with a comma 3 digits from the right.';
      actionLabel = canStartTrain
        ? 'Start Train'
        : trainIdx < TRAIN_CHALLENGES.length - 1
        ? 'Next Step'
        : 'Next Slide';
      onAction = canStartTrain
        ? handleStartTrain
        : trainIdx < TRAIN_CHALLENGES.length - 1
        ? () => jumpToTrain(trainIdx + 1)
        : () => {
            setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
            setSlide(3);
            setShowClue(false);
            setShowAnswer(false);
          };
    }
  } else if (slide === 3) {
    onPrevious = () => {
      if (wbIdx > 0) selectWordBuilder(wbIdx - 1);
      else setSlide(2);
    };
    if (wbStatus === 'correct') {
      statusTone = 'success';
      statusText = `Correct! ${currentWb.numberFormatted} = ${currentWb.wordName}`;
      if (wbIdx < WORD_BUILDER_CHALLENGES.length - 1) {
        actionLabel = 'Next Step';
        onAction = () => selectWordBuilder(wbIdx + 1);
      } else {
        actionLabel = 'Next Page';
        onAction = () => {
          markCompleted('page-7');
          nextTopic();
        };
      }
    } else if (wbStatus === 'wrong') {
      statusTone = 'error';
      statusText = `Not quite! Check the place value words for ${currentWb.numberFormatted}.`;
      actionLabel = 'Check';
      onAction = handleWbCheck;
      actionDisabled = wbPlacedWords.length === 0;
    } else {
      statusText =
        wbPlacedWords.length > 0
          ? 'Tap Check when your number name is ready.'
          : `Drag or tap word chips from the tray to write ${currentWb.numberFormatted} in words.`;
      actionLabel =
        wbPlacedWords.length > 0
          ? 'Check'
          : wbIdx < WORD_BUILDER_CHALLENGES.length - 1
          ? 'Next Step'
          : 'Next Page';
      onAction =
        wbPlacedWords.length > 0
          ? handleWbCheck
          : wbIdx < WORD_BUILDER_CHALLENGES.length - 1
          ? () => selectWordBuilder(wbIdx + 1)
          : () => {
              markCompleted('page-7');
              nextTopic();
            };
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-7"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? `Number Express · Row ${trainIdx + 1} of ${TRAIN_CHALLENGES.length}`
            : `Word Builder · ${wbIdx + 1} of ${WORD_BUILDER_CHALLENGES.length}`
        }
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          clearDepartTimers();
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
          badgeText="Let Us Do · Q2 · Book p. 6"
          title="Fill in the Blanks Appropriately"
          description="Match each number with its number name using commas as required across all 14 Number Express rows, then build full number names from the Word Tray!"
          mascotMood="wave"
          visual={
            <div className="p-4 rounded-2xl bg-white/95 border border-slate-200 flex flex-col gap-2 min-w-[260px]">
              <div className="flex items-center justify-between gap-4 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200">
                <span className="text-lg font-bold text-slate-900 tabular-nums">7,209</span>
                <span className="text-sm font-semibold text-blue-700">Seven thousand two hundred nine</span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-lg font-bold text-slate-900 tabular-nums">10,743</span>
                <span className="text-sm font-semibold text-amber-800">Ten thousand seven hundred forty-three</span>
              </div>
            </div>
          }
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader className="flex-1 min-w-0">
              {currentTrain.mode === 'to-words'
                ? 'Fill in the blanks appropriately — build the number name on the coach.'
                : 'Fill in the blanks appropriately — use commas as required on the engine.'}
            </QuestionHeader>
            <div className="flex items-center gap-1 shrink-0">
              {TRAIN_CHALLENGES.map((t, idx) => {
                const isDone = completedTrainIds.includes(t.id);
                const isCurrent = idx === trainIdx;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => jumpToTrain(idx)}
                    title={`Row ${t.id}`}
                    className={`w-[22px] h-[22px] rounded-full text-[11px] font-semibold tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-blue-600 text-white'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-white/90 hover:bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {t.id}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
            <div className="relative flex-1 min-h-[250px] rounded-2xl overflow-hidden border border-sky-200 bg-gradient-to-b from-[#CBEBFF] via-[#E6F5FF] to-[#F4FAFF]">
              {/* Bottom-anchored track & signal so wheels always sit flush on the rail */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[196px]" aria-hidden="true">
                <div className="absolute inset-x-0 bottom-0 h-[44px] bg-[#4ADE80]/65" />
                <div className="absolute inset-x-0 bottom-[40px] h-[14px] bg-[#94A3B8]" />
                <svg
                  viewBox="0 0 1240 10"
                  preserveAspectRatio="xMinYMid slice"
                  className="absolute inset-x-0 bottom-[42px] w-full h-[10px]"
                >
                  {Array.from({ length: 38 }).map((_, idx) => (
                    <rect
                      key={idx}
                      x={idx * 34}
                      y="0"
                      width="16"
                      height="10"
                      rx="2"
                      fill="#78350F"
                      opacity="0.82"
                    />
                  ))}
                </svg>
                <div className="absolute inset-x-0 bottom-[52px] h-[5px] bg-[#475569]">
                  <div className="h-[2px] w-full bg-[#CBD5E1]" />
                </div>

                {/* Signal Post anchored cleanly at the track */}
                <div className="absolute left-[22px] bottom-[54px] flex flex-col items-center">
                  <div className="w-[22px] h-[44px] rounded-[6px] bg-slate-800 flex flex-col items-center justify-center gap-1.5 py-1.5">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{
                        backgroundColor:
                          trainStatus === 'wrong'
                            ? '#EF4444'
                            : trainStatus === 'go'
                            ? '#334155'
                            : '#F59E0B',
                      }}
                    />
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{
                        backgroundColor: trainStatus === 'go' ? '#22C55E' : '#334155',
                      }}
                    />
                  </div>
                  <div className="w-[6px] h-[94px] bg-slate-600 rounded-b-[2px] -mt-0.5" />
                </div>
              </div>

              <div className="absolute inset-0 flex items-end justify-center pb-[57px]">
                <motion.div
                  key={currentTrain.id}
                  initial={{ x: 1100 }}
                  animate={
                    trainPhase === 'departing'
                      ? { x: -1200 }
                      : shakeTrain
                      ? { x: [0, -8, 8, -5, 5, 0] }
                      : { x: 0 }
                  }
                  transition={
                    trainPhase === 'departing'
                      ? { duration: 0.75, ease: [0.45, 0, 0.9, 0.45] }
                      : shakeTrain
                      ? { duration: 0.34 }
                      : { type: 'spring', stiffness: 115, damping: 19 }
                  }
                  className="flex items-end"
                >
                  <div className="relative w-[306px] flex flex-col items-stretch">
                    <AnimatePresence>
                      {trainStatus === 'go' && (
                        <div className="pointer-events-none absolute -top-8 left-8 z-30">
                          {[0, 1, 2].map((puff) => (
                            <motion.div
                              key={puff}
                              initial={{ opacity: 0.9, y: 12, x: 0, scale: 0.5 }}
                              animate={{
                                opacity: 0,
                                y: -28 - puff * 10,
                                x: 18 + puff * 16,
                                scale: 1.2 + puff * 0.2,
                              }}
                              transition={{ duration: 0.65, delay: puff * 0.12 }}
                              className="absolute w-7 h-7 rounded-full bg-white/90 border border-sky-100"
                            />
                          ))}
                        </div>
                      )}
                    </AnimatePresence>

                    <div className="relative h-[52px] flex items-end justify-between pl-7 pr-2">
                      <div className="flex flex-col items-center">
                        <div className="w-10 h-3 rounded-t-md bg-slate-800" />
                        <div className="w-7 h-8 bg-slate-700 border-x-2 border-slate-800" />
                      </div>
                      <div className="w-10 h-5 rounded-t-full bg-amber-400 border-2 border-b-0 border-amber-600" />
                      <div className="relative w-[110px] h-[52px] rounded-t-2xl bg-blue-700 border-2 border-b-0 border-blue-900 flex items-end justify-center">
                        <div className="absolute -top-2 -left-2 -right-2 h-3 rounded-full bg-slate-800" />
                        <div className="w-[82px] h-[38px] mb-1 rounded-t-xl bg-sky-100 border-2 border-blue-900/70 flex items-end justify-center overflow-hidden">
                          <div className="translate-y-1.5">
                            <Mascot3D mood={sezyMood} width={52} height={56} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`relative h-[108px] rounded-l-2xl rounded-tr-sm border-2 border-b-4 transition-colors flex items-center justify-center px-4 pl-6 ${
                        trainStatus === 'go'
                          ? 'bg-emerald-600 border-emerald-800'
                          : trainStatus === 'wrong' && currentTrain.mode === 'to-number'
                          ? 'bg-rose-600 border-rose-800'
                          : 'bg-blue-600 border-blue-800'
                      }`}
                    >
                      <div className="pointer-events-none absolute inset-x-0 bottom-2 h-1.5 bg-amber-300/85" />
                      <div className="w-full flex flex-col items-center">
                        <span className="text-xs font-semibold text-blue-100 mb-1">
                          Engine Number
                        </span>
                        {currentTrain.mode === 'to-words' ? (
                          <div className="w-full py-1.5 px-3 rounded-xl bg-white border-2 border-blue-900/20 text-center text-3xl font-bold text-slate-900 tabular-nums">
                            {currentTrain.numberFormatted}
                          </div>
                        ) : (
                          <div
                            className={`w-full min-h-[50px] py-1.5 px-3 rounded-xl border-2 flex items-center justify-center text-3xl font-bold tabular-nums tracking-wider transition-colors ${
                              trainStatus === 'go'
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                : trainStatus === 'wrong'
                                ? 'bg-rose-50 border-rose-300 text-rose-700'
                                : typedNumber
                                ? 'bg-white border-amber-300 text-slate-900'
                                : 'bg-white/90 border-dashed border-blue-300 text-slate-400'
                            }`}
                          >
                            {typedNumber || '_,___'}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="relative h-[40px] flex items-start justify-around px-6 -mt-2">
                      <div className="absolute top-1.5 inset-x-2 h-2.5 rounded-full bg-slate-800" />
                      <div className="relative z-10"><TrainWheel spinning={trainPhase === 'departing'} /></div>
                      <div className="relative z-10"><TrainWheel spinning={trainPhase === 'departing'} /></div>
                      <div className="relative z-10"><TrainWheel spinning={trainPhase === 'departing'} /></div>
                    </div>
                  </div>

                  <div className="w-[20px] h-[16px] mb-[50px] bg-slate-700 border-y-2 border-slate-900 flex items-center justify-center shrink-0">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-300 border border-slate-900" />
                  </div>

                  <div className="relative w-[574px] flex flex-col items-stretch">
                    <div className="h-[14px] mx-2 rounded-t-2xl bg-slate-800 border-b-2 border-amber-400" />
                    <div
                      className={`relative h-[132px] rounded-b-xl rounded-t-sm border-2 border-b-4 transition-colors flex flex-col items-center justify-center px-5 pb-2 ${
                        trainStatus === 'go'
                          ? 'bg-emerald-50 border-emerald-600'
                          : trainStatus === 'wrong' && currentTrain.mode === 'to-words'
                          ? 'bg-rose-50 border-rose-500'
                          : 'bg-amber-50 border-amber-500'
                      }`}
                    >
                      <div
                        className={`pointer-events-none absolute inset-x-0 bottom-2 h-2 ${
                          trainStatus === 'go' ? 'bg-emerald-500/80' : 'bg-blue-600/85'
                        }`}
                      />
                      <span className="text-xs font-semibold text-amber-900/80 mb-1">
                        Coach · Number Name
                      </span>

                      {currentTrain.mode === 'to-number' ? (
                        <div
                          className={`w-full py-3 px-4 rounded-xl bg-white border-2 border-amber-200 text-center font-bold text-slate-900 leading-snug whitespace-nowrap ${
                            currentTrain.wordName.length > 34
                              ? 'text-lg'
                              : currentTrain.wordName.length > 26
                              ? 'text-xl'
                              : 'text-2xl'
                          }`}
                        >
                          {currentTrain.wordName}
                        </div>
                      ) : (
                        <div className="w-full py-2.5 px-3 rounded-xl bg-white/90 border-2 border-amber-200 flex flex-wrap items-center justify-center gap-2 min-h-[62px]">
                          {expectedParts.map((_, slotPos) => {
                            const bankIdx = selectedWordIndices[slotPos];
                            const word = bankIdx !== undefined ? wordBank[bankIdx] : null;
                            return word ? (
                              <button
                                key={`coach-slot-${slotPos}-${bankIdx}`}
                                type="button"
                                disabled={trainStatus === 'go'}
                                onClick={() => handleRemoveWordSlot(slotPos)}
                                title="Tap to remove"
                                className={`px-3.5 py-1.5 rounded-xl border-2 text-base font-bold transition-colors ${
                                  trainStatus === 'go'
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                                    : trainStatus === 'wrong'
                                    ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                                    : 'bg-blue-50 hover:bg-rose-50 border-blue-400 hover:border-rose-300 text-blue-950 cursor-pointer'
                                }`}
                              >
                                {word}
                              </button>
                            ) : (
                              <div
                                key={`coach-empty-${slotPos}`}
                                className="min-w-[130px] h-[40px] px-3 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/40 flex items-center justify-center text-sm font-semibold text-amber-800/65"
                              >
                                Word {slotPos + 1}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="relative h-[40px] flex items-start justify-between px-10 -mt-2">
                      <div className="absolute top-1.5 inset-x-3 h-2.5 rounded-full bg-slate-800" />
                      <div className="flex items-center gap-4 relative z-10">
                        <TrainWheel spinning={trainPhase === 'departing'} />
                        <TrainWheel spinning={trainPhase === 'departing'} />
                      </div>
                      <div className="flex items-center gap-4 relative z-10">
                        <TrainWheel spinning={trainPhase === 'departing'} />
                        <TrainWheel spinning={trainPhase === 'departing'} />
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>

            <div className="shrink-0 rounded-2xl border border-slate-200 bg-white/95 px-5 py-3 flex items-center justify-between gap-4">
              {currentTrain.mode === 'to-words' ? (
                <>
                  <div className="flex-1 flex flex-wrap items-center justify-center gap-2.5">
                    {wordBank.map((word, idx) => {
                      const isUsed = selectedWordIndices.includes(idx);
                      const isDisabled =
                        isUsed ||
                        trainStatus === 'go' ||
                        selectedWordIndices.length >= expectedParts.length;
                      return (
                        <button
                          key={`${currentTrain.id}-bank-${idx}`}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => handlePickWordTile(idx)}
                          className={`px-4 py-2 rounded-xl border-2 border-b-4 text-base font-bold transition-colors ${
                            isUsed
                              ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-default'
                              : isDisabled
                              ? 'bg-white border-slate-200 text-slate-400 cursor-default'
                              : 'bg-slate-50 hover:bg-blue-50 border-slate-300 hover:border-blue-400 text-slate-900 cursor-pointer'
                          }`}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                  {selectedWordIndices.length > 0 && trainStatus !== 'go' && (
                    <button
                      type="button"
                      onClick={handleUndoWord}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer shrink-0"
                    >
                      <Undo2 size={15} />
                      <span>Undo</span>
                    </button>
                  )}
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center gap-2">
                  {KEYPAD_KEYS.map((key) => {
                    const isComma = key === ',';
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={trainStatus === 'go'}
                        onClick={() => handleKeyPress(key)}
                        className={`w-[58px] h-[50px] rounded-xl border-2 border-b-4 text-2xl font-bold tabular-nums flex items-center justify-center transition-colors ${
                          trainStatus === 'go'
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-default'
                            : isComma
                            ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900 cursor-pointer'
                            : 'bg-slate-50 hover:bg-blue-50 border-slate-300 hover:border-blue-400 text-slate-900 cursor-pointer'
                        }`}
                        aria-label={isComma ? 'Comma' : `Digit ${key}`}
                      >
                        {key}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={trainStatus === 'go' || typedNumber.length === 0}
                    onClick={handleBackspace}
                    aria-label="Backspace"
                    className="w-[66px] h-[50px] rounded-xl border-2 border-b-4 bg-white hover:bg-rose-50 disabled:bg-slate-100 border-slate-300 hover:border-rose-300 disabled:border-slate-200 text-slate-700 hover:text-rose-700 disabled:text-slate-300 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default"
                  >
                    <Delete size={20} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            Drag words from the tray to write the number in words.
          </QuestionHeader>
          <Page7WordBuilder
            idx={wbIdx}
            completedIds={wbCompletedIds}
            placedWords={wbPlacedWords}
            status={wbStatus}
            shakeZone={wbShakeZone}
            onSelectChallenge={selectWordBuilder}
            onAddWord={handleWbAddWord}
            onRemoveWordAt={(pos) => {
              if (wbStatus === 'correct') return;
              setWbPlacedWords((prev) => prev.filter((_, i) => i !== pos));
              if (wbStatus === 'wrong') setWbStatus('idle');
            }}
            onUndo={() => {
              if (wbStatus === 'correct' || wbPlacedWords.length === 0) return;
              setWbPlacedWords((prev) => prev.slice(0, -1));
              if (wbStatus === 'wrong') setWbStatus('idle');
            }}
          />
        </>
      )}

      <BottomActionDock
        statusText={statusText}
        statusTone={statusTone}
        mascotMood={sezyMood}
        showMascot={slide === 3}
        actionLabel={actionLabel}
        onAction={onAction}
        actionDisabled={actionDisabled}
        onPrevious={onPrevious}
      />
    </LessonStage>
  );
};

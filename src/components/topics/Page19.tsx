import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play } from 'lucide-react';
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

type PileKey = 'A' | 'B';
type FirstPlayer = 'you' | 'sezy';

const PILE_SIZE_OPTIONS = [1, 2, 3, 7] as const;

const getStoneWidth = (indexFromBottom: number, totalStart: number) => {
  const ratio = indexFromBottom / Math.max(1, totalStart);
  return Math.round(152 - ratio * 54);
};

interface AutoStep {
  pile: PileKey;
  count: number;
  who: 'Sanju' | 'Mira';
  note: string;
}

const buildAutoScript = (size: number): AutoStep[] => {
  if (size === 1) {
    return [
      { pile: 'A', count: 1, who: 'Sanju', note: 'Sanju takes 1 from Pile A.' },
      { pile: 'B', count: 1, who: 'Mira', note: 'Mira mirrors: takes 1 from Pile B and wins!' },
    ];
  }
  if (size === 2) {
    return [
      { pile: 'A', count: 1, who: 'Sanju', note: 'Sanju takes 1 from Pile A.' },
      { pile: 'B', count: 1, who: 'Mira', note: 'Mira mirrors: takes 1 from Pile B (1 & 1).' },
      { pile: 'A', count: 1, who: 'Sanju', note: 'Sanju takes the last 1 from Pile A.' },
      { pile: 'B', count: 1, who: 'Mira', note: 'Mira takes the last 1 from Pile B and wins!' },
    ];
  }
  if (size === 3) {
    return [
      { pile: 'A', count: 2, who: 'Sanju', note: 'Sanju takes 2 from Pile A.' },
      { pile: 'B', count: 2, who: 'Mira', note: 'Mira mirrors: takes 2 from Pile B (1 & 1).' },
      { pile: 'B', count: 1, who: 'Sanju', note: 'Sanju takes 1 from Pile B.' },
      { pile: 'A', count: 1, who: 'Mira', note: 'Mira takes the last pebble from Pile A and wins!' },
    ];
  }
  return [
    { pile: 'A', count: 3, who: 'Sanju', note: 'Sanju takes 3 from Pile A (leaves 4 & 7).' },
    { pile: 'B', count: 3, who: 'Mira', note: 'Mira mirrors: takes 3 from Pile B (4 & 4 equal!).' },
    { pile: 'B', count: 2, who: 'Sanju', note: 'Sanju takes 2 from Pile B (leaves 4 & 2).' },
    { pile: 'A', count: 2, who: 'Mira', note: 'Mira mirrors: takes 2 from Pile A (2 & 2 equal!).' },
    { pile: 'A', count: 2, who: 'Sanju', note: 'Sanju empties Pile A (takes 2).' },
    { pile: 'B', count: 2, who: 'Mira', note: 'Mira empties Pile B (takes last 2) and wins!' },
  ];
};

export const Page19: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [pileSize, setPileSize] = useState<number>(7);
  const [firstPlayer, setFirstPlayer] = useState<FirstPlayer>('sezy');

  const [piles, setPiles] = useState<{ A: number; B: number }>({ A: 7, B: 7 });
  const [isYourTurn, setIsYourTurn] = useState(false);
  const [winner, setWinner] = useState<'you' | 'sezy' | 'mira' | null>(null);
  const [statusMsg, setStatusMsg] = useState('Sezy goes first...');

  const [hoverPick, setHoverPick] = useState<{ pile: PileKey; count: number } | null>(null);
  const [isAutoMode, setIsAutoMode] = useState(false);
  const timersRef = useRef<number[]>([]);
  const effectiveShowAnswer = showAnswer || revealAnswers;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearTimers();
      stopTimer();
    };
  }, [setMascotVisible, stopTimer, clearTimers]);

  const startRound = useCallback(
    (nextSize: number, nextFirst: FirstPlayer) => {
      clearTimers();
      setIsAutoMode(false);
      setWinner(null);
      setHoverPick(null);
      setPiles({ A: nextSize, B: nextSize });
      const youStart = nextFirst === 'you';
      setIsYourTurn(youStart);
      setStatusMsg(
        youStart
          ? 'Your turn! Tap any stone to pick it and all stones above it.'
          : 'Sezy goes first...'
      );
    },
    [clearTimers]
  );

  // Sezy AI Turn
  useEffect(() => {
    if (slide !== 2 || isAutoMode || isYourTurn || winner !== null) return;
    if (piles.A === 0 && piles.B === 0) return;

    const tid = window.setTimeout(() => {
      let takePile: PileKey = 'A';
      let takeCount = 1;

      if (piles.A !== piles.B) {
        if (piles.A > piles.B) {
          takePile = 'A';
          takeCount = piles.A - piles.B;
        } else {
          takePile = 'B';
          takeCount = piles.B - piles.A;
        }
      } else {
        takePile = Math.random() < 0.5 ? 'A' : 'B';
        const avail = piles[takePile];
        const maxPick = avail === 1 ? 1 : Math.min(3, avail);
        takeCount = Math.floor(Math.random() * maxPick) + 1;
      }

      const next = {
        ...piles,
        [takePile]: piles[takePile] - takeCount,
      };
      setPiles(next);

      if (next.A === 0 && next.B === 0) {
        setWinner('sezy');
        setStatusMsg(`Sezy took the last ${takeCount} from Pile ${takePile} and won!`);
      } else {
        setIsYourTurn(true);
        setStatusMsg(`Sezy took ${takeCount} from Pile ${takePile}. Your turn!`);
      }
    }, 800);

    timersRef.current.push(tid);
    return () => window.clearTimeout(tid);
  }, [slide, isAutoMode, isYourTurn, winner, piles]);

  const handlePlayerPick = (pile: PileKey, count: number) => {
    if (!isYourTurn || isAutoMode || winner !== null || count <= 0 || piles[pile] < count) return;

    setHoverPick(null);
    const next = {
      ...piles,
      [pile]: piles[pile] - count,
    };
    setPiles(next);

    if (next.A === 0 && next.B === 0) {
      setWinner('you');
      setStatusMsg(`You took the last ${count} from Pile ${pile} and WON!`);
      setCompletedSlides((cs) => (cs.includes(2) ? cs : [...cs, 2]));
      markCompleted('page-19');
    } else {
      setIsYourTurn(false);
      setStatusMsg(`You took ${count} from Pile ${pile}. Sezy is thinking...`);
    }
  };

  const handleToggleAuto = () => {
    if (isAutoMode) {
      startRound(pileSize, firstPlayer);
      return;
    }

    clearTimers();
    setShowAnswer(false);
    setShowClue(false);
    setWinner(null);
    setHoverPick(null);
    setIsAutoMode(true);
    setIsYourTurn(false);

    let simPiles = { A: pileSize, B: pileSize };
    setPiles({ ...simPiles });
    setStatusMsg('Auto Demo: Watch how Mira (2nd player) always wins!');

    const script = buildAutoScript(pileSize);
    script.forEach((step, idx) => {
      const t = window.setTimeout(() => {
        simPiles = {
          ...simPiles,
          [step.pile]: Math.max(0, simPiles[step.pile] - step.count),
        };
        setPiles({ ...simPiles });
        setStatusMsg(step.note);

        if (idx === script.length - 1) {
          setWinner('mira');
          setIsAutoMode(false);
          setCompletedSlides((cs) => (cs.includes(2) ? cs : [...cs, 2]));
          markCompleted('page-19');
        }
      }, (idx + 1) * 1450);

      timersRef.current.push(t);
    });
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setCompletedSlides([]);
      startRound(7, 'sezy');
      setPileSize(7);
      setFirstPlayer('sezy');
    } else if (slide === 2) {
      startRound(pileSize, firstPlayer);
    } else {
      setSlide(2);
      startRound(pileSize, firstPlayer);
    }
  };

  const dynamicClue = (() => {
    if (piles.A !== piles.B) {
      const larger: PileKey = piles.A > piles.B ? 'A' : 'B';
      const diff = Math.abs(piles.A - piles.B);
      return `Make both piles equal! Take ${diff} pebble${diff > 1 ? 's' : ''} from Pile ${larger} so both piles have ${Math.min(
        piles.A,
        piles.B
      )}.`;
    }
    return 'Both piles are equal right now! Whoever goes SECOND can mirror every move on the other pile and always win.';
  })();

  const mascotMood: MascotMood =
    slide === 3
      ? 'dance'
      : winner === 'you' || winner === 'mira'
      ? 'dance'
      : winner === 'sezy'
      ? 'happy'
      : isYourTurn
      ? 'curious'
      : 'happy';

  const renderPile = (key: PileKey, count: number) => {
    const canInteract = isYourTurn && !isAutoMode && winner === null && count > 0;
    const stones = Array.from({ length: count }, (_, idx) => idx);

    return (
      <div className="flex flex-col items-center justify-end h-full">
        <div className="flex-1 w-full flex flex-col-reverse items-center justify-start pb-2 relative">
          <AnimatePresence initial={false}>
            {stones.map((idxFromBottom) => {
              const pickCount = count - idxFromBottom;
              const isHighlighted =
                canInteract && hoverPick?.pile === key && pickCount <= hoverPick.count;
              const widthPx = getStoneWidth(idxFromBottom, Math.max(pileSize, count));

              return (
                <motion.button
                  key={`${key}-stone-${idxFromBottom}`}
                  type="button"
                  layout
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.2 }}
                  disabled={!canInteract}
                  onMouseEnter={() => {
                    if (canInteract) setHoverPick({ pile: key, count: pickCount });
                  }}
                  onMouseLeave={() => {
                    if (hoverPick?.pile === key) setHoverPick(null);
                  }}
                  onClick={() => handlePlayerPick(key, pickCount)}
                  style={{ width: widthPx }}
                  className={`h-7 -mt-1 rounded-full border-2 transition-colors relative flex items-center justify-center ${
                    isHighlighted
                      ? 'bg-amber-200 border-amber-500 -translate-y-0.5 cursor-pointer z-10'
                      : canInteract
                      ? 'bg-gradient-to-b from-stone-300 via-stone-400 to-stone-500 border-stone-700 hover:border-amber-500 cursor-pointer'
                      : 'bg-gradient-to-b from-stone-300 via-stone-400 to-stone-500 border-stone-700 cursor-default'
                  }`}
                >
                  <div className="w-[62%] h-1.5 rounded-full bg-white/35 -mt-1.5 pointer-events-none" />
                  {canInteract &&
                    hoverPick?.pile === key &&
                    hoverPick.count === pickCount && (
                      <span className="absolute -right-[72px] px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-xs font-bold whitespace-nowrap pointer-events-none">
                        Pick {pickCount}
                      </span>
                    )}
                </motion.button>
              );
            })}
          </AnimatePresence>

          {count === 0 && (
            <div className="text-sm font-semibold text-slate-400 pb-6">Empty Pile</div>
          )}
        </div>

        <div className="w-40 py-2 px-4 rounded-xl bg-slate-50 border border-slate-200 text-center shrink-0">
          <div className="text-sm font-semibold text-slate-600">Pile {key}</div>
          <div className="text-lg font-bold text-slate-900 tabular-nums">
            {count} pebble{count === 1 ? '' : 's'}
          </div>
        </div>
      </div>
    );
  };

  let statusText = 'Tap Start Game to play Pile of Pebbles against Sezy and discover the winning trick.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Game';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
    startRound(pileSize, firstPlayer);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => setSlide(1);
    statusText = statusMsg;
    statusTone = winner === 'you' || winner === 'mira' ? 'success' : 'neutral';
    actionLabel = 'See Winning Trick';
    onAction = () => {
      setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
      setSlide(3);
      setShowClue(false);
      setShowAnswer(false);
    };
  } else if (slide === 3) {
    onPrevious = () => setSlide(2);
    statusTone = 'success';
    statusText = 'Mirror strategy unlocked: always play second and match every move on the opposite pile!';
    actionLabel = 'Next Page';
    onAction = () => {
      markCompleted('page-19');
      nextTopic();
    };
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-19"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? `Pebbles: ${pileSize} each · ${firstPlayer === 'sezy' ? 'Sezy 1st' : 'You 1st'}`
            : 'Winning Strategy'
        }
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={(s) => {
          setSlide(s);
          setShowClue(false);
          setShowAnswer(false);
        }}
        clueText={slide === 2 ? dynamicClue : 'Let the other player go first when both piles start equal.'}
        answerText="Always play second! Whatever number of pebbles the first player takes from one pile, take the exact same number from the other pile so you always take the very last pebble."
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Pastime Mathematics · Q2 · Book p. 12"
          title="Pile of Pebbles"
          description="Two equal piles of 7 pebbles! Take as many pebbles as you wish from ONE pile on your turn. Whoever picks the very last pebble wins — can you find the winning secret?"
          mascotMood="wave"
        />
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader>
              2. Pick any number of pebbles from ONE pile. Whoever takes the last pebble wins!
            </QuestionHeader>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-full px-2.5 py-1">
                <span className="text-sm font-semibold text-slate-600 px-1">Pebbles:</span>
                {PILE_SIZE_OPTIONS.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setPileSize(sz);
                      startRound(sz, firstPlayer);
                    }}
                    className={`px-2.5 py-0.5 rounded-full text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                      pileSize === sz ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-full p-1">
                <button
                  type="button"
                  onClick={() => {
                    setFirstPlayer('you');
                    startRound(pileSize, 'you');
                  }}
                  className={`px-3 py-0.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                    firstPlayer === 'you' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  You 1st
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFirstPlayer('sezy');
                    startRound(pileSize, 'sezy');
                  }}
                  className={`px-3 py-0.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                    firstPlayer === 'sezy' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Sezy 1st
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleAuto}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-sm font-semibold transition-colors cursor-pointer ${
                  isAutoMode
                    ? 'bg-blue-600 border-blue-700 text-white'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <Play size={14} />
                <span>{isAutoMode ? 'Stop' : 'Auto Demo'}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 rounded-2xl bg-white border border-slate-200 px-8 py-4 grid grid-cols-[1fr_250px_1fr] gap-6 items-center">
            {renderPile('A', piles.A)}

            <div className="flex flex-col items-center justify-center text-center">
              <Mascot3D mood={mascotMood} width={120} height={128} />
              <div
                className={`mt-3 px-4 py-2.5 rounded-xl border text-base font-semibold leading-snug ${
                  winner === 'you' || winner === 'mira'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : winner === 'sezy'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {statusMsg}
              </div>
              {winner && (
                <button
                  type="button"
                  onClick={() => startRound(pileSize, firstPlayer)}
                  className="mt-3 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Play Round Again
                </button>
              )}
            </div>

            {renderPile('B', piles.B)}
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            The Mirror Strategy: Why Playing Second Always Wins!
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-slate-800 text-base">
                <strong className="text-blue-800">1. Equal Start:</strong> Both Pile A and Pile B start with the exact same number of pebbles (like 7 and 7).
              </div>
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-slate-800 text-base">
                <strong className="text-amber-800">2. Copy Every Move:</strong> If you play <strong>second</strong>, copy the first player&apos;s exact move on the <strong>other pile</strong>.
              </div>
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 text-base">
                <strong>3. Guaranteed Win:</strong> Every time they take from one pile, you match it on the other — so you will always take the very last pebble!
              </div>
            </div>
          </div>
        </>
      )}

      <BottomActionDock
        statusText={statusText}
        statusTone={statusTone}
        mascotMood={mascotMood}
        showMascot={slide === 3}
        actionLabel={actionLabel}
        onAction={onAction}
        onPrevious={onPrevious}
      />
    </LessonStage>
  );
};

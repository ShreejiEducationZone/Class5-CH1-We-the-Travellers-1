import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Minus,
  Plus,
  TreeDeciduous,
} from 'lucide-react';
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

interface SpotterItem {
  id: string;
  context: 'Classroom' | 'A Tree' | 'Village / Town / City';
  title: string;
  exampleEstimate: string;
  digitType: '4-digit' | '5-digit';
  explanation: string;
  badgeClass: string;
  icon: React.ReactNode;
}

const SPOTTER_ITEMS: SpotterItem[] = [
  {
    id: 'cls-4',
    context: 'Classroom',
    title: 'Total pages in 30 student notebooks (100 pages each)',
    exampleEstimate: '30 × 100 = 3,000 pages',
    digitType: '4-digit',
    explanation: '3,000 has 4 digits (from 1,000 to 9,999)!',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: <BookOpen size={15} />,
  },
  {
    id: 'cls-5',
    context: 'Classroom',
    title: 'Total words in 20 storybooks (1,000 words each)',
    exampleEstimate: '20 × 1,000 = 20,000 words',
    digitType: '5-digit',
    explanation: '20,000 has 5 digits (10,000 or more)!',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: <BookOpen size={15} />,
  },
  {
    id: 'tree-4',
    context: 'A Tree',
    title: 'Leaves on a small young mango tree',
    exampleEstimate: 'About 3,500 leaves',
    digitType: '4-digit',
    explanation: 'A young tree usually has a few thousand leaves — a 4-digit number!',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: <TreeDeciduous size={15} />,
  },
  {
    id: 'tree-5',
    context: 'A Tree',
    title: 'Leaves on a huge, old banyan tree',
    exampleEstimate: 'About 45,000 leaves',
    digitType: '5-digit',
    explanation: 'A giant spreading tree holds tens of thousands of leaves — a 5-digit number!',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: <TreeDeciduous size={15} />,
  },
  {
    id: 'town-4',
    context: 'Village / Town / City',
    title: 'Number of houses in a village',
    exampleEstimate: 'About 1,200 houses',
    digitType: '4-digit',
    explanation: 'A village typically has around one to a few thousand houses (4-digit)!',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: <Building2 size={15} />,
  },
  {
    id: 'town-5',
    context: 'Village / Town / City',
    title: 'People living in a busy town',
    exampleEstimate: 'About 35,000 people',
    digitType: '5-digit',
    explanation: 'A town holds tens of thousands of people — a 5-digit number!',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: <Building2 size={15} />,
  },
];

const fmt = (n: number) => n.toLocaleString('en-IN');

const digitCountLabel = (n: number) => {
  const len = String(Math.abs(n)).length;
  return `${len}-digit`;
};

export const Page17: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  // Slide 2: Book Lab
  const [bookPages, setBookPages] = useState(200);
  const [wordsPerPage, setWordsPerPage] = useState(50);
  const [foundFourDigitBook, setFoundFourDigitBook] = useState(false);

  // Slide 3: School Lab
  const [classrooms, setClassrooms] = useState(20);
  const [studentsInClass, setStudentsInClass] = useState(35);
  const [booksPerStudent, setBooksPerStudent] = useState(6);

  // Slide 4: 4-Digit vs 5-Digit Spotter
  const [spotIdx, setSpotIdx] = useState(0);
  const [spotSolvedMap, setSpotSolvedMap] = useState<Record<string, boolean>>({});
  const [spotWrong, setSpotWrong] = useState<'4-digit' | '5-digit' | null>(null);
  const wrongTimerRef = useRef<number | null>(null);

  const totalBookWords = bookPages * wordsPerPage;
  const bookDigits = String(totalBookWords).length;
  const classBooks = studentsInClass * booksPerStudent;
  const schoolBooks = classBooks * classrooms;
  const classPages = classBooks * 100;

  const currentSpot = SPOTTER_ITEMS[spotIdx];
  const isSpotSolved = !!spotSolvedMap[currentSpot.id] || revealAnswers;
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
    if (slide === 2 && totalBookWords >= 1000 && totalBookWords <= 9999) {
      setFoundFourDigitBook(true);
    }
  }, [slide, totalBookWords]);

  const handleSpotPick = (choice: '4-digit' | '5-digit') => {
    if (isSpotSolved) return;
    if (choice === currentSpot.digitType) {
      setSpotWrong(null);
      setSpotSolvedMap((prev) => {
        const next = { ...prev, [currentSpot.id]: true };
        if (Object.keys(next).length === SPOTTER_ITEMS.length) {
          setCompletedSlides((cs) => (cs.includes(4) ? cs : [...cs, 4]));
          markCompleted('page-17');
        }
        return next;
      });
    } else {
      setSpotWrong(choice);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setSpotWrong(null), 1400);
    }
  };

  const selectSpot = (idx: number) => {
    setSpotIdx(idx);
    setSpotWrong(null);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    setShowClue(false);
    setShowAnswer(false);
    setSpotWrong(null);
    if (slide === 1) {
      setCompletedSlides([]);
      setBookPages(200);
      setWordsPerPage(50);
      setFoundFourDigitBook(false);
      setClassrooms(20);
      setStudentsInClass(35);
      setBooksPerStudent(6);
      setSpotIdx(0);
      setSpotSolvedMap({});
    } else if (slide === 2) {
      setBookPages(200);
      setWordsPerPage(50);
      setFoundFourDigitBook(false);
    } else if (slide === 3) {
      setClassrooms(20);
      setStudentsInClass(35);
      setBooksPerStudent(6);
    } else {
      setSpotSolvedMap((prev) => {
        const next = { ...prev };
        delete next[currentSpot.id];
        return next;
      });
    }
  };

  const sezyMood: MascotMood =
    slide === 4
      ? isSpotSolved
        ? 'dance'
        : spotWrong
        ? 'sad'
        : 'curious'
      : slide === 2 && foundFourDigitBook
      ? 'happy'
      : 'curious';

  let statusText = 'Tap Start Activity to discover where 4-digit and 5-digit numbers appear around us.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Start Activity';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => setSlide(1);
    statusTone = foundFourDigitBook ? 'success' : 'neutral';
    statusText = foundFourDigitBook
      ? 'Nice! Fewer pages or fewer words per page gives a 4-digit total word count!'
      : 'Adjust Pages or Words per Page to turn the 5-digit total (10,000) into a 4-digit count!';
    actionLabel = 'Next Slide';
    onAction = () => {
      setCompletedSlides((prev) => (prev.includes(2) ? prev : [...prev, 2]));
      setSlide(3);
      setShowClue(false);
      setShowAnswer(false);
    };
  } else if (slide === 3) {
    onPrevious = () => setSlide(2);
    statusText = 'Set (a) classrooms, (b) students in class, and (c) books per student to watch totals grow.';
    actionLabel = 'Next Slide';
    onAction = () => {
      setCompletedSlides((prev) => (prev.includes(3) ? prev : [...prev, 3]));
      setSlide(4);
      setShowClue(false);
      setShowAnswer(false);
    };
  } else if (slide === 4) {
    onPrevious = () => {
      if (spotIdx > 0) selectSpot(spotIdx - 1);
      else setSlide(3);
    };
    if (spotWrong) {
      statusTone = 'error';
      statusText = `Count the digits in ${currentSpot.exampleEstimate}!`;
    } else if (isSpotSolved) {
      statusTone = 'success';
      statusText = currentSpot.explanation;
    } else {
      statusText = 'Decide whether this real-world count is a 4-digit or 5-digit number.';
    }

    if (spotIdx < SPOTTER_ITEMS.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => selectSpot(spotIdx + 1);
    } else {
      actionLabel = 'Next Page';
      onAction = () => {
        markCompleted('page-17');
        nextTopic();
      };
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-17"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? 'Part 1 · Inside a Book'
            : slide === 3
            ? 'Part 2 · Try This With Our School'
            : `Part 3 · Real-World Spotter (${spotIdx + 1} of ${SPOTTER_ITEMS.length})`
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
            ? 'Try 100 pages × 50 words = 5,000 words (a 4-digit number!).'
            : slide === 3
            ? 'Multiply classrooms × students × books to find total books in the school.'
            : `Estimate: ${currentSpot.exampleEstimate}. Count how many digits that number has!`
        }
        answerText={
          slide === 2
            ? '200 pages × 50 words = 10,000 words (5-digit). Fewer than 10,000 words is 4-digit.'
            : slide === 3
            ? `Currently: ${fmt(classBooks)} books in class, ${fmt(schoolBooks)} books in school, ${fmt(classPages)} pages in class.`
            : `${currentSpot.title}: ${currentSpot.digitType} (${currentSpot.exampleEstimate})`
        }
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="Finding Large Numbers Around Us · Book p. 10–11"
          title="4-Digit & 5-Digit Numbers Around Us"
          description="Where do 4-digit and 5-digit numbers appear in books, classrooms, trees, and towns? Explore interactive counters and test your intuition!"
          mascotMood="wave"
        />
      )}

      {slide === 2 && (
        <>
          <QuestionHeader>
            A book has around <span className="text-blue-600 tabular-nums">{bookPages} pages</span>, with about{' '}
            <span className="text-indigo-600 tabular-nums">{wordsPerPage} words</span> on each page.
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 p-6 flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-5">
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col items-center">
                  <span className="text-sm font-semibold text-slate-600 mb-1">Pages in Book</span>
                  <div className="flex items-center gap-4 my-1">
                    <button
                      type="button"
                      onClick={() => setBookPages((p) => Math.max(20, p - 20))}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-3xl font-bold text-blue-600 tabular-nums w-20 text-center">
                      {bookPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBookPages((p) => Math.min(300, p + 20))}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={300}
                    step={10}
                    value={bookPages}
                    onChange={(e) => setBookPages(Number(e.target.value))}
                    className="w-full mt-2 accent-blue-600 cursor-pointer"
                  />
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col items-center">
                  <span className="text-sm font-semibold text-slate-600 mb-1">Words per Page</span>
                  <div className="flex items-center gap-4 my-1">
                    <button
                      type="button"
                      onClick={() => setWordsPerPage((w) => Math.max(10, w - 10))}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-3xl font-bold text-indigo-600 tabular-nums w-20 text-center">
                      {wordsPerPage}
                    </span>
                    <button
                      type="button"
                      onClick={() => setWordsPerPage((w) => Math.min(100, w + 10))}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={wordsPerPage}
                    onChange={(e) => setWordsPerPage(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              <div
                className={`rounded-2xl border p-5 flex items-center justify-between gap-3 transition-colors ${
                  bookDigits === 5
                    ? 'bg-indigo-50/70 border-indigo-200'
                    : bookDigits === 4
                    ? 'bg-emerald-50/80 border-emerald-200'
                    : 'bg-amber-50/80 border-amber-200'
                }`}
              >
                <div className="text-2xl font-bold text-slate-900 tabular-nums">
                  {bookPages} × {wordsPerPage} ={' '}
                  <span
                    className={
                      bookDigits === 5
                        ? 'text-indigo-700'
                        : bookDigits === 4
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }
                  >
                    {fmt(totalBookWords)} words
                  </span>
                </div>

                <span
                  className={`px-3.5 py-1.5 rounded-full text-sm font-bold border ${
                    bookDigits === 5
                      ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                      : bookDigits === 4
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}
                >
                  {digitCountLabel(totalBookWords)} number
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            Try This With Our School: Set (a), (b), and (c) to watch 3-digit, 4-digit &amp; 5-digit numbers grow!
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-base font-semibold text-slate-800">
                  <strong className="text-blue-600">(a)</strong> Our school has{' '}
                  <strong className="text-blue-700 tabular-nums">{classrooms}</strong> classrooms.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setClassrooms((c) => Math.max(5, c - 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-10 text-center font-bold text-slate-900 tabular-nums">{classrooms}</span>
                  <button
                    type="button"
                    onClick={() => setClassrooms((c) => Math.min(60, c + 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-base font-semibold text-slate-800">
                  <strong className="text-indigo-600">(b)</strong> There are{' '}
                  <strong className="text-indigo-700 tabular-nums">{studentsInClass}</strong> students in my class.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStudentsInClass((s) => Math.max(10, s - 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-10 text-center font-bold text-slate-900 tabular-nums">{studentsInClass}</span>
                  <button
                    type="button"
                    onClick={() => setStudentsInClass((s) => Math.min(60, s + 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-base font-semibold text-slate-800">
                  <strong className="text-emerald-600">(c)</strong> Each student carries{' '}
                  <strong className="text-emerald-700 tabular-nums">{booksPerStudent}</strong> books →{' '}
                  <strong className="tabular-nums">{fmt(classBooks)} books</strong> in our classroom!
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBooksPerStudent((b) => Math.max(2, b - 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-10 text-center font-bold text-slate-900 tabular-nums">{booksPerStudent}</span>
                  <button
                    type="button"
                    onClick={() => setBooksPerStudent((b) => Math.min(15, b + 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-blue-700">Books in Whole School</span>
                    <span className="text-sm font-bold px-2.5 py-0.5 rounded-full bg-white text-blue-700 border border-blue-200">
                      {digitCountLabel(schoolBooks)}
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">
                    {fmt(schoolBooks)} books
                  </div>
                  <div className="text-sm text-slate-600 tabular-nums">
                    {classrooms} classrooms × {fmt(classBooks)} books
                  </div>
                </div>

                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-emerald-700">Pages in Our Classroom</span>
                    <span className="text-sm font-bold px-2.5 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
                      {digitCountLabel(classPages)}
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">
                    {fmt(classPages)} pages
                  </div>
                  <div className="text-sm text-slate-600 tabular-nums">
                    {fmt(classBooks)} books × 100 pages each
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {slide === 4 && (
        <>
          <div className="flex items-center justify-end gap-3 shrink-0">
            <StepDots
              total={SPOTTER_ITEMS.length}
              current={spotIdx}
              completed={SPOTTER_ITEMS.map((item, i) => (spotSolvedMap[item.id] ? i : -1)).filter((i) => i >= 0)}
              onSelect={selectSpot}
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-5">
            <QuestionHeader centered>
              Is this count usually a 4-digit or 5-digit number?
            </QuestionHeader>

            <span className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-sm font-semibold border ${currentSpot.badgeClass}`}>
              {currentSpot.icon}
              <span>{currentSpot.context}</span>
            </span>

            <div>
              <h3 className="text-3xl font-bold text-slate-900 leading-snug mb-2">
                {currentSpot.title}
              </h3>
              <p className="text-lg font-semibold text-blue-600 tabular-nums">
                Estimate: {currentSpot.exampleEstimate}
              </p>
            </div>

            <div className="w-full max-w-xl grid grid-cols-2 gap-4">
              {(['4-digit', '5-digit'] as const).map((choice) => {
                const isCorrect = choice === currentSpot.digitType;
                const isWrong = spotWrong === choice;
                const rangeLabel = choice === '4-digit' ? '1,000 – 9,999' : '10,000 – 99,999';

                return (
                  <motion.button
                    key={choice}
                    type="button"
                    disabled={isSpotSolved}
                    onClick={() => handleSpotPick(choice)}
                    animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                    transition={{ duration: 0.28 }}
                    className={`px-6 py-5 rounded-2xl border-2 transition-colors ${
                      isSpotSolved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                        : isSpotSolved
                        ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                        : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                    }`}
                  >
                    <div className="text-2xl font-bold">{choice}</div>
                    <div className="text-sm font-semibold opacity-75 tabular-nums mt-0.5">
                      ({rangeLabel})
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {isSpotSolved && (
              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-base font-semibold">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                <span>{currentSpot.explanation}</span>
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

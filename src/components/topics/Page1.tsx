import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bus, Car, Train, Plane } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { useMascot } from '../../context/MascotContext';
import { MascotMood } from '../mascot/mascotTypes';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  OpenIntroCanvas,
  StepDots,
  BottomActionDock,
} from '../ui/LessonLayout';

const VEHICLES = [
  { id: 'bus', name: 'Bus', icon: <Bus size={34} className="text-blue-600" /> },
  { id: 'car', name: 'Car', icon: <Car size={34} className="text-emerald-600" /> },
  { id: 'train', name: 'Train', icon: <Train size={34} className="text-amber-600" /> },
  { id: 'plane', name: 'Plane', icon: <Plane size={34} className="text-violet-600" /> },
];

const STORY_SCENES = [
  {
    image: `${import.meta.env.BASE_URL}images/image 1.jpg`,
    alt: 'Ancient travel on foot and animals',
    text: 'Thousands of years ago, people travelled long distances on foot or used animals to travel from one place to another.',
  },
  {
    image: `${import.meta.env.BASE_URL}images/invented.png`,
    alt: 'Evolution of vehicles over time',
    text: 'As time passed, new vehicles were invented — from carts and bicycles to cars and trains.',
  },
  {
    image: `${import.meta.env.BASE_URL}images/image 3.jpg`,
    alt: 'Vehicles on roads today',
    text: 'Do you know how many vehicles are currently in your state? Can you count them all? First, let us learn how to read and write large numbers!',
  },
];

export const Page1: React.FC = () => {
  const { nextTopic, markCompleted, revealAnswers } = useAppContext();
  const { setMascotVisible, stopTimer } = useMascot();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  // Slide 2 state (2 steps: long trip? -> how did you travel?)
  const [quizStep, setQuizStep] = useState(0);
  const [tripAnswer, setTripAnswer] = useState<'Yes' | 'No' | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);

  // Slide 3 state (3 story scenes)
  const [storyStep, setStoryStep] = useState(0);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => stopTimer();
  }, [setMascotVisible, stopTimer]);

  const markSlideDone = (s: number) => {
    setCompletedSlides((prev) => (prev.includes(s) ? prev : [...prev, s]));
  };

  const handleSelectSlide = (s: number) => {
    setSlide(s);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setQuizStep(0);
      setTripAnswer(null);
      setSelectedVehicle(null);
      setStoryStep(0);
      setCompletedSlides([]);
    } else if (slide === 2) {
      setQuizStep(0);
      setTripAnswer(null);
      setSelectedVehicle(null);
    } else if (slide === 3) {
      setStoryStep(0);
    }
  };

  const effectiveShowAnswer = showAnswer || revealAnswers;

  // Determine bottom dock props
  let statusText = 'Tap Start Activity to begin your journey.';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let mascotMood: MascotMood = 'wave';
  let actionLabel = 'Start Activity';
  let onAction = () => handleSelectSlide(2);
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (quizStep > 0) {
        setQuizStep(0);
      } else {
        handleSelectSlide(1);
      }
    };
    if (quizStep === 0) {
      mascotMood = tripAnswer ? 'happy' : 'curious';
      statusTone = tripAnswer ? 'success' : 'neutral';
      statusText = tripAnswer
        ? `You answered "${tripAnswer}" — tap Next Step to choose a vehicle.`
        : 'Answer whether you went on a long trip.';
      actionLabel = 'Next Step';
      onAction = () => {
        setQuizStep(1);
      };
    } else {
      mascotMood = selectedVehicle ? 'happy' : 'curious';
      statusTone = selectedVehicle ? 'success' : 'neutral';
      statusText = selectedVehicle
        ? `Great choice: ${selectedVehicle}! Let us see how travel changed.`
        : 'Pick a mode of transport you travelled by.';
      actionLabel = 'Next Slide';
      onAction = () => {
        markSlideDone(2);
        handleSelectSlide(3);
      };
    }
  } else if (slide === 3) {
    onPrevious = () => {
      if (storyStep > 0) {
        setStoryStep((p) => p - 1);
      } else {
        handleSelectSlide(2);
      }
    };
    mascotMood = storyStep === STORY_SCENES.length - 1 ? 'happy' : 'thinking';
    statusTone = storyStep === STORY_SCENES.length - 1 ? 'success' : 'neutral';
    statusText = `Scene ${storyStep + 1} of ${STORY_SCENES.length} — explore how travel evolved.`;
    if (storyStep < STORY_SCENES.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => setStoryStep((p) => p + 1);
    } else {
      actionLabel = 'Next Page';
      onAction = () => {
        markSlideDone(3);
        markCompleted('page-1');
        nextTopic();
      };
    }
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-1"
        subtitle={
          slide === 1
            ? 'Introduction'
            : slide === 2
            ? 'Long Trip Warm-up'
            : 'How People Travelled'
        }
        totalSlides={3}
        currentSlide={slide}
        completedSlides={completedSlides}
        onSelectSlide={handleSelectSlide}
        clueText={
          slide === 2
            ? 'Think about a train, bus, car, or plane ride you took with family.'
            : 'Look closely at how travel changed from walking and animals to modern vehicles.'
        }
        answerText={
          slide === 2
            ? 'Any travel experience is valid — from walking and buses to trains and aeroplanes.'
            : 'Thousands of vehicles run on roads today — we need large numbers to count them.'
        }
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <OpenIntroCanvas
          badgeText="NCERT Class 5 · Chapter 1"
          title="We the Travellers — I"
          description="Hello friends! When was the last time you went on a long trip, and how did you travel? Let us discover how counting vehicles leads us to large numbers."
          mascotMood="wave"
          visual={
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-white/80 border border-white/90">
              {VEHICLES.map((v) => (
                <div
                  key={v.id}
                  className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center"
                >
                  {v.icon}
                </div>
              ))}
            </div>
          }
        />
      )}

      {slide === 2 && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-7 px-4">
          <QuestionHeader centered>
            {quizStep === 0
              ? 'When was the last time you went on a long trip? Have you travelled far from home?'
              : 'How did you travel on your trip?'}
          </QuestionHeader>

          <AnimatePresence mode="wait">
            {quizStep === 0 ? (
              <motion.div
                key="trip-q1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-center gap-6"
              >
                {(['Yes', 'No'] as const).map((ans) => {
                  const selected = tripAnswer === ans;
                  return (
                    <button
                      key={ans}
                      type="button"
                      onClick={() => {
                        setTripAnswer(ans);
                        setQuizStep(1);
                      }}
                      className={`min-w-[160px] px-10 py-6 rounded-2xl font-bold text-2xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-50 border-blue-500 text-blue-700'
                          : 'bg-white/90 hover:bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      {ans}
                    </button>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key="trip-q2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-4 gap-5 max-w-3xl w-full"
              >
                {VEHICLES.map((v) => {
                  const selected = selectedVehicle === v.name;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVehicle(v.name);
                        markSlideDone(2);
                      }}
                      className={`flex flex-col items-center justify-center p-6 rounded-2xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-50 border-blue-500 text-blue-800'
                          : 'bg-white/90 hover:bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-3 bg-slate-50 border border-slate-100">
                        {v.icon}
                      </div>
                      <span className="font-semibold text-xl">{v.name}</span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          <StepDots
            total={2}
            current={quizStep}
            completed={tripAnswer ? [0] : []}
            onSelect={(idx) => setQuizStep(idx)}
          />
        </div>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            {STORY_SCENES[storyStep].text}
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 px-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={storyStep}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="w-full max-w-4xl flex-1 min-h-0 rounded-2xl overflow-hidden border border-slate-200/90 bg-white relative"
              >
                <img
                  src={STORY_SCENES[storyStep].image}
                  alt={STORY_SCENES[storyStep].alt}
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </AnimatePresence>

            <StepDots
              total={STORY_SCENES.length}
              current={storyStep}
              completed={STORY_SCENES.map((_, i) => i).filter((i) => i < storyStep)}
              onSelect={(idx) => setStoryStep(idx)}
            />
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

import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { roadmap } from '../../data/roadmap';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MousePointer2,
  Info,
  Expand,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const TopNavbar: React.FC = () => {
  const {
    revealAnswers,
    isPointerMode,
    toggleRevealAnswers,
    togglePointerMode,
    nextTopic,
    prevTopic,
    currentTopicId,
    setCurrentTopic,
    completedTopics,
    isChapterCompleted,
  } = useAppContext();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <>
      <header className="sticky top-0 z-20 min-h-[44px] bg-white/45 backdrop-blur-xl border-b border-white/65 px-4 py-1.5 flex items-center justify-between flex-shrink-0">
        {/* Left Breadcrumb */}
        <div className="flex items-center gap-2 text-[13px] font-medium whitespace-nowrap overflow-x-auto no-scrollbar flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setCurrentTopic('page-1')}
            className="text-blue-600 hover:text-blue-700 font-semibold cursor-pointer transition-colors"
            title="Return to Chapter 1 start"
          >
            NCERT
          </button>
          <span className="w-1 h-1 rounded-full bg-slate-300 flex-shrink-0" />
          <span className="text-slate-600">Class 5</span>
          <span className="w-1 h-1 rounded-full bg-slate-300 flex-shrink-0" />
          <span className="text-slate-500 truncate">Ch 1 We the Travellers — I</span>
        </div>

        {/* Center Glass Pill */}
        <div className="flex items-center gap-1 bg-white/65 p-0.5 rounded-full border border-white/80 flex-shrink-0 mx-2">
          <ControlButton
            icon={<Eye size={14} />}
            active={revealAnswers}
            onClick={toggleRevealAnswers}
            label={revealAnswers ? 'Hide Answers' : 'Reveal Answers'}
          />
          <div className="w-px h-4 bg-slate-200/80 mx-0.5" />
          <ControlButton
            icon={<MousePointer2 size={14} />}
            active={isPointerMode}
            onClick={togglePointerMode}
            label="Pointer Mode"
          />
          <ControlButton
            icon={<Info size={14} />}
            active={isDrawerOpen}
            onClick={() => setIsDrawerOpen(true)}
            label="Topic Index"
          />
        </div>

        {/* Right Navigation Pill */}
        <div className="flex items-center gap-1.5 ml-1.5 flex-shrink-0">
          <div className="flex items-center gap-0.5 bg-white/65 rounded-full border border-white/80 p-0.5">
            <button
              type="button"
              onClick={prevTopic}
              className="p-1.5 rounded-full text-slate-600 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
              title="Previous Page"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={nextTopic}
              className="p-1.5 rounded-full text-slate-600 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
              title="Next Page"
            >
              <ChevronRight size={14} />
            </button>
            <div className="w-px h-3.5 bg-slate-200/80 mx-0.5" />
            <button
              type="button"
              onClick={handleFullscreen}
              className="p-1.5 rounded-full text-slate-600 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
              title="Fullscreen"
            >
              <Expand size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-over Chapter 1 Index Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-[2px] z-50"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed top-0 right-0 h-full w-88 max-w-[92vw] bg-white shadow-2xl z-50 flex flex-col border-l border-slate-100"
            >
              <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Chapter 1 Index</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pick by red textbook label or page number
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label="Close Index"
                  className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1.5 custom-scrollbar">
                {roadmap.map((topic, index) => {
                  const num = index + 1;
                  const prevTopicItem = index > 0 ? roadmap[index - 1] : null;
                  const showSectionHeader =
                    !prevTopicItem || prevTopicItem.sectionLabel !== topic.sectionLabel;
                  const isActive = !isChapterCompleted && currentTopicId === topic.id;
                  const isCompleted = completedTopics.includes(topic.id);

                  return (
                    <React.Fragment key={topic.id}>
                      {showSectionHeader && (
                        <div className="flex items-center gap-2.5 pt-2.5 pb-1 first:pt-0.5">
                          <span className="bg-red-600 text-white rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap">
                            {topic.sectionLabel}
                          </span>
                          <div className="flex-1 h-px bg-slate-200" />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setCurrentTopic(topic.id);
                          setIsDrawerOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 text-left px-2.5 py-2 rounded-xl border transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-blue-50/90 border-blue-200 text-blue-800'
                            : 'bg-transparent border-transparent hover:bg-slate-50 hover:border-slate-200/70 text-slate-800'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold tabular-nums shrink-0 ${
                            isActive
                              ? 'bg-blue-600 text-white'
                              : isCompleted
                              ? 'bg-green-100 text-green-700 border border-green-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {num}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-sm font-semibold leading-snug truncate ${
                              isActive ? 'text-blue-700' : 'text-slate-800'
                            }`}
                          >
                            {topic.title}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums truncate">
                            {topic.partLabel} · Book p. {topic.bookPage}
                          </div>
                        </div>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

const ControlButton: React.FC<{
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
  label: string;
}> = ({ icon, active, onClick, label }) => (
  <button
    type="button"
    onClick={onClick}
    title={label}
    aria-label={label}
    className={`p-1.5 rounded-full transition-colors cursor-pointer ${
      active
        ? 'bg-white text-blue-600 ring-1 ring-slate-200/80'
        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
    }`}
  >
    {icon}
  </button>
);

import React from 'react';
import {
  ArrowRight,
  Lightbulb,
  Eye,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';
import { roadmap } from '../../data/roadmap';
import { TopicId } from '../../types';

export interface LessonStageProps {
  children: React.ReactNode;
  className?: string;
}

export const LessonStage: React.FC<LessonStageProps> = ({ children, className = '' }) => (
  <div className={`w-full h-full flex flex-col justify-between gap-1.5 overflow-hidden ${className}`}>
    {children}
  </div>
);

export interface LessonTopBarProps {
  topicId: TopicId;
  subtitle?: string;
  totalSlides: number;
  currentSlide: number; // 1-indexed
  completedSlides?: number[];
  onSelectSlide: (slide: number) => void;
  clueText?: string;
  answerText?: string;
  showClue?: boolean;
  showAnswer?: boolean;
  onToggleClue?: () => void;
  onToggleAnswer?: () => void;
  onReset: () => void;
}

export const LessonTopBar: React.FC<LessonTopBarProps> = ({
  topicId,
  subtitle,
  totalSlides,
  currentSlide,
  completedSlides = [],
  onSelectSlide,
  clueText,
  answerText,
  showClue = false,
  showAnswer = false,
  onToggleClue,
  onToggleAnswer,
  onReset,
}) => {
  const topic = roadmap.find((t) => t.id === topicId);
  const sectionLabel = topic?.sectionLabel ?? 'Chapter 1';
  const partLabel = topic?.partLabel ?? '';
  const isActivitySlide = currentSlide > 1;

  return (
    <div className="shrink-0 flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Red Textbook Label + Subtle Subtitle */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="bg-red-600 text-white rounded-full px-3.5 py-1 text-sm font-bold whitespace-nowrap shrink-0">
            {sectionLabel}
            {partLabel ? ` · ${partLabel}` : ''}
          </span>
          {subtitle && (
            <span className="text-[15px] text-slate-600 font-medium truncate">
              · {subtitle}
            </span>
          )}
        </div>

        {/* Center: Circular Slide Numbers 1, 2, 3... */}
        {totalSlides > 1 && (
          <div className="flex items-center gap-1.5 shrink-0">
            {Array.from({ length: totalSlides }, (_, idx) => {
              const num = idx + 1;
              const isActive = currentSlide === num;
              const isDone = !isActive && completedSlides.includes(num);

              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onSelectSlide(num)}
                  aria-label={`Slide ${num}`}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : isDone
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200/80'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        )}

        {/* Right: Per-Slide Utility Buttons */}
        <div className="flex items-center justify-end gap-1.5 flex-1">
          {isActivitySlide && onToggleClue && (
            <button
              type="button"
              onClick={onToggleClue}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                showClue
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-white/85 text-amber-700 border-amber-200/80 hover:bg-amber-50'
              }`}
            >
              <Lightbulb size={15} />
              <span>Clue</span>
            </button>
          )}
          {isActivitySlide && onToggleAnswer && (
            <button
              type="button"
              onClick={onToggleAnswer}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                showAnswer
                  ? 'bg-blue-100 text-blue-900 border-blue-300'
                  : 'bg-white/85 text-blue-700 border-blue-200/80 hover:bg-blue-50'
              }`}
            >
              <Eye size={15} />
              <span>Answer</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border border-slate-200 bg-white/85 text-slate-700 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
          >
            <RotateCcw size={15} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Inline Clue / Answer Callout Banner */}
      {isActivitySlide && ((showClue && clueText) || (showAnswer && answerText)) && (
        <div className="flex flex-col gap-1.5">
          {showClue && clueText && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50/95 border border-amber-200 text-amber-900 text-[15px] font-medium tabular-nums">
              <Lightbulb size={16} className="text-amber-600 shrink-0" />
              <span>{clueText}</span>
            </div>
          )}
          {showAnswer && answerText && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50/95 border border-blue-200 text-blue-900 text-[15px] font-medium tabular-nums">
              <Eye size={16} className="text-blue-600 shrink-0" />
              <span>{answerText}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export interface QuestionHeaderProps {
  children: React.ReactNode;
  centered?: boolean;
  className?: string;
}

export const QuestionHeader: React.FC<QuestionHeaderProps> = ({
  children,
  centered = false,
  className = '',
}) => (
  <h2
    className={`leading-snug text-balance ${
      centered
        ? 'shrink-0 text-[27px] font-bold text-slate-900 text-center max-w-3xl'
        : className.includes('flex-1')
        ? 'min-w-0 text-[24px] font-semibold text-slate-900'
        : 'shrink-0 text-[24px] font-semibold text-slate-900'
    } ${className}`}
  >
    {children}
  </h2>
);

export interface OpenIntroCanvasProps {
  title: string;
  description: string;
  visual?: React.ReactNode;
  mascotMood?: MascotMood;
  badgeText?: string;
}

export const OpenIntroCanvas: React.FC<OpenIntroCanvasProps> = ({
  title,
  description,
  mascotMood = 'wave',
  badgeText,
}) => (
  <div className="flex-1 min-h-0 flex items-center justify-center px-8">
    <div className="max-w-4xl w-full flex flex-col md:flex-row items-center justify-center gap-12">
      <div className="flex items-center justify-center shrink-0">
        <Mascot3D mood={mascotMood} width={240} height={256} />
      </div>
      <div className="flex-1 text-center md:text-left max-w-2xl">
        {badgeText && (
          <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-white/85 border border-slate-200/90 text-sm font-semibold text-blue-700 mb-3">
            {badgeText}
          </div>
        )}
        <h1 className="text-[44px] font-bold text-slate-900 tracking-tight leading-tight mb-4 text-balance tabular-nums">
          {title}
        </h1>
        <p className="text-2xl text-slate-600 leading-relaxed tabular-nums">
          {description}
        </p>
      </div>
    </div>
  </div>
);

export interface StepDotsProps {
  total: number;
  current: number; // 0-indexed
  completed?: number[];
  onSelect?: (index: number) => void;
}

export const StepDots: React.FC<StepDotsProps> = ({
  total,
  current,
  completed = [],
  onSelect,
}) => {
  if (total <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 py-1 shrink-0">
      {Array.from({ length: total }, (_, idx) => {
        const isActive = idx === current;
        const isDone = completed.includes(idx);

        return (
          <button
            key={idx}
            type="button"
            disabled={!onSelect}
            onClick={() => onSelect?.(idx)}
            aria-label={`Step ${idx + 1}`}
            className={`h-3 rounded-full transition-all duration-200 ${
              onSelect ? 'cursor-pointer' : 'cursor-default'
            } ${
              isActive
                ? 'w-8 bg-blue-600'
                : isDone
                ? 'w-3 bg-emerald-500 hover:bg-emerald-600'
                : 'w-3 bg-slate-300 hover:bg-slate-400'
            }`}
          />
        );
      })}
    </div>
  );
};

export interface ActionButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  label,
  onClick,
  disabled = false,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`min-h-[44px] pl-5 pr-2 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[15px] inline-flex items-center gap-3 transition-colors ${
      disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
    }`}
  >
    <span>{label}</span>
    <span className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center shrink-0">
      <ArrowRight size={16} />
    </span>
  </button>
);

export interface BottomActionDockProps {
  statusText: string;
  statusTone?: 'neutral' | 'success' | 'error';
  mascotMood?: MascotMood;
  showMascot?: boolean;
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
  onPrevious?: () => void;
  previousLabel?: string;
}

export const BottomActionDock: React.FC<BottomActionDockProps> = ({
  statusText,
  statusTone = 'neutral',
  mascotMood = 'idle',
  showMascot = true,
  actionLabel,
  onAction,
  actionDisabled = false,
  onPrevious,
  previousLabel = 'Previous',
}) => {
  const toneClasses =
    statusTone === 'success'
      ? 'text-emerald-700'
      : statusTone === 'error'
      ? 'text-rose-700'
      : 'text-slate-600';

  return (
    <div className="shrink-0 flex items-center justify-between gap-4 pt-1 border-t border-slate-200/60">
      {/* Left: Mini Mascot + Status Icon + Concise Feedback */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        {showMascot && (
          <div className="shrink-0">
            <Mascot3D mood={mascotMood} width={44} height={48} trackPointer={false} />
          </div>
        )}
        {statusTone === 'success' && (
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
        )}
        {statusTone === 'error' && (
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
        )}
        <p className={`text-base font-medium truncate tabular-nums ${toneClasses}`}>
          {statusText}
        </p>
      </div>

      {/* Right: Optional Previous + Single Primary ActionButton */}
      <div className="flex items-center gap-2.5 shrink-0">
        {onPrevious && (
          <button
            type="button"
            onClick={onPrevious}
            className="min-h-[44px] px-4 py-2 rounded-full border border-slate-300/90 bg-white/80 hover:bg-white text-slate-700 font-semibold text-[15px] transition-colors cursor-pointer"
          >
            {previousLabel}
          </button>
        )}
        <ActionButton
          label={actionLabel}
          onClick={onAction}
          disabled={actionDisabled}
        />
      </div>
    </div>
  );
};

export const ChapterCompleteScreen: React.FC = () => (
  <div className="w-full h-full flex flex-col items-center justify-center gap-6 select-none">
    <Mascot3D mood="dance" width={260} height={280} />
    <h1 className="text-6xl font-bold text-slate-900 tracking-tight">
      Chapter Completed!
    </h1>
  </div>
);

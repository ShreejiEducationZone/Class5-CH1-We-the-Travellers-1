import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle } from 'lucide-react';

interface CommaPlacementBoxProps {
  roundKey: string | number;
  raw: string;
  formatted: string;
  words: string;
  correctGapIndex: number;
  solved: boolean;
  wrongGapIdx: number | null;
  hint: string;
  onGapClick: (gapIdx: number) => void;
  progressLabel?: string;
  compact?: boolean;
}

export const CommaPlacementBox: React.FC<CommaPlacementBoxProps> = ({
  roundKey,
  raw,
  formatted,
  words,
  solved,
  wrongGapIdx,
  hint,
  onGapClick,
  progressLabel,
  compact = false,
}) => {
  return (
    <div className="w-full flex flex-col items-center justify-center">
      {progressLabel && !compact && (
        <div className="mb-3">
          <span className="px-3.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-sm font-semibold tabular-nums">
            {progressLabel}
          </span>
        </div>
      )}

      {!compact && (
        <>
          <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-3 text-balance">
            Where does the comma go in{' '}
            <span className="text-blue-600 tabular-nums whitespace-nowrap">{raw}</span>?
          </h1>
          <p className="text-base sm:text-xl text-gray-600 mb-8">
            Hover between the digits and tap the right spot for the comma.
          </p>
        </>
      )}

      {compact && (
        <p className="text-base font-medium text-slate-600 mb-4 tabular-nums">
          Tap between the digits to place the comma in{' '}
          <strong className="text-blue-700">{raw}</strong>
        </p>
      )}

      <div
        onClick={(e) => {
          if (!solved) e.stopPropagation();
        }}
        className={`bg-white/95 border border-slate-200 rounded-2xl px-8 py-6 mb-4 shadow-xs min-w-[320px] flex items-center justify-center ${
          solved ? 'cursor-pointer' : 'cursor-default'
        }`}
      >
        <AnimatePresence mode="wait">
          {!solved ? (
            <motion.div
              key={`unsolved-${roundKey}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-center flex-nowrap"
            >
              {raw.split('').map((digit, idx, arr) => {
                const isLast = idx === arr.length - 1;
                const isWrongGap = wrongGapIdx === idx;

                return (
                  <React.Fragment key={`${roundKey}-${idx}`}>
                    <div className="w-14 h-16 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-4xl font-bold text-slate-900 tabular-nums">
                      {digit}
                    </div>

                    {!isLast && (
                      <motion.button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onGapClick(idx);
                        }}
                        animate={isWrongGap ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                        transition={{ duration: 0.3 }}
                        aria-label={`Place comma after digit ${idx + 1}`}
                        className="group relative w-7 h-16 mx-0.5 flex items-center justify-center text-4xl font-extrabold bg-transparent cursor-pointer focus-visible:outline-none"
                      >
                        {isWrongGap ? (
                          <span className="leading-none text-rose-500 transition-colors">
                            ×
                          </span>
                        ) : (
                          <span className="leading-none text-emerald-300 group-hover:text-emerald-600 group-focus-visible:text-emerald-600 transition-colors duration-150 translate-y-1">
                            ,
                          </span>
                        )}
                      </motion.button>
                    )}
                  </React.Fragment>
                );
              })}
            </motion.div>
          ) : (
            <motion.div
              key={`solved-${roundKey}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center gap-1.5 select-none"
            >
              <div className="text-5xl font-extrabold text-slate-900 tabular-nums">
                {formatted}
              </div>
              <div className="text-xl font-semibold text-blue-600">{words}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!compact && (
        <div className="min-h-[68px] flex flex-col items-center justify-start gap-2">
          <AnimatePresence mode="wait">
            {hint && !solved && (
              <motion.div
                key="comma-wrong"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="alert"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[15px] font-semibold"
              >
                <XCircle size={16} className="shrink-0" />
                <span>{hint}</span>
              </motion.div>
            )}

            {solved && (
              <motion.div
                key="comma-solved"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="status"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[15px] font-medium"
              >
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                <span>
                  Great! <strong className="tabular-nums">{formatted}</strong> is read as{' '}
                  <strong>{words}</strong>.
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { useAppContext } from '../../context/AppContext';

export const PointerOverlay: React.FC = () => {
  const { isPointerMode } = useAppContext();
  const [pos, setPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -100,
    y: -100,
    visible: false,
  });

  useEffect(() => {
    if (!isPointerMode) {
      setPos((prev) => ({ ...prev, visible: false }));
      return;
    }

    const handleMove = (e: PointerEvent) => {
      setPos({ x: e.clientX, y: e.clientY, visible: true });
    };
    const handleLeave = () => {
      setPos((prev) => ({ ...prev, visible: false }));
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerleave', handleLeave);
    };
  }, [isPointerMode]);

  if (!isPointerMode || !pos.visible) return null;

  return (
    <div
      aria-hidden="true"
      style={{ left: pos.x, top: pos.y }}
      className="pointer-events-none fixed z-[70] -translate-x-1/2 -translate-y-1/2"
    >
      <div className="w-4 h-4 rounded-full bg-rose-500 ring-2 ring-white/90 shadow-[0_0_16px_4px_rgba(244,63,94,0.6)]" />
    </div>
  );
};

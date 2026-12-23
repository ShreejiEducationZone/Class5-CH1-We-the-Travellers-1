import React, { useEffect, useRef, useState } from 'react';

const STAGE_WIDTH = 1280;
const STAGE_HEIGHT = 740;

interface StageScalerProps {
  children: React.ReactNode;
}

export const StageScaler: React.FC<StageScalerProps> = ({ children }) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState({
    scale: 1,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
  });

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const updateScale = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      const nextScale = Math.min(width / STAGE_WIDTH, height / STAGE_HEIGHT);
      setMetrics({
        scale: nextScale,
        width: Math.max(STAGE_WIDTH, width / nextScale),
        height: Math.max(STAGE_HEIGHT, height / nextScale),
      });
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="relative flex-1 w-full h-full flex items-center justify-center overflow-hidden"
    >
      <div
        style={{
          width: metrics.width,
          height: metrics.height,
          transform: `scale(${metrics.scale})`,
          transformOrigin: 'center center',
        }}
        className="shrink-0 px-5 py-1.5 flex flex-col overflow-hidden"
      >
        {children}
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import {
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  StepDots,
  BottomActionDock,
} from '../ui/LessonLayout';

const STORY_TEXT =
  'Earlier, travel was slow without modern vehicles — today, fast vehicles take us across land, water, air, and even space!';

type TerrainType = 'path' | 'grass' | 'road' | 'highway' | 'rail' | 'water' | 'sky' | 'space';

interface TravelSpeedItem {
  letter: string;
  distance: string;
  sampleKm: number;
  mode: string;
  landmark: string;
  multiplierText: string;
  insight: string;
  accentText: string;
  accentHex: string;
  badgeClass: string;
  barBgClass: string;
  terrain: TerrainType;
  barPct: number;
  animDuration: number;
}

const SPEED_ITEMS: TravelSpeedItem[] = [
  {
    letter: 'a',
    distance: '3–5 km',
    sampleKm: 4,
    mode: 'on foot',
    landmark: 'Walk to nearby school',
    multiplierText: '1× Base Speed',
    insight: 'About a steady 1-hour walk around your neighbourhood.',
    accentText: 'text-amber-600',
    accentHex: '#D97706',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    barBgClass: 'bg-amber-500',
    terrain: 'path',
    barPct: 12,
    animDuration: 5.0,
  },
  {
    letter: 'b',
    distance: '10–15 km',
    sampleKm: 12,
    mode: 'on horseback',
    landmark: 'Across a small town',
    multiplierText: '~3× faster than walking',
    insight: 'Galloping on horseback covers 3 times the distance of walking!',
    accentText: 'text-orange-600',
    accentHex: '#EA580C',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    barBgClass: 'bg-orange-500',
    terrain: 'grass',
    barPct: 24,
    animDuration: 3.8,
  },
  {
    letter: 'c',
    distance: '12–20 km',
    sampleKm: 16,
    mode: 'by cycle',
    landmark: 'To a nearby town',
    multiplierText: '~4× faster than walking',
    insight: 'Two wheels multiply human effort — fast and eco-friendly!',
    accentText: 'text-emerald-600',
    accentHex: '#059669',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    barBgClass: 'bg-emerald-500',
    terrain: 'road',
    barPct: 30,
    animDuration: 3.2,
  },
  {
    letter: 'd',
    distance: '40–60 km',
    sampleKm: 50,
    mode: 'by motorbike',
    landmark: 'Across a big city',
    multiplierText: '~12× faster than walking',
    insight: 'Fast enough to ride across an entire city in just 1 hour!',
    accentText: 'text-blue-600',
    accentHex: '#2563EB',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    barBgClass: 'bg-blue-600',
    terrain: 'highway',
    barPct: 48,
    animDuration: 2.3,
  },
  {
    letter: 'e',
    distance: '40–160 km',
    sampleKm: 120,
    mode: 'by train',
    landmark: 'From city to city',
    multiplierText: '~30× faster than walking',
    insight: 'Express trains zoom non-stop on steel tracks between cities.',
    accentText: 'text-indigo-600',
    accentHex: '#4F46E5',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    barBgClass: 'bg-indigo-600',
    terrain: 'rail',
    barPct: 64,
    animDuration: 1.75,
  },
  {
    letter: 'f',
    distance: '25–45 km',
    sampleKm: 35,
    mode: 'by ship',
    landmark: 'Across wide water',
    multiplierText: '~9× faster than walking',
    insight: 'Ships carry heavy cargo and travellers steadily across oceans.',
    accentText: 'text-cyan-600',
    accentHex: '#0891B2',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    barBgClass: 'bg-cyan-600',
    terrain: 'water',
    barPct: 42,
    animDuration: 2.7,
  },
  {
    letter: 'g',
    distance: '750–920 km',
    sampleKm: 850,
    mode: 'by aircraft',
    landmark: 'Across whole states',
    multiplierText: '~200× faster than walking',
    insight: 'What takes 200 hours on foot takes a jet plane just 1 hour!',
    accentText: 'text-sky-600',
    accentHex: '#0284C7',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    barBgClass: 'bg-sky-500',
    terrain: 'sky',
    barPct: 84,
    animDuration: 1.2,
  },
  {
    letter: 'h',
    distance: 'minimum 28,000 km',
    sampleKm: 28000,
    mode: 'by spacecraft',
    landmark: 'Around the Earth!',
    multiplierText: '~7,000× faster than walking',
    insight: 'So blazing fast it orbits the entire Earth in about 90 minutes!',
    accentText: 'text-violet-300',
    accentHex: '#A78BFA',
    badgeClass: 'bg-violet-950/80 text-violet-200 border-violet-400/50',
    barBgClass: 'bg-violet-500',
    terrain: 'space',
    barPct: 100,
    animDuration: 0.9,
  },
];

const fmt = (n: number) => n.toLocaleString('en-IN');

const VehicleGraphic: React.FC<{ letter: string }> = ({ letter }) => {
  switch (letter) {
    case 'a':
      return (
        <g>
          <path d="M54 37 L44 55 L49 57" stroke="#1E293B" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M62 37 L72 56 L78 56" stroke="#0F172A" strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M55 24 L45 34" stroke="#B45309" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <rect x="46" y="21" width="9" height="14" rx="4" fill="#92400E" />
          <path d="M53 20 L65 20 L64 38 L52 38 Z" fill="#F59E0B" stroke="#D97706" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M62 23 L72 32" stroke="#FCD34D" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="60" cy="12" r="6" fill="#FDBA74" />
          <path d="M54 11 C54 6 65 6 66 10 L71 11 L54 11 Z" fill="#D97706" />
        </g>
      );
    case 'b':
      return (
        <g>
          <path d="M26 27 C17 24 12 29 10 35 C16 33 21 34 26 32 Z" fill="#451A03" />
          <path d="M33 38 L22 52 L17 55" stroke="#78350F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M39 38 L34 55 L38 57" stroke="#92400E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M72 37 L86 48 L92 46" stroke="#78350F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M67 38 L78 55 L83 56" stroke="#92400E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M27 28 C34 22 65 22 76 27 C80 31 78 39 70 40 L34 40 C26 40 24 34 27 28 Z" fill="#B45309" />
          <path d="M70 25 L82 11 L77 10 L65 23 Z" fill="#451A03" />
          <path d="M68 29 L81 12 C84 9 88 9 91 11 L101 18 C103 20 101 24 97 24 L89 23 L80 35 Z" fill="#B45309" />
          <path d="M81 11 L83 4 L87 10 Z" fill="#92400E" />
          <circle cx="90" cy="15" r="1.4" fill="#0F172A" />
          <line x1="95" y1="18" x2="98" y2="23" stroke="#FEF3C7" strokeWidth="1.5" />
          <path d="M46 24 L61 24 L59 31 L48 31 Z" fill="#DC2626" />
          <circle cx="54" cy="11" r="4.5" fill="#FDBA74" />
          <path d="M49 16 L59 16 L58 26 L50 26 Z" fill="#EA580C" />
          <path d="M57 18 L72 22" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'c':
      return (
        <g>
          <circle cx="30" cy="44" r="11" fill="none" stroke="#1E293B" strokeWidth="3" />
          <circle cx="30" cy="44" r="2.2" fill="#059669" />
          <circle cx="84" cy="44" r="11" fill="none" stroke="#1E293B" strokeWidth="3" />
          <circle cx="84" cy="44" r="2.2" fill="#059669" />
          <path d="M30 44 L51 44 L70 28 L46 28 Z" fill="none" stroke="#059669" strokeWidth="3" strokeLinejoin="round" />
          <path d="M51 44 L44 23 M67 21 L84 44" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
          <line x1="40" y1="23" x2="49" y2="23" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <path d="M65 21 L73 21 L76 24" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M48 26 L56 36 L52 44" stroke="#0F172A" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M45 24 L57 17 L64 25" stroke="#10B981" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M57 18 L71 22" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="62" cy="11" r="4.8" fill="#FDBA74" />
          <path d="M57 10 C58 5 66 5 68 10 Z" fill="#047857" />
        </g>
      );
    case 'd':
      return (
        <g>
          <path d="M18 42 L42 44 L42 40 L18 39 Z" fill="#64748B" />
          <circle cx="28" cy="44" r="11.5" fill="#0F172A" />
          <circle cx="28" cy="44" r="6" fill="#CBD5E1" />
          <circle cx="88" cy="44" r="11.5" fill="#0F172A" />
          <circle cx="88" cy="44" r="6" fill="#CBD5E1" />
          <path d="M74 22 L88 44" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          <path d="M26 33 L46 31 L62 24 L78 24 L84 31 L68 41 L38 41 Z" fill="#2563EB" />
          <path d="M31 28 L52 28 L49 32 L30 32 Z" fill="#1E293B" />
          <path d="M72 23 L80 15 L83 23 Z" fill="#93C5FD" />
          <circle cx="86" cy="27" r="3.5" fill="#FEF08A" />
          <path d="M89 24 L112 20 L112 34 L89 30 Z" fill="#FEF08A" fillOpacity="0.32" />
        </g>
      );
    case 'e':
      return (
        <g>
          <path d="M26 17 L34 9 L42 17" fill="none" stroke="#475569" strokeWidth="2" />
          <path
            d="M6 20 L84 20 C98 20 112 29 116 39 C116 42 113 44 108 44 L6 44 Z"
            fill="#FFFFFF"
            stroke="#4F46E5"
            strokeWidth="2.5"
          />
          <path d="M6 34 L112 34 L115 39 L6 39 Z" fill="#4F46E5" />
          <path d="M88 22 C96 22 103 27 107 32 L88 32 Z" fill="#312E81" />
          {[16, 30, 44, 58, 72].map((wx) => (
            <rect key={wx} x={wx} y="24" width="10" height="7" rx="2" fill="#C7D2FE" />
          ))}
          <circle cx="22" cy="47" r="4" fill="#1E293B" />
          <circle cx="36" cy="47" r="4" fill="#1E293B" />
          <circle cx="76" cy="47" r="4" fill="#1E293B" />
          <circle cx="90" cy="47" r="4" fill="#1E293B" />
        </g>
      );
    case 'f':
      return (
        <g>
          <path d="M36 8 L46 8 L48 18 L34 18 Z" fill="#0891B2" />
          <rect x="36" y="8" width="10" height="3.5" fill="#0F172A" />
          <path d="M28 18 L72 18 L78 27 L24 27 Z" fill="#FFFFFF" stroke="#0891B2" strokeWidth="2" />
          <rect x="34" y="20" width="8" height="4" rx="1" fill="#BAE6FD" />
          <rect x="46" y="20" width="8" height="4" rx="1" fill="#BAE6FD" />
          <rect x="58" y="20" width="8" height="4" rx="1" fill="#BAE6FD" />
          <path d="M12 27 L106 27 L92 48 L20 48 Z" fill="#0E7490" />
          <path d="M16 39 L98 39 L94 45 L18 45 Z" fill="#F97316" />
          {[32, 46, 60, 74].map((px) => (
            <circle key={px} cx={px} cy="33" r="2.3" fill="#E0F2FE" />
          ))}
        </g>
      );
    case 'g':
      return (
        <g>
          <path d="M58 25 L43 11 L54 11 L72 25 Z" fill="#0369A1" />
          <path d="M16 27 L6 9 L19 9 L31 26 Z" fill="#0284C7" />
          <path
            d="M14 32 C14 26 22 24 38 24 L86 24 C99 24 110 28 113 33 C110 38 99 40 86 40 L22 40 C16 40 14 37 14 32 Z"
            fill="#FFFFFF"
            stroke="#0284C7"
            strokeWidth="2.4"
          />
          <path d="M16 33 L109 33 L105 36 L16 36 Z" fill="#0EA5E9" />
          <path d="M92 26 C99 26 104 28 107 31 L92 31 Z" fill="#0F172A" />
          {[34, 42, 50, 58, 66, 74, 82].map((wx) => (
            <circle key={wx} cx={wx} cy="29" r="1.8" fill="#38BDF8" />
          ))}
          <path d="M52 34 L34 54 L47 54 L72 34 Z" fill="#0284C7" />
          <rect x="47" y="38" width="16" height="7" rx="3.5" fill="#475569" />
        </g>
      );
    case 'h':
    default:
      return (
        <g>
          <path d="M28 28 L2 22 L12 32 L0 33 L12 36 L2 42 L28 36 Z" fill="#F97316" />
          <path d="M28 30 L10 32 L28 35 Z" fill="#FDE047" />
          <path d="M36 22 L22 10 L35 10 L48 22 Z" fill="#7C3AED" />
          <path d="M36 42 L22 54 L35 54 L48 42 Z" fill="#7C3AED" />
          <path
            d="M28 22 L76 22 C94 22 108 28 114 32 C108 36 94 42 76 42 L28 42 Z"
            fill="#F8FAFC"
            stroke="#A78BFA"
            strokeWidth="2.2"
          />
          <path d="M98 25 C106 27 111 30 114 32 C111 34 106 37 98 39 Z" fill="#4C1D95" />
          <path d="M78 26 L89 29 L89 35 L78 38 Z" fill="#38BDF8" />
          <circle cx="52" cy="32" r="3.4" fill="#6D28D9" stroke="#DDD6FE" strokeWidth="1.5" />
          <circle cx="65" cy="32" r="3.4" fill="#6D28D9" stroke="#DDD6FE" strokeWidth="1.5" />
        </g>
      );
  }
};

const SceneEnvironment: React.FC<{ item: TravelSpeedItem }> = ({ item }) => {
  const isSpace = item.terrain === 'space';

  const bgGradient =
    item.terrain === 'space'
      ? 'from-slate-950 via-indigo-950 to-violet-950'
      : item.terrain === 'sky'
      ? 'from-sky-200 via-sky-100 to-blue-50'
      : item.terrain === 'water'
      ? 'from-sky-100 via-cyan-50 to-cyan-100'
      : item.terrain === 'path'
      ? 'from-amber-100/80 via-amber-50 to-orange-50'
      : item.terrain === 'grass'
      ? 'from-sky-100 via-emerald-50 to-green-100'
      : 'from-sky-100 via-slate-50 to-slate-100';

  return (
    <div className={`absolute inset-0 bg-gradient-to-b ${bgGradient} overflow-hidden pointer-events-none z-0`}>
      <svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMax slice" className="w-full h-full">
        {item.terrain === 'space' && (
          <>
            {[
              [80, 50, 2],
              [190, 90, 1.5],
              [310, 45, 2.2],
              [450, 80, 1.4],
              [590, 55, 2.5],
              [720, 100, 1.6],
              [860, 60, 2],
              [990, 95, 1.8],
              [1120, 65, 2.2],
              [140, 190, 1.5],
              [380, 210, 1.8],
              [810, 195, 1.6],
              [1060, 180, 2],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#F8FAFC" fillOpacity="0.8" />
            ))}
            <path d="M -80 460 Q 600 310 1280 460 Z" fill="#1E40AF" fillOpacity="0.55" />
            <path d="M -80 460 Q 600 330 1280 460 Z" fill="#2563EB" fillOpacity="0.45" />
            <path d="M -80 460 Q 600 310 1280 460" fill="none" stroke="#60A5FA" strokeWidth="4" strokeOpacity="0.65" />
          </>
        )}

        {item.terrain === 'sky' && (
          <>
            <circle cx="1030" cy="70" r="38" fill="#FEF08A" fillOpacity="0.7" />
            <g fill="#FFFFFF" fillOpacity="0.85">
              <ellipse cx="200" cy="95" rx="80" ry="22" />
              <ellipse cx="860" cy="120" rx="90" ry="24" />
            </g>
            <path
              d="M0 390 Q 120 345 240 380 T 480 370 T 720 385 T 960 365 T 1200 385 L 1200 460 L 0 460 Z"
              fill="#FFFFFF"
              fillOpacity="0.92"
            />
          </>
        )}

        {item.terrain === 'water' && (
          <>
            <circle cx="190" cy="75" r="36" fill="#FDE68A" fillOpacity="0.75" />
            <path
              d="M0 340 Q 75 320 150 340 T 300 340 T 450 340 T 600 340 T 750 340 T 900 340 T 1050 340 T 1200 340 L 1200 460 L 0 460 Z"
              fill="#67E8F9"
              fillOpacity="0.55"
            />
            <path
              d="M0 380 Q 90 360 180 380 T 360 380 T 540 380 T 720 380 T 900 380 T 1080 380 T 1200 380 L 1200 460 L 0 460 Z"
              fill="#06B6D4"
              fillOpacity="0.45"
            />
          </>
        )}

        {(item.terrain === 'path' ||
          item.terrain === 'grass' ||
          item.terrain === 'road' ||
          item.terrain === 'highway' ||
          item.terrain === 'rail') && (
          <>
            <path
              d="M0 345 Q 260 285 560 335 T 1200 320 L 1200 460 L 0 460 Z"
              fill={item.terrain === 'path' ? '#FDE68A' : '#BBF7D0'}
              fillOpacity="0.55"
            />
            {(item.terrain === 'highway' || item.terrain === 'rail') && (
              <g fill="#CBD5E1" fillOpacity="0.55">
                <rect x="850" y="250" width="42" height="100" rx="3" />
                <rect x="902" y="220" width="52" height="130" rx="3" />
                <rect x="964" y="260" width="44" height="90" rx="3" />
                <rect x="1018" y="235" width="48" height="115" rx="3" />
              </g>
            )}
            <rect
              x="0"
              y="355"
              width="1200"
              height="105"
              fill={
                item.terrain === 'road' || item.terrain === 'highway'
                  ? '#334155'
                  : item.terrain === 'rail'
                  ? '#E2E8F0'
                  : item.terrain === 'grass'
                  ? '#86EFAC'
                  : '#F59E0B'
              }
              fillOpacity={
                item.terrain === 'road' || item.terrain === 'highway'
                  ? 0.9
                  : item.terrain === 'path'
                  ? 0.25
                  : 0.55
              }
            />
            {(item.terrain === 'road' || item.terrain === 'highway') && (
              <line
                x1="0"
                y1="402"
                x2="1200"
                y2="402"
                stroke="#F8FAFC"
                strokeWidth="4"
                strokeDasharray="24 22"
                strokeOpacity="0.7"
              />
            )}
            {item.terrain === 'rail' && (
              <>
                <line x1="0" y1="370" x2="1200" y2="370" stroke="#475569" strokeWidth="4" />
                {Array.from({ length: 34 }, (_, i) => (
                  <rect key={i} x={i * 36 + 8} y="374" width="18" height="6" rx="1.5" fill="#64748B" />
                ))}
              </>
            )}
          </>
        )}

        <motion.g
          key={`env-veh-${item.letter}`}
          initial={{ x: -140 }}
          animate={{ x: 1240 }}
          transition={{
            duration: item.animDuration,
            ease: 'linear',
            repeat: Infinity,
            repeatDelay: 0.35,
          }}
        >
          {item.barPct >= 40 && (
            <g
              stroke={isSpace ? '#A78BFA' : item.accentHex}
              strokeOpacity="0.45"
              strokeWidth="3"
              strokeLinecap="round"
            >
              <line
                x1="-52"
                y1={item.terrain === 'sky' || item.terrain === 'space' ? 300 : 340}
                x2="-8"
                y2={item.terrain === 'sky' || item.terrain === 'space' ? 300 : 340}
              />
              <line
                x1="-78"
                y1={item.terrain === 'sky' || item.terrain === 'space' ? 314 : 354}
                x2="-14"
                y2={item.terrain === 'sky' || item.terrain === 'space' ? 314 : 354}
              />
            </g>
          )}

          <g
            transform={`translate(0, ${
              item.terrain === 'sky'
                ? 280
                : item.terrain === 'space'
                ? 268
                : item.terrain === 'water'
                ? 308
                : 308
            }) scale(1.25)`}
          >
            <VehicleGraphic letter={item.letter} />
          </g>
        </motion.g>
      </svg>
    </div>
  );
};

const HourDistanceBadge: React.FC<{ item: TravelSpeedItem }> = ({ item }) => {
  const [counterKm, setCounterKm] = useState(0);
  const isSpace = item.terrain === 'space';

  useEffect(() => {
    setCounterKm(0);
    const start = performance.now();
    const durationMs = Math.min(1400, Math.max(800, item.animDuration * 380));
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setCounterKm(Math.round(item.sampleKm * eased));
      if (p < 1) rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [item]);

  return (
    <div
      className={`inline-flex flex-wrap items-center justify-center gap-4 px-5 py-2.5 rounded-2xl border backdrop-blur-md ${
        isSpace
          ? 'bg-slate-900/80 border-violet-400/35 text-white'
          : 'bg-white/95 border-slate-200 text-slate-900'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="none"
            stroke={isSpace ? '#334155' : '#E2E8F0'}
            strokeWidth="2.5"
          />
          <motion.circle
            key={`clk-r-${item.letter}`}
            cx="18"
            cy="18"
            r="14"
            fill="none"
            stroke={item.accentHex}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="88"
            initial={{ strokeDashoffset: 88 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 1.0, ease: 'easeOut' }}
            transform="rotate(-90 18 18)"
          />
          <motion.line
            key={`clk-h-${item.letter}`}
            x1="18"
            y1="18"
            x2="18"
            y2="8"
            stroke={isSpace ? '#F8FAFC' : '#0F172A'}
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 1.0, ease: 'easeOut' }}
            style={{ originX: '18px', originY: '18px' }}
          />
        </svg>
        <div className="text-left">
          <div className="text-xs font-semibold text-slate-400">In 1 Hour</div>
          <div className={`text-lg font-bold tabular-nums leading-tight ${item.accentText}`}>
            ~{fmt(counterKm)} km
          </div>
        </div>
      </div>

      <div className={`w-px h-7 ${isSpace ? 'bg-slate-700' : 'bg-slate-200'}`} />

      <span className={`px-3 py-1 rounded-xl border text-sm font-bold ${item.badgeClass}`}>
        {item.multiplierText}
      </span>

      <span className={`text-sm font-semibold ${isSpace ? 'text-slate-300' : 'text-slate-600'}`}>
        {item.landmark}
      </span>
    </div>
  );
};

export const Page15: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState(1);
  const [completedSlides, setCompletedSlides] = useState<number[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const [stepIndex, setStepIndex] = useState(0);
  const [visitedSteps, setVisitedSteps] = useState<number[]>([0]);

  const currentItem = SPEED_ITEMS[stepIndex];
  const isSpace = currentItem.terrain === 'space';
  const effectiveShowAnswer = showAnswer || revealAnswers;

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopTimer();
    };
  }, [setMascotVisible, stopTimer]);

  const selectStep = (idx: number) => {
    setStepIndex(idx);
    setVisitedSteps((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    if (slide === 1) {
      setCompletedSlides([]);
      setStepIndex(0);
      setVisitedSteps([0]);
    } else if (slide === 2) {
      setStepIndex(0);
      setVisitedSteps([0]);
    } else {
      setSlide(2);
      setStepIndex(0);
    }
  };

  let statusText = 'Read the story of how travel speeds evolved from walking to spacecraft!';
  let statusTone: 'neutral' | 'success' | 'error' = 'neutral';
  let actionLabel = 'Explore Speeds';
  let onAction = () => {
    setCompletedSlides((prev) => (prev.includes(1) ? prev : [...prev, 1]));
    setSlide(2);
  };
  let onPrevious: (() => void) | undefined = undefined;

  if (slide === 2) {
    onPrevious = () => {
      if (stepIndex > 0) selectStep(stepIndex - 1);
      else setSlide(1);
    };
    statusText = currentItem.insight;
    if (stepIndex < SPEED_ITEMS.length - 1) {
      actionLabel = 'Next Step';
      onAction = () => selectStep(stepIndex + 1);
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
    statusText = 'Speed ladder complete: from 3–5 km/h on foot up to 28,000+ km/h in space!';
    actionLabel = 'Next Page';
    onAction = () => {
      markCompleted('page-15');
      nextTopic();
    };
  }

  return (
    <LessonStage>
      <LessonTopBar
        topicId="page-15"
        subtitle={
          slide === 1
            ? 'Story Introduction'
            : slide === 2
            ? `Mode (${currentItem.letter}) of (h): ${currentItem.mode}`
            : 'Speed Ladder Summary'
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
            ? `Compare ${currentItem.distance} (${currentItem.mode}) against 3–5 km on foot: ${currentItem.multiplierText}.`
            : 'Tap any vehicle card to jump directly to its animated speed scene.'
        }
        answerText="1-hour speeds: Foot 3–5 km, Horse 10–15 km, Cycle 12–20 km, Ship 25–45 km, Motorbike 40–60 km, Train 40–160 km, Aircraft 750–920 km, Spacecraft 28,000+ km."
        showClue={showClue}
        showAnswer={effectiveShowAnswer}
        onToggleClue={() => setShowClue((p) => !p)}
        onToggleAnswer={() => setShowAnswer((p) => !p)}
        onReset={handleReset}
      />

      {slide === 1 && (
        <>
          <QuestionHeader>
            How fast can we travel in 1 hour?
          </QuestionHeader>
          <div className="flex-1 min-h-0 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-950">
            <img
              src={`${import.meta.env.BASE_URL}images/image 4.png`}
              alt="Evolution from slow travel on foot and animals to fast modern vehicles"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <div className="absolute bottom-6 left-8 right-8 text-center">
              <p className="text-white text-2xl font-semibold leading-snug max-w-4xl mx-auto">
                {STORY_TEXT}
              </p>
            </div>
          </div>
        </>
      )}

      {slide === 2 && (
        <>
          <div className="flex items-center justify-between gap-3 shrink-0">
            <QuestionHeader className="flex-1 min-w-0">
              In an hour, a person can generally travel ({currentItem.letter}){' '}
              <span className="text-blue-600 tabular-nums">{currentItem.distance}</span>{' '}
              {currentItem.mode}.
            </QuestionHeader>
            <StepDots
              total={SPEED_ITEMS.length}
              current={stepIndex}
              completed={visitedSteps}
              onSelect={selectStep}
            />
          </div>

          <div className="flex-1 min-h-0 relative rounded-2xl overflow-hidden border border-slate-200 flex flex-col items-center justify-start pt-6 px-6">
            <SceneEnvironment item={currentItem} />

            <div className="relative z-10 flex flex-col items-center text-center gap-3">
              <span className={`px-4 py-1 rounded-full text-sm font-bold border ${currentItem.badgeClass}`}>
                ({currentItem.letter})
              </span>

              <div className="flex flex-col items-center">
                <div
                  className={`text-5xl font-extrabold tracking-tight tabular-nums leading-none mb-1.5 ${
                    isSpace ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  <span className={currentItem.accentText}>{currentItem.distance}</span>
                </div>
                <div className={`text-2xl font-bold ${isSpace ? 'text-slate-100' : 'text-slate-800'}`}>
                  {currentItem.mode}
                </div>
              </div>

              <HourDistanceBadge item={currentItem} />
            </div>
          </div>
        </>
      )}

      {slide === 3 && (
        <>
          <QuestionHeader>
            In 1 Hour — Speed Ladder from Walking to Space Travel!
          </QuestionHeader>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-4xl grid grid-cols-2 gap-3">
              {SPEED_ITEMS.map((item, idx) => (
                <button
                  key={item.letter}
                  type="button"
                  onClick={() => {
                    setSlide(2);
                    selectStep(idx);
                  }}
                  className="rounded-2xl border border-slate-200 bg-white hover:border-blue-300 px-4 py-3 flex items-center gap-3.5 transition-colors cursor-pointer text-left"
                >
                  <div className="w-14 h-9 shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 120 64" className="w-14 h-9">
                      <VehicleGraphic letter={item.letter} />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-slate-400">({item.letter})</span>
                      <span className="text-base font-bold text-slate-900 tabular-nums">
                        {item.distance}{' '}
                        <span className="font-semibold text-slate-600">{item.mode}</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          style={{ width: `${item.barPct}%` }}
                          className={`h-full rounded-full ${item.barBgClass}`}
                        />
                      </div>
                      <span className="text-sm font-semibold text-slate-600 shrink-0 tabular-nums">
                        {item.multiplierText.replace(' faster than walking', '')}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <BottomActionDock
        statusText={statusText}
        statusTone={statusTone}
        mascotMood={slide === 3 ? 'dance' : 'happy'}
        showMascot={slide > 1}
        actionLabel={actionLabel}
        onAction={onAction}
        onPrevious={onPrevious}
      />
    </LessonStage>
  );
};

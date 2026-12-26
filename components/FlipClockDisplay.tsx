import React, {useEffect, useState} from 'react';
import {motion} from 'framer-motion';
import type {ThemeWorld} from '../types';

interface FlipDigitProps {
  digit: string;
  theme: ThemeWorld;
  fullscreen: boolean;
  animate?: boolean;
}

const FlipDigit: React.FC<FlipDigitProps> = ({digit, theme, fullscreen, animate = true}) => {
  const [prevDigit, setPrevDigit] = useState(digit);
  const [displayDigit, setDisplayDigit] = useState(digit);
  const [flipKey, setFlipKey] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    if (digit === displayDigit) return;
    if (!animate) {
      setPrevDigit(digit);
      setDisplayDigit(digit);
      setIsFlipping(false);
      return;
    }
    setPrevDigit(displayDigit);
    setDisplayDigit(digit);
    setFlipKey((k) => k + 1);
    setIsFlipping(true);
    const timer = window.setTimeout(() => {
      setPrevDigit(digit);
      setIsFlipping(false);
    }, 520);
    return () => window.clearTimeout(timer);
  }, [digit, displayDigit, animate]);

  const topBg = theme.isDark
    ? 'linear-gradient(180deg, #172136 0%, #0F172A 100%)'
    : 'linear-gradient(180deg, #FFFFFF 0%, #EEF2F7 100%)';
  const bottomBg = theme.isDark
    ? 'linear-gradient(180deg, #090E1C 0%, #111827 100%)'
    : 'linear-gradient(180deg, #E2E8F0 0%, #FFFFFF 100%)';

  const digitColor = theme.isDark ? '#FFFFFF' : '#0F172A';
  const seamColor = theme.isDark ? 'rgba(0, 0, 0, 0.85)' : `rgba(${theme.primaryRgb}, 0.28)`;
  const borderColor = `rgba(${theme.primaryRgb}, ${theme.isDark ? '0.45' : '0.32'})`;

  const sizeClass = fullscreen
    ? 'w-[68px] h-[108px] sm:w-[112px] sm:h-[172px] lg:w-[148px] lg:h-[218px]'
    : 'w-[50px] h-[78px] sm:w-[68px] sm:h-[104px]';
  const fontClass = fullscreen
    ? 'text-6xl sm:text-8xl lg:text-[9.5rem]'
    : 'text-4xl sm:text-6xl';

  const renderGlyph = (val: string, align: 'top' | 'bottom') => (
    <span
      className={`absolute inset-x-0 flex items-center justify-center font-display font-bold tabular-nums leading-none h-[200%] ${fontClass} ${
        align === 'top' ? 'top-0' : 'bottom-0'
      }`}
      style={{color: digitColor}}
    >
      {val}
    </span>
  );

  return (
    <div
      className={`relative rounded-2xl sm:rounded-3xl select-none shrink-0 ${sizeClass}`}
      style={{
        perspective: fullscreen ? 900 : 620,
        boxShadow: theme.isDark
          ? `0 18px 40px rgba(0,0,0,0.52), 0 0 28px rgba(${theme.primaryRgb}, 0.16)`
          : `0 14px 32px rgba(${theme.primaryRgb}, 0.16), 0 4px 10px rgba(15,23,42,0.08)`,
      }}
    >
      {/* Static Outer Card Frame */}
      <div
        className="relative w-full h-full rounded-2xl sm:rounded-3xl overflow-hidden"
        style={{
          border: `1.5px solid ${borderColor}`,
          backgroundColor: theme.isDark ? '#0F172A' : '#FFFFFF',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Static Top Half (shows new digit) */}
        <div
          className="absolute inset-x-0 top-0 h-1/2 overflow-hidden"
          style={{background: topBg}}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{background: `linear-gradient(180deg, ${theme.primary}, transparent)`}}
          />
          {renderGlyph(displayDigit, 'top')}
        </div>

        {/* Static Bottom Half (shows previous digit during flip, then new digit) */}
        <div
          className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden"
          style={{background: bottomBg}}
        >
          {renderGlyph(isFlipping ? prevDigit : displayDigit, 'bottom')}
        </div>

        {/* 3D Mechanical Hinged Top Flap (prevDigit folds downward 0 -> -90deg) */}
        {animate && isFlipping && (
          <motion.div
            key={`top-${flipKey}`}
            initial={{rotateX: 0}}
            animate={{rotateX: -90}}
            transition={{duration: 0.23, ease: [0.55, 0.05, 0.75, 0.25]}}
            className="absolute inset-x-0 top-0 h-1/2 overflow-hidden z-20"
            style={{
              background: topBg,
              transformOrigin: '50% 100%',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-15"
              style={{background: `linear-gradient(180deg, ${theme.primary}, transparent)`}}
            />
            {renderGlyph(prevDigit, 'top')}
            <motion.div
              aria-hidden="true"
              initial={{opacity: 0}}
              animate={{opacity: theme.isDark ? 0.6 : 0.34}}
              transition={{duration: 0.23, ease: 'easeIn'}}
              className="pointer-events-none absolute inset-0"
              style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.08), rgba(0,0,0,0.85))'}}
            />
          </motion.div>
        )}

        {/* 3D Mechanical Hinged Bottom Flap (displayDigit unfolds 90 -> 0deg) */}
        {animate && isFlipping && (
          <motion.div
            key={`bot-${flipKey}`}
            initial={{rotateX: 90}}
            animate={{rotateX: 0}}
            transition={{duration: 0.26, delay: 0.22, ease: [0.16, 1, 0.3, 1]}}
            className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden z-30"
            style={{
              background: bottomBg,
              transformOrigin: '50% 0%',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            {renderGlyph(displayDigit, 'bottom')}
            <motion.div
              aria-hidden="true"
              initial={{opacity: theme.isDark ? 0.55 : 0.32}}
              animate={{opacity: 0}}
              transition={{duration: 0.26, delay: 0.22, ease: 'easeOut'}}
              className="pointer-events-none absolute inset-0"
              style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.75), rgba(0,0,0,0.05))'}}
            />
          </motion.div>
        )}

        {/* Center Mechanical Hinge Seam */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] z-40"
          style={{
            backgroundColor: seamColor,
            boxShadow: theme.isDark ? '0 1px 3px rgba(0,0,0,0.75)' : '0 1px 2px rgba(15,23,42,0.16)',
          }}
        />

        {/* Left/Right Mechanical Hinge Pins */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute start-1 top-1/2 -translate-y-1/2 w-1.5 h-3.5 rounded-sm z-50 opacity-75"
          style={{backgroundColor: theme.primary}}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute end-1 top-1/2 -translate-y-1/2 w-1.5 h-3.5 rounded-sm z-50 opacity-75"
          style={{backgroundColor: theme.primary}}
        />
      </div>
    </div>
  );
};

interface FlipClockDisplayProps {
  mm: string;
  ss: string;
  theme: ThemeWorld;
  running: boolean;
  progress: number;
  fullscreen?: boolean;
  isAr: boolean;
  animate?: boolean;
}

export const FlipClockDisplay: React.FC<FlipClockDisplayProps> = ({
  mm,
  ss,
  theme,
  running,
  progress,
  fullscreen = false,
  isAr,
  animate = true,
}) => {
  const m1 = mm[0] || '0';
  const m2 = mm[1] || '0';
  const s1 = ss[0] || '0';
  const s2 = ss[1] || '0';

  return (
    <div className="flex flex-col items-center justify-center gap-5 w-full h-full px-4">
      <div
        dir="ltr"
        className={`flex items-center justify-center ${fullscreen ? 'gap-2.5 sm:gap-4 lg:gap-5' : 'gap-1.5 sm:gap-2.5'}`}
      >
        <FlipDigit digit={m1} theme={theme} fullscreen={fullscreen} animate={animate} />
        <FlipDigit digit={m2} theme={theme} fullscreen={fullscreen} animate={animate} />

        {/* Pulsing Colon Separator */}
        <motion.div
          animate={{opacity: running && animate ? [1, 0.28, 1] : 0.85}}
          transition={{duration: 1, repeat: running && animate ? Infinity : 0, ease: 'easeInOut'}}
          className={`flex flex-col items-center justify-center ${fullscreen ? 'gap-4 sm:gap-6 px-1 sm:px-2' : 'gap-2.5 px-0.5'}`}
          aria-hidden="true"
        >
          <span
            className={`rounded-full block ${fullscreen ? 'w-3 h-3 sm:w-4 sm:h-4' : 'w-2 h-2 sm:w-2.5 sm:h-2.5'}`}
            style={{backgroundColor: theme.primary}}
          />
          <span
            className={`rounded-full block ${fullscreen ? 'w-3 h-3 sm:w-4 sm:h-4' : 'w-2 h-2 sm:w-2.5 sm:h-2.5'}`}
            style={{backgroundColor: theme.primary}}
          />
        </motion.div>

        <FlipDigit digit={s1} theme={theme} fullscreen={fullscreen} animate={animate} />
        <FlipDigit digit={s2} theme={theme} fullscreen={fullscreen} animate={animate} />
      </div>

      {/* Slim Theme-Styled Progress Bar */}
      <div className={`space-y-1.5 w-full ${fullscreen ? 'max-w-md' : 'max-w-[260px]'}`}>
        <div
          className="w-full h-2 rounded-full overflow-hidden"
          style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`}}
        >
          <motion.div
            initial={false}
            animate={{width: `${Math.round(progress * 100)}%`}}
            transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
            className="h-full rounded-full"
            style={{background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`}}
          />
        </div>
        <div
          className="flex items-center justify-between text-[11px] font-semibold tabular-nums"
          style={{color: theme.isDark ? 'rgba(255,255,255,0.72)' : 'var(--theme-muted)'}}
        >
          <span>{running ? (isAr ? 'تركيز شغال...' : 'Focusing...') : (isAr ? 'جاهز تبدأ؟' : 'Ready')}</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
      </div>
    </div>
  );
};

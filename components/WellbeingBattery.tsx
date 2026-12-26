import React from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {BatteryCharging, Sparkles} from 'lucide-react';
import type {Gender, Language, ThemeWorld, WellbeingBattery as BatteryState, WellbeingCellKey} from '../types';

interface WellbeingBatteryProps {
  battery: BatteryState;
  language: Language;
  gender: Gender;
  theme: ThemeWorld;
  onRateCell: (cell: WellbeingCellKey, score: number) => void;
}

const CELLS: Array<{
  key: WellbeingCellKey;
  emoji: string;
  labelAr: string;
  labelEn: string;
  tipArMale: string;
  tipArFemale: string;
  tipEn: string;
}> = [
  {
    key: 'physical',
    emoji: '💪',
    labelAr: 'جسمك',
    labelEn: 'Physical',
    tipArMale: 'طاقتك الجسدية واطية شوية: جرب تمدد خفيف دقيقتين وكوباية مية.',
    tipArFemale: 'طاقتك الجسدية واطية شوية: جربي تمدد خفيف دقيقتين وكوباية مية.',
    tipEn: 'Physical battery is low: try a 2-minute stretch and a glass of water.',
  },
  {
    key: 'mental',
    emoji: '🧠',
    labelAr: 'تركيزك وعقلك',
    labelEn: 'Mental',
    tipArMale: 'دماغك محتاجة تفصل شوية: قفّل المشتتات وريح 5 دقايق من غير تفكير.',
    tipArFemale: 'دماغك محتاجة تفصل شوية: قفّلي المشتتات وريحي 5 دقايق من غير تفكير.',
    tipEn: 'Mental battery is low: close distractions and rest your mind for 5 minutes.',
  },
  {
    key: 'emotional',
    emoji: '💗',
    labelAr: 'نفسيتك',
    labelEn: 'Emotional',
    tipArMale: 'نفسيتك محتاجة طبطبة: سمّي اللي حاسس بيه وخد 3 أنفاس عميقة هادية.',
    tipArFemale: 'نفسيتك محتاجة طبطبة: سمّي اللي حاسة بيه وخدي 3 أنفاس عميقة هادية.',
    tipEn: 'Emotional battery is low: name your feeling gently and take 3 slow breaths.',
  },
  {
    key: 'social',
    emoji: '🤝',
    labelAr: 'الناس اللي حولك',
    labelEn: 'Social',
    tipArMale: 'وحشتك قعدة لطيفة: ابعت رسالة خفيفة لحد بتحبه وبتستريحله.',
    tipArFemale: 'وحشتك قعدة لطيفة: ابعتي رسالة خفيفة لحد بتحبيه وبتستريحيله.',
    tipEn: 'Social battery is low: send a quick warm message to someone you appreciate.',
  },
  {
    key: 'values',
    emoji: '🌿',
    labelAr: 'روحك ورضاك',
    labelEn: 'Spiritual',
    tipArMale: 'خد لحظة هدوء: اكتب حاجة واحدة حلوة ممتن لها النهاردة.',
    tipArFemale: 'خدي لحظة هدوء: اكتبي حاجة واحدة حلوة ممتنة لها النهاردة.',
    tipEn: 'Values battery is low: pause and recall one thing you are grateful for today.',
  },
  {
    key: 'digital',
    emoji: '📵',
    labelAr: 'فصل عن الموبايل',
    labelEn: 'Digital',
    tipArMale: 'الشاشات أكلت طاقتك: جرب 20 دقيقة بعيد عن الموبايل.',
    tipArFemale: 'الشاشات أكلت طاقتك: جربي 20 دقيقة بعيد عن الموبايل.',
    tipEn: 'Digital battery is low: try 20 peaceful minutes away from screens.',
  },
];

function levelColor(level: number, theme: ThemeWorld): string {
  if (level <= 1) return '#E63946';
  if (level === 2) return '#FB8500';
  if (level === 3) return '#FFB703';
  return theme.primary;
}

export const WellbeingBattery: React.FC<WellbeingBatteryProps> = ({
  battery,
  language,
  gender,
  theme,
  onRateCell,
}) => {
  const isAr = language === 'ar';
  const isF = gender === 'female';
  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

  const avgPct = Math.round(
    (CELLS.reduce((sum, cell) => sum + (battery[cell.key] ?? 3), 0) / (CELLS.length * 5)) * 100
  );

  const lowCells = CELLS.filter((cell) => (battery[cell.key] ?? 3) <= 2);

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{backgroundColor: theme.primary, color: theme.onPrimary}}
          >
            <BatteryCharging className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'طاقتك عاملة إيه النهاردة؟' : '6-Cell Wellbeing Battery'}
            </h2>
            <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? 'دوس على كل بطارية وقيم شحنك من 1 لـ 5 بكل صراحة'
                : 'Tap each cell to rate your charge from 1 to 5'}
            </p>
          </div>
        </div>

        <div
          className="px-3.5 py-1.5 rounded-2xl text-sm font-bold tabular-nums flex items-center gap-1.5"
          style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
        >
          <span>⚡</span>
          <span>{avgPct}%</span>
        </div>
      </div>

      {/* 6 Interactive Battery Cells */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CELLS.map((cell) => {
          const score = Math.max(1, Math.min(5, battery[cell.key] ?? 3));
          const activeColor = levelColor(score, theme);
          const isLow = score <= 2;

          return (
            <motion.div
              key={cell.key}
              whileHover={{y: -2}}
              whileTap={{scale: 0.97}}
              className="rounded-2xl p-3 flex flex-col justify-between gap-2.5 relative transition-all"
              style={{
                backgroundColor: 'var(--theme-soft)',
                border: isLow
                  ? '1.5px solid rgba(251, 133, 0, 0.55)'
                  : `1px solid var(--theme-hairline)`,
              }}
            >
              <button
                type="button"
                onClick={() => onRateCell(cell.key, score >= 5 ? 1 : score + 1)}
                className="text-start space-y-2 cursor-pointer w-full"
                aria-label={`${isAr ? cell.labelAr : cell.labelEn}: ${score}/5`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xl leading-none">{cell.emoji}</span>
                  <span
                    className="text-xs font-bold tabular-nums px-1.5 py-0.5 rounded-lg"
                    style={{
                      backgroundColor: 'var(--theme-glass-strong)',
                      color: score >= 4 ? labelAccent : activeColor,
                    }}
                  >
                    {score}/5
                  </span>
                </div>

                {/* Battery housing with 5 segmented bars */}
                <div className="flex items-center gap-0.5">
                  <div
                    className="flex-1 h-7 rounded-lg p-1 flex items-center gap-0.5"
                    style={{
                      border: `1.5px solid ${activeColor}`,
                      backgroundColor: 'var(--theme-glass-strong)',
                    }}
                  >
                    {[1, 2, 3, 4, 5].map((seg) => {
                      const filled = seg <= score;
                      return (
                        <motion.span
                          key={seg}
                          initial={false}
                          animate={{
                            opacity: filled ? 1 : 0.18,
                            scaleY: filled ? 1 : 0.72,
                          }}
                          transition={{type: 'spring', stiffness: 420, damping: 28}}
                          className="flex-1 h-full rounded-[3px]"
                          style={{backgroundColor: activeColor}}
                        />
                      );
                    })}
                  </div>
                  <div
                    className="w-1 h-3 rounded-e-sm shrink-0"
                    style={{backgroundColor: activeColor, opacity: 0.85}}
                  />
                </div>

                <div className="text-[11px] font-semibold truncate text-center">
                  {isAr ? cell.labelAr : cell.labelEn}
                </div>
              </button>

              {/* Direct 1-5 tap dots */}
              <div className="flex items-center justify-between gap-1 pt-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onRateCell(cell.key, n)}
                    className="flex-1 h-5 rounded-md text-[9px] font-bold tabular-nums cursor-pointer transition-all"
                    style={{
                      backgroundColor: score === n ? activeColor : 'transparent',
                      color:
                        score === n
                          ? n >= 4
                            ? theme.onPrimary
                            : n === 3
                              ? '#1A1A1A'
                              : '#FFFFFF'
                          : 'var(--theme-muted)',
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Gentle Recharge Suggestions when any cell is low (1 or 2) */}
      <AnimatePresence>
        {lowCells.length > 0 && (
          <motion.div
            initial={{opacity: 0, height: 0}}
            animate={{opacity: 1, height: 'auto'}}
            exit={{opacity: 0, height: 0}}
            className="overflow-hidden"
          >
            <div
              className="rounded-2xl p-3.5 space-y-2"
              style={{
                backgroundColor: 'rgba(251, 133, 0, 0.12)',
                border: '1px solid rgba(251, 133, 0, 0.32)',
              }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold" style={{color: '#C95F00'}}>
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{isAr ? 'اقتراحات شحن لطيفة الآن' : 'Gentle Recharge Suggestions'}</span>
              </div>
              <div className="space-y-1.5">
                {lowCells.slice(0, 2).map((cell) => (
                  <p key={cell.key} className="text-xs leading-relaxed flex items-start gap-2">
                    <span className="shrink-0">{cell.emoji}</span>
                    <span>{isAr ? (isF ? cell.tipArFemale : cell.tipArMale) : cell.tipEn}</span>
                  </p>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};

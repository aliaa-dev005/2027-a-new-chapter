import React, {useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Check, ChevronDown} from 'lucide-react';
import type {ProfessionType, ThemeWorld} from '../types';
import {
  PROFESSION_CATEGORIES,
  PROFESSION_OPTIONS,
  getProfessionHabitSuggestions,
  getProfessionOption,
} from '../utils/dreamEmojis';

interface ProfessionPickerProps {
  selected: ProfessionType[];
  onChange: (next: ProfessionType[]) => void;
  theme: ThemeWorld;
  isAr: boolean;
  accentColor?: string;
  compact?: boolean;
  defaultOpen?: boolean;
  showSuggestionsPreview?: boolean;
}

export const ProfessionPicker: React.FC<ProfessionPickerProps> = ({
  selected,
  onChange,
  theme,
  isAr,
  accentColor,
  compact = false,
  defaultOpen = true,
  showSuggestionsPreview = true,
}) => {
  const [openCategories, setOpenCategories] = useState<Record<'study' | 'work', boolean>>({
    study: defaultOpen,
    work: defaultOpen,
  });

  const accent = accentColor || (theme.isDark ? '#FFFFFF' : theme.primary);

  const toggleCategory = (cat: 'study' | 'work') => {
    setOpenCategories((prev) => ({...prev, [cat]: !prev[cat]}));
  };

  const toggleProfession = (id: ProfessionType) => {
    if (selected.includes(id)) {
      onChange(selected.filter((p) => p !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  const suggestions = showSuggestionsPreview ? getProfessionHabitSuggestions(selected, isAr) : [];

  return (
    <div className="space-y-2">
      {/* Selected Roles Summary Chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
          {selected.map((id) => {
            const opt = getProfessionOption(id);
            if (!opt) return null;
            return (
              <button
                key={`sel-${id}`}
                type="button"
                onClick={() => toggleProfession(id)}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.primary,
                  color: theme.onPrimary,
                }}
                title={isAr ? 'إزالة الدور' : 'Remove role'}
              >
                <span>{opt.emoji}</span>
                <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                <span className="opacity-80 text-[10px]">×</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Two Clean Expandable Categories */}
      {PROFESSION_CATEGORIES.map((cat) => {
        const items = PROFESSION_OPTIONS.filter((o) => o.category === cat.id);
        const isOpen = openCategories[cat.id];
        return (
          <div
            key={cat.id}
            className="rounded-2xl overflow-hidden"
            style={{
              backgroundColor: 'var(--theme-soft)',
              border: '1px solid var(--theme-hairline)',
            }}
          >
            <button
              type="button"
              onClick={() => toggleCategory(cat.id)}
              className={`w-full flex items-center justify-between gap-2 cursor-pointer ${
                compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-xs sm:text-[13px]'
              } font-bold`}
              style={{color: theme.isDark ? '#FFFFFF' : 'var(--theme-ink)'}}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span>{cat.emoji}</span>
                <span className="truncate">{isAr ? cat.labelAr : cat.labelEn}</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                style={{color: accent}}
              />
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{height: 0, opacity: 0}}
                  animate={{height: 'auto', opacity: 1}}
                  exit={{height: 0, opacity: 0}}
                  transition={{duration: 0.18}}
                  className="overflow-hidden"
                >
                  <div className="px-2.5 pb-2.5 pt-0.5 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {items.map((opt) => {
                      const active = selected.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleProfession(opt.id)}
                          className={`${
                            compact ? 'min-h-[34px] px-2 text-[11px]' : 'min-h-[38px] px-2.5 text-[11px] sm:text-xs'
                          } rounded-xl font-semibold flex items-center justify-between gap-1 cursor-pointer transition-all active:scale-[0.97]`}
                          style={{
                            backgroundColor: active
                              ? theme.primary
                              : theme.isDark
                                ? 'rgba(255,255,255,0.08)'
                                : 'rgba(255,255,255,0.78)',
                            color: active
                              ? theme.onPrimary
                              : theme.isDark
                                ? '#F8FAFC'
                                : '#1E293B',
                            border: active
                              ? '1.5px solid transparent'
                              : theme.isDark
                                ? '1px solid rgba(255,255,255,0.14)'
                                : '1px solid rgba(15,23,42,0.10)',
                          }}
                        >
                          <span className="flex items-center gap-1 min-w-0">
                            <span className="shrink-0">{opt.emoji}</span>
                            <span className="truncate">{isAr ? opt.labelAr : opt.labelEn}</span>
                          </span>
                          {active && <Check className="w-3 h-3 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}

      {/* Tailored Habit Preview */}
      {suggestions.length > 0 && (
        <div
          className="rounded-xl px-3 py-2 space-y-1.5"
          style={{
            backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : `rgba(${theme.primaryRgb}, 0.08)`,
            border: `1px dashed rgba(${theme.primaryRgb}, 0.35)`,
          }}
        >
          <div className="text-[10px] font-bold" style={{color: accent}}>
            {isAr ? '✨ عادات مقترحة مناسبة لمجالك:' : '✨ Suggested habits tailored to your role(s):'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.slice(0, 4).map((s) => (
              <span
                key={s}
                className="px-2 py-0.5 rounded-lg text-[10px] font-medium"
                style={{
                  backgroundColor: theme.isDark ? 'rgba(15,23,42,0.65)' : 'rgba(255,255,255,0.85)',
                  color: theme.isDark ? '#F1F5F9' : '#1E293B',
                }}
              >
                • {s}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

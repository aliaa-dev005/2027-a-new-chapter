import React, {useState} from 'react';
import {motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {Sparkles} from 'lucide-react';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, modalEventBlocker, useBodyScrollLock} from './ModalPortal';
import type {
  ArabicFontId,
  ArabicTone,
  EnabledModules,
  Gender,
  Language,
  ProfessionType,
  StarterHabitKey,
  ThemeId,
  ThemeWorld,
  WeekStartDay,
} from '../types';
import {FORMAL_THEMES, PASTEL_THEMES, THEME_WORLDS, VIBRANT_THEMES, getReadableAccent} from '../themes';
import {ProfessionPicker} from './ProfessionPicker';
import {generateDreamEmojis, isStudentUser} from '../utils/dreamEmojis';
import type {OnboardingPayload} from '../store/useAppStore';

interface OnboardingWizardProps {
  open: boolean;
  initialName: string;
  initialChapterTitle: string;
  initialArabicTone: ArabicTone;
  initialArabicFont: ArabicFontId;
  initialGender: Gender;
  initialThemeId: ThemeId;
  initialWallpaperId: string;
  initialStarterHabits: StarterHabitKey[];
  initialModules: EnabledModules;
  initialCoreValue: string;
  language: Language;
  onSetLanguageTone: (lang: Language, tone?: ArabicTone) => void;
  onSetArabicFont: (font: ArabicFontId) => void;
  onPreviewTheme: (themeId: ThemeId, wallpaperId: string) => void;
  onComplete: (payload: OnboardingPayload) => void;
  onOpenAIImport: () => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  open,
  initialName,
  initialChapterTitle,
  initialArabicTone,
  initialGender,
  initialThemeId,
  initialWallpaperId,
  initialStarterHabits,
  initialModules,
  initialCoreValue,
  language,
  onSetLanguageTone,
  onPreviewTheme,
  onComplete,
}) => {
  const isAr = language === 'ar';
  const [name, setName] = useState(initialName);
  const [chapterTitle, setChapterTitle] = useState(initialChapterTitle || '2027: A New Chapter');
  const [arabicTone, setArabicTone] = useState<ArabicTone>(initialArabicTone || 'eg');
  const [gender, setGender] = useState<Gender>(initialGender);
  const [themeId, setThemeId] = useState<ThemeId>(initialThemeId);
  const [wallpaperId, setWallpaperId] = useState(initialWallpaperId);
  const [professions, setProfessions] = useState<ProfessionType[]>([]);
  const [userDream, setUserDream] = useState('');
  const [weekStartDay, setWeekStartDay] = useState<WeekStartDay>(6);
  const [showScheduleBuilder, setShowScheduleBuilder] = useState(false);
  const [scheduleSlots, setScheduleSlots] = useState<Array<{title: string; time: string; daysOfWeek: number[]}>>([]);
  const [newSlotTitle, setNewSlotTitle] = useState('');
  const [newSlotTime, setNewSlotTime] = useState('09:00');
  const [newSlotDays, setNewSlotDays] = useState<number[]>([0, 2, 4]);

  const dreamEmojis = userDream.trim() ? generateDreamEmojis(userDream) : [];
  const isStudent = isStudentUser(professions);
  const dayLabels = isAr ? ['أح', 'إث', 'ث', 'أر', 'خم', 'جم', 'سب'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const addScheduleSlot = () => {
    if (!newSlotTitle.trim() || newSlotDays.length === 0) return;
    setScheduleSlots((prev) => [...prev, {title: newSlotTitle.trim(), time: newSlotTime || '09:00', daysOfWeek: newSlotDays}]);
    setNewSlotTitle('');
  };

  if (!open) return null;

  const isF = gender === 'female';
  const activeTheme: ThemeWorld = THEME_WORLDS[themeId] ?? THEME_WORLDS['splash-blue'];
  const labelAccent = getReadableAccent(activeTheme);

  const selectTheme = (nextId: ThemeId) => {
    const nextTheme = THEME_WORLDS[nextId];
    const wpId = nextTheme.wallpapers[0].id;
    setThemeId(nextId);
    setWallpaperId(wpId);
    onPreviewTheme(nextId, wpId);
  };

  const FEMALE_RECOMMENDED = new Set<ThemeId>([
    'cosmic-space',
    'pastel-lavender',
    'baby-pink',
    'pastel-mint',
    'sky-pastel',
    'warm-mocha',
  ]);
  const MALE_RECOMMENDED = new Set<ThemeId>(['splash-blue', 'black-gold', 'white-cream']);

  const renderSwatch = (tw: ThemeWorld) => {
    const active = tw.id === themeId;
    const isRecommended = isF ? FEMALE_RECOMMENDED.has(tw.id) : MALE_RECOMMENDED.has(tw.id);
    const isBlackGold = tw.id === 'black-gold';
    const isWhiteNavy = tw.id === 'white-cream';
    const isMocha = tw.id === 'warm-mocha';
    const isBurgundy = tw.id === 'rich-burgundy';
    const isOlive = tw.id === 'earthy-olive';
    const isPastel = tw.category === 'pastel';
    return (
      <button
        key={tw.id}
        type="button"
        onClick={() => selectTheme(tw.id)}
        className="relative rounded-2xl p-2.5 text-start cursor-pointer transition-transform active:scale-95"
        style={{
          background: isBlackGold
            ? 'linear-gradient(135deg, #0F0F13 0%, #1C1A15 65%, #2B2312 100%)'
            : isWhiteNavy
              ? 'linear-gradient(135deg, #FFFFFF 0%, #F1F5F9 60%, #DBEAFE 100%)'
              : isMocha
                ? 'linear-gradient(135deg, #6F4E37 0%, #9E7558 65%, #C8A98E 100%)'
                : isBurgundy
                  ? 'linear-gradient(135deg, #720E28 0%, #9D174D 100%)'
                  : isOlive
                    ? 'linear-gradient(135deg, #556B2F 0%, #3F4E2C 100%)'
                    : `linear-gradient(135deg, ${tw.primary}, ${tw.secondary})`,
          color: isBlackGold
            ? '#F5D061'
            : isWhiteNavy
              ? '#1E3A8A'
              : isPastel
                ? '#1E293B'
                : tw.onPrimary,
          border: isBlackGold
            ? '1.5px solid rgba(212, 175, 55, 0.7)'
            : isWhiteNavy
              ? '1.5px solid rgba(30, 58, 138, 0.45)'
              : isPastel
                ? '1px solid rgba(30, 41, 59, 0.14)'
                : isRecommended
                  ? '1.5px solid rgba(255, 255, 255, 0.6)'
                  : '1px solid transparent',
          boxShadow: isRecommended ? '0 0 0 1px rgba(250, 204, 21, 0.45), 0 4px 12px rgba(0,0,0,0.08)' : undefined,
          outline: active ? '2.5px solid var(--theme-ink)' : 'none',
          outlineOffset: '2px',
        }}
      >
        {isRecommended && (
          <span
            className="inline-block mb-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none"
            style={{
              backgroundColor: isPastel || isWhiteNavy ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.24)',
              color: isBlackGold ? '#FDE68A' : isWhiteNavy ? '#1E3A8A' : isPastel ? '#1E293B' : '#FFFFFF',
            }}
          >
            {isAr ? (isF ? 'مقترح لكِ ✨' : 'مقترح لك ✨') : 'Recommended ✨'}
          </span>
        )}
        <div className="text-xs font-bold truncate">{isAr ? tw.nameAr : tw.nameEn}</div>
        <div className="text-[11px]">{tw.emojis.slice(0, 3).join(' ')}</div>
      </button>
    );
  };

  const finish = () => {
    confetti({
      particleCount: 65,
      spread: 75,
      origin: {y: 0.65},
      colors: [activeTheme.primary, activeTheme.secondary, '#FFD166', '#FFFFFF'],
    });
    onComplete({
      userName: name.trim(),
      chapterTitle: chapterTitle.trim() || '2027: A New Chapter',
      arabicTone,
      gender,
      themeId,
      wallpaperId,
      enabledStarterHabits: initialStarterHabits,
      enabledModules: initialModules,
      customHabits: [],
      supplements: [],
      coreValue: initialCoreValue,
      firstGoal: '',
      profession: professions[0],
      professions,
      userDream: userDream.trim() || undefined,
      dreamEmojis: dreamEmojis.length > 0 ? dreamEmojis : undefined,
      weekStartDay,
      scheduleEvents: scheduleSlots.map((s) => ({
        title: s.title,
        time: s.time,
        category: 'study' as const,
        daysOfWeek: s.daysOfWeek,
      })),
    });
  };

  useBodyScrollLock(true);

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      className={MODAL_BACKDROP_CLASS}
    >
      <motion.div
        initial={{scale: 0.94, y: 18, opacity: 0}}
        animate={{scale: 1, y: 0, opacity: 1}}
        transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
        {...modalEventBlocker}
        className={`${MODAL_PANEL_CLASS} rounded-[32px] p-6 sm:p-7 w-full max-w-lg my-auto space-y-5`}
        style={{border: `2px solid ${activeTheme.primary}55`}}
      >
        {/* Brand + quick language toggle */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <img src="/app-logo.svg" alt="" className="w-9 h-9 rounded-xl shrink-0 shadow-sm" />
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold leading-tight">
                {isAr
                  ? arabicTone === 'msa'
                    ? isF
                      ? 'أهلاً بكِ في فصلكِ الجديد ✨'
                      : 'أهلاً بك في فصلك الجديد ✨'
                    : isF
                      ? 'أهلاً بيكي! يلا نتعرف عليكي أكتر ✨'
                      : 'أهلاً بيك! يلا نتعرف عليك أكتر ✨'
                  : 'Welcome to Your New Chapter ✨'}
              </h1>
              <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? arabicTone === 'msa'
                    ? '3 اختيارات سريعة وتبدأ فوراً'
                    : '3 حاجات بسيطة ويلا نبدأ على طول!'
                  : '3 quick picks and you’re in'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 p-0.5 rounded-xl" style={{backgroundColor: 'var(--theme-soft)'}}>
            {(
              [
                {id: 'eg', label: 'مصري', lang: 'ar' as Language, tone: 'eg' as ArabicTone},
                {id: 'msa', label: 'فصحى', lang: 'ar' as Language, tone: 'msa' as ArabicTone},
                {id: 'en', label: 'EN', lang: 'en' as Language, tone: undefined},
              ]
            ).map((opt) => {
              const active = opt.lang === 'en' ? language === 'en' : language === 'ar' && arabicTone === opt.tone;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (opt.tone) setArabicTone(opt.tone);
                    onSetLanguageTone(opt.lang, opt.tone);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
                  style={{
                    backgroundColor: active ? activeTheme.primary : 'transparent',
                    color: active ? activeTheme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Field 1: Name & optional Chapter Title */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold" style={{color: labelAccent}}>
            {isAr
              ? arabicTone === 'msa'
                ? '1. اسمك (وعنوان فصلك الاختياري)'
                : isF
                  ? '1. اسمك إيه؟ (وممكن تختاري عنوان لسنتك)'
                  : '1. اسمك إيه؟ (وممكن تختار عنوان لسنتك)'
              : '1. Your Name (and optional Chapter Title)'}
          </div>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              isAr
                ? isF
                  ? 'اكتبي اسمك (مثلاً: سارة / علياء)'
                  : 'اكتب اسمك (مثلاً: عمر / أحمد)'
                : 'Your name (e.g., Sara / Omar)'
            }
            className="w-full min-h-[46px] rounded-2xl px-4 text-sm outline-none"
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: 'var(--theme-ink)',
              border: '1px solid var(--theme-hairline)',
            }}
          />
          <input
            type="text"
            value={chapterTitle}
            onChange={(e) => setChapterTitle(e.target.value)}
            placeholder="2027: A New Chapter"
            className="w-full min-h-[42px] rounded-2xl px-4 text-xs font-medium outline-none"
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: 'var(--theme-ink)',
              border: '1px solid var(--theme-hairline)',
            }}
          />
        </div>

        {/* Field 2: Gender */}
        <div className="space-y-2">
          <div className="text-xs font-bold" style={{color: labelAccent}}>
            {isAr ? '2. عشان أكلمك بالأسلوب الصح:' : '2. Gender (for natural Arabic grammar):'}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(['female', 'male'] as Gender[]).map((g) => {
              const active = gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className="min-h-[46px] rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
                  style={{
                    backgroundColor: active ? activeTheme.primary : 'var(--theme-soft)',
                    color: active ? activeTheme.onPrimary : 'var(--theme-ink)',
                    border: active ? '1.5px solid transparent' : '1px solid var(--theme-hairline)',
                  }}
                >
                  <span>{g === 'female' ? '👩' : '👨'}</span>
                  <span>
                    {g === 'female'
                      ? isAr ? 'بنت' : 'Female'
                      : isAr ? 'ولد' : 'Male'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Field 3: Favorite Theme / Color (3 clear categories) */}
        <div className="space-y-3">
          <div className="text-xs font-bold" style={{color: labelAccent}}>
            {isAr
              ? arabicTone === 'msa'
                ? '3. اختر لونك المفضل:'
                : isF
                  ? '3. اختاري لونك المفضل:'
                  : '3. اختار لونك المفضل:'
              : '3. Pick your favorite theme:'}
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
              <span>🌈</span>
              <span>{isAr ? 'ألوان مبهجة' : 'Vibrant & Joyful'}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {VIBRANT_THEMES.map(renderSwatch)}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
              <span>🫧</span>
              <span>{isAr ? 'ألوان هادية' : 'Calm Pastels'}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PASTEL_THEMES.map(renderSwatch)}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
              <span>👑</span>
              <span>{isAr ? 'ألوان رسمية' : 'Formal & Classic'}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FORMAL_THEMES.map(renderSwatch)}
            </div>
          </div>
        </div>

        {/* Field 4: Profession + Optional Weekly Schedule Builder */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold" style={{color: labelAccent}}>
            {isAr
              ? arabicTone === 'msa'
                ? '4. ما طبيعة يومك حالياً؟ (اختياري)'
                : isF
                  ? '4. بتعملي إيه في يومك دلوقتي؟ (اختياري)'
                  : '4. بتعمل إيه في يومك دلوقتي؟ (اختياري)'
              : '4. What best describes your day? (Optional)'}
          </div>
          <ProfessionPicker
            selected={professions}
            onChange={setProfessions}
            theme={activeTheme}
            isAr={isAr}
            accentColor={labelAccent}
          />

          {isStudent && (
            <div
              className="rounded-2xl p-3 space-y-2.5"
              style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
            >
              <button
                type="button"
                onClick={() => setShowScheduleBuilder((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-bold cursor-pointer"
                style={{color: labelAccent}}
              >
                <span>
                  {isAr
                    ? professions.includes('school') && !professions.includes('university')
                      ? '📅 ضيف جدول حصصك الأسبوعي'
                      : '📅 ضيف جدول محاضراتك الأسبوعي'
                    : '📅 Add weekly class / lecture schedule'}
                </span>
                <span>{showScheduleBuilder ? '−' : '+'}</span>
              </button>

              {showScheduleBuilder && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newSlotTitle}
                      onChange={(e) => setNewSlotTitle(e.target.value)}
                      placeholder={isAr ? 'مثلاً: محاضرة رياضيات / درس إنجليزي' : 'e.g. Math Lecture'}
                      className="flex-1 min-w-[140px] min-h-[36px] rounded-xl px-2.5 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--theme-glass-strong)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    />
                    <input
                      type="time"
                      value={newSlotTime}
                      onChange={(e) => setNewSlotTime(e.target.value)}
                      className="min-h-[36px] rounded-xl px-2 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--theme-glass-strong)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {dayLabels.map((lbl, idx) => {
                      const on = newSlotDays.includes(idx);
                      return (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() =>
                            setNewSlotDays((prev) =>
                              on ? prev.filter((d) => d !== idx) : [...prev, idx]
                            )
                          }
                          className="h-7 min-w-[30px] px-1.5 rounded-lg text-[10px] font-bold cursor-pointer"
                          style={{
                            backgroundColor: on ? activeTheme.primary : 'var(--theme-glass-strong)',
                            color: on ? activeTheme.onPrimary : 'var(--theme-ink)',
                          }}
                        >
                          {lbl}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={addScheduleSlot}
                      className="ms-auto min-h-[30px] px-3 rounded-lg text-[11px] font-bold cursor-pointer"
                      style={{backgroundColor: activeTheme.primary, color: activeTheme.onPrimary}}
                    >
                      {isAr ? '+ إضافة' : '+ Add'}
                    </button>
                  </div>

                  {scheduleSlots.length > 0 && (
                    <div className="space-y-1">
                      {scheduleSlots.map((slot, i) => (
                        <div
                          key={`${slot.title}-${i}`}
                          className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[11px]"
                          style={{backgroundColor: 'var(--theme-glass-strong)'}}
                        >
                          <span className="truncate font-semibold">
                            {slot.time} · {slot.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => setScheduleSlots((prev) => prev.filter((_, idx) => idx !== i))}
                            className="opacity-65 hover:opacity-100 cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Field 5: Big Dream + Auto-Generated Dream Emojis Preview */}
        <div className="space-y-2">
          <div className="text-xs font-bold" style={{color: labelAccent}}>
            {isAr ? '5. حلمك الكبير ✨ (اختياري)' : '5. Your Big Dream ✨ (Optional)'}
          </div>
          <input
            type="text"
            value={userDream}
            onChange={(e) => setUserDream(e.target.value)}
            placeholder={
              isAr
                ? 'مثلاً: أسافر اليابان، أبقى دكتورة، أفتح براند خاص...'
                : 'e.g. Travel to Japan, become a doctor, launch my brand...'
            }
            className="w-full min-h-[42px] rounded-2xl px-4 text-xs font-medium outline-none"
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: 'var(--theme-ink)',
              border: '1px solid var(--theme-hairline)',
            }}
          />
          {dreamEmojis.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'رموز حلمك:' : 'Your dream vibes:'}
              </span>
              {dreamEmojis.map((em) => (
                <span
                  key={em}
                  className="px-2 py-0.5 rounded-lg text-base"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {em}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Field 6: Week Start Day */}
        <div className="space-y-2">
          <div className="text-xs font-bold" style={{color: labelAccent}}>
            {isAr ? '6. أسبوعك بيبدأ يوم إيه؟ 📅' : '6. Which day does your week start? 📅'}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {day: 6 as WeekStartDay, ar: 'السبت', en: 'Saturday'},
                {day: 0 as WeekStartDay, ar: 'الأحد', en: 'Sunday'},
                {day: 1 as WeekStartDay, ar: 'الإثنين', en: 'Monday'},
              ]
            ).map((opt) => {
              const active = weekStartDay === opt.day;
              return (
                <button
                  key={opt.day}
                  type="button"
                  onClick={() => setWeekStartDay(opt.day)}
                  className="min-h-[42px] rounded-2xl text-xs font-bold cursor-pointer transition-all"
                  style={{
                    backgroundColor: active ? activeTheme.primary : 'var(--theme-soft)',
                    color: active ? activeTheme.onPrimary : 'var(--theme-ink)',
                    border: active ? '1.5px solid transparent' : '1px solid var(--theme-hairline)',
                  }}
                >
                  {isAr ? opt.ar : opt.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Start button */}
        <button
          type="button"
          onClick={finish}
          className="w-full min-h-[48px] rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-transform active:scale-[0.98]"
          style={{
            background: `linear-gradient(135deg, ${activeTheme.primary}, ${activeTheme.secondary})`,
            color: activeTheme.onPrimary,
          }}
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {isAr
              ? arabicTone === 'msa'
                ? isF
                  ? 'ابدئي رحلتكِ الآن ✨'
                  : 'ابدأ رحلتك الآن ✨'
                : 'يلا نبدأ ✨'
              : 'Enter My New Chapter ✨'}
          </span>
        </button>
      </motion.div>
    </motion.div>
  );
};

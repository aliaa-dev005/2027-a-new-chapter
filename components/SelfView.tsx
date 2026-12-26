import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Compass, HelpCircle, X} from 'lucide-react';
import type {
  AppState,
  BadHabit,
  PersonalCompass,
  StrengthCard,
  ThemeWorld,
  TimeCapsule,
  WellbeingBattery as WellbeingBatteryState,
  WellbeingCellKey,
} from '../types';
import {WellbeingBattery} from './WellbeingBattery';
import {PersonalCompassCard} from './PersonalCompassCard';
import {StrengthsMuseum} from './StrengthsMuseum';
import {BadHabitsTracker} from './BadHabitsTracker';
import {TimeCapsuleCard} from './TimeCapsuleCard';
import {BadgesAndShopCard} from './BadgesAndShopCard';
import {SelfGuideModal} from './SelfGuideModal';

interface CardInfoTipProps {
  label: string;
  tip: string;
  example: string;
  theme: ThemeWorld;
  accent: string;
}

const CardInfoTip: React.FC<CardInfoTipProps> = ({label, tip, example, theme, accent}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative flex justify-end mb-1.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-expanded={open}
        className="inline-flex items-center gap-1 min-h-[28px] px-2.5 rounded-full text-[11px] font-bold cursor-pointer transition-all active:scale-95"
        style={{
          backgroundColor: open ? theme.primary : `rgba(${theme.primaryRgb}, 0.12)`,
          color: open ? theme.onPrimary : accent,
          border: `1px solid rgba(${theme.primaryRgb}, 0.28)`,
        }}
      >
        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate max-w-[160px]">{label}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{opacity: 0, y: -6, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: -4, scale: 0.96}}
            transition={{duration: 0.16}}
            className="glass-surface-strong absolute top-full end-0 mt-1.5 z-30 w-72 sm:w-80 rounded-2xl p-3.5 shadow-xl space-y-1.5"
            style={{border: `1px solid rgba(${theme.primaryRgb}, 0.3)`}}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold leading-relaxed">{tip}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p
              className="text-[11px] leading-relaxed rounded-xl px-2.5 py-1.5"
              style={{
                backgroundColor: `rgba(${theme.primaryRgb}, 0.10)`,
                color: 'var(--theme-ink)',
              }}
            >
              {example}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface SelfViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  wellbeingBattery: WellbeingBatteryState;
  onRateWellbeing: (cell: WellbeingCellKey, score: number) => void;
  onUpdateCompass: (patch: Partial<PersonalCompass>) => void;
  onAdoptCompassHabit: (title: string) => void;
  onAddStrengthCard: (card: Omit<StrengthCard, 'id'>) => void;
  onDeleteStrengthCard: (id: string) => void;
  onAddBadHabit: (habit: Omit<BadHabit, 'id' | 'slipUps'>) => void;
  onDeleteBadHabit: (id: string) => void;
  onLogSlipUp: (id: string, dateISO: string, trigger: string) => void;
  onAddTimeCapsule: (capsule: Omit<TimeCapsule, 'id' | 'createdAt' | 'opened'>) => void;
  onOpenTimeCapsule: (id: string) => void;
  onDeleteTimeCapsule: (id: string) => void;
  onPurchaseShopItem: (itemId: string, cost: number) => boolean;
  onEquipStrengthFrame: (frameId: string) => void;
  onEquipJournalSticker: (sticker?: string) => void;
  onUnlockInsightsEarly: () => void;
  onTranscribeAudio: (blob: Blob) => Promise<string>;
}

export const SelfView: React.FC<SelfViewProps> = ({
  state,
  theme,
  todayISO,
  wellbeingBattery,
  onRateWellbeing,
  onUpdateCompass,
  onAdoptCompassHabit,
  onAddStrengthCard,
  onDeleteStrengthCard,
  onAddBadHabit,
  onDeleteBadHabit,
  onLogSlipUp,
  onAddTimeCapsule,
  onOpenTimeCapsule,
  onDeleteTimeCapsule,
  onPurchaseShopItem,
  onEquipStrengthFrame,
  onEquipJournalSticker,
  onUnlockInsightsEarly,
  onTranscribeAudio,
}) => {
  const isAr = state.language === 'ar';
  const isEg = isAr && state.arabicTone !== 'msa';
  const isF = state.gender === 'female';
  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;
  const [showGuide, setShowGuide] = useState(false);

  const anyVisible = true;

  const tips = isAr
    ? isEg
      ? {
          shop: {
            label: 'إيه ده؟',
            tip: isF
              ? 'كل خطوة لطيفة بتجمعلك شرارات أمل، تقدري تفتحي بيها ستيكرات للجورنال وإطارات لمتحف القوى.'
              : 'كل خطوة لطيفة بتجمعلك شرارات أمل، تقدر تفتح بيها ستيكرات للجورنال وإطارات لمتحف القوى.',
            example: 'مثال: استخدمي الشرارات عشان تشتري ستيكر جديد وتحطيه على غلاف دفترك ✨',
          },
          battery: {
            label: 'إيه ده؟',
            tip: 'طاقتك مقسّمة 6 خلايا عشان تعرفي بالظبط أنهي جانب محتاج شحن النهاردة من غير لوم.',
            example: 'مثال: لو جسدي 8/10 ورقمي 2/10، يبقى محتاجة راحة من الموبايل مش نوم زيادة 🔋',
          },
          compass: {
            label: 'إيه ده؟',
            tip: isF
              ? 'اختاري قيمة مهمة ليكي (زي الهدوء أو اللطف) واربِطيها بعادة صغيرة تجربيها 7 أيام بس.'
              : 'اختار قيمة مهمة ليك (زي الهدوء أو اللطف) واربِطها بعادة صغيرة تجربها 7 أيام بس.',
            example: 'مثال: القيمة "الهدوء" ← العادة: "3 أنفاس عميقة قبل ما أبدأ يومي".',
          },
          museum: {
            label: 'إيه ده؟',
            tip: 'لا قوة بلا دليل! اجمعي مواقف حقيقية من يومك تثبت إنك قادرة وصبورة وشاطرة.',
            example: 'مثال: بدل "أنا صبورة"، اكتبي: "النهاردة هدّيت نفسي لما الموعد اتأخر" 🏛️',
          },
          badHabits: {
            label: 'إيه ده؟',
            tip: 'افهمي إيه اللي بيحفّز العادة السيئة واستبدليها بخطوة أهدأ، من غير عقاب أو جلد ذات.',
            example: 'مثال: المحفز "زهق بالليل" ← البديل "أحط الكتاب جنب السرير وأسيب الموبايل برا".',
          },
          capsule: {
            label: 'إيه ده؟',
            tip: isF
              ? 'اكتبي أو سجّلي رسالة صوتية لنفسك في المستقبل وتفتحيها في يوم تختاريه زي مفاجأة حلوة.'
              : 'اكتب أو سجّل رسالة صوتية لنفسك في المستقبل وتفتحها في يوم تختاره زي مفاجأة حلوة.',
            example: 'مثال: احفظي لنفسك رسالة تتفتح في آخر السنة تفكّرك قد إيه تعبتي وكبرتي 💌',
          },
        }
      : {
          shop: {
            label: 'ما هذا؟',
            tip: 'اجمع شرارات الأمل من إنجازاتك اللطيفة وافتح بها ملصقات اليوميات وإطارات متحف القوى.',
            example: 'مثال: بدّل الشرارات بملصق جديد تزيّن به غلاف دفترك ✨',
          },
          battery: {
            label: 'ما هذا؟',
            tip: 'قسّم طاقتك إلى 6 خلايا لتعرف أي جانب يحتاج إلى شحن اليوم بوضوح.',
            example: 'مثال: الجسدي 8/10 والرقمي 2/10 يعني أنك تحتاج لاستراحة من الشاشات 🔋',
          },
          compass: {
            label: 'ما هذا؟',
            tip: 'اربط قيمة تحبها بعادة صغيرة تجرّبها 7 أيام كبديل مرن للأهداف الصارمة.',
            example: 'مثال: القيمة «الهدوء» ← العادة: «3 أنفاس عميقة قبل الهاتف صباحاً».',
          },
          museum: {
            label: 'ما هذا؟',
            tip: 'وثّق قوتك بدليل حقيقي من يومك لا بعبارات عامة غير ملموسة.',
            example: 'مثال: «حافظت على هدوئي اليوم عند التأخير وتعاملت بلطف» 🏛️',
          },
          badHabits: {
            label: 'ما هذا؟',
            tip: 'افهم محفّز العادة غير المرغوبة واستبدلها ببديل لطيف دون لوم النفس.',
            example: 'مثال: المحفّز «ملل الليل» ← البديل «وضع الهاتف بعيداً وقراءة صفحتين».',
          },
          capsule: {
            label: 'ما هذا؟',
            tip: 'أرسل رسالة مكتوبة أو صوتية لنفسك المستقبلية تُفتح في تاريخ تختاره.',
            example: 'مثال: رسالة تُفتح في نهاية العام لتذكّرك بما تجاوزته 💌',
          },
        }
    : {
        shop: {
          label: 'Quick tip',
          tip: 'Earn gentle Spark points from daily steps and unlock stickers & frames with zero penalties.',
          example: 'Example: Swap Sparks for a new sticker to place right on your journal cover ✨',
        },
        battery: {
          label: 'Quick tip',
          tip: 'Track 6 separate energy cells so you know exactly which type of rest you need today.',
          example: 'Example: Physical 8/10 + Digital 2/10 = take a screen break instead of sleeping more 🔋',
        },
        compass: {
          label: 'Quick tip',
          tip: 'Link a personal value you care about with one tiny 7-day habit instead of rigid goals.',
          example: 'Example: Value "Calm" → "3 deep breaths before checking my phone".',
        },
        museum: {
          label: 'Quick tip',
          tip: 'No strength without proof! Log real moments from today that prove what you handled well.',
          example: 'Example: Instead of "I’m patient", write "I stayed calm during today’s delay" 🏛️',
        },
        badHabits: {
          label: 'Quick tip',
          tip: 'Spot the trigger behind a habit and swap in a gentler response — zero shame or guilt.',
          example: 'Example: Trigger "late-night boredom" → Swap "leave phone outside, read 2 pages".',
        },
        capsule: {
          label: 'Quick tip',
          tip: 'Write or record a voice letter to your future self that stays sealed until your chosen date.',
          example: 'Example: Seal a note to open on New Year’s Eve reminding you how far you’ve come 💌',
        },
      };

  return (
    <div className="space-y-6 pb-32">
      {/* Clean Compact Header with ? Info Icon Button */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        className="glass-card rounded-3xl p-5 sm:p-6 space-y-1.5"
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2.5">
            <Compass className="w-6 h-6 shrink-0" style={{color: labelAccent}} />
            <span>{isAr ? (isEg ? 'ذاتي ومساحتي الهادية' : 'مساحة الذات واكتشاف النفس') : 'Self & Discovery'}</span>
          </h1>
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            aria-label={isAr ? 'دليل قسم ذاتي' : 'How to use Self & Discovery'}
            title={isAr ? 'إزاي أستفيد من القسم ده؟' : 'How to use this section'}
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105 active:scale-95"
            style={{
              backgroundColor:
                theme.isDark && theme.id === 'white-cream'
                  ? 'rgba(226, 232, 240, 0.16)'
                  : `rgba(${theme.primaryRgb}, 0.14)`,
              color: theme.isDark && theme.id === 'white-cream' ? '#FFFFFF' : labelAccent,
              border:
                theme.isDark && theme.id === 'white-cream'
                  ? '1.5px solid rgba(226, 232, 240, 0.45)'
                  : `1.5px solid rgba(${theme.primaryRgb}, 0.35)`,
            }}
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs sm:text-sm" style={{color: 'var(--theme-muted)'}}>
          {isAr
            ? isEg
              ? isF
                ? 'أوسمتك، مكافآتك، التخلص من العادات، وكبسولة الزمن — وتفتح لكِ أدوات متقدمة تلقائياً أو من الإعدادات ✨'
                : 'أوسمتك، مكافآتك، التخلص من العادات، وكبسولة الزمن — وتفتح لك أدوات متقدمة تلقائياً أو من الإعدادات ✨'
              : 'أوسمتك ومكافآتك والتخلص من العادات وكبسولة الزمن — مع أدوات متقدمة تُفتح تدريجياً أو من الإعدادات ✨'
            : 'Badges, rewards, gentle habit shifts & time capsules — with advanced discovery tools unlocking progressively or via Settings ✨'}
        </p>
      </motion.section>

      {!anyVisible && (
        <section className="glass-card rounded-3xl p-8 text-center space-y-2">
          <div className="text-3xl" aria-hidden="true">🌿</div>
          <h2 className="font-display text-lg font-bold">
            {isAr ? 'كل الأقسام الإضافية مخفية حالياً' : 'All extra modules are currently hidden'}
          </h2>
          <p className="text-sm" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'يمكنك تفعيل أي قسم منها في أي وقت من قائمة «تخصيص ← إدارة الأقسام» ✨'
              : 'You can turn any module back on anytime under Customize → Manage Widgets ✨'}
          </p>
        </section>
      )}

      {/* 0a. Badges, Hidden Easter Eggs, Sparks Reward Shop & Monthly Unlocks */}
      <div>
        <CardInfoTip {...tips.shop} theme={theme} accent={labelAccent} />
        <BadgesAndShopCard
          state={state}
          theme={theme}
          onPurchaseShopItem={onPurchaseShopItem}
          onEquipStrengthFrame={onEquipStrengthFrame}
          onEquipJournalSticker={onEquipJournalSticker}
          onUnlockInsightsEarly={onUnlockInsightsEarly}
        />
      </div>

      {/* 1. 6-Cell Interactive Wellbeing Battery */}
      {state.enabledModules.wellbeingBattery && (
        <div>
          <CardInfoTip {...tips.battery} theme={theme} accent={labelAccent} />
          <WellbeingBattery
            battery={wellbeingBattery}
            language={state.language}
            gender={state.gender}
            theme={theme}
            onRateCell={onRateWellbeing}
          />
        </div>
      )}

      {/* 2. Personal Compass (بوصلة الذات) */}
      {(state.enabledModules.personalCompass ?? state.enabledModules.strengthsAndCompass) && (
        <div>
          <CardInfoTip {...tips.compass} theme={theme} accent={labelAccent} />
          <PersonalCompassCard
            compass={state.compass}
            language={state.language}
            theme={theme}
            onUpdateCompass={onUpdateCompass}
            onAdoptTinyHabit={onAdoptCompassHabit}
          />
        </div>
      )}

      {/* 3. Museum of Strengths (متحف قواي) */}
      {(state.enabledModules.strengthsMuseum ?? state.enabledModules.strengthsAndCompass) && (
        <div>
          <CardInfoTip {...tips.museum} theme={theme} accent={labelAccent} />
          <StrengthsMuseum
            cards={state.strengthCards}
            language={state.language}
            todayISO={todayISO}
            theme={theme}
            activeFrameId={state.activeStrengthFrame}
            unlockedShopIds={state.unlockedShopIds}
            onEquipFrame={onEquipStrengthFrame}
            onAddCard={onAddStrengthCard}
            onDeleteCard={onDeleteStrengthCard}
          />
        </div>
      )}

      {/* 4. Breaking Bad Habits Tracker */}
      {state.enabledModules.badHabits && (
        <div>
          <CardInfoTip {...tips.badHabits} theme={theme} accent={labelAccent} />
          <BadHabitsTracker
            habits={state.badHabits}
            todayISO={todayISO}
            language={state.language}
            gender={state.gender}
            theme={theme}
            onAddBadHabit={onAddBadHabit}
            onDeleteBadHabit={onDeleteBadHabit}
            onLogSlipUp={onLogSlipUp}
          />
        </div>
      )}

      {/* 5. Future-Self Time Capsule */}
      {state.enabledModules.timeCapsules && (
        <div>
          <CardInfoTip {...tips.capsule} theme={theme} accent={labelAccent} />
          <TimeCapsuleCard
            capsules={state.timeCapsules}
            language={state.language}
            gender={state.gender}
            theme={theme}
            onAddCapsule={onAddTimeCapsule}
            onOpenCapsule={onOpenTimeCapsule}
            onDeleteCapsule={onDeleteTimeCapsule}
            onTranscribeAudio={onTranscribeAudio}
          />
        </div>
      )}

      <SelfGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        theme={theme}
        language={state.language}
        arabicTone={state.arabicTone}
        gender={state.gender}
      />
    </div>
  );
};

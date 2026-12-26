import React, {useState} from 'react';
import {motion} from 'framer-motion';
import {HelpCircle, Sprout} from 'lucide-react';
import type {
  AppState,
  BucketCategory,
  HabitTrial,
  MiniChallenge,
  PodcastRecommendation,
  ThemeWorld,
} from '../types';
import {SelfGrowthHub} from './SelfGrowthHub';
import {TryNewCard} from './TryNewCard';

interface GrowthViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  onAddChallenge: (challenge: Omit<MiniChallenge, 'id' | 'createdAt' | 'completed'>) => void;
  onCompleteChallenge: (id: string, rating: number, note: string) => void;
  onRemoveChallenge: (id: string) => void;
  onDeleteExperience: (id: string) => void;
  onAddTrial: (trial: Omit<HabitTrial, 'id' | 'checkInDates' | 'status'>) => void;
  onToggleTrialDay: (id: string, dateISO: string) => void;
  onAdoptTrial: (id: string) => void;
  onArchiveTrial: (id: string) => void;
  onDeleteTrial: (id: string) => void;
  onAddCustomJar: (challenge: Omit<MiniChallenge, 'id' | 'createdAt' | 'completed' | 'isCustom'>) => void;
  onDeleteCustomJar: (id: string) => void;
  onAddBucketItem: (title: string, category: BucketCategory) => void;
  onToggleBucketItem: (id: string) => void;
  onDeleteBucketItem: (id: string) => void;
  onSavePodcasts: (items: PodcastRecommendation[]) => void;
}

export const GrowthView: React.FC<GrowthViewProps> = ({
  state,
  theme,
  todayISO,
  onAddChallenge,
  onCompleteChallenge,
  onRemoveChallenge,
  onDeleteExperience,
  onAddTrial,
  onToggleTrialDay,
  onAdoptTrial,
  onArchiveTrial,
  onDeleteTrial,
  onAddCustomJar,
  onDeleteCustomJar,
  onAddBucketItem,
  onToggleBucketItem,
  onDeleteBucketItem,
  onSavePodcasts,
}) => {
  const isAr = state.language === 'ar';
  const isEg = isAr && state.arabicTone !== 'msa';
  const isF = state.gender === 'female';
  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <div className="space-y-6 pb-32">
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        className="glass-card rounded-3xl p-5 sm:p-6 space-y-1.5"
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2.5">
            <Sprout className="w-6 h-6 shrink-0" style={{color: labelAccent}} />
            <span>{isAr ? (isEg ? 'أتطور وأجرب حاجات جديدة' : 'مساحة النمو والتطور') : 'Growth & New Experiences'}</span>
            <span aria-hidden="true">🌱</span>
          </h1>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label={isAr ? 'دليل قسم أتطور' : 'How to use Growth Hub'}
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
                ? 'اكسرِي الروتين بخطوات لطيفة، اسحبي تحدي من البرطمان، وجرّبي عادات جديدة على مهلك ✨'
                : 'اكسر الروتين بخطوات لطيفة، اسحب تحدي من البرطمان، وجرّب عادات جديدة على مهلك ✨'
              : isF
                ? 'اكسرِي الروتين بخطوات مرنة، اسحبي تحدياً، وجرّبي عادات جديدة بهدوء ✨'
                : 'اكسر الروتين بخطوات مرنة، اسحب تحدياً، وجرّب عادات جديدة بهدوء ✨'
            : 'Break routine gently with jar draws, curated podcasts, your 2027 bucket list & 7-day habit trials ✨'}
        </p>
      </motion.section>

      {state.enabledModules.tryNewChallenges && (
        <TryNewCard
          state={state}
          theme={theme}
          todayISO={todayISO}
          onAddChallenge={onAddChallenge}
          onCompleteChallenge={onCompleteChallenge}
          onRemoveChallenge={onRemoveChallenge}
          onDeleteExperience={onDeleteExperience}
          onAddTrial={onAddTrial}
          onToggleTrialDay={onToggleTrialDay}
          onAdoptTrial={onAdoptTrial}
          onArchiveTrial={onArchiveTrial}
          onDeleteTrial={onDeleteTrial}
          onAddCustomJar={onAddCustomJar}
          onDeleteCustomJar={onDeleteCustomJar}
        />
      )}

      <SelfGrowthHub
        state={state}
        theme={theme}
        todayISO={todayISO}
        onAddCustomJar={onAddCustomJar}
        onDeleteCustomJar={onDeleteCustomJar}
        onAcceptJarChallenge={onAddChallenge}
        onAddBucketItem={onAddBucketItem}
        onToggleBucketItem={onToggleBucketItem}
        onDeleteBucketItem={onDeleteBucketItem}
        onSavePodcasts={onSavePodcasts}
        guideOpen={guideOpen}
        onSetGuideOpen={setGuideOpen}
      />
    </div>
  );
};

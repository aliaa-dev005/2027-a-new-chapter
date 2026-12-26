import {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  BookOpen,
  Calendar,
  CalendarDays,
  CheckSquare,
  Compass,
  Download,
  GraduationCap,
  Home,
  KeyRound,
  NotebookPen,
  Settings,
  Sparkles,
  Sprout,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import type {AppView, MoodKey, ThemeId, ThemeWorld} from './types';
import {MOOD_META, THEME_WORLDS} from './themes';
import {getCopy} from './i18n';
import {defaultWellbeingBattery, getCycleInfo, getTodayISO, useAppStore} from './store/useAppStore';
import {triggerLocalNotification, useOnlineStatus} from './hooks/usePWA';
import {useStudyTimer} from './hooks/useStudyTimer';
import {darkenHex, getContrastingTextColor, hexToRgbTuple} from './utils/colorUtils';
import {apiFetch, loadUserApiKeys} from './utils/apiKeys';
import {getArabicFontOption} from './utils/fontUtils';
import {HomeView} from './components/HomeView';
import {TodayView} from './components/TodayView';
import {JournalView} from './components/JournalView';
import {WeeklyView} from './components/WeeklyView';
import {MonthlyView} from './components/MonthlyView';
import {YearView} from './components/YearView';
import {SelfView} from './components/SelfView';
import {GrowthView} from './components/GrowthView';
import {SquadView} from './components/SquadView';
import {CoacherView} from './components/CoacherView';
import {StudyCorner} from './components/StudyCorner';
import {decodeSquadInvite} from './utils/squadCodes';
import {VoiceBar} from './components/VoiceBar';
import {NavigationSidebar} from './components/NavigationSidebar';
import {FloatingStudyTimer} from './components/FloatingStudyTimer';
import {SettingsDrawer} from './components/SettingsDrawer';
import {AmbientParticles} from './components/AmbientParticles';
import {OnboardingWizard} from './components/OnboardingWizard';
import {ImportFromAIModal} from './components/ImportFromAIModal';
import {StoryCardModal, type StoryCardData} from './components/StoryCardModal';
import {InstallGuideModal} from './components/InstallGuideModal';
import {FeedbackModal} from './components/FeedbackModal';
import {LevelUpCelebration, type CelebrationEvent} from './components/LevelUpCelebration';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './components/ModalPortal';
import {
  TIER_META,
  computeBadges,
  computeProgression,
  computeUnlockedSecrets,
  getAllUnlockedStickers,
} from './data/gamification';

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export default function App() {
  const {
    state,
    update,
    completeOnboarding,
    rerunOnboarding,
    resetWorkspace,
    getHabitsForDate,
    updateHabits,
    incrementCustomHabit,
    addCustomHabit,
    updateCustomHabit,
    deleteCustomHabit,
    addSupplement,
    deleteSupplement,
    addGoal,
    deleteGoal,
    adoptGoalHabit,
    addJournalEntry,
    setMood,
    setWellbeingCell,
    updateCompass,
    addStrengthCard,
    deleteStrengthCard,
    addHabitFruit,
    deleteHabitFruit,
    addBadHabit,
    deleteBadHabit,
    logBadHabitSlipUp,
    activateStreakFreeze,
    freezeSingleHabit,
    addAgendaEvent,
    toggleAgendaEvent,
    updateAgendaEventTitle,
    deleteAgendaEvent,
    addStudyLog,
    addPassportStamp,
    addMeals,
    replaceMealsForDate,
    deleteMeal,
    addNotebookLink,
    deleteNotebookLink,
    addNotebookSource,
    updateNotebookSource,
    deleteNotebookSource,
    addLinkedTool,
    deleteLinkedTool,
    saveMonthlyReport,
    appendCoachMessage,
    addCustomCoach,
    updateCoachInstruction,
    addMilestone,
    toggleMilestone,
    exportBackup,
    importBackup,
    importFromExternalAI,
    toggleModule,
    toggleLowEnergyDay,
    addVacationPeriod,
    deleteVacationPeriod,
    applyHabitUpdates,
    addTimeCapsule,
    markTimeCapsuleOpened,
    deleteTimeCapsule,
    addMiniChallenge,
    completeMiniChallenge,
    removeMiniChallenge,
    deleteExperienceLog,
    addHabitTrial,
    toggleHabitTrialDay,
    adoptHabitTrial,
    archiveHabitTrial,
    deleteHabitTrial,
    saveSmartInsights,
    exportSyncCode,
    importSyncCode,
    addCustomJarChallenge,
    deleteCustomJarChallenge,
    addBucketItem,
    toggleBucketItem,
    deleteBucketItem,
    savePodcastRecommendations,
    purchaseShopItem,
    equipStrengthFrame,
    equipJournalSticker,
    acknowledgeBadgeTier,
    acknowledgeSecret,
    acknowledgeUnlock,
    setArabicFont,
    setJournalPaperStyle,
    updateJournalEntryText,
    setJournalEntrySummary,
    setJournalEntryDoodles,
    setJournalLock,
    addJournalPhotos,
    updateJournalPhotoTransform,
    removeJournalPhoto,
    updateJournalPhotoCaption,
    addJournalSticker,
    updateJournalStickerTransform,
    removeJournalSticker,
    deleteJournalEntry,
    updateJournalCoverStyle,
    addCoverPhotos,
    updateCoverPhotoTransform,
    updateCoverPhotoCaption,
    removeCoverPhoto,
    addCoverSticker,
    updateCoverStickerTransform,
    removeCoverSticker,
    setHabitColor,
    addCustomStickers,
    removeCustomSticker,
    setCalendarSticker,
    addPassportSticker,
    updatePassportStickerTransform,
    removePassportSticker,
    createSquadChallenge,
    importSquadChallenge,
    deleteSquadChallenge,
    updateSquadSelfProgress,
    upsertSquadFriendProgress,
    removeSquadMember,
    sendSquadCheer,
    addAllGoalHabits,
    togglePinHabit,
    addStudyCounter,
    updateStudyCounter,
    deleteStudyCounter,
    setProfession,
    setProfessions,
    setUserDream,
    setPassportCoverColor,
    setFlipClockCalm,
    setWeekStartDay,
    updateWeeklyPlannerNote,
    updateMonthlyPlannerBox,
    setHomeWidgetEnabled,
  } = useAppStore();

  const {
    timer: studyTimer,
    syncFromStudyCorner,
    toggleRunning: toggleStudyTimer,
    dismissMiniTimer,
  } = useStudyTimer();

  const [activeView, setActiveView] = useState<AppView>(() => {
    try {
      const viewParam = new URLSearchParams(window.location.search).get('view');
      const allowed: AppView[] = [
        'today',
        'habits',
        'journal',
        'self',
        'growth',
        'squad',
        'study',
        'coacher',
        'weekly',
        'monthly',
        'year',
      ];
      if (viewParam && allowed.includes(viewParam as AppView)) {
        return viewParam as AppView;
      }
    } catch {
      // ignore invalid URLs
    }
    return 'today';
  });
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);
  const [mobileSidebarExpanded, setMobileSidebarExpanded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openAISettingsSignal, setOpenAISettingsSignal] = useState(0);
  const [postOnboardingAiPromptOpen, setPostOnboardingAiPromptOpen] = useState(false);
  const [aiImportOpen, setAiImportOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [storyCard, setStoryCard] = useState<StoryCardData | null>(null);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);
  const [bgImgFailed, setBgImgFailed] = useState(false);
  const lastFiredRemindersRef = useRef<Set<string>>(new Set());

  const handleCompleteOnboarding = (payload: Parameters<typeof completeOnboarding>[0]) => {
    completeOnboarding(payload);
    if (!loadUserApiKeys().geminiKey) {
      setPostOnboardingAiPromptOpen(true);
    }
  };

  const openTryNew = () => {
    setActiveView('growth');
    window.setTimeout(() => {
      document.getElementById('try-new-section')?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }, 220);
  };

  const isOnline = useOnlineStatus();
  const todayISO = getTodayISO();
  const baseTheme = THEME_WORLDS[state.themeId] ?? THEME_WORLDS['splash-blue'];
  const customHex = state.customThemeColor;
  const customRgb = customHex ? hexToRgbTuple(customHex) : null;
  const theme: ThemeWorld = {
    ...baseTheme,
    ...(customHex && customRgb
      ? {
          primary: customHex,
          secondary: darkenHex(customHex, 0.22),
          primaryRgb: customRgb,
          onPrimary: getContrastingTextColor(customHex),
          border: `rgba(${customRgb}, 0.38)`,
        }
      : {}),
    ...(state.nightMode && baseTheme.id !== 'black-gold'
      ? baseTheme.id === 'cosmic-space'
        ? {
            isDark: true,
            glass: 'rgba(15, 10, 30, 0.85)',
            glassStrong: 'rgba(15, 10, 30, 0.92)',
            ink: '#FFFFFF',
            muted: '#E9D5FF',
            soft: 'rgba(192, 132, 252, 0.14)',
            hairline: 'rgba(233, 213, 255, 0.18)',
            border: 'rgba(192, 132, 252, 0.48)',
          }
        : baseTheme.id === 'white-cream'
          ? {
              isDark: true,
              primary: customHex || '#E2E8F0',
              secondary: customHex ? darkenHex(customHex, 0.18) : '#CBD5E1',
              onPrimary: customHex ? getContrastingTextColor(customHex) : '#0F172A',
              primaryRgb: customRgb || '226, 232, 240',
              glass: 'rgba(15, 23, 42, 0.86)',
              glassStrong: 'rgba(15, 23, 42, 0.94)',
              ink: '#FFFFFF',
              muted: '#CBD5E1',
              soft: 'rgba(226, 232, 240, 0.12)',
              hairline: 'rgba(226, 232, 240, 0.20)',
              border: 'rgba(226, 232, 240, 0.36)',
            }
          : baseTheme.id === 'rich-burgundy'
            ? {
                isDark: true,
                primary: customHex || '#F472B6',
                secondary: customHex ? darkenHex(customHex, 0.18) : '#BE123C',
                onPrimary: customHex ? getContrastingTextColor(customHex) : '#1F0510',
                primaryRgb: customRgb || '244, 114, 182',
                glass: 'rgba(38, 7, 17, 0.86)',
                glassStrong: 'rgba(38, 7, 17, 0.94)',
                ink: '#FFFFFF',
                muted: '#F5D0DC',
                soft: 'rgba(244, 114, 182, 0.14)',
                hairline: 'rgba(255, 255, 255, 0.18)',
                border: 'rgba(244, 114, 182, 0.42)',
              }
            : baseTheme.id === 'earthy-olive'
              ? {
                  isDark: true,
                  primary: customHex || '#A3E635',
                  secondary: customHex ? darkenHex(customHex, 0.18) : '#65A30D',
                  onPrimary: customHex ? getContrastingTextColor(customHex) : '#172108',
                  primaryRgb: customRgb || '163, 230, 53',
                  glass: 'rgba(24, 30, 15, 0.84)',
                  glassStrong: 'rgba(24, 30, 15, 0.92)',
                  ink: '#FFFFFF',
                  muted: '#E4ECCD',
                  soft: 'rgba(163, 230, 53, 0.12)',
                  hairline: 'rgba(255, 255, 255, 0.16)',
                  border: 'rgba(163, 230, 53, 0.36)',
                }
              : baseTheme.id === 'warm-mocha'
                ? {
                    isDark: true,
                    primary: customHex || '#F5D0A9',
                    secondary: customHex ? darkenHex(customHex, 0.18) : '#D4A373',
                    onPrimary: customHex ? getContrastingTextColor(customHex) : '#26170E',
                    primaryRgb: customRgb || '245, 208, 169',
                    glass: 'rgba(28, 20, 15, 0.85)',
                    glassStrong: 'rgba(28, 20, 15, 0.93)',
                    ink: '#FFFFFF',
                    muted: '#EAD9C8',
                    soft: 'rgba(245, 208, 169, 0.14)',
                    hairline: 'rgba(255, 255, 255, 0.16)',
                    border: 'rgba(245, 208, 169, 0.38)',
                  }
                : {
                    isDark: true,
                    glass: 'rgba(15, 23, 42, 0.78)',
                    glassStrong: 'rgba(15, 23, 42, 0.88)',
                    ink: '#FFFFFF',
                    muted: '#E2E8F0',
                    soft: 'rgba(255, 255, 255, 0.09)',
                    hairline: 'rgba(255, 255, 255, 0.16)',
                    border: `rgba(${customRgb || baseTheme.primaryRgb}, 0.42)`,
                  }
      : {}),
  };
  const isCustomWallpaper =
    state.wallpaperId === 'custom-upload' && Boolean(state.customWallpaperDataUrl);
  const wallpaper =
    baseTheme.wallpapers.find((w) => w.id === state.wallpaperId) ?? baseTheme.wallpapers[0];
  const c = getCopy(state.language, state.gender, state.userName, state.arabicTone);
  const isAr = state.language === 'ar';
  const isMsa = state.arabicTone === 'msa';
  const isF = state.gender === 'female';
  const cycleInfo = getCycleInfo(state, todayISO);
  const hasUserData =
    state.journalEntries.length > 0 ||
    Object.keys(state.dailyHabits).length > 0 ||
    state.customHabits.length > 0;
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const lastBackupMs = state.lastBackupAt ? Date.parse(state.lastBackupAt) : 0;
  const lastDismissMs = state.backupPromptDismissedAt ? Date.parse(state.backupPromptDismissedAt) : 0;
  const showWeeklyBackupBanner =
    state.onboarded &&
    hasUserData &&
    (!lastBackupMs || Date.now() - lastBackupMs > WEEK_MS) &&
    (!lastDismissMs || Date.now() - lastDismissMs > WEEK_MS);

  // Sync active theme CSS variables & .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--theme-primary', theme.primary);
    root.style.setProperty('--theme-secondary', theme.secondary);
    root.style.setProperty('--theme-on-primary', theme.onPrimary);
    root.style.setProperty('--theme-primary-rgb', theme.primaryRgb);
    root.style.setProperty('--theme-canvas', theme.canvas);
    root.style.setProperty('--theme-ink', theme.ink);
    root.style.setProperty('--theme-muted', theme.muted);
    root.style.setProperty('--theme-glass', theme.glass);
    root.style.setProperty('--theme-glass-strong', theme.glassStrong);
    root.style.setProperty('--theme-border', theme.border);
    root.style.setProperty('--theme-hairline', theme.hairline);
    root.style.setProperty('--theme-soft', theme.soft);
    root.classList.toggle('dark', theme.isDark);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme.primary);
  }, [theme]);

  useEffect(() => {
    setBgImgFailed(false);
  }, [wallpaper.id, state.customWallpaperDataUrl]);

  // Auto-import friend challenge when opened via ?squad=... invite link
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const squadToken = params.get('squad');
      if (!squadToken) return;
      const decoded = decodeSquadInvite(squadToken);
      if (decoded) {
        importSquadChallenge(decoded);
        setActiveView('squad');
      }
      params.delete('squad');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    } catch {
      // ignore invalid URLs
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unlockedStickers = getAllUnlockedStickers(state);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = state.language;
    root.dir = state.language === 'ar' ? 'rtl' : 'ltr';
  }, [state.language]);

  useEffect(() => {
    const root = document.documentElement;
    const fontOpt = getArabicFontOption(state.arabicFont);
    root.style.setProperty('--font-display-ar', fontOpt.displayStack);
    root.style.setProperty('--font-body-ar', fontOpt.bodyStack);
  }, [state.arabicFont]);

  // Automatic celebratory watcher for Badge Tier upgrades, Hidden Secret Easter Eggs & Progressive Monthly Unlocks
  useEffect(() => {
    if (!state.onboarded || celebration) return;

    const badges = computeBadges(state);
    for (const b of badges) {
      const claimed = state.claimedBadgeTiers[b.id] ?? 0;
      if (b.tier > claimed) {
        const tm = TIER_META[b.tier];
        acknowledgeBadgeTier(b.id, b.tier, tm.sparkBonus);
        setCelebration({
          id: `badge-${b.id}-${b.tier}`,
          emoji: b.emoji,
          kickerAr: `ترقية وسام إلى ${tm.emoji} ${tm.labelAr}`,
          kickerEn: `Badge Upgraded to ${tm.emoji} ${tm.labelEn}`,
          titleAr: b.nameAr,
          titleEn: b.nameEn,
          subtitleAr: b.descAr,
          subtitleEn: b.descEn,
          accentColor: tm.color,
          bonusSparks: tm.sparkBonus,
        });
        return;
      }
    }

    const secrets = computeUnlockedSecrets(state);
    for (const sb of secrets) {
      if (!state.unlockedSecrets.includes(sb.id)) {
        acknowledgeSecret(sb.id, 50);
        setCelebration({
          id: `secret-${sb.id}`,
          emoji: sb.emoji,
          kickerAr: 'اكتشفت وساماً سرّياً 🥚✨',
          kickerEn: 'Hidden Secret Badge Discovered 🥚✨',
          titleAr: sb.nameAr,
          titleEn: sb.nameEn,
          subtitleAr: sb.unlockedDescAr,
          subtitleEn: sb.unlockedDescEn,
          accentColor: theme.primary,
          bonusSparks: 50,
        });
        return;
      }
    }

    const prog = computeProgression(state);
    if (prog.activeDays >= 14 && !state.seenUnlocks.includes('smart-insights-radar')) {
      acknowledgeUnlock('smart-insights-radar');
      setCelebration({
        id: 'unlock-smart-insights',
        emoji: '🔮',
        kickerAr: 'مفاجأة اليوم 14 ✨',
        kickerEn: 'Day 14 Surprise Unlocked ✨',
        titleAr: 'رادار الأنماط الذكية',
        titleEn: 'Smart Pattern Insights Radar',
        subtitleAr: 'أصبح بإمكانك الآن اكتشاف الروابط الإيجابية الخفية بين عاداتك ومزاجك في الصفحات الأسبوعية والشهرية!',
        subtitleEn: 'You can now uncover hidden positive correlations between your habits and mood in Weekly & Monthly views!',
        accentColor: theme.primary,
        bonusSparks: 35,
      });
      return;
    }

    // Progressive Month 2 Weekly Unlocks for Advanced Self-Discovery Tools
    if (prog.month2Week1Unlocked && !state.seenUnlocks.includes('unlock-wellbeing-battery')) {
      acknowledgeUnlock('unlock-wellbeing-battery');
      update((prev) => ({
        ...prev,
        enabledModules: {...prev.enabledModules, wellbeingBattery: true},
      }));
      setCelebration({
        id: 'unlock-wellbeing-battery',
        emoji: '🔋',
        kickerAr: 'مفاجأة الشهر الثاني — الأسبوع 1 🎉',
        kickerEn: 'Month 2, Week 1 Unlocked 🎉',
        titleAr: 'بطارية الرفاه 🔋',
        titleEn: 'Wellbeing Battery 🔋',
        subtitleAr: 'ألف مبروك إتمام شهرك الأول! فتحنا لك بطارية الرفاه داخل قسم «ذاتي» لتتابع طاقتك في 6 جوانب بوضوح.',
        subtitleEn: 'Congrats on completing Month 1! Your 6-cell Wellbeing Battery is now unlocked inside Self-Discovery.',
        accentColor: theme.primary,
        bonusSparks: 40,
      });
      return;
    }

    if (prog.month2Week2Unlocked && !state.seenUnlocks.includes('unlock-strengths-museum')) {
      acknowledgeUnlock('unlock-strengths-museum');
      update((prev) => ({
        ...prev,
        enabledModules: {...prev.enabledModules, strengthsMuseum: true},
      }));
      setCelebration({
        id: 'unlock-strengths-museum',
        emoji: '🏛️',
        kickerAr: 'مفاجأة الشهر الثاني — الأسبوع 2 ✨',
        kickerEn: 'Month 2, Week 2 Unlocked ✨',
        titleAr: 'متحف القوى 🏛️',
        titleEn: 'Strengths Museum 🏛️',
        subtitleAr: 'استمرارية رائعة! فتحنا لك متحف القوى داخل قسم «ذاتي» لتوثيق مواقفك وقوتك الحقيقية بدليل.',
        subtitleEn: 'Amazing consistency! Your Strengths Museum is now open inside Self-Discovery.',
        accentColor: theme.primary,
        bonusSparks: 45,
      });
      return;
    }

    if (prog.month2Week3Unlocked && !state.seenUnlocks.includes('unlock-personal-compass')) {
      acknowledgeUnlock('unlock-personal-compass');
      update((prev) => ({
        ...prev,
        enabledModules: {...prev.enabledModules, personalCompass: true},
      }));
      setCelebration({
        id: 'unlock-personal-compass',
        emoji: '🧭',
        kickerAr: 'مفاجأة الشهر الثاني — الأسبوع 3 🌟',
        kickerEn: 'Month 2, Week 3 Unlocked 🌟',
        titleAr: 'بوصلة الذات 🧭',
        titleEn: 'Personal Compass 🧭',
        subtitleAr: 'فخورين بيك! فتحنا لك بوصلة الذات داخل قسم «ذاتي» لتربط قيمك بعادات مرنة على مقاسك.',
        subtitleEn: 'Proud of your journey! Your Personal Compass is now unlocked inside Self-Discovery.',
        accentColor: theme.primary,
        bonusSparks: 50,
      });
      return;
    }

    if (prog.activeDays >= 30 && !state.seenUnlocks.includes('month-3-seasonal')) {
      acknowledgeUnlock('month-3-seasonal');
      setCelebration({
        id: 'unlock-month-3',
        emoji: '🌸',
        kickerAr: 'مفاجأة الشهر الثالث 🎁',
        kickerEn: 'Month 3 Surprise Unlocked 🎁',
        titleAr: 'ملصقات وإطار موسمي',
        titleEn: 'Seasonal Stickers & Passport Frame',
        subtitleAr: 'شكراً لاستمرارك الرائع! تم فتح هدايا موسمية جديدة داخل قسم الاكتشافات.',
        subtitleEn: 'Thank you for staying consistent! New seasonal gifts are unlocked in your Unlocks tab.',
        accentColor: theme.primary,
        bonusSparks: 50,
      });
      return;
    }

    if (prog.activeDays >= 60 && !state.seenUnlocks.includes('month-6-midchapter')) {
      acknowledgeUnlock('month-6-midchapter');
      setCelebration({
        id: 'unlock-month-6',
        emoji: '📖',
        kickerAr: 'إنجاز الشهر السادس 🎉',
        kickerEn: 'Month 6 Milestone 🎉',
        titleAr: 'مراجعة منتصف الشابتر',
        titleEn: 'Mid-Chapter Review Card',
        subtitleAr: 'تم فتح بطاقة احتفال منتصف العام داخل صفحة سنتك!',
        subtitleEn: 'Your celebratory Mid-Chapter Review card is now open in My Year!',
        accentColor: theme.primary,
        bonusSparks: 75,
      });
    }
  }, [state, celebration, acknowledgeBadgeTier, acknowledgeSecret, acknowledgeUnlock, update, theme.primary]);

  // Gender-aware & custom habit reminder scheduler
  useEffect(() => {
    const check = () => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      state.reminders.forEach((rem) => {
        if (!rem.enabled || rem.time !== hhmm) return;
        const stamp = `${todayISO}-${rem.id}-${hhmm}`;
        if (lastFiredRemindersRef.current.has(stamp)) return;
        lastFiredRemindersRef.current.add(stamp);
        triggerLocalNotification(
          isAr ? (isF ? rem.titleArFemale : rem.titleArMale) : rem.titleEn,
          isAr ? (isF ? rem.bodyArFemale : rem.bodyArMale) : rem.bodyEn
        );
      });

      state.customHabits.forEach((habit) => {
        if (!habit.reminderEnabled || !habit.reminderTime || habit.reminderTime !== hhmm) return;
        const stamp = `${todayISO}-habit-${habit.id}-${hhmm}`;
        if (lastFiredRemindersRef.current.has(stamp)) return;
        lastFiredRemindersRef.current.add(stamp);

        const habitName = isAr ? habit.nameAr : habit.nameEn;
        const customCandidates = [habit.reminderMessage, habit.reminderMessageAlt]
          .map((m) => (m || '').trim())
          .filter(Boolean);
        const customMsg =
          customCandidates.length > 0
            ? customCandidates[Math.floor(Math.random() * customCandidates.length)]
            : '';
        const vibe = habit.reminderVibe || 'motivational';
        const fallbackMsg = isAr
          ? vibe === 'playful'
            ? isF
              ? `إنتِ هتسيبي ${habitName} ولا إيه؟ قومي يلا 😂`
              : `إنت هتسيب ${habitName} ولا إيه؟ قوم يلا 😂`
            : vibe === 'gentle'
              ? isF
                ? `لحظة لطيفة لنفسكِ: وقت ${habitName} ✨`
                : `لحظة لطيفة لنفسك: وقت ${habitName} ✨`
              : isF
                ? `يلا يا بطلة! وقت ${habitName} 💪`
                : `يلا يا بطل! وقت ${habitName} 💪`
          : vibe === 'playful'
            ? `Hey! Don't ghost "${habitName}" today 😄`
            : vibe === 'gentle'
              ? `A gentle moment for yourself: time for "${habitName}" ✨`
              : `Let's go champ! Time for "${habitName}" 💪`;

        triggerLocalNotification(`${habit.emoji} ${habitName}`, customMsg || fallbackMsg);
      });
    };
    const id = window.setInterval(check, 30000);
    return () => window.clearInterval(id);
  }, [state.reminders, state.customHabits, isAr, isF, todayISO]);

  const transcribeAudio = async (blob: Blob): Promise<string> => {
    const audioBase64 = await blobToBase64(blob);
    const res = await apiFetch('/api/voice/transcribe', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        audioBase64,
        mimeType: blob.type || 'audio/webm',
        language: state.language,
        gender: state.gender,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Voice transcription failed.');
    return String(data.text || '').trim();
  };

  const processVoiceOrText = async (inputText: string, source: 'voice' | 'text') => {
    const res = await apiFetch('/api/voice/parse', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        text: inputText,
        todayISO,
        language: state.language,
        arabicTone: state.arabicTone,
        gender: state.gender,
        userName: state.userName,
        restMode: cycleInfo.isRestMode,
        customHabits: state.customHabits.map((h) => ({
          id: h.id,
          name: isAr ? h.nameAr : h.nameEn,
          unit: isAr ? h.unitAr : h.unitEn,
        })),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Smart parsing failed.');

    const badges: string[] = [];
    const moodKey: MoodKey =
      data.mood && MOOD_META[data.mood as MoodKey] ? (data.mood as MoodKey) : 'calm';
    const moodEmoji = data.moodEmoji || MOOD_META[moodKey].emoji;

    const trimmedInput = inputText.trim();
    addJournalEntry({
      date: todayISO,
      text: trimmedInput,
      mood: moodKey,
      moodEmoji,
      source,
    });
    badges.push(`${moodEmoji} ${isAr ? 'اتسجل في اليوميات' : 'Saved to journal'}`);

    if (Array.isArray(data.events) && data.events.length > 0) {
      let recurringCount = 0;
      data.events.forEach(
        (ev: {
          title: string;
          date: string;
          time: string;
          category: 'exam' | 'workout' | 'appointment' | 'study' | 'personal';
          isRecurring?: boolean;
          daysOfWeek?: number[];
        }) => {
          const recurring =
            Boolean(ev.isRecurring) && Array.isArray(ev.daysOfWeek) && ev.daysOfWeek.length > 0;
          if (recurring) recurringCount += 1;
          addAgendaEvent({
            title: ev.title,
            date: ev.date || todayISO,
            time: ev.time || '10:00',
            category: ev.category || 'personal',
            isRecurring: recurring,
            daysOfWeek: recurring ? ev.daysOfWeek : undefined,
            completedDates: recurring ? [] : undefined,
          });
        }
      );
      badges.push(
        recurringCount > 0
          ? isAr
            ? `🔄 ${recurringCount} موعد متكرر أسبوعياً اتضاف للجدول`
            : `🔄 ${recurringCount} recurring weekly event(s) added`
          : isAr
            ? `📅 ${data.events.length} موعد اتضاف للجدول`
            : `📅 ${data.events.length} event(s) scheduled`
      );
    }

    if (Array.isArray(data.studyLog) && data.studyLog.length > 0) {
      data.studyLog.forEach((sl: {subject: string; hours: number; notes?: string}) => {
        addStudyLog({
          date: todayISO,
          subject: sl.subject,
          hours: Number(sl.hours) || 1,
          notes: sl.notes,
          mode: 'manual',
        });
      });
      const totalH = data.studyLog.reduce((s: number, x: {hours: number}) => s + (Number(x.hours) || 0), 0);
      badges.push(isAr ? `📚 ${totalH} ساعة مذاكرة` : `📚 ${totalH}h study logged`);
    }

    if (Array.isArray(data.meals) && data.meals.length > 0) {
      addMeals(
        data.meals.map((m: {name: string; calories: number; protein: number; carbs: number; fat: number}) => ({
          ...m,
          date: todayISO,
        }))
      );
      badges.push(isAr ? `🥗 ${data.meals.length} وجبة اتسجلت` : `🥗 ${data.meals.length} meal(s) logged`);
    }

    if (data.habitUpdates && typeof data.habitUpdates === 'object') {
      const hu = data.habitUpdates as {
        waterGlasses?: number;
        quranPages?: number;
        steps?: number;
        customHabits?: Array<{id: string; amount: number}>;
      };
      const water = Number(hu.waterGlasses) > 0 ? Math.round(Number(hu.waterGlasses)) : 0;
      const quran = Number(hu.quranPages) > 0 ? Math.round(Number(hu.quranPages)) : 0;
      const steps = Number(hu.steps) > 0 ? Math.round(Number(hu.steps)) : 0;
      const matchedCustom = Array.isArray(hu.customHabits)
        ? hu.customHabits
            .map((ch) => ({
              id: String(ch?.id || ''),
              amount: Math.round(Number(ch?.amount) || 0),
            }))
            .filter(
              (ch) =>
                ch.id &&
                ch.amount > 0 &&
                state.customHabits.some((m) => m.id === ch.id)
            )
        : [];

      if (water > 0 || quran > 0 || steps > 0 || matchedCustom.length > 0) {
        applyHabitUpdates(todayISO, {
          waterGlasses: water,
          quranPages: quran,
          steps,
          customHabits: matchedCustom,
        });
        if (water > 0) {
          badges.push(isAr ? `💧 +${water} كوب مياه` : `💧 +${water} water glass(es)`);
        }
        if (quran > 0) {
          badges.push(isAr ? `📖 +${quran} صفحة قرآن` : `📖 +${quran} Quran page(s)`);
        }
        if (steps > 0) {
          badges.push(isAr ? `👟 +${steps.toLocaleString()} خطوة` : `👟 +${steps.toLocaleString()} steps`);
        }
        matchedCustom.forEach((ch) => {
          const meta = state.customHabits.find((m) => m.id === ch.id);
          if (meta) {
            const label = isAr ? meta.nameAr : meta.nameEn;
            badges.push(`${meta.emoji} +${ch.amount} ${label}`);
          }
        });
      }
    }

    if (data.detectedStrength?.detected && data.detectedStrength.strength && data.detectedStrength.evidence) {
      addStrengthCard({
        strength: String(data.detectedStrength.strength),
        emoji: String(data.detectedStrength.emoji || '🏆'),
        evidence: String(data.detectedStrength.evidence),
        date: todayISO,
        source: 'ai',
      });
      badges.push(
        isAr
          ? `🏛️ قوة جديدة في متحفك: ${data.detectedStrength.strength}`
          : `🏛️ Added to Strengths Museum: ${data.detectedStrength.strength}`
      );
    }

    return {
      reply: String(data.reply || (isAr ? 'تمام، سجلت كل حاجة!' : 'All saved!')),
      badges,
    };
  };

  const handleSelectTheme = (themeId: ThemeId) => {
    const nextTheme = THEME_WORLDS[themeId];
    update((prev) => ({
      ...prev,
      themeId,
      wallpaperId: nextTheme.wallpapers[0].id,
    }));
  };

  const handleUploadWallpaper = (dataUrl: string) => {
    update((prev) => ({
      ...prev,
      customWallpaperDataUrl: dataUrl,
      wallpaperId: 'custom-upload',
    }));
  };

  const navItems: {id: AppView; label: string; icon: typeof Sun}[] = [
    {id: 'today', label: c.nav.today, icon: Home},
    {id: 'habits', label: c.nav.habits, icon: CheckSquare},
    {id: 'journal', label: c.nav.journal, icon: NotebookPen},
    {id: 'self', label: c.nav.self, icon: Compass},
    {id: 'growth', label: c.nav.growth, icon: Sprout},
    {id: 'squad', label: c.nav.squad, icon: Trophy},
    {id: 'study', label: c.nav.study, icon: BookOpen},
    {id: 'coacher', label: c.nav.coacher, icon: GraduationCap},
  ];

  const progressItems: {id: AppView; label: string; icon: typeof Sun}[] = [
    {id: 'weekly', label: c.nav.weekly, icon: CalendarDays},
    {id: 'monthly', label: c.nav.monthly, icon: Calendar},
    {id: 'year', label: c.nav.year, icon: Sparkles},
  ];

  const activeImgSrc = isCustomWallpaper
    ? state.customWallpaperDataUrl
    : wallpaper.type === 'image' && !bgImgFailed
      ? wallpaper.imageUrl
      : undefined;

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-transparent">
      {/* Full-Screen Fixed Aesthetic Wallpaper Layer (z-0 sits above html/body canvas, behind z-10 content) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${theme.id}-${state.wallpaperId}`}
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background: wallpaper.backgroundCss,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {activeImgSrc && (
            <img
              src={activeImgSrc}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBgImgFailed(true)}
              className="fixed inset-0 h-full w-full object-cover"
            />
          )}
          {/* Subtle theme-tinted scrim keeping vibrant wallpaper clearly visible */}
          <div className="fixed inset-0 pointer-events-none" style={{background: wallpaper.overlayCss}} />
        </motion.div>
      </AnimatePresence>

      {/* Ambient Floating Theme Particles */}
      <AmbientParticles themeId={theme.id} />

      {/* Main Content Container scrolling independently beside the permanent right-edge vertical sidebar */}
      <div
        className={`mr-14 transition-[margin] duration-200 ${
          desktopSidebarCollapsed ? 'md:mr-16' : 'md:mr-56'
        }`}
      >
      <main className="relative z-10 max-w-6xl mx-auto px-3 sm:px-6 pt-5 sm:pt-7 pb-24">
        {/* Single Dismissible First-Time Welcome Discovery Tip */}
        {state.onboarded && !state.welcomeTipDismissed && (
          <motion.div
            initial={{opacity: 0, y: -8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            className="mb-5 glass-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap"
            style={{border: `1.5px solid rgba(${theme.primaryRgb}, 0.38)`}}
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium min-w-0">
              <span aria-hidden="true">✨</span>
              <span>
                {isAr
                  ? isMsa
                    ? isF
                      ? 'يمكنكِ إضافة عاداتكِ وأدويتكِ واستكشاف وتفعيل باقي الأقسام بكل راحة من الإعدادات ⚙️ في أي وقت.'
                      : 'يمكنك إضافة عاداتك وأدويتك واستكشاف وتفعيل باقي الأقسام بكل راحة من الإعدادات ⚙️ في أي وقت.'
                    : isF
                      ? 'تقدري تضيفي عاداتك، أدويتك، وتستكشفي وتفعّلي باقي الأقسام براحتك من الإعدادات ⚙️ في أي وقت.'
                      : 'تقدر تضيف عاداتك، أدويتك، وتستكشف وتفعّل باقي الأقسام براحتك من الإعدادات ⚙️ في أي وقت.'
                  : 'You can add your habits, supplements, and explore or enable more sections anytime from Settings ⚙️.'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(true);
                  update((prev) => ({...prev, welcomeTipDismissed: true}));
                }}
                className="min-h-[34px] px-3 rounded-xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>{isAr ? 'افتح الإعدادات' : 'Open Settings'}</span>
              </button>
              <button
                type="button"
                aria-label={isAr ? 'إخفاء الرسالة' : 'Dismiss tip'}
                onClick={() => update((prev) => ({...prev, welcomeTipDismissed: true}))}
                className="min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}

        {showWeeklyBackupBanner && (
          <div
            className="mb-5 glass-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap"
            style={{border: `1px solid rgba(${theme.primaryRgb}, 0.35)`}}
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium min-w-0">
              <span>💾</span>
              <span>
                {isAr
                  ? 'حافظ على بياناتك بأمان — خُد نسخة احتياطية سريعة في ثانية.'
                  : 'Keep your progress safe — save a quick weekly JSON backup.'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={exportBackup}
                className="min-h-[34px] px-3 rounded-xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isAr ? 'نسخة احتياطية سريعة' : 'Quick Backup'}</span>
              </button>
              <button
                type="button"
                aria-label={isAr ? 'تجاهل التذكير' : 'Dismiss reminder'}
                onClick={() =>
                  update((prev) => ({...prev, backupPromptDismissedAt: new Date().toISOString()}))
                }
                className="min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
          >
            {activeView === 'today' && (
              <HomeView
                state={state}
                theme={theme}
                todayISO={todayISO}
                habits={getHabitsForDate(todayISO)}
                onNavigate={setActiveView}
                onSetMood={setMood}
                onSaveJournalEntry={(entry) =>
                  addJournalEntry({
                    date: todayISO,
                    text: entry.text,
                    mood: entry.mood,
                    moodEmoji: entry.moodEmoji,
                    source: 'text',
                  })
                }
                onToggleLowEnergyDay={toggleLowEnergyDay}
                onTranscribeAudio={transcribeAudio}
                onProcessInput={processVoiceOrText}
                onUpdateHabits={updateHabits}
                onIncrementCustom={incrementCustomHabit}
                onToggleHomeWidget={setHomeWidgetEnabled}
                sharedTimer={studyTimer}
                onToggleStudyTimer={toggleStudyTimer}
              />
            )}

            {activeView === 'habits' && (
              <TodayView
                state={state}
                theme={theme}
                todayISO={todayISO}
                habits={getHabitsForDate(todayISO)}
                onUpdateHabits={updateHabits}
                onIncrementCustom={incrementCustomHabit}
                onAddCustomHabit={addCustomHabit}
                onUpdateCustomHabit={updateCustomHabit}
                onDeleteCustomHabit={deleteCustomHabit}
                onAddSupplement={addSupplement}
                onDeleteSupplement={deleteSupplement}
                onAddGoal={addGoal}
                onDeleteGoal={deleteGoal}
                onAdoptGoalHabit={adoptGoalHabit}
                onAddAllGoalHabits={addAllGoalHabits}
                onTogglePinHabit={togglePinHabit}
                onSetMood={setMood}
                onSaveJournalEntry={(entry) =>
                  addJournalEntry({
                    date: todayISO,
                    text: entry.text,
                    mood: entry.mood,
                    moodEmoji: entry.moodEmoji,
                    source: 'text',
                  })
                }
                onActivateFreeze={activateStreakFreeze}
                onFreezeSingleHabit={freezeSingleHabit}
                onToggleLowEnergyDay={toggleLowEnergyDay}
                onAddEvent={addAgendaEvent}
                onToggleEvent={toggleAgendaEvent}
                onUpdateEventTitle={updateAgendaEventTitle}
                onDeleteEvent={deleteAgendaEvent}
                onUpdateCycle={(patch) =>
                  update((prev) => ({...prev, cycle: {...prev.cycle, ...patch}}))
                }
                onAddVacation={addVacationPeriod}
                onDeleteVacation={deleteVacationPeriod}
                onTranscribeAudio={transcribeAudio}
                onOpenTryNew={openTryNew}
                unlockedStickers={unlockedStickers}
                onSetCalendarSticker={setCalendarSticker}
              />
            )}

            {activeView === 'journal' && (
              <JournalView
                state={state}
                theme={theme}
                todayISO={todayISO}
                unlockedStickers={unlockedStickers}
                onAddEntry={(entry) => addJournalEntry({date: todayISO, ...entry})}
                onUpdateEntryText={updateJournalEntryText}
                onDeleteEntry={deleteJournalEntry}
                onSetPaperStyle={setJournalPaperStyle}
                onAddPhotos={addJournalPhotos}
                onUpdatePhotoTransform={updateJournalPhotoTransform}
                onRemovePhoto={removeJournalPhoto}
                onUpdatePhotoCaption={updateJournalPhotoCaption}
                onAddSticker={addJournalSticker}
                onUpdateStickerTransform={updateJournalStickerTransform}
                onRemoveSticker={removeJournalSticker}
                onUpdateCoverStyle={updateJournalCoverStyle}
                onAddCoverPhotos={addCoverPhotos}
                onUpdateCoverPhotoTransform={updateCoverPhotoTransform}
                onRemoveCoverPhoto={removeCoverPhoto}
                onUpdateCoverPhotoCaption={updateCoverPhotoCaption}
                onAddCoverSticker={addCoverSticker}
                onUpdateCoverStickerTransform={updateCoverStickerTransform}
                onRemoveCoverSticker={removeCoverSticker}
                onAddCustomStickers={addCustomStickers}
                onRemoveCustomSticker={removeCustomSticker}
                onSetEntrySummary={setJournalEntrySummary}
                onSetDoodles={setJournalEntryDoodles}
                onSetJournalLock={setJournalLock}
              />
            )}

            {activeView === 'weekly' && (
              <WeeklyView
                state={state}
                theme={theme}
                todayISO={todayISO}
                onToggleEvent={toggleAgendaEvent}
                onAddHabitFruit={addHabitFruit}
                onDeleteHabitFruit={deleteHabitFruit}
                onSaveInsights={saveSmartInsights}
                onOpenTryNew={openTryNew}
                onUnlockInsightsEarly={() => acknowledgeUnlock('smart-insights-radar')}
                onUpdateWeeklyNote={updateWeeklyPlannerNote}
              />
            )}

            {activeView === 'monthly' && (
              <MonthlyView
                state={state}
                theme={theme}
                restMode={cycleInfo.isRestMode}
                unlockedStickers={unlockedStickers}
                onSetCalendarSticker={setCalendarSticker}
                onSaveReport={saveMonthlyReport}
                onSaveInsights={saveSmartInsights}
                onAddVacation={addVacationPeriod}
                onDeleteVacation={deleteVacationPeriod}
                onOpenStory={setStoryCard}
                onUnlockInsightsEarly={() => acknowledgeUnlock('smart-insights-radar')}
                onUpdateMonthlyBox={updateMonthlyPlannerBox}
              />
            )}

            {activeView === 'year' && (
              <YearView
                state={state}
                theme={theme}
                todayISO={todayISO}
                onAddMilestone={addMilestone}
                onToggleMilestone={toggleMilestone}
                onAddHabitFruit={addHabitFruit}
                onDeleteHabitFruit={deleteHabitFruit}
                onOpenStory={setStoryCard}
                onSetHabitColor={setHabitColor}
              />
            )}

            {activeView === 'self' && (
              <SelfView
                state={state}
                theme={theme}
                todayISO={todayISO}
                wellbeingBattery={state.wellbeingByDate[todayISO] ?? defaultWellbeingBattery()}
                onRateWellbeing={(cell, score) => setWellbeingCell(todayISO, cell, score)}
                onUpdateCompass={updateCompass}
                onAdoptCompassHabit={(title) =>
                  addCustomHabit({
                    nameAr: title,
                    nameEn: title,
                    emoji: '🌱',
                    target: 1,
                    unitAr: 'مرة',
                    unitEn: 'time',
                    progressStyle: 'glow',
                    frequency: 'daily',
                  })
                }
                onAddStrengthCard={addStrengthCard}
                onDeleteStrengthCard={deleteStrengthCard}
                onAddBadHabit={addBadHabit}
                onDeleteBadHabit={deleteBadHabit}
                onLogSlipUp={logBadHabitSlipUp}
                onAddTimeCapsule={addTimeCapsule}
                onOpenTimeCapsule={markTimeCapsuleOpened}
                onDeleteTimeCapsule={deleteTimeCapsule}
                onPurchaseShopItem={purchaseShopItem}
                onEquipStrengthFrame={equipStrengthFrame}
                onEquipJournalSticker={equipJournalSticker}
                onUnlockInsightsEarly={() => acknowledgeUnlock('smart-insights-radar')}
                onTranscribeAudio={transcribeAudio}
              />
            )}

            {activeView === 'growth' && (
              <GrowthView
                state={state}
                theme={theme}
                todayISO={todayISO}
                onAddChallenge={addMiniChallenge}
                onCompleteChallenge={completeMiniChallenge}
                onRemoveChallenge={removeMiniChallenge}
                onDeleteExperience={deleteExperienceLog}
                onAddTrial={addHabitTrial}
                onToggleTrialDay={toggleHabitTrialDay}
                onAdoptTrial={adoptHabitTrial}
                onArchiveTrial={archiveHabitTrial}
                onDeleteTrial={deleteHabitTrial}
                onAddCustomJar={addCustomJarChallenge}
                onDeleteCustomJar={deleteCustomJarChallenge}
                onAddBucketItem={addBucketItem}
                onToggleBucketItem={toggleBucketItem}
                onDeleteBucketItem={deleteBucketItem}
                onSavePodcasts={savePodcastRecommendations}
              />
            )}

            {activeView === 'squad' && (
              <SquadView
                state={state}
                theme={theme}
                todayISO={todayISO}
                onCreateChallenge={createSquadChallenge}
                onImportChallenge={importSquadChallenge}
                onDeleteChallenge={deleteSquadChallenge}
                onUpdateSelfProgress={updateSquadSelfProgress}
                onUpsertFriendProgress={upsertSquadFriendProgress}
                onRemoveMember={removeSquadMember}
                onSendCheer={sendSquadCheer}
              />
            )}

            {activeView === 'study' && (
              <StudyCorner
                state={state}
                theme={theme}
                todayISO={todayISO}
                onUpdateChecklist={(tasks) => update((prev) => ({...prev, studyChecklist: tasks}))}
                onAddStamp={addPassportStamp}
                onAddStudyLog={addStudyLog}
                onPurchaseShopItem={purchaseShopItem}
                onOpenStory={setStoryCard}
                unlockedStickers={unlockedStickers}
                onAddPassportSticker={addPassportSticker}
                onUpdatePassportStickerTransform={updatePassportStickerTransform}
                onRemovePassportSticker={removePassportSticker}
                onAddStudyCounter={addStudyCounter}
                onUpdateStudyCounter={updateStudyCounter}
                onDeleteStudyCounter={deleteStudyCounter}
                onSetPassportCoverColor={setPassportCoverColor}
                onSetFlipClockCalm={setFlipClockCalm}
                sharedTimer={studyTimer}
                onSyncTimerState={syncFromStudyCorner}
              />
            )}

            {activeView === 'coacher' && (
              <CoacherView
                state={state}
                theme={theme}
                todayISO={todayISO}
                restMode={cycleInfo.isRestMode}
                onAppendMessage={appendCoachMessage}
                onAddMeals={addMeals}
                onReplaceMeals={replaceMealsForDate}
                onDeleteMeal={deleteMeal}
                onUpdateNutritionGoals={(dailyCalorieGoal, dailyProteinGoal) =>
                  update((prev) => ({...prev, dailyCalorieGoal, dailyProteinGoal}))
                }
                onAddCustomCoach={addCustomCoach}
                onUpdateCoachInstruction={updateCoachInstruction}
                onUpdateChecklist={(tasks) => update((prev) => ({...prev, studyChecklist: tasks}))}
                onAddNotebookLink={addNotebookLink}
                onDeleteNotebookLink={deleteNotebookLink}
                onAddNotebookSource={addNotebookSource}
                onUpdateNotebookSource={updateNotebookSource}
                onDeleteNotebookSource={deleteNotebookSource}
                onAddLinkedTool={addLinkedTool}
                onDeleteLinkedTool={deleteLinkedTool}
                onTranscribeAudio={transcribeAudio}
                onOpenStudyCorner={() => setActiveView('study')}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
      </div>

      {/* Context-Aware Voice Bar (Full width on Habits & Journal, compact floating mic elsewhere; Home has inline bar) */}
      {activeView !== 'today' && (
        <VoiceBar
          state={state}
          theme={theme}
          compact={activeView !== 'habits' && activeView !== 'journal'}
          sidebarCollapsed={desktopSidebarCollapsed}
          onTranscribeAudio={transcribeAudio}
          onProcessInput={processVoiceOrText}
          onSaveJournalDirect={(text, source) => {
            const moodKey: MoodKey = state.moodByDate[todayISO] ?? 'calm';
            const moodMeta = MOOD_META[moodKey] ?? MOOD_META.calm;
            addJournalEntry({
              date: todayISO,
              text,
              mood: moodKey,
              moodEmoji: moodMeta.emoji,
              source,
            });
          }}
        />
      )}

      {/* Floating Corner Mini Study Timer visible on any tab while active */}
      <FloatingStudyTimer
        timer={studyTimer}
        theme={theme}
        isAr={isAr}
        hidden={activeView === 'study'}
        sidebarCollapsed={desktopSidebarCollapsed}
        onToggleRun={toggleStudyTimer}
        onOpenStudy={() => setActiveView('study')}
        onDismiss={dismissMiniTimer}
      />

      {/* Permanent Fixed Right-Edge Vertical Sidebar (w-56/w-16 desktop & tablet, slim w-14 rail mobile) */}
      <NavigationSidebar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleNightMode={() => update((prev) => ({...prev, nightMode: !prev.nightMode}))}
        nightMode={Boolean(state.nightMode)}
        desktopCollapsed={desktopSidebarCollapsed}
        onToggleDesktopCollapse={() => setDesktopSidebarCollapsed((v) => !v)}
        mobileExpanded={mobileSidebarExpanded}
        onToggleMobileExpand={setMobileSidebarExpanded}
        navItems={navItems}
        progressItems={progressItems}
        theme={theme}
        isAr={isAr}
        chapterTitle={state.chapterTitle}
        settingsLabel={isAr ? 'الإعدادات' : 'Settings'}
      />

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="fixed top-20 start-1/2 -translate-x-1/2 z-50 rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-medium text-white shadow-lg">
          {c.offlineBanner}
        </div>
      )}

      {/* Theme Worlds, Wallpapers, Profile/Gender, Reminders, Install & Sync Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        theme={theme}
        onSelectTheme={handleSelectTheme}
        onSetCustomThemeColor={(customThemeColor) =>
          update((prev) => ({...prev, customThemeColor}))
        }
        onSelectWallpaper={(wallpaperId) => update((prev) => ({...prev, wallpaperId}))}
        onUploadWallpaper={handleUploadWallpaper}
        onSetLanguageTone={(language, tone) =>
          update((prev) => ({
            ...prev,
            language,
            arabicTone: tone ?? prev.arabicTone,
          }))
        }
        onSetArabicFont={setArabicFont}
        onSetWeekStartDay={setWeekStartDay}
        onSetChapterTitle={(chapterTitle) =>
          update((prev) => ({...prev, chapterTitle}))
        }
        onSetGender={(gender) => update((prev) => ({...prev, gender, profileSet: true}))}
        onToggleCycle={() => toggleModule('cycleTracker')}
        onToggleModule={toggleModule}
        onToggleReminder={(id) =>
          update((prev) => ({
            ...prev,
            reminders: prev.reminders.map((r) => (r.id === id ? {...r, enabled: !r.enabled} : r)),
          }))
        }
        onUpdateReminderTime={(id, time) =>
          update((prev) => ({
            ...prev,
            reminders: prev.reminders.map((r) => (r.id === id ? {...r, time} : r)),
          }))
        }
        onSetUserName={(userName) => update((prev) => ({...prev, userName, profileSet: true}))}
        onSetProfession={setProfession}
        onSetProfessions={setProfessions}
        onSetUserDream={setUserDream}
        onDisableJournalLock={() =>
          setJournalLock({
            enabled: false,
            pinHash: undefined,
            securityQuestion: undefined,
            securityAnswerHash: undefined,
          })
        }
        onExport={exportBackup}
        onImport={importBackup}
        onExportSyncCode={exportSyncCode}
        onImportSyncCode={importSyncCode}
        onRerunSetup={rerunOnboarding}
        onResetWorkspace={resetWorkspace}
        onOpenAIImport={() => setAiImportOpen(true)}
        onOpenInstallGuide={() => setInstallGuideOpen(true)}
        onOpenFeedback={() => setFeedbackOpen(true)}
        openAISettingsSignal={openAISettingsSignal}
      />

      {/* First-Time User 4-Step Onboarding Wizard */}
      <OnboardingWizard
        open={!state.onboarded}
        initialName={state.userName}
        initialChapterTitle={state.chapterTitle}
        initialArabicTone={state.arabicTone}
        initialArabicFont={state.arabicFont}
        initialGender={state.gender}
        initialThemeId={state.themeId}
        initialWallpaperId={state.wallpaperId}
        initialStarterHabits={state.enabledStarterHabits}
        initialModules={state.enabledModules}
        initialCoreValue={state.compass.coreValue}
        language={state.language}
        onSetLanguageTone={(language, tone) =>
          update((prev) => ({
            ...prev,
            language,
            arabicTone: tone ?? prev.arabicTone,
          }))
        }
        onSetArabicFont={setArabicFont}
        onPreviewTheme={(themeId, wallpaperId) =>
          update((prev) => ({...prev, themeId, wallpaperId}))
        }
        onComplete={handleCompleteOnboarding}
        onOpenAIImport={() => setAiImportOpen(true)}
      />

      {/* Friendly Post-Onboarding Gemini API Key Welcome Prompt */}
      <ModalPortal open={postOnboardingAiPromptOpen}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setPostOnboardingAiPromptOpen(false)}
        >
          <motion.div
            initial={{scale: 0.94, y: 16, opacity: 0}}
            animate={{scale: 1, y: 0, opacity: 1}}
            exit={{scale: 0.95, y: 10, opacity: 0}}
            transition={{type: 'spring', stiffness: 320, damping: 28}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-5 text-center`}
            style={{border: `2px solid ${theme.primary}45`}}
          >
            <div
              className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`,
                color: theme.isDark || state.nightMode ? '#FFFFFF' : theme.primary,
                border: `1.5px solid rgba(${theme.primaryRgb}, 0.35)`,
              }}
            >
              <KeyRound className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3
                className="font-display text-xl font-bold leading-snug"
                style={{color: theme.isDark || state.nightMode ? '#FFFFFF' : '#0F172A'}}
              >
                {state.language === 'ar' ? 'خطوة اختيارية أخيرة ✨' : 'One Optional Quick Step ✨'}
              </h3>
              <p
                className="text-sm leading-relaxed"
                style={{color: theme.isDark || state.nightMode ? '#E2E8F0' : '#334155'}}
              >
                {state.language === 'ar'
                  ? 'عشان تشغّل المايك الذكي والمدربين ✨، ضيف مفتاح Gemini المجاني من الإعدادات ⚙️ (أو تقدر تبدأ تستخدم العادات والجورنال فوراً بدون مفتاح)'
                  : 'To unlock the smart mic and AI coaches ✨, add your free Gemini key in Settings ⚙️ (or jump right into your habits and journal immediately without a key).'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPostOnboardingAiPromptOpen(false);
                  setSettingsOpen(true);
                  setOpenAISettingsSignal((n) => n + 1);
                }}
                className="w-full min-h-[46px] px-4 rounded-2xl text-sm font-bold theme-btn-primary cursor-pointer transition-transform active:scale-[0.98]"
              >
                {state.language === 'ar' ? 'إضافة المفتاح دلوقتي 🔑' : 'Add Key Now 🔑'}
              </button>
              <button
                type="button"
                onClick={() => setPostOnboardingAiPromptOpen(false)}
                className="w-full min-h-[42px] px-4 rounded-2xl text-xs font-bold cursor-pointer transition-colors"
                style={{
                  backgroundColor: theme.isDark || state.nightMode ? 'rgba(255,255,255,0.10)' : 'var(--theme-soft)',
                  color: theme.isDark || state.nightMode ? '#E2E8F0' : '#334155',
                  border: `1px solid ${theme.isDark || state.nightMode ? 'rgba(255,255,255,0.18)' : 'var(--theme-hairline)'}`,
                }}
              >
                {state.language === 'ar' ? 'تخطي وابدأ دلوقتي' : 'Skip & Start Now'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      </ModalPortal>

      {/* Import Goals & Profile from ChatGPT / External AI Modal */}
      <ImportFromAIModal
        open={aiImportOpen}
        onClose={() => setAiImportOpen(false)}
        language={state.language}
        gender={state.gender}
        theme={theme}
        onImport={importFromExternalAI}
      />

      {/* Shareable 9:16 Aesthetic Story Card Modal */}
      <StoryCardModal
        open={Boolean(storyCard)}
        onClose={() => setStoryCard(null)}
        card={storyCard}
        theme={theme}
        wallpaper={wallpaper}
        customWallpaperDataUrl={isCustomWallpaper ? state.customWallpaperDataUrl : undefined}
        language={state.language}
        userName={state.userName}
        unlockedStickers={unlockedStickers}
      />

      {/* iOS / Android Install App Helper Guide Modal */}
      <InstallGuideModal
        open={installGuideOpen}
        onClose={() => setInstallGuideOpen(false)}
        theme={theme}
        language={state.language}
      />

      {/* Suggestion & Feedback Box Modal */}
      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        theme={theme}
        language={state.language}
        userName={state.userName}
        chapterTitle={state.chapterTitle}
      />

      {/* Joyful Tier-Up, Secret Easter Egg & Monthly Milestone Celebration */}
      <LevelUpCelebration
        event={celebration}
        language={state.language}
        theme={theme}
        onDismiss={() => setCelebration(null)}
      />
    </div>
  );
}

import {useCallback, useEffect, useState} from 'react';
import type {
  AgendaEvent,
  AppState,
  ArabicFontId,
  ArabicTone,
  BadHabit,
  BucketCategory,
  BucketListItem,
  CoachMessage,
  CoachNotebook,
  CustomHabit,
  CustomStickerItem,
  DailyHabits,
  EnabledModules,
  Gender,
  GoalPlanHabit,
  HabitFruit,
  HabitTrial,
  HomeWidgetPrefs,
  JournalCoverConfig,
  JournalEntry,
  JournalPaperStyle,
  JournalPhoto,
  LinkedTool,
  MealEntry,
  Milestone,
  MiniChallenge,
  MonthlyPlannerBox,
  MonthlyReport,
  MoodKey,
  NotebookLink,
  NotebookSource,
  PassportCoverColor,
  PassportStamp,
  PersonalCompass,
  PlacedSticker,
  PodcastRecommendation,
  ProfessionType,
  SmartInsightReport,
  SquadChallenge,
  SquadMember,
  WeekStartDay,
  WeeklyPlannerNote,
  SquadMetric,
  StarterHabitKey,
  StrengthCard,
  StudyCounter,
  StudyLogEntry,
  SupplementItem,
  ThemeId,
  TimeCapsule,
  UserGoal,
  VacationPeriod,
  WellbeingBattery,
  WellbeingCellKey,
} from '../types';
import {generateDreamEmojis} from '../utils/dreamEmojis';

const STORAGE_KEY = 'chapter2027_app_state_v2';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentWeekKey(baseISO = getTodayISO()): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  const diff = dt.getDate() - day;
  const weekStart = new Date(dt.setDate(diff));
  const wy = weekStart.getFullYear();
  const wm = String(weekStart.getMonth() + 1).padStart(2, '0');
  const wd = String(weekStart.getDate()).padStart(2, '0');
  return `${wy}-${wm}-${wd}`;
}

export function addDaysISO(baseISO: string, delta: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  const start = new Date(fy, fm - 1, fd).getTime();
  const end = new Date(ty, tm - 1, td).getTime();
  return Math.max(0, Math.floor((end - start) / 86400000));
}

export function getDayOfWeekFromISO(dateISO: string): number {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function isEventScheduledOnDate(ev: AgendaEvent, dateISO: string): boolean {
  if (ev.isRecurring && Array.isArray(ev.daysOfWeek) && ev.daysOfWeek.length > 0) {
    return ev.daysOfWeek.includes(getDayOfWeekFromISO(dateISO));
  }
  return ev.date === dateISO;
}

export function isEventCompletedOnDate(ev: AgendaEvent, dateISO: string): boolean {
  if (ev.isRecurring) {
    return Array.isArray(ev.completedDates) && ev.completedDates.includes(dateISO);
  }
  return ev.completed;
}

export interface ExternalAIImportPayload {
  goals?: Array<{
    title?: string;
    encouragement?: string;
    suggestedHabits?: Array<{
      nameAr?: string;
      nameEn?: string;
      name?: string;
      emoji?: string;
      target?: number;
      unitAr?: string;
      unitEn?: string;
      unit?: string;
      frequency?: 'daily' | 'weekly';
      progressStyle?: 'ring' | 'fill' | 'glow';
    }>;
  }>;
  habits?: Array<{
    nameAr?: string;
    nameEn?: string;
    name?: string;
    emoji?: string;
    target?: number;
    unitAr?: string;
    unitEn?: string;
    unit?: string;
    frequency?: 'daily' | 'weekly';
    progressStyle?: 'ring' | 'fill' | 'glow';
  }>;
  strengths?: Array<{
    strength?: string;
    name?: string;
    emoji?: string;
    evidence?: string;
  }>;
  compass?: Partial<PersonalCompass>;
}

export function emptyDailyHabits(): DailyHabits {
  return {water: 0, quranPages: 0, supplements: [], steps: 0, custom: {}};
}

export function defaultWellbeingBattery(): WellbeingBattery {
  return {physical: 3, mental: 3, emotional: 3, social: 3, values: 3, digital: 3};
}

export const DEFAULT_ENABLED_MODULES: EnabledModules = {
  wellbeingBattery: false,
  supplements: true,
  badHabits: true,
  strengthsAndCompass: false,
  strengthsMuseum: false,
  personalCompass: false,
  cycleTracker: false,
  moodAndSafeSentence: true,
  smartInsights: true,
  timeCapsules: true,
  tryNewChallenges: true,
};

function buildDefaultCoaches(): CoachNotebook[] {
  return [
    {
      id: 'coach-study',
      type: 'study',
      nameAr: 'مدرب الدراسة',
      nameEn: 'Study Trainer',
      subtitleAr: 'ركن المذاكرة البصري، ملخصات NotebookLM، واختبارات سريعة',
      subtitleEn: 'Visual Study Corner, NotebookLM notes & quizzes',
      emoji: '📚',
      linkedTools: [
        {id: 'lt-nlm', name: 'NotebookLM', url: 'https://notebooklm.google.com', emoji: '📓'},
        {id: 'lt-drive', name: 'Google Drive', url: 'https://drive.google.com', emoji: '📁'},
        {id: 'lt-forest', name: 'Forest', url: 'https://www.forestapp.cc', emoji: '🌲'},
      ],
      messages: [
        {
          id: 'cm-1',
          role: 'assistant',
          content:
            'أهلاً في ركن المذاكرة! اكتب الموضوع اللي عايز نبسطه النهاردة، أو استورد ملخص من NotebookLM وأنا أعملك عليه كويز ✨',
          timestamp: new Date().toISOString(),
        },
      ],
    },
    {
      id: 'coach-nutrition',
      type: 'nutrition',
      nameAr: 'مدرب السعرات',
      nameEn: 'Nutrition Trainer',
      subtitleAr: 'مزامنة تطبيقات السعرات وتسجيل الوجبات بالصوت أو الصورة',
      subtitleEn: 'Sync calorie apps, screenshots & voice meal logs',
      emoji: '🥗',
      linkedTools: [
        {id: 'lt-mfp', name: 'MyFitnessPal', url: 'https://www.myfitnesspal.com', emoji: '🔥'},
        {id: 'lt-yazio', name: 'Yazio', url: 'https://www.yazio.com', emoji: '🥑'},
        {id: 'lt-loseit', name: 'Lose It!', url: 'https://www.loseit.com', emoji: '⚖️'},
      ],
      messages: [
        {
          id: 'cm-2',
          role: 'assistant',
          content:
            'مساء الفل! احكيلي وجباتك النهاردة، أو اعمل مزامنة سريعة زي: "MyFitnessPal total: 1400 kcal, 90g protein" أو ارفع سكرين شوت.',
          timestamp: new Date().toISOString(),
        },
      ],
    },
    {
      id: 'coach-language',
      type: 'language',
      nameAr: 'مدرب اللغات',
      nameEn: 'Language Trainer',
      subtitleAr: 'محادثات ممتعة، تصحيح قواعد، ومفردات جديدة',
      subtitleEn: 'Conversation practice, grammar fixes & new vocab',
      emoji: '🗣️',
      linkedTools: [
        {id: 'lt-duo', name: 'Duolingo', url: 'https://www.duolingo.com', emoji: '🦉'},
        {id: 'lt-lilo', name: 'Lilo', url: 'https://www.google.com/search?q=Lilo+language+app', emoji: '💬'},
      ],
      messages: [
        {
          id: 'cm-3',
          role: 'assistant',
          content:
            "Hey! Ready to practice? Write or speak a sentence about your day in English (or any language) and I'll reply, polish your grammar, and share a fun new phrase.",
          timestamp: new Date().toISOString(),
        },
      ],
    },
  ];
}

function buildCleanState(): AppState {
  const today = getTodayISO();

  return {
    language: 'ar',
    arabicTone: 'eg',
    chapterTitle: '2027: A New Chapter',
    nightMode: false,
    gender: 'female',
    profileSet: false,
    themeId: 'splash-blue',
    wallpaperId: 'splash-ocean-photo',
    userName: '',
    streakCount: 0,
    streakFreezesLeft: 3,
    frozenDates: [],
    frozenHabitsByDate: {},
    lowEnergyDates: [],
    vacationPeriods: [],
    freezeExcuses: [],
    enabledStarterHabits: ['water', 'quran', 'steps'],
    enabledModules: {...DEFAULT_ENABLED_MODULES},
    dailyHabits: {},
    customHabits: [],
    supplementsList: [],
    goals: [],
    journalEntries: [],
    moodByDate: {},
    wellbeingByDate: {},
    compass: {
      coreValue: '',
      strengthUsed: '',
      interestToExplore: '',
      skillToLearn: '',
      tinyHabit7d: '',
    },
    strengthCards: [],
    habitFruits: [],
    badHabits: [],
    timeCapsules: [],
    activeChallenges: [],
    customJarChallenges: [],
    completedExperiences: [],
    habitTrials: [],
    bucketList: [],
    podcastRecommendations: [],
    agendaEvents: [],
    studyLogs: [],
    studyChecklist: [],
    passportStamps: [],
    meals: [],
    dailyCalorieGoal: 1850,
    dailyProteinGoal: 100,
    notebookLinks: [],
    notebookSources: [],
    cycle: {
      enabled: false,
      cycleStartDate: today,
      cycleLength: 28,
      periodLength: 5,
      symptoms: {},
      energyLevel: {},
      manualRestMode: false,
    },
    monthlyReports: {},
    coaches: buildDefaultCoaches(),
    reminders: [
      {
        id: 'rem-water',
        titleArMale: 'اشرب يا صبارة 🌵💧',
        titleArFemale: 'اشربي يا صبارة 🌵💧',
        titleEn: 'Drink up, cactus 🌵💧',
        bodyArMale: 'جسمك بيقولك شكراً لو شربت كوباية مية دلوقتي!',
        bodyArFemale: 'جسمكِ بيقولكِ شكراً لو شربتِ كوباية مية دلوقتي!',
        bodyEn: 'Your body says thanks for a fresh glass of water right now!',
        time: '13:00',
        enabled: true,
        emoji: '💧',
      },
      {
        id: 'rem-study',
        titleArMale: 'هتراكم زي كل سنة؟ قوم ذاكر يلا 📚⚡',
        titleArFemale: 'هتراكمي زي كل سنة؟ قومي ذاكري يلا 📚⚡',
        titleEn: 'No cramming this year — study sprint! 📚⚡',
        bodyArMale: '25 دقيقة طيران لليابان وختم جديد في باسبورك مستنيك.',
        bodyArFemale: '25 دقيقة طيران لليابان وختم جديد في باسبوركِ مستنيكِ.',
        bodyEn: 'A 25-minute flight to Japan and a new passport stamp await.',
        time: '17:00',
        enabled: true,
        emoji: '📚',
      },
      {
        id: 'rem-journal',
        titleArMale: 'قول اللي في بالك قبل النوم 🌙',
        titleArFemale: 'قولي اللي في بالك قبل النوم 🌙',
        titleEn: 'Evening voice check-in 🌙',
        bodyArMale: 'احكيلي يومك مشي إزاي في 10 ثواني بالمايك.',
        bodyArFemale: 'احكيلي يومك مشي إزاي في 10 ثواني بالمايك.',
        bodyEn: 'Tell me how your day felt in a quick 10-second voice note.',
        time: '21:30',
        enabled: true,
        emoji: '🌙',
      },
    ],
    milestones: [],
    onboarded: false,
    welcomeTipDismissed: false,
    sparks: 25,
    totalSparksEarned: 25,
    unlockedShopIds: [],
    activeStrengthFrame: 'gold',
    visitedCountries: [],
    totalFocusMiles: 0,
    chapterStartDate: today,
    arabicFont: 'readex',
    calendarStickers: {},
    passportStickers: [],
    claimedBadgeTiers: {},
    unlockedSecrets: [],
    seenUnlocks: [],
    journalCover: {
      foilStyle: 'gold',
      showElasticBand: true,
      stickers: [],
      photos: [],
    },
    journalLock: {enabled: false},
    habitColors: {
      water: '#0EA5E9',
      quran: '#10B981',
      steps: '#F59E0B',
      supplements: '#8B5CF6',
    },
    customStickers: [],
    pinnedHabits: [],
    squadChallenges: [],
    studyCounters: [
      {
        id: 'sc-year',
        label: 'من بداية السنة',
        startDate: `${new Date().getFullYear()}-01-01`,
      },
      {
        id: 'sc-all',
        label: 'إجمالي الكل',
        startDate: '2020-01-01',
      },
    ],
    userDream: '',
    dreamEmojis: [],
  };
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('basma_app_state_v1');
    if (!raw) return buildCleanState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = buildCleanState();
    return {
      ...base,
      ...parsed,
      gender: parsed.gender || base.gender,
      onboarded: typeof parsed.onboarded === 'boolean' ? parsed.onboarded : true,
      welcomeTipDismissed: Boolean(parsed.welcomeTipDismissed),
      enabledStarterHabits: Array.isArray(parsed.enabledStarterHabits)
        ? parsed.enabledStarterHabits
        : base.enabledStarterHabits,
      enabledModules: {
        ...DEFAULT_ENABLED_MODULES,
        ...(parsed.enabledModules && typeof parsed.enabledModules === 'object'
          ? parsed.enabledModules
          : {}),
        cycleTracker:
          parsed.enabledModules && typeof parsed.enabledModules.cycleTracker === 'boolean'
            ? parsed.enabledModules.cycleTracker
            : Boolean(parsed.cycle?.enabled),
      },
      dailyProteinGoal: parsed.dailyProteinGoal || base.dailyProteinGoal,
      wellbeingByDate:
        parsed.wellbeingByDate && typeof parsed.wellbeingByDate === 'object'
          ? parsed.wellbeingByDate
          : {},
      compass:
        parsed.compass && typeof parsed.compass === 'object'
          ? {...base.compass, ...parsed.compass}
          : base.compass,
      strengthCards: Array.isArray(parsed.strengthCards) ? parsed.strengthCards : [],
      habitFruits: Array.isArray(parsed.habitFruits) ? parsed.habitFruits : [],
      badHabits: Array.isArray(parsed.badHabits) ? parsed.badHabits : [],
      timeCapsules: Array.isArray(parsed.timeCapsules) ? parsed.timeCapsules : [],
      arabicTone: parsed.arabicTone === 'msa' ? 'msa' : 'eg',
      chapterTitle:
        typeof parsed.chapterTitle === 'string' && parsed.chapterTitle.trim()
          ? parsed.chapterTitle.trim()
          : base.chapterTitle,
      nightMode: Boolean(parsed.nightMode),
      activeChallenges: Array.isArray(parsed.activeChallenges) ? parsed.activeChallenges : [],
      customJarChallenges: Array.isArray(parsed.customJarChallenges) ? parsed.customJarChallenges : [],
      completedExperiences: Array.isArray(parsed.completedExperiences) ? parsed.completedExperiences : [],
      habitTrials: Array.isArray(parsed.habitTrials) ? parsed.habitTrials : [],
      bucketList: Array.isArray(parsed.bucketList) ? parsed.bucketList : [],
      squadChallenges: Array.isArray(parsed.squadChallenges) ? parsed.squadChallenges : [],
      podcastRecommendations: Array.isArray(parsed.podcastRecommendations)
        ? parsed.podcastRecommendations
        : [],
      lowEnergyDates: Array.isArray(parsed.lowEnergyDates) ? parsed.lowEnergyDates : [],
      vacationPeriods: Array.isArray(parsed.vacationPeriods) ? parsed.vacationPeriods : [],
      notebookLinks: Array.isArray(parsed.notebookLinks) ? parsed.notebookLinks : [],
      notebookSources: Array.isArray(parsed.notebookSources) ? parsed.notebookSources : [],
      supplementsList: Array.isArray(parsed.supplementsList) ? parsed.supplementsList : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      coaches: Array.isArray(parsed.coaches)
        ? parsed.coaches.map((c) => {
            const match = base.coaches.find((sc) => sc.id === c.id);
            const renamedAr =
              c.id === 'coach-study' && c.nameAr === 'كوتش الدراسة'
                ? 'مدرب الدراسة'
                : c.id === 'coach-nutrition' && c.nameAr === 'كوتش السعرات'
                  ? 'مدرب السعرات'
                  : c.id === 'coach-language' && c.nameAr === 'كوتش اللغات'
                    ? 'مدرب اللغات'
                    : c.nameAr;
            const renamedEn =
              c.id === 'coach-study' && c.nameEn === 'Study Coach'
                ? 'Study Trainer'
                : c.id === 'coach-nutrition' && c.nameEn === 'Nutrition Coach'
                  ? 'Nutrition Trainer'
                  : c.id === 'coach-language' && c.nameEn === 'Language Coach'
                    ? 'Language Trainer'
                    : c.nameEn;
            return {
              ...c,
              nameAr: renamedAr,
              nameEn: renamedEn,
              linkedTools: Array.isArray(c.linkedTools) ? c.linkedTools : match?.linkedTools || [],
            };
          })
        : base.coaches,
      reminders:
        Array.isArray(parsed.reminders) && parsed.reminders.every((r) => 'titleArFemale' in r)
          ? parsed.reminders
          : base.reminders,
      cycle: {...base.cycle, ...(parsed.cycle || {})},
      sparks: typeof parsed.sparks === 'number' && Number.isFinite(parsed.sparks) ? Math.max(0, parsed.sparks) : base.sparks,
      totalSparksEarned:
        typeof parsed.totalSparksEarned === 'number' && Number.isFinite(parsed.totalSparksEarned)
          ? Math.max(0, parsed.totalSparksEarned)
          : base.totalSparksEarned,
      unlockedShopIds: Array.isArray(parsed.unlockedShopIds) ? parsed.unlockedShopIds : [],
      activeStrengthFrame: typeof parsed.activeStrengthFrame === 'string' ? parsed.activeStrengthFrame : 'gold',
      activeJournalSticker: typeof parsed.activeJournalSticker === 'string' ? parsed.activeJournalSticker : undefined,
      visitedCountries: Array.isArray(parsed.visitedCountries) ? parsed.visitedCountries : [],
      totalFocusMiles:
        typeof parsed.totalFocusMiles === 'number' && Number.isFinite(parsed.totalFocusMiles)
          ? Math.max(0, parsed.totalFocusMiles)
          : 0,
      chapterStartDate:
        typeof parsed.chapterStartDate === 'string' && parsed.chapterStartDate.trim()
          ? parsed.chapterStartDate
          : base.chapterStartDate,
      arabicFont:
        parsed.arabicFont === 'alexandria' ||
        parsed.arabicFont === 'amiri' ||
        parsed.arabicFont === 'readex' ||
        parsed.arabicFont === 'cairo' ||
        parsed.arabicFont === 'marhey'
          ? parsed.arabicFont
          : 'readex',
      calendarStickers:
        parsed.calendarStickers && typeof parsed.calendarStickers === 'object'
          ? parsed.calendarStickers
          : {},
      passportStickers: Array.isArray(parsed.passportStickers) ? parsed.passportStickers : [],
      claimedBadgeTiers:
        parsed.claimedBadgeTiers && typeof parsed.claimedBadgeTiers === 'object' ? parsed.claimedBadgeTiers : {},
      unlockedSecrets: Array.isArray(parsed.unlockedSecrets) ? parsed.unlockedSecrets : [],
      seenUnlocks: Array.isArray(parsed.seenUnlocks) ? parsed.seenUnlocks : [],
      frozenHabitsByDate:
        parsed.frozenHabitsByDate && typeof parsed.frozenHabitsByDate === 'object'
          ? parsed.frozenHabitsByDate
          : {},
      journalCover:
        parsed.journalCover && typeof parsed.journalCover === 'object'
          ? {
              foilStyle: parsed.journalCover.foilStyle === 'silver' ? 'silver' : 'gold',
              showElasticBand:
                typeof parsed.journalCover.showElasticBand === 'boolean'
                  ? parsed.journalCover.showElasticBand
                  : true,
              stickers: Array.isArray(parsed.journalCover.stickers) ? parsed.journalCover.stickers : [],
              photos: Array.isArray(parsed.journalCover.photos) ? parsed.journalCover.photos : [],
            }
          : base.journalCover,
      journalLock:
        parsed.journalLock && typeof parsed.journalLock === 'object'
          ? {
              enabled: Boolean(parsed.journalLock.enabled && parsed.journalLock.pinHash),
              pinHash:
                typeof parsed.journalLock.pinHash === 'string'
                  ? parsed.journalLock.pinHash
                  : undefined,
              securityQuestion:
                typeof parsed.journalLock.securityQuestion === 'string'
                  ? parsed.journalLock.securityQuestion
                  : undefined,
              securityAnswerHash:
                typeof parsed.journalLock.securityAnswerHash === 'string'
                  ? parsed.journalLock.securityAnswerHash
                  : undefined,
            }
          : {enabled: false},
      habitColors:
        parsed.habitColors && typeof parsed.habitColors === 'object'
          ? {...base.habitColors, ...parsed.habitColors}
          : base.habitColors,
      customStickers: Array.isArray(parsed.customStickers) ? parsed.customStickers : [],
      pinnedHabits: Array.isArray(parsed.pinnedHabits) ? parsed.pinnedHabits.slice(0, 5) : [],
      studyCounters:
        Array.isArray(parsed.studyCounters) && parsed.studyCounters.length > 0
          ? parsed.studyCounters
          : base.studyCounters,
      themeId:
        (parsed.themeId as string) === 'pastel-blue'
          ? 'sky-pastel'
          : parsed.themeId || base.themeId,
      profession: parsed.profession,
      professions: Array.isArray(parsed.professions)
        ? parsed.professions
        : parsed.profession
          ? [parsed.profession]
          : [],
      userDream: typeof parsed.userDream === 'string' ? parsed.userDream : '',
      dreamEmojis: Array.isArray(parsed.dreamEmojis) ? parsed.dreamEmojis : [],
      passportCoverColor:
        parsed.passportCoverColor === 'burgundy' || parsed.passportCoverColor === 'olive'
          ? parsed.passportCoverColor
          : 'navy',
      flipClockCalm: Boolean(parsed.flipClockCalm),
      weekStartDay:
        parsed.weekStartDay === 0 || parsed.weekStartDay === 1 || parsed.weekStartDay === 6
          ? parsed.weekStartDay
          : 6,
      weeklyPlannerNotes:
        parsed.weeklyPlannerNotes && typeof parsed.weeklyPlannerNotes === 'object'
          ? parsed.weeklyPlannerNotes
          : {},
      monthlyPlannerBoxes:
        parsed.monthlyPlannerBoxes && typeof parsed.monthlyPlannerBoxes === 'object'
          ? parsed.monthlyPlannerBoxes
          : {},
      homeWidgets: {
        quickHabits: parsed.homeWidgets?.quickHabits !== false,
        nextEvent: parsed.homeWidgets?.nextEvent !== false,
        miniTimer: parsed.homeWidgets?.miniTimer !== false,
      },
    };
  } catch {
    return buildCleanState();
  }
}

export function getScheduledRestForDate(
  state: AppState,
  dateISO: string
): VacationPeriod | undefined {
  return (state.vacationPeriods || []).find(
    (vp) => dateISO >= vp.startDate && dateISO <= vp.endDate
  );
}

export function getCycleInfo(state: AppState, dateISO: string) {
  const [sy, sm, sd] = state.cycle.cycleStartDate.split('-').map(Number);
  const [dy, dm, dd] = dateISO.split('-').map(Number);
  const start = new Date(sy, sm - 1, sd).getTime();
  const target = new Date(dy, dm - 1, dd).getTime();
  const diffDays = Math.floor((target - start) / 86400000);
  const len = Math.max(21, state.cycle.cycleLength || 28);
  const cycleDay = (((diffDays % len) + len) % len) + 1;
  const isPeriodDay = cycleDay <= (state.cycle.periodLength || 5);
  const cycleActive = state.enabledModules.cycleTracker && state.cycle.enabled;
  const isRestSuggested =
    cycleActive && (isPeriodDay || (state.cycle.energyLevel[dateISO] ?? 4) <= 2);
  const scheduledRest = getScheduledRestForDate(state, dateISO);
  const isScheduledRest = Boolean(scheduledRest);
  const isLowEnergyManual =
    state.lowEnergyDates.includes(dateISO) || (cycleActive && state.cycle.manualRestMode);
  const isRestMode = isLowEnergyManual || isRestSuggested || isScheduledRest;
  return {
    cycleDay,
    isPeriodDay,
    isRestSuggested,
    isLowEnergyManual,
    isScheduledRest,
    scheduledRest,
    isRestMode,
  };
}

export interface OnboardingPayload {
  userName: string;
  chapterTitle?: string;
  arabicTone?: ArabicTone;
  gender: Gender;
  themeId: ThemeId;
  wallpaperId: string;
  enabledStarterHabits: StarterHabitKey[];
  enabledModules: EnabledModules;
  customHabits: Omit<CustomHabit, 'id'>[];
  supplements: Omit<SupplementItem, 'id'>[];
  coreValue: string;
  firstGoal: string;
  profession?: ProfessionType;
  professions?: ProfessionType[];
  userDream?: string;
  dreamEmojis?: string[];
  weekStartDay?: WeekStartDay;
  scheduleEvents?: Array<{
    title: string;
    time: string;
    category: AgendaEvent['category'];
    daysOfWeek: number[];
  }>;
}

export function useAppStore() {
  const [state, setState] = useState<AppState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  const update = useCallback((fn: (prev: AppState) => AppState) => {
    setState((prev) => fn(prev));
  }, []);

  const completeOnboarding = useCallback((payload: OnboardingPayload) => {
    const today = getTodayISO();
    const stampedHabits: CustomHabit[] = payload.customHabits.map((h, i) => ({
      ...h,
      id: `ch-ob-${Date.now()}-${i}`,
    }));
    const stampedSupps: SupplementItem[] = payload.supplements.map((s, i) => ({
      ...s,
      id: `sup-ob-${Date.now()}-${i}`,
    }));

    setState((prev) => {
      const nextMilestones = payload.firstGoal.trim()
        ? [
            {
              id: `ms-ob-${Date.now()}`,
              titleAr: payload.firstGoal.trim(),
              titleEn: payload.firstGoal.trim(),
              date: today,
              emoji: '🎯',
              done: false,
            },
            ...prev.milestones,
          ]
        : prev.milestones;

      const resolvedDream = payload.userDream?.trim() || prev.userDream || '';
      const resolvedDreamEmojis =
        payload.dreamEmojis && payload.dreamEmojis.length > 0
          ? payload.dreamEmojis
          : resolvedDream
            ? generateDreamEmojis(resolvedDream)
            : prev.dreamEmojis || [];

      const recurringAgenda: AgendaEvent[] = [];
      if (Array.isArray(payload.scheduleEvents) && payload.scheduleEvents.length > 0) {
        payload.scheduleEvents.forEach((slot, sIdx) => {
          if (!slot.title.trim() || !Array.isArray(slot.daysOfWeek) || slot.daysOfWeek.length === 0) return;
          recurringAgenda.push({
            id: `ag-ob-${Date.now()}-${sIdx}`,
            date: today,
            time: slot.time || '09:00',
            title: slot.title.trim(),
            category: slot.category || 'study',
            completed: false,
            isRecurring: true,
            daysOfWeek: slot.daysOfWeek,
            completedDates: [],
          });
        });
      }

      return {
        ...prev,
        userName: payload.userName.trim(),
        chapterTitle: payload.chapterTitle?.trim() || prev.chapterTitle || '2027: A New Chapter',
        arabicTone: payload.arabicTone || prev.arabicTone,
        gender: payload.gender,
        profileSet: true,
        onboarded: true,
        themeId: payload.themeId,
        wallpaperId: payload.wallpaperId,
        enabledStarterHabits: payload.enabledStarterHabits,
        enabledModules: payload.enabledModules,
        profession:
          payload.professions && payload.professions.length > 0
            ? payload.professions[0]
            : payload.profession ?? prev.profession,
        professions:
          payload.professions !== undefined
            ? payload.professions
            : payload.profession
              ? [payload.profession]
              : prev.professions || [],
        userDream: resolvedDream,
        dreamEmojis: resolvedDreamEmojis,
        weekStartDay: payload.weekStartDay ?? prev.weekStartDay ?? 6,
        agendaEvents:
          recurringAgenda.length > 0
            ? [...recurringAgenda, ...prev.agendaEvents]
            : prev.agendaEvents,
        cycle: {
          ...prev.cycle,
          enabled: payload.enabledModules.cycleTracker,
        },
        customHabits: prev.profileSet ? [...prev.customHabits, ...stampedHabits] : stampedHabits,
        supplementsList: prev.profileSet ? [...prev.supplementsList, ...stampedSupps] : stampedSupps,
        compass: {
          ...prev.compass,
          coreValue: payload.coreValue.trim() || prev.compass.coreValue,
        },
        milestones: nextMilestones,
      };
    });
  }, []);

  const toggleModule = useCallback((key: keyof EnabledModules) => {
    setState((prev) => {
      const nextVal = !prev.enabledModules[key];
      return {
        ...prev,
        enabledModules: {...prev.enabledModules, [key]: nextVal},
        cycle: key === 'cycleTracker' ? {...prev.cycle, enabled: nextVal} : prev.cycle,
      };
    });
  }, []);

  const rerunOnboarding = useCallback(() => {
    setState((prev) => ({...prev, onboarded: false}));
  }, []);

  const resetWorkspace = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('basma_app_state_v1');
    } catch {
      // Ignore storage errors
    }
    setState(buildCleanState());
  }, []);

  const getHabitsForDate = useCallback(
    (dateISO: string): DailyHabits => state.dailyHabits[dateISO] ?? emptyDailyHabits(),
    [state.dailyHabits]
  );

  const updateHabits = useCallback((dateISO: string, patch: Partial<DailyHabits>) => {
    setState((prev) => {
      const current = prev.dailyHabits[dateISO] ?? emptyDailyHabits();
      return {
        ...prev,
        dailyHabits: {...prev.dailyHabits, [dateISO]: {...current, ...patch}},
      };
    });
  }, []);

  const incrementCustomHabit = useCallback((dateISO: string, habitId: string, max: number) => {
    setState((prev) => {
      const current = prev.dailyHabits[dateISO] ?? emptyDailyHabits();
      const prevVal = current.custom[habitId] ?? 0;
      const nextVal = prevVal >= max ? 0 : prevVal + 1;
      const gain = nextVal > prevVal ? (nextVal === max ? 8 : 3) : 0;
      return {
        ...prev,
        sparks: prev.sparks + gain,
        totalSparksEarned: prev.totalSparksEarned + gain,
        dailyHabits: {
          ...prev.dailyHabits,
          [dateISO]: {...current, custom: {...current.custom, [habitId]: nextVal}},
        },
      };
    });
  }, []);

  const addCustomHabit = useCallback((habit: Omit<CustomHabit, 'id'>) => {
    const id = `ch-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setState((prev) => ({
      ...prev,
      customHabits: [...prev.customHabits, {...habit, id}],
    }));
  }, []);

  const updateCustomHabit = useCallback((id: string, patch: Partial<Omit<CustomHabit, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      customHabits: prev.customHabits.map((h) => (h.id === id ? {...h, ...patch} : h)),
    }));
  }, []);

  const deleteCustomHabit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customHabits: prev.customHabits.filter((h) => h.id !== id),
    }));
  }, []);

  const addSupplement = useCallback((item: Omit<SupplementItem, 'id'>) => {
    const id = `sup-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setState((prev) => ({
      ...prev,
      supplementsList: [...prev.supplementsList, {...item, id}],
    }));
  }, []);

  const deleteSupplement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      supplementsList: prev.supplementsList.filter((s) => s.id !== id),
    }));
  }, []);

  const addGoal = useCallback((goal: Omit<UserGoal, 'id' | 'createdAt'>) => {
    const item: UserGoal = {
      ...goal,
      id: `goal-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({...prev, goals: [item, ...prev.goals]}));
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setState((prev) => ({...prev, goals: prev.goals.filter((g) => g.id !== id)}));
  }, []);

  const adoptGoalHabit = useCallback((goalId: string, habitIdx: number, habit: GoalPlanHabit, groupName?: string) => {
    const newId = `ch-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setState((prev) => {
      const parentGoal = prev.goals.find((g) => g.id === goalId);
      const resolvedGroup = (groupName ?? habit.groupName ?? parentGoal?.title ?? '').trim() || undefined;
      return {
        ...prev,
        customHabits: [
          ...prev.customHabits,
          {
            id: newId,
            nameAr: habit.nameAr,
            nameEn: habit.nameEn,
            emoji: habit.emoji,
            target: Math.max(1, Math.round(habit.target || 1)),
            lowEnergyTarget:
              typeof habit.lowEnergyTarget === 'number' && habit.lowEnergyTarget >= 1
                ? Math.round(habit.lowEnergyTarget)
                : Math.max(1, Math.ceil((habit.target || 1) / 2)),
            unitAr: habit.unitAr,
            unitEn: habit.unitEn,
            progressStyle: habit.progressStyle || 'ring',
            frequency: habit.frequency || 'daily',
            groupName: resolvedGroup,
          },
        ],
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                suggestedHabits: g.suggestedHabits.map((sh, i) =>
                  i === habitIdx ? {...sh, added: true, groupName: resolvedGroup} : sh
                ),
              }
            : g
        ),
      };
    });
  }, []);

  const addAllGoalHabits = useCallback((goalId: string) => {
    setState((prev) => {
      const parentGoal = prev.goals.find((g) => g.id === goalId);
      if (!parentGoal) return prev;
      const groupTitle = parentGoal.title.trim();
      const newHabits: CustomHabit[] = [];
      const updatedSuggested = parentGoal.suggestedHabits.map((sh, idx) => {
        if (sh.added) return sh;
        const id = `ch-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
        newHabits.push({
          id,
          nameAr: sh.nameAr,
          nameEn: sh.nameEn,
          emoji: sh.emoji,
          target: Math.max(1, Math.round(sh.target || 1)),
          lowEnergyTarget:
            typeof sh.lowEnergyTarget === 'number' && sh.lowEnergyTarget >= 1
              ? Math.round(sh.lowEnergyTarget)
              : Math.max(1, Math.ceil((sh.target || 1) / 2)),
          unitAr: sh.unitAr,
          unitEn: sh.unitEn,
          progressStyle: sh.progressStyle || 'ring',
          frequency: sh.frequency || 'daily',
          groupName: groupTitle || undefined,
        });
        return {...sh, added: true, groupName: groupTitle || undefined};
      });
      if (newHabits.length === 0) return prev;
      return {
        ...prev,
        customHabits: [...prev.customHabits, ...newHabits],
        goals: prev.goals.map((g) =>
          g.id === goalId ? {...g, suggestedHabits: updatedSuggested} : g
        ),
      };
    });
  }, []);

  const togglePinHabit = useCallback((habitKey: string): boolean => {
    let allowed = true;
    setState((prev) => {
      const current = Array.isArray(prev.pinnedHabits) ? prev.pinnedHabits : [];
      if (current.includes(habitKey)) {
        return {...prev, pinnedHabits: current.filter((k) => k !== habitKey)};
      }
      if (current.length >= 5) {
        allowed = false;
        return prev;
      }
      return {...prev, pinnedHabits: [...current, habitKey]};
    });
    return allowed;
  }, []);

  const addJournalEntry = useCallback((entry: Omit<JournalEntry, 'id' | 'createdAt'>): string => {
    const id = `j-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const item: JournalEntry = {
      ...entry,
      paperStyle: entry.paperStyle ?? 'lined',
      id,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      sparks: prev.sparks + 12,
      totalSparksEarned: prev.totalSparksEarned + 12,
      journalEntries: [item, ...prev.journalEntries],
      moodByDate: {...prev.moodByDate, [entry.date]: entry.mood},
    }));
    return id;
  }, []);

  const setMood = useCallback((dateISO: string, mood: MoodKey) => {
    setState((prev) => ({
      ...prev,
      moodByDate: {...prev.moodByDate, [dateISO]: mood},
    }));
  }, []);

  const setWellbeingCell = useCallback((dateISO: string, cell: WellbeingCellKey, score: number) => {
    const clamped = Math.max(1, Math.min(5, Math.round(score)));
    setState((prev) => {
      const current = prev.wellbeingByDate[dateISO] ?? defaultWellbeingBattery();
      return {
        ...prev,
        wellbeingByDate: {
          ...prev.wellbeingByDate,
          [dateISO]: {...current, [cell]: clamped},
        },
      };
    });
  }, []);

  const updateCompass = useCallback((patch: Partial<PersonalCompass>) => {
    setState((prev) => ({
      ...prev,
      compass: {...prev.compass, ...patch},
    }));
  }, []);

  const addStrengthCard = useCallback((card: Omit<StrengthCard, 'id'>) => {
    const item: StrengthCard = {
      ...card,
      id: `str-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setState((prev) => ({
      ...prev,
      sparks: prev.sparks + 18,
      totalSparksEarned: prev.totalSparksEarned + 18,
      strengthCards: [item, ...prev.strengthCards],
    }));
  }, []);

  const deleteStrengthCard = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      strengthCards: prev.strengthCards.filter((s) => s.id !== id),
    }));
  }, []);

  const addHabitFruit = useCallback((fruit: Omit<HabitFruit, 'id' | 'createdAt'>) => {
    const item: HabitFruit = {
      ...fruit,
      id: `hf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      sparks: prev.sparks + 20,
      totalSparksEarned: prev.totalSparksEarned + 20,
      habitFruits: [item, ...prev.habitFruits],
    }));
  }, []);

  const deleteHabitFruit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      habitFruits: prev.habitFruits.filter((f) => f.id !== id),
    }));
  }, []);

  const addBadHabit = useCallback((habit: Omit<BadHabit, 'id' | 'slipUps'>) => {
    const item: BadHabit = {
      ...habit,
      id: `bh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      slipUps: [],
    };
    setState((prev) => ({
      ...prev,
      badHabits: [item, ...prev.badHabits],
    }));
  }, []);

  const deleteBadHabit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      badHabits: prev.badHabits.filter((b) => b.id !== id),
    }));
  }, []);

  const logBadHabitSlipUp = useCallback((id: string, dateISO: string, trigger: string) => {
    const cleanTrigger = trigger.trim();
    if (!cleanTrigger) return;
    setState((prev) => {
      const target = prev.badHabits.find((b) => b.id === id);
      if (!target) return prev;
      const slip = {
        id: `sl-${Date.now()}`,
        date: dateISO,
        trigger: cleanTrigger,
        createdAt: new Date().toISOString(),
      };
      const journalNote: JournalEntry = {
        id: `j-slip-${Date.now()}`,
        date: dateISO,
        createdAt: slip.createdAt,
        text:
          prev.language === 'ar'
            ? `عثرة لطيفة مع عادة «${target.title}» — المحفز: ${cleanTrigger}. البديل الإيجابي للمرة الجاية: ${target.replacement}`
            : `Gentle slip-up on "${target.title}" — Trigger: ${cleanTrigger}. Next positive replacement: ${target.replacement}`,
        mood: 'tired',
        moodEmoji: '🫂',
        source: 'text',
      };
      return {
        ...prev,
        badHabits: prev.badHabits.map((b) =>
          b.id === id
            ? {...b, cleanStartDate: dateISO, slipUps: [slip, ...b.slipUps]}
            : b
        ),
        journalEntries: [journalNote, ...prev.journalEntries],
      };
    });
  }, []);

  const activateStreakFreeze = useCallback((dateISO: string, reason: string) => {
    const trimmed = reason.trim();
    if (!trimmed) return false;
    setState((prev) => {
      if (prev.streakFreezesLeft <= 0 || prev.frozenDates.includes(dateISO)) return prev;
      const excuse = {
        id: `fr-${Date.now()}`,
        date: dateISO,
        reason: trimmed,
        createdAt: new Date().toISOString(),
      };
      const journalItem: JournalEntry = {
        id: `j-fr-${Date.now()}`,
        date: dateISO,
        createdAt: excuse.createdAt,
        text: trimmed,
        mood: 'tired',
        moodEmoji: '🧊',
        source: 'freeze',
        isExcuse: true,
      };
      return {
        ...prev,
        sparks: prev.sparks + 15,
        totalSparksEarned: prev.totalSparksEarned + 15,
        streakFreezesLeft: Math.max(0, prev.streakFreezesLeft - 1),
        frozenDates: [...prev.frozenDates, dateISO],
        freezeExcuses: [excuse, ...prev.freezeExcuses],
        journalEntries: [journalItem, ...prev.journalEntries],
        moodByDate: prev.moodByDate[dateISO] ? prev.moodByDate : {...prev.moodByDate, [dateISO]: 'tired'},
      };
    });
    return true;
  }, []);

  const freezeSingleHabit = useCallback(
    (dateISO: string, habitKey: string, habitLabel: string, habitEmoji: string, reason: string) => {
      const trimmed = reason.trim();
      if (!trimmed || !habitKey) return false;
      setState((prev) => {
        const dayFrozen = prev.frozenHabitsByDate?.[dateISO] || [];
        if (prev.streakFreezesLeft <= 0 || dayFrozen.includes(habitKey)) return prev;
        const createdAt = new Date().toISOString();
        const excuse = {
          id: `fr-h-${Date.now()}`,
          date: dateISO,
          reason: trimmed,
          createdAt,
          habitKey,
          habitLabel,
          habitEmoji,
        };
        const journalText =
          prev.language === 'ar'
            ? `❄️ تجميد ستريك عادة «${habitEmoji} ${habitLabel}» النهاردة — السبب: ${trimmed}\n(باقي العادات مكملة عدّ طبيعي!)`
            : `❄️ Single-habit freeze for "${habitEmoji} ${habitLabel}" — Reason: ${trimmed}\n(All other habits continue counting normally!)`;
        const journalItem: JournalEntry = {
          id: `j-frh-${Date.now()}`,
          date: dateISO,
          createdAt,
          text: journalText,
          mood: 'calm',
          moodEmoji: '❄️',
          source: 'freeze',
          isExcuse: true,
        };
        return {
          ...prev,
          sparks: prev.sparks + 10,
          totalSparksEarned: prev.totalSparksEarned + 10,
          streakFreezesLeft: Math.max(0, prev.streakFreezesLeft - 1),
          frozenHabitsByDate: {
            ...(prev.frozenHabitsByDate || {}),
            [dateISO]: [...dayFrozen, habitKey],
          },
          freezeExcuses: [excuse, ...prev.freezeExcuses],
          journalEntries: [journalItem, ...prev.journalEntries],
        };
      });
      return true;
    },
    []
  );

  const toggleLowEnergyDay = useCallback((dateISO: string) => {
    setState((prev) => {
      const exists = prev.lowEnergyDates.includes(dateISO);
      const gain = exists ? 0 : 12;
      return {
        ...prev,
        sparks: prev.sparks + gain,
        totalSparksEarned: prev.totalSparksEarned + gain,
        lowEnergyDates: exists
          ? prev.lowEnergyDates.filter((d) => d !== dateISO)
          : [...prev.lowEnergyDates, dateISO],
        cycle: exists ? {...prev.cycle, manualRestMode: false} : prev.cycle,
      };
    });
  }, []);

  const addVacationPeriod = useCallback((period: Omit<VacationPeriod, 'id'>) => {
    const start = period.startDate <= period.endDate ? period.startDate : period.endDate;
    const end = period.startDate <= period.endDate ? period.endDate : period.startDate;
    const item: VacationPeriod = {
      id: `vac-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      startDate: start,
      endDate: end,
      label: period.label.trim() || 'إجازة / راحة',
    };
    setState((prev) => ({
      ...prev,
      vacationPeriods: [item, ...(prev.vacationPeriods || [])].sort((a, b) =>
        a.startDate.localeCompare(b.startDate)
      ),
    }));
  }, []);

  const deleteVacationPeriod = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      vacationPeriods: (prev.vacationPeriods || []).filter((v) => v.id !== id),
    }));
  }, []);

  const applyHabitUpdates = useCallback(
    (
      dateISO: string,
      updates: {
        waterGlasses?: number;
        quranPages?: number;
        steps?: number;
        customHabits?: Array<{id: string; amount: number}>;
      }
    ) => {
      setState((prev) => {
        const current = prev.dailyHabits[dateISO] ?? emptyDailyHabits();
        const nextCustom = {...current.custom};
        if (Array.isArray(updates.customHabits)) {
          updates.customHabits.forEach((ch) => {
            if (!ch?.id || !Number.isFinite(Number(ch.amount)) || Number(ch.amount) <= 0) return;
            const meta = prev.customHabits.find((m) => m.id === ch.id);
            const max = meta ? Math.max(meta.target, (nextCustom[ch.id] ?? 0) + Number(ch.amount)) : (nextCustom[ch.id] ?? 0) + Number(ch.amount);
            nextCustom[ch.id] = Math.min(max, (nextCustom[ch.id] ?? 0) + Math.round(Number(ch.amount)));
          });
        }
        return {
          ...prev,
          dailyHabits: {
            ...prev.dailyHabits,
            [dateISO]: {
              ...current,
              water:
                updates.waterGlasses && updates.waterGlasses > 0
                  ? Math.min(20, current.water + Math.round(updates.waterGlasses))
                  : current.water,
              quranPages:
                updates.quranPages && updates.quranPages > 0
                  ? Math.min(100, current.quranPages + Math.round(updates.quranPages))
                  : current.quranPages,
              steps:
                updates.steps && updates.steps > 0
                  ? Math.min(50000, current.steps + Math.round(updates.steps))
                  : current.steps,
              custom: nextCustom,
            },
          },
        };
      });
    },
    []
  );

  const addTimeCapsule = useCallback((capsule: Omit<TimeCapsule, 'id' | 'createdAt' | 'opened'>) => {
    const item: TimeCapsule = {
      ...capsule,
      id: `cap-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
      opened: false,
    };
    setState((prev) => ({
      ...prev,
      timeCapsules: [item, ...prev.timeCapsules],
    }));
  }, []);

  const addMiniChallenge = useCallback(
    (challenge: Omit<MiniChallenge, 'id' | 'createdAt' | 'completed'>) => {
      const item: MiniChallenge = {
        ...challenge,
        id: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
        completed: false,
      };
      setState((prev) => ({
        ...prev,
        activeChallenges: [item, ...prev.activeChallenges],
      }));
    },
    []
  );

  const completeMiniChallenge = useCallback((id: string, rating: number, note: string) => {
    setState((prev) => {
      const target = prev.activeChallenges.find((c) => c.id === id);
      if (!target) return prev;
      const doneItem: MiniChallenge = {
        ...target,
        completed: true,
        completedAt: new Date().toISOString(),
        rating: Math.max(1, Math.min(5, Math.round(rating) || 5)),
        note: note.trim(),
      };
      return {
        ...prev,
        sparks: prev.sparks + 25,
        totalSparksEarned: prev.totalSparksEarned + 25,
        activeChallenges: prev.activeChallenges.filter((c) => c.id !== id),
        completedExperiences: [doneItem, ...prev.completedExperiences],
      };
    });
  }, []);

  const removeMiniChallenge = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      activeChallenges: prev.activeChallenges.filter((c) => c.id !== id),
    }));
  }, []);

  const deleteExperienceLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      completedExperiences: prev.completedExperiences.filter((c) => c.id !== id),
    }));
  }, []);

  const addHabitTrial = useCallback(
    (trial: Omit<HabitTrial, 'id' | 'checkInDates' | 'status'>) => {
      const item: HabitTrial = {
        ...trial,
        id: `trial-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        checkInDates: [],
        status: 'active',
      };
      setState((prev) => ({
        ...prev,
        habitTrials: [item, ...prev.habitTrials],
      }));
    },
    []
  );

  const toggleHabitTrialDay = useCallback((id: string, dateISO: string) => {
    setState((prev) => ({
      ...prev,
      habitTrials: prev.habitTrials.map((tr) => {
        if (tr.id !== id) return tr;
        const exists = tr.checkInDates.includes(dateISO);
        return {
          ...tr,
          checkInDates: exists
            ? tr.checkInDates.filter((d) => d !== dateISO)
            : [...tr.checkInDates, dateISO],
        };
      }),
    }));
  }, []);

  const adoptHabitTrial = useCallback((id: string) => {
    setState((prev) => {
      const trial = prev.habitTrials.find((tr) => tr.id === id);
      if (!trial || trial.status !== 'active') return prev;
      const newHabit: CustomHabit = {
        id: `ch-trial-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
        nameAr: trial.name,
        nameEn: trial.name,
        emoji: trial.emoji || '🌱',
        target: Math.max(1, trial.target || 1),
        unitAr: trial.unit || 'مرة',
        unitEn: trial.unit || 'time',
        progressStyle: 'ring',
        frequency: 'daily',
      };
      return {
        ...prev,
        customHabits: [...prev.customHabits, newHabit],
        habitTrials: prev.habitTrials.map((tr) =>
          tr.id === id
            ? {...tr, status: 'adopted' as const, decidedAt: new Date().toISOString()}
            : tr
        ),
      };
    });
  }, []);

  const archiveHabitTrial = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      habitTrials: prev.habitTrials.map((tr) =>
        tr.id === id
          ? {...tr, status: 'archived' as const, decidedAt: new Date().toISOString()}
          : tr
      ),
    }));
  }, []);

  const deleteHabitTrial = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      habitTrials: prev.habitTrials.filter((tr) => tr.id !== id),
    }));
  }, []);

  const addCustomJarChallenge = useCallback(
    (challenge: Omit<MiniChallenge, 'id' | 'createdAt' | 'completed' | 'isCustom'>) => {
      const item: MiniChallenge = {
        ...challenge,
        id: `jar-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
        completed: false,
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        customJarChallenges: [item, ...prev.customJarChallenges],
      }));
    },
    []
  );

  const deleteCustomJarChallenge = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customJarChallenges: prev.customJarChallenges.filter((c) => c.id !== id),
    }));
  }, []);

  const addBucketItem = useCallback((title: string, category: BucketCategory) => {
    const clean = title.trim();
    if (!clean) return;
    const item: BucketListItem = {
      id: `bkt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: clean,
      category,
      done: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({...prev, bucketList: [item, ...prev.bucketList]}));
  }, []);

  const toggleBucketItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bucketList: prev.bucketList.map((b) => (b.id === id ? {...b, done: !b.done} : b)),
    }));
  }, []);

  const deleteBucketItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bucketList: prev.bucketList.filter((b) => b.id !== id),
    }));
  }, []);

  const savePodcastRecommendations = useCallback((items: PodcastRecommendation[]) => {
    setState((prev) => ({...prev, podcastRecommendations: items}));
  }, []);

  const markTimeCapsuleOpened = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      timeCapsules: prev.timeCapsules.map((c) => (c.id === id ? {...c, opened: true} : c)),
    }));
  }, []);

  const deleteTimeCapsule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      timeCapsules: prev.timeCapsules.filter((c) => c.id !== id),
    }));
  }, []);

  const saveSmartInsights = useCallback((report: SmartInsightReport) => {
    setState((prev) => ({...prev, smartInsights: report}));
  }, []);

  const addAgendaEvent = useCallback((event: Omit<AgendaEvent, 'id' | 'completed'>) => {
    const item: AgendaEvent = {
      ...event,
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      completed: false,
      completedDates: event.isRecurring ? event.completedDates ?? [] : undefined,
    };
    setState((prev) => ({
      ...prev,
      agendaEvents: [...prev.agendaEvents, item].sort((a, b) =>
        `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
      ),
    }));
  }, []);

  const toggleAgendaEvent = useCallback((id: string, dateISO?: string) => {
    const targetDate = dateISO || getTodayISO();
    setState((prev) => ({
      ...prev,
      agendaEvents: prev.agendaEvents.map((e) => {
        if (e.id !== id) return e;
        if (e.isRecurring) {
          const prevDates = Array.isArray(e.completedDates) ? e.completedDates : [];
          const hasDate = prevDates.includes(targetDate);
          return {
            ...e,
            completedDates: hasDate
              ? prevDates.filter((d) => d !== targetDate)
              : [...prevDates, targetDate],
          };
        }
        return {...e, completed: !e.completed};
      }),
    }));
  }, []);

  const updateAgendaEventTitle = useCallback((id: string, title: string) => {
    setState((prev) => ({
      ...prev,
      agendaEvents: prev.agendaEvents.map((e) => (e.id === id ? {...e, title} : e)),
    }));
  }, []);

  const deleteAgendaEvent = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      agendaEvents: prev.agendaEvents.filter((e) => e.id !== id),
    }));
  }, []);

  const addStudyLog = useCallback((log: Omit<StudyLogEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      studyLogs: [{...log, id: `sl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`}, ...prev.studyLogs],
    }));
  }, []);

  const addPassportStamp = useCallback((stamp: Omit<PassportStamp, 'id'>) => {
    setState((prev) => {
      const sparkGain = Math.max(15, Math.round((stamp.minutes || 20) * 0.8));
      const nextVisited =
        stamp.destId && !prev.visitedCountries.includes(stamp.destId)
          ? [...prev.visitedCountries, stamp.destId]
          : prev.visitedCountries;
      return {
        ...prev,
        sparks: prev.sparks + sparkGain,
        totalSparksEarned: prev.totalSparksEarned + sparkGain,
        visitedCountries: nextVisited,
        totalFocusMiles: (prev.totalFocusMiles || 0) + (stamp.miles || 0),
        passportStamps: [{...stamp, id: `ps-${Date.now()}`}, ...prev.passportStamps],
      };
    });
  }, []);

  const addMeals = useCallback((meals: Omit<MealEntry, 'id'>[]) => {
    if (meals.length === 0) return;
    const stamped = meals.map((m, i) => ({...m, id: `m-${Date.now()}-${i}`}));
    setState((prev) => ({...prev, meals: [...stamped, ...prev.meals]}));
  }, []);

  const replaceMealsForDate = useCallback((dateISO: string, meals: Omit<MealEntry, 'id'>[]) => {
    if (meals.length === 0) return;
    const stamped = meals.map((m, i) => ({...m, date: dateISO, id: `m-${Date.now()}-${i}`}));
    setState((prev) => ({
      ...prev,
      meals: [...stamped, ...prev.meals.filter((m) => m.date !== dateISO)],
    }));
  }, []);

  const deleteMeal = useCallback((id: string) => {
    setState((prev) => ({...prev, meals: prev.meals.filter((m) => m.id !== id)}));
  }, []);

  const addNotebookLink = useCallback((link: Omit<NotebookLink, 'id'>) => {
    const item: NotebookLink = {...link, id: `nbl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`};
    setState((prev) => ({...prev, notebookLinks: [item, ...prev.notebookLinks]}));
  }, []);

  const deleteNotebookLink = useCallback((id: string) => {
    setState((prev) => ({...prev, notebookLinks: prev.notebookLinks.filter((l) => l.id !== id)}));
  }, []);

  const addNotebookSource = useCallback((source: Omit<NotebookSource, 'id' | 'createdAt'>) => {
    const item: NotebookSource = {
      ...source,
      id: `nbs-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({...prev, notebookSources: [item, ...prev.notebookSources]}));
  }, []);

  const updateNotebookSource = useCallback(
    (id: string, patch: {title?: string; content?: string}) => {
      setState((prev) => ({
        ...prev,
        notebookSources: prev.notebookSources.map((s) => (s.id === id ? {...s, ...patch} : s)),
      }));
    },
    []
  );

  const deleteNotebookSource = useCallback((id: string) => {
    setState((prev) => ({...prev, notebookSources: prev.notebookSources.filter((s) => s.id !== id)}));
  }, []);

  const addLinkedTool = useCallback((coachId: string, tool: Omit<LinkedTool, 'id'>) => {
    const item: LinkedTool = {...tool, id: `lt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`};
    setState((prev) => ({
      ...prev,
      coaches: prev.coaches.map((c) =>
        c.id === coachId ? {...c, linkedTools: [...(c.linkedTools || []), item]} : c
      ),
    }));
  }, []);

  const deleteLinkedTool = useCallback((coachId: string, toolId: string) => {
    setState((prev) => ({
      ...prev,
      coaches: prev.coaches.map((c) =>
        c.id === coachId ? {...c, linkedTools: (c.linkedTools || []).filter((t) => t.id !== toolId)} : c
      ),
    }));
  }, []);

  const saveMonthlyReport = useCallback((report: MonthlyReport) => {
    setState((prev) => ({
      ...prev,
      monthlyReports: {...prev.monthlyReports, [report.monthKey]: report},
    }));
  }, []);

  const updateCoachInstruction = useCallback((coachId: string, systemInstruction: string) => {
    setState((prev) => ({
      ...prev,
      coaches: prev.coaches.map((c) => (c.id === coachId ? {...c, systemInstruction} : c)),
    }));
  }, []);

  const appendCoachMessage = useCallback((coachId: string, message: Omit<CoachMessage, 'id' | 'timestamp'>) => {
    const full: CoachMessage = {
      ...message,
      id: `cm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      coaches: prev.coaches.map((c) => (c.id === coachId ? {...c, messages: [...c.messages, full]} : c)),
    }));
  }, []);

  const addCustomCoach = useCallback((coach: Omit<CoachNotebook, 'id' | 'messages'>) => {
    const id = `coach-custom-${Date.now()}`;
    const item: CoachNotebook = {
      ...coach,
      id,
      messages: [
        {
          id: `cm-init-${Date.now()}`,
          role: 'assistant',
          content: `${coach.emoji} ${coach.nameAr || coach.nameEn} جاهز! نبدأ منين؟`,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    setState((prev) => ({...prev, coaches: [...prev.coaches, item]}));
    return id;
  }, []);

  const addMilestone = useCallback((milestone: Omit<Milestone, 'id' | 'done'>) => {
    setState((prev) => ({
      ...prev,
      milestones: [...prev.milestones, {...milestone, id: `ms-${Date.now()}`, done: false}],
    }));
  }, []);

  const toggleMilestone = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.milestones.find((m) => m.id === id);
      const gain = target && !target.done ? 40 : 0;
      return {
        ...prev,
        sparks: prev.sparks + gain,
        totalSparksEarned: prev.totalSparksEarned + gain,
        milestones: prev.milestones.map((m) => (m.id === id ? {...m, done: !m.done} : m)),
      };
    });
  }, []);

  const addSparks = useCallback((amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    setState((prev) => ({
      ...prev,
      sparks: prev.sparks + Math.round(amount),
      totalSparksEarned: prev.totalSparksEarned + Math.round(amount),
    }));
  }, []);

  const purchaseShopItem = useCallback(
    (itemId: string, cost: number): boolean => {
      if (state.unlockedShopIds.includes(itemId)) return true;
      if (state.sparks < cost) return false;
      setState((prev) => {
        if (prev.unlockedShopIds.includes(itemId) || prev.sparks < cost) return prev;
        return {
          ...prev,
          sparks: prev.sparks - cost,
          unlockedShopIds: [...prev.unlockedShopIds, itemId],
        };
      });
      return true;
    },
    [state.unlockedShopIds, state.sparks]
  );

  const equipStrengthFrame = useCallback((frameId: string) => {
    setState((prev) => ({...prev, activeStrengthFrame: frameId}));
  }, []);

  const equipJournalSticker = useCallback((sticker?: string) => {
    setState((prev) => ({...prev, activeJournalSticker: sticker}));
  }, []);

  const acknowledgeBadgeTier = useCallback((badgeId: string, tier: number, bonusSparks = 0) => {
    setState((prev) => {
      const current = prev.claimedBadgeTiers[badgeId] ?? 0;
      if (tier <= current) return prev;
      return {
        ...prev,
        sparks: prev.sparks + bonusSparks,
        totalSparksEarned: prev.totalSparksEarned + bonusSparks,
        claimedBadgeTiers: {...prev.claimedBadgeTiers, [badgeId]: tier},
      };
    });
  }, []);

  const acknowledgeSecret = useCallback((secretId: string, bonusSparks = 50) => {
    setState((prev) => {
      if (prev.unlockedSecrets.includes(secretId)) return prev;
      return {
        ...prev,
        sparks: prev.sparks + bonusSparks,
        totalSparksEarned: prev.totalSparksEarned + bonusSparks,
        unlockedSecrets: [...prev.unlockedSecrets, secretId],
      };
    });
  }, []);

  const acknowledgeUnlock = useCallback((unlockId: string) => {
    setState((prev) => {
      if (prev.seenUnlocks.includes(unlockId)) return prev;
      return {
        ...prev,
        seenUnlocks: [...prev.seenUnlocks, unlockId],
      };
    });
  }, []);

  const setArabicFont = useCallback((arabicFont: ArabicFontId) => {
    setState((prev) => ({...prev, arabicFont}));
  }, []);

  const setJournalPaperStyle = useCallback((entryId: string, paperStyle: JournalPaperStyle) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((je) =>
        je.id === entryId ? {...je, paperStyle} : je
      ),
    }));
  }, []);

  const updateJournalEntryText = useCallback(
    (entryId: string, text: string, mood?: MoodKey, moodEmoji?: string) => {
      setState((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.map((je) =>
          je.id === entryId
            ? {
                ...je,
                text,
                ...(mood ? {mood} : {}),
                ...(moodEmoji ? {moodEmoji} : {}),
              }
            : je
        ),
      }));
    },
    []
  );

  const setJournalEntrySummary = useCallback((entryId: string, aiSummary?: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((je) =>
        je.id === entryId ? {...je, aiSummary: aiSummary?.trim() || undefined} : je
      ),
    }));
  }, []);

  const setJournalEntryDoodles = useCallback(
    (entryId: string, doodles: import('../types').DoodleStroke[]) => {
      setState((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.map((je) =>
          je.id === entryId ? {...je, doodles} : je
        ),
      }));
    },
    []
  );

  const setJournalLock = useCallback((journalLock: import('../types').JournalLockConfig) => {
    setState((prev) => ({...prev, journalLock}));
  }, []);

  const addStudyCounter = useCallback((label: string, startDate: string) => {
    const cleanLabel = label.trim() || 'عداد جديد';
    const id = `sc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setState((prev) => ({
      ...prev,
      studyCounters: [
        ...(prev.studyCounters || []),
        {id, label: cleanLabel, startDate},
      ],
    }));
  }, []);

  const updateStudyCounter = useCallback((id: string, patch: Partial<Omit<StudyCounter, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      studyCounters: (prev.studyCounters || []).map((sc) =>
        sc.id === id ? {...sc, ...patch} : sc
      ),
    }));
  }, []);

  const deleteStudyCounter = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      studyCounters: (prev.studyCounters || []).filter((sc) => sc.id !== id),
    }));
  }, []);

  const setProfession = useCallback((profession: ProfessionType | undefined) => {
    setState((prev) => ({
      ...prev,
      profession,
      professions: profession ? [profession] : [],
    }));
  }, []);

  const setProfessions = useCallback((professions: ProfessionType[]) => {
    setState((prev) => ({
      ...prev,
      professions,
      profession: professions[0],
    }));
  }, []);

  const setUserDream = useCallback((dream: string) => {
    const clean = dream.trim();
    const emojis = clean ? generateDreamEmojis(clean) : [];
    setState((prev) => ({...prev, userDream: clean, dreamEmojis: emojis}));
  }, []);

  const addJournalPhoto = useCallback((entryId: string, dataUrl: string, caption = ''): string => {
    const id = `jp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((je) => {
        if (je.id !== entryId) return je;
        const existing = je.photos || [];
        const maxZ = Math.max(
          10,
          ...existing.map((p) => p.zIndex || 10),
          ...(je.stickers || []).map((s) => s.zIndex || 15)
        );
        const offset = (existing.length % 4) * 7;
        const photo: JournalPhoto = {
          id,
          dataUrl,
          caption: caption.trim() || undefined,
          x: Math.min(78, 32 + offset),
          y: Math.min(78, 44 + offset),
          scale: 1,
          rotate: existing.length % 2 === 0 ? -4 : 5,
          frameStyle: 'polaroid',
          zIndex: maxZ + 1,
        };
        return {...je, photos: [...existing, photo].slice(0, 10)};
      }),
    }));
    return id;
  }, []);

  const addJournalPhotos = useCallback((entryId: string, dataUrls: string[]): string[] => {
    const createdIds: string[] = [];
    if (!dataUrls.length) return createdIds;
    const stamp = Date.now();
    dataUrls.forEach((_, idx) => {
      createdIds.push(`jp-${stamp}-${idx}-${Math.random().toString(36).slice(2, 5)}`);
    });
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((je) => {
        if (je.id !== entryId) return je;
        const existing = je.photos || [];
        let maxZ = Math.max(
          10,
          ...existing.map((p) => p.zIndex || 10),
          ...(je.stickers || []).map((s) => s.zIndex || 15)
        );
        const added: JournalPhoto[] = dataUrls.map((dataUrl, idx) => {
          maxZ += 1;
          const slot = (existing.length + idx) % 6;
          const cols = [28, 66, 46, 30, 68, 50];
          const rows = [52, 56, 68, 38, 40, 46];
          return {
            id: createdIds[idx],
            dataUrl,
            x: cols[slot],
            y: rows[slot],
            scale: 1,
            rotate: (slot % 2 === 0 ? -1 : 1) * (3 + (slot % 4) * 2),
            frameStyle: 'polaroid',
            zIndex: maxZ,
          };
        });
        return {...je, photos: [...existing, ...added].slice(0, 12)};
      }),
    }));
    return createdIds;
  }, []);

  const updateJournalPhotoTransform = useCallback(
    (
      entryId: string,
      photoId: string,
      patch: Partial<Pick<JournalPhoto, 'x' | 'y' | 'scale' | 'rotate' | 'frameStyle' | 'zIndex'>>
    ) => {
      setState((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.map((je) =>
          je.id === entryId
            ? {
                ...je,
                photos: (je.photos || []).map((p) => (p.id === photoId ? {...p, ...patch} : p)),
              }
            : je
        ),
      }));
    },
    []
  );

  const removeJournalPhoto = useCallback((entryId: string, photoId: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((je) =>
        je.id === entryId
          ? {...je, photos: (je.photos || []).filter((p) => p.id !== photoId)}
          : je
      ),
    }));
  }, []);

  const updateJournalPhotoCaption = useCallback((entryId: string, photoId: string, caption: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((je) =>
        je.id === entryId
          ? {
              ...je,
              photos: (je.photos || []).map((p) => (p.id === photoId ? {...p, caption} : p)),
            }
          : je
      ),
    }));
  }, []);

  const addJournalSticker = useCallback(
    (entryId: string, emoji: string, imageDataUrl?: string): string => {
      const id = `stk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      setState((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.map((je) => {
          if (je.id !== entryId) return je;
          const existing = je.stickers || [];
          const maxZ = Math.max(
            15,
            ...existing.map((s) => s.zIndex || 15),
            ...(je.photos || []).map((p) => p.zIndex || 10)
          );
          const sticker: PlacedSticker = {
            id,
            emoji,
            imageDataUrl,
            x: 24 + Math.floor(Math.random() * 52),
            y: 26 + Math.floor(Math.random() * 48),
            size: imageDataUrl ? 84 : 44,
            rotate: Math.floor(Math.random() * 20) - 10,
            zIndex: maxZ + 1,
          };
          return {...je, stickers: [...existing, sticker].slice(-24)};
        }),
      }));
      return id;
    },
    []
  );

  const updateJournalStickerTransform = useCallback(
    (
      entryId: string,
      stickerId: string,
      patch: Partial<Pick<PlacedSticker, 'x' | 'y' | 'size' | 'rotate' | 'zIndex'>>
    ) => {
      setState((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.map((je) =>
          je.id === entryId
            ? {
                ...je,
                stickers: (je.stickers || []).map((s) =>
                  s.id === stickerId ? {...s, ...patch} : s
                ),
              }
            : je
        ),
      }));
    },
    []
  );

  const removeJournalSticker = useCallback((entryId: string, stickerId: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((je) =>
        je.id === entryId
          ? {...je, stickers: (je.stickers || []).filter((s) => s.id !== stickerId)}
          : je
      ),
    }));
  }, []);

  const setCalendarSticker = useCallback((dateISO: string, emoji?: string) => {
    setState((prev) => {
      const next = {...(prev.calendarStickers || {})};
      if (!emoji) {
        delete next[dateISO];
      } else {
        next[dateISO] = emoji;
      }
      return {...prev, calendarStickers: next};
    });
  }, []);

  const addPassportSticker = useCallback((emoji: string) => {
    const sticker: PlacedSticker = {
      id: `pstk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      emoji,
      x: 10 + Math.floor(Math.random() * 78),
      y: 14 + Math.floor(Math.random() * 68),
      size: 24 + Math.floor(Math.random() * 10),
      rotate: Math.floor(Math.random() * 30) - 15,
    };
    setState((prev) => ({
      ...prev,
      passportStickers: [...(prev.passportStickers || []), sticker].slice(-14),
    }));
  }, []);

  const removePassportSticker = useCallback((stickerId: string) => {
    setState((prev) => ({
      ...prev,
      passportStickers: (prev.passportStickers || []).filter((s) => s.id !== stickerId),
    }));
  }, []);

  const updatePassportStickerTransform = useCallback(
    (
      stickerId: string,
      patch: Partial<Pick<PlacedSticker, 'x' | 'y' | 'size' | 'rotate' | 'zIndex'>>
    ) => {
      setState((prev) => ({
        ...prev,
        passportStickers: (prev.passportStickers || []).map((s) =>
          s.id === stickerId ? {...s, ...patch} : s
        ),
      }));
    },
    []
  );

  const setPassportCoverColor = useCallback((color: PassportCoverColor) => {
    setState((prev) => ({...prev, passportCoverColor: color}));
  }, []);

  const setFlipClockCalm = useCallback((calm: boolean) => {
    setState((prev) => ({...prev, flipClockCalm: calm}));
  }, []);

  const setWeekStartDay = useCallback((day: WeekStartDay) => {
    setState((prev) => ({...prev, weekStartDay: day}));
  }, []);

  const updateWeeklyPlannerNote = useCallback(
    (weekKey: string, patch: {notes?: string; dayISO?: string; priorityIndex?: 0 | 1; value?: string}) => {
      setState((prev) => {
        const currentAll = prev.weeklyPlannerNotes || {};
        const existing: WeeklyPlannerNote = currentAll[weekKey] || {priorities: {}, notes: ''};
        const nextPriorities = {...existing.priorities};
        if (patch.dayISO !== undefined && patch.priorityIndex !== undefined) {
          const pair: [string, string] = nextPriorities[patch.dayISO]
            ? [nextPriorities[patch.dayISO][0], nextPriorities[patch.dayISO][1]]
            : ['', ''];
          pair[patch.priorityIndex] = patch.value ?? '';
          nextPriorities[patch.dayISO] = pair;
        }
        return {
          ...prev,
          weeklyPlannerNotes: {
            ...currentAll,
            [weekKey]: {
              priorities: nextPriorities,
              notes: patch.notes !== undefined ? patch.notes : existing.notes,
            },
          },
        };
      });
    },
    []
  );

  const updateMonthlyPlannerBox = useCallback(
    (monthKey: string, patch: Partial<MonthlyPlannerBox>) => {
      setState((prev) => {
        const currentAll = prev.monthlyPlannerBoxes || {};
        const existing: MonthlyPlannerBox = currentAll[monthKey] || {
          achievements: '',
          notes: '',
          goal: '',
          reminder: '',
        };
        return {
          ...prev,
          monthlyPlannerBoxes: {
            ...currentAll,
            [monthKey]: {...existing, ...patch},
          },
        };
      });
    },
    []
  );

  const setHomeWidgetEnabled = useCallback((key: keyof HomeWidgetPrefs, enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      homeWidgets: {
        quickHabits: prev.homeWidgets?.quickHabits !== false,
        nextEvent: prev.homeWidgets?.nextEvent !== false,
        miniTimer: prev.homeWidgets?.miniTimer !== false,
        [key]: enabled,
      },
    }));
  }, []);

  const deleteJournalEntry = useCallback((entryId: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((je) => je.id !== entryId),
    }));
  }, []);

  const updateJournalCoverStyle = useCallback(
    (patch: Partial<Pick<JournalCoverConfig, 'foilStyle' | 'showElasticBand'>>) => {
      setState((prev) => ({
        ...prev,
        journalCover: {
          ...prev.journalCover,
          ...patch,
        },
      }));
    },
    []
  );

  const addCoverPhotos = useCallback((dataUrls: string[]): string[] => {
    const createdIds: string[] = [];
    if (!dataUrls.length) return createdIds;
    const stamp = Date.now();
    dataUrls.forEach((_, idx) => {
      createdIds.push(`cp-${stamp}-${idx}-${Math.random().toString(36).slice(2, 5)}`);
    });
    setState((prev) => {
      const cover = prev.journalCover || {foilStyle: 'gold', showElasticBand: true, stickers: [], photos: []};
      let maxZ = Math.max(
        10,
        ...cover.photos.map((p) => p.zIndex || 10),
        ...cover.stickers.map((s) => s.zIndex || 15)
      );
      const added: JournalPhoto[] = dataUrls.map((dataUrl, idx) => {
        maxZ += 1;
        const slot = (cover.photos.length + idx) % 4;
        const cols = [28, 70, 32, 68];
        const rows = [68, 66, 28, 28];
        return {
          id: createdIds[idx],
          dataUrl,
          x: cols[slot],
          y: rows[slot],
          scale: 0.85,
          rotate: (slot % 2 === 0 ? -1 : 1) * (5 + slot * 2),
          frameStyle: 'polaroid',
          zIndex: maxZ,
        };
      });
      return {
        ...prev,
        journalCover: {
          ...cover,
          photos: [...cover.photos, ...added].slice(0, 8),
        },
      };
    });
    return createdIds;
  }, []);

  const updateCoverPhotoTransform = useCallback(
    (
      photoId: string,
      patch: Partial<Pick<JournalPhoto, 'x' | 'y' | 'scale' | 'rotate' | 'frameStyle' | 'zIndex'>>
    ) => {
      setState((prev) => ({
        ...prev,
        journalCover: {
          ...prev.journalCover,
          photos: (prev.journalCover?.photos || []).map((p) =>
            p.id === photoId ? {...p, ...patch} : p
          ),
        },
      }));
    },
    []
  );

  const updateCoverPhotoCaption = useCallback((photoId: string, caption: string) => {
    setState((prev) => ({
      ...prev,
      journalCover: {
        ...prev.journalCover,
        photos: (prev.journalCover?.photos || []).map((p) =>
          p.id === photoId ? {...p, caption} : p
        ),
      },
    }));
  }, []);

  const removeCoverPhoto = useCallback((photoId: string) => {
    setState((prev) => ({
      ...prev,
      journalCover: {
        ...prev.journalCover,
        photos: (prev.journalCover?.photos || []).filter((p) => p.id !== photoId),
      },
    }));
  }, []);

  const addCoverSticker = useCallback((emoji: string, imageDataUrl?: string): string => {
    const id = `cstk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setState((prev) => {
      const cover = prev.journalCover || {foilStyle: 'gold', showElasticBand: true, stickers: [], photos: []};
      const maxZ = Math.max(
        15,
        ...cover.stickers.map((s) => s.zIndex || 15),
        ...cover.photos.map((p) => p.zIndex || 10)
      );
      const sticker: PlacedSticker = {
        id,
        emoji,
        imageDataUrl,
        x: 20 + Math.floor(Math.random() * 60),
        y: 20 + Math.floor(Math.random() * 60),
        size: imageDataUrl ? 86 : 46,
        rotate: Math.floor(Math.random() * 20) - 10,
        zIndex: maxZ + 1,
      };
      return {
        ...prev,
        journalCover: {
          ...cover,
          stickers: [...cover.stickers, sticker].slice(-24),
        },
      };
    });
    return id;
  }, []);

  const setHabitColor = useCallback((habitKey: string, color: string) => {
    setState((prev) => {
      if (habitKey.startsWith('custom:')) {
        const id = habitKey.slice('custom:'.length);
        return {
          ...prev,
          customHabits: prev.customHabits.map((h) => (h.id === id ? {...h, color} : h)),
        };
      }
      return {
        ...prev,
        habitColors: {
          ...(prev.habitColors || {}),
          [habitKey]: color,
        },
      };
    });
  }, []);

  const addCustomStickers = useCallback((dataUrls: string[]): string[] => {
    if (dataUrls.length === 0) return [];
    const now = new Date().toISOString();
    const stamped: CustomStickerItem[] = dataUrls.map((dataUrl, idx) => ({
      id: `cut-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      dataUrl,
      createdAt: now,
    }));
    setState((prev) => ({
      ...prev,
      customStickers: [...stamped, ...(prev.customStickers || [])].slice(0, 80),
    }));
    return stamped.map((s) => s.id);
  }, []);

  const removeCustomSticker = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customStickers: (prev.customStickers || []).filter((s) => s.id !== id),
    }));
  }, []);

  const createSquadChallenge = useCallback(
    (payload: {
      title: string;
      emoji: string;
      metric: SquadMetric;
      target: number;
      durationDays: number;
      startDate: string;
      selfEmoji?: string;
    }) => {
      const id = `sq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();
      setState((prev) => {
        const selfMember: SquadMember = {
          id: `self-${id}`,
          name: prev.userName?.trim() || (prev.language === 'ar' ? 'أنا' : 'Me'),
          emoji: payload.selfEmoji || '🌟',
          progress: 0,
          streak: prev.streakCount || 0,
          cheers: 0,
          updatedAt: now,
          isSelf: true,
        };
        const nextChallenge: SquadChallenge = {
          id,
          title: payload.title.trim(),
          emoji: payload.emoji || '🏆',
          metric: payload.metric,
          target: Math.max(1, Number(payload.target) || 7),
          durationDays: Math.max(1, Math.min(365, Math.round(Number(payload.durationDays) || 7))),
          startDate: payload.startDate,
          createdAt: now,
          members: [selfMember],
        };
        return {
          ...prev,
          squadChallenges: [nextChallenge, ...(prev.squadChallenges || [])],
        };
      });
      return id;
    },
    []
  );

  const importSquadChallenge = useCallback((incoming: SquadChallenge, selfEmoji = '🌟') => {
    const now = new Date().toISOString();
    setState((prev) => {
      const list = prev.squadChallenges || [];
      const existing = list.find((c) => c.id === incoming.id);
      if (existing) {
        const mergedMembers = [...existing.members];
        incoming.members.forEach((m) => {
          const idx = mergedMembers.findIndex((em) => em.id === m.id || (!em.isSelf && em.name === m.name));
          if (idx >= 0 && !mergedMembers[idx].isSelf) {
            mergedMembers[idx] = {...mergedMembers[idx], ...m, isSelf: false};
          } else if (idx < 0) {
            mergedMembers.push({...m, isSelf: false});
          }
        });
        return {
          ...prev,
          squadChallenges: list.map((c) => (c.id === incoming.id ? {...c, members: mergedMembers} : c)),
        };
      }
      const selfMember: SquadMember = {
        id: `self-${incoming.id}-${Date.now().toString(36).slice(-3)}`,
        name: prev.userName?.trim() || (prev.language === 'ar' ? 'أنا' : 'Me'),
        emoji: selfEmoji,
        progress: 0,
        streak: prev.streakCount || 0,
        cheers: 0,
        updatedAt: now,
        isSelf: true,
      };
      return {
        ...prev,
        squadChallenges: [{...incoming, members: [selfMember, ...incoming.members]}, ...list],
      };
    });
  }, []);

  const deleteSquadChallenge = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      squadChallenges: (prev.squadChallenges || []).filter((c) => c.id !== id),
    }));
  }, []);

  const updateSquadSelfProgress = useCallback(
    (challengeId: string, progress: number, streak?: number, selfName?: string, selfEmoji?: string) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        squadChallenges: (prev.squadChallenges || []).map((c) => {
          if (c.id !== challengeId) return c;
          const nextMembers = c.members.map((m) =>
            m.isSelf
              ? {
                  ...m,
                  name: selfName?.trim() || prev.userName?.trim() || m.name,
                  emoji: selfEmoji || m.emoji,
                  progress: Number(Math.max(0, progress).toFixed(2)),
                  streak: typeof streak === 'number' ? Math.max(0, Math.round(streak)) : prev.streakCount || m.streak,
                  updatedAt: now,
                }
              : m
          );
          return {...c, members: nextMembers};
        }),
      }));
    },
    []
  );

  const upsertSquadFriendProgress = useCallback(
    (challengeId: string, friend: Omit<SquadMember, 'cheers' | 'isSelf'> & {cheers?: number}) => {
      setState((prev) => ({
        ...prev,
        squadChallenges: (prev.squadChallenges || []).map((c) => {
          if (c.id !== challengeId) return c;
          const idx = c.members.findIndex(
            (m) => !m.isSelf && (m.id === friend.id || m.name.trim().toLowerCase() === friend.name.trim().toLowerCase())
          );
          const nextMembers = [...c.members];
          if (idx >= 0) {
            nextMembers[idx] = {
              ...nextMembers[idx],
              name: friend.name.trim(),
              emoji: friend.emoji || nextMembers[idx].emoji,
              progress: Number(Math.max(0, friend.progress).toFixed(2)),
              streak: Math.max(0, Math.round(friend.streak)),
              updatedAt: friend.updatedAt || new Date().toISOString(),
            };
          } else {
            nextMembers.push({
              id: friend.id || `fr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              name: friend.name.trim(),
              emoji: friend.emoji || '🌟',
              progress: Number(Math.max(0, friend.progress).toFixed(2)),
              streak: Math.max(0, Math.round(friend.streak)),
              cheers: friend.cheers ?? 0,
              updatedAt: friend.updatedAt || new Date().toISOString(),
              isSelf: false,
            });
          }
          return {...c, members: nextMembers};
        }),
      }));
    },
    []
  );

  const removeSquadMember = useCallback((challengeId: string, memberId: string) => {
    setState((prev) => ({
      ...prev,
      squadChallenges: (prev.squadChallenges || []).map((c) =>
        c.id === challengeId ? {...c, members: c.members.filter((m) => m.id !== memberId || m.isSelf)} : c
      ),
    }));
  }, []);

  const sendSquadCheer = useCallback((challengeId: string, memberId: string, emoji: string) => {
    setState((prev) => ({
      ...prev,
      squadChallenges: (prev.squadChallenges || []).map((c) => {
        if (c.id !== challengeId) return c;
        return {
          ...c,
          members: c.members.map((m) =>
            m.id === memberId ? {...m, cheers: (m.cheers || 0) + 1, lastCheerEmoji: emoji} : m
          ),
        };
      }),
    }));
  }, []);

  const updateCoverStickerTransform = useCallback(
    (
      stickerId: string,
      patch: Partial<Pick<PlacedSticker, 'x' | 'y' | 'size' | 'rotate' | 'zIndex'>>
    ) => {
      setState((prev) => ({
        ...prev,
        journalCover: {
          ...prev.journalCover,
          stickers: (prev.journalCover?.stickers || []).map((s) =>
            s.id === stickerId ? {...s, ...patch} : s
          ),
        },
      }));
    },
    []
  );

  const removeCoverSticker = useCallback((stickerId: string) => {
    setState((prev) => ({
      ...prev,
      journalCover: {
        ...prev.journalCover,
        stickers: (prev.journalCover?.stickers || []).filter((s) => s.id !== stickerId),
      },
    }));
  }, []);

  const exportBackup = useCallback(() => {
    const nowIso = new Date().toISOString();
    const snapshot = {...state, lastBackupAt: nowIso};
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `2027-new-chapter-backup-${getTodayISO()}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setState((prev) => ({...prev, lastBackupAt: nowIso}));
  }, [state]);

  const importBackup = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppState;
      if (parsed && typeof parsed === 'object' && parsed.themeId && parsed.dailyHabits && typeof parsed.dailyHabits === 'object') {
        setState({...buildCleanState(), ...parsed});
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const exportSyncCode = useCallback(() => {
    const json = JSON.stringify(state);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return `CH27:${btoa(binary)}`;
  }, [state]);

  const importSyncCode = useCallback((rawCode: string) => {
    const cleaned = rawCode.trim();
    if (cleaned.startsWith('CH27Q:')) {
      try {
        const binary = atob(cleaned.slice(6));
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        const q = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, any>;
        if (!q || !q.theme) return false;
        setState((prev) => ({
          ...prev,
          language: q.lang === 'en' ? 'en' : 'ar',
          arabicTone: q.tone === 'msa' ? 'msa' : 'eg',
          arabicFont: q.font || prev.arabicFont,
          gender: q.gender === 'male' ? 'male' : 'female',
          userName: typeof q.name === 'string' ? q.name : prev.userName,
          chapterTitle: typeof q.title === 'string' ? q.title : prev.chapterTitle,
          themeId: q.theme || prev.themeId,
          wallpaperId: typeof q.wall === 'string' ? q.wall : prev.wallpaperId,
          nightMode: q.night === 1,
          customThemeColor: typeof q.cc === 'string' ? q.cc : undefined,
          weekStartDay: q.ws === 0 || q.ws === 1 || q.ws === 6 ? q.ws : prev.weekStartDay,
          profession: q.prof ?? prev.profession,
          professions: Array.isArray(q.profs) ? q.profs : prev.professions,
          userDream: typeof q.dream === 'string' ? q.dream : prev.userDream,
          enabledStarterHabits: Array.isArray(q.starter) ? q.starter : prev.enabledStarterHabits,
          enabledModules: q.mods && typeof q.mods === 'object' ? {...prev.enabledModules, ...q.mods} : prev.enabledModules,
          pinnedHabits: Array.isArray(q.pinned) ? q.pinned : prev.pinnedHabits,
          homeWidgets: q.hw && typeof q.hw === 'object' ? {...prev.homeWidgets, ...q.hw} : prev.homeWidgets,
          passportCoverColor: q.pColor || prev.passportCoverColor,
          customHabits: Array.isArray(q.ch)
            ? q.ch.map((h: Record<string, any>) => ({
                id: String(h.id),
                nameAr: String(h.a || ''),
                nameEn: String(h.e || h.a || ''),
                emoji: String(h.em || '✨'),
                target: Math.max(1, Number(h.t) || 1),
                unitAr: String(h.ua || 'مرة'),
                unitEn: String(h.ue || 'time'),
                progressStyle: h.ps || 'glow',
                frequency: h.f === 'weekly' ? 'weekly' : 'daily',
                color: h.c,
              }))
            : prev.customHabits,
          supplementsList: Array.isArray(q.sup)
            ? q.sup.map((s: Record<string, any>) => ({
                id: String(s.id),
                labelAr: String(s.a || ''),
                labelEn: String(s.e || s.a || ''),
                dose: String(s.d || ''),
                color: String(s.c || '#FF4DA6'),
                emoji: String(s.em || '💊'),
              }))
            : prev.supplementsList,
          onboarded: true,
        }));
        return true;
      } catch {
        return false;
      }
    }

    if (!cleaned.startsWith('CH27:')) return false;
    try {
      const binary = atob(cleaned.slice(5));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const parsed = JSON.parse(new TextDecoder().decode(bytes)) as AppState;
      if (parsed && parsed.themeId && parsed.dailyHabits) {
        setState({...buildCleanState(), ...parsed});
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const importFromExternalAI = useCallback((payload: ExternalAIImportPayload) => {
    const today = getTodayISO();
    const stamp = Date.now();
    let goalsCount = 0;
    let habitsCount = 0;
    let strengthsCount = 0;
    let compassUpdated = false;

    const importedGoals: UserGoal[] = Array.isArray(payload.goals)
      ? payload.goals
          .filter((g) => g && typeof g.title === 'string' && g.title.trim())
          .map((g, i) => ({
            id: `goal-ai-${stamp}-${i}`,
            title: String(g.title).trim(),
            encouragement: typeof g.encouragement === 'string' ? g.encouragement.trim() : '',
            createdAt: new Date().toISOString(),
            suggestedHabits: Array.isArray(g.suggestedHabits)
              ? g.suggestedHabits
                  .filter((sh) => sh && (sh.nameAr || sh.nameEn || sh.name))
                  .map((sh) => ({
                    nameAr: String(sh.nameAr || sh.name || sh.nameEn || '').trim(),
                    nameEn: String(sh.nameEn || sh.name || sh.nameAr || '').trim(),
                    emoji: String(sh.emoji || '✨').trim() || '✨',
                    target: Math.max(1, Math.round(Number(sh.target) || 1)),
                    unitAr: String(sh.unitAr || sh.unit || 'مرة').trim() || 'مرة',
                    unitEn: String(sh.unitEn || sh.unit || 'time').trim() || 'time',
                    frequency: sh.frequency === 'weekly' ? 'weekly' : 'daily',
                    progressStyle:
                      sh.progressStyle === 'fill' || sh.progressStyle === 'glow'
                        ? sh.progressStyle
                        : 'ring',
                  }))
              : [],
          }))
      : [];
    goalsCount = importedGoals.length;

    const importedHabits: CustomHabit[] = Array.isArray(payload.habits)
      ? payload.habits
          .filter((h) => h && (h.nameAr || h.nameEn || h.name))
          .map((h, i) => ({
            id: `ch-ai-${stamp}-${i}`,
            nameAr: String(h.nameAr || h.name || h.nameEn || '').trim(),
            nameEn: String(h.nameEn || h.name || h.nameAr || '').trim(),
            emoji: String(h.emoji || '🌱').trim() || '🌱',
            target: Math.max(1, Math.round(Number(h.target) || 1)),
            unitAr: String(h.unitAr || h.unit || 'مرة').trim() || 'مرة',
            unitEn: String(h.unitEn || h.unit || 'time').trim() || 'time',
            frequency: h.frequency === 'weekly' ? 'weekly' : 'daily',
            progressStyle:
              h.progressStyle === 'fill' || h.progressStyle === 'glow'
                ? h.progressStyle
                : 'ring',
          }))
      : [];
    habitsCount = importedHabits.length;

    const importedStrengths: StrengthCard[] = Array.isArray(payload.strengths)
      ? payload.strengths
          .filter((s) => s && (s.strength || s.name))
          .map((s, i) => ({
            id: `str-ai-${stamp}-${i}`,
            strength: String(s.strength || s.name || '').trim(),
            emoji: String(s.emoji || '🏆').trim() || '🏆',
            evidence:
              String(s.evidence || '').trim() ||
              'Imported from previous AI reflection / مستورد من محادثات سابقة',
            date: today,
            source: 'ai' as const,
          }))
      : [];
    strengthsCount = importedStrengths.length;

    const compassPatch: Partial<PersonalCompass> = {};
    if (payload.compass && typeof payload.compass === 'object') {
      const keys: (keyof PersonalCompass)[] = [
        'coreValue',
        'strengthUsed',
        'interestToExplore',
        'skillToLearn',
        'tinyHabit7d',
      ];
      keys.forEach((k) => {
        const val = payload.compass?.[k];
        if (typeof val === 'string' && val.trim()) {
          compassPatch[k] = val.trim();
          compassUpdated = true;
        }
      });
    }

    setState((prev) => ({
      ...prev,
      goals: [...importedGoals, ...prev.goals],
      customHabits: [...prev.customHabits, ...importedHabits],
      strengthCards: [...importedStrengths, ...prev.strengthCards],
      compass: compassUpdated ? {...prev.compass, ...compassPatch} : prev.compass,
    }));

    return {goalsCount, habitsCount, strengthsCount, compassUpdated};
  }, []);

  return {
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
    exportSyncCode,
    importSyncCode,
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
    addCustomJarChallenge,
    deleteCustomJarChallenge,
    addBucketItem,
    toggleBucketItem,
    deleteBucketItem,
    savePodcastRecommendations,
    addHabitTrial,
    toggleHabitTrialDay,
    adoptHabitTrial,
    archiveHabitTrial,
    deleteHabitTrial,
    saveSmartInsights,
    addSparks,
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
    addJournalPhoto,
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
  };
}

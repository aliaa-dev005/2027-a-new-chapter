import React, {useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';
import {apiFetch} from '../utils/apiKeys';
import {
  Bell,
  CalendarHeart,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  FolderKanban,
  Footprints,
  Loader2,
  Mic,
  Pencil,
  Pin,
  Plus,
  Snowflake,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {downloadEventAsIcs} from '../utils/calendarIcs';
import {HABIT_COLOR_PRESETS, getContrastingTextColor, hexToRgbTuple} from '../utils/colorUtils';
import type {
  AgendaEvent,
  AppState,
  CustomHabit,
  DailyHabits,
  GoalPlanHabit,
  HabitPace,
  HabitProgressStyle,
  MoodKey,
  ReminderVibe,
  SupplementItem,
  ThemeWorld,
  UserGoal,
  VacationPeriod,
} from '../types';
import {
  CYCLE_SYMPTOMS,
  HABIT_EMOJI_CATEGORIES,
  PILL_COLORS,
  PILL_EMOJIS,
  getCopy,
} from '../i18n';
import {addDaysISO, getCycleInfo, isEventCompletedOnDate, isEventScheduledOnDate} from '../store/useAppStore';
import {triggerLocalNotification} from '../hooks/usePWA';

interface TodayViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  habits: DailyHabits;
  onUpdateHabits: (dateISO: string, patch: Partial<DailyHabits>) => void;
  onIncrementCustom: (dateISO: string, id: string, max: number) => void;
  onAddCustomHabit: (habit: Omit<CustomHabit, 'id'>) => void;
  onUpdateCustomHabit: (id: string, patch: Partial<Omit<CustomHabit, 'id'>>) => void;
  onDeleteCustomHabit: (id: string) => void;
  onAddSupplement: (item: Omit<SupplementItem, 'id'>) => void;
  onDeleteSupplement: (id: string) => void;
  onAddGoal: (goal: Omit<UserGoal, 'id' | 'createdAt'>) => void;
  onDeleteGoal: (id: string) => void;
  onAdoptGoalHabit: (goalId: string, habitIdx: number, habit: GoalPlanHabit, groupName?: string) => void;
  onAddAllGoalHabits: (goalId: string) => void;
  onTogglePinHabit: (habitKey: string) => boolean;
  onSetMood: (dateISO: string, mood: MoodKey) => void;
  onSaveJournalEntry: (entry: {text: string; mood: MoodKey; moodEmoji: string}) => void;
  onActivateFreeze: (dateISO: string, reason: string) => boolean;
  onFreezeSingleHabit: (
    dateISO: string,
    habitKey: string,
    habitLabel: string,
    habitEmoji: string,
    reason: string
  ) => boolean;
  onToggleLowEnergyDay: (dateISO: string) => void;
  onAddVacation: (period: Omit<VacationPeriod, 'id'>) => void;
  onDeleteVacation: (id: string) => void;
  onAddEvent: (ev: Omit<AgendaEvent, 'id' | 'completed'>) => void;
  onToggleEvent: (id: string, dateISO?: string) => void;
  onUpdateEventTitle: (id: string, title: string) => void;
  onDeleteEvent: (id: string) => void;
  onUpdateCycle: (patch: Partial<AppState['cycle']>) => void;
  onTranscribeAudio: (blob: Blob) => Promise<string>;
  onOpenTryNew?: () => void;
  unlockedStickers?: string[];
  onSetCalendarSticker?: (dateISO: string, emoji?: string) => void;
}

const CATEGORY_LABEL = {
  workout: {ar: 'تمرين', en: 'Workout', icon: '🏋️', color: '#00A878'},
  study: {ar: 'مذاكرة', en: 'Study', icon: '📚', color: '#7B2CBF'},
  appointment: {ar: 'موعد', en: 'Appointment', icon: '📅', color: '#0077FF'},
  exam: {ar: 'امتحان', en: 'Exam', icon: '📝', color: '#E63946'},
  personal: {ar: 'شخصي', en: 'Personal', icon: '✨', color: '#FB8500'},
};

const WEEKDAY_CHIPS = [
  {jsDay: 6, ar: 'السبت', shortAr: 'س', en: 'Sat'},
  {jsDay: 0, ar: 'الأحد', shortAr: 'ح', en: 'Sun'},
  {jsDay: 1, ar: 'الإثنين', shortAr: 'ن', en: 'Mon'},
  {jsDay: 2, ar: 'الثلاثاء', shortAr: 'ث', en: 'Tue'},
  {jsDay: 3, ar: 'الأربعاء', shortAr: 'ر', en: 'Wed'},
  {jsDay: 4, ar: 'الخميس', shortAr: 'خ', en: 'Thu'},
  {jsDay: 5, ar: 'الجمعة', shortAr: 'ج', en: 'Fri'},
];

const REMINDER_VIBES: Array<{id: ReminderVibe; emoji: string; labelAr: string; labelEn: string}> = [
  {id: 'motivational', emoji: '💪', labelAr: 'حماسي', labelEn: 'Motivational'},
  {id: 'playful', emoji: '😂', labelAr: 'مرح', labelEn: 'Playful'},
  {id: 'gentle', emoji: '✨', labelAr: 'هادئ', labelEn: 'Gentle'},
];

function buildReminderPresetMessage(
  vibe: ReminderVibe,
  habitTitle: string,
  isAr: boolean,
  isF: boolean
): string {
  const cleanTitle = habitTitle.trim() || (isAr ? 'عادتك' : 'your habit');
  if (isAr) {
    if (vibe === 'playful') {
      return isF
        ? `إنتِ هتسيبي ${cleanTitle} ولا إيه؟ قومي يلا 😂`
        : `إنت هتسيب ${cleanTitle} ولا إيه؟ قوم يلا 😂`;
    }
    if (vibe === 'gentle') {
      return isF
        ? `لحظة لطيفة لنفسكِ: وقت ${cleanTitle} ✨`
        : `لحظة لطيفة لنفسك: وقت ${cleanTitle} ✨`;
    }
    return isF
      ? `يلا يا بطلة! وقت ${cleanTitle} 💪`
      : `يلا يا بطل! وقت ${cleanTitle} 💪`;
  }
  if (vibe === 'playful') return `Hey! Don't ghost "${cleanTitle}" today 😂`;
  if (vibe === 'gentle') return `A gentle moment for yourself: time for "${cleanTitle}" ✨`;
  return `Let's go champ! Time for "${cleanTitle}" 💪`;
}

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  theme,
  todayISO,
  habits,
  onUpdateHabits,
  onIncrementCustom,
  onAddCustomHabit,
  onUpdateCustomHabit,
  onDeleteCustomHabit,
  onAddSupplement,
  onDeleteSupplement,
  onAddGoal,
  onDeleteGoal,
  onAdoptGoalHabit,
  onAddAllGoalHabits,
  onTogglePinHabit,
  onSetMood,
  onSaveJournalEntry,
  onActivateFreeze,
  onFreezeSingleHabit,
  onToggleLowEnergyDay,
  onAddVacation,
  onDeleteVacation,
  onAddEvent,
  onToggleEvent,
  onUpdateEventTitle,
  onDeleteEvent,
  onUpdateCycle,
  onTranscribeAudio,
  onOpenTryNew,
  unlockedStickers,
  onSetCalendarSticker,
}) => {
  const c = getCopy(state.language, state.gender, state.userName, state.arabicTone);
  const isAr = state.language === 'ar';
  const isF = state.gender === 'female';
  const cycleInfo = getCycleInfo(state, todayISO);
  const [showTodayStickerPicker, setShowTodayStickerPicker] = useState(false);
  const [dismissedAutoDate, setDismissedAutoDate] = useState<string | null>(null);
  const isAutoSuggested = cycleInfo.isRestSuggested && dismissedAutoDate !== todayISO;
  const isScheduledRest = cycleInfo.isScheduledRest;
  const isLowEnergy = cycleInfo.isLowEnergyManual || isAutoSuggested || isScheduledRest;

  const waterTarget = isLowEnergy ? 1 : 8;
  const quranTarget = isLowEnergy ? 1 : 4;
  const stepsTarget = isLowEnergy ? 500 : 8000;

  // Scheduled Rest / Vacation Modal
  const [showVacationModal, setShowVacationModal] = useState(false);
  const [vacLabel, setVacLabel] = useState(isAr ? 'إجازة / سفر' : 'Vacation / Rest');
  const [vacStart, setVacStart] = useState(todayISO);
  const [vacEnd, setVacEnd] = useState(todayISO);

  const handleToggleUnifiedLowEnergy = () => {
    if (isLowEnergy) {
      if (cycleInfo.isLowEnergyManual) {
        onToggleLowEnergyDay(todayISO);
      }
      if (state.cycle.manualRestMode) {
        onUpdateCycle({manualRestMode: false});
      }
      if (cycleInfo.isRestSuggested) {
        setDismissedAutoDate(todayISO);
      }
    } else {
      setDismissedAutoDate(null);
      if (!state.lowEnergyDates.includes(todayISO)) {
        onToggleLowEnergyDay(todayISO);
      }
    }
  };

  // Streak Freeze modal (supports both single-habit freeze and full-day freeze)
  const [showFreezeModal, setShowFreezeModal] = useState(false);
  const [freezeTarget, setFreezeTarget] = useState<{
    key: string;
    label: string;
    emoji: string;
  } | null>(null);
  const [freezeReason, setFreezeReason] = useState('');
  const [isRecordingFreeze, setIsRecordingFreeze] = useState(false);
  const [isTranscribingFreeze, setIsTranscribingFreeze] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const frozenHabitsToday = state.frozenHabitsByDate?.[todayISO] || [];
  const isHabitFrozenToday = (key: string) =>
    state.frozenDates.includes(todayISO) || frozenHabitsToday.includes(key);

  const openSingleHabitFreeze = (key: string, label: string, emoji: string) => {
    setFreezeTarget({key, label, emoji});
    setFreezeReason('');
    setShowFreezeModal(true);
  };

  const computeSingleHabitStreak = (key: string, customTarget?: number): number => {
    let count = 0;
    const checkDoneOn = (iso: string): boolean => {
      if (state.frozenDates.includes(iso)) return true;
      if ((state.frozenHabitsByDate?.[iso] || []).includes(key)) return true;
      if ((state.vacationPeriods || []).some((vp) => iso >= vp.startDate && iso <= vp.endDate)) return true;
      const dh = state.dailyHabits[iso];
      if (!dh) return false;
      if (key === 'water') return dh.water >= 1;
      if (key === 'quran') return dh.quranPages >= 1;
      if (key === 'steps') return dh.steps >= 500;
      if (key === 'supplements') return state.supplementsList.length > 0 && (dh.supplements?.length ?? 0) >= state.supplementsList.length;
      return (dh.custom?.[key] ?? 0) >= Math.max(1, customTarget ?? 1);
    };
    const startOffset = checkDoneOn(todayISO) ? 0 : 1;
    for (let i = startOffset; i < 365; i += 1) {
      const iso = addDaysISO(todayISO, -i);
      if (checkDoneOn(iso)) count += 1;
      else break;
    }
    return count;
  };

  // Custom Habit Create / Edit modal
  const [showHabitModal, setShowHabitModal] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [habitName, setHabitName] = useState('');
  const [habitEmoji, setHabitEmoji] = useState('🏃');
  const [emojiCatId, setEmojiCatId] = useState(HABIT_EMOJI_CATEGORIES[0].id);
  const [habitTarget, setHabitTarget] = useState(1);
  const [habitLowTarget, setHabitLowTarget] = useState(1);
  const [habitUnit, setHabitUnit] = useState(isAr ? 'مرة' : 'time');
  const [habitStyle, setHabitStyle] = useState<HabitProgressStyle>('ring');
  const [habitColor, setHabitColor] = useState<string>('');
  const [habitGroup, setHabitGroup] = useState<string>('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [pinNotice, setPinNotice] = useState('');
  const [useTinyRecipe, setUseTinyRecipe] = useState(false);
  const [recipeAnchor, setRecipeAnchor] = useState('');
  const [recipeMicro, setRecipeMicro] = useState('');
  const [recipeCelebration, setRecipeCelebration] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('20:00');
  const [reminderVibe, setReminderVibe] = useState<ReminderVibe>('motivational');
  const [reminderMessage, setReminderMessage] = useState('');
  const [reminderMessageAlt, setReminderMessageAlt] = useState('');
  const [reminderTestMsg, setReminderTestMsg] = useState('');

  // Dynamic Supplement Manager modal
  const [showSuppModal, setShowSuppModal] = useState(false);
  const [suppName, setSuppName] = useState('');
  const [suppDose, setSuppDose] = useState('');
  const [suppColor, setSuppColor] = useState(PILL_COLORS[0]);
  const [suppEmoji, setSuppEmoji] = useState(PILL_EMOJIS[0]);

  // AI Goal-to-Habits Generator state
  const [goalInput, setGoalInput] = useState('');
  const [goalPace, setGoalPace] = useState<HabitPace>('medium');
  const [goalBusy, setGoalBusy] = useState(false);
  const [goalError, setGoalError] = useState('');

  // Agenda Event modal
  const [showEventModal, setShowEventModal] = useState(false);
  const [newEvTitle, setNewEvTitle] = useState('');
  const [newEvTime, setNewEvTime] = useState('16:00');
  const [newEvCat, setNewEvCat] = useState<AgendaEvent['category']>('workout');
  const [newEvRecurring, setNewEvRecurring] = useState(false);
  const [newEvDays, setNewEvDays] = useState<number[]>([]);

  const todayEvents = state.agendaEvents
    .filter((e) => isEventScheduledOnDate(e, todayISO))
    .sort((a, b) => a.time.localeCompare(b.time));
  const todayJournal = state.journalEntries.filter((j) => j.date === todayISO);
  const isFrozenToday = state.frozenDates.includes(todayISO);
  const currentMood = state.moodByDate[todayISO] ?? 'joyful';

  const burst = () => {
    confetti({
      particleCount: 40,
      spread: 62,
      origin: {y: 0.72},
      colors: [theme.primary, theme.secondary, '#FFD166', '#FFFFFF'],
    });
  };

  const handleWaterTap = () => {
    const next = habits.water >= waterTarget ? 0 : habits.water + 1;
    onUpdateHabits(todayISO, {water: next});
    if (next === waterTarget) burst();
  };

  const handleQuranTap = () => {
    const next = habits.quranPages >= quranTarget ? 0 : habits.quranPages + 1;
    onUpdateHabits(todayISO, {quranPages: next});
    if (next === quranTarget) burst();
  };

  const toggleSupplement = (id: string) => {
    const exists = habits.supplements.includes(id);
    const next = exists ? habits.supplements.filter((s) => s !== id) : [...habits.supplements, id];
    onUpdateHabits(todayISO, {supplements: next});
    if (!exists && state.supplementsList.length > 0 && state.supplementsList.every((s) => next.includes(s.id))) {
      burst();
    }
  };

  const handleStepsAdd = (delta: number) => {
    const next = Math.max(0, Math.min(20000, habits.steps + delta));
    onUpdateHabits(todayISO, {steps: next});
    if (habits.steps < stepsTarget && next >= stepsTarget) burst();
  };

  const openCreateHabit = () => {
    setEditingHabitId(null);
    setHabitName('');
    setHabitEmoji('🏃');
    setHabitTarget(1);
    setHabitLowTarget(1);
    setHabitUnit(isAr ? 'مرة' : 'time');
    setHabitStyle('ring');
    setHabitColor('');
    setHabitGroup('');
    setUseTinyRecipe(false);
    setRecipeAnchor('');
    setRecipeMicro('');
    setRecipeCelebration('');
    setReminderEnabled(false);
    setReminderTime('20:00');
    setReminderVibe('motivational');
    setReminderMessage('');
    setReminderMessageAlt('');
    setReminderTestMsg('');
    setShowHabitModal(true);
  };

  const openEditHabit = (h: CustomHabit) => {
    setEditingHabitId(h.id);
    setHabitName(isAr ? h.nameAr : h.nameEn);
    setHabitEmoji(h.emoji);
    setHabitTarget(h.target);
    setHabitLowTarget(h.lowEnergyTarget ?? Math.max(1, Math.ceil(h.target / 2)));
    setHabitUnit(isAr ? h.unitAr : h.unitEn);
    setHabitStyle(h.progressStyle || 'ring');
    setHabitColor(h.color || '');
    setHabitGroup(h.groupName || '');
    setUseTinyRecipe(Boolean(h.recipe));
    setRecipeAnchor(h.recipe?.anchor || '');
    setRecipeMicro(h.recipe?.microStep || '');
    setRecipeCelebration(h.recipe?.celebration || '');
    setReminderEnabled(Boolean(h.reminderEnabled));
    setReminderTime(h.reminderTime || '20:00');
    setReminderVibe(h.reminderVibe || 'motivational');
    setReminderMessage(h.reminderMessage || '');
    setReminderMessageAlt(h.reminderMessageAlt || '');
    setReminderTestMsg('');
    setShowHabitModal(true);
  };

  const handleSelectReminderVibe = (vibe: ReminderVibe) => {
    setReminderVibe(vibe);
    const title = habitName.trim() || recipeMicro.trim();
    setReminderMessage(buildReminderPresetMessage(vibe, title, isAr, isF));
  };

  const handleTestHabitReminder = async () => {
    const title = habitName.trim() || recipeMicro.trim() || (isAr ? 'عادتي الجديدة' : 'My Habit');
    const candidates = [reminderMessage.trim(), reminderMessageAlt.trim()].filter(Boolean);
    const body =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : buildReminderPresetMessage(reminderVibe, title, isAr, isF);
    const ok = await triggerLocalNotification(`${habitEmoji} ${title}`, body);
    setReminderTestMsg(
      ok
        ? isAr
          ? 'تم إرسال إشعار تجريبي!'
          : 'Test notification sent!'
        : isAr
          ? 'اسمح بالإشعارات من المتصفح أولاً.'
          : 'Allow browser notifications first.'
    );
    window.setTimeout(() => setReminderTestMsg(''), 3500);
  };

  const submitCustomHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedName = habitName.trim() || recipeMicro.trim();
    if (!resolvedName) return;
    const recipe =
      useTinyRecipe && (recipeAnchor.trim() || recipeMicro.trim() || recipeCelebration.trim())
        ? {
            anchor: recipeAnchor.trim(),
            microStep: recipeMicro.trim() || resolvedName,
            celebration: recipeCelebration.trim() || (isAr ? 'ابتسامة ونفس عميق' : 'a proud smile'),
          }
        : undefined;
    const payload = {
      nameAr: resolvedName,
      nameEn: resolvedName,
      emoji: habitEmoji,
      target: Math.max(1, habitTarget),
      lowEnergyTarget: Math.max(1, Math.min(Math.max(1, habitTarget), habitLowTarget || 1)),
      unitAr: habitUnit.trim() || 'مرة',
      unitEn: habitUnit.trim() || 'time',
      progressStyle: habitStyle,
      color: habitColor || undefined,
      groupName: habitGroup.trim() || undefined,
      frequency: 'daily' as const,
      recipe,
      reminderEnabled,
      reminderTime: reminderEnabled ? reminderTime : undefined,
      reminderVibe: reminderEnabled ? reminderVibe : undefined,
      reminderMessage:
        reminderEnabled
          ? reminderMessage.trim() ||
            buildReminderPresetMessage(reminderVibe, resolvedName, isAr, isF)
          : undefined,
      reminderMessageAlt:
        reminderEnabled && reminderMessageAlt.trim() ? reminderMessageAlt.trim() : undefined,
    };
    if (editingHabitId) {
      onUpdateCustomHabit(editingHabitId, payload);
    } else {
      onAddCustomHabit(payload);
    }
    setShowHabitModal(false);
  };

  const submitSupplement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!suppName.trim()) return;
    onAddSupplement({
      labelAr: suppName.trim(),
      labelEn: suppName.trim(),
      dose: suppDose.trim() || (isAr ? '1 جرعة' : '1 dose'),
      color: suppColor,
      emoji: suppEmoji,
    });
    setSuppName('');
    setSuppDose('');
    setShowSuppModal(false);
  };

  const handleGenerateGoalHabits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalInput.trim() || goalBusy) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setGoalError(
        isAr
          ? 'أنت حالياً أوفلاين 📴 — ميزة توليد العادات بالذكاء الاصطناعي محتاجة نت، لكن كل عاداتك وتدوينك شغالين عادي بدون نت!'
          : 'You are currently offline 📴 — AI habit generation needs internet, while all your tracking & journaling keep working offline!'
      );
      return;
    }
    setGoalBusy(true);
    setGoalError('');
    try {
      const res = await apiFetch('/api/goals/generate-habits', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          goal: goalInput.trim(),
          pace: goalPace,
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate habits.');
      onAddGoal({
        title: goalInput.trim(),
        encouragement: data.encouragement || '',
        suggestedHabits: Array.isArray(data.habits) ? data.habits : [],
      });
      setGoalInput('');
      burst();
    } catch (err) {
      setGoalError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setGoalBusy(false);
    }
  };

  const toggleFreezeMic = async () => {
    if (isRecordingFreeze) {
      mediaRecorderRef.current?.stop();
      setIsRecordingFreeze(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, {type: rec.mimeType || 'audio/webm'});
        setIsTranscribingFreeze(true);
        try {
          const text = await onTranscribeAudio(blob);
          if (text) setFreezeReason((prev) => (prev ? `${prev} ${text}` : text));
        } finally {
          setIsTranscribingFreeze(false);
        }
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setIsRecordingFreeze(true);
    } catch {
      // Mic declined
    }
  };

  const submitFreeze = () => {
    if (!freezeReason.trim()) return;
    const ok = freezeTarget
      ? onFreezeSingleHabit(
          todayISO,
          freezeTarget.key,
          freezeTarget.label,
          freezeTarget.emoji,
          freezeReason
        )
      : onActivateFreeze(todayISO, freezeReason);
    if (ok) {
      setFreezeReason('');
      setFreezeTarget(null);
      setShowFreezeModal(false);
    }
  };

  const toggleEventDay = (jsDay: number) => {
    setNewEvDays((prev) =>
      prev.includes(jsDay) ? prev.filter((d) => d !== jsDay) : [...prev, jsDay]
    );
  };

  const submitEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvTitle.trim()) return;
    const isRecurring = newEvRecurring && newEvDays.length > 0;
    onAddEvent({
      title: newEvTitle.trim(),
      date: todayISO,
      time: newEvTime,
      category: newEvCat,
      isRecurring,
      daysOfWeek: isRecurring ? newEvDays : undefined,
      completedDates: isRecurring ? [] : undefined,
    });
    setNewEvTitle('');
    setNewEvRecurring(false);
    setNewEvDays([]);
    setShowEventModal(false);
  };

  const waterPct = Math.min(100, Math.round((habits.water / waterTarget) * 100));
  const quranPct = Math.min(100, Math.round((habits.quranPages / quranTarget) * 100));
  const stepsPct = Math.min(100, Math.round((habits.steps / stepsTarget) * 100));
  const ringCircumference = 2 * Math.PI * 38;
  const ringOffset = ringCircumference * (1 - stepsPct / 100);
  const takenCount = state.supplementsList.filter((s) => habits.supplements.includes(s.id)).length;

  const formattedDate = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const activeEmojiCategory =
    HABIT_EMOJI_CATEGORIES.find((cat) => cat.id === emojiCatId) ?? HABIT_EMOJI_CATEGORIES[0];

  const pinnedHabitsList = state.pinnedHabits || [];
  const pinnedSet = new Set(pinnedHabitsList);
  const existingGroupNames = Array.from(
    new Set(
      state.customHabits
        .map((h) => h.groupName?.trim())
        .filter((g): g is string => Boolean(g))
    )
  );
  const handleTogglePin = (key: string) => {
    const ok = onTogglePinHabit(key);
    if (!ok) {
      setPinNotice(
        isAr
          ? 'تقدر تثبّت لحد 5 عادات مميزة بس 📌'
          : 'You can pin up to 5 featured habits 📌'
      );
      window.setTimeout(() => setPinNotice(''), 3000);
    }
  };
  const toggleGroupCollapsed = (group: string) => {
    setCollapsedGroups((prev) => ({...prev, [group]: !prev[group]}));
  };

  type UnifiedHabitKey = 'water' | 'quran' | 'supplements' | 'steps';
  const enabledBuiltIns: UnifiedHabitKey[] = [];
  if (state.enabledStarterHabits.includes('water')) enabledBuiltIns.push('water');
  if (state.enabledStarterHabits.includes('quran')) enabledBuiltIns.push('quran');
  if (state.enabledModules.supplements) enabledBuiltIns.push('supplements');
  if (state.enabledStarterHabits.includes('steps')) enabledBuiltIns.push('steps');

  const ungroupedCustomHabits = state.customHabits.filter((h) => !h.groupName?.trim());
  const groupedCustomMap = new Map<string, CustomHabit[]>();
  for (const h of state.customHabits) {
    const g = h.groupName?.trim();
    if (!g) continue;
    const arr = groupedCustomMap.get(g) || [];
    arr.push(h);
    groupedCustomMap.set(g, arr);
  }
  const groupedEntries = Array.from(groupedCustomMap.entries());

  const pinnedBuiltIns = enabledBuiltIns.filter((k) => pinnedSet.has(k));
  const unpinnedBuiltIns = enabledBuiltIns.filter((k) => !pinnedSet.has(k));
  const pinnedCustomHabits = state.customHabits.filter((h) => pinnedSet.has(h.id));
  const unpinnedUngroupedCustom = ungroupedCustomHabits.filter((h) => !pinnedSet.has(h.id));
  const totalPinnedCount = pinnedBuiltIns.length + pinnedCustomHabits.length;

  const renderBuiltInFeatured = (key: UnifiedHabitKey) => {
    if (key === 'water') {
      const waterFrozen = isHabitFrozenToday('water');
      const waterStreak = computeSingleHabitStreak('water');
      return (
        <motion.div
          key="feat-water"
          whileHover={{y: -3}}
          className="glass-card rounded-3xl p-5 text-start flex flex-col justify-between min-h-[224px] relative overflow-hidden"
          style={{border: waterFrozen ? '1.5px solid rgba(56, 189, 248, 0.7)' : `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
        >
          <button type="button" onClick={handleWaterTap} aria-label={c.water} className="absolute inset-0 z-0 cursor-pointer" />
          <div className="flex items-start justify-between w-full relative z-10 pointer-events-none">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold">{c.water}</h2>
              <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
                {habits.water} / {waterTarget} {c.glasses}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleTogglePin('water'); }}
                title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                aria-label={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                style={{backgroundColor: theme.primary, color: theme.onPrimary}}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              {waterFrozen ? (
                <span className="w-7 h-7 rounded-lg flex items-center justify-center text-sky-400" style={{backgroundColor: 'rgba(56,189,248,0.18)'}}>
                  <Snowflake className="w-3.5 h-3.5" />
                </span>
              ) : (
                <button
                  type="button"
                  disabled={state.streakFreezesLeft <= 0 || isScheduledRest}
                  onClick={(e) => { e.stopPropagation(); openSingleHabitFreeze('water', c.water, '💧'); }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 hover:text-sky-500 cursor-pointer disabled:opacity-25"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="text-xl" aria-hidden="true">💧</span>
            </div>
          </div>
          <div className="relative mx-auto my-3 h-28 w-24 rounded-3xl overflow-hidden border-2 border-white/75 bg-white/30 shadow-inner pointer-events-none">
            <motion.div
              className="absolute inset-x-0 bottom-0"
              initial={false}
              animate={{height: `${waterPct}%`}}
              transition={{type: 'spring', stiffness: 120, damping: 18}}
              style={{background: 'linear-gradient(180deg, #00C2FF 0%, #0077FF 100%)'}}
            >
              <svg className="animate-wave absolute -top-3 left-0 w-[200%] h-4 opacity-80" viewBox="0 0 240 20" preserveAspectRatio="none">
                <path d="M0 10 Q30 0 60 10 T120 10 T180 10 T240 10 L240 20 L0 20 Z" fill="#00C2FF" />
              </svg>
              <svg className="animate-wave-slow absolute -top-2.5 left-0 w-[200%] h-3.5 opacity-60" viewBox="0 0 240 20" preserveAspectRatio="none">
                <path d="M0 10 Q30 20 60 10 T120 10 T180 10 T240 10 L240 20 L0 20 Z" fill="#90E0EF" />
              </svg>
            </motion.div>
            <div className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-white drop-shadow">{waterPct}%</div>
          </div>
          <div className="flex items-center justify-between gap-2 relative z-10 pointer-events-none">
            <p className="text-[11px] font-medium truncate" style={{color: waterFrozen ? '#0284C7' : 'var(--theme-muted)'}}>
              {waterFrozen ? (isAr ? '❄️ مجمّدة النهاردة' : '❄️ Frozen today') : habits.water >= waterTarget ? c.waterDone : c.waterTap}
            </p>
            {waterStreak > 0 && (
              <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: waterFrozen ? '#0EA5E9' : theme.primary}}>
                {waterFrozen ? '❄️' : '🔥'} {waterStreak}
              </span>
            )}
          </div>
        </motion.div>
      );
    }

    if (key === 'quran') {
      const quranFrozen = isHabitFrozenToday('quran');
      const quranStreak = computeSingleHabitStreak('quran');
      return (
        <motion.div
          key="feat-quran"
          whileHover={{y: -3}}
          className="glass-card rounded-3xl p-5 text-start flex flex-col justify-between min-h-[224px] relative overflow-hidden"
          style={{border: quranFrozen ? '1.5px solid rgba(56, 189, 248, 0.7)' : `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
        >
          <button type="button" onClick={handleQuranTap} aria-label={c.quran} className="absolute inset-0 z-0 cursor-pointer" />
          <div className="flex items-start justify-between w-full relative z-10 pointer-events-none">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold">{c.quran}</h2>
              <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
                {habits.quranPages} / {quranTarget} {c.pages}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleTogglePin('quran'); }}
                title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                style={{backgroundColor: theme.primary, color: theme.onPrimary}}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              {quranFrozen ? (
                <span className="w-7 h-7 rounded-lg flex items-center justify-center text-sky-400" style={{backgroundColor: 'rgba(56,189,248,0.18)'}}>
                  <Snowflake className="w-3.5 h-3.5" />
                </span>
              ) : (
                <button
                  type="button"
                  disabled={state.streakFreezesLeft <= 0 || isScheduledRest}
                  onClick={(e) => { e.stopPropagation(); openSingleHabitFreeze('quran', c.quran, '📖'); }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 hover:text-sky-500 cursor-pointer disabled:opacity-25"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="text-xl" aria-hidden="true">🌙</span>
            </div>
          </div>
          <div className="relative mx-auto my-3 flex items-center justify-center h-28 w-28 pointer-events-none">
            <motion.div
              animate={{opacity: 0.16 + (quranPct / 100) * 0.52, scale: 0.85 + (quranPct / 100) * 0.32}}
              transition={{type: 'spring', stiffness: 100, damping: 16}}
              className="absolute inset-0 rounded-full blur-2xl"
              style={{background: `radial-gradient(circle, #FFD166 0%, ${theme.primary} 70%)`}}
            />
            <motion.div
              animate={{scale: habits.quranPages > 0 ? 1.06 : 0.98}}
              className="relative z-10 flex h-20 w-20 items-center justify-center rounded-2xl text-4xl"
              style={{
                backgroundColor: `rgba(255, 209, 102, ${0.18 + (quranPct / 100) * 0.30})`,
                boxShadow: quranPct > 0 ? `0 0 ${12 + quranPct * 0.28}px rgba(255, 209, 102, ${0.25 + quranPct * 0.005})` : 'none',
              }}
            >
              📖
            </motion.div>
          </div>
          <div className="flex items-center justify-between gap-2 relative z-10 pointer-events-none">
            <p className="text-[11px] font-medium truncate" style={{color: quranFrozen ? '#0284C7' : 'var(--theme-muted)'}}>
              {quranFrozen ? (isAr ? '❄️ مجمّدة النهاردة' : '❄️ Frozen today') : quranPct === 100 ? c.quranDone : c.quranTap}
            </p>
            {quranStreak > 0 && (
              <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: quranFrozen ? '#0EA5E9' : theme.primary}}>
                {quranFrozen ? '❄️' : '🔥'} {quranStreak}
              </span>
            )}
          </div>
        </motion.div>
      );
    }

    if (key === 'supplements') {
      const suppFrozen = isHabitFrozenToday('supplements');
      const suppStreak = computeSingleHabitStreak('supplements');
      return (
        <div
          key="feat-supplements"
          className="glass-card rounded-3xl p-5 flex flex-col justify-between min-h-[224px] gap-2"
          style={{border: suppFrozen ? '1.5px solid rgba(56, 189, 248, 0.7)' : `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold leading-snug">{c.supplements}</h2>
              <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
                {takenCount} / {state.supplementsList.length}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleTogglePin('supplements')}
                title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                style={{backgroundColor: theme.primary, color: theme.onPrimary}}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowSuppModal(true)}
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
                title={c.addSupplement}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="space-y-1.5 max-h-[120px] overflow-y-auto pe-0.5">
            {state.supplementsList.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'اضغط + لإضافة أول مكمل' : 'Tap + to add supplement'}
              </p>
            ) : (
              state.supplementsList.map((sup) => {
                const checked = habits.supplements.includes(sup.id);
                return (
                  <div key={sup.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleSupplement(sup.id)}
                      className="flex-1 min-h-[36px] rounded-xl px-2.5 flex items-center justify-between gap-2 text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: checked ? sup.color : 'var(--theme-soft)',
                        color: checked ? getContrastingTextColor(sup.color) : 'var(--theme-ink)',
                      }}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span>{sup.emoji}</span>
                        <span className="truncate">{isAr ? sup.labelAr : sup.labelEn}</span>
                      </span>
                      <span className="text-[10px] opacity-85 shrink-0 tabular-nums">{sup.dose}</span>
                    </button>
                    <button type="button" onClick={() => onDeleteSupplement(sup.id)} className="min-w-[26px] min-h-[32px] rounded-lg flex items-center justify-center opacity-45 hover:opacity-100 cursor-pointer">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium truncate" style={{color: suppFrozen ? '#0284C7' : 'var(--theme-muted)'}}>
              {suppFrozen ? (isAr ? '❄️ مجمّدة النهاردة' : '❄️ Frozen today') : state.supplementsList.length > 0 && takenCount === state.supplementsList.length ? c.supplementsDone : c.supplementsTap}
            </p>
            {suppStreak > 0 && (
              <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: suppFrozen ? '#0EA5E9' : theme.primary}}>
                {suppFrozen ? '❄️' : '🔥'} {suppStreak}
              </span>
            )}
          </div>
        </div>
      );
    }

    const stepsFrozen = isHabitFrozenToday('steps');
    const stepsStreak = computeSingleHabitStreak('steps');
    return (
      <div
        key="feat-steps"
        className="glass-card rounded-3xl p-5 flex flex-col justify-between min-h-[224px]"
        style={{border: stepsFrozen ? '1.5px solid rgba(56, 189, 248, 0.7)' : `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold">{c.movement}</h2>
            <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
              {habits.steps.toLocaleString()} / {stepsTarget.toLocaleString()} {c.steps}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleTogglePin('steps')}
              title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
              className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
              style={{backgroundColor: theme.primary, color: theme.onPrimary}}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <Footprints className="w-5 h-5" style={{color: theme.primary}} />
          </div>
        </div>
        <div className="relative mx-auto my-2 h-24 w-24 flex items-center justify-center">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
            <circle cx="48" cy="48" r="38" fill="none" stroke="var(--theme-hairline)" strokeWidth="9" />
            <motion.circle
              cx="48" cy="48" r="38" fill="none"
              stroke={stepsFrozen ? '#38BDF8' : theme.primary}
              strokeWidth="9" strokeLinecap="round"
              strokeDasharray={ringCircumference}
              initial={false}
              animate={{strokeDashoffset: ringOffset}}
              transition={{type: 'spring', stiffness: 90, damping: 16}}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg leading-none" aria-hidden="true">👟</span>
            <span className="text-xs font-bold tabular-nums mt-0.5">{stepsPct}%</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => handleStepsAdd(1000)} className="flex-1 min-h-[38px] rounded-xl text-xs font-semibold theme-btn-primary cursor-pointer">+1,000</button>
          <button type="button" onClick={() => handleStepsAdd(-1000)} className="min-h-[38px] px-3 rounded-xl text-xs font-medium cursor-pointer" style={{backgroundColor: 'var(--theme-soft)'}}>-1k</button>
          {stepsStreak > 0 && (
            <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: stepsFrozen ? '#0EA5E9' : theme.primary}}>
              {stepsFrozen ? '❄️' : '🔥'} {stepsStreak}
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderBuiltInUniform = (key: UnifiedHabitKey) => {
    const isWater = key === 'water';
    const isQuran = key === 'quran';
    const isSupp = key === 'supplements';
    const accent = state.habitColors?.[key] || (isWater ? '#0EA5E9' : isQuran ? '#10B981' : isSupp ? '#8B5CF6' : '#F59E0B');
    const accentRgb = hexToRgbTuple(accent);
    const frozen = isHabitFrozenToday(key);
    const streak = computeSingleHabitStreak(key);
    const pct = isWater
      ? waterPct
      : isQuran
        ? quranPct
        : isSupp
          ? state.supplementsList.length > 0 ? Math.round((takenCount / state.supplementsList.length) * 100) : 0
          : stepsPct;
    const title = isWater ? c.water : isQuran ? c.quran : isSupp ? c.supplements : c.movement;
    const emoji = isWater ? '💧' : isQuran ? '📖' : isSupp ? '💊' : '👟';
    const subtitle = isWater
      ? `${habits.water} / ${waterTarget} ${c.glasses}`
      : isQuran
        ? `${habits.quranPages} / ${quranTarget} ${c.pages}`
        : isSupp
          ? `${takenCount} / ${state.supplementsList.length}`
          : `${habits.steps.toLocaleString()} / ${stepsTarget.toLocaleString()}`;
    const done = pct >= 100 && (!isSupp || state.supplementsList.length > 0);
    const onCardTap = () => {
      if (isWater) handleWaterTap();
      else if (isQuran) handleQuranTap();
      else if (isSupp) setShowSuppModal(true);
      else handleStepsAdd(1000);
    };

    return (
      <div
        key={`uni-${key}`}
        className="glass-card rounded-2xl p-3.5 flex flex-col justify-between min-h-[126px] gap-2.5 transition-all"
        style={{
          border: frozen
            ? '1.5px solid rgba(56, 189, 248, 0.7)'
            : `1px solid rgba(${accentRgb}, 0.35)`,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={onCardTap}
            className="flex-1 flex items-center gap-2.5 text-start min-w-0 cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 font-bold"
              style={{
                backgroundColor: done ? accent : `rgba(${accentRgb}, 0.16)`,
                color: done ? getContrastingTextColor(accent) : accent,
              }}
            >
              {emoji}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{title}</div>
              <div className="text-[11px] tabular-nums flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                <span className="truncate">{subtitle}</span>
                {streak > 0 && (
                  <span className="text-[10px] font-bold shrink-0" style={{color: frozen ? '#0EA5E9' : accent}}>
                    {frozen ? '❄️' : '🔥'}{streak}
                  </span>
                )}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleTogglePin(key)}
              title={isAr ? 'تثبيت كعادة مميزة' : 'Pin as featured'}
              aria-label={isAr ? 'تثبيت كعادة مميزة' : 'Pin as featured'}
              className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer transition-opacity"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            {isSupp && (
              <button
                type="button"
                onClick={() => setShowSuppModal(true)}
                title={c.addSupplement}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: accent}}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
            {!frozen && (
              <button
                type="button"
                disabled={state.streakFreezesLeft <= 0 || isScheduledRest}
                onClick={() => openSingleHabitFreeze(key, title, emoji)}
                className="w-7 h-7 rounded-lg flex items-center justify-center opacity-50 hover:opacity-100 hover:text-sky-500 cursor-pointer disabled:opacity-25"
                title={isAr ? 'تجميد ستريك هذه العادة' : 'Freeze habit'}
              >
                <Snowflake className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Supplements quick pill toggles inside uniform card when present */}
        {isSupp && state.supplementsList.length > 0 ? (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {state.supplementsList.map((sup) => {
              const checked = habits.supplements.includes(sup.id);
              return (
                <button
                  key={sup.id}
                  type="button"
                  onClick={() => toggleSupplement(sup.id)}
                  className="shrink-0 px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-all"
                  style={{
                    backgroundColor: checked ? sup.color : 'var(--theme-soft)',
                    color: checked ? getContrastingTextColor(sup.color) : 'var(--theme-ink)',
                  }}
                >
                  {sup.emoji} {isAr ? sup.labelAr : sup.labelEn}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="space-y-1">
          <div className="h-2 w-full rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
            <motion.div
              initial={false}
              animate={{width: `${pct}%`}}
              transition={{type: 'spring', stiffness: 140, damping: 20}}
              className="h-full rounded-full"
              style={{backgroundColor: frozen ? '#38BDF8' : accent}}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-semibold tabular-nums" style={{color: 'var(--theme-muted)'}}>
            <span>{done ? (isAr ? 'مكتملة اليوم ✓' : 'Done ✓') : (isAr ? (isSupp ? 'اضغط + للإضافة' : 'اضغط للتسجيل') : 'Tap to log')}</span>
            <span style={{color: accent}}>{pct}%</span>
          </div>
        </div>
      </div>
    );
  };

  const renderCustomHabitCard = (h: CustomHabit, variant: 'featured' | 'uniform' | 'sub') => {
    const val = habits.custom?.[h.id] ?? 0;
    const effectiveTarget = isLowEnergy
      ? Math.max(1, h.lowEnergyTarget ?? Math.ceil(h.target / 2))
      : Math.max(1, h.target);
    const pct = Math.min(100, Math.round((val / effectiveTarget) * 100));
    const done = val >= effectiveTarget;
    const habitAccent = h.color || theme.primary;
    const habitRgb = hexToRgbTuple(habitAccent);
    const habitOnAccent = getContrastingTextColor(habitAccent);
    const customFrozen = isHabitFrozenToday(h.id);
    const customStreak = computeSingleHabitStreak(h.id, effectiveTarget);
    const isPinned = pinnedSet.has(h.id);

    const onIncrement = () => {
      onIncrementCustom(todayISO, h.id, effectiveTarget);
      if (val + 1 >= effectiveTarget) burst();
    };

    if (variant === 'featured') {
      return (
        <motion.div
          key={`feat-${h.id}`}
          whileHover={{y: -3}}
          className="glass-card rounded-3xl p-5 flex flex-col justify-between min-h-[224px] relative overflow-hidden"
          style={{
            border: customFrozen
              ? '1.5px solid rgba(56, 189, 248, 0.7)'
              : `1.5px solid rgba(${habitRgb}, 0.45)`,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold truncate">{isAr ? h.nameAr : h.nameEn}</h2>
              <p className="text-xs mt-0.5 tabular-nums flex items-center gap-1" style={{color: 'var(--theme-muted)'}}>
                <span>{val} / {effectiveTarget} {isAr ? h.unitAr : h.unitEn}</span>
                {isLowEnergy && <span className="text-[10px]">🌙</span>}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleTogglePin(h.id)}
                title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                style={{backgroundColor: habitAccent, color: habitOnAccent}}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openEditHabit(h)}
                className="w-7 h-7 rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onIncrement}
            className="relative mx-auto my-2 h-24 w-24 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
          >
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
              <circle cx="48" cy="48" r="38" fill="none" stroke="var(--theme-hairline)" strokeWidth="9" />
              <motion.circle
                cx="48" cy="48" r="38" fill="none"
                stroke={customFrozen ? '#38BDF8' : habitAccent}
                strokeWidth="9" strokeLinecap="round"
                strokeDasharray={ringCircumference}
                initial={false}
                animate={{strokeDashoffset: ringCircumference * (1 - pct / 100)}}
                transition={{type: 'spring', stiffness: 90, damping: 16}}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl leading-none">{h.emoji}</span>
              <span className="text-xs font-bold tabular-nums mt-1">{pct}%</span>
            </div>
          </button>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onIncrement}
              className="flex-1 min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: done ? habitAccent : `rgba(${habitRgb}, 0.16)`,
                color: done ? habitOnAccent : habitAccent,
              }}
            >
              {done ? (isAr ? (state.arabicTone === 'msa' ? 'تمت اليوم ✓' : 'خلّصت ✓') : 'Completed ✓') : (isAr ? '+ تسجيل' : '+ Log')}
            </button>
            {customStreak > 0 && (
              <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: customFrozen ? '#0EA5E9' : habitAccent}}>
                {customFrozen ? '❄️' : '🔥'} {customStreak}
              </span>
            )}
          </div>
        </motion.div>
      );
    }

    if (variant === 'sub') {
      return (
        <div
          key={`sub-${h.id}`}
          className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 transition-all"
          style={{
            backgroundColor: done ? `rgba(${habitRgb}, 0.12)` : 'var(--theme-soft)',
            border: `1px solid ${done ? `rgba(${habitRgb}, 0.45)` : 'var(--theme-hairline)'}`,
          }}
        >
          <button
            type="button"
            onClick={onIncrement}
            className="flex-1 flex items-center gap-2.5 text-start min-w-0 cursor-pointer"
          >
            <span
              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-all"
              style={{
                backgroundColor: done ? habitAccent : 'transparent',
                borderColor: done ? habitAccent : 'var(--theme-muted)',
                color: done ? habitOnAccent : 'transparent',
              }}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
            </span>
            <span className="text-base shrink-0">{h.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className={`text-xs sm:text-sm font-semibold truncate ${done ? 'line-through opacity-70' : ''}`}>
                {isAr ? h.nameAr : h.nameEn}
              </div>
              <div className="text-[10px] tabular-nums flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                <span>{val} / {effectiveTarget} {isAr ? h.unitAr : h.unitEn} · {pct}% {isLowEnergy ? '🌙' : ''}</span>
                {customStreak > 0 && (
                  <span style={{color: habitAccent}}>{customFrozen ? '❄️' : '🔥'}{customStreak}</span>
                )}
              </div>
            </div>
          </button>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleTogglePin(h.id)}
              title={isPinned ? (isAr ? 'إلغاء التثبيت' : 'Unpin') : (isAr ? 'تثبيت كمميزة' : 'Pin featured')}
              className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-opacity"
              style={{
                backgroundColor: isPinned ? habitAccent : 'transparent',
                color: isPinned ? habitOnAccent : 'var(--theme-muted)',
                opacity: isPinned ? 1 : 0.55,
              }}
            >
              <Pin className="w-3 h-3" />
            </button>
            <button type="button" onClick={() => openEditHabit(h)} className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer">
              <Pencil className="w-3 h-3" />
            </button>
            <button type="button" onClick={() => onDeleteCustomHabit(h.id)} className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      );
    }

    // Uniform card (identical balanced height & layout as built-in uniform cards)
    return (
      <div
        key={`uni-${h.id}`}
        className="glass-card rounded-2xl p-3.5 flex flex-col justify-between min-h-[126px] gap-2.5 transition-all"
        style={{
          border: customFrozen
            ? '1.5px solid rgba(56, 189, 248, 0.7)'
            : `1px solid ${h.color ? `rgba(${habitRgb}, 0.42)` : 'var(--theme-hairline)'}`,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={onIncrement}
            className="flex-1 flex items-center gap-2.5 text-start min-w-0 cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
              style={{
                backgroundColor: done ? habitAccent : `rgba(${habitRgb}, 0.16)`,
                color: done ? habitOnAccent : habitAccent,
              }}
            >
              {h.emoji}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{isAr ? h.nameAr : h.nameEn}</div>
              <div className="text-[11px] tabular-nums flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                <span className="truncate">{val} / {effectiveTarget} {isAr ? h.unitAr : h.unitEn} {isLowEnergy ? '🌙' : ''}</span>
                {customStreak > 0 && (
                  <span className="text-[10px] font-bold shrink-0" style={{color: customFrozen ? '#0EA5E9' : habitAccent}}>
                    {customFrozen ? '❄️' : '🔥'}{customStreak}
                  </span>
                )}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleTogglePin(h.id)}
              title={isAr ? 'تثبيت كعادة مميزة' : 'Pin as featured'}
              className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => openEditHabit(h)} className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer" aria-label={c.edit}>
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => onDeleteCustomHabit(h.id)} className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer" aria-label={c.delete}>
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2 w-full rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
            <motion.div
              initial={false}
              animate={{width: `${pct}%`}}
              transition={{type: 'spring', stiffness: 140, damping: 20}}
              className="h-full rounded-full"
              style={{backgroundColor: customFrozen ? '#38BDF8' : habitAccent}}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-semibold tabular-nums" style={{color: 'var(--theme-muted)'}}>
            <span className="truncate">{h.recipe?.anchor ? (isAr ? `بعد: ${h.recipe.anchor}` : `After: ${h.recipe.anchor}`) : done ? (isAr ? 'مكتملة اليوم ✓' : 'Done ✓') : (isAr ? 'اضغط للتسجيل' : 'Tap to log')}</span>
            <span style={{color: habitAccent}}>{pct}%</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-32">
      {/* Top Greeting & Smart Streak Hero */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
        className="glass-card rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
              <span>{formattedDate}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{theme.emojis[0]} {isAr ? theme.nameAr : theme.nameEn}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {c.nav.habits} {theme.emojis[1]}
            </h1>
            {isLowEnergy && (
              <p className="text-xs sm:text-sm font-medium" style={{color: theme.primary}}>
                {isScheduledRest
                  ? isAr
                    ? isF
                      ? `🏖️ أنتِ في راحة مجدولة (${cycleInfo.scheduledRest?.label || 'إجازة'}) — سلسلتكِ محمية تلقائياً وأهدافكِ اليومية متوقفة بلطف.`
                      : `🏖️ أنت في راحة مجدولة (${cycleInfo.scheduledRest?.label || 'إجازة'}) — سلسلتك محمية تلقائياً وأهدافك اليومية متوقفة بلطف.`
                    : `🏖️ Scheduled rest active (${cycleInfo.scheduledRest?.label || 'Vacation'}) — your streak is protected and daily targets pause gently.`
                  : cycleInfo.isRestSuggested && !cycleInfo.isLowEnergyManual
                    ? isAr
                      ? isF
                        ? '🌸 وضع الطاقة المنخفضة مفعّل تلقائياً لراحتكِ اليوم — أهدافكِ الآن خطوات صغيرة بدون أي ضغط.'
                        : '🌸 وضع الطاقة المنخفضة مفعّل تلقائياً لراحتك اليوم — أهدافك الآن خطوات صغيرة بدون أي ضغط.'
                      : '🌸 Low-Energy Mode auto-suggested for your cycle care today — targets are gentle micro-goals.'
                    : isAr
                      ? isF
                        ? '🫂 وضع الطاقة المنخفضة مفعّل — حوّلنا كل الأهداف لخطوات صغيرة جداً عشان تنجزي وتحافظي على سلسلتكِ بدون ضغط.'
                        : '🫂 وضع الطاقة المنخفضة مفعّل — حوّلنا كل الأهداف لخطوات صغيرة جداً عشان تنجز وتحافظ على سلسلتك بدون ضغط.'
                      : '🫂 Low-Energy Mode active — all targets are scaled into effortless micro-goals without breaking your streak.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="flex items-center gap-3 rounded-2xl px-4 py-2.5"
              style={{backgroundColor: 'var(--theme-soft)'}}
            >
              <motion.span
                animate={{scale: isFrozenToday || isScheduledRest ? 1 : [1, 1.12, 1]}}
                transition={{duration: 2.2, repeat: Infinity, ease: 'easeInOut'}}
                className="text-2xl leading-none"
                aria-hidden="true"
              >
                {isScheduledRest ? '🏖️' : isFrozenToday ? '🧊' : isLowEnergy ? '🫂' : '🔥'}
              </motion.span>
              <div className="leading-tight">
                <div className="text-xl font-bold tabular-nums">
                  {state.streakCount} {c.days}
                </div>
                <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                  {isScheduledRest
                    ? isAr ? 'السلسلة محمية بإجازة' : 'Streak protected'
                    : `${c.streakLabel} · ${state.streakFreezesLeft} 🧊 ${c.freezesLeft}`}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleUnifiedLowEnergy}
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: isLowEnergy && !isScheduledRest ? theme.primary : 'var(--theme-soft)',
                color: isLowEnergy && !isScheduledRest ? theme.onPrimary : 'var(--theme-ink)',
                border: isLowEnergy && !isScheduledRest ? 'none' : '1px solid var(--theme-hairline)',
              }}
            >
              {isLowEnergy && !isScheduledRest
                ? isAr
                  ? 'طاقة منخفضة: مفعّل 🫂'
                  : 'Low-Energy: ON 🫂'
                : isAr
                  ? 'وضع الطاقة المنخفضة 🫂'
                  : 'Low-Energy Mode 🫂'}
            </button>

            <button
              type="button"
              onClick={() => setShowVacationModal(true)}
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-transform active:scale-95 cursor-pointer flex items-center gap-1.5"
              style={{
                backgroundColor: isScheduledRest ? theme.primary : 'var(--theme-glass-strong)',
                color: isScheduledRest ? theme.onPrimary : 'var(--theme-ink)',
                border: isScheduledRest ? 'none' : '1px solid var(--theme-hairline)',
              }}
            >
              <CalendarHeart className="w-4 h-4" />
              <span>{isAr ? 'إجازة / راحة مجدولة' : 'Schedule Rest'}</span>
            </button>

            <button
              type="button"
              disabled={isFrozenToday || state.streakFreezesLeft <= 0 || isScheduledRest}
              onClick={() => {
                setFreezeTarget(null);
                setFreezeReason('');
                setShowFreezeModal(true);
              }}
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-transform active:scale-95 disabled:opacity-50"
              style={{
                backgroundColor: isFrozenToday ? 'var(--theme-soft)' : 'var(--theme-glass-strong)',
                border: '1px solid var(--theme-hairline)',
                color: 'var(--theme-ink)',
              }}
            >
              {isFrozenToday
                ? (isAr ? '🧊 اليوم مجمّد' : '🧊 Frozen today')
                : `🧊 ${c.useFreeze}`}
            </button>
          </div>
        </div>
      </motion.section>

      {/* Pin Limit Hint */}
      {pinNotice && (
        <div
          className="rounded-2xl px-4 py-2.5 text-xs font-bold text-center shadow-sm"
          style={{
            backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
            color: 'var(--theme-ink)',
            border: `1px solid rgba(${theme.primaryRgb}, 0.4)`,
          }}
        >
          {pinNotice}
        </div>
      )}

      {/* 1. Featured / Pinned Priority Habits (up to 5) */}
      {totalPinnedCount > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Pin className="w-4 h-4" style={{color: theme.primary}} />
              <span>{isAr ? `العادات المميزة المثبّتة (${totalPinnedCount}/5)` : `Featured Pinned Habits (${totalPinnedCount}/5)`}</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pinnedBuiltIns.map((k) => renderBuiltInFeatured(k))}
            {pinnedCustomHabits.map((h) => renderCustomHabitCard(h, 'featured'))}
          </div>
        </section>
      )}

      {/* 2. Fair Uniform Habits Grid (All Built-in + Custom habits equal size by default) */}
      <section className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="font-display text-xl font-bold">{isAr ? 'عاداتي اليومية' : 'My Daily Habits'}</h2>
            <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? 'كل العادات بنفس الحجم العادل — اضغط 📌 لتثبيت لحد 5 عادات مميزة فوق'
                : 'Equal uniform cards — tap 📌 to pin up to 5 featured habits at the top'}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateHabit}
            className="min-h-[42px] px-4 py-1.5 rounded-xl text-xs font-semibold theme-btn-primary flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {c.addHabit}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {unpinnedBuiltIns.map((k) => renderBuiltInUniform(k))}
          {unpinnedUngroupedCustom.map((h) => renderCustomHabitCard(h, 'uniform'))}
        </div>

        {unpinnedBuiltIns.length === 0 && unpinnedUngroupedCustom.length === 0 && (
          <p className="text-xs text-center py-4" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'كل عاداتك مثبّتة في الأعلى أو داخل مجموعات ✨'
              : 'All habits are currently pinned above or organized inside groups ✨'}
          </p>
        )}
      </section>

      {/* 3. Grouped / Nested Sub-Habits (Parent Habit Group Cards) */}
      {groupedEntries.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <FolderKanban className="w-4 h-4" style={{color: theme.primary}} />
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'مجموعات العادات المرتبطة' : 'Habit Groups'}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {groupedEntries.map(([groupTitle, items]) => {
              const isCollapsed = Boolean(collapsedGroups[groupTitle]);
              const doneCount = items.filter((it) => (habits.custom?.[it.id] ?? 0) >= it.target).length;
              const groupPct = items.length > 0
                ? Math.round(
                    items.reduce((acc, it) => acc + Math.min(1, (habits.custom?.[it.id] ?? 0) / Math.max(1, it.target)), 0) /
                      items.length *
                      100
                  )
                : 0;
              const groupColor = items.find((i) => i.color)?.color || theme.primary;

              return (
                <div
                  key={groupTitle}
                  className="glass-card rounded-3xl p-4 sm:p-5 space-y-3"
                  style={{border: `1.5px solid ${groupColor}44`}}
                >
                  <button
                    type="button"
                    onClick={() => toggleGroupCollapsed(groupTitle)}
                    className="w-full flex items-center justify-between gap-3 text-start cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg shrink-0">📁</span>
                        <h3 className="font-display text-base sm:text-lg font-bold truncate">{groupTitle}</h3>
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums shrink-0"
                          style={{backgroundColor: `${groupColor}22`, color: groupColor}}
                        >
                          {doneCount} / {items.length}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
                        <motion.div
                          initial={false}
                          animate={{width: `${groupPct}%`}}
                          transition={{type: 'spring', stiffness: 130, damping: 20}}
                          className="h-full rounded-full"
                          style={{backgroundColor: groupColor}}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      <span className="text-xs font-bold tabular-nums" style={{color: groupColor}}>{groupPct}%</span>
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" style={{color: 'var(--theme-muted)'}} />
                      ) : (
                        <ChevronUp className="w-4 h-4" style={{color: 'var(--theme-muted)'}} />
                      )}
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div
                        initial={{opacity: 0, height: 0}}
                        animate={{opacity: 1, height: 'auto'}}
                        exit={{opacity: 0, height: 0}}
                        className="overflow-hidden space-y-2 pt-1"
                      >
                        {items.map((sub) => renderCustomHabitCard(sub, 'sub'))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* AI Goal-to-Habits Generator ("أهدافي") — hidden during Low-Energy Day */}
      {!isLowEnergy && (
      <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5" style={{color: theme.primary}} />
            {c.goalsTitle}
          </h2>
          <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
            {c.goalsSubtitle}
          </p>
        </div>

        {/* Pace Level Selector (مستوى الهمة) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
            {isAr ? 'مستوى الهمة:' : 'Pace Level:'}
          </span>
          {(
            [
              {id: 'calm' as const, emoji: '🌿', labelAr: 'هادية', labelEn: 'Calm'},
              {id: 'medium' as const, emoji: '⚖️', labelAr: 'متوسطة', labelEn: 'Balanced'},
              {id: 'high' as const, emoji: '🔥', labelAr: 'عالية', labelEn: 'Ambitious'},
            ]
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setGoalPace(p.id)}
              className="min-h-[32px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              style={{
                backgroundColor: goalPace === p.id ? theme.primary : 'var(--theme-soft)',
                color: goalPace === p.id ? theme.onPrimary : 'var(--theme-ink)',
                border: '1px solid var(--theme-hairline)',
              }}
            >
              <span>{p.emoji}</span>
              <span>{isAr ? p.labelAr : p.labelEn}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleGenerateGoalHabits} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder={c.goalPlaceholder}
            className="flex-1 min-h-[46px] rounded-2xl px-4 text-sm outline-none"
            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
          />
          <button
            type="submit"
            disabled={!goalInput.trim() || goalBusy}
            className="min-h-[46px] px-5 rounded-2xl text-sm font-semibold theme-btn-primary flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-55"
          >
            {goalBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{goalBusy ? c.generatingHabits : c.generateHabitsBtn}</span>
          </button>
        </form>

        {goalError && <p className="text-xs text-rose-600 dark:text-rose-300">{goalError}</p>}

        {state.goals.length > 0 && (
          <div className="space-y-3">
            {state.goals.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl p-4 space-y-3"
                style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-base font-bold">{g.title}</div>
                    {g.encouragement && (
                      <p className="text-xs mt-0.5" style={{color: 'var(--theme-muted)'}}>
                        {g.encouragement}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {g.suggestedHabits.some((sh) => !sh.added) && (
                      <button
                        type="button"
                        onClick={() => {
                          onAddAllGoalHabits(g.id);
                          burst();
                        }}
                        className="min-h-[32px] px-2.5 rounded-xl text-[11px] font-bold theme-btn-primary flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <FolderKanban className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إضافة الكل كمجموعة' : 'Add all as group'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      className="p-1.5 opacity-55 hover:opacity-100 cursor-pointer"
                      aria-label={c.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {g.suggestedHabits.map((sh, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={sh.added}
                      onClick={() => {
                        onAdoptGoalHabit(g.id, idx, sh);
                        burst();
                      }}
                      className="rounded-xl p-3 text-start flex items-center justify-between gap-2 transition-all disabled:opacity-65"
                      style={{
                        backgroundColor: sh.added ? theme.primary : 'var(--theme-glass-strong)',
                        color: sh.added ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg shrink-0">{sh.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">
                            {isAr ? sh.nameAr : sh.nameEn}
                          </div>
                          <div className="text-[10px] opacity-80 tabular-nums">
                            ⚡ {sh.target} · 🌙 {sh.lowEnergyTarget ?? Math.max(1, Math.ceil(sh.target / 2))} {isAr ? sh.unitAr : sh.unitEn} ·{' '}
                            {sh.frequency === 'weekly'
                              ? (isAr ? 'أسبوعي' : 'weekly')
                              : (isAr ? 'يومي' : 'daily')}
                          </div>
                        </div>
                      </div>
                      {sh.added ? <Check className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Main 2-Column Split: Daily Agenda & Today's Journal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="glass-card rounded-3xl p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">{c.agenda}</h2>
            <button
              type="button"
              onClick={() => setShowEventModal(true)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
              style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
            >
              <Plus className="w-4 h-4" />
              {c.addEvent}
            </button>
          </div>

          {todayEvents.length === 0 ? (
            <p className="text-sm py-6 text-center" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? state.arabicTone === 'msa'
                  ? isF
                    ? 'يومكِ فارغ وجاهز لإنجازاتكِ.. أضيفي أول مهمة أو تحدثي معي ✨'
                    : 'يومك فارغ وجاهز لإنجازاتك.. أضف أول مهمة أو تحدث معي ✨'
                  : isF
                    ? 'لسه مفيش حاجة هنا النهاردة.. ضيفي أول مهمة أو قوليلي اللي في بالك ✨'
                    : 'لسه مفيش حاجة هنا النهاردة.. ضيف أول مهمة أو قولي اللي في بالك ✨'
                : 'Your day is wide open and ready for wins — add your first task or tap the mic ✨'}
            </p>
          ) : (
            <ul className="divide-y" style={{borderColor: 'var(--theme-hairline)'}}>
              {todayEvents.map((ev) => {
                const cat = CATEGORY_LABEL[ev.category] || CATEGORY_LABEL.personal;
                const doneToday = isEventCompletedOnDate(ev, todayISO);
                return (
                  <li key={ev.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleEvent(ev.id, todayISO)}
                      className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
                      style={{
                        backgroundColor: doneToday ? theme.primary : 'var(--theme-soft)',
                        color: doneToday ? theme.onPrimary : theme.primary,
                      }}
                    >
                      {doneToday ? <Check className="w-4 h-4" /> : <span className="text-base">{cat.icon}</span>}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <input
                          type="text"
                          value={ev.title}
                          onChange={(e) => onUpdateEventTitle(ev.id, e.target.value)}
                          aria-label={isAr ? 'تعديل عنوان الموعد' : 'Edit event title'}
                          className={`flex-1 min-w-0 bg-transparent text-sm font-semibold outline-none rounded-lg px-1 py-0.5 focus:bg-black/5 dark:focus:bg-white/10 ${
                            doneToday ? 'line-through opacity-55' : ''
                          }`}
                        />
                        {ev.isRecurring && (
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded-md shrink-0 font-medium"
                            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                            title={isAr ? 'موعد أسبوعي متكرر' : 'Recurring weekly'}
                          >
                            🔄
                          </span>
                        )}
                      </div>
                      <div className="text-xs tabular-nums flex items-center flex-wrap gap-1" style={{color: 'var(--theme-muted)'}}>
                        <Clock className="w-3 h-3 opacity-70" />
                        <span>{ev.time}</span>
                        <span aria-hidden="true">·</span>
                        <span style={{color: cat.color}}>{isAr ? cat.ar : cat.en}</span>
                        {ev.isRecurring && ev.daysOfWeek && ev.daysOfWeek.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[11px] opacity-80">
                              {ev.daysOfWeek
                                .map((d) => {
                                  const chip = WEEKDAY_CHIPS.find((w) => w.jsDay === d);
                                  return chip ? (isAr ? chip.ar : chip.en) : '';
                                })
                                .filter(Boolean)
                                .join('، ')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadEventAsIcs(ev, todayISO)}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer"
                      style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
                      title={isAr ? 'أضف لتقويم الهاتف (.ics)' : 'Add to phone calendar (.ics)'}
                      aria-label={isAr ? 'أضف لتقويم الهاتف' : 'Add to phone calendar'}
                    >
                      <CalendarPlus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEvent(ev.id)}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer"
                      aria-label={c.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="lg:col-span-6 space-y-5">
          <section className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold">{c.journal}</h2>
                {state.calendarStickers?.[todayISO] && (
                  <span className="text-xl leading-none" title={isAr ? 'ستيكر النهاردة' : "Today's sticker"}>
                    {state.calendarStickers[todayISO]}
                  </span>
                )}
              </div>
              {onSetCalendarSticker && (
                <button
                  type="button"
                  onClick={() => setShowTodayStickerPicker((v) => !v)}
                  className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
                >
                  {showTodayStickerPicker
                    ? isAr ? 'إغلاق' : 'Done'
                    : isAr ? 'ستيكر اليوم ✨' : 'Stamp Day ✨'}
                </button>
              )}
            </div>
            {showTodayStickerPicker && onSetCalendarSticker && (
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-2xl" style={{backgroundColor: 'var(--theme-soft)'}}>
                {(unlockedStickers || ['✨', '💛', '🌸', '☀️', '🍀']).map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onSetCalendarSticker(todayISO, emoji);
                      setShowTodayStickerPicker(false);
                    }}
                    className="w-8 h-8 rounded-xl text-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-90"
                    style={{
                      backgroundColor:
                        state.calendarStickers?.[todayISO] === emoji
                          ? theme.primary
                          : 'var(--theme-glass-strong)',
                    }}
                  >
                    {emoji}
                  </button>
                ))}
                {state.calendarStickers?.[todayISO] && (
                  <button
                    type="button"
                    onClick={() => {
                      onSetCalendarSticker(todayISO, undefined);
                      setShowTodayStickerPicker(false);
                    }}
                    className="px-2 h-8 rounded-xl text-[10px] font-semibold text-rose-500 cursor-pointer"
                    style={{backgroundColor: 'var(--theme-glass-strong)'}}
                  >
                    {isAr ? 'مسح' : 'Clear'}
                  </button>
                )}
              </div>
            )}
            {todayJournal.length === 0 ? (
              <p className="text-sm py-5 text-center" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? isF
                    ? 'يومياتك مستنية أول كلمة.. احكيلي يومك بالمايك أو جربي جملة الأمان ✨'
                    : 'يومياتك مستنية أول كلمة.. احكيلي يومك بالمايك أو جرب جملة الأمان ✨'
                  : 'Your journal is ready for its first note — tap the mic or try a Safe Sentence ✨'}
              </p>
            ) : (
              <div className="space-y-3">
                {todayJournal.map((j) => (
                  <div key={j.id} className="rounded-2xl p-3.5 text-sm leading-relaxed" style={{backgroundColor: 'var(--theme-soft)'}}>
                    <div className="flex items-center gap-2 text-xs mb-1.5" style={{color: 'var(--theme-muted)'}}>
                      <span>{j.moodEmoji}</span>
                      <span>
                        {j.isExcuse
                          ? (isAr ? 'عذر تجميد السلسلة' : 'Streak Freeze Note')
                          : j.source === 'voice'
                            ? (isAr ? 'ملاحظة صوتية' : 'Voice Note')
                            : (isAr ? 'يوميات' : 'Journal')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(j.createdAt).toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p>{j.text}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {state.enabledModules.cycleTracker && state.cycle.enabled && (
            <section className="glass-card rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold">{c.cycleTracker}</h2>
                  <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
                    {c.cycleDay} {cycleInfo.cycleDay} / {state.cycle.cycleLength}
                  </p>
                </div>
                <span className="text-[11px] font-medium" style={{color: cycleInfo.isRestSuggested ? theme.primary : 'var(--theme-muted)'}}>
                  {cycleInfo.isRestSuggested
                    ? isAr
                      ? '🌸 تم اقتراح وضع الطاقة المنخفضة بالأعلى'
                      : '🌸 Low-Energy Mode suggested above'
                    : isAr
                      ? 'مرتبط بوضع الطاقة المنخفضة'
                      : 'Synced with Low-Energy Mode'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateCycle({energyLevel: {...state.cycle.energyLevel, [todayISO]: lvl}})}
                    className="flex-1 min-h-[40px] rounded-xl text-xs font-bold tabular-nums"
                    style={{
                      backgroundColor: (state.cycle.energyLevel[todayISO] ?? 4) === lvl ? theme.primary : 'var(--theme-soft)',
                      color: (state.cycle.energyLevel[todayISO] ?? 4) === lvl ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {CYCLE_SYMPTOMS.map((sym) => {
                  const list = state.cycle.symptoms[todayISO] ?? [];
                  const active = list.includes(sym.id);
                  return (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => {
                        const next = active ? list.filter((s) => s !== sym.id) : [...list, sym.id];
                        onUpdateCycle({symptoms: {...state.cycle.symptoms, [todayISO]: next}});
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium"
                      style={{
                        backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                        color: active ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      {isAr ? sym.labelAr : sym.labelEn}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Subtle Optional Shortcut to Try Something New (in Self tab) */}
      {state.enabledModules.tryNewChallenges && onOpenTryNew && (
        <button
          type="button"
          onClick={onOpenTryNew}
          className="w-full glass-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-start cursor-pointer transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-lg shrink-0" aria-hidden="true">🎲</span>
            <span className="text-xs sm:text-sm font-semibold truncate">
              {isAr ? 'نفسك في تحدي خفيف أو تجربة عادة جديدة؟' : 'Up for a mini-challenge or 7-day habit trial?'}
            </span>
          </div>
          <span
            className="text-xs font-bold whitespace-nowrap shrink-0 px-3 py-1 rounded-xl"
            style={{backgroundColor: theme.primary, color: theme.onPrimary}}
          >
            {isAr
              ? state.activeChallenges.length > 0
                ? `جرّب (${state.activeChallenges.length})`
                : 'جرّب ✨'
              : state.activeChallenges.length > 0
                ? `Try (${state.activeChallenges.length})`
                : 'Try ✨'}
          </span>
        </button>
      )}

      {/* Modal: Scheduled Rest / Vacation Mode */}
      <ModalPortal open={showVacationModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowVacationModal(false)}
        >
          <motion.div
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-bold flex items-center gap-2">
                    <span>🏖️</span>
                    <span>{isAr ? 'وضع الراحة والإجازات المجدولة' : 'Scheduled Rest & Vacation'}</span>
                  </h3>
                  <p className="text-xs mt-1 leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? 'خلال أيام الإجازة المجدولة تظل سلسلتك محمية تلقائياً وتُخفّف أهدافك اليومية بلطف.'
                      : 'During scheduled rest dates, your streak is automatically protected and daily goals pause gently.'}
                  </p>
                </div>
                <button type="button" onClick={() => setShowVacationModal(false)} className="p-2 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onAddVacation({
                    label: vacLabel.trim() || (isAr ? 'إجازة / سفر' : 'Vacation'),
                    startDate: vacStart,
                    endDate: vacEnd,
                  });
                  setVacLabel(isAr ? 'إجازة / سفر' : 'Vacation / Rest');
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  value={vacLabel}
                  onChange={(e) => setVacLabel(e.target.value)}
                  placeholder={isAr ? 'مثلاً: إجازة / سفر / راحة بعد امتحانات' : 'e.g., Trip, Holiday, Recovery'}
                  className="w-full min-h-[42px] rounded-2xl px-3.5 text-sm outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'من تاريخ' : 'Start date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={vacStart}
                      onChange={(e) => {
                        setVacStart(e.target.value);
                        if (e.target.value > vacEnd) setVacEnd(e.target.value);
                      }}
                      className="w-full min-h-[40px] rounded-xl px-2.5 text-xs tabular-nums outline-none"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'إلى تاريخ' : 'End date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={vacEnd}
                      min={vacStart}
                      onChange={(e) => setVacEnd(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl px-2.5 text-xs tabular-nums outline-none"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary cursor-pointer"
                >
                  {isAr ? 'حفظ فترة الراحة 🏖️' : 'Save Rest Period 🏖️'}
                </button>
              </form>

              {(state.vacationPeriods || []).length > 0 && (
                <div className="space-y-2 pt-2" style={{borderTop: '1px solid var(--theme-hairline)'}}>
                  <div className="text-xs font-bold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'الإجازات المجدولة:' : 'Scheduled periods:'}
                  </div>
                  {(state.vacationPeriods || []).map((vp) => (
                    <div
                      key={vp.id}
                      className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                      style={{backgroundColor: 'var(--theme-soft)'}}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">🏖️ {vp.label}</div>
                        <div className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                          {vp.startDate} → {vp.endDate}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteVacation(vp.id)}
                        className="p-1.5 opacity-60 hover:opacity-100 cursor-pointer"
                        aria-label={c.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
          </motion.div>
        </motion.div>
      </ModalPortal>

      {/* Modal: Categorized Custom Habit Creator / Editor */}
      <ModalPortal open={showHabitModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowHabitModal(false)}
        >
          <motion.form
            onSubmit={submitCustomHabit}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">
                  {editingHabitId ? c.editHabit : c.addHabit}
                </h3>
                <button type="button" onClick={() => setShowHabitModal(false)} className="p-2">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Live Habit Preview Card */}
              {(() => {
                const prevAccent = habitColor || theme.primary;
                const prevRgb = hexToRgbTuple(prevAccent);
                const prevPct = 65;
                return (
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'معاينة مباشرة لشكل عادتك ✨' : 'Live Preview ✨'}
                    </span>
                    <div
                      className="relative overflow-hidden rounded-2xl p-3.5"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        border: `1.5px solid rgba(${prevRgb}, 0.45)`,
                        boxShadow: habitStyle === 'glow' ? `0 0 18px rgba(${prevRgb}, 0.38)` : 'none',
                      }}
                    >
                      {habitStyle === 'fill' && (
                        <div
                          className="absolute inset-y-0 start-0 opacity-25 pointer-events-none transition-all duration-300"
                          style={{width: `${prevPct}%`, backgroundColor: prevAccent}}
                        />
                      )}
                      <div className="relative z-10 flex items-center gap-3">
                        {habitStyle === 'ring' ? (
                          <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                            <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
                              <circle cx="22" cy="22" r="18" fill="none" stroke="var(--theme-hairline)" strokeWidth="4" />
                              <circle
                                cx="22"
                                cy="22"
                                r="18"
                                fill="none"
                                stroke={prevAccent}
                                strokeWidth="4"
                                strokeLinecap="round"
                                strokeDasharray={2 * Math.PI * 18}
                                strokeDashoffset={2 * Math.PI * 18 * (1 - prevPct / 100)}
                              />
                            </svg>
                            <span className="absolute text-lg">{habitEmoji}</span>
                          </div>
                        ) : habitStyle === 'chart' ? (
                          <div className="w-11 h-11 rounded-xl flex flex-col items-center justify-end gap-0.5 p-1.5 shrink-0" style={{backgroundColor: 'var(--theme-glass-strong)'}}>
                            <div className="flex items-end gap-0.5 w-full h-5 justify-center">
                              {[0.25, 0.5, 0.75, 1].map((step, bi) => (
                                <span
                                  key={bi}
                                  className="w-1.5 rounded-t-sm"
                                  style={{
                                    height: `${35 + bi * 22}%`,
                                    backgroundColor: bi < 3 ? prevAccent : 'var(--theme-hairline)',
                                  }}
                                />
                              ))}
                            </div>
                            <span className="text-[10px] leading-none">{habitEmoji}</span>
                          </div>
                        ) : (
                          <span
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                            style={{
                              backgroundColor: prevAccent,
                              color: getContrastingTextColor(prevAccent),
                              boxShadow: `0 0 16px rgba(${prevRgb}, 0.55)`,
                            }}
                          >
                            {habitEmoji}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">
                            {habitName.trim() || (isAr ? 'اسم عادتك الجديدة' : 'Your new habit')}
                          </div>
                          <div className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                            {Math.max(1, Math.round(habitTarget * 0.65))} / {Math.max(1, habitTarget)} {habitUnit || (isAr ? 'مرة' : 'time')} · {prevPct}%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <input
                type="text"
                required
                value={habitName}
                onChange={(e) => setHabitName(e.target.value)}
                placeholder={isAr ? 'اسم العادة (مثلاً: تمرين إطالة)' : 'Habit name (e.g., Morning stretch)'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              {/* Optional Parent Habit Group */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                  <FolderKanban className="w-3.5 h-3.5" style={{color: theme.primary}} />
                  <span>{isAr ? 'مجموعة العادة (اختياري — مثل: عادات الصيني 🇨🇳)' : 'Parent Habit Group (optional)'}</span>
                </label>
                <input
                  type="text"
                  value={habitGroup}
                  onChange={(e) => setHabitGroup(e.target.value)}
                  placeholder={isAr ? 'اكتب اسم مجموعة لتجميع العادات المرتبطة...' : 'e.g., Chinese Study 🇨🇳'}
                  className="w-full min-h-[40px] rounded-xl px-3 text-xs outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
                {existingGroupNames.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {existingGroupNames.map((gn) => (
                      <button
                        key={gn}
                        type="button"
                        onClick={() => setHabitGroup(habitGroup === gn ? '' : gn)}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: habitGroup === gn ? theme.primary : 'var(--theme-soft)',
                          color: habitGroup === gn ? theme.onPrimary : 'var(--theme-ink)',
                        }}
                      >
                        📁 {gn}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Categorized Icon Picker */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {HABIT_EMOJI_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setEmojiCatId(cat.id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: emojiCatId === cat.id ? theme.primary : 'var(--theme-soft)',
                        color: emojiCatId === cat.id ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      {isAr ? cat.labelAr : cat.labelEn}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-8 gap-1.5">
                  {activeEmojiCategory.emojis.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setHabitEmoji(em)}
                      className="h-10 rounded-xl text-xl flex items-center justify-center"
                      style={{
                        backgroundColor: habitEmoji === em ? theme.primary : 'var(--theme-soft)',
                      }}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dream Emojis quick strip (if user set a dream in Onboarding/Settings) */}
              {Array.isArray(state.dreamEmojis) && state.dreamEmojis.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'إيموجي حلمك:' : 'Dream emojis:'}
                  </span>
                  {state.dreamEmojis.map((em) => (
                    <button
                      key={`dr-${em}`}
                      type="button"
                      onClick={() => setHabitEmoji(em)}
                      className="h-8 w-8 rounded-lg text-base flex items-center justify-center cursor-pointer"
                      style={{
                        backgroundColor: habitEmoji === em ? theme.primary : 'var(--theme-soft)',
                      }}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}

              {/* Dual Targets (Normal Day vs Low-Energy Day) & Unit */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? '⚡ الهمة العادية' : '⚡ Normal day'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={habitTarget}
                    onChange={(e) => {
                      const next = Math.max(1, Number(e.target.value) || 1);
                      setHabitTarget(next);
                      setHabitLowTarget((prev) => Math.min(prev, next));
                    }}
                    className="w-full min-h-[42px] rounded-xl px-2.5 text-sm tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? '🌙 اليوم الصعب' : '🌙 Low-energy'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, habitTarget)}
                    value={habitLowTarget}
                    onChange={(e) => setHabitLowTarget(Math.max(1, Math.min(Math.max(1, habitTarget), Number(e.target.value) || 1)))}
                    className="w-full min-h-[42px] rounded-xl px-2.5 text-sm tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'الوحدة' : 'Unit'}
                  </label>
                  <input
                    type="text"
                    value={habitUnit}
                    onChange={(e) => setHabitUnit(e.target.value)}
                    placeholder={isAr ? 'مرة / د' : 'times'}
                    className="w-full min-h-[42px] rounded-xl px-2.5 text-sm outline-none"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  />
                </div>
              </div>

              {/* Custom Habit Color Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'لون العادة (يظهر في الأسبوعي وسنتي)' : 'Habit color (Weekly & Year views)'}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHabitColor('')}
                    className="h-8 px-2.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: !habitColor ? theme.primary : 'var(--theme-soft)',
                      color: !habitColor ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {isAr ? 'تلقائي' : 'Auto'}
                  </button>
                  {HABIT_COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setHabitColor(hex)}
                      className="w-8 h-8 rounded-xl cursor-pointer transition-transform hover:scale-110"
                      style={{
                        backgroundColor: hex,
                        outline: habitColor === hex ? '2.5px solid var(--theme-ink)' : 'none',
                        outlineOffset: '2px',
                      }}
                      aria-label={hex}
                    />
                  ))}
                  <label
                    className="w-8 h-8 rounded-xl overflow-hidden cursor-pointer flex items-center justify-center"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                    title={isAr ? 'لون مخصص' : 'Custom color'}
                  >
                    <input
                      type="color"
                      value={habitColor || theme.primary}
                      onChange={(e) => setHabitColor(e.target.value)}
                      className="w-10 h-10 -m-1 cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                </div>
              </div>

              {/* Progress Style Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'شكل التقدم البصري' : 'Progress visual style'}
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['ring', 'fill', 'chart', 'glow'] as HabitProgressStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setHabitStyle(st)}
                      className="min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: habitStyle === st ? (habitColor || theme.primary) : 'var(--theme-soft)',
                        color: habitStyle === st ? getContrastingTextColor(habitColor || theme.primary) : 'var(--theme-ink)',
                      }}
                    >
                      {st === 'ring'
                        ? (isAr ? 'دائرة' : 'Ring')
                        : st === 'fill'
                          ? (isAr ? 'مدرج' : 'Fill')
                          : st === 'chart'
                            ? (isAr ? 'مخطط' : 'Chart')
                            : (isAr ? 'توهج' : 'Glow')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tiny Habit Recipe Builder Wizard (وصفة العادة الصغيرة) */}
              <div
                className="rounded-2xl p-3.5 space-y-2.5"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  border: useTinyRecipe ? `1.5px solid ${theme.primary}` : '1px solid var(--theme-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setUseTinyRecipe((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-start cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" style={{color: theme.primary}} />
                      <span>{isAr ? 'وصفة العادة الصغيرة (اختياري)' : 'Tiny Habit Recipe Builder (optional)'}</span>
                    </div>
                    <div className="text-[10px]" style={{color: 'var(--theme-muted)'}}>
                      {isAr
                        ? 'بعد أن [عادة] ← سأقوم بـ [خطوة < دقيقتين] ← أحتفل بـ [مكافأة]'
                        : 'After [anchor] → I will [2-min step] → celebrate with [reward]'}
                    </div>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0"
                    style={{
                      backgroundColor: useTinyRecipe ? theme.primary : 'var(--theme-glass-strong)',
                      color: useTinyRecipe ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {useTinyRecipe ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'فتح' : 'Open')}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {useTinyRecipe && (
                    <motion.div
                      initial={{opacity: 0, height: 0}}
                      animate={{opacity: 1, height: 'auto'}}
                      exit={{opacity: 0, height: 0}}
                      className="overflow-hidden space-y-2 pt-1"
                    >
                      <input
                        type="text"
                        value={recipeAnchor}
                        onChange={(e) => setRecipeAnchor(e.target.value)}
                        placeholder={isAr ? 'بعد أن... (مثلاً: أشرب قهوتي)' : 'After I... (e.g., drink my coffee)'}
                        className="w-full min-h-[38px] rounded-xl px-3 text-xs outline-none"
                        style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                      />
                      <div className="flex flex-wrap gap-1">
                        {(isAr
                          ? ['أصحى من النوم', 'أشرب قهوتي', 'أخلص صلاة', 'أقفل اللابتوب']
                          : ['wake up', 'brew coffee', 'finish lunch', 'close laptop']
                        ).map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setRecipeAnchor(chip)}
                            className="px-2 py-0.5 rounded-lg text-[10px] cursor-pointer"
                            style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-muted)'}}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        value={recipeMicro}
                        onChange={(e) => {
                          setRecipeMicro(e.target.value);
                          if (!habitName.trim()) setHabitName(e.target.value);
                        }}
                        placeholder={isAr ? 'سأقوم بـ... (خطوة أقل من دقيقتين)' : 'I will... (under 2-minute micro-step)'}
                        className="w-full min-h-[38px] rounded-xl px-3 text-xs outline-none"
                        style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                      />

                      <input
                        type="text"
                        value={recipeCelebration}
                        onChange={(e) => setRecipeCelebration(e.target.value)}
                        placeholder={isAr ? 'ثم أحتفل بـ... (مكافأة لحظية)' : 'Then celebrate with... (instant reward)'}
                        className="w-full min-h-[38px] rounded-xl px-3 text-xs outline-none"
                        style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                      />
                      <div className="flex flex-wrap gap-1">
                        {(isAr
                          ? ['ابتسامة + نفس عميق', 'أقول لنفسي عاش!', 'أرسم نجمة']
                          : ['big smile + breath', 'quiet "yes!"', 'tiny stretch']
                        ).map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setRecipeCelebration(chip)}
                            className="px-2 py-0.5 rounded-lg text-[10px] cursor-pointer"
                            style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-muted)'}}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      {(recipeAnchor || recipeMicro || recipeCelebration) && (
                        <div
                          className="rounded-xl p-2.5 text-[11px] font-medium leading-relaxed"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                        >
                          {isAr
                            ? `«بعد أن ${recipeAnchor || '...'}، سأقوم بـ ${recipeMicro || '...'}، ثم أحتفل بـ ${recipeCelebration || '...'}»`
                            : `“After I ${recipeAnchor || '...'}, I will ${recipeMicro || '...'}, then celebrate with ${recipeCelebration || '...'}”`}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Custom Reminder Section (تخصيص الإشعار) */}
              <div
                className="rounded-2xl p-3.5 space-y-2.5"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  border: reminderEnabled ? `1.5px solid ${theme.primary}` : '1px solid var(--theme-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setReminderEnabled((prev) => {
                      const next = !prev;
                      if (next && !reminderMessage.trim()) {
                        const title = habitName.trim() || recipeMicro.trim();
                        setReminderMessage(buildReminderPresetMessage(reminderVibe, title, isAr, isF));
                      }
                      return next;
                    });
                  }}
                  className="w-full flex items-center justify-between gap-2 text-start cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5" style={{color: theme.primary}} />
                      <span>{isAr ? 'تخصيص الإشعار (Custom Reminder)' : 'Custom Reminder'}</span>
                    </div>
                    <div className="text-[10px]" style={{color: 'var(--theme-muted)'}}>
                      {isAr
                        ? state.arabicTone === 'msa'
                          ? 'اختر الوقت واكتب رسالتك أو اختر أسلوب التنبيه'
                          : isF
                            ? 'اختاري الوقت واكتبي رسالتك أو اختاري أسلوب التنبيه'
                            : 'اختار الوقت واكتب رسالتك أو اختار أسلوب التنبيه'
                        : 'Set a time and pick your reminder message & vibe'}
                    </div>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0"
                    style={{
                      backgroundColor: reminderEnabled ? theme.primary : 'var(--theme-glass-strong)',
                      color: reminderEnabled ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {reminderEnabled ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'إيقاف' : 'Off')}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {reminderEnabled && (
                    <motion.div
                      initial={{opacity: 0, height: 0}}
                      animate={{opacity: 1, height: 'auto'}}
                      exit={{opacity: 0, height: 0}}
                      className="overflow-hidden space-y-2.5 pt-1"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <label className="text-[11px] font-medium shrink-0" style={{color: 'var(--theme-muted)'}}>
                          {isAr ? 'وقت التذكير' : 'Reminder time'}
                        </label>
                        <input
                          type="time"
                          value={reminderTime}
                          onChange={(e) => setReminderTime(e.target.value)}
                          className="min-h-[38px] rounded-xl px-3 text-xs tabular-nums outline-none"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
                          {isAr ? 'نبرة الرسالة (اختيار سريع)' : 'Quick tone presets'}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {REMINDER_VIBES.map((v) => {
                            const active = reminderVibe === v.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => handleSelectReminderVibe(v.id)}
                                className="min-h-[36px] rounded-xl px-2 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-all"
                                style={{
                                  backgroundColor: active ? theme.primary : 'var(--theme-glass-strong)',
                                  color: active ? theme.onPrimary : 'var(--theme-ink)',
                                }}
                              >
                                <span>{v.emoji}</span>
                                <span>{isAr ? v.labelAr : v.labelEn}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-medium block" style={{color: 'var(--theme-muted)'}}>
                          {isAr ? 'رسالة الإشعار الأساسية' : 'Primary notification message'}
                        </label>
                        <input
                          type="text"
                          value={reminderMessage}
                          onChange={(e) => setReminderMessage(e.target.value)}
                          placeholder={
                            isAr
                              ? 'اكتب رسالتك الأساسية (مثلاً: يلا يا بطل 💪 أو وقت وردك ✨)'
                              : 'Primary message (e.g., You got this 💪)'
                          }
                          className="w-full min-h-[40px] rounded-xl px-3 text-xs outline-none"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-medium block" style={{color: 'var(--theme-muted)'}}>
                          {isAr
                            ? 'رسالة إشعار بديلة (اختياري لكسر الملل)'
                            : 'Alternative message (optional — rotates randomly)'}
                        </label>
                        <input
                          type="text"
                          value={reminderMessageAlt}
                          onChange={(e) => setReminderMessageAlt(e.target.value)}
                          placeholder={
                            isAr
                              ? 'رسالة ثانية مختلفة عشان الإشعار يبدّل بينهم عشوائياً 🎲'
                              : 'Optional 2nd message so reminders alternate randomly 🎲'
                          }
                          className="w-full min-h-[40px] rounded-xl px-3 text-xs outline-none"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={handleTestHabitReminder}
                          className="min-h-[32px] px-3 rounded-lg text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: theme.primary}}
                        >
                          <Bell className="w-3 h-3" />
                          <span>{isAr ? 'تجربة الإشعار' : 'Test notification'}</span>
                        </button>
                        {reminderTestMsg && (
                          <span className="text-[10px] font-medium" style={{color: theme.primary}}>
                            {reminderTestMsg}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHabitModal(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {c.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary">
                  {editingHabitId ? c.save : c.add}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Modal: Add Dynamic Supplement / Medication */}
      <ModalPortal open={showSuppModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowSuppModal(false)}
        >
          <motion.form
            onSubmit={submitSupplement}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-sm space-y-4`}
          >
              <h3 className="font-display text-xl font-bold">{c.addSupplement}</h3>
              <input
                type="text"
                required
                value={suppName}
                onChange={(e) => setSuppName(e.target.value)}
                placeholder={isAr ? 'اسم الدواء أو الفيتامين' : 'Supplement or medication name'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              <input
                type="text"
                value={suppDose}
                onChange={(e) => setSuppDose(e.target.value)}
                placeholder={isAr ? 'الجرعة (مثلاً: 1 قرص / 500mg)' : 'Dose (e.g., 1 pill / 500mg)'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                {PILL_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setSuppEmoji(em)}
                    className="w-9 h-9 rounded-xl text-lg flex items-center justify-center"
                    style={{backgroundColor: suppEmoji === em ? theme.primary : 'var(--theme-soft)'}}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {PILL_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setSuppColor(col)}
                    className="w-8 h-8 rounded-full transition-transform active:scale-90"
                    style={{
                      backgroundColor: col,
                      outline: suppColor === col ? '3px solid var(--theme-ink)' : 'none',
                      outlineOffset: '2px',
                    }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setShowSuppModal(false)} className="min-h-[44px] px-4 rounded-2xl text-sm" style={{backgroundColor: 'var(--theme-soft)'}}>
                  {c.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary">
                  {c.add}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Modal: Conditional Streak Freeze */}
      <ModalPortal open={showFreezeModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowFreezeModal(false)}
        >
          <motion.div
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold">
                    {freezeTarget
                      ? isAr
                        ? `❄️ تجميد ستريك «${freezeTarget.emoji} ${freezeTarget.label}»`
                        : `❄️ Freeze "${freezeTarget.emoji} ${freezeTarget.label}"`
                      : `🧊 ${c.freezeTitle}`}
                  </h3>
                  <p className="text-xs mt-1 leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    {freezeTarget
                      ? isAr
                        ? 'اكتب أو سجّل عذرك اللطيف — العادة دي بس هي اللي هتتجمد النهاردة، وباقي عاداتك هتكمل عدّ طبيعي جداً في الستريك!'
                        : 'Write or record your gentle reason — only this habit will pause today while all your other habits keep counting normally!'
                      : c.freezeSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowFreezeModal(false);
                    setFreezeTarget(null);
                  }}
                  className="p-2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={3}
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
                placeholder={
                  freezeTarget
                    ? isAr
                      ? 'مثلاً: كنت تعبان شوية أو وقتي اتزحم، وهكملها بكرة بإذن الله...'
                      : 'e.g., Needed a breather on this one habit today, back tomorrow...'
                    : c.freezePlaceholder
                }
                className="w-full rounded-2xl p-3.5 text-sm outline-none resize-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleFreezeMic}
                  className="min-h-[44px] px-4 rounded-2xl text-xs font-medium flex items-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: isRecordingFreeze ? '#E63946' : 'var(--theme-soft)',
                    color: isRecordingFreeze ? '#FFFFFF' : 'var(--theme-ink)',
                  }}
                >
                  {isRecordingFreeze ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {isTranscribingFreeze ? (isAr ? 'جاري التحويل...' : 'Transcribing...') : isRecordingFreeze ? (isAr ? 'إيقاف' : 'Stop') : (isAr ? 'سجّل صوت' : 'Record')}
                </button>
                <button
                  type="button"
                  disabled={!freezeReason.trim()}
                  onClick={submitFreeze}
                  className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary disabled:opacity-50 cursor-pointer"
                >
                  {freezeTarget
                    ? isAr ? 'تجميد العادة دي ❄️' : 'Freeze This Habit ❄️'
                    : c.activateFreeze}
                </button>
              </div>
          </motion.div>
        </motion.div>
      </ModalPortal>

      {/* Modal: Add Single or Recurring Weekly Event */}
      <ModalPortal open={showEventModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowEventModal(false)}
        >
          <motion.form
            onSubmit={submitEvent}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">{c.addEvent}</h3>
                <button type="button" onClick={() => setShowEventModal(false)} className="p-2 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                type="text"
                required
                value={newEvTitle}
                onChange={(e) => setNewEvTitle(e.target.value)}
                placeholder={isAr ? 'مثلاً: تمرين سباحة أو محاضرة' : 'e.g., Swimming workout or Lecture'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              {/* Time picker */}
              <div className="space-y-1">
                <label className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'الساعة' : 'Time'}
                </label>
                <input
                  type="time"
                  value={newEvTime}
                  onChange={(e) => setNewEvTime(e.target.value)}
                  className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm tabular-nums outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>

              {/* Category icon chips */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'النوع' : 'Category'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(CATEGORY_LABEL) as AgendaEvent['category'][]).map((k) => {
                    const active = newEvCat === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setNewEvCat(k)}
                        className="min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
                        style={{
                          backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                          color: active ? theme.onPrimary : 'var(--theme-ink)',
                        }}
                      >
                        <span>{CATEGORY_LABEL[k].icon}</span>
                        <span>{isAr ? CATEGORY_LABEL[k].ar : CATEGORY_LABEL[k].en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weekly Recurring Toggle & Day Selector */}
              <div
                className="rounded-2xl p-3.5 space-y-3"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  border: newEvRecurring ? `1.5px solid ${theme.primary}` : '1px solid var(--theme-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setNewEvRecurring((prev) => {
                      const next = !prev;
                      if (next && newEvDays.length === 0) {
                        const [y, m, d] = todayISO.split('-').map(Number);
                        setNewEvDays([new Date(y, m - 1, d).getDay()]);
                      }
                      return next;
                    });
                  }}
                  className="w-full flex items-center justify-between gap-2 text-start cursor-pointer"
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>🔄</span>
                    <span>{isAr ? 'موعد متكرر أسبوعياً' : 'Repeat weekly'}</span>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold"
                    style={{
                      backgroundColor: newEvRecurring ? theme.primary : 'var(--theme-glass-strong)',
                      color: newEvRecurring ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {newEvRecurring ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'مرة واحدة' : 'Once')}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {newEvRecurring && (
                    <motion.div
                      initial={{opacity: 0, height: 0}}
                      animate={{opacity: 1, height: 'auto'}}
                      exit={{opacity: 0, height: 0}}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {WEEKDAY_CHIPS.map((day) => {
                          const selected = newEvDays.includes(day.jsDay);
                          return (
                            <button
                              key={day.jsDay}
                              type="button"
                              onClick={() => toggleEventDay(day.jsDay)}
                              className="min-h-[36px] px-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all"
                              style={{
                                backgroundColor: selected ? theme.primary : 'var(--theme-glass-strong)',
                                color: selected ? theme.onPrimary : 'var(--theme-ink)',
                              }}
                            >
                              {isAr ? day.ar : day.en}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] mt-2" style={{color: 'var(--theme-muted)'}}>
                        {isAr
                          ? 'سيظهر الموعد تلقائياً في صفحتي «اليوم» و«الأسبوعي» ويمكنكِ إنهاؤه يومياً دون حذف التكرار.'
                          : 'Appears automatically in Today & Weekly views so you can check it off daily without removing future repeats.'}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {c.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary cursor-pointer"
                >
                  {c.add}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>
    </div>
  );
};

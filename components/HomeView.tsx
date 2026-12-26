import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  Check,
  CheckSquare,
  Clock,
  Compass,
  GraduationCap,
  Loader2,
  Mic,
  NotebookPen,
  Send,
  Sparkles,
  Sprout,
  Square,
  X,
} from 'lucide-react';
import type {
  AppState,
  AppView,
  CustomHabit,
  DailyHabits,
  HomeWidgetPrefs,
  MoodKey,
  ThemeWorld,
} from '../types';
import type {ActiveStudyTimerState} from '../hooks/useStudyTimer';
import {getCopy} from '../i18n';
import {getCycleInfo, isEventCompletedOnDate, isEventScheduledOnDate} from '../store/useAppStore';
import {EmotionQuadrantPicker} from './EmotionQuadrantPicker';
import {MOOD_META, getReadableAccent} from '../themes';

interface HomeViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  habits: DailyHabits;
  onNavigate: (view: AppView) => void;
  onSetMood: (dateISO: string, mood: MoodKey) => void;
  onSaveJournalEntry: (entry: {text: string; mood: MoodKey; moodEmoji: string}) => void;
  onToggleLowEnergyDay: (dateISO: string) => void;
  onTranscribeAudio: (blob: Blob) => Promise<string>;
  onProcessInput: (text: string, source: 'voice' | 'text') => Promise<{reply: string; badges: string[]}>;
  onUpdateHabits?: (dateISO: string, patch: Partial<DailyHabits>) => void;
  onIncrementCustom?: (id: string, dateISO: string, delta: number) => void;
  onToggleHomeWidget?: (key: keyof HomeWidgetPrefs, enabled: boolean) => void;
  sharedTimer?: ActiveStudyTimerState;
  onToggleStudyTimer?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  theme,
  todayISO,
  habits,
  onNavigate,
  onSetMood,
  onSaveJournalEntry,
  onToggleLowEnergyDay,
  onTranscribeAudio,
  onProcessInput,
  onUpdateHabits,
  onIncrementCustom,
}) => {
  const c = getCopy(state.language, state.gender, state.userName, state.arabicTone);
  const isAr = state.language === 'ar';
  const isMsa = state.arabicTone === 'msa';
  const isF = state.gender === 'female';
  const cycleInfo = getCycleInfo(state, todayISO);
  const labelAccent = getReadableAccent(theme);

  // Inline quick voice/text state
  const [text, setText] = useState('');
  const [draftSource, setDraftSource] = useState<'voice' | 'text'>('text');
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState<'idle' | 'transcribing' | 'parsing'>('idle');
  const [feedback, setFeedback] = useState<{reply: string; badges: string[]; isError?: boolean} | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Compact today stats
  const starterTotal = state.enabledStarterHabits.length;
  const starterDone = state.enabledStarterHabits.filter((key) => {
    if (key === 'water') return habits.water >= (cycleInfo.isRestMode ? 1 : 8);
    if (key === 'quran') return habits.quranPages >= (cycleInfo.isRestMode ? 1 : 4);
    if (key === 'steps') return habits.steps >= (cycleInfo.isRestMode ? 500 : 8000);
    return false;
  }).length;
  const customDone = state.customHabits.filter((h) => (habits.custom?.[h.id] ?? 0) >= Math.max(1, h.target)).length;
  const habitsTotal = starterTotal + state.customHabits.length;
  const habitsDone = starterDone + customDone;

  const todayEvents = state.agendaEvents.filter((ev) => isEventScheduledOnDate(ev, todayISO));
  const eventsDone = todayEvents.filter((ev) => isEventCompletedOnDate(ev, todayISO)).length;
  const currentMood: MoodKey = state.moodByDate[todayISO] ?? 'joyful';

  const [nowMs, setNowMs] = useState(() => Date.now());

  const upcomingEventInfo = useMemo(() => {
    const parseTimeToDate = (iso: string, timeStr: string): Date => {
      const [hh, mm] = (timeStr || '23:59').split(':').map((n) => Number(n) || 0);
      const d = new Date(`${iso}T00:00:00`);
      d.setHours(hh, mm, 0, 0);
      return d;
    };
    const tomorrow = new Date(`${todayISO}T12:00:00`);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowISO = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;

    const candidates = [
      ...todayEvents
        .filter((ev) => !isEventCompletedOnDate(ev, todayISO))
        .map((ev) => ({ev, dateISO: todayISO, isTomorrow: false, at: parseTimeToDate(todayISO, ev.time)})),
      ...state.agendaEvents
        .filter((ev) => isEventScheduledOnDate(ev, tomorrowISO) && !isEventCompletedOnDate(ev, tomorrowISO))
        .map((ev) => ({ev, dateISO: tomorrowISO, isTomorrow: true, at: parseTimeToDate(tomorrowISO, ev.time)})),
    ].filter((item) => item.at.getTime() >= nowMs - 15 * 60 * 1000);

    candidates.sort((a, b) => a.at.getTime() - b.at.getTime());
    return candidates[0] ?? null;
  }, [todayEvents, state.agendaEvents, todayISO, nowMs]);

  useEffect(() => {
    if (!upcomingEventInfo) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [Boolean(upcomingEventInfo)]);

  const formatCountdown = (targetMs: number): string => {
    const diffSec = Math.round((targetMs - nowMs) / 1000);
    if (diffSec <= 0) {
      return isAr ? 'الآن!' : 'Now!';
    }
    const hrs = Math.floor(diffSec / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    const secs = diffSec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const formattedDate = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${todayISO}T12:00:00`));

  const saveDirectToJournal = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const moodMeta = MOOD_META[currentMood] ?? MOOD_META.joyful;
    onSaveJournalEntry({text: clean, mood: currentMood, moodEmoji: moodMeta.emoji});
    setText('');
    setDraftSource('text');
    setFeedback({
      reply: isAr
        ? isMsa
          ? 'تم حفظ تدوينتك في الدفتر بنجاح ✍️'
          : isF
            ? 'اتحفظت تدوينتك في دفترك يا قمر ✍️'
            : 'اتحفظت تدوينتك في دفترك يا بطل ✍️'
        : 'Saved straight to your Journal ✍️',
      badges: [isAr ? 'حفظ مباشر' : 'Direct save'],
    });
  };

  const runProcess = async (raw: string, source: 'voice' | 'text') => {
    const clean = raw.trim();
    if (!clean) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setFeedback({
        reply: isAr
          ? 'أنت حالياً أوفلاين 📴 — استخراج المهام بالذكاء الاصطناعي محتاج نت، لكن تقدر تحفظ كلامك في دفترك عادي من زر «احفظ في دفتري»!'
          : 'You are offline 📴 — AI task extraction needs internet, but you can save straight to your Journal anytime!',
        badges: [],
        isError: true,
      });
      return;
    }
    setBusy('parsing');
    setFeedback(null);
    try {
      const result = await onProcessInput(clean, source);
      setFeedback({reply: result.reply, badges: result.badges});
      setText('');
      setDraftSource('text');
    } catch (err) {
      setFeedback({
        reply: err instanceof Error ? err.message : isAr ? 'حصلت مشكلة بسيطة، جرّب تاني.' : 'Something went wrong. Please retry.',
        badges: [],
        isError: true,
      });
    } finally {
      setBusy('idle');
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : 'audio/webm';
      const recorder = new MediaRecorder(stream, {mimeType: preferredMime});
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {type: preferredMime});
        if (blob.size < 250) return;
        setBusy('transcribing');
        try {
          const transcript = await onTranscribeAudio(blob);
          const cleanTranscript = transcript.trim();
          if (cleanTranscript) {
            setText((prev) => (prev.trim() ? `${prev.trim()} ${cleanTranscript}` : cleanTranscript));
            setDraftSource('voice');
            setFeedback(null);
            window.setTimeout(() => inputRef.current?.focus(), 60);
          }
          setBusy('idle');
        } catch (err) {
          setBusy('idle');
          setFeedback({
            reply: err instanceof Error ? err.message : isAr ? (state.arabicTone === 'msa' ? 'تعذر تحويل الصوت لنص.' : 'مش قادر أحوّل الصوت دلوقتي، جرّب تاني.') : 'Could not transcribe audio.',
            badges: [],
            isError: true,
          });
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setFeedback(null);
    } catch {
      setFeedback({
        reply: isAr ? (state.arabicTone === 'msa' ? 'يرجى السماح باستخدام الميكروفون من المتصفح أولاً.' : 'اسمح للمايك يشتغل من المتصفح الأول.') : 'Please allow microphone access first.',
        badges: [],
        isError: true,
      });
    }
  };

  const shortcuts: Array<{id: AppView; icon: typeof CheckSquare; label: string; hint: string}> = [
    {
      id: 'habits',
      icon: CheckSquare,
      label: c.nav.habits,
      hint: isAr ? `${habitsDone}/${habitsTotal} اليوم` : `${habitsDone}/${habitsTotal} today`,
    },
    {
      id: 'journal',
      icon: NotebookPen,
      label: c.nav.journal,
      hint: isAr ? `${state.journalEntries.length} تدوينة` : `${state.journalEntries.length} entries`,
    },
    {
      id: 'growth',
      icon: Sprout,
      label: c.nav.growth,
      hint: isAr ? 'تحديات وبودكاست' : 'Challenges & Hub',
    },
    {
      id: 'self',
      icon: Compass,
      label: c.nav.self,
      hint: isAr ? 'طاقتك وقواك' : 'Energy & Strengths',
    },
    {
      id: 'coacher',
      icon: GraduationCap,
      label: c.nav.coacher,
      hint: isAr ? 'مذاكرة وسعرات' : 'Study & Coaches',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Prominent Top Greeting Bar */}
      <motion.section
        initial={{opacity: 0, y: 10}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
        className="glass-card rounded-3xl p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
              <span>{formattedDate}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{theme.emojis[0]} {isAr ? theme.nameAr : theme.nameEn}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-snug flex flex-wrap items-center gap-2">
              <span>{c.greeting}</span>
              <span>
                {Array.isArray(state.dreamEmojis) && state.dreamEmojis.length > 0
                  ? state.dreamEmojis.slice(0, 3).join('')
                  : theme.emojis[1]}
              </span>
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onToggleLowEnergyDay(todayISO)}
            className="min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: cycleInfo.isRestMode ? theme.primary : 'var(--theme-soft)',
              color: cycleInfo.isRestMode ? theme.onPrimary : 'var(--theme-ink)',
            }}
          >
            <span aria-hidden="true">{cycleInfo.isRestMode ? '🫂' : '⚡'}</span>
            <span>
              {cycleInfo.isRestMode
                ? isAr ? 'وضع الراحة مفعّل' : 'Rest Mode On'
                : isAr ? 'يوم هادي؟' : 'Low Energy?'}
            </span>
          </button>
        </div>
      </motion.section>

      {/* Inline Quick Voice / Text Capture + Mood Picker */}
      <motion.section className="glass-card rounded-3xl p-4 sm:p-5 space-y-4">

        {/* Inline Quick Voice / Text Capture (Journal-First + Optional AI Task Extraction) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveDirectToJournal(text);
          }}
          className="space-y-2.5"
        >
          <div
            className="rounded-2xl p-2.5 space-y-2"
            style={{
              backgroundColor: 'var(--theme-glass-strong)',
              border: `1.5px solid ${recording ? '#EF4444' : draftSource === 'voice' && text.trim() ? theme.primary : `rgba(${theme.primaryRgb}, 0.28)`}`,
            }}
          >
            <div className="flex items-start gap-2">
              <button
                type="button"
                onClick={() => void toggleRecording()}
                disabled={busy !== 'idle'}
                aria-label={recording ? (isAr ? 'إيقاف التسجيل' : 'Stop recording') : (isAr ? 'تسجيل صوتي' : 'Record voice')}
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 disabled:opacity-50 mt-0.5"
                style={{
                  backgroundColor: recording ? '#EF4444' : theme.primary,
                  color: recording ? '#FFFFFF' : theme.onPrimary,
                }}
              >
                {busy === 'transcribing' ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : recording ? (
                  <Square className="w-4 h-4 fill-current" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>

              <textarea
                ref={inputRef}
                rows={text.length > 75 ? 4 : text.trim() ? 2 : 1}
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={busy !== 'idle'}
                placeholder={
                  recording
                    ? c.voiceListening
                    : busy === 'transcribing'
                      ? isAr ? 'بنكتب كلامك بسرعة...' : 'Transcribing...'
                      : busy === 'parsing'
                        ? c.voiceProcessing
                        : c.voicePlaceholder
                }
                className="flex-1 min-w-0 bg-transparent px-2 py-2.5 text-sm leading-relaxed outline-none resize-y max-h-44"
                style={{color: 'var(--theme-ink)'}}
              />

              {text.trim() && busy === 'idle' && (
                <button
                  type="button"
                  onClick={() => {
                    setText('');
                    setDraftSource('text');
                  }}
                  aria-label={isAr ? 'مسح النص' : 'Clear text'}
                  className="p-2 rounded-lg opacity-60 hover:opacity-100 cursor-pointer shrink-0 mt-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {(text.trim() || busy === 'parsing') && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
                <span className="text-[11px] font-medium px-1" style={{color: 'var(--theme-muted)'}}>
                  {draftSource === 'voice'
                    ? isAr
                      ? isMsa
                        ? 'احفظ نصك مباشرة في الدفتر، أو استخرج منه مهامك بالذكاء الاصطناعي.'
                        : 'احفظ كلامك في دفترك مباشرة، أو دوس «استخرج مهامي» لو حابب!'
                      : 'Save directly to your journal, or optionally extract tasks with AI.'
                    : isAr
                      ? 'الحفظ المباشر لا يغيّر جدولك إلا لو ضغطت «استخرج مهامي».'
                      : 'Direct save keeps your schedule untouched unless you tap Extract.'}
                </span>

                <div className="flex flex-wrap items-center gap-2 ms-auto">
                  <button
                    type="button"
                    disabled={!text.trim() || busy !== 'idle'}
                    onClick={() => void runProcess(text, draftSource)}
                    className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-40 transition-transform active:scale-95"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      color: labelAccent,
                      border: `1px solid rgba(${theme.primaryRgb}, 0.35)`,
                    }}
                  >
                    {busy === 'parsing' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{isAr ? 'استخرج مهامي ✨' : 'Extract Tasks ✨'}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={!text.trim() || busy !== 'idle'}
                    className="min-h-[40px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-40 transition-transform active:scale-95"
                    style={{
                      backgroundColor: theme.primary,
                      color: theme.onPrimary,
                    }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isAr ? (isMsa ? 'احفظ في الدفتر' : 'احفظ في دفتري') : 'Save to Journal'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <AnimatePresence>
            {feedback && (
              <motion.div
                initial={{opacity: 0, y: -4}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -4}}
                className="rounded-2xl px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs"
                style={{
                  backgroundColor: feedback.isError ? 'rgba(239,68,68,0.12)' : 'var(--theme-soft)',
                  color: feedback.isError ? '#DC2626' : 'var(--theme-ink)',
                }}
              >
                <div className="space-y-1.5 min-w-0">
                  <p className="font-medium leading-relaxed">{feedback.reply}</p>
                  {feedback.badges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold" style={{color: labelAccent}}>
                      {feedback.badges.map((b, i) => (
                        <span key={i}>
                          {b}
                          {i < feedback.badges.length - 1 && <span className="mx-1.5 opacity-40">·</span>}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Simple Natural Emotion Picker (optional Safe Sentence) */}
        {state.enabledModules.moodAndSafeSentence && (
          <div className="pt-3" style={{borderTop: '1px solid var(--theme-hairline)'}}>
            <EmotionQuadrantPicker
              currentMood={currentMood}
              language={state.language}
              arabicTone={state.arabicTone}
              gender={state.gender}
              theme={theme}
              onSelectMood={(mood) => onSetMood(todayISO, mood)}
              onSaveSafeSentence={onSaveJournalEntry}
            />
          </div>
        )}
      </motion.section>

      {/* Today's Schedule + Compact Next Up Countdown */}
      {(() => {
        const sortedEvents = [...todayEvents].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
        return (
          <section className="glass-card rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm sm:text-base font-bold flex items-center gap-1.5">
                  <Clock className="w-4 h-4 shrink-0" style={{color: labelAccent}} />
                  <span>{isAr ? 'جدول النهاردة' : "Today's Schedule"}</span>
                </h2>
                {upcomingEventInfo && (
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold"
                    style={{
                      backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                      color: labelAccent,
                      border: `1px solid rgba(${theme.primaryRgb}, 0.28)`,
                    }}
                  >
                    <span aria-hidden="true">⏰</span>
                    <span>
                      {isAr ? 'موعدك الجاي:' : 'Next:'}{' '}
                      <span className="truncate max-w-[140px] inline-block align-bottom">
                        {upcomingEventInfo.ev.title}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums opacity-90" dir="ltr">
                      {formatCountdown(upcomingEventInfo.at.getTime())}
                    </span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="text-[11px] font-bold cursor-pointer whitespace-nowrap"
                style={{color: labelAccent}}
              >
                {isAr ? 'عرض الكل ←' : 'View all →'}
              </button>
            </div>

            {sortedEvents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sortedEvents.slice(0, 4).map((ev) => {
                  const done = isEventCompletedOnDate(ev, todayISO);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onNavigate('habits')}
                      className="rounded-2xl px-3.5 py-2.5 text-start flex items-center justify-between gap-2.5 cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
                      style={{
                        backgroundColor: done ? `rgba(${theme.primaryRgb}, 0.12)` : 'var(--theme-soft)',
                        border: done ? `1px solid rgba(${theme.primaryRgb}, 0.3)` : '1px solid var(--theme-hairline)',
                      }}
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span
                          className="w-5 h-5 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: done ? theme.primary : 'var(--theme-glass-strong)',
                            color: done ? theme.onPrimary : labelAccent,
                          }}
                        >
                          {done ? <Check className="w-3 h-3" /> : <span className="w-1.5 h-1.5 rounded-full" style={{backgroundColor: labelAccent}} />}
                        </span>
                        <span
                          className={`text-xs sm:text-sm font-semibold truncate ${done ? 'line-through opacity-65' : ''}`}
                        >
                          {ev.title}
                        </span>
                      </div>
                      {ev.time && (
                        <span
                          className="text-[11px] font-mono font-bold tabular-nums shrink-0"
                          dir="ltr"
                          style={{color: 'var(--theme-muted)'}}
                        >
                          {ev.time}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="w-full rounded-2xl p-4 text-xs text-center cursor-pointer flex items-center justify-center gap-2"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
              >
                <span aria-hidden="true">🌿</span>
                <span>
                  {isAr
                    ? upcomingEventInfo
                      ? `يومك رايق النهاردة — موعدك الجاي بكرا الساعة ${upcomingEventInfo.ev.time}`
                      : 'مفيش مواعيد النهاردة — أضف جدولك من «عاداتي ويومي»'
                    : upcomingEventInfo
                      ? `Clear schedule today — next event tomorrow at ${upcomingEventInfo.ev.time}`
                      : 'No events scheduled today — add yours in Habits & Day'}
                </span>
              </button>
            )}
          </section>
        );
      })()}

      {/* Pinned Featured Habits (2 Mobile, 4 Tablet, 5 Desktop) */}
      {(() => {
        type FeaturedCard = {
          id: string;
          kind: 'starter' | 'custom';
          starterKey?: 'water' | 'quran' | 'steps';
          emoji: string;
          label: string;
          val: number;
          target: number;
          step: number;
        };

        const pinnedIds = Array.isArray(state.pinnedHabits) ? state.pinnedHabits : [];
        const pinnedCustom: CustomHabit[] = pinnedIds
          .map((id) => state.customHabits.find((h) => h.id === id))
          .filter((h): h is CustomHabit => Boolean(h));
        const orderedCustom = [
          ...pinnedCustom,
          ...state.customHabits.filter((h) => !pinnedIds.includes(h.id)),
        ];

        const starterCards: FeaturedCard[] = state.enabledStarterHabits.map((k) => {
          if (k === 'water') {
            return {
              id: 'starter-water',
              kind: 'starter',
              starterKey: 'water',
              emoji: '💧',
              label: isAr ? 'مياه' : 'Water',
              val: habits.water,
              target: cycleInfo.isRestMode ? 1 : 8,
              step: 1,
            };
          }
          if (k === 'quran') {
            return {
              id: 'starter-quran',
              kind: 'starter',
              starterKey: 'quran',
              emoji: '📖',
              label: isAr ? 'قرآن' : 'Quran',
              val: habits.quranPages,
              target: cycleInfo.isRestMode ? 1 : 4,
              step: 1,
            };
          }
          return {
            id: 'starter-steps',
            kind: 'starter',
            starterKey: 'steps',
            emoji: '👟',
            label: isAr ? 'خطوات' : 'Steps',
            val: habits.steps,
            target: cycleInfo.isRestMode ? 500 : 8000,
            step: 500,
          };
        });

        const customCards: FeaturedCard[] = orderedCustom.map((h) => {
          const effectiveTarget = cycleInfo.isRestMode
            ? Math.max(1, h.lowEnergyTarget ?? Math.ceil(h.target / 2))
            : Math.max(1, h.target);
          return {
            id: h.id,
            kind: 'custom',
            emoji: h.emoji,
            label: isAr ? h.nameAr : h.nameEn,
            val: habits.custom?.[h.id] ?? 0,
            target: effectiveTarget,
            step: 1,
          };
        });

        const featuredCards = [
          ...customCards.filter((card) => pinnedIds.includes(card.id)),
          ...starterCards,
          ...customCards.filter((card) => !pinnedIds.includes(card.id)),
        ].slice(0, 5);

        return (
          <section className="glass-card rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold flex items-center gap-1.5">
                <span aria-hidden="true">📌</span>
                <span>{isAr ? 'عاداتك المثبتة' : 'Pinned Habits'}</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="text-[11px] font-bold cursor-pointer"
                style={{color: labelAccent}}
              >
                {isAr ? 'كل العادات ←' : 'All habits →'}
              </button>
            </div>

            {featuredCards.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                {featuredCards.map((card, idx) => {
                  const done = card.val >= card.target;
                  const visibilityClass =
                    idx >= 4 ? 'hidden lg:flex' : idx >= 2 ? 'hidden md:flex' : 'flex';
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        if (card.kind === 'starter') {
                          if (!onUpdateHabits) {
                            onNavigate('habits');
                            return;
                          }
                          if (card.starterKey === 'water') {
                            onUpdateHabits(todayISO, {water: Math.max(0, habits.water + (done ? 0 : card.step))});
                          } else if (card.starterKey === 'quran') {
                            onUpdateHabits(todayISO, {quranPages: Math.max(0, habits.quranPages + (done ? 0 : card.step))});
                          } else {
                            onUpdateHabits(todayISO, {steps: Math.max(0, habits.steps + (done ? 0 : card.step))});
                          }
                        } else {
                          if (!onIncrementCustom) {
                            onNavigate('habits');
                            return;
                          }
                          onIncrementCustom(card.id, todayISO, done ? -1 : 1);
                        }
                      }}
                      className={`${visibilityClass} flex-col gap-1.5 rounded-2xl p-3 text-start cursor-pointer transition-transform active:scale-95 hover:-translate-y-0.5`}
                      style={{
                        backgroundColor: done ? `rgba(${theme.primaryRgb}, 0.16)` : 'var(--theme-soft)',
                        border: done ? `1.5px solid ${theme.primary}` : '1px solid var(--theme-hairline)',
                      }}
                    >
                      <div className="w-full flex items-center justify-between gap-1">
                        <span className="text-lg">{card.emoji}</span>
                        <span
                          className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                          style={{
                            backgroundColor: done ? theme.primary : 'var(--theme-glass-strong)',
                            color: done ? theme.onPrimary : labelAccent,
                          }}
                        >
                          {done ? <Check className="w-3.5 h-3.5" /> : '+'}
                        </span>
                      </div>
                      <div className="text-xs font-bold truncate w-full">{card.label}</div>
                      <div className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                        {card.val}/{card.target} {cycleInfo.isRestMode ? '🌙' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="w-full rounded-2xl p-4 text-xs text-center cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
              >
                {isAr
                  ? 'ثبّت أهم عاداتك من «عاداتي ويومي» لتظهر هنا بلمسة واحدة ✨'
                  : 'Pin your key habits from Habits & Day to check them off here in one tap ✨'}
              </button>
            )}
          </section>
        );
      })()}

      {/* 4 Compact Quick Summary Stat Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('habits')}
          className="glass-card rounded-2xl p-4 text-start cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <div className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
            {isAr ? 'عادات النهاردة' : 'Habits Today'}
          </div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums" style={{color: labelAccent}}>
            {habitsDone}/{habitsTotal}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('habits')}
          className="glass-card rounded-2xl p-4 text-start cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <div className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
            {c.streakLabel}
          </div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums">
            {state.streakCount} {c.days}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('habits')}
          className="glass-card rounded-2xl p-4 text-start cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <div className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
            {isAr ? 'مواعيد اليوم' : 'Schedule Today'}
          </div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums">
            {eventsDone}/{todayEvents.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('self')}
          className="glass-card rounded-2xl p-4 text-start cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <div className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
            {isAr ? (isMsa ? 'شرارات الأمل' : 'شراراتك') : 'Hope Sparks'}
          </div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums" style={{color: labelAccent}}>
            {state.sparks} ✨
          </div>
        </button>
      </div>



      {/* Compact Section Shortcuts */}
      <section className="glass-card rounded-3xl p-4 space-y-2.5">
        <div className="text-xs font-semibold px-1" style={{color: 'var(--theme-muted)'}}>
          {isAr ? (isF ? 'اختصارات سريعة لمساحتك' : 'اختصارات سريعة لمساحتك') : 'Quick Shortcuts'}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {shortcuts.map((sc) => {
            const Icon = sc.icon;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onNavigate(sc.id)}
                className="min-h-[58px] px-3 py-2.5 rounded-2xl flex items-center gap-2.5 text-start cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  color: 'var(--theme-ink)',
                }}
              >
                <Icon className="w-4 h-4 shrink-0" style={{color: labelAccent}} />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{sc.label}</div>
                  <div className="text-[10px] truncate" style={{color: 'var(--theme-muted)'}}>
                    {sc.hint}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

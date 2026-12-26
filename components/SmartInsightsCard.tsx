import React, {useState} from 'react';
import {motion} from 'framer-motion';
import {Loader2, Sparkles} from 'lucide-react';
import type {AppState, SmartInsightReport, ThemeWorld} from '../types';
import {apiFetch} from '../utils/apiKeys';

interface SmartInsightsCardProps {
  state: AppState;
  theme: ThemeWorld;
  onSaveInsights: (report: SmartInsightReport) => void;
}

export const SmartInsightsCard: React.FC<SmartInsightsCardProps> = ({
  state,
  theme,
  onSaveInsights,
}) => {
  const isAr = state.language === 'ar';
  const isF = state.gender === 'female';
  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analyze = async () => {
    setLoading(true);
    setError('');
    try {
      const dates = Array.from(
        new Set([
          ...Object.keys(state.dailyHabits),
          ...Object.keys(state.moodByDate),
          ...Object.keys(state.wellbeingByDate),
        ])
      )
        .sort()
        .slice(-45);

      const dailyRecords = dates.map((d) => ({
        date: d,
        mood: state.moodByDate[d] || null,
        water: state.dailyHabits[d]?.water ?? 0,
        quranPages: state.dailyHabits[d]?.quranPages ?? 0,
        steps: state.dailyHabits[d]?.steps ?? 0,
        supplementsTaken: state.dailyHabits[d]?.supplements?.length ?? 0,
        wellbeing: state.wellbeingByDate[d] || null,
      }));

      const studyHoursByDate: Record<string, number> = {};
      state.studyLogs.forEach((sl) => {
        studyHoursByDate[sl.date] = Number(((studyHoursByDate[sl.date] || 0) + sl.hours).toFixed(2));
      });

      const res = await apiFetch('/api/insights/patterns', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
          dailyRecords,
          studyHoursByDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze patterns.');
      onSaveInsights({
        generatedAt: new Date().toISOString(),
        headline: String(data.headline || ''),
        insights: Array.isArray(data.insights) ? data.insights : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const report = state.smartInsights;

  return (
    <motion.section
      initial={{opacity: 0, y: 10}}
      animate={{opacity: 1, y: 0}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5 shrink-0" style={{color: labelAccent}} />
            <span>
              {isAr
                ? isF
                  ? 'اكتشافات ذكية عنكِ ✨'
                  : 'اكتشافات ذكية عنك ✨'
                : 'Smart Pattern Insights ✨'}
            </span>
          </h2>
          <p className="text-xs mt-0.5" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'روابط حلوة بين عاداتك ومودك وطاقتك عشان تعرف إيه اللي بيريحك'
              : 'Gentle positive correlations between your habits, mood & wellbeing battery'}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={analyze}
          className="min-h-[42px] px-4 rounded-2xl text-xs font-bold theme-btn-primary flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>
            {loading
              ? isAr
                ? 'جاري التحليل...'
                : 'Analyzing...'
              : report
                ? isAr
                  ? 'تحديث الاكتشافات'
                  : 'Refresh Insights'
                : isAr
                  ? 'اكتشف أنماطي'
                  : 'Discover Patterns'}
          </span>
        </button>
      </div>

      {error && <p className="text-xs text-rose-600 dark:text-rose-300">{error}</p>}

      {report ? (
        <div className="space-y-3">
          {report.headline && (
            <p className="text-sm font-medium leading-relaxed" style={{color: labelAccent}}>
              {report.headline}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {report.insights.map((ins, i) => (
              <div
                key={i}
                className="rounded-2xl p-4 space-y-1.5"
                style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
              >
                <div className="flex items-center gap-2 text-sm font-bold">
                  <span className="text-lg">{ins.emoji}</span>
                  <span>{ins.title}</span>
                </div>
                <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                  {ins.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs text-center py-4" style={{color: 'var(--theme-muted)'}}>
          {isAr
            ? 'اضغط «اكتشف أنماطي» ليبحث الذكاء الاصطناعي عن الروابط الإيجابية في يومياتك وعاداتك ✨'
            : 'Tap “Discover Patterns” to uncover gentle positive links in your logged days ✨'}
        </p>
      )}
    </motion.section>
  );
};

import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {ChevronLeft, ChevronRight, Lightbulb, Sparkles, X} from 'lucide-react';
import type {ArabicTone, Gender, ThemeWorld} from '../types';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface SelfGuideModalProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeWorld;
  language: 'ar' | 'en';
  arabicTone: ArabicTone;
  gender: Gender;
}

interface GuideStep {
  emoji: string;
  badge: string;
  title: string;
  summary: string;
  exampleLabel: string;
  example: string;
  tip: string;
  accent: string;
}

export const SelfGuideModal: React.FC<SelfGuideModalProps> = ({
  open,
  onClose,
  theme,
  language,
  arabicTone,
  gender,
}) => {
  const isAr = language === 'ar';
  const isEg = isAr && arabicTone !== 'msa';
  const isF = gender === 'female';
  const accent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const swipeStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const steps: GuideStep[] = isAr
    ? isEg
      ? [
          {
            emoji: '🔋',
            badge: 'الأداة 1 من 5',
            title: 'بطارية الرفاه (6 خلايا)',
            summary: isF
              ? 'طاقتك مش رقم واحد! ممكن تكوني شبعانة نوم (جسدي) بس دماغك مرهقة من كتر الموبايل (رقمي). البطارية دي بتساعدك تعرفي بالظبط أنهي خلية محتاجة شحن النهاردة من غير ما تحسي بذنب.'
              : 'طاقتك مش رقم واحد! ممكن تكون شبعان نوم (جسدي) بس دماغك مرهقة من كتر الموبايل (رقمي). البطارية دي بتساعدك تعرف بالظبط أنهي خلية محتاجة شحن النهاردة من غير ما تحس بذنب.',
            exampleLabel: 'مثال من يومك',
            example: isF
              ? 'لو جسدي 8/10 ورقمي 2/10، يبقى مش محتاجة تنامي أكتر… محتاجة بس تبعدي عن الشاشات نص ساعة وتتمشي أو تشربي مشروب دافي.'
              : 'لو جسدي 8/10 ورقمي 2/10، يبقى مش محتاج تنام أكتر… محتاج بس تبعد عن الشاشات نص ساعة وتتمشى أو تشرب مشروب دافي.',
            tip: isF
              ? 'قيّمي الـ 6 خلايا بسرعة بالليل أو الصبح، وكل خلية هتوريكي خطوة صغيرة تريحك.'
              : 'قيّم الـ 6 خلايا بسرعة بالليل أو الصبح، وكل خلية هتوريك خطوة صغيرة تريحك.',
            accent: '#0EA5E9',
          },
          {
            emoji: '🧭',
            badge: 'الأداة 2 من 5',
            title: 'بوصلة الذات',
            summary: isF
              ? 'بديل مريح ولطيف للأهداف الجامدة اللي بتضغطك. بدل ما تحطي خطة سنة كاملة، بتربطي قيمة بتحبيها (زي الهدوء أو التعلم) بعادة صغيرة أوي تجربيها لمدة 7 أيام بس.'
              : 'بديل مريح ولطيف للأهداف الجامدة اللي بتضغطك. بدل ما تحط خطة سنة كاملة، بتربط قيمة بتحبها (زي الهدوء أو التعلم) بعادة صغيرة أوي تجربها لمدة 7 أيام بس.',
            exampleLabel: 'مثال من يومك',
            example: isF
              ? 'قيمتي «الهدوء» ← عادتي الصغيرة: «3 أنفاس عميقة قبل ما أمسك الموبايل الصبح» لمدة أسبوع واحد.'
              : 'قيمتي «الهدوء» ← عادتي الصغيرة: «3 أنفاس عميقة قبل ما أمسك الموبايل الصبح» لمدة أسبوع واحد.',
            tip: isF
              ? 'لو العادة عجبتك بعد 7 أيام ثبّتيها… ولو لأ، غيّريها عادي خالص!'
              : 'لو العادة عجبتك بعد 7 أيام ثبّتها… ولو لأ، غيّرها عادي خالص!',
            accent: '#8B5CF6',
          },
          {
            emoji: '🏛️',
            badge: 'الأداة 3 من 5',
            title: 'متحف القوى (لا قوة بلا دليل)',
            summary: isF
              ? 'عشان دماغك ما تنساش إنك شاطرة، المتحف ده بيعلمك تثبتي لنفسك قوتك بموقف حقيقي حصل فعلاً النهاردة، مش بكلام عام ومش واضح زي «أنا كويسة».'
              : 'عشان دماغك ما تنساش إنك شاطر، المتحف ده بيعلمك تثبت لنفسك قوتك بموقف حقيقي حصل فعلاً النهاردة، مش بكلام عام ومش واضح زي «أنا كويس».',
            exampleLabel: 'مثال من يومك',
            example: isF
              ? 'بدل ما تكتبي «أنا صبورة»، اكتبي: «النهاردة مسكت أعصابي لما الموضوع اتأخر وحليت المشكلة بهدوء». كده بقى عندك دليل ملموس!'
              : 'بدل ما تكتب «أنا صبور»، اكتب: «النهاردة مسكت أعصابي لما الموضوع اتأخر وحليت المشكلة بهدوء». كده بقى عندك دليل ملموس!',
            tip: isF
              ? 'لما يومك يبقى صعب، افتحي المتحف واقري أدلتك بنفسك.'
              : 'لما يومك يبقى صعب، افتح المتحف واقرا أدلتك بنفسك.',
            accent: '#F59E0B',
          },
          {
            emoji: '💛',
            badge: 'الأداة 4 من 5',
            title: 'سمّي شعورك + جملة الأمان',
            summary: isF
              ? 'بتفصل بين شعورك الطبيعي وبين رد فعلك لحظة الضيق. لما تسمّي الشعور بدقة وتصيغي «جملة الأمان»، بتقدري تطلبي اللي محتاجاه بهدوء ومن غير خناق أو لوم.'
              : 'بتفصل بين شعورك الطبيعي وبين رد فعلك لحظة الضيق. لما تسمّي الشعور بدقة وتصيغ «جملة الأمان»، بتقدر تطلب اللي محتاجه بهدوء ومن غير خناق أو لوم.',
            exampleLabel: 'مثال من يومك',
            example: isF
              ? '«أنا حاسة بـ [ضغط] لما [الطلبات بتتجمع في وقت واحد] ومحتاجة [نص ساعة هدوء عشان أرتب أفكاري]».'
              : '«أنا حاسس بـ [ضغط] لما [الطلبات بتتجمع في وقت واحد] ومحتاج [نص ساعة هدوء عشان أرتب أفكاري]».',
            tip: isF
              ? 'هتلاقي «سمّي شعورك» كمان في صفحة النهاردة تحت المزاج، استخدميها وقت ما تحسي إنك متلخبطة.'
              : 'هتلاقي «سمّي شعورك» كمان في صفحة النهاردة تحت المزاج، استخدمها وقت ما تحس إنك متلخبط.',
            accent: '#EC4899',
          },
          {
            emoji: '🌿',
            badge: 'الأداة 5 من 5',
            title: 'التخلص من عادة سيئة',
            summary: isF
              ? 'مفيش جلد ذات ولا عدّاد بيعاقبك هنا! الفكرة كلها إنك تفهمي إيه السبب أو «المحفز» اللي بيخليكي تعملي العادة دي، وتبدليها بخطوة أهدأ وألطف.'
              : 'مفيش جلد ذات ولا عدّاد بيعاقبك هنا! الفكرة كلها إنك تفهم إيه السبب أو «المحفز» اللي بيخليك تعمل العادة دي، وتبدلها بخطوة أهدأ وألطف.',
            exampleLabel: 'مثال من يومك',
            example: isF
              ? 'لو بتسرحي في السكرول بالليل، سجّلي المحفز: «زهق وتعب بعد الساعة 11»، واستبدليه بـ: «وضع الكتاب جنب المخدة بدل الشاحن».'
              : 'لو بتسرح في السكرول بالليل، سجّل المحفز: «زهق وتعب بعد الساعة 11»، واستبدله بـ: «وضع الكتاب جنب المخدة بدل الشاحن».',
            tip: isF
              ? 'لو حصلت زلّة، سجّليها بلطف كمعلومة تساعدك المرة الجاية — ده مش فشل أبداً.'
              : 'لو حصلت زلّة، سجّلها بلطف كمعلومة تساعدك المرة الجاية — ده مش فشل أبداً.',
            accent: '#10B981',
          },
        ]
      : [
          {
            emoji: '🔋',
            badge: 'الأداة 1 من 5',
            title: 'بطارية الرفاه (6 خلايا)',
            summary: isF
              ? 'طاقتكِ ليست رقماً واحداً؛ قد تكونين مرتاحة جسدياً لكن ذهنكِ مرهق رقمياً من الشاشات. تساعدكِ البطارية على معرفة الخلية التي تحتاج إلى شحن اليوم.'
              : 'طاقتك ليست رقماً واحداً؛ قد تكون مرتاحاً جسدياً لكن ذهنك مرهق رقمياً من الشاشات. تساعدك البطارية على معرفة الخلية التي تحتاج إلى شحن اليوم.',
            exampleLabel: 'مثال عملي',
            example: 'إذا كانت الطاقة الجسدية 8/10 والرقمية 2/10، فما تحتاج إليه هو استراحة من الشاشات وليس مزيداً من النوم.',
            tip: 'قيّم الخلايا الست يومياً لتحصل على خطوة شحن لطيفة ومناسبة.',
            accent: '#0EA5E9',
          },
          {
            emoji: '🧭',
            badge: 'الأداة 2 من 5',
            title: 'بوصلة الذات',
            summary: 'بديل مرن ولطيف للأهداف الصارمة؛ تربط القيمة التي تحبها بعادة صغيرة تجرّبها لمدة 7 أيام فقط دون ضغط.',
            exampleLabel: 'مثال عملي',
            example: 'القيمة: «الهدوء» ← العادة الصغيرة: «3 أنفاس عميقة قبل لمس الهاتف صباحاً».',
            tip: 'بعد 7 أيام، ثبّتها إن أعجبتك أو بدّلها بكل أريحية.',
            accent: '#8B5CF6',
          },
          {
            emoji: '🏛️',
            badge: 'الأداة 3 من 5',
            title: 'متحف القوى (لا قوة بلا دليل)',
            summary: 'تعلّمك هذه الأداة أن تثبت لنفسك قدراتك بموقف حقيقي حدث في يومك، لا بكلمات عامة غير واضحة.',
            exampleLabel: 'مثال عملي',
            example: 'بدلاً من «أنا صبور»، اكتب: «حافظت على هدوئي اليوم عند التأخير وتعاملت مع الموقف بلطف».',
            tip: 'عد إلى المتحف في الأيام الصعبة لتتذكر أدلتك الحقيقية.',
            accent: '#F59E0B',
          },
          {
            emoji: '💛',
            badge: 'الأداة 4 من 5',
            title: 'تسمية الشعور + جملة الأمان',
            summary: 'تفصل بين الشعور المشروع وبين ردة الفعل، وتساعدك على التعبير عن احتياجك بهدوء ووضوح.',
            exampleLabel: 'مثال عملي',
            example: isF
              ? '«أشعر بـ [الضغط] عندما [تتراكم المهام] وأحتاج إلى [نصف ساعة هادئة لترتيب أفكاري]».'
              : '«أشعر بـ [الضغط] عندما [تتراكم المهام] وأحتاج إلى [نصف ساعة هادئة لترتيب أفكاري]».',
            tip: 'يمكنك استخدامها كلما شعرت بتشتت عاطفي أو ضيق.',
            accent: '#EC4899',
          },
          {
            emoji: '🌿',
            badge: 'الأداة 5 من 5',
            title: 'التخلص من عادة سيئة',
            summary: 'تركّز على فهم المحفّز واستبدال العادة بهدوء، دون لوم أو جلد للذات.',
            exampleLabel: 'مثال عملي',
            example: 'المحفّز: «الملل بعد الساعة 11 مساءً» ← البديل: «ترك الهاتف بعيداً وقراءة صفحتين من كتاب».',
            tip: 'الانتكاسة البسيطة معلومة تساعدك على التحسن وليست فشلاً.',
            accent: '#10B981',
          },
        ]
    : [
        {
          emoji: '🔋',
          badge: 'Tool 1 of 5',
          title: 'Wellbeing Battery (6 Cells)',
          summary:
            'Your energy isn’t one single number. You can feel well-rested physically while feeling completely drained digitally from scrolling. This shows which cell actually needs charging today.',
          exampleLabel: 'Real-life example',
          example:
            'Physical 8/10 + Digital 2/10 means you don’t need more sleep — you just need 30 quiet minutes away from screens.',
          tip: 'Tap the 6 cells anytime to spot gentle ways to recharge guilt-free.',
          accent: '#0EA5E9',
        },
        {
          emoji: '🧭',
          badge: 'Tool 2 of 5',
          title: 'Personal Compass',
          summary:
            'A cozy alternative to rigid goals. It links a personal value you care about with one tiny habit you test for just 7 days.',
          exampleLabel: 'Real-life example',
          example:
            'Value: "Calm" → Tiny habit: "Take 3 slow breaths before checking my phone each morning."',
          tip: 'Keep it if it feels good after 7 days — or tweak it with zero guilt.',
          accent: '#8B5CF6',
        },
        {
          emoji: '🏛️',
          badge: 'Tool 3 of 5',
          title: 'Museum of Strengths (Evidence First)',
          summary:
            'Instead of vague affirmations, this teaches your brain to trust your strengths using a real moment from your day as proof.',
          exampleLabel: 'Real-life example',
          example:
            'Instead of "I’m patient", log: "Today I stayed calm during a delay and solved the issue gently."',
          tip: 'Revisit your museum whenever self-doubt shows up.',
          accent: '#F59E0B',
        },
        {
          emoji: '💛',
          badge: 'Tool 4 of 5',
          title: 'Name Your Feeling + Safe Sentence',
          summary:
            'Separates your valid emotion from your reaction and helps you ask calmly for what you truly need.',
          exampleLabel: 'Real-life example',
          example:
            '"I feel [overwhelmed] when [tasks pile up at once] and I need [30 quiet minutes to reset]."',
          tip: 'Available inside Today’s mood check-in whenever emotions feel tangled.',
          accent: '#EC4899',
        },
        {
          emoji: '🌿',
          badge: 'Tool 5 of 5',
          title: 'Bad Habit Breaker',
          summary:
            'Focuses on spotting the trigger and gently replacing the habit — zero shame, zero harsh streak punishment.',
          exampleLabel: 'Real-life example',
          example:
            'Trigger: "Boredom after 11pm" → Gentle swap: "Leave the phone charging outside and read 2 pages."',
          tip: 'A slip-up is just useful feedback for next time, never a failure.',
          accent: '#10B981',
        },
      ];

  const current = steps[step];
  const isFirst = step === 0;
  const isLast = step === steps.length - 1;

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, next));
    if (clamped === step) return;
    setDir(clamped > step ? 1 : -1);
    setStep(clamped);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = e.clientX;
  };
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartRef.current === null) return;
    const dx = e.clientX - swipeStartRef.current;
    swipeStartRef.current = null;
    if (Math.abs(dx) < 50) return;
    if (isAr) {
      if (dx > 0) goTo(step + 1);
      else goTo(step - 1);
    } else {
      if (dx < 0) goTo(step + 1);
      else goTo(step - 1);
    }
  };

  return (
    <ModalPortal open={open}>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        className={MODAL_BACKDROP_CLASS}
        onClick={onClose}
      >
        <motion.div
          initial={{opacity: 0, scale: 0.94, y: 16}}
          animate={{opacity: 1, scale: 1, y: 0}}
          exit={{opacity: 0, scale: 0.94, y: 16}}
          transition={{type: 'spring', stiffness: 360, damping: 28}}
          {...modalEventBlocker}
          className={`${MODAL_PANEL_CLASS} w-full max-w-lg rounded-3xl flex flex-col`}
        >
            {/* Header */}
            <div
              className="flex items-center justify-between gap-3 px-5 py-4 border-b"
              style={{borderColor: 'var(--theme-hairline)'}}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                  style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`, color: accent}}
                >
                  <Lightbulb className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg font-bold truncate">
                    {isAr
                      ? isEg
                        ? 'دليل رحلتك مع ذاتك 💡'
                        : 'دليل رحلتك مع ذاتك 💡'
                      : 'Your Self-Discovery Guide 💡'}
                  </h2>
                  <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? isEg
                        ? 'اسحبي يمين أو شمال أو استخدمي الأسهم للتنقل'
                        : 'اسحب أو استخدم الأسهم للتنقل بين الخطوات'
                      : 'Swipe or use arrows to explore each tool'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer opacity-75 hover:opacity-100"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step Pills */}
            <div className="flex items-center justify-center gap-1.5 px-5 pt-4">
              {steps.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`${idx + 1}: ${s.title}`}
                  className="h-2 rounded-full transition-all cursor-pointer"
                  style={{
                    width: idx === step ? 28 : 10,
                    backgroundColor: idx === step ? current.accent : 'rgba(148,163,184,0.35)',
                  }}
                />
              ))}
            </div>

            {/* Swipeable Slide Content */}
            <div
              className="px-5 py-5 min-h-[290px] sm:min-h-[275px] flex flex-col justify-center overflow-hidden"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
            >
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div
                  key={step}
                  custom={dir}
                  initial={{opacity: 0, x: dir * (isAr ? -36 : 36)}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: dir * (isAr ? 36 : -36)}}
                  transition={{duration: 0.22}}
                  className="space-y-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 shadow-sm"
                      style={{
                        backgroundColor: `${current.accent}20`,
                        border: `1.5px solid ${current.accent}45`,
                      }}
                    >
                      {current.emoji}
                    </div>
                    <div className="min-w-0">
                      <div
                        className="text-[11px] font-bold"
                        style={{color: current.accent}}
                      >
                        {current.badge}
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-bold leading-snug">
                        {current.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed">{current.summary}</p>

                  <div
                    className="rounded-2xl p-3.5 space-y-1"
                    style={{
                      backgroundColor: `${current.accent}12`,
                      borderInlineStart: `3.5px solid ${current.accent}`,
                    }}
                  >
                    <div
                      className="text-[11px] font-bold flex items-center gap-1"
                      style={{color: current.accent}}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{current.exampleLabel}</span>
                    </div>
                    <p className="text-xs sm:text-[13px] leading-relaxed">{current.example}</p>
                  </div>

                  <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    💡 {current.tip}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer Navigation */}
            <div
              className="flex items-center justify-between gap-2 px-5 py-4 border-t"
              style={{borderColor: 'var(--theme-hairline)'}}
            >
              <button
                type="button"
                disabled={isFirst}
                onClick={() => goTo(step - 1)}
                className="min-h-[42px] px-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                <span>{isAr ? 'اللي قبله' : 'Back'}</span>
              </button>

              {isLast ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-6 rounded-2xl text-xs sm:text-sm font-bold theme-btn-primary cursor-pointer"
                >
                  {isAr
                    ? isEg
                      ? 'يلا نبدأ! ✨'
                      : 'ابدأ الآن ✨'
                    : 'Got it, let’s explore! ✨'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goTo(step + 1)}
                  className="min-h-[42px] px-5 rounded-2xl text-xs sm:text-sm font-bold theme-btn-primary flex items-center gap-1 cursor-pointer"
                >
                  <span>{isAr ? 'اللي بعده' : 'Next'}</span>
                  {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              )}
            </div>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
};

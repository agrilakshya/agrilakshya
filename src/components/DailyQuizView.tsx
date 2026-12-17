import {
  Bookmark,
  CheckCircle2,
  Languages,
  Newspaper,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { BookmarkedQuestion, DailyQuizItem, ExamLanguage } from '../types';

interface DailyQuizViewProps {
  items: DailyQuizItem[];
  bookmarkedIds: Set<string>;
  onToggleBookmark: (q: Omit<BookmarkedQuestion, 'savedAtMs'>) => void;
}

export function DailyQuizView({
  items,
  bookmarkedIds,
  onToggleBookmark,
}: DailyQuizViewProps) {
  const [sectionMode, setSectionMode] = useState<'QUIZ' | 'CURRENT_AFFAIRS'>('QUIZ');
  const [lang, setLang] = useState<ExamLanguage>('en');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const quizItems = useMemo(
    () => items.filter((i) => i.itemType === 'QUIZ'),
    [items]
  );
  const caItems = useMemo(
    () => items.filter((i) => i.itemType === 'CURRENT_AFFAIRS'),
    [items]
  );

  const quizStats = useMemo(() => {
    let attempted = 0;
    let correct = 0;
    quizItems.forEach((q) => {
      const chosen = selectedAnswers[q.id];
      if (chosen !== undefined) {
        attempted += 1;
        if (chosen === q.correctIndex) correct += 1;
      }
    });
    return { attempted, correct, total: quizItems.length };
  }, [quizItems, selectedAnswers]);

  return (
    <div className="space-y-6">
      {/* Header & Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
            Daily Agriculture Practice &amp; Schemes Desk
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#1A2327]">
            Daily Agri Quiz &amp; Current Affairs
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Quick instant-check MCQs and Government Agriculture Scheme capsules for ICAR, IBPS AFO &amp; State Exams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setSectionMode('QUIZ')}
              className={`px-3.5 py-2 rounded-md transition-colors whitespace-nowrap ${
                sectionMode === 'QUIZ'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              Daily Quiz ({quizItems.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionMode('CURRENT_AFFAIRS')}
              className={`px-3.5 py-2 rounded-md transition-colors whitespace-nowrap ${
                sectionMode === 'CURRENT_AFFAIRS'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              Govt Schemes &amp; CA ({caItems.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white hover:bg-slate-50 whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5 text-[#2E7D20]" />
            <span>{lang === 'en' ? 'हिन्दी में देखें' : 'View in English'}</span>
          </button>
        </div>
      </div>

      {sectionMode === 'QUIZ' ? (
        <div className="space-y-5">
          {/* Quick Score Progress Strip */}
          {quizItems.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-5 font-mono tabular-nums">
                <span className="text-slate-600">
                  Attempted:{' '}
                  <strong className="text-[#1A2327]">
                    {quizStats.attempted}/{quizStats.total}
                  </strong>
                </span>
                <span className="text-slate-600">
                  Correct: <strong className="text-[#2E7D20]">{quizStats.correct}</strong>
                </span>
              </div>
              {quizStats.attempted > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedAnswers({})}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1A2327]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Quiz</span>
                </button>
              )}
            </div>
          )}

          {quizItems.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-base font-semibold text-[#1A2327]">No daily quiz questions yet</p>
              <p className="text-sm text-slate-600">
                Publish new Daily Quiz MCQs from the Admin Panel.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {quizItems.map((item, idx) => {
                const chosen = selectedAnswers[item.id];
                const answered = chosen !== undefined;
                const useHi = lang === 'hi' && Boolean(item.titleHi);
                const qTitle = useHi ? item.titleHi : item.titleEn;
                const opts = useHi ? item.optionsHi : item.optionsEn;
                const explanation =
                  lang === 'hi' && item.summaryHi ? item.summaryHi : item.summaryEn;
                const isBookmarked = bookmarkedIds.has(item.id);

                return (
                  <article
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                          Q.{idx + 1} · {item.subject} · {item.publishDate || 'Daily Practice'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBookmark({
                              id: item.id,
                              testTitle: `Daily Quiz · ${item.subject}`,
                              subject: item.subject,
                              topic: item.publishDate || 'Daily Quiz',
                              questionEn: item.titleEn,
                              questionHi: item.titleHi,
                              optionsEn: item.optionsEn,
                              optionsHi: item.optionsHi,
                              correctIndex: item.correctIndex,
                              explanationEn: item.summaryEn,
                              explanationHi: item.summaryHi,
                            })
                          }
                          className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                            isBookmarked ? 'text-amber-600' : 'text-slate-400 hover:text-[#1A2327]'
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                          />
                          <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>

                      <h3 className="text-base font-bold text-[#1A2327] leading-snug">{qTitle}</h3>

                      <div className="space-y-2">
                        {opts.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          const isCorrect = optIdx === item.correctIndex;
                          let cls =
                            'bg-white border-slate-200 text-slate-700 hover:border-slate-300';
                          if (answered) {
                            if (isCorrect) {
                              cls =
                                'bg-[#EEF7EC] border-[#2E7D20] text-[#1A2327] font-semibold';
                            } else if (isSelected) {
                              cls = 'bg-red-50 border-red-300 text-red-900 font-medium';
                            } else {
                              cls = 'bg-slate-50/70 border-slate-200 text-slate-500';
                            }
                          }
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={answered}
                              onClick={() =>
                                setSelectedAnswers((prev) => ({
                                  ...prev,
                                  [item.id]: optIdx,
                                }))
                              }
                              className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 transition-colors ${cls}`}
                            >
                              <span>
                                <strong className="font-mono mr-2">
                                  {['A', 'B', 'C', 'D'][optIdx]}.
                                </strong>
                                {opt}
                              </span>
                              {answered && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-[#2E7D20] shrink-0" />
                              )}
                              {answered && isSelected && !isCorrect && (
                                <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {answered && explanation && (
                      <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed">
                        <span className="font-semibold text-[#1A2327]">Explanation: </span>
                        {explanation}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {caItems.length === 0 ? (
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <Newspaper className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-base font-semibold text-[#1A2327]">
                No current affairs or scheme capsules yet
              </p>
            </div>
          ) : (
            caItems.map((item) => {
              const useHi = lang === 'hi' && Boolean(item.titleHi);
              return (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#2E7D20]">{item.subject}</span>
                    <span>{item.publishDate || 'Exam Capsule'}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#1A2327] leading-snug">
                    {useHi ? item.titleHi : item.titleEn}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {useHi && item.summaryHi ? item.summaryHi : item.summaryEn}
                  </p>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

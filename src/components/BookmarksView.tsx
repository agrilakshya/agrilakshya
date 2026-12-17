import { Bookmark, CheckCircle2, Eye, EyeOff, Languages, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BookmarkedQuestion, ExamLanguage, getSubjectLabel } from '../types';

interface BookmarksViewProps {
  bookmarks: BookmarkedQuestion[];
  onRemoveBookmark: (q: Omit<BookmarkedQuestion, 'savedAtMs'>) => void;
}

export function BookmarksView({ bookmarks, onRemoveBookmark }: BookmarksViewProps) {
  const [lang, setLang] = useState<ExamLanguage>('en');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const subjects = useMemo(() => {
    const set = new Set<string>();
    bookmarks.forEach((b) => set.add(b.subject));
    return Array.from(set);
  }, [bookmarks]);

  const filtered = useMemo(() => {
    if (subjectFilter === 'ALL') return bookmarks;
    return bookmarks.filter((b) => b.subject === subjectFilter);
  }, [bookmarks, subjectFilter]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
            Personal Revision Flashcards
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#1A2327]">
            Saved Questions for Quick Revision ({bookmarks.length})
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Revisit tough MCQs saved from Mock Tests and Daily Quizzes. Use Flashcard mode to test your memory before revealing answers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {subjects.length > 0 && (
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-[#1A2327]"
            >
              <option value="ALL">All Subjects ({bookmarks.length})</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {getSubjectLabel(s).en}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white hover:bg-slate-50"
          >
            <Languages className="w-3.5 h-3.5 text-[#2E7D20]" />
            <span>{lang === 'en' ? 'हिन्दी में देखें' : 'View in English'}</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2.5">
          <Bookmark className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-base font-semibold text-[#1A2327]">
            No questions bookmarked yet
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Click <strong>Save</strong> on any question in your Mock Test Answer Key or Daily Agri Quiz to build your personal revision deck here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((q) => {
            const useHi = lang === 'hi' && Boolean(q.questionHi);
            const qText = useHi ? q.questionHi : q.questionEn;
            const opts = useHi ? q.optionsHi : q.optionsEn;
            const expText = lang === 'hi' && q.explanationHi ? q.explanationHi : q.explanationEn;
            const isShown = Boolean(revealedIds[q.id]);

            return (
              <article
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate">
                      {getSubjectLabel(q.subject).en} · {q.topic} · {q.testTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(q)}
                      title="Remove Bookmark"
                      className="text-slate-400 hover:text-red-600 shrink-0 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="text-base font-bold text-[#1A2327] leading-snug">{qText}</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                    {opts.map((opt, idx) => {
                      const isRight = isShown && idx === q.correctIndex;
                      return (
                        <div
                          key={idx}
                          className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 ${
                            isRight
                              ? 'bg-[#EEF7EC] border-[#2E7D20] text-[#1A2327] font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <span>
                            <strong className="font-mono mr-1.5">
                              {['A', 'B', 'C', 'D'][idx]}.
                            </strong>
                            {opt}
                          </span>
                          {isRight && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#2E7D20] shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <button
                    type="button"
                    onClick={() => toggleReveal(q.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    {isShown ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hide Answer</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Reveal Answer &amp; Explanation</span>
                      </>
                    )}
                  </button>

                  {isShown && expText && (
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                      <span className="font-semibold text-[#1A2327]">Explanation: </span>
                      {expText}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

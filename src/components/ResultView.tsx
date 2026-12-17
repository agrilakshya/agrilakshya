import { ArrowLeft, CheckCircle2, HelpCircle, Languages, RotateCcw, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ExamLanguage, SUBJECT_LABELS, SubjectCode, TestAttemptResult, TestQuestion } from '../types';

interface ResultViewProps {
  attempt: TestAttemptResult;
  questions: TestQuestion[] | null;
  onBackToTests: () => void;
  onRetakeTest?: (testId: string) => void;
}

type ReviewFilter = 'all' | 'wrong' | 'unattempted' | 'correct';

export function ResultView({
  attempt,
  questions,
  onBackToTests,
  onRetakeTest,
}: ResultViewProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [lang, setLang] = useState<ExamLanguage>('en');

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
  };

  const sectionRows = useMemo(() => {
    const order: SubjectCode[] = ['GK', 'ENGLISH', 'QUANT', 'AGRICULTURE'];
    return order
      .map((sub) => attempt.sectionSummary?.[sub])
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [attempt.sectionSummary]);

  const filteredQuestions = useMemo(() => {
    if (!questions || !attempt.answers) return [];
    return questions.filter((q) => {
      const chosen = attempt.answers?.[q.id];
      if (filter === 'wrong') return chosen !== undefined && chosen !== q.correctIndex;
      if (filter === 'unattempted') return chosen === undefined;
      if (filter === 'correct') return chosen === q.correctIndex;
      return true;
    });
  }, [questions, attempt.answers, filter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToTests}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#1A2327]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Mock Tests</span>
        </button>

        {onRetakeTest && (
          <button
            type="button"
            onClick={() => onRetakeTest(attempt.testId)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Re-Attempt Test</span>
          </button>
        )}
      </div>

      {/* Scorecard Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
              Performance Scorecard
            </p>
            <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[#1A2327]">
              {attempt.testTitle}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Candidate: {attempt.studentName} · Time Taken: {formatDuration(attempt.timeSpentSeconds)}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">Net Score Obtained</p>
            <p className="text-3xl font-bold font-mono tabular-nums text-[#2E7D20]">
              {attempt.score} <span className="text-base font-normal text-slate-500">/ {attempt.maxMarks}</span>
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Correct Answers</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#2E7D20]">
              {attempt.correctCount}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Wrong Answers (-0.25)</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-red-600">
              {attempt.wrongCount}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Unattempted</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-700">
              {attempt.unattemptedCount}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Accuracy</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#1A2327]">
              {attempt.accuracyPercent}%
            </p>
          </div>
        </div>

        {/* Subject-Wise Breakdown */}
        {sectionRows.length > 0 && (
          <div className="mt-6 overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Subject Section</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Qs</th>
                  <th className="py-3 px-4 font-semibold text-right">Attempted</th>
                  <th className="py-3 px-4 font-semibold text-right">Correct</th>
                  <th className="py-3 px-4 font-semibold text-right">Wrong</th>
                  <th className="py-3 px-4 font-semibold text-right">Net Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {sectionRows.map((sec) => (
                  <tr key={sec.subject}>
                    <td className="py-3 px-4 font-sans font-semibold text-[#1A2327]">
                      {SUBJECT_LABELS[sec.subject]?.en || sec.subject}
                    </td>
                    <td className="py-3 px-4 text-right">{sec.total}</td>
                    <td className="py-3 px-4 text-right">{sec.attempted}</td>
                    <td className="py-3 px-4 text-right text-[#2E7D20] font-semibold">
                      {sec.correct}
                    </td>
                    <td className="py-3 px-4 text-right text-red-600">{sec.wrong}</td>
                    <td className="py-3 px-4 text-right font-bold text-[#1A2327]">
                      {sec.marks} / {sec.maxMarks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Question-by-Question Bilingual Solution Review */}
      {questions && questions.length > 0 && attempt.answers && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-[#1A2327]">
                Answer Key &amp; Detailed Solutions
              </h2>
              <p className="text-xs text-slate-500">
                Review each question with explanations in English or Hindi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
                {(['all', 'wrong', 'unattempted', 'correct'] as ReviewFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1.5 rounded-md capitalize transition-colors ${
                      filter === f
                        ? 'bg-white text-[#1A2327] shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-[#1A2327]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Switch to हिन्दी' : 'Switch to English'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {filteredQuestions.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No questions match this filter.</p>
            ) : (
              filteredQuestions.map((q) => {
                const chosen = attempt.answers?.[q.id];
                const isCorrect = chosen === q.correctIndex;
                const isUnattempted = chosen === undefined;
                const useHi = lang === 'hi' && q.subject !== 'ENGLISH' && Boolean(q.questionHi);
                const qText = useHi ? q.questionHi : q.questionEn;
                const opts = useHi ? q.optionsHi : q.optionsEn;
                const expText =
                  lang === 'hi' && q.explanationHi ? q.explanationHi : q.explanationEn;

                return (
                  <div
                    key={q.id}
                    className="p-5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 font-medium">
                        Q.{q.index} · {SUBJECT_LABELS[q.subject]?.en} · {q.topic}
                      </span>
                      {isUnattempted ? (
                        <span className="inline-flex items-center gap-1 text-slate-600 font-semibold">
                          <HelpCircle className="w-3.5 h-3.5" /> Unattempted
                        </span>
                      ) : isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-[#2E7D20] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Correct (+1)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-600 font-semibold">
                          <XCircle className="w-3.5 h-3.5" /> Incorrect (-0.25)
                        </span>
                      )}
                    </div>

                    <p className="text-sm sm:text-base font-semibold text-[#1A2327] leading-relaxed">
                      {qText}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                      {opts.map((opt, idx) => {
                        const isRight = idx === q.correctIndex;
                        const isChosen = idx === chosen;
                        let cls = 'bg-white border-slate-200 text-slate-700';
                        if (isRight) {
                          cls = 'bg-[#EEF7EC] border-[#2E7D20] text-[#1A2327] font-medium';
                        } else if (isChosen && !isRight) {
                          cls = 'bg-red-50 border-red-300 text-red-900';
                        }
                        return (
                          <div
                            key={idx}
                            className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between gap-2 ${cls}`}
                          >
                            <span>
                              <strong className="font-mono mr-2">{['A', 'B', 'C', 'D'][idx]}.</strong>
                              {opt}
                            </span>
                            {isRight && (
                              <span className="text-[11px] font-semibold text-[#2E7D20] shrink-0">
                                Correct
                              </span>
                            )}
                            {isChosen && !isRight && (
                              <span className="text-[11px] font-semibold text-red-600 shrink-0">
                                Your Answer
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {expText && (
                      <div className="p-3.5 rounded-lg bg-white border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed">
                        <span className="font-semibold text-[#1A2327]">Explanation: </span>
                        {expText}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}
    </div>
  );
}

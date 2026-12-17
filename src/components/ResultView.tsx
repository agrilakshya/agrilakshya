import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  FileText,
  Flag,
  Gauge,
  HelpCircle,
  Languages,
  RotateCcw,
  Send,
  TrendingUp,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchTestDrivePdfLink,
  fetchTestLeaderboard,
  submitQuestionReport,
} from '../services/portalService';
import {
  BookmarkedQuestion,
  ExamLanguage,
  getSubjectLabel,
  TestAttemptResult,
  TestQuestion,
  TestRankEntry,
} from '../types';

interface ResultViewProps {
  attempt: TestAttemptResult;
  questions: TestQuestion[] | null;
  userId?: string | null;
  userName?: string;
  bookmarkedIds?: Set<string>;
  onToggleBookmark?: (q: Omit<BookmarkedQuestion, 'savedAtMs'>) => void;
  onLogin?: () => Promise<void>;
  onBackToTests: () => void;
  onRetakeTest?: (testId: string) => void;
}

type ReviewFilter = 'all' | 'wrong' | 'unattempted' | 'correct';

export function ResultView({
  attempt,
  questions,
  userId,
  userName,
  bookmarkedIds,
  onToggleBookmark,
  onLogin,
  onBackToTests,
  onRetakeTest,
}: ResultViewProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [lang, setLang] = useState<ExamLanguage>('en');
  const [leaderboard, setLeaderboard] = useState<TestRankEntry[]>([]);
  const [loadingRanks, setLoadingRanks] = useState(false);
  const [drivePdfUrl, setDrivePdfUrl] = useState('');

  // Question Report Modal State
  const [reportTarget, setReportTarget] = useState<TestQuestion | null>(null);
  const [reportNote, setReportNote] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState('');
  const [reportedQuestionIds, setReportedQuestionIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    void fetchTestDrivePdfLink(attempt.testId)
      .then(setDrivePdfUrl)
      .catch(() => setDrivePdfUrl(''));
  }, [attempt.testId]);

  useEffect(() => {
    if (!userId) return;
    setLoadingRanks(true);
    void fetchTestLeaderboard(attempt.testId)
      .then(setLeaderboard)
      .catch(() => setLeaderboard([]))
      .finally(() => setLoadingRanks(false));
  }, [attempt.testId, attempt.score, userId]);

  const myRankIdx = useMemo(
    () => (userId ? leaderboard.findIndex((e) => e.userId === userId) : -1),
    [leaderboard, userId]
  );

  const topperEntry = leaderboard[0] || null;

  const averageScore = useMemo(() => {
    if (leaderboard.length === 0) return null;
    const sum = leaderboard.reduce((acc, e) => acc + e.score, 0);
    return Number((sum / leaderboard.length).toFixed(2));
  }, [leaderboard]);

  const percentile = useMemo(() => {
    if (leaderboard.length === 0 || myRankIdx < 0) return null;
    return Number((((leaderboard.length - myRankIdx) / leaderboard.length) * 100).toFixed(1));
  }, [leaderboard.length, myRankIdx]);

  const attemptedTotal = attempt.correctCount + attempt.wrongCount;
  const avgSecPerQuestion =
    attemptedTotal > 0 ? Number((attempt.timeSpentSeconds / attemptedTotal).toFixed(1)) : 0;

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
  };

  const sectionRows = useMemo(() => {
    const entries = Object.values(attempt.sectionSummary || {});
    return entries.filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [attempt.sectionSummary]);

  const weakSubjects = useMemo(
    () =>
      sectionRows.filter(
        (sec) => sec.attempted > 0 && (sec.correct / sec.attempted) * 100 < 50
      ),
    [sectionRows]
  );

  const strongSubjects = useMemo(
    () =>
      sectionRows.filter(
        (sec) => sec.attempted > 0 && (sec.correct / sec.attempted) * 100 >= 75
      ),
    [sectionRows]
  );

  const availableReviewSubjects = useMemo(() => {
    if (!questions) return [];
    const set = new Set<string>();
    questions.forEach((q) => set.add(q.subject));
    return Array.from(set);
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    if (!questions || !attempt.answers) return [];
    return questions.filter((q) => {
      if (subjectFilter !== 'ALL' && q.subject !== subjectFilter) return false;
      const chosen = attempt.answers?.[q.id];
      if (filter === 'wrong') return chosen !== undefined && chosen !== q.correctIndex;
      if (filter === 'unattempted') return chosen === undefined;
      if (filter === 'correct') return chosen === q.correctIndex;
      return true;
    });
  }, [questions, attempt.answers, filter, subjectFilter]);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !userId) return;
    if (reportNote.trim().length < 4) {
      setReportError('Please enter at least 4 characters explaining the issue.');
      return;
    }
    setReportSubmitting(true);
    setReportError('');
    try {
      await submitQuestionReport({
        reporterId: userId,
        reporterName: userName || attempt.studentName || 'Student',
        testId: attempt.testId,
        testTitle: attempt.testTitle,
        questionId: reportTarget.id,
        questionText: reportTarget.questionEn || reportTarget.questionHi,
        issueNote: reportNote.trim(),
      });
      setReportedQuestionIds((prev) => new Set(prev).add(reportTarget.id));
      setReportTarget(null);
      setReportNote('');
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Unable to send report right now.');
    } finally {
      setReportSubmitting(false);
    }
  };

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

        <div className="flex flex-wrap items-center gap-2">
          {drivePdfUrl && (
            <a
              href={drivePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1A2327] bg-[#EEF7EC] border border-[#2E7D20]/30 hover:bg-[#e1f1de] rounded-lg"
            >
              <FileText className="w-3.5 h-3.5 text-[#2E7D20]" />
              <span>Solution / Paper PDF (Drive)</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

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
      </div>

      {/* Scorecard Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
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
          <div className="flex flex-wrap items-center gap-6">
            {myRankIdx >= 0 && (
              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-500">Your Rank</p>
                <p className="text-3xl font-bold font-mono tabular-nums text-[#1A2327]">
                  #{myRankIdx + 1}{' '}
                  <span className="text-sm font-normal text-slate-500">
                    / {leaderboard.length}
                  </span>
                </p>
              </div>
            )}
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500">Net Score Obtained</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-[#2E7D20]">
                {attempt.score}{' '}
                <span className="text-base font-normal text-slate-500">/ {attempt.maxMarks}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Correct Answers</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#2E7D20]">
              {attempt.correctCount}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Wrong Answers</p>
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

        {/* Speed, Topper, Average & Percentile Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-white border border-slate-200">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-slate-400" />
              <span>Speed / Question</span>
            </p>
            <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#1A2327]">
              {avgSecPerQuestion}s{' '}
              <span className="text-xs font-sans font-normal text-slate-500">per attempted Q</span>
            </p>
          </div>

          {topperEntry && (
            <div className="p-4 rounded-lg bg-white border border-slate-200">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#2E7D20]" />
                <span>Topper Score</span>
              </p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#2E7D20]">
                {topperEntry.score}{' '}
                <span className="text-xs font-normal text-slate-500">/ {topperEntry.maxMarks}</span>
              </p>
            </div>
          )}

          {averageScore !== null && (
            <div className="p-4 rounded-lg bg-white border border-slate-200">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-slate-400" />
                <span>Average Score</span>
              </p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#1A2327]">
                {averageScore}{' '}
                <span className="text-xs font-sans font-normal text-slate-500">
                  ({leaderboard.length} tests)
                </span>
              </p>
            </div>
          )}

          {percentile !== null && (
            <div className="p-4 rounded-lg bg-[#EEF7EC] border border-[#2E7D20]/30">
              <p className="text-xs text-[#2E7D20] font-semibold">Estimated Percentile</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#1A2327]">
                {percentile}%ile
              </p>
            </div>
          )}
        </div>

        {/* Subject-Wise Breakdown with Strong / Weak Area Classification */}
        {sectionRows.length > 0 && (
          <div className="space-y-3">
            {(strongSubjects.length > 0 || weakSubjects.length > 0) && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                {strongSubjects.length > 0 && (
                  <span className="text-[#2E7D20] font-semibold">
                    Strong Areas: {strongSubjects.map((s) => getSubjectLabel(s.subject).en).join(', ')}
                  </span>
                )}
                {weakSubjects.length > 0 && (
                  <span className="text-red-700 font-semibold">
                    Needs Revision (&lt;50% Acc):{' '}
                    {weakSubjects.map((s) => getSubjectLabel(s.subject).en).join(', ')}
                  </span>
                )}
              </div>
            )}

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Subject Section</th>
                    <th className="py-3 px-4 font-semibold text-right">Total Qs</th>
                    <th className="py-3 px-4 font-semibold text-right">Attempted</th>
                    <th className="py-3 px-4 font-semibold text-right">Correct</th>
                    <th className="py-3 px-4 font-semibold text-right">Wrong</th>
                    <th className="py-3 px-4 font-semibold">Accuracy &amp; Focus</th>
                    <th className="py-3 px-4 font-semibold text-right">Net Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {sectionRows.map((sec) => {
                    const secAcc =
                      sec.attempted > 0 ? Math.round((sec.correct / sec.attempted) * 100) : 0;
                    const statusLabel =
                      sec.attempted === 0
                        ? 'Skipped'
                        : secAcc >= 75
                        ? 'Strong'
                        : secAcc >= 50
                        ? 'Average'
                        : 'Needs Revision';
                    const statusCls =
                      sec.attempted === 0
                        ? 'text-slate-500'
                        : secAcc >= 75
                        ? 'text-[#2E7D20]'
                        : secAcc >= 50
                        ? 'text-amber-700'
                        : 'text-red-600';
                    const barColor =
                      sec.attempted === 0
                        ? 'bg-slate-300'
                        : secAcc >= 75
                        ? 'bg-[#2E7D20]'
                        : secAcc >= 50
                        ? 'bg-amber-500'
                        : 'bg-red-500';

                    return (
                      <tr key={sec.subject}>
                        <td className="py-3 px-4 font-sans font-semibold text-[#1A2327]">
                          {getSubjectLabel(sec.subject).en}
                        </td>
                        <td className="py-3 px-4 text-right">{sec.total}</td>
                        <td className="py-3 px-4 text-right">{sec.attempted}</td>
                        <td className="py-3 px-4 text-right text-[#2E7D20] font-semibold">
                          {sec.correct}
                        </td>
                        <td className="py-3 px-4 text-right text-red-600">{sec.wrong}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 min-w-[140px]">
                            <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${barColor}`}
                                style={{ width: `${secAcc}%` }}
                              />
                            </div>
                            <span className={`font-sans text-xs font-semibold ${statusCls}`}>
                              {sec.attempted > 0 ? `${secAcc}% · ${statusLabel}` : 'Skipped'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#1A2327]">
                          {sec.marks} / {sec.maxMarks}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Test Leaderboard Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#1A2327] flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#2E7D20]" />
              <span>Mock Test Leaderboard &amp; Student Ranks</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare your performance with other candidates who attempted this test.
            </p>
          </div>
          {leaderboard.length > 0 && (
            <span className="text-xs font-mono tabular-nums font-semibold text-slate-600">
              Total Ranked Candidates: {leaderboard.length}
            </span>
          )}
        </div>

        {!userId ? (
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-700">
              Sign in with Google to save your score to the official All-India leaderboard and see your exact rank, percentile, and topper comparison.
            </p>
            {onLogin && (
              <button
                type="button"
                onClick={() => void onLogin()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0"
              >
                Sign In with Google
              </button>
            )}
          </div>
        ) : loadingRanks ? (
          <p className="text-sm text-slate-500 py-4">Calculating leaderboard rankings...</p>
        ) : leaderboard.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            You are among the first ranked participants for this test!
          </p>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 px-4 font-semibold">Rank</th>
                  <th className="py-3 px-4 font-semibold">Candidate</th>
                  <th className="py-3 px-4 font-semibold text-right">Score</th>
                  <th className="py-3 px-4 font-semibold text-right">Accuracy</th>
                  <th className="py-3 px-4 font-semibold text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {leaderboard.slice(0, 50).map((entry, idx) => {
                  const isMe = entry.userId === userId;
                  return (
                    <tr key={entry.id} className={isMe ? 'bg-[#EEF7EC] font-semibold' : ''}>
                      <td className="py-3 px-4 font-bold text-[#1A2327]">#{idx + 1}</td>
                      <td className="py-3 px-4 font-sans text-[#1A2327]">
                        {entry.studentName}
                        {isMe && (
                          <span className="ml-2 text-xs font-semibold text-[#2E7D20]">(You)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#2E7D20]">
                        {entry.score} / {entry.maxMarks}
                      </td>
                      <td className="py-3 px-4 text-right">{entry.accuracyPercent}%</td>
                      <td className="py-3 px-4 text-right text-slate-600">
                        {formatDuration(entry.timeSpentSeconds)}
                      </td>
                    </tr>
                  );
                })}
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
                Review each question with explanations, bookmark tricky questions for revision, or flag corrections.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {availableReviewSubjects.length > 1 && (
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg bg-white text-[#1A2327]"
                >
                  <option value="ALL">All Sections</option>
                  {availableReviewSubjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {getSubjectLabel(sub).en}
                    </option>
                  ))}
                </select>
              )}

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
                const bookmarkKey = `${attempt.testId}_${q.id}`;
                const isBookmarked = Boolean(bookmarkedIds?.has(bookmarkKey));
                const isReported = reportedQuestionIds.has(q.id);

                return (
                  <div
                    key={q.id}
                    className="p-5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 font-medium">
                        Q.{q.index} · {getSubjectLabel(q.subject).en} · {q.topic}
                      </span>

                      <div className="flex flex-wrap items-center gap-3">
                        {onToggleBookmark && (
                          <button
                            type="button"
                            onClick={() =>
                              onToggleBookmark({
                                id: bookmarkKey,
                                testTitle: attempt.testTitle,
                                subject: q.subject,
                                topic: q.topic || 'General',
                                questionEn: q.questionEn,
                                questionHi: q.questionHi,
                                optionsEn: q.optionsEn,
                                optionsHi: q.optionsHi,
                                correctIndex: q.correctIndex,
                                explanationEn: q.explanationEn,
                                explanationHi: q.explanationHi,
                              })
                            }
                            className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                              isBookmarked
                                ? 'text-amber-600'
                                : 'text-slate-500 hover:text-[#1A2327]'
                            }`}
                          >
                            <Bookmark
                              className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                            />
                            <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isReported}
                          onClick={() => {
                            if (!userId && onLogin) {
                              void onLogin();
                              return;
                            }
                            setReportError('');
                            setReportNote('');
                            setReportTarget(q);
                          }}
                          className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                            isReported
                              ? 'text-[#2E7D20]'
                              : 'text-slate-500 hover:text-red-600'
                          }`}
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>{isReported ? 'Reported' : 'Report'}</span>
                        </button>

                        {isUnattempted ? (
                          <span className="inline-flex items-center gap-1 text-slate-600 font-semibold">
                            <HelpCircle className="w-3.5 h-3.5" /> Unattempted
                          </span>
                        ) : isCorrect ? (
                          <span className="inline-flex items-center gap-1 text-[#2E7D20] font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-600 font-semibold">
                            <XCircle className="w-3.5 h-3.5" /> Incorrect
                          </span>
                        )}
                      </div>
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

      {/* Report Question Issue Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSubmitReport(e)}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#1A2327]">
                  Report Question Issue (Q.{reportTarget.index})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                  {reportTarget.questionEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {reportError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Describe the correction needed (Answer key / Translation / Typo)
              </label>
              <textarea
                rows={3}
                required
                minLength={4}
                maxLength={500}
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
                placeholder="e.g. Option B should be correct because..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D20]/30 focus:border-[#2E7D20]"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reportSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{reportSubmitting ? 'Sending...' : 'Submit Report'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}


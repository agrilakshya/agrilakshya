import { Trophy, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchTestLeaderboard } from '../services/portalService';
import { MockTest, TestAttemptResult, TestRankEntry } from '../types';

interface LeaderboardModalProps {
  test: MockTest;
  userId: string | null;
  myLatestAttempt?: TestAttemptResult;
  onLogin: () => Promise<void>;
  onOpenScorecard?: (attempt: TestAttemptResult) => void;
  onClose: () => void;
}

export function LeaderboardModal({
  test,
  userId,
  myLatestAttempt,
  onLogin,
  onOpenScorecard,
  onClose,
}: LeaderboardModalProps) {
  const [entries, setEntries] = useState<TestRankEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    setErrorMsg('');
    void fetchTestLeaderboard(test.id)
      .then(setEntries)
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to load leaderboard.'))
      .finally(() => setLoading(false));
  }, [test.id, userId]);

  const myRankIdx = userId ? entries.findIndex((e) => e.userId === userId) : -1;
  const myEntry = myRankIdx >= 0 ? entries[myRankIdx] : null;
  const totalStudents = entries.length;
  const percentile =
    myRankIdx >= 0 && totalStudents > 0
      ? Math.round(((totalStudents - myRankIdx) / totalStudents) * 100)
      : null;

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl">
        <div className="p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
              {test.examTarget} · Test Leaderboard &amp; Rank
            </p>
            <h3 className="text-lg font-bold text-[#1A2327] mt-0.5">{test.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Leaderboard"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {!userId ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
              <Trophy className="w-8 h-8 text-[#2E7D20] mx-auto" />
              <h4 className="text-base font-bold text-[#1A2327]">
                Sign In to View Your Rank &amp; All-India Leaderboard
              </h4>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Sign in with Google to compare your score against all students who attempted this mock test and track your official rank.
              </p>
              <button
                type="button"
                onClick={() => void onLogin()}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg"
              >
                Sign In with Google
              </button>
            </div>
          ) : (
            <>
              {/* Personal Rank Summary Strip */}
              {myEntry ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#EEF7EC] border border-[#2E7D20]/30 rounded-xl p-4 font-mono tabular-nums">
                  <div>
                    <p className="text-xs font-sans text-slate-600">Your Rank</p>
                    <p className="text-xl font-bold text-[#2E7D20]">
                      #{myRankIdx + 1} <span className="text-xs font-normal text-slate-600">/ {totalStudents}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-sans text-slate-600">Score</p>
                    <p className="text-xl font-bold text-[#1A2327]">
                      {myEntry.score} <span className="text-xs font-normal text-slate-600">/ {myEntry.maxMarks}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-sans text-slate-600">Accuracy</p>
                    <p className="text-xl font-bold text-[#1A2327]">{myEntry.accuracyPercent}%</p>
                  </div>
                  <div>
                    <p className="text-xs font-sans text-slate-600">Percentile</p>
                    <p className="text-xl font-bold text-[#2E7D20]">{percentile ?? 100}%</p>
                  </div>
                </div>
              ) : myLatestAttempt ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">Your Local Attempt</p>
                    <p className="text-sm font-bold text-[#1A2327] font-mono tabular-nums">
                      Score: {myLatestAttempt.score}/{myLatestAttempt.maxMarks} · Accuracy: {myLatestAttempt.accuracyPercent}%
                    </p>
                  </div>
                  {onOpenScorecard && (
                    <button
                      type="button"
                      onClick={() => onOpenScorecard(myLatestAttempt)}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1A2327] rounded-lg"
                    >
                      View Scorecard
                    </button>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between gap-2">
                  <span>Attempt this test after signing in to record your rank on this leaderboard.</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1A2327] shrink-0">
                    <Users className="w-3.5 h-3.5" /> {totalStudents} Ranked
                  </span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              {loading ? (
                <p className="text-sm text-slate-500 py-6 text-center">Loading student rankings...</p>
              ) : entries.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 border border-slate-200 rounded-xl">
                  No ranked attempts recorded for this mock test yet. Be the first to top the leaderboard!
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                        <th className="py-2.5 px-3 font-semibold">Rank</th>
                        <th className="py-2.5 px-3 font-semibold">Student Name</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Score</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Accuracy</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      {entries.map((entry, idx) => {
                        const isMe = entry.userId === userId;
                        return (
                          <tr
                            key={entry.id}
                            className={isMe ? 'bg-[#EEF7EC] font-semibold' : 'hover:bg-slate-50'}
                          >
                            <td className="py-2.5 px-3 text-xs font-bold text-[#1A2327]">
                              #{idx + 1}
                            </td>
                            <td className="py-2.5 px-3 font-sans text-xs sm:text-sm text-[#1A2327]">
                              {entry.studentName}
                              {isMe && (
                                <span className="ml-2 text-[11px] font-semibold text-[#2E7D20]">
                                  (You)
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right text-xs font-bold text-[#2E7D20]">
                              {entry.score}/{entry.maxMarks}
                            </td>
                            <td className="py-2.5 px-3 text-right text-xs text-slate-700">
                              {entry.accuracyPercent}%
                            </td>
                            <td className="py-2.5 px-3 text-right text-xs text-slate-600">
                              {formatTime(entry.timeSpentSeconds)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {myLatestAttempt && onOpenScorecard && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenScorecard(myLatestAttempt)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg"
                  >
                    Open Full Scorecard &amp; Solutions
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

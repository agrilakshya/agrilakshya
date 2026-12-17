import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  FileText,
  Languages,
  LayoutGrid,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExamLanguage,
  getSubjectLabel,
  LOGO_PATH,
  MockTest,
  PaletteStatus,
  SectionResultSummary,
  SubjectCode,
  TestAttemptResult,
  TestQuestion,
} from '../types';

interface ExamSimulatorProps {
  test: MockTest;
  questions: TestQuestion[];
  defaultStudentName: string;
  userId: string | null;
  onExit: () => void;
  onComplete: (result: TestAttemptResult) => Promise<void>;
}

export function ExamSimulator({
  test,
  questions,
  defaultStudentName,
  userId,
  onExit,
  onComplete,
}: ExamSimulatorProps) {
  const [stage, setStage] = useState<'instructions' | 'exam'>('instructions');
  const [studentName, setStudentName] = useState(
    () => defaultStudentName || localStorage.getItem('agri_lakshya_student_name') || ''
  );
  const [lang, setLang] = useState<ExamLanguage>('en');
  const [agreed, setAgreed] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [visited, setVisited] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(() => test.durationMinutes * 60);
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [showPaperModal, setShowPaperModal] = useState(false);
  const [fontSize, setFontSize] = useState<'normal' | 'large'>('normal');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const availableSubjects = useMemo(() => {
    const ordered: string[] = [];
    const seen = new Set<string>();
    (test.sections || []).forEach((s) => {
      if (!seen.has(s) && questions.some((q) => q.subject === s)) {
        seen.add(s);
        ordered.push(s);
      }
    });
    questions.forEach((q) => {
      if (!seen.has(q.subject)) {
        seen.add(q.subject);
        ordered.push(q.subject);
      }
    });
    return ordered;
  }, [questions, test.sections]);

  const currentQuestion = questions[currentIdx];

  useEffect(() => {
    if (stage === 'exam' && currentQuestion) {
      setVisited((prev) =>
        prev[currentQuestion.id] ? prev : { ...prev, [currentQuestion.id]: true }
      );
    }
  }, [stage, currentQuestion]);

  const computeAndFinish = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    const totalSeconds = test.durationMinutes * 60;
    const timeSpentSeconds = Math.max(1, totalSeconds - secondsLeft);

    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;
    const sectionSummary: Record<string, SectionResultSummary> = {};

    for (const q of questions) {
      if (!sectionSummary[q.subject]) {
        sectionSummary[q.subject] = {
          subject: q.subject,
          total: 0,
          attempted: 0,
          correct: 0,
          wrong: 0,
          marks: 0,
          maxMarks: 0,
        };
      }
      const sec = sectionSummary[q.subject];
      sec.total += 1;
      sec.maxMarks += test.marksPerQuestion;

      const selected = answers[q.id];
      if (selected === undefined) {
        unattemptedCount += 1;
      } else {
        sec.attempted += 1;
        if (selected === q.correctIndex) {
          correctCount += 1;
          sec.correct += 1;
          sec.marks = Number((sec.marks + test.marksPerQuestion).toFixed(2));
        } else {
          wrongCount += 1;
          sec.wrong += 1;
          sec.marks = Number((sec.marks - test.negativeMarking).toFixed(2));
        }
      }
    }

    const rawScore =
      correctCount * test.marksPerQuestion - wrongCount * test.negativeMarking;
    const score = Number(rawScore.toFixed(2));
    const maxMarks = Number((questions.length * test.marksPerQuestion).toFixed(2));
    const attemptedTotal = correctCount + wrongCount;
    const accuracyPercent =
      attemptedTotal > 0 ? Number(((correctCount / attemptedTotal) * 100).toFixed(1)) : 0;

    const cleanName = studentName.trim() || 'Candidate';
    localStorage.setItem('agri_lakshya_student_name', cleanName);

    const attemptResult: TestAttemptResult = {
      id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: userId || 'guest',
      studentName: cleanName,
      testId: test.id,
      testTitle: test.title,
      score,
      maxMarks,
      correctCount,
      wrongCount,
      unattemptedCount,
      accuracyPercent,
      timeSpentSeconds,
      sectionSummary,
      answers,
      createdAtMs: Date.now(),
    };

    await onComplete(attemptResult);
    setSubmitting(false);
  }, [
    answers,
    onComplete,
    questions,
    secondsLeft,
    studentName,
    submitting,
    test,
    userId,
  ]);

  useEffect(() => {
    if (stage !== 'exam') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void computeAndFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, computeAndFinish]);

  const getQuestionStatus = useCallback(
    (q: TestQuestion): PaletteStatus => {
      const hasAnswer = answers[q.id] !== undefined;
      const isMarked = Boolean(marked[q.id]);
      const isVisited = Boolean(visited[q.id]);

      if (hasAnswer && isMarked) return 'answered_marked';
      if (hasAnswer) return 'answered';
      if (isMarked) return 'marked';
      if (isVisited) return 'not_answered';
      return 'not_visited';
    },
    [answers, marked, visited]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<PaletteStatus, number> = {
      answered: 0,
      not_answered: 0,
      marked: 0,
      answered_marked: 0,
      not_visited: 0,
    };
    questions.forEach((q) => {
      counts[getQuestionStatus(q)] += 1;
    });
    return counts;
  }, [questions, getQuestionStatus]);

  const formatTimer = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const rem = secs % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
  };

  const handleSelectOption = (optIndex: number) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIndex }));
  };

  const handleClearResponse = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[currentQuestion.id];
      return copy;
    });
  };

  const handleMarkAndNext = () => {
    if (!currentQuestion) return;
    setMarked((prev) => ({ ...prev, [currentQuestion.id]: true }));
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
    }
  };

  const handleSaveAndNext = () => {
    if (!currentQuestion) return;
    setMarked((prev) => {
      if (!prev[currentQuestion.id]) return prev;
      const copy = { ...prev };
      delete copy[currentQuestion.id];
      return copy;
    });
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
    }
  };

  const jumpToSubject = (subject: SubjectCode) => {
    const firstIndex = questions.findIndex((q) => q.subject === subject);
    if (firstIndex !== -1) {
      setCurrentIdx(firstIndex);
    }
  };

  const startExam = () => {
    if (!agreed || questions.length === 0) return;
    const cleanName = studentName.trim() || 'Candidate';
    localStorage.setItem('agri_lakshya_student_name', cleanName);
    setStage('exam');
  };

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center">
          <p className="text-base font-semibold text-[#1A2327]">
            No questions available in this test yet.
          </p>
          <p className="mt-2 text-sm text-slate-600">
            Please return to the portal or ask the administrator to add questions.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#1A2327] rounded-lg"
          >
            Back to Mock Tests
          </button>
        </div>
      </div>
    );
  }

  // PRE-TEST INSTRUCTIONS SCREEN
  if (stage === 'instructions') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#1A2327]">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={LOGO_PATH}
              alt="Agri Lakshya"
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded object-cover border border-slate-200"
            />
            <div>
              <p className="text-sm font-bold text-[#1A2327]">Agri Lakshya CBT Portal</p>
              <p className="text-xs text-slate-500">{test.examTarget} · Examination Instructions</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </header>

        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
                General Instructions (सामान्य निर्देश)
              </p>
              <h1 className="mt-1.5 text-xl sm:text-2xl font-bold text-[#1A2327]">
                {test.title}
              </h1>
              {test.titleHi && <p className="text-sm text-slate-600 mt-1">{test.titleHi}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600 font-mono tabular-nums">
                <span>Questions: {questions.length}</span>
                <span aria-hidden="true">·</span>
                <span>Duration: {test.durationMinutes} Minutes</span>
                <span aria-hidden="true">·</span>
                <span>Correct: +{test.marksPerQuestion}</span>
                <span aria-hidden="true">·</span>
                <span>Wrong: -{test.negativeMarking}</span>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-3 text-sm text-slate-700 leading-relaxed">
              <p>
                1. The clock is set at the server. The countdown timer in the top right corner displays the remaining time available for you to complete the examination.
              </p>
              <p>
                2. Each correct answer carries <strong>+{test.marksPerQuestion} mark</strong>. Every incorrect response deducts{' '}
                <strong>{test.negativeMarking} marks</strong> (1/4th negative marking). Unattempted questions carry zero marks.
              </p>
              <p>
                3. You can switch between <strong>English</strong> and <strong>हिन्दी (Hindi)</strong> anytime during the exam using the top language switcher (except the General English section, which remains in English as per ASRB norms).
              </p>
              <p>
                4. Question Palette Symbols used on the right panel:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1 text-xs">
                <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="w-6 h-6 rounded bg-slate-200 text-slate-700 font-mono font-semibold flex items-center justify-center">
                    1
                  </span>
                  <span>Not Visited (देखा नहीं गया)</span>
                </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="w-6 h-6 rounded bg-red-600 text-white font-mono font-semibold flex items-center justify-center">
                    2
                  </span>
                  <span>Not Answered (उत्तर नहीं दिया)</span>
                </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="w-6 h-6 rounded bg-[#2E7D20] text-white font-mono font-semibold flex items-center justify-center">
                    3
                  </span>
                  <span>Answered (उत्तर दिया गया)</span>
                </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="w-6 h-6 rounded bg-violet-700 text-white font-mono font-semibold flex items-center justify-center">
                    4
                  </span>
                  <span>Marked for Review (समीक्षा हेतु)</span>
                </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 sm:col-span-2">
                  <span className="w-6 h-6 rounded bg-violet-700 ring-2 ring-[#2E7D20] text-white font-mono font-semibold flex items-center justify-center">
                    5
                  </span>
                  <span>Answered &amp; Marked for Review (मूल्यांकन में शामिल होगा)</span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Candidate Name (आपका नाम)
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D20]/30 focus:border-[#2E7D20]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Default Exam Language (परीक्षा माध्यम)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`py-2.5 px-3 text-sm font-medium rounded-lg border transition-colors ${
                      lang === 'en'
                        ? 'bg-[#EEF7EC] border-[#2E7D20] text-[#1A2327] font-semibold'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('hi')}
                    className={`py-2.5 px-3 text-sm font-medium rounded-lg border transition-colors ${
                      lang === 'hi'
                        ? 'bg-[#EEF7EC] border-[#2E7D20] text-[#1A2327] font-semibold'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    हिन्दी (Hindi)
                  </button>
                </div>
              </div>
            </div>

            <label className="flex items-start gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#2E7D20]"
              />
              <span className="text-xs sm:text-sm text-slate-700">
                I have read and understood all the examination instructions. (मैंने सभी परीक्षा निर्देश पढ़ और समझ लिए हैं।)
              </span>
            </label>

            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!agreed}
                onClick={startExam}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                I am ready to begin
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ACTIVE CBT EXAM INTERFACE
  const showHindiText =
    lang === 'hi' &&
    currentQuestion.subject !== 'ENGLISH' &&
    Boolean(currentQuestion.questionHi);

  const displayedQuestion = showHindiText
    ? currentQuestion.questionHi
    : currentQuestion.questionEn;
  const displayedOptions = showHindiText
    ? currentQuestion.optionsHi
    : currentQuestion.optionsEn;

  const isLowTime = secondsLeft <= 300;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col text-[#1A2327]">
      {/* CBT Top Exam Bar */}
      <header className="bg-[#1A2327] text-white px-4 sm:px-6 h-14 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={LOGO_PATH}
            alt="Agri Lakshya"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded object-cover bg-white shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{test.title}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Font Size Toggle */}
          <button
            type="button"
            onClick={() => setFontSize((f) => (f === 'normal' ? 'large' : 'normal'))}
            className="hidden sm:inline-flex items-center px-2.5 py-1.5 text-xs font-mono font-semibold bg-white/10 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap"
            title="Toggle Question Text Size"
          >
            {fontSize === 'normal' ? 'A+' : 'A-'}
          </button>

          {/* Question Paper Skim Modal Trigger */}
          <button
            type="button"
            onClick={() => setShowPaperModal(true)}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Question Paper</span>
          </button>

          {/* Bilingual Switch */}
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'English' : 'हिन्दी'}</span>
          </button>

          {/* Timer */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-mono tabular-nums text-sm font-semibold ${
              isLowTime ? 'bg-red-600 text-white' : 'bg-white/10 text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowMobilePalette((v) => !v)}
            className="lg:hidden p-2 rounded-md bg-white/10 hover:bg-white/20"
            aria-label="Question Palette"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#2E7D20] hover:bg-[#256619] text-white rounded-md transition-colors whitespace-nowrap"
          >
            Submit Test
          </button>
        </div>
      </header>

      {/* Section Tabs Strip */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 overflow-x-auto">
        <div className="max-w-[1440px] mx-auto flex items-center gap-1 py-2">
          {availableSubjects.map((sub) => {
            const subQs = questions.filter((q) => q.subject === sub);
            const answeredInSec = subQs.filter((q) => answers[q.id] !== undefined).length;
            const isCurrentSec = currentQuestion.subject === sub;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => jumpToSubject(sub)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  isCurrentSec
                    ? 'bg-[#1A2327] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{getSubjectLabel(sub).en}</span>
                <span className="font-mono tabular-nums opacity-80">
                  {answeredInSec}/{subQs.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Zone CBT Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12">
        {/* Left Zone: Question Display & Controls */}
        <section className="lg:col-span-8 xl:col-span-9 p-4 sm:p-6 flex flex-col justify-between bg-white border-r border-slate-200">
          <div>
            {/* Question Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold font-mono tabular-nums text-[#1A2327]">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="text-xs text-slate-500">
                  {getSubjectLabel(currentQuestion.subject).en}
                  {currentQuestion.topic ? ` · ${currentQuestion.topic}` : ''}
                </span>
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-600">
                <span className="text-[#2E7D20] font-semibold">+{test.marksPerQuestion}</span>
                {' / '}
                <span className="text-red-600 font-semibold">-{test.negativeMarking}</span>
              </div>
            </div>

            {/* Question Stem */}
            <div className="py-6">
              <p
                className={`${
                  fontSize === 'large' ? 'text-lg sm:text-xl' : 'text-base sm:text-lg'
                } font-medium text-[#1A2327] leading-relaxed whitespace-pre-line`}
              >
                {displayedQuestion}
              </p>
              {lang === 'hi' && currentQuestion.subject === 'ENGLISH' && (
                <p className="mt-2 text-xs text-slate-500">
                  Note: General English section is displayed in English only as per official ASRB pattern.
                </p>
              )}

              {/* Options */}
              <div className="mt-6 space-y-3">
                {displayedOptions.map((optText, idx) => {
                  const isSelected = answers[currentQuestion.id] === idx;
                  const optionLetter = ['A', 'B', 'C', 'D'][idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 min-h-[52px] ${
                        isSelected
                          ? 'bg-[#EEF7EC] border-[#2E7D20] ring-1 ring-[#2E7D20]'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#2E7D20] text-white'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {optionLetter}
                      </span>
                      <span
                        className={`${
                          fontSize === 'large' ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                        } text-[#1A2327] pt-0.5 leading-snug`}
                      >
                        {optText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleMarkAndNext}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium text-violet-800 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg transition-colors"
              >
                <Bookmark className="w-4 h-4" />
                <span>Mark for Review &amp; Next</span>
              </button>

              <button
                type="button"
                onClick={handleClearResponse}
                className="px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Clear Response
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              {currentIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i - 1)}
                  className="px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  Previous
                </button>
              )}
              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={handleSaveAndNext}
                  className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg transition-colors"
                >
                  Save &amp; Next
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Review &amp; Submit
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right Zone: Question Palette */}
        <aside
          className={`${
            showMobilePalette ? 'fixed inset-0 z-50 bg-white overflow-y-auto' : 'hidden'
          } lg:block lg:col-span-4 xl:col-span-3 bg-[#F8FAFC] p-4 sm:p-5 space-y-5`}
        >
          <div className="flex items-center justify-between lg:hidden pb-3 border-b border-slate-200">
            <span className="font-bold text-sm">Question Palette</span>
            <button
              type="button"
              onClick={() => setShowMobilePalette(false)}
              className="p-1.5 rounded-lg bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 text-xs space-y-2">
            <div className="font-semibold text-[#1A2327] pb-1.5 border-b border-slate-100">
              Candidate: {studentName || 'Candidate'}
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-[#2E7D20] text-white flex items-center justify-center text-[11px] font-bold">
                  {statusCounts.answered}
                </span>
                <span className="font-sans text-slate-600">Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-red-600 text-white flex items-center justify-center text-[11px] font-bold">
                  {statusCounts.not_answered}
                </span>
                <span className="font-sans text-slate-600">Not Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-violet-700 text-white flex items-center justify-center text-[11px] font-bold">
                  {statusCounts.marked}
                </span>
                <span className="font-sans text-slate-600">Marked</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-slate-200 text-slate-700 flex items-center justify-center text-[11px] font-bold">
                  {statusCounts.not_visited}
                </span>
                <span className="font-sans text-slate-600">Not Visited</span>
              </div>
            </div>
            {statusCounts.answered_marked > 0 && (
              <div className="flex items-center gap-2 pt-1 font-mono tabular-nums">
                <span className="w-5 h-5 rounded bg-violet-700 ring-2 ring-[#2E7D20] text-white flex items-center justify-center text-[11px] font-bold">
                  {statusCounts.answered_marked}
                </span>
                <span className="font-sans text-slate-600">Answered &amp; Marked</span>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <p className="text-xs font-semibold text-slate-600 mb-3">
              Questions ({questions.length})
            </p>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const st = getQuestionStatus(q);
                const isActive = idx === currentIdx;
                let styleClass = 'bg-slate-100 text-slate-700 border-slate-200';
                if (st === 'answered') styleClass = 'bg-[#2E7D20] text-white border-[#2E7D20]';
                if (st === 'not_answered') styleClass = 'bg-red-600 text-white border-red-600';
                if (st === 'marked') styleClass = 'bg-violet-700 text-white border-violet-700';
                if (st === 'answered_marked')
                  styleClass = 'bg-violet-700 text-white border-[#2E7D20] ring-2 ring-[#2E7D20]';

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowMobilePalette(false);
                    }}
                    className={`h-9 rounded-md border font-mono tabular-nums text-xs font-semibold transition-transform ${styleClass} ${
                      isActive ? 'ring-2 ring-offset-1 ring-[#1A2327]' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Question Paper Skim Modal */}
      {showPaperModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-[#1A2327]">
                  Full Question Paper Overview ({questions.length} Questions)
                </h3>
                <p className="text-xs text-slate-500">
                  Click any question to jump directly to it in the test.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaperModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto divide-y divide-slate-200">
              {questions.map((q, idx) => {
                const useHi = lang === 'hi' && q.subject !== 'ENGLISH' && Boolean(q.questionHi);
                const text = useHi ? q.questionHi : q.questionEn;
                const isAnswered = answers[q.id] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowPaperModal(false);
                    }}
                    className="w-full text-left py-3.5 px-3 hover:bg-slate-50 rounded-lg transition-colors flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-mono text-slate-500">
                        Q.{idx + 1} · {getSubjectLabel(q.subject).en}
                        {q.topic ? ` · ${q.topic}` : ''}
                      </div>
                      <p className="text-sm font-medium text-[#1A2327] line-clamp-2">{text}</p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 px-2 py-0.5 rounded ${
                        isAnswered
                          ? 'bg-[#EEF7EC] text-[#2E7D20]'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isAnswered ? 'Answered' : 'Pending'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#1A2327]">Submit Examination?</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Please verify your response summary before final submission.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm font-mono tabular-nums">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs font-sans text-slate-500">Answered</p>
                <p className="text-lg font-bold text-[#2E7D20]">
                  {statusCounts.answered + statusCounts.answered_marked}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs font-sans text-slate-500">Unattempted</p>
                <p className="text-lg font-bold text-slate-700">
                  {questions.length - (statusCounts.answered + statusCounts.answered_marked)}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Resume Test
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void computeAndFinish()}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Calculating...' : 'Confirm & Submit'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

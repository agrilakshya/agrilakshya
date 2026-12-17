import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  Play,
  Trophy,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamSimulator } from './components/ExamSimulator';
import { Navbar, PortalTab } from './components/Navbar';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ResultView } from './components/ResultView';
import { SyllabusView } from './components/SyllabusView';
import { UnlockModal } from './components/UnlockModal';
import { auth, loginWithGoogle, logoutUser } from './firebase';
import {
  fetchPortalConfig,
  fetchTestQuestions,
  fetchTestsCatalog,
  fetchUserAttempts,
  fetchUserEnrollments,
  saveAttemptRecord,
} from './services/portalService';
import {
  ADMIN_EMAIL,
  DEFAULT_PORTAL_CONFIG,
  LOGO_PATH,
  MockTest,
  PortalConfig,
  SUBJECT_LABELS,
  SubjectCode,
  TestAttemptResult,
  TestEnrollment,
  TestQuestion,
} from './types';

type CatalogFilter = 'ALL' | 'FULL_LENGTH' | SubjectCode;

function PortalContent() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  const [activeTab, setActiveTab] = useState<PortalTab>('tests');
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('ALL');

  const [config, setConfig] = useState<PortalConfig>(DEFAULT_PORTAL_CONFIG);
  const [tests, setTests] = useState<MockTest[]>([]);
  const [enrollments, setEnrollments] = useState<TestEnrollment[]>([]);
  const [attempts, setAttempts] = useState<TestAttemptResult[]>([]);
  const [loadingPortal, setLoadingPortal] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Active Exam / Result State
  const [activeExam, setActiveExam] = useState<{
    test: MockTest;
    questions: TestQuestion[];
  } | null>(null);
  const [activeResult, setActiveResult] = useState<{
    attempt: TestAttemptResult;
    questions: TestQuestion[] | null;
  } | null>(null);
  const [startingTestId, setStartingTestId] = useState<string | null>(null);
  const [unlockTargetTest, setUnlockTargetTest] = useState<MockTest | null>(null);

  const isAdmin = Boolean(
    firebaseUser?.emailVerified &&
      firebaseUser.email?.toLowerCase() === ADMIN_EMAIL
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadPortalData = useCallback(async () => {
    setLoadingPortal(true);
    setLoadError('');
    try {
      const [cfg, catalog, userAttempts] = await Promise.all([
        fetchPortalConfig(),
        fetchTestsCatalog(isAdmin),
        fetchUserAttempts(firebaseUser?.uid || null),
      ]);
      setConfig(cfg);
      setTests(catalog);
      setAttempts(userAttempts);

      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        const enrs = await fetchUserEnrollments(firebaseUser.uid);
        setEnrollments(enrs);
      } else {
        setEnrollments([]);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load mock tests right now.'
      );
    } finally {
      setLoadingPortal(false);
    }
  }, [firebaseUser?.uid, firebaseUser?.emailVerified, isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void loadPortalData();
  }, [authReady, loadPortalData]);

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setEnrollments([]);
  };

  const enrollmentByTestId = useMemo(() => {
    const map = new Map<string, TestEnrollment>();
    enrollments.forEach((e) => map.set(e.testId, e));
    return map;
  }, [enrollments]);

  const isTestUnlocked = (test: MockTest): boolean => {
    if (test.accessType === 'free' || isAdmin) return true;
    const enr = enrollmentByTestId.get(test.id);
    return enr?.status === 'approved';
  };

  const handleLaunchTest = async (test: MockTest) => {
    if (!isTestUnlocked(test)) {
      setUnlockTargetTest(test);
      return;
    }
    setStartingTestId(test.id);
    try {
      const qs = await fetchTestQuestions(test);
      setActiveResult(null);
      setActiveExam({ test, questions: qs });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load test questions.');
    } finally {
      setStartingTestId(null);
    }
  };

  const handleStartSubjectTest = (subject: SubjectCode | 'ALL') => {
    const match =
      subject === 'ALL'
        ? tests.find((t) => t.testFormat === 'FULL_LENGTH' && isTestUnlocked(t)) || tests[0]
        : tests.find((t) => t.subjectFilter === subject && isTestUnlocked(t)) ||
          tests.find((t) => t.subjectFilter === subject);
    if (match) {
      void handleLaunchTest(match);
    } else {
      setActiveTab('tests');
      setCatalogFilter(subject);
    }
  };

  const handleCompleteExam = async (result: TestAttemptResult) => {
    const finishedQuestions = activeExam?.questions || null;
    await saveAttemptRecord(result, firebaseUser?.uid || null);
    const updatedAttempts = await fetchUserAttempts(firebaseUser?.uid || null);
    setAttempts(updatedAttempts);
    setActiveExam(null);
    setActiveResult({ attempt: result, questions: finishedQuestions });
    setActiveTab('results');
  };

  const handleOpenPastAttempt = async (attempt: TestAttemptResult) => {
    const foundTest = tests.find((t) => t.id === attempt.testId);
    let qs: TestQuestion[] | null = null;
    if (foundTest && attempt.answers && isTestUnlocked(foundTest)) {
      try {
        qs = await fetchTestQuestions(foundTest);
      } catch {
        qs = null;
      }
    }
    setActiveResult({ attempt, questions: qs });
    setActiveTab('results');
  };

  const filteredTests = useMemo(() => {
    return tests.filter((t) => {
      if (catalogFilter === 'ALL') return true;
      if (catalogFilter === 'FULL_LENGTH') return t.testFormat === 'FULL_LENGTH';
      return t.subjectFilter === catalogFilter;
    });
  }, [tests, catalogFilter]);

  const socialLinks = useMemo(
    () =>
      [
        { label: 'YouTube', url: config.youtubeUrl },
        { label: 'Telegram', url: config.telegramUrl },
        { label: 'WhatsApp', url: config.whatsappUrl },
        { label: 'Instagram', url: config.instagramUrl },
        { label: 'Facebook', url: config.facebookUrl },
      ].filter((s) => s.url && s.url.startsWith('http')),
    [config]
  );

  // Fullscreen CBT Exam Simulator mode
  if (activeExam) {
    return (
      <ExamSimulator
        test={activeExam.test}
        questions={activeExam.questions}
        defaultStudentName={firebaseUser?.displayName || ''}
        userId={firebaseUser?.uid || null}
        onExit={() => setActiveExam(null)}
        onComplete={handleCompleteExam}
      />
    );
  }

  const userSummary = firebaseUser
    ? {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || 'Student',
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1A2327]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveResult(null);
          setActiveTab(tab);
        }}
        userEmail={firebaseUser?.email || null}
        userName={firebaseUser?.displayName || null}
        isAdmin={isAdmin}
        onLogin={() => void handleLogin()}
        onLogout={() => void handleLogout()}
      />

      {/* Optional Announcement Strip */}
      {config.announcementText && activeTab === 'tests' && !activeResult && (
        <div className="bg-[#EEF7EC] border-b border-[#2E7D20]/20 px-4 py-2.5 text-center text-xs sm:text-sm text-[#1A2327] font-medium">
          {config.announcementText}
        </div>
      )}

      <main className="flex-1">
        {/* RESULT VIEW */}
        {activeTab === 'results' && activeResult ? (
          <ResultView
            attempt={activeResult.attempt}
            questions={activeResult.questions}
            onBackToTests={() => {
              setActiveResult(null);
              setActiveTab('tests');
            }}
            onRetakeTest={(testId) => {
              const target = tests.find((t) => t.id === testId);
              if (target) void handleLaunchTest(target);
            }}
          />
        ) : activeTab === 'syllabus' ? (
          <SyllabusView onStartSubjectTest={handleStartSubjectTest} />
        ) : activeTab === 'admin' ? (
          <AdminPanel
            user={userSummary}
            isAdmin={isAdmin}
            tests={tests}
            config={config}
            onLogin={handleLogin}
            onRefreshData={loadPortalData}
          />
        ) : activeTab === 'results' ? (
          /* MY ATTEMPT HISTORY */
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
                Scorecard Archive
              </p>
              <h1 className="mt-1 text-2xl font-bold text-[#1A2327]">My Test Attempts</h1>
              <p className="text-sm text-slate-600 mt-1">
                Review your scores, accuracy, and sectional performance across attempted ICAR T-3 / T-4 tests.
              </p>
            </div>

            {attempts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                <Trophy className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-base font-semibold text-[#1A2327]">No test attempts recorded yet</p>
                <p className="text-sm text-slate-600">
                  Start any free ICAR T-3 / T-4 mock test to view your detailed scorecard here.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('tests')}
                  className="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
                >
                  Browse Free Mock Tests
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {attempts.map((att) => (
                  <div
                    key={att.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-slate-500">
                        {new Date(att.createdAtMs).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        · Candidate: {att.studentName}
                      </p>
                      <h3 className="text-base font-bold text-[#1A2327] mt-0.5">{att.testTitle}</h3>
                      <p className="text-xs text-slate-600 font-mono tabular-nums mt-1">
                        Correct: {att.correctCount} · Wrong: {att.wrongCount} · Accuracy: {att.accuracyPercent}%
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-slate-500">Score</p>
                        <p className="text-xl font-bold font-mono tabular-nums text-[#2E7D20]">
                          {att.score}/{att.maxMarks}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleOpenPastAttempt(att)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg whitespace-nowrap"
                      >
                        View Analysis
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* HOME: MOCK TESTS PORTAL */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
            {/* Hero 2-Column Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
                    {config.instituteName} · ASRB Technical Recruitment Prep
                  </p>
                  <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold text-[#1A2327] tracking-tight text-balance leading-tight">
                    ICAR T-3 &amp; T-4 Preliminary Exam CBT Mock Tests
                  </h1>
                  <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-2xl">
                    Practice strictly according to the official 4-subject ASRB Prelims syllabus — General Knowledge, General English, Quantitative Aptitude, and General Agriculture — in an authentic bilingual English &amp; Hindi CBT interface.
                  </p>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const primaryTest =
                        tests.find((t) => t.testFormat === 'FULL_LENGTH' && isTestUnlocked(t)) ||
                        tests[0];
                      if (primaryTest) void handleLaunchTest(primaryTest);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg transition-colors"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Free Full Mock Test</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('syllabus')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>View Complete Syllabus</span>
                  </button>

                  <PWAInstallButton />
                </div>
              </div>

              {/* Right Coaching Identity & Pattern Card */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
                <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
                  <img
                    src={LOGO_PATH}
                    alt="Agri Lakshya Coaching Logo"
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                  />
                  <div>
                    <h2 className="text-xl font-bold text-[#1A2327]">{config.instituteName}</h2>
                    <p className="text-xs text-slate-600 mt-0.5">{config.tagline}</p>
                  </div>
                </div>

                <div className="py-5 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between text-slate-700">
                    <span>01. General Knowledge (सामान्य ज्ञान)</span>
                    <span className="font-mono tabular-nums font-semibold">25 Qs</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-700">
                    <span>02. General English</span>
                    <span className="font-mono tabular-nums font-semibold">25 Qs</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-700">
                    <span>03. Quantitative Aptitude (गणित)</span>
                    <span className="font-mono tabular-nums font-semibold">25 Qs</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-700">
                    <span>04. General Agriculture (सामान्य कृषि)</span>
                    <span className="font-mono tabular-nums font-semibold">25 Qs</span>
                  </div>
                </div>

                {socialLinks.length > 0 && (
                  <div className="pt-4 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-2.5">
                      Official Agri Lakshya Channels
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold">
                      {socialLinks.map((soc) => (
                        <a
                          key={soc.label}
                          href={soc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#2E7D20] hover:underline"
                        >
                          <span>{soc.label}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* 4-Column Official Exam KPI Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
                <p className="text-xs text-slate-500">Preliminary Paper</p>
                <p className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#1A2327]">
                  100 MCQs · 100 Marks
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
                <p className="text-xs text-slate-500">CBT Duration</p>
                <p className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#1A2327]">
                  60 Minutes
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
                <p className="text-xs text-slate-500">Negative Marking</p>
                <p className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#1A2327]">
                  -0.25 Marks
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
                <p className="text-xs text-slate-500">Exam Medium</p>
                <p className="mt-1 text-lg sm:text-xl font-bold text-[#2E7D20]">
                  English &amp; हिन्दी
                </p>
              </div>
            </section>

            {/* Mock Tests Catalog */}
            <section className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-[#1A2327]">
                    Available Mock Tests
                  </h2>
                  <p className="text-sm text-slate-600">
                    Click any free test to start immediately — no registration barriers.
                  </p>
                </div>

                {/* Segmented Interactive Filter Bar */}
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg text-xs font-medium">
                  {(
                    [
                      { id: 'ALL', label: 'All Tests' },
                      { id: 'FULL_LENGTH', label: 'Full Length (100 Qs)' },
                      { id: 'AGRICULTURE', label: 'Agriculture' },
                      { id: 'GK', label: 'GK' },
                      { id: 'QUANT', label: 'Quant' },
                      { id: 'ENGLISH', label: 'English' },
                    ] as { id: CatalogFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCatalogFilter(f.id)}
                      className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        catalogFilter === f.id
                          ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                          : 'text-slate-600 hover:text-[#1A2327]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {loadError && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                  {loadError}
                </div>
              )}

              {loadingPortal ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-56 bg-white border border-slate-200 rounded-xl p-6 animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredTests.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
                  No mock tests found for this subject filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredTests.map((test) => {
                    const unlocked = isTestUnlocked(test);
                    const enr = enrollmentByTestId.get(test.id);
                    const isStarting = startingTestId === test.id;
                    const subjectText =
                      test.subjectFilter === 'ALL'
                        ? 'All 4 Subjects'
                        : SUBJECT_LABELS[test.subjectFilter]?.en;

                    return (
                      <article
                        key={test.id}
                        className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
                      >
                        <div>
                          {/* Clean Unboxed Metadata */}
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <span className="truncate">
                              {subjectText} · {test.totalQuestions} Qs · {test.durationMinutes} Min
                            </span>
                            <span
                              className={`font-semibold shrink-0 ${
                                test.accessType === 'free'
                                  ? 'text-[#2E7D20]'
                                  : unlocked
                                  ? 'text-[#2E7D20]'
                                  : 'text-amber-700'
                              }`}
                            >
                              {test.accessType === 'free'
                                ? 'Free'
                                : unlocked
                                ? 'Unlocked'
                                : `Paid · ₹${test.priceInr}`}
                            </span>
                          </div>

                          <h3 className="mt-2.5 text-lg font-bold text-[#1A2327] leading-snug">
                            {test.title}
                          </h3>
                          {test.titleHi && (
                            <p className="mt-1 text-xs font-medium text-slate-500">
                              {test.titleHi}
                            </p>
                          )}
                          <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                            {test.subtitle}
                          </p>
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 text-xs text-slate-500 font-mono tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5" />
                              +{test.marksPerQuestion}/-{test.negativeMarking}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {test.durationMinutes}m
                            </span>
                          </div>

                          {unlocked ? (
                            <button
                              type="button"
                              disabled={isStarting}
                              onClick={() => void handleLaunchTest(test)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg transition-colors whitespace-nowrap shrink-0"
                            >
                              <span>{isStarting ? 'Loading...' : 'Start Test'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setUnlockTargetTest(test)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1A2327] bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>
                                {enr?.status === 'pending' ? 'Pending Approval' : `Unlock ₹${test.priceInr}`}
                              </span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Coaching Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src={LOGO_PATH}
              alt="Agri Lakshya"
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded object-cover border border-slate-200"
            />
            <div>
              <p className="text-sm font-bold text-[#1A2327]">{config.instituteName}</p>
              <p className="text-xs text-slate-500">
                ICAR ASRB Technical (T-3 &amp; T-4) Preliminary Examination Practice Portal
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
            {socialLinks.map((soc) => (
              <a
                key={soc.label}
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#2E7D20] font-medium"
              >
                {soc.label}
              </a>
            ))}
            {config.contactEmail && (
              <a href={`mailto:${config.contactEmail}`} className="hover:text-[#1A2327]">
                {config.contactEmail}
              </a>
            )}
          </div>
        </div>
      </footer>

      {unlockTargetTest && (
        <UnlockModal
          test={unlockTargetTest}
          config={config}
          user={userSummary}
          existingEnrollment={enrollmentByTestId.get(unlockTargetTest.id)}
          onLogin={handleLogin}
          onSubmitted={loadPortalData}
          onClose={() => setUnlockTargetTest(null)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalContent />
    </ErrorBoundary>
  );
}

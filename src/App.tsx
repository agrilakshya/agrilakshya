import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Briefcase,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  Lock,
  LogIn,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { BookmarksView } from './components/BookmarksView';
import { DailyQuizView } from './components/DailyQuizView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamSimulator } from './components/ExamSimulator';
import { JobsView } from './components/JobsView';
import { LeaderboardModal } from './components/LeaderboardModal';
import { Navbar, PortalTab } from './components/Navbar';
import { NotesLibraryView } from './components/NotesLibraryView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ResultView } from './components/ResultView';
import { SyllabusView } from './components/SyllabusView';
import { UnlockableItem, UnlockModal } from './components/UnlockModal';
import { auth, loginWithGoogle, logoutUser } from './firebase';
import {
  fetchBlogPosts,
  fetchDailyQuizItems,
  fetchJobs,
  fetchPortalConfig,
  fetchStudyMaterials,
  fetchTestQuestions,
  fetchTestsCatalog,
  fetchUserAttempts,
  fetchUserEnrollments,
  getSavedBookmarks,
  normalizeExamName,
  saveAttemptRecord,
  toggleSavedBookmark,
} from './services/portalService';
import {
  ADMIN_EMAIL,
  BlogPost,
  BookmarkedQuestion,
  DailyQuizItem,
  DEFAULT_PORTAL_CONFIG,
  EXAM_STAGE_LABELS,
  ExamStage,
  getSubjectLabel,
  JobPosting,
  LOGO_PATH,
  MockTest,
  PortalConfig,
  StudyMaterial,
  SubjectCode,
  TestAttemptResult,
  TestEnrollment,
  TestQuestion,
} from './types';

type StageFilter = 'ALL' | ExamStage;
type FormatFilter = 'ALL' | 'FULL_LENGTH' | 'SECTIONAL';
type PracticeMode = 'exams' | 'daily_quiz' | 'bookmarks';

function PortalContent() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  const [activeTab, setActiveTab] = useState<PortalTab>('tests');
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('exams');

  // Layered Testbook-Style Drill-Down Filters
  const [selectedExam, setSelectedExam] = useState<string | null>(null);
  const [selectedStage, setSelectedStage] = useState<StageFilter>('PRELIMS');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');

  const [config, setConfig] = useState<PortalConfig>(DEFAULT_PORTAL_CONFIG);
  const [tests, setTests] = useState<MockTest[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [dailyItems, setDailyItems] = useState<DailyQuizItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkedQuestion[]>(() => getSavedBookmarks());
  const [enrollments, setEnrollments] = useState<TestEnrollment[]>([]);
  const [attempts, setAttempts] = useState<TestAttemptResult[]>([]);
  const [loadingPortal, setLoadingPortal] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Active Exam / Result / Leaderboard State
  const [activeExam, setActiveExam] = useState<{
    test: MockTest;
    questions: TestQuestion[];
  } | null>(null);
  const [activeResult, setActiveResult] = useState<{
    attempt: TestAttemptResult;
    questions: TestQuestion[] | null;
  } | null>(null);
  const [leaderboardTest, setLeaderboardTest] = useState<MockTest | null>(null);
  const [startingTestId, setStartingTestId] = useState<string | null>(null);
  const [unlockTargetItem, setUnlockTargetItem] = useState<UnlockableItem | null>(null);

  const examsSectionRef = useRef<HTMLElement | null>(null);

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
      const [cfg, catalog, mats, jobList, blogList, dailyList, userAttempts] = await Promise.all([
        fetchPortalConfig(),
        fetchTestsCatalog(isAdmin),
        fetchStudyMaterials(isAdmin),
        fetchJobs(isAdmin),
        fetchBlogPosts(isAdmin),
        fetchDailyQuizItems(isAdmin),
        fetchUserAttempts(firebaseUser?.uid || null),
      ]);
      setConfig(cfg);
      setTests(catalog);
      setMaterials(mats);
      setJobs(jobList);
      setBlogs(blogList);
      setDailyItems(dailyList);
      setAttempts(userAttempts);

      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        const enrs = await fetchUserEnrollments(firebaseUser.uid);
        setEnrollments(enrs);
      } else {
        setEnrollments([]);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load platform data right now.'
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

  const latestAttemptByTestId = useMemo(() => {
    const map = new Map<string, TestAttemptResult>();
    attempts.forEach((a) => {
      const prev = map.get(a.testId);
      if (!prev || a.createdAtMs > prev.createdAtMs) {
        map.set(a.testId, a);
      }
    });
    return map;
  }, [attempts]);

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const handleToggleBookmark = useCallback((q: Omit<BookmarkedQuestion, 'savedAtMs'>) => {
    setBookmarks(toggleSavedBookmark(q));
  }, []);

  const isTestUnlocked = (test: MockTest): boolean => {
    if (test.accessType === 'free' || isAdmin) return true;
    const enr = enrollmentByTestId.get(test.id);
    return enr?.status === 'approved';
  };

  const handleLaunchTest = async (test: MockTest) => {
    if (!isTestUnlocked(test)) {
      setUnlockTargetItem({
        id: test.id,
        title: test.title,
        priceInr: test.priceInr,
        kindLabel: 'Mock Test',
      });
      return;
    }

    if (config.requireLoginForTests && !firebaseUser && !isAdmin) {
      await handleLogin();
      return;
    }

    setStartingTestId(test.id);
    try {
      const qs = await fetchTestQuestions(test);
      setActiveResult(null);
      setLeaderboardTest(null);
      setActiveExam({ test, questions: qs });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load test questions.');
    } finally {
      setStartingTestId(null);
    }
  };

  const handleOpenScorecard = async (attempt: TestAttemptResult) => {
    const foundTest = tests.find((t) => t.id === attempt.testId);
    let qs: TestQuestion[] | null = null;
    if (foundTest && attempt.answers && isTestUnlocked(foundTest)) {
      try {
        qs = await fetchTestQuestions(foundTest);
      } catch {
        qs = null;
      }
    }
    setLeaderboardTest(null);
    setActiveResult({ attempt, questions: qs });
    setActiveTab('tests');
  };

  const handleStartSubjectTest = (subject: SubjectCode | 'ALL', examId?: string) => {
    const normalizedTarget = examId ? normalizeExamName(examId) : null;
    const scoped = normalizedTarget
      ? tests.filter((t) => normalizeExamName(t.examTarget) === normalizedTarget)
      : tests;
    const pool = scoped.length > 0 ? scoped : tests;

    const match =
      subject === 'ALL'
        ? pool.find((t) => t.testFormat === 'FULL_LENGTH' && isTestUnlocked(t)) || pool[0]
        : pool.find((t) => t.subjectFilter === subject && isTestUnlocked(t)) ||
          pool.find((t) => t.subjectFilter === subject) ||
          pool.find((t) => t.sections?.includes(subject) && isTestUnlocked(t));

    if (match) {
      void handleLaunchTest(match);
    } else {
      setActiveTab('tests');
      setPracticeMode('exams');
      setSelectedExam(normalizedTarget || tests[0]?.examTarget || null);
      setSelectedStage('ALL');
      setFormatFilter(subject === 'ALL' ? 'FULL_LENGTH' : 'SECTIONAL');
      setSubjectFilter(subject);
    }
  };

  const handleCompleteExam = async (result: TestAttemptResult) => {
    const finishedQuestions = activeExam?.questions || null;
    await saveAttemptRecord(
      result,
      firebaseUser?.uid || null,
      Boolean(firebaseUser?.emailVerified)
    );
    const updatedAttempts = await fetchUserAttempts(firebaseUser?.uid || null);
    setAttempts(updatedAttempts);
    setActiveExam(null);
    setActiveResult({ attempt: result, questions: finishedQuestions });
    setActiveTab('tests');
  };

  const availableExams = useMemo(() => {
    const set = new Set<string>(
      (config.examCategories || []).map((c) => normalizeExamName(c))
    );
    tests.forEach((t) => {
      if (t.examTarget) set.add(normalizeExamName(t.examTarget));
    });
    return Array.from(set);
  }, [config.examCategories, tests]);

  const handleOpenExamCategory = (examName: string) => {
    const examTests = tests.filter((t) => normalizeExamName(t.examTarget) === examName);
    const hasPrelims = examTests.some((t) => t.examStage === 'PRELIMS');
    const hasMains = examTests.some((t) => t.examStage === 'MAINS');
    setSelectedExam(examName);
    setSelectedStage(hasPrelims ? 'PRELIMS' : hasMains ? 'MAINS' : 'ALL');
    setFormatFilter('ALL');
    setSubjectFilter('ALL');
  };

  const testsForSelectedExam = useMemo(() => {
    if (!selectedExam) return [];
    return tests.filter((t) => normalizeExamName(t.examTarget) === selectedExam);
  }, [tests, selectedExam]);

  const stageCounts = useMemo(() => {
    const counts: Record<StageFilter, number> = {
      ALL: testsForSelectedExam.length,
      PRELIMS: 0,
      MAINS: 0,
      GENERAL: 0,
    };
    testsForSelectedExam.forEach((t) => {
      const stage = t.examStage || 'PRELIMS';
      counts[stage] = (counts[stage] || 0) + 1;
    });
    return counts;
  }, [testsForSelectedExam]);

  const testsInStage = useMemo(() => {
    if (selectedStage === 'ALL') return testsForSelectedExam;
    return testsForSelectedExam.filter((t) => (t.examStage || 'PRELIMS') === selectedStage);
  }, [testsForSelectedExam, selectedStage]);

  const availableSubjectsInStage = useMemo(() => {
    const set = new Set<string>();
    testsInStage.forEach((t) => {
      if (t.testFormat === 'SECTIONAL' && t.subjectFilter && t.subjectFilter !== 'ALL') {
        set.add(t.subjectFilter);
      }
    });
    return Array.from(set);
  }, [testsInStage]);

  const filteredTests = useMemo(() => {
    return testsInStage.filter((t) => {
      if (formatFilter === 'FULL_LENGTH' && t.testFormat !== 'FULL_LENGTH') return false;
      if (formatFilter === 'SECTIONAL' && t.testFormat !== 'SECTIONAL') return false;
      if (subjectFilter !== 'ALL') {
        return (
          t.subjectFilter === subjectFilter ||
          (t.testFormat === 'SECTIONAL' && t.sections?.includes(subjectFilter))
        );
      }
      return true;
    });
  }, [testsInStage, formatFilter, subjectFilter]);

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
          if (tab === 'tests') {
            setSelectedExam(null);
            setPracticeMode('exams');
          }
          setActiveTab(tab);
        }}
        userEmail={firebaseUser?.email || null}
        userName={firebaseUser?.displayName || null}
        isAdmin={isAdmin}
        onLogin={() => void handleLogin()}
        onLogout={() => void handleLogout()}
      />

      {/* Custom Admin Notice Strip (Only shown if Admin sets custom notice text) */}
      {config.announcementText && activeTab === 'tests' && !activeResult && (
        <div className="bg-[#EEF7EC] border-b border-[#2E7D20]/20 px-4 py-2.5 text-center text-xs sm:text-sm text-[#1A2327] font-medium">
          {config.announcementText}
        </div>
      )}

      <main className="flex-1">
        {/* IN-TEST SCORECARD & LEADERBOARD RESULT VIEW */}
        {activeTab === 'tests' && activeResult ? (
          <ResultView
            attempt={activeResult.attempt}
            questions={activeResult.questions}
            userId={firebaseUser?.uid || null}
            userName={firebaseUser?.displayName || activeResult.attempt.studentName}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onLogin={handleLogin}
            onBackToTests={() => {
              setActiveResult(null);
              setActiveTab('tests');
            }}
            onRetakeTest={(testId) => {
              const target = tests.find((t) => t.id === testId);
              if (target) void handleLaunchTest(target);
            }}
          />
        ) : activeTab === 'notes' ? (
          <NotesLibraryView
            materials={materials}
            examCategories={config.examCategories || []}
            isAdmin={isAdmin}
            enrollmentById={enrollmentByTestId}
            onRequestUnlock={(item) => setUnlockTargetItem(item)}
          />
        ) : activeTab === 'jobs' ? (
          <JobsView jobs={jobs} blogs={blogs} />
        ) : activeTab === 'syllabus' ? (
          <SyllabusView onStartSubjectTest={handleStartSubjectTest} />
        ) : activeTab === 'admin' ? (
          <AdminPanel
            user={userSummary}
            isAdmin={isAdmin}
            tests={tests}
            materials={materials}
            jobs={jobs}
            blogs={blogs}
            dailyItems={dailyItems}
            config={config}
            onLogin={handleLogin}
            onRefreshData={loadPortalData}
          />
        ) : (
          /* HOME & LAYERED EXAM TEST SERIES PORTAL */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
            {/* Hero 2-Column Split (Shown on Top-Level Platform Home) */}
            {!selectedExam && practiceMode === 'exams' && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
                      {config.instituteName} · All-India Agriculture Platform
                    </p>
                    <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold text-[#1A2327] tracking-tight text-balance leading-tight">
                      {config.heroTitle}
                    </h1>
                    <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-2xl">
                      {config.heroSubtitle}
                    </p>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        examsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg transition-colors"
                    >
                      <Layers className="w-4 h-4" />
                      <span>Explore All Exams</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPracticeMode('daily_quiz')}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#1A2327] bg-[#EEF7EC] hover:bg-[#e1f1de] border border-[#2E7D20]/30 rounded-lg transition-colors"
                    >
                      <Sparkles className="w-4 h-4 text-[#2E7D20]" />
                      <span>Daily Agri Quiz</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('jobs')}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <Briefcase className="w-4 h-4" />
                      <span>Govt &amp; Private Jobs</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('notes')}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Notes &amp; Books</span>
                    </button>

                    <PWAInstallButton />
                  </div>
                </div>

                {/* Right Coaching Platform Overview Card */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
                  <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
                    <img
                      src={LOGO_PATH}
                      alt="Agri Lakshya Logo"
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
                      <span>01. Exam-Wise Test Series</span>
                      <span className="font-mono text-xs font-semibold text-[#2E7D20]">
                        Prelims &amp; Mains
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span>02. Full &amp; Single-Subject Tests</span>
                      <span className="font-mono text-xs font-semibold text-[#2E7D20]">
                        Bilingual CBT
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span>03. In-Test All-India Rank</span>
                      <span className="font-mono text-xs font-semibold text-[#2E7D20]">
                        Live Leaderboard
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span>04. Jobs &amp; Vacancy Blogs</span>
                      <span className="font-mono text-xs font-semibold text-[#2E7D20]">
                        Govt &amp; Private
                      </span>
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
            )}

            {/* LAYERED EXAM DRILL-DOWN / DAILY QUIZ / BOOKMARKS SECTION */}
            <section ref={examsSectionRef} className="space-y-6">
              {loadError && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                  {loadError}
                </div>
              )}

              {!selectedExam && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setPracticeMode('exams')}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                        practiceMode === 'exams'
                          ? 'bg-[#1A2327] text-white font-semibold'
                          : 'text-slate-600 hover:text-[#1A2327]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Exam Test Series ({tests.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPracticeMode('daily_quiz')}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                        practiceMode === 'daily_quiz'
                          ? 'bg-[#2E7D20] text-white font-semibold'
                          : 'text-slate-600 hover:text-[#1A2327]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Daily Agri Quiz &amp; Schemes ({dailyItems.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPracticeMode('bookmarks')}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                        practiceMode === 'bookmarks'
                          ? 'bg-[#1A2327] text-white font-semibold'
                          : 'text-slate-600 hover:text-[#1A2327]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Saved Revision Qs ({bookmarks.length})</span>
                    </button>
                  </div>
                </div>
              )}

              {practiceMode === 'daily_quiz' && !selectedExam ? (
                <DailyQuizView
                  items={dailyItems}
                  bookmarkedIds={bookmarkedIds}
                  onToggleBookmark={handleToggleBookmark}
                />
              ) : practiceMode === 'bookmarks' && !selectedExam ? (
                <BookmarksView
                  bookmarks={bookmarks}
                  onRemoveBookmark={handleToggleBookmark}
                />
              ) : !selectedExam ? (
                /* LEVEL 1: ALL EXAMS DIRECTORY CARDS */
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
                        Step 1 · Select Your Exam
                      </p>
                      <h2 className="mt-1 text-2xl font-bold text-[#1A2327]">
                        Agriculture Exam Test Series
                      </h2>
                      <p className="text-sm text-slate-600 mt-1">
                        Choose an exam below to open its Prelims, Mains, Full-Length, and Single-Subject mock tests.
                      </p>
                    </div>
                  </div>

                  {loadingPortal ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="h-44 bg-white border border-slate-200 rounded-xl p-6 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {availableExams.map((examName) => {
                        const examTests = tests.filter(
                          (t) => normalizeExamName(t.examTarget) === examName
                        );
                        const prelimsCount = examTests.filter(
                          (t) => (t.examStage || 'PRELIMS') === 'PRELIMS'
                        ).length;
                        const mainsCount = examTests.filter(
                          (t) => t.examStage === 'MAINS'
                        ).length;
                        const freeCount = examTests.filter((t) => t.accessType === 'free').length;

                        return (
                          <article
                            key={examName}
                            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-[#2E7D20]/60 transition-colors"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                                <span className="font-mono tabular-nums">
                                  {examTests.length} {examTests.length === 1 ? 'Test' : 'Tests'}
                                </span>
                                <span className="font-semibold text-[#2E7D20]">
                                  {freeCount > 0
                                    ? `${freeCount} Free`
                                    : examTests.length > 0
                                    ? 'Paid Series'
                                    : 'Coming Soon'}
                                </span>
                              </div>

                              <h3 className="mt-2 text-lg font-bold text-[#1A2327]">
                                {examName}
                              </h3>

                              <p className="mt-1.5 text-xs text-slate-600 font-mono tabular-nums">
                                Prelims: {prelimsCount} · Mains: {mainsCount}
                              </p>
                            </div>

                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                              <span className="text-xs text-slate-500">
                                Full &amp; Single Subject
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenExamCategory(examName)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-[#2E7D20] rounded-lg transition-colors"
                              >
                                <span>Open Exam</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                /* LEVEL 2 & 3: INSIDE CHOSEN EXAM (PRELIMS / MAINS -> FULL / SINGLE SUBJECT) */
                <div className="space-y-6">
                  {/* Breadcrumb + Exam Header */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedExam(null)}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-[#1A2327]"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>All Agriculture Exams</span>
                      </button>

                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        {testsForSelectedExam.length} Tests in {selectedExam}
                      </span>
                    </div>

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-2xl font-bold text-[#1A2327]">{selectedExam}</h2>
                        <p className="text-sm text-slate-600 mt-0.5">
                          Select Exam Stage (Prelims / Mains) and test type (Full Test or Single Subject).
                        </p>
                      </div>

                      {/* Stage Tabs (Prelims / Mains / General / All) */}
                      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
                        {(
                          [
                            { id: 'PRELIMS', label: `Prelims (${stageCounts.PRELIMS})` },
                            { id: 'MAINS', label: `Mains (${stageCounts.MAINS})` },
                            { id: 'GENERAL', label: `Other (${stageCounts.GENERAL})` },
                            { id: 'ALL', label: `All (${stageCounts.ALL})` },
                          ] as { id: StageFilter; label: string }[]
                        )
                          .filter((tab) => tab.id === 'PRELIMS' || tab.id === 'MAINS' || tab.id === 'ALL' || stageCounts[tab.id] > 0)
                          .map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                setSelectedStage(tab.id);
                                setSubjectFilter('ALL');
                              }}
                              className={`px-3.5 py-2 rounded-md transition-colors whitespace-nowrap ${
                                selectedStage === tab.id
                                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                                  : 'text-slate-600 hover:text-[#1A2327]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                      </div>
                    </div>

                    {/* Level 3: Full Test vs Single Subject Filter */}
                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
                        {(
                          [
                            { id: 'ALL', label: 'All Formats' },
                            { id: 'FULL_LENGTH', label: 'Full Test' },
                            { id: 'SECTIONAL', label: 'Single Subject Test' },
                          ] as { id: FormatFilter; label: string }[]
                        ).map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() => {
                              setFormatFilter(fmt.id);
                              if (fmt.id === 'FULL_LENGTH') setSubjectFilter('ALL');
                            }}
                            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                              formatFilter === fmt.id
                                ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                                : 'text-slate-600 hover:text-[#1A2327]'
                            }`}
                          >
                            {fmt.label}
                          </button>
                        ))}
                      </div>

                      {availableSubjectsInStage.length > 0 && formatFilter !== 'FULL_LENGTH' && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={() => setSubjectFilter('ALL')}
                            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                              subjectFilter === 'ALL'
                                ? 'bg-[#1A2327] text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            All Subjects
                          </button>
                          {availableSubjectsInStage.map((sub) => (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => setSubjectFilter(sub)}
                              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                                subjectFilter === sub
                                  ? 'bg-[#2E7D20] text-white'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {getSubjectLabel(sub).short}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Optional Student Sign-In Prompt if Admin enabled requireLoginForTests */}
                  {config.requireLoginForTests && !firebaseUser && !isAdmin && (
                    <div className="p-4 rounded-xl bg-[#EEF7EC] border border-[#2E7D20]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs sm:text-sm text-[#1A2327] font-medium">
                        Sign in with Google to attempt mock tests, unlock paid packs, and view your rank on the leaderboard.
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleLogin()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Sign In with Google</span>
                      </button>
                    </div>
                  )}

                  {/* Mock Test Cards inside Selected Exam & Stage */}
                  {filteredTests.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
                      <p className="text-base font-semibold text-[#1A2327]">
                        No mock tests published in this stage yet
                      </p>
                      <p className="text-sm text-slate-600">
                        Switch between Prelims, Mains, or All Stages above — or publish tests for{' '}
                        <strong>{selectedExam}</strong> from the Admin Panel.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredTests.map((test) => {
                        const unlocked = isTestUnlocked(test);
                        const enr = enrollmentByTestId.get(test.id);
                        const isStarting = startingTestId === test.id;
                        const myLatestAttempt = latestAttemptByTestId.get(test.id);
                        const subjectText =
                          test.testFormat === 'FULL_LENGTH'
                            ? `Full Test · ${test.sections?.length || 1} Sections`
                            : `Single Subject · ${getSubjectLabel(test.subjectFilter).short}`;

                        return (
                          <article
                            key={test.id}
                            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
                          >
                            <div>
                              {/* Unboxed Metadata */}
                              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                                <span className="truncate">
                                  {EXAM_STAGE_LABELS[test.examStage || 'PRELIMS']} · {subjectText} ·{' '}
                                  {test.totalQuestions} Qs
                                </span>
                                <span
                                  className={`font-semibold shrink-0 ${
                                    test.accessType === 'free' || unlocked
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

                              {/* In-Test Student Result Summary if already attempted */}
                              {myLatestAttempt && (
                                <div className="mt-4 p-3 rounded-lg bg-[#EEF7EC] border border-[#2E7D20]/25 flex items-center justify-between gap-2 text-xs">
                                  <div>
                                    <p className="text-slate-600">Your Latest Score</p>
                                    <p className="font-bold font-mono tabular-nums text-[#2E7D20] text-sm">
                                      {myLatestAttempt.score}/{myLatestAttempt.maxMarks} ·{' '}
                                      {myLatestAttempt.accuracyPercent}% Acc.
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => void handleOpenScorecard(myLatestAttempt)}
                                    className="px-2.5 py-1.5 font-semibold text-[#1A2327] bg-white border border-slate-200 hover:border-[#2E7D20] rounded-md whitespace-nowrap"
                                  >
                                    Scorecard
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="mt-6 pt-4 border-t border-slate-100 space-y-3">
                              <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                                <span className="inline-flex items-center gap-1">
                                  <FileText className="w-3.5 h-3.5" />
                                  +{test.marksPerQuestion}/-{test.negativeMarking}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5" />
                                  {test.durationMinutes}m
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setLeaderboardTest(test)}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                                >
                                  <Trophy className="w-3.5 h-3.5 text-[#2E7D20]" />
                                  <span>Rank &amp; Leaderboard</span>
                                </button>

                                {unlocked ? (
                                  <button
                                    type="button"
                                    disabled={isStarting}
                                    onClick={() => void handleLaunchTest(test)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg transition-colors whitespace-nowrap shrink-0"
                                  >
                                    <span>
                                      {isStarting
                                        ? 'Loading...'
                                        : myLatestAttempt
                                        ? 'Re-attempt'
                                        : 'Start Test'}
                                    </span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setUnlockTargetItem({
                                        id: test.id,
                                        title: test.title,
                                        priceInr: test.priceInr,
                                        kindLabel: 'Mock Test',
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1A2327] bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                    <span>
                                      {enr?.status === 'pending'
                                        ? 'Pending'
                                        : `Unlock ₹${test.priceInr}`}
                                    </span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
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
              <p className="text-xs text-slate-500">{config.tagline}</p>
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

      {leaderboardTest && (
        <LeaderboardModal
          test={leaderboardTest}
          userId={firebaseUser?.uid || null}
          myLatestAttempt={latestAttemptByTestId.get(leaderboardTest.id)}
          onLogin={handleLogin}
          onOpenScorecard={(att) => void handleOpenScorecard(att)}
          onClose={() => setLeaderboardTest(null)}
        />
      )}

      {unlockTargetItem && (
        <UnlockModal
          item={unlockTargetItem}
          config={config}
          user={userSummary}
          existingEnrollment={enrollmentByTestId.get(unlockTargetItem.id)}
          onLogin={handleLogin}
          onSubmitted={loadPortalData}
          onClose={() => setUnlockTargetItem(null)}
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

import {
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  CreditCard,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Flag,
  Layers,
  Newspaper,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  bulkSaveQuestions,
  deleteBlogPost,
  deleteDailyQuizItem,
  deleteJobPosting,
  deleteMockTestFromCloud,
  deleteStudyMaterial,
  deleteTestQuestion,
  duplicateMockTestInCloud,
  fetchAllEnrollmentsAdmin,
  fetchQuestionReportsAdmin,
  fetchStudyMaterialLink,
  fetchTestDrivePdfLink,
  fetchTestQuestions,
  parseQuestionsCsv,
  sanitizeId,
  saveBlogPost,
  saveDailyQuizItem,
  saveJobPosting,
  saveMockTestMetadata,
  savePortalConfig,
  saveStudyMaterial,
  saveTestDrivePdfLink,
  saveTestQuestion,
  syncStarterTestToCloud,
  updateEnrollmentStatusAdmin,
  updateQuestionReportStatusAdmin,
} from '../services/portalService';
import {
  ADMIN_EMAIL,
  BLOG_CATEGORY_LABELS,
  BlogCategory,
  BlogPost,
  DailyItemType,
  DailyQuizItem,
  DEFAULT_EXAM_CATEGORIES,
  EXAM_STAGE_LABELS,
  ExamStage,
  getSubjectLabel,
  GOVT_JOB_CATEGORIES,
  INDIAN_AGRI_STATES,
  JOB_CATEGORY_LABELS,
  JobCategory,
  JobPosting,
  JobType,
  MATERIAL_TYPE_LABELS,
  MaterialType,
  MockTest,
  PortalConfig,
  PRIVATE_JOB_CATEGORIES,
  QuestionReport,
  StudyMaterial,
  SubjectCode,
  TestEnrollment,
  TestQuestion,
} from '../types';

interface AdminPanelProps {
  user: { uid: string; email: string; displayName: string } | null;
  isAdmin: boolean;
  tests: MockTest[];
  materials: StudyMaterial[];
  jobs: JobPosting[];
  blogs: BlogPost[];
  dailyItems: DailyQuizItem[];
  config: PortalConfig;
  onLogin: () => Promise<void>;
  onRefreshData: () => Promise<void>;
}

type AdminSubTab =
  | 'tests'
  | 'questions'
  | 'materials'
  | 'jobs'
  | 'blogs'
  | 'daily_quiz'
  | 'reports'
  | 'payments_social'
  | 'enrollments';

const DEFAULT_SECTIONS = ['GK', 'ENGLISH', 'QUANT', 'AGRICULTURE'];
const QUICK_SECTION_PRESETS = [
  'Agronomy',
  'Horticulture',
  'Soil Science',
  'Reasoning',
  'Computer',
  'Current Affairs',
];

const EMPTY_TEST_FORM = {
  id: '',
  title: '',
  titleHi: '',
  subtitle: '',
  examTarget: 'ICAR T-3 & T-4',
  examStage: 'PRELIMS' as ExamStage,
  testFormat: 'FULL_LENGTH' as MockTest['testFormat'],
  subjectFilter: 'ALL' as MockTest['subjectFilter'],
  sections: [...DEFAULT_SECTIONS],
  durationMinutes: 60,
  totalQuestions: 100,
  marksPerQuestion: 1,
  negativeMarking: 0.25,
  accessType: 'free' as MockTest['accessType'],
  priceInr: 49,
  isPublished: true,
  orderIndex: 10,
  drivePdfUrl: '',
};

const EMPTY_JOB_FORM = {
  id: '',
  title: '',
  organization: '',
  jobType: 'GOVT' as JobType,
  jobCategory: 'STATE_DEPT' as JobCategory,
  state: 'All India / Central',
  vacancies: '',
  location: '',
  qualification: '',
  salary: '',
  lastDate: '',
  description: '',
  applyUrl: '',
  isPublished: true,
};

const EMPTY_BLOG_FORM = {
  id: '',
  title: '',
  titleHi: '',
  category: 'VACANCY' as BlogCategory,
  examTag: 'ICAR T-3 & T-4',
  level: '',
  eligibility: '',
  syllabusSummary: '',
  content: '',
  resourceUrl: '',
  publishDate: 'Latest',
  isPublished: true,
};

const EMPTY_QUESTION_FORM = {
  id: '',
  index: 1,
  subject: 'AGRICULTURE' as SubjectCode,
  topic: '',
  questionEn: '',
  questionHi: '',
  optEn0: '',
  optEn1: '',
  optEn2: '',
  optEn3: '',
  optHi0: '',
  optHi1: '',
  optHi2: '',
  optHi3: '',
  correctIndex: 0 as 0 | 1 | 2 | 3,
  explanationEn: '',
  explanationHi: '',
};

const EMPTY_MATERIAL_FORM = {
  id: '',
  title: '',
  titleHi: '',
  description: '',
  materialType: 'NOTES' as MaterialType,
  examCategory: 'ICAR T-3 & T-4',
  subjectName: 'General Agriculture',
  resourceUrl: '',
  accessType: 'free' as 'free' | 'paid',
  priceInr: 49,
  isPublished: true,
  orderIndex: 1,
};

const BULK_JSON_TEMPLATE = `[
  {
    "subject": "AGRICULTURE",
    "topic": "Agronomy",
    "questionEn": "Which crop is known as the King of Cereals?",
    "questionHi": "किस फसल को अनाजों का राजा कहा जाता है?",
    "optionsEn": ["Rice", "Wheat", "Maize", "Barley"],
    "optionsHi": ["धान", "गेहूँ", "मक्का", "जौ"],
    "correctIndex": 1,
    "explanationEn": "Wheat is widely called the King of Cereals, while Maize is Queen of Cereals.",
    "explanationHi": "गेहूँ को अनाजों का राजा और मक्का को अनाजों की रानी कहा जाता है।"
  }
]`;

const BULK_CSV_TEMPLATE = `Subject,Topic,QuestionEn,QuestionHi,OptA,OptB,OptC,OptD,Correct,ExplanationEn
AGRICULTURE,Agronomy,"Which crop is known as the King of Cereals?","किस फसल को अनाजों का राजा कहा जाता है?",Rice,Wheat,Maize,Barley,B,"Wheat is widely known as King of Cereals."
SOIL SCIENCE,Soil pH,"What is the ideal soil pH range for most field crops?",अधिकांश फसलों के लिए उपयुक्त मृदा pH क्या है?,3.5 - 4.5,6.0 - 7.5,8.5 - 9.5,2.0 - 3.0,B,"Most nutrients remain optimally available between pH 6.0 and 7.5."`;

const EMPTY_DAILY_FORM = {
  id: '',
  itemType: 'QUIZ' as DailyItemType,
  subject: 'General Agriculture',
  titleEn: '',
  titleHi: '',
  summaryEn: '',
  summaryHi: '',
  optEn0: '',
  optEn1: '',
  optEn2: '',
  optEn3: '',
  optHi0: '',
  optHi1: '',
  optHi2: '',
  optHi3: '',
  correctIndex: 0 as 0 | 1 | 2 | 3,
  publishDate: 'Today',
  isPublished: true,
};

export function AdminPanel({
  user,
  isAdmin,
  tests,
  materials,
  jobs,
  blogs,
  dailyItems,
  config,
  onLogin,
  onRefreshData,
}: AdminPanelProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('tests');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Tests Filters & Form State
  const [testSearch, setTestSearch] = useState('');
  const [testAccessFilter, setTestAccessFilter] = useState<'ALL' | 'free' | 'paid' | 'draft'>('ALL');
  const [showTestForm, setShowTestForm] = useState(false);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [testForm, setTestForm] = useState(EMPTY_TEST_FORM);
  const [customExamMode, setCustomExamMode] = useState(false);
  const [newSectionInput, setNewSectionInput] = useState('');

  // Questions Manager State
  const [selectedTestId, setSelectedTestId] = useState<string>('');
  const [testQuestions, setTestQuestions] = useState<TestQuestion[]>([]);
  const [loadingQs, setLoadingQs] = useState(false);
  const [showQForm, setShowQForm] = useState(false);
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [qForm, setQForm] = useState(EMPTY_QUESTION_FORM);
  const [customQSubject, setCustomQSubject] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkMode, setBulkMode] = useState<'csv' | 'json'>('csv');
  const [bulkJsonText, setBulkJsonText] = useState(BULK_JSON_TEMPLATE);
  const [bulkCsvText, setBulkCsvText] = useState(BULK_CSV_TEMPLATE);

  // Notes & Books Form State
  const [showMatForm, setShowMatForm] = useState(false);
  const [editingMatId, setEditingMatId] = useState<string | null>(null);
  const [matForm, setMatForm] = useState(EMPTY_MATERIAL_FORM);
  const [matCustomExam, setMatCustomExam] = useState(false);

  // Jobs Form State
  const [showJobForm, setShowJobForm] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [editingJobIsStarter, setEditingJobIsStarter] = useState(false);
  const [jobSectorFilter, setJobSectorFilter] = useState<'ALL' | 'GOVT' | 'PRIVATE'>('ALL');
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);

  // Blogs Form State
  const [showBlogForm, setShowBlogForm] = useState(false);
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [editingBlogIsStarter, setEditingBlogIsStarter] = useState(false);
  const [blogForm, setBlogForm] = useState(EMPTY_BLOG_FORM);

  // Config & Exam Categories Form State
  const [configForm, setConfigForm] = useState<PortalConfig>(config);
  const [newExamCatInput, setNewExamCatInput] = useState('');

  // Daily Quiz & CA Form State
  const [showDailyForm, setShowDailyForm] = useState(false);
  const [editingDailyId, setEditingDailyId] = useState<string | null>(null);
  const [editingDailyIsStarter, setEditingDailyIsStarter] = useState(false);
  const [dailyForm, setDailyForm] = useState(EMPTY_DAILY_FORM);

  // Reports State
  const [reports, setReports] = useState<QuestionReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);

  // Enrollments State
  const [enrollments, setEnrollments] = useState<TestEnrollment[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [enrollmentFilter, setEnrollmentFilter] = useState<'ALL' | TestEnrollment['status']>('ALL');

  useEffect(() => {
    setConfigForm(config);
  }, [config]);

  useEffect(() => {
    if (!selectedTestId && tests.length > 0) {
      const cloudFirst = tests.find((t) => t.source === 'cloud') || tests[0];
      setSelectedTestId(cloudFirst.id);
    }
  }, [tests, selectedTestId]);

  const examOptions = useMemo(() => {
    const set = new Set<string>(config.examCategories || DEFAULT_EXAM_CATEGORIES);
    tests.forEach((t) => {
      if (t.examTarget) set.add(t.examTarget);
    });
    materials.forEach((m) => {
      if (m.examCategory) set.add(m.examCategory);
    });
    return Array.from(set);
  }, [config.examCategories, tests, materials]);

  const selectedTestObj = tests.find((t) => t.id === selectedTestId);

  const availableSectionsForQ = useMemo(() => {
    const set = new Set<string>(selectedTestObj?.sections || DEFAULT_SECTIONS);
    DEFAULT_SECTIONS.forEach((s) => set.add(s));
    return Array.from(set);
  }, [selectedTestObj]);

  const loadQuestionsForSelected = async (tId: string) => {
    const found = tests.find((t) => t.id === tId);
    if (!found) return;
    setLoadingQs(true);
    try {
      const qs = await fetchTestQuestions(found);
      setTestQuestions(qs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load questions');
    } finally {
      setLoadingQs(false);
    }
  };

  useEffect(() => {
    if (isAdmin && subTab === 'questions' && selectedTestId) {
      void loadQuestionsForSelected(selectedTestId);
    }
  }, [isAdmin, subTab, selectedTestId]);

  useEffect(() => {
    if (!isAdmin) return;
    setLoadingEnrollments(true);
    void fetchAllEnrollmentsAdmin()
      .then(setEnrollments)
      .catch(() => {})
      .finally(() => setLoadingEnrollments(false));
    setLoadingReports(true);
    void fetchQuestionReportsAdmin()
      .then(setReports)
      .catch(() => {})
      .finally(() => setLoadingReports(false));
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && subTab === 'enrollments') {
      setLoadingEnrollments(true);
      void fetchAllEnrollmentsAdmin()
        .then(setEnrollments)
        .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Error loading enrollments'))
        .finally(() => setLoadingEnrollments(false));
    }
  }, [isAdmin, subTab]);

  useEffect(() => {
    if (isAdmin && subTab === 'reports') {
      setLoadingReports(true);
      void fetchQuestionReportsAdmin()
        .then(setReports)
        .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Error loading question reports'))
        .finally(() => setLoadingReports(false));
    }
  }, [isAdmin, subTab]);

  const filteredTestsList = useMemo(() => {
    const q = testSearch.trim().toLowerCase();
    return tests.filter((t) => {
      if (testAccessFilter === 'free' && t.accessType !== 'free') return false;
      if (testAccessFilter === 'paid' && t.accessType !== 'paid') return false;
      if (testAccessFilter === 'draft' && t.isPublished) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.examTarget.toLowerCase().includes(q) ||
        (t.sections || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [tests, testSearch, testAccessFilter]);

  const filteredEnrollmentsList = useMemo(() => {
    if (enrollmentFilter === 'ALL') return enrollments;
    return enrollments.filter((e) => e.status === enrollmentFilter);
  }, [enrollments, enrollmentFilter]);

  const pendingApprovalsCount = useMemo(
    () => enrollments.filter((e) => e.status === 'pending').length,
    [enrollments]
  );

  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'open').length,
    [reports]
  );

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#EEF7EC] text-[#2E7D20] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1A2327]">
            Agri Lakshya Admin &amp; Teacher Panel
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sign in with your authorized coaching Google account to create mock tests for any exam, customize sections, upload Notes &amp; Books, manage Free/Paid pricing, and edit portal settings.
          </p>
          <button
            type="button"
            onClick={() => void onLogin()}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg transition-colors"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <h1 className="text-lg font-bold text-[#1A2327]">Admin Access Restricted</h1>
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-mono text-xs">{user.email}</span>. Only the authorized coaching administrator ({ADMIN_EMAIL}) can access the test builder, study library manager, and payment settings.
          </p>
        </div>
      </div>
    );
  }

  const starterNotSynced = tests.filter((t) => t.source === 'starter');

  const notify = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const handleSyncAllStarter = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      for (const st of starterNotSynced) {
        await syncStarterTestToCloud(st, user.uid);
      }
      await onRefreshData();
      notify('Starter mock tests synced to Cloud Database! You can now edit them or toggle Free/Paid.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSectionToForm = () => {
    const clean = newSectionInput.trim();
    if (!clean) return;
    if (testForm.sections.length >= 12) {
      setErrorMsg('Maximum 12 sections allowed per test.');
      return;
    }
    if (!testForm.sections.includes(clean)) {
      setTestForm({ ...testForm, sections: [...testForm.sections, clean] });
    }
    setNewSectionInput('');
  };

  const handleRemoveSectionFromForm = (sec: string) => {
    if (testForm.sections.length <= 1) {
      setErrorMsg('A mock test must have at least 1 section.');
      return;
    }
    const nextSections = testForm.sections.filter((s) => s !== sec);
    const nextFilter =
      testForm.testFormat === 'SECTIONAL' && testForm.subjectFilter === sec
        ? nextSections[0]
        : testForm.subjectFilter;
    setTestForm({ ...testForm, sections: nextSections, subjectFilter: nextFilter });
  };

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testForm.examTarget.trim()) {
      setErrorMsg('Please select or enter an Exam Category.');
      return;
    }
    if (testForm.sections.length === 0) {
      setErrorMsg('Please include at least 1 section in this test.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const id = editingTestId || sanitizeId(testForm.title);
      const finalFilter =
        testForm.testFormat === 'FULL_LENGTH'
          ? 'ALL'
          : testForm.subjectFilter === 'ALL'
          ? testForm.sections[0]
          : testForm.subjectFilter;

      await saveMockTestMetadata(
        {
          id,
          title: testForm.title.trim(),
          titleHi: testForm.titleHi.trim(),
          subtitle: testForm.subtitle.trim(),
          examTarget: testForm.examTarget.trim(),
          examStage: testForm.examStage,
          testFormat: testForm.testFormat,
          subjectFilter: finalFilter,
          sections: testForm.sections,
          durationMinutes: Number(testForm.durationMinutes),
          totalQuestions: Number(testForm.totalQuestions),
          marksPerQuestion: Number(testForm.marksPerQuestion),
          negativeMarking: Number(testForm.negativeMarking),
          accessType: testForm.accessType,
          priceInr: testForm.accessType === 'free' ? 0 : Number(testForm.priceInr),
          isPublished: testForm.isPublished,
          orderIndex: Number(testForm.orderIndex),
        },
        user.uid,
        !editingTestId
      );
      if (testForm.drivePdfUrl.trim() || editingTestId) {
        await saveTestDrivePdfLink(id, testForm.drivePdfUrl);
      }
      setShowTestForm(false);
      setEditingTestId(null);
      setCustomExamMode(false);
      setTestForm(EMPTY_TEST_FORM);
      await onRefreshData();
      setSelectedTestId(id);
      notify(editingTestId ? 'Mock test updated.' : 'New mock test created!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save mock test.');
    } finally {
      setBusy(false);
    }
  };

  const handleEditTest = async (test: MockTest) => {
    setBusy(true);
    setErrorMsg('');
    try {
      const pdfUrl = await fetchTestDrivePdfLink(test.id);
      setEditingTestId(test.id);
      setCustomExamMode(!examOptions.includes(test.examTarget));
      setTestForm({
        id: test.id,
        title: test.title,
        titleHi: test.titleHi,
        subtitle: test.subtitle,
        examTarget: test.examTarget || 'ICAR T-3 & T-4',
        examStage: test.examStage || 'PRELIMS',
        testFormat: test.testFormat,
        subjectFilter: test.subjectFilter,
        sections: test.sections?.length ? [...test.sections] : [...DEFAULT_SECTIONS],
        durationMinutes: test.durationMinutes,
        totalQuestions: test.totalQuestions,
        marksPerQuestion: test.marksPerQuestion,
        negativeMarking: test.negativeMarking,
        accessType: test.accessType,
        priceInr: test.priceInr || 49,
        isPublished: test.isPublished,
        orderIndex: test.orderIndex,
        drivePdfUrl: pdfUrl,
      });
      setShowTestForm(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not open test editor.');
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicateTest = async (test: MockTest) => {
    setBusy(true);
    setErrorMsg('');
    try {
      const newId = await duplicateMockTestInCloud(test, user.uid);
      await onRefreshData();
      setSelectedTestId(newId);
      notify(`Cloned "${test.title}" as a Draft test in Cloud! You can edit and publish it anytime.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to duplicate mock test.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleTestPublished = async (test: MockTest) => {
    if (test.source === 'starter') {
      setErrorMsg('Sync starter tests to Cloud Database first to change Publish/Draft status.');
      return;
    }
    setBusy(true);
    try {
      await saveMockTestMetadata(
        {
          ...test,
          examStage: test.examStage || 'PRELIMS',
          isPublished: !test.isPublished,
        },
        user.uid,
        false
      );
      await onRefreshData();
      notify(`"${test.title}" is now ${!test.isPublished ? 'Published' : 'Draft'}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickToggleAccess = async (test: MockTest) => {
    if (test.source === 'starter') {
      setErrorMsg('Sync starter tests to Cloud Database first to modify Free/Paid status.');
      return;
    }
    setBusy(true);
    try {
      const nextAccess = test.accessType === 'free' ? 'paid' : 'free';
      await saveMockTestMetadata(
        {
          ...test,
          examStage: test.examStage || 'PRELIMS',
          accessType: nextAccess,
          priceInr: nextAccess === 'paid' ? Math.max(49, test.priceInr || 49) : 0,
        },
        user.uid,
        false
      );
      await onRefreshData();
      notify(`"${test.title}" switched to ${nextAccess.toUpperCase()}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Toggle failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTest = async (test: MockTest) => {
    if (test.source === 'starter') return;
    setBusy(true);
    try {
      await deleteMockTestFromCloud(test.id);
      await onRefreshData();
      notify('Mock test deleted from cloud.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTestObj || selectedTestObj.source === 'starter') {
      setErrorMsg('Please sync starter test to Cloud or select a Cloud test first.');
      return;
    }
    if (!qForm.subject.trim()) {
      setErrorMsg('Please specify a section/subject name for this question.');
      return;
    }
    setBusy(true);
    try {
      const newQ: TestQuestion = {
        id: editingQId || `q-${Date.now()}`,
        index: Number(qForm.index),
        subject: qForm.subject.trim(),
        topic: qForm.topic.trim() || 'General',
        questionEn: qForm.questionEn.trim(),
        questionHi: qForm.questionHi.trim(),
        optionsEn: [
          qForm.optEn0.trim(),
          qForm.optEn1.trim(),
          qForm.optEn2.trim(),
          qForm.optEn3.trim(),
        ],
        optionsHi: [
          qForm.optHi0.trim() || qForm.optEn0.trim(),
          qForm.optHi1.trim() || qForm.optEn1.trim(),
          qForm.optHi2.trim() || qForm.optEn2.trim(),
          qForm.optHi3.trim() || qForm.optEn3.trim(),
        ],
        correctIndex: qForm.correctIndex,
        explanationEn: qForm.explanationEn.trim(),
        explanationHi: qForm.explanationHi.trim(),
      };
      await saveTestQuestion(selectedTestObj.id, newQ, !editingQId);
      setShowQForm(false);
      setEditingQId(null);
      setCustomQSubject(false);
      await loadQuestionsForSelected(selectedTestObj.id);
      notify(editingQId ? 'Question updated.' : 'Question added.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save question.');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkImport = async () => {
    if (!selectedTestObj || selectedTestObj.source === 'starter') {
      setErrorMsg('Sync the test to Cloud first before importing questions.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const fallbackSection = selectedTestObj.sections?.[0] || 'GK';
      const startIndex = testQuestions.length + 1;
      let mapped: TestQuestion[] = [];

      if (bulkMode === 'csv') {
        mapped = parseQuestionsCsv(bulkCsvText, fallbackSection, startIndex);
      } else {
        const parsed = JSON.parse(bulkJsonText);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('JSON must be a non-empty array of question objects.');
        }
        mapped = parsed.map((item, i) => ({
          id: `q-bulk-${Date.now()}-${i}`,
          index: Number(item.index || startIndex + i),
          subject:
            String(item.subject || fallbackSection).trim().slice(0, 60) || fallbackSection,
          topic: String(item.topic || 'General'),
          questionEn: String(item.questionEn || ''),
          questionHi: String(item.questionHi || ''),
          optionsEn: [
            String(item.optionsEn?.[0] || ''),
            String(item.optionsEn?.[1] || ''),
            String(item.optionsEn?.[2] || ''),
            String(item.optionsEn?.[3] || ''),
          ],
          optionsHi: [
            String(item.optionsHi?.[0] || item.optionsEn?.[0] || ''),
            String(item.optionsHi?.[1] || item.optionsEn?.[1] || ''),
            String(item.optionsHi?.[2] || item.optionsEn?.[2] || ''),
            String(item.optionsHi?.[3] || item.optionsEn?.[3] || ''),
          ],
          correctIndex: Math.min(3, Math.max(0, Number(item.correctIndex || 0))) as 0 | 1 | 2 | 3,
          explanationEn: String(item.explanationEn || ''),
          explanationHi: String(item.explanationHi || ''),
        }));
      }

      await bulkSaveQuestions(selectedTestObj.id, mapped);
      setShowBulkModal(false);
      await loadQuestionsForSelected(selectedTestObj.id);
      notify(`${mapped.length} questions imported successfully!`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : bulkMode === 'csv'
          ? 'Invalid CSV format.'
          : 'Invalid JSON format.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBulkCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  // Study Materials CRUD
  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatId && !matForm.resourceUrl.trim()) {
      setErrorMsg('Please paste a PDF / Google Drive / Resource Link.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const matId = editingMatId || sanitizeId(matForm.title);
      await saveStudyMaterial(
        {
          id: matId,
          title: matForm.title.trim(),
          titleHi: matForm.titleHi.trim(),
          description: matForm.description.trim(),
          materialType: matForm.materialType,
          examCategory: matForm.examCategory.trim() || examOptions[0] || 'ICAR T-3 & T-4 Prelims',
          subjectName: matForm.subjectName.trim() || 'General Agriculture',
          accessType: matForm.accessType,
          priceInr: matForm.accessType === 'free' ? 0 : Number(matForm.priceInr),
          isPublished: matForm.isPublished,
          orderIndex: Number(matForm.orderIndex),
        },
        matForm.resourceUrl.trim(),
        user.uid,
        !editingMatId
      );
      setShowMatForm(false);
      setEditingMatId(null);
      setMatCustomExam(false);
      setMatForm(EMPTY_MATERIAL_FORM);
      await onRefreshData();
      notify(editingMatId ? 'Study material updated.' : 'New Note / Book published!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save study material.');
    } finally {
      setBusy(false);
    }
  };

  const handleEditMaterial = async (mat: StudyMaterial) => {
    setBusy(true);
    setErrorMsg('');
    try {
      const url = await fetchStudyMaterialLink(mat.id);
      setEditingMatId(mat.id);
      setMatCustomExam(!examOptions.includes(mat.examCategory));
      setMatForm({
        id: mat.id,
        title: mat.title,
        titleHi: mat.titleHi,
        description: mat.description,
        materialType: mat.materialType,
        examCategory: mat.examCategory,
        subjectName: mat.subjectName,
        resourceUrl: url,
        accessType: mat.accessType,
        priceInr: mat.priceInr || 49,
        isPublished: mat.isPublished,
        orderIndex: mat.orderIndex,
      });
      setShowMatForm(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load study material link.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMaterialAccess = async (mat: StudyMaterial) => {
    setBusy(true);
    try {
      const nextAccess = mat.accessType === 'free' ? 'paid' : 'free';
      await saveStudyMaterial(
        {
          ...mat,
          accessType: nextAccess,
          priceInr: nextAccess === 'paid' ? Math.max(49, mat.priceInr || 49) : 0,
        },
        '',
        user.uid,
        false
      );
      await onRefreshData();
      notify(`"${mat.title}" switched to ${nextAccess.toUpperCase()}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Toggle failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMaterial = async (matId: string) => {
    setBusy(true);
    try {
      await deleteStudyMaterial(matId);
      await onRefreshData();
      notify('Study material removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  // Jobs CRUD
  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobForm.title.trim() || !jobForm.organization.trim()) {
      setErrorMsg('Please enter both Job Title and Organization.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const jobId = editingJobId || sanitizeId(`${jobForm.jobType}-${jobForm.title}-${Date.now()}`);
      const isNewDoc = !editingJobId || editingJobIsStarter;
      await saveJobPosting(
        {
          id: jobId,
          title: jobForm.title.trim(),
          organization: jobForm.organization.trim(),
          jobType: jobForm.jobType,
          jobCategory: jobForm.jobCategory,
          state: jobForm.state.trim() || 'All India / Central',
          vacancies: jobForm.vacancies.trim(),
          location: jobForm.location.trim(),
          qualification: jobForm.qualification.trim(),
          salary: jobForm.salary.trim(),
          lastDate: jobForm.lastDate.trim(),
          description: jobForm.description.trim(),
          applyUrl: jobForm.applyUrl.trim(),
          isPublished: jobForm.isPublished,
        },
        user.uid,
        isNewDoc
      );
      setShowJobForm(false);
      setEditingJobId(null);
      setEditingJobIsStarter(false);
      setJobForm(EMPTY_JOB_FORM);
      await onRefreshData();
      notify(editingJobId ? 'Job notice updated in cloud.' : 'New job update published!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save job posting.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    setBusy(true);
    try {
      await deleteJobPosting(jobId);
      await onRefreshData();
      notify('Job notice deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete job notice.');
    } finally {
      setBusy(false);
    }
  };

  // Vacancy Blogs & Exam Guides CRUD
  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blogForm.title.trim().length < 2) {
      setErrorMsg('Please enter a Blog Title (at least 2 characters).');
      return;
    }
    if (blogForm.content.trim().length < 10) {
      setErrorMsg('Please write at least 10 characters in the Full Blog Article Content.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const blogId = editingBlogId || sanitizeId(`blog-${blogForm.title}-${Date.now()}`);
      const isNewDoc = !editingBlogId || editingBlogIsStarter;
      await saveBlogPost(
        {
          id: blogId,
          title: blogForm.title.trim(),
          titleHi: blogForm.titleHi.trim(),
          category: blogForm.category,
          examTag: blogForm.examTag.trim(),
          level: blogForm.level.trim(),
          eligibility: blogForm.eligibility.trim(),
          syllabusSummary: blogForm.syllabusSummary.trim(),
          content: blogForm.content.trim(),
          resourceUrl: blogForm.resourceUrl.trim(),
          publishDate: blogForm.publishDate.trim() || 'Latest',
          isPublished: blogForm.isPublished,
        },
        user.uid,
        isNewDoc
      );
      setShowBlogForm(false);
      setEditingBlogId(null);
      setEditingBlogIsStarter(false);
      setBlogForm(EMPTY_BLOG_FORM);
      await onRefreshData();
      notify(editingBlogId ? 'Vacancy Blog updated.' : 'New Vacancy Blog published!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save blog post.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBlog = async (blogId: string) => {
    setBusy(true);
    try {
      await deleteBlogPost(blogId);
      await onRefreshData();
      notify('Vacancy Blog deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete blog post.');
    } finally {
      setBusy(false);
    }
  };

  // Daily Quiz & Current Affairs CRUD
  const handleSaveDailyItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dailyForm.titleEn.trim() || dailyForm.titleEn.trim().length < 2) {
      setErrorMsg('Please enter an English Question / Headline (at least 2 characters).');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const itemId =
        editingDailyId || sanitizeId(`${dailyForm.itemType}-${dailyForm.subject}-${Date.now()}`);
      const isNewDoc = !editingDailyId || editingDailyIsStarter;
      await saveDailyQuizItem(
        {
          id: itemId,
          itemType: dailyForm.itemType,
          subject: dailyForm.subject.trim() || 'General Agriculture',
          titleEn: dailyForm.titleEn.trim(),
          titleHi: dailyForm.titleHi.trim(),
          summaryEn: dailyForm.summaryEn.trim(),
          summaryHi: dailyForm.summaryHi.trim(),
          optionsEn:
            dailyForm.itemType === 'QUIZ'
              ? [
                  dailyForm.optEn0.trim() || 'Option A',
                  dailyForm.optEn1.trim() || 'Option B',
                  dailyForm.optEn2.trim() || 'Option C',
                  dailyForm.optEn3.trim() || 'Option D',
                ]
              : ['', '', '', ''],
          optionsHi:
            dailyForm.itemType === 'QUIZ'
              ? [
                  dailyForm.optHi0.trim() || dailyForm.optEn0.trim() || 'Option A',
                  dailyForm.optHi1.trim() || dailyForm.optEn1.trim() || 'Option B',
                  dailyForm.optHi2.trim() || dailyForm.optEn2.trim() || 'Option C',
                  dailyForm.optHi3.trim() || dailyForm.optEn3.trim() || 'Option D',
                ]
              : ['', '', '', ''],
          correctIndex: dailyForm.correctIndex,
          publishDate: dailyForm.publishDate.trim() || 'Today',
          isPublished: dailyForm.isPublished,
        },
        user.uid,
        isNewDoc
      );
      setShowDailyForm(false);
      setEditingDailyId(null);
      setEditingDailyIsStarter(false);
      setDailyForm(EMPTY_DAILY_FORM);
      await onRefreshData();
      notify(editingDailyId ? 'Daily Quiz / Scheme item updated.' : 'New Daily Quiz / Scheme published!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save Daily Quiz / Scheme.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDailyItem = async (itemId: string) => {
    setBusy(true);
    try {
      await deleteDailyQuizItem(itemId);
      await onRefreshData();
      notify('Daily item deleted from cloud.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete item.');
    } finally {
      setBusy(false);
    }
  };

  const handleReportStatus = async (reportId: string, nextStatus: 'open' | 'resolved') => {
    setBusy(true);
    try {
      await updateQuestionReportStatusAdmin(reportId, nextStatus);
      const refreshed = await fetchQuestionReportsAdmin();
      setReports(refreshed);
      notify(`Question report marked as ${nextStatus}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update report status.');
    } finally {
      setBusy(false);
    }
  };

  // Config & Exam Categories
  const handleAddExamCategory = () => {
    const clean = newExamCatInput.trim();
    if (!clean) return;
    if (configForm.examCategories.length >= 15) {
      setErrorMsg('Maximum 15 exam categories allowed.');
      return;
    }
    if (!configForm.examCategories.includes(clean)) {
      setConfigForm({
        ...configForm,
        examCategories: [...configForm.examCategories, clean],
      });
    }
    setNewExamCatInput('');
  };

  const handleRemoveExamCategory = (cat: string) => {
    if (configForm.examCategories.length <= 1) {
      setErrorMsg('At least 1 exam category must remain active.');
      return;
    }
    setConfigForm({
      ...configForm,
      examCategories: configForm.examCategories.filter((c) => c !== cat),
    });
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg('');
    try {
      await savePortalConfig(configForm, user.uid);
      await onRefreshData();
      notify('Portal content, Exam Categories, Payment & Social Media settings saved!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleEnrollmentAction = async (enrollmentId: string, status: 'approved' | 'rejected') => {
    setBusy(true);
    try {
      await updateEnrollmentStatusAdmin(enrollmentId, status);
      const refreshed = await fetchAllEnrollmentsAdmin();
      setEnrollments(refreshed);
      notify(`Enrollment marked as ${status}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header & Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
            Coaching Control Center
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#1A2327]">
            Agri Lakshya Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Add mock tests for any exam, customize sections, upload Notes &amp; Books, manage Free/Paid pricing, and edit portal branding.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
          {(
            [
              { id: 'tests', label: 'Mock Tests' },
              { id: 'questions', label: 'Questions Bank' },
              { id: 'materials', label: 'Notes & Books' },
              { id: 'jobs', label: 'Govt & Pvt Jobs' },
              { id: 'blogs', label: 'Vacancy Blogs' },
              { id: 'daily_quiz', label: 'Daily Quiz & CA' },
              { id: 'reports', label: openReportsCount > 0 ? `Reports (${openReportsCount})` : 'Reports' },
              { id: 'payments_social', label: 'Portal, Exams & Payments' },
              {
                id: 'enrollments',
                label: pendingApprovalsCount > 0 ? `Paid Approvals (${pendingApprovalsCount})` : 'Paid Approvals',
              },
            ] as { id: AdminSubTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-2 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === t.id
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Coaching Overview KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => setSubTab('tests')}
          className="text-left bg-white border border-slate-200 hover:border-[#2E7D20]/60 rounded-xl p-4 transition-colors"
        >
          <p className="text-xs text-slate-500">Mock Tests</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#1A2327]">
            {tests.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[#2E7D20] font-medium">
            {tests.filter((t) => t.accessType === 'free').length} Free ·{' '}
            {tests.filter((t) => t.accessType === 'paid').length} Paid
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('materials')}
          className="text-left bg-white border border-slate-200 hover:border-[#2E7D20]/60 rounded-xl p-4 transition-colors"
        >
          <p className="text-xs text-slate-500">Notes &amp; Books</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#1A2327]">
            {materials.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Google Drive PDFs</p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('blogs')}
          className="text-left bg-white border border-slate-200 hover:border-[#2E7D20]/60 rounded-xl p-4 transition-colors"
        >
          <p className="text-xs text-slate-500">Jobs &amp; Blogs</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#1A2327]">
            {jobs.length + blogs.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {jobs.length} Jobs · {blogs.length} Blogs
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('enrollments')}
          className="text-left bg-white border border-slate-200 hover:border-[#2E7D20]/60 rounded-xl p-4 transition-colors"
        >
          <p className="text-xs text-slate-500">Paid Approvals</p>
          <p
            className={`mt-1 text-xl font-bold font-mono tabular-nums ${
              pendingApprovalsCount > 0 ? 'text-amber-700' : 'text-[#1A2327]'
            }`}
          >
            {pendingApprovalsCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {enrollments.length} total requests
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('reports')}
          className="text-left bg-white border border-slate-200 hover:border-[#2E7D20]/60 rounded-xl p-4 transition-colors"
        >
          <p className="text-xs text-slate-500">Open Q Reports</p>
          <p
            className={`mt-1 text-xl font-bold font-mono tabular-nums ${
              openReportsCount > 0 ? 'text-red-600' : 'text-[#1A2327]'
            }`}
          >
            {openReportsCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Student flags</p>
        </button>
      </div>

      {/* Notifications */}
      {statusMsg && (
        <div className="p-3.5 rounded-lg bg-[#EEF7EC] border border-[#2E7D20]/30 text-sm text-[#1A2327] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#2E7D20]" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Sync Starter Tests Banner */}
      {starterNotSynced.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#1A2327]">
              Sync Built-in Free Mock Tests to Your Cloud Database ({starterNotSynced.length} pending)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Syncing lets you edit these starter tests, modify sections or questions, or switch any of them between Free and Paid anytime.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSyncAllStarter()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0"
          >
            <CloudUpload className="w-4 h-4" />
            <span>{busy ? 'Syncing...' : 'Sync Starter Tests Now'}</span>
          </button>
        </div>
      )}

      {/* TAB 1: MOCK TESTS */}
      {subTab === 'tests' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#1A2327]">
              All Mock Tests ({filteredTestsList.length} / {tests.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={testSearch}
                  onChange={(e) => setTestSearch(e.target.value)}
                  placeholder="Search test or exam..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white w-48 focus:outline-none focus:border-[#2E7D20]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'free', label: 'Free' },
                    { id: 'paid', label: 'Paid' },
                    { id: 'draft', label: 'Drafts' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTestAccessFilter(f.id)}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      testAccessFilter === f.id
                        ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-[#1A2327]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingTestId(null);
                  setCustomExamMode(false);
                  setTestForm({
                    ...EMPTY_TEST_FORM,
                    examTarget: examOptions[0] || 'ICAR T-3 & T-4',
                    examStage: 'PRELIMS',
                    orderIndex: tests.length + 1,
                    drivePdfUrl: '',
                  });
                  setShowTestForm(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Mock Test</span>
              </button>
            </div>
          </div>

          {showTestForm && (
            <form
              onSubmit={(e) => void handleSaveTest(e)}
              className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1A2327]">
                  {editingTestId ? 'Edit Mock Test' : 'Create New Mock Test (Any Exam & Custom Sections)'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowTestForm(false)}
                  className="text-slate-500 hover:text-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Test Title (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={testForm.title}
                    onChange={(e) => setTestForm({ ...testForm, title: e.target.value })}
                    placeholder="e.g. IBPS AFO Prelims Mock Test - 01"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Test Title (Hindi)
                  </label>
                  <input
                    type="text"
                    value={testForm.titleHi}
                    onChange={(e) => setTestForm({ ...testForm, titleHi: e.target.value })}
                    placeholder="e.g. IBPS AFO प्रारंभिक मॉक टेस्ट - 01"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={testForm.subtitle}
                    onChange={(e) => setTestForm({ ...testForm, subtitle: e.target.value })}
                    placeholder="Subjects and focus areas covered in this test"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                {/* Exam Category Selector / Custom */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Exam Category *
                  </label>
                  {!customExamMode ? (
                    <select
                      value={testForm.examTarget}
                      onChange={(e) => {
                        if (e.target.value === '__CUSTOM__') {
                          setCustomExamMode(true);
                          setTestForm({ ...testForm, examTarget: '' });
                        } else {
                          setTestForm({ ...testForm, examTarget: e.target.value });
                        }
                      }}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      {examOptions.map((ex) => (
                        <option key={ex} value={ex}>
                          {ex}
                        </option>
                      ))}
                      <option value="__CUSTOM__">+ Type New Exam Name...</option>
                    </select>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={testForm.examTarget}
                        onChange={(e) => setTestForm({ ...testForm, examTarget: e.target.value })}
                        placeholder="e.g. CUET PG Agriculture"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setCustomExamMode(false);
                          setTestForm({
                            ...testForm,
                            examTarget: examOptions[0] || 'ICAR T-3 & T-4',
                          });
                        }}
                        className="px-2.5 py-2 text-xs font-medium bg-slate-200 rounded-lg shrink-0"
                      >
                        List
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Exam Stage (Prelims / Mains) *
                  </label>
                  <select
                    value={testForm.examStage}
                    onChange={(e) =>
                      setTestForm({ ...testForm, examStage: e.target.value as ExamStage })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="PRELIMS">Prelims Exam</option>
                    <option value="MAINS">Mains Exam</option>
                    <option value="GENERAL">Combined / Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Test Format (Full vs Single Subject)
                  </label>
                  <select
                    value={testForm.testFormat}
                    onChange={(e) => {
                      const fmt = e.target.value as MockTest['testFormat'];
                      setTestForm({
                        ...testForm,
                        testFormat: fmt,
                        subjectFilter:
                          fmt === 'FULL_LENGTH'
                            ? 'ALL'
                            : testForm.sections[0] || 'AGRICULTURE',
                      });
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="FULL_LENGTH">Full Test (All Sections)</option>
                    <option value="SECTIONAL">Single Subject Test</option>
                  </select>
                </div>

                {/* Custom Sections Editor */}
                <div className="md:col-span-2 p-4 rounded-lg bg-white border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#2E7D20]" />
                      <span>Test Sections / Subjects ({testForm.sections.length})</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setTestForm({
                            ...testForm,
                            sections: [...DEFAULT_SECTIONS],
                          })
                        }
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded font-medium text-slate-700"
                      >
                        ICAR 4-Subject Preset
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTestForm({
                            ...testForm,
                            sections: ['Reasoning', 'English', 'Quant'],
                          })
                        }
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded font-medium text-slate-700"
                      >
                        IBPS AFO Pre Preset
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {testForm.sections.map((sec) => (
                      <span
                        key={sec}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#EEF7EC] border border-[#2E7D20]/30 text-xs font-semibold text-[#1A2327]"
                      >
                        <span>{getSubjectLabel(sec).en}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSectionFromForm(sec)}
                          aria-label={`Remove ${sec}`}
                          className="text-slate-500 hover:text-red-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newSectionInput}
                        onChange={(e) => setNewSectionInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSectionToForm();
                          }
                        }}
                        placeholder="Add new section (e.g. Horticulture, Soil Science, Hindi, Reasoning)"
                        className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                      />
                      <button
                        type="button"
                        onClick={handleAddSectionToForm}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg whitespace-nowrap"
                      >
                        + Add Section
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                      <span>Quick add:</span>
                      {QUICK_SECTION_PRESETS.filter((p) => !testForm.sections.includes(p)).map(
                        (preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              if (testForm.sections.length < 12) {
                                setTestForm({
                                  ...testForm,
                                  sections: [...testForm.sections, preset],
                                });
                              }
                            }}
                            className="px-2 py-0.5 bg-slate-100 hover:bg-[#EEF7EC] hover:text-[#2E7D20] rounded border border-slate-200 font-medium"
                          >
                            + {preset}
                          </button>
                        )
                      )}
                    </div>

                  {testForm.testFormat === 'SECTIONAL' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Primary Filter Subject (for Sectional Test)
                      </label>
                      <select
                        value={testForm.subjectFilter}
                        onChange={(e) =>
                          setTestForm({ ...testForm, subjectFilter: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {testForm.sections.map((s) => (
                          <option key={s} value={s}>
                            {getSubjectLabel(s).en}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 md:col-span-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Minutes
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={testForm.durationMinutes}
                      onChange={(e) =>
                        setTestForm({ ...testForm, durationMinutes: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Target Qs
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={150}
                      value={testForm.totalQuestions}
                      onChange={(e) =>
                        setTestForm({ ...testForm, totalQuestions: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Marks / Q
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min={0.5}
                      max={10}
                      value={testForm.marksPerQuestion}
                      onChange={(e) =>
                        setTestForm({ ...testForm, marksPerQuestion: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Neg. Mark
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min={0}
                      max={5}
                      value={testForm.negativeMarking}
                      onChange={(e) =>
                        setTestForm({ ...testForm, negativeMarking: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:col-span-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Access Model
                    </label>
                    <select
                      value={testForm.accessType}
                      onChange={(e) =>
                        setTestForm({
                          ...testForm,
                          accessType: e.target.value as 'free' | 'paid',
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="free">Free for All Students</option>
                      <option value="paid">Paid (Locked)</option>
                    </select>
                  </div>
                  {testForm.accessType === 'paid' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Price (₹ INR)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={testForm.priceInr}
                        onChange={(e) =>
                          setTestForm({ ...testForm, priceInr: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={testForm.orderIndex}
                      onChange={(e) =>
                        setTestForm({ ...testForm, orderIndex: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Optional Google Drive Solution / Question Paper PDF Link
                  </label>
                  <input
                    type="url"
                    value={testForm.drivePdfUrl}
                    onChange={(e) =>
                      setTestForm({ ...testForm, drivePdfUrl: e.target.value })
                    }
                    placeholder="https://drive.google.com/file/d/... (Shown in Scorecard after student unlocks/attempts)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={testForm.isPublished}
                    onChange={(e) => setTestForm({ ...testForm, isPublished: e.target.checked })}
                    className="h-4 w-4 accent-[#2E7D20]"
                  />
                  <span>Publish immediately on Student Portal</span>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg"
                >
                  {busy ? 'Saving...' : editingTestId ? 'Update Test' : 'Create Test'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 px-4 font-semibold">Mock Test &amp; Exam</th>
                  <th className="py-3 px-4 font-semibold">Sections &amp; Pattern</th>
                  <th className="py-3 px-4 font-semibold">Access / Fee</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredTestsList.map((test) => (
                  <tr key={test.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#1A2327]">{test.title}</div>
                      <div className="text-xs text-slate-500">
                        {test.examTarget} · {EXAM_STAGE_LABELS[test.examStage || 'PRELIMS']} ·{' '}
                        {test.testFormat === 'FULL_LENGTH' ? 'Full Test' : 'Single Subject'} ·{' '}
                        {test.source === 'starter' ? 'Starter (Local)' : 'Cloud Synced'} · #{test.orderIndex}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      <div className="font-mono tabular-nums">
                        {test.totalQuestions} Qs · {test.durationMinutes}m · +{test.marksPerQuestion}/-{test.negativeMarking}
                      </div>
                      <div className="text-slate-500 truncate max-w-[240px]">
                        {(test.sections || []).map((s) => getSubjectLabel(s).short).join(', ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => void handleQuickToggleAccess(test)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded border ${
                          test.accessType === 'free'
                            ? 'bg-[#EEF7EC] border-[#2E7D20]/30 text-[#2E7D20]'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        {test.accessType === 'free' ? 'Free (Click to Paid)' : `Paid ₹${test.priceInr}`}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {test.source === 'cloud' ? (
                        <button
                          type="button"
                          onClick={() => void handleToggleTestPublished(test)}
                          className={`px-2 py-0.5 rounded font-semibold border ${
                            test.isPublished
                              ? 'bg-[#EEF7EC] border-[#2E7D20]/30 text-[#2E7D20]'
                              : 'bg-slate-100 border-slate-300 text-slate-600'
                          }`}
                          title="Click to switch Published / Draft"
                        >
                          {test.isPublished ? 'Published' : 'Draft'}
                        </button>
                      ) : (
                        <span className="text-[#2E7D20] font-semibold">Published</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTestId(test.id);
                          setSubTab('questions');
                        }}
                        className="text-xs font-semibold text-[#2E7D20] hover:underline mr-1"
                      >
                        Questions
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDuplicateTest(test)}
                        className="p-1.5 text-slate-600 hover:text-[#2E7D20]"
                        title="Clone / Duplicate Mock Test"
                      >
                        <Copy className="w-3.5 h-3.5 inline" />
                      </button>
                      {test.source === 'cloud' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleEditTest(test)}
                            className="p-1.5 text-slate-600 hover:text-[#1A2327]"
                            title="Edit Test"
                          >
                            <Edit3 className="w-3.5 h-3.5 inline" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteTest(test)}
                            className="p-1.5 text-red-600 hover:text-red-800"
                            title="Delete Test"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: QUESTIONS BANK */}
      {subTab === 'questions' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-600">Select Mock Test:</label>
              <select
                value={selectedTestId}
                onChange={(e) => setSelectedTestId(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white max-w-md"
              >
                {tests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.source === 'starter' ? 'Sync Needed' : 'Cloud'})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBulkModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Bulk Import CSV / JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingQId(null);
                  setCustomQSubject(false);
                  const firstSec = selectedTestObj?.sections?.[0] || 'AGRICULTURE';
                  setQForm({
                    ...EMPTY_QUESTION_FORM,
                    subject: firstSec,
                    index: testQuestions.length + 1,
                  });
                  setShowQForm(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>
            </div>
          </div>

          {showQForm && (
            <form
              onSubmit={(e) => void handleSaveQuestion(e)}
              className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4 text-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#1A2327]">
                  {editingQId ? 'Edit Question' : 'Add Bilingual Question'}
                </h3>
                <button type="button" onClick={() => setShowQForm(false)}>
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Question No.</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={qForm.index}
                    onChange={(e) => setQForm({ ...qForm, index: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Section / Subject</label>
                  {!customQSubject ? (
                    <select
                      value={qForm.subject}
                      onChange={(e) => {
                        if (e.target.value === '__CUSTOM__') {
                          setCustomQSubject(true);
                          setQForm({ ...qForm, subject: '' });
                        } else {
                          setQForm({ ...qForm, subject: e.target.value });
                        }
                      }}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      {availableSectionsForQ.map((sec) => (
                        <option key={sec} value={sec}>
                          {getSubjectLabel(sec).en}
                        </option>
                      ))}
                      <option value="__CUSTOM__">+ Custom Section...</option>
                    </select>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={qForm.subject}
                        onChange={(e) => setQForm({ ...qForm, subject: e.target.value })}
                        placeholder="e.g. Horticulture"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setCustomQSubject(false);
                          setQForm({ ...qForm, subject: availableSectionsForQ[0] || 'GK' });
                        }}
                        className="px-2.5 py-2 text-xs bg-slate-200 rounded-lg shrink-0"
                      >
                        List
                      </button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Topic</label>
                  <input
                    type="text"
                    value={qForm.topic}
                    onChange={(e) => setQForm({ ...qForm, topic: e.target.value })}
                    placeholder="e.g. Soil Science"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Question (English) *</label>
                  <textarea
                    required
                    rows={3}
                    value={qForm.questionEn}
                    onChange={(e) => setQForm({ ...qForm, questionEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Question (Hindi)</label>
                  <textarea
                    rows={3}
                    value={qForm.questionHi}
                    onChange={(e) => setQForm({ ...qForm, questionHi: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold">Options (English) *</p>
                  <input
                    required
                    placeholder="Option A (English)"
                    value={qForm.optEn0}
                    onChange={(e) => setQForm({ ...qForm, optEn0: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    required
                    placeholder="Option B (English)"
                    value={qForm.optEn1}
                    onChange={(e) => setQForm({ ...qForm, optEn1: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    required
                    placeholder="Option C (English)"
                    value={qForm.optEn2}
                    onChange={(e) => setQForm({ ...qForm, optEn2: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    required
                    placeholder="Option D (English)"
                    value={qForm.optEn3}
                    onChange={(e) => setQForm({ ...qForm, optEn3: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold">Options (Hindi — Optional)</p>
                  <input
                    placeholder="विकल्प A (हिन्दी)"
                    value={qForm.optHi0}
                    onChange={(e) => setQForm({ ...qForm, optHi0: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    placeholder="विकल्प B (हिन्दी)"
                    value={qForm.optHi1}
                    onChange={(e) => setQForm({ ...qForm, optHi1: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    placeholder="विकल्प C (हिन्दी)"
                    value={qForm.optHi2}
                    onChange={(e) => setQForm({ ...qForm, optHi2: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    placeholder="विकल्प D (हिन्दी)"
                    value={qForm.optHi3}
                    onChange={(e) => setQForm({ ...qForm, optHi3: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Correct Answer</label>
                  <select
                    value={qForm.correctIndex}
                    onChange={(e) =>
                      setQForm({ ...qForm, correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3 })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={0}>Option A</option>
                    <option value={1}>Option B</option>
                    <option value={2}>Option C</option>
                    <option value={3}>Option D</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Explanation (English)</label>
                  <input
                    type="text"
                    value={qForm.explanationEn}
                    onChange={(e) => setQForm({ ...qForm, explanationEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Explanation (Hindi)</label>
                  <input
                    type="text"
                    value={qForm.explanationHi}
                    onChange={(e) => setQForm({ ...qForm, explanationHi: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#1A2327] rounded-lg"
                >
                  {busy ? 'Saving...' : 'Save Question'}
                </button>
              </div>
            </form>
          )}

          {loadingQs ? (
            <p className="text-sm text-slate-500 py-6">Loading questions...</p>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {testQuestions.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  No questions added to this test yet. Click "Add Question" or "Bulk Import JSON".
                </p>
              ) : (
                testQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="p-4 rounded-lg border border-slate-200 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500 font-medium">
                        #{q.index} · {getSubjectLabel(q.subject).en} · Answer:{' '}
                        <span className="font-mono font-bold text-[#2E7D20]">
                          {['A', 'B', 'C', 'D'][q.correctIndex]}
                        </span>
                      </p>
                      <p className="text-sm font-medium text-[#1A2327]">{q.questionEn}</p>
                      {q.questionHi && <p className="text-xs text-slate-600">{q.questionHi}</p>}
                    </div>
                    {selectedTestObj?.source === 'cloud' && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQId(q.id);
                            setCustomQSubject(!availableSectionsForQ.includes(q.subject));
                            setQForm({
                              id: q.id,
                              index: q.index,
                              subject: q.subject,
                              topic: q.topic,
                              questionEn: q.questionEn,
                              questionHi: q.questionHi,
                              optEn0: q.optionsEn[0],
                              optEn1: q.optionsEn[1],
                              optEn2: q.optionsEn[2],
                              optEn3: q.optionsEn[3],
                              optHi0: q.optionsHi[0],
                              optHi1: q.optionsHi[1],
                              optHi2: q.optionsHi[2],
                              optHi3: q.optionsHi[3],
                              correctIndex: q.correctIndex,
                              explanationEn: q.explanationEn,
                              explanationHi: q.explanationHi,
                            });
                            setShowQForm(true);
                          }}
                          className="p-1.5 text-slate-600 hover:text-[#1A2327]"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void deleteTestQuestion(selectedTestObj.id, q.id).then(() =>
                              loadQuestionsForSelected(selectedTestObj.id)
                            )
                          }
                          className="p-1.5 text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Bulk CSV / JSON Import Modal */}
          {showBulkModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
              <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#1A2327]">
                    Bulk Import Questions (Excel CSV or JSON)
                  </h3>
                  <button type="button" onClick={() => setShowBulkModal(false)}>
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setBulkMode('csv')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded ${
                        bulkMode === 'csv'
                          ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#2E7D20]" />
                      <span>Excel / CSV Upload</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkMode('json')}
                      className={`px-3 py-1.5 rounded ${
                        bulkMode === 'json'
                          ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      JSON Array
                    </button>
                  </div>

                  {bulkMode === 'csv' && (
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1.5 text-xs font-semibold bg-[#EEF7EC] text-[#2E7D20] rounded-lg cursor-pointer hover:bg-[#e1f1de]">
                        Upload .CSV File
                        <input
                          type="file"
                          accept=".csv,.txt"
                          onChange={handleCsvFileUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setBulkCsvText(BULK_CSV_TEMPLATE)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                      >
                        Reset Sample CSV
                      </button>
                    </div>
                  )}
                </div>

                {bulkMode === 'csv' ? (
                  <>
                    <p className="text-xs text-slate-600">
                      Save your Excel / Google Sheet as <strong>.csv</strong> or paste rows below into{' '}
                      <strong>{selectedTestObj?.title}</strong>. Columns order:{' '}
                      <code>Subject, Topic, QuestionEn, QuestionHi, OptA, OptB, OptC, OptD, Correct (A/B/C/D), ExplanationEn</code>.
                    </p>
                    <textarea
                      rows={11}
                      value={bulkCsvText}
                      onChange={(e) => setBulkCsvText(e.target.value)}
                      className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg bg-slate-50"
                    />
                  </>
                ) : (
                  <>
                    <p className="text-xs text-slate-600">
                      Paste a JSON array of questions below to upload multiple questions at once into{' '}
                      <strong>{selectedTestObj?.title}</strong>.
                    </p>
                    <textarea
                      rows={11}
                      value={bulkJsonText}
                      onChange={(e) => setBulkJsonText(e.target.value)}
                      className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg bg-slate-50"
                    />
                  </>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkModal(false)}
                    className="px-4 py-2 text-xs font-medium bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleBulkImport()}
                    className="px-5 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
                  >
                    {busy ? 'Importing...' : 'Import Questions'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: NOTES, BOOKS, PYQs */}
      {subTab === 'materials' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#1A2327] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#2E7D20]" />
                <span>Notes, Books &amp; Previous Papers ({materials.length})</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload your Google Drive PDF / E-Book links. Paid materials stay locked until payment is verified.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingMatId(null);
                setMatCustomExam(false);
                setMatForm({
                  ...EMPTY_MATERIAL_FORM,
                  examCategory: examOptions[0] || 'ICAR T-3 & T-4 Prelims',
                  orderIndex: materials.length + 1,
                });
                setShowMatForm(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Add Note / Book</span>
            </button>
          </div>

          <div className="p-3.5 rounded-lg bg-[#EEF7EC] border border-[#2E7D20]/25 text-xs text-slate-700">
            <strong className="text-[#1A2327]">Google Drive Tip:</strong> Before pasting any Drive PDF link, set its Drive sharing to{' '}
            <span className="font-semibold text-[#2E7D20]">"Anyone with the link → Viewer"</span>{' '}
            so unlocked students can view and download smoothly.
          </div>

          {showMatForm && (
            <form
              onSubmit={(e) => void handleSaveMaterial(e)}
              className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4 text-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#1A2327]">
                  {editingMatId ? 'Edit Study Material' : 'Add New Note / Book / PYQ'}
                </h3>
                <button type="button" onClick={() => setShowMatForm(false)}>
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Title (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={matForm.title}
                    onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                    placeholder="e.g. Complete Agronomy & Soil Science Capsule"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Title (Hindi)
                  </label>
                  <input
                    type="text"
                    value={matForm.titleHi}
                    onChange={(e) => setMatForm({ ...matForm, titleHi: e.target.value })}
                    placeholder="e.g. सस्य विज्ञान और मृदा विज्ञान नोट्स"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Material Type *
                  </label>
                  <select
                    value={matForm.materialType}
                    onChange={(e) =>
                      setMatForm({ ...matForm, materialType: e.target.value as MaterialType })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="NOTES">Study Notes</option>
                    <option value="BOOK">E-Book / PDF Book</option>
                    <option value="PYQ">Previous Year Paper</option>
                    <option value="SYLLABUS">Syllabus PDF</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Exam Category *
                  </label>
                  {!matCustomExam ? (
                    <select
                      value={matForm.examCategory}
                      onChange={(e) => {
                        if (e.target.value === '__CUSTOM__') {
                          setMatCustomExam(true);
                          setMatForm({ ...matForm, examCategory: '' });
                        } else {
                          setMatForm({ ...matForm, examCategory: e.target.value });
                        }
                      }}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      {examOptions.map((ex) => (
                        <option key={ex} value={ex}>
                          {ex}
                        </option>
                      ))}
                      <option value="__CUSTOM__">+ Type Custom Exam...</option>
                    </select>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={matForm.examCategory}
                        onChange={(e) => setMatForm({ ...matForm, examCategory: e.target.value })}
                        placeholder="e.g. IBPS AFO"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMatCustomExam(false);
                          setMatForm({
                            ...matForm,
                            examCategory: examOptions[0] || 'ICAR T-3 & T-4 Prelims',
                          });
                        }}
                        className="px-2.5 py-2 text-xs bg-slate-200 rounded-lg shrink-0"
                      >
                        List
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={matForm.subjectName}
                    onChange={(e) => setMatForm({ ...matForm, subjectName: e.target.value })}
                    placeholder="e.g. Agronomy, Horticulture, GK, English"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PDF / Google Drive Download Link *
                  </label>
                  <input
                    type="url"
                    required={!editingMatId}
                    value={matForm.resourceUrl}
                    onChange={(e) => setMatForm({ ...matForm, resourceUrl: e.target.value })}
                    placeholder="https://drive.google.com/file/d/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={matForm.description}
                    onChange={(e) => setMatForm({ ...matForm, description: e.target.value })}
                    placeholder="Chapter coverage, page count, medium (English/Hindi), etc."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:col-span-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Access Model
                    </label>
                    <select
                      value={matForm.accessType}
                      onChange={(e) =>
                        setMatForm({
                          ...matForm,
                          accessType: e.target.value as 'free' | 'paid',
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="free">Free Download</option>
                      <option value="paid">Paid (Locked)</option>
                    </select>
                  </div>
                  {matForm.accessType === 'paid' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Price (₹ INR)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={matForm.priceInr}
                        onChange={(e) =>
                          setMatForm({ ...matForm, priceInr: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={matForm.orderIndex}
                      onChange={(e) =>
                        setMatForm({ ...matForm, orderIndex: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={matForm.isPublished}
                    onChange={(e) => setMatForm({ ...matForm, isPublished: e.target.checked })}
                    className="h-4 w-4 accent-[#2E7D20]"
                  />
                  <span>Publish on Student Notes &amp; Books Library</span>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg"
                >
                  {busy ? 'Saving...' : editingMatId ? 'Update Material' : 'Publish Material'}
                </button>
              </div>
            </form>
          )}

          {materials.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No notes or books uploaded yet. Click "Add Note / Book" above to publish PDFs, Google Drive notes, E-Books, or Previous Year Papers.
            </p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4 font-semibold">Title &amp; Subject</th>
                    <th className="py-3 px-4 font-semibold">Type &amp; Exam</th>
                    <th className="py-3 px-4 font-semibold">Access / Fee</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {materials.map((mat) => (
                    <tr key={mat.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#1A2327]">{mat.title}</div>
                        <div className="text-xs text-slate-500">
                          {mat.subjectName} · Order #{mat.orderIndex}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        <div>{MATERIAL_TYPE_LABELS[mat.materialType]}</div>
                        <div className="text-slate-500">{mat.examCategory}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleMaterialAccess(mat)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded border ${
                            mat.accessType === 'free'
                              ? 'bg-[#EEF7EC] border-[#2E7D20]/30 text-[#2E7D20]'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          {mat.accessType === 'free' ? 'Free (Click to Paid)' : `Paid ₹${mat.priceInr}`}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {mat.isPublished ? (
                          <span className="text-[#2E7D20] font-semibold">Published</span>
                        ) : (
                          <span className="text-slate-500">Draft</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleEditMaterial(mat)}
                          className="p-1.5 text-slate-600 hover:text-[#1A2327]"
                          title="Edit Note / Book"
                        >
                          <Edit3 className="w-3.5 h-3.5 inline" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMaterial(mat.id)}
                          className="p-1.5 text-red-600 hover:text-red-800"
                          title="Delete Note / Book"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: GOVT & PRIVATE JOBS */}
      {subTab === 'jobs' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#1A2327] flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#2E7D20]" />
                <span>Government &amp; Private Job Updates ({jobs.length})</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Publish or edit State-wise Govt vacancies, ICAR JRF/SRF/YP, Walk-ins, Banking &amp; Private Agribusiness openings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingJobId(null);
                setEditingJobIsStarter(false);
                setJobForm(EMPTY_JOB_FORM);
                setShowJobForm(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Post New Job</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium w-fit">
            <button
              type="button"
              onClick={() => setJobSectorFilter('ALL')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                jobSectorFilter === 'ALL'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              All ({jobs.length})
            </button>
            <button
              type="button"
              onClick={() => setJobSectorFilter('GOVT')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                jobSectorFilter === 'GOVT'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              Govt ({jobs.filter((j) => j.jobType === 'GOVT').length})
            </button>
            <button
              type="button"
              onClick={() => setJobSectorFilter('PRIVATE')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                jobSectorFilter === 'PRIVATE'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              Private ({jobs.filter((j) => j.jobType === 'PRIVATE').length})
            </button>
          </div>

          {showJobForm && (
            <form
              onSubmit={(e) => void handleSaveJob(e)}
              className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4 text-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#1A2327]">
                  {editingJobId ? 'Edit Job Notice' : 'Add Government / Private Job Notice'}
                </h3>
                <button type="button" onClick={() => setShowJobForm(false)}>
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              {!editingJobId && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-600">Quick Templates:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setJobForm({
                        ...EMPTY_JOB_FORM,
                        jobType: 'GOVT',
                        jobCategory: 'STATE_DEPT',
                        state: 'Uttar Pradesh',
                        vacancies: '50+ Posts',
                        title: 'Agriculture Development Officer / Block Agri Officer',
                        organization: 'State Public Service Commission / Agri Dept',
                        location: 'Statewide Districts',
                        qualification: 'B.Sc. (Hons.) Agriculture',
                        salary: 'Pay Level-6 / ₹35,400 - ₹1,12,400',
                        description: 'Online application for permanent State Government Agriculture Officer post.',
                      })
                    }
                    className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:border-[#2E7D20] font-medium text-[#1A2327]"
                  >
                    + State Govt Officer
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setJobForm({
                        ...EMPTY_JOB_FORM,
                        jobType: 'GOVT',
                        jobCategory: 'FELLOWSHIP',
                        state: 'Delhi NCR',
                        vacancies: 'Walk-in Interview',
                        title: 'Young Professional (YP-I / YP-II) & JRF / SRF Walk-in',
                        organization: 'ICAR Institute / State Agricultural University',
                        location: 'New Delhi / Research Station',
                        qualification: 'B.Sc. Agriculture / M.Sc. Agronomy or Soil Science',
                        salary: '₹30,000 - ₹42,000 / month + HRA',
                        description: 'Walk-in interview / email application for ICAR research project position.',
                      })
                    }
                    className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:border-[#2E7D20] font-medium text-[#1A2327]"
                  >
                    + ICAR JRF / SRF / YP
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setJobForm({
                        ...EMPTY_JOB_FORM,
                        jobType: 'GOVT',
                        jobCategory: 'KVK_SAU',
                        state: 'Madhya Pradesh',
                        vacancies: 'District KVK',
                        title: 'KVK Subject Matter Specialist (SMS) & Farm Manager',
                        organization: 'Krishi Vigyan Kendra / State Agricultural University',
                        location: 'District KVK Campus',
                        qualification: 'M.Sc. Agriculture / B.Sc. Agriculture',
                        salary: 'Pay Level-10 / Level-6',
                        description: 'Offline/Online application for KVK SMS and Farm Manager positions.',
                      })
                    }
                    className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:border-[#2E7D20] font-medium text-[#1A2327]"
                  >
                    + KVK &amp; SAU
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setJobForm({
                        ...EMPTY_JOB_FORM,
                        jobType: 'PRIVATE',
                        jobCategory: 'PRIVATE_AGRITECH',
                        state: 'Maharashtra',
                        vacancies: 'Multiple Districts',
                        title: 'Territory Sales / Field Agriculture Officer',
                        organization: 'Private Seed / Fertilizer / Agritech Company',
                        location: 'Multiple Districts',
                        qualification: 'B.Sc. Agriculture / MBA Agri-Business',
                        salary: '₹3.6 LPA - ₹6.0 LPA + TA/DA',
                        description: 'Private sector agribusiness role covering farmer advisory, crop demos, and dealer network.',
                      })
                    }
                    className="px-2.5 py-1 rounded bg-white border border-sky-300 hover:border-sky-600 font-medium text-sky-900"
                  >
                    + Private Agribusiness
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Post / Vacancy Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={jobForm.title}
                    onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                    placeholder="e.g. Agriculture Field Officer (AFO) / Territory Manager"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department / Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={jobForm.organization}
                    onChange={(e) => setJobForm({ ...jobForm, organization: e.target.value })}
                    placeholder="e.g. ICAR-ASRB / IFFCO / Bayer CropScience"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Sector *
                  </label>
                  <select
                    value={jobForm.jobType}
                    onChange={(e) => {
                      const nextType = e.target.value as JobType;
                      const nextCats =
                        nextType === 'PRIVATE' ? PRIVATE_JOB_CATEGORIES : GOVT_JOB_CATEGORIES;
                      setJobForm({
                        ...jobForm,
                        jobType: nextType,
                        jobCategory: nextCats.includes(jobForm.jobCategory)
                          ? jobForm.jobCategory
                          : nextCats[0],
                      });
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="GOVT">Government Job (सरकारी नौकरी)</option>
                    <option value="PRIVATE">Private Sector Job (प्राइवेट नौकरी)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Category *
                  </label>
                  <select
                    value={jobForm.jobCategory}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, jobCategory: e.target.value as JobCategory })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {(jobForm.jobType === 'PRIVATE'
                      ? PRIVATE_JOB_CATEGORIES
                      : GOVT_JOB_CATEGORIES
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {JOB_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    State / Region *
                  </label>
                  <select
                    value={jobForm.state}
                    onChange={(e) => setJobForm({ ...jobForm, state: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {INDIAN_AGRI_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vacancy Count / Posts
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={jobForm.vacancies}
                    onChange={(e) => setJobForm({ ...jobForm, vacancies: e.target.value })}
                    placeholder="e.g. 120 Posts / Walk-in / Multiple"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City / Posting Location
                  </label>
                  <input
                    type="text"
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    placeholder="e.g. All India / Lucknow, UP"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Required Qualification
                  </label>
                  <input
                    type="text"
                    value={jobForm.qualification}
                    onChange={(e) => setJobForm({ ...jobForm, qualification: e.target.value })}
                    placeholder="e.g. B.Sc. Agriculture / M.Sc. Agronomy"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pay Scale / Salary
                  </label>
                  <input
                    type="text"
                    value={jobForm.salary}
                    onChange={(e) => setJobForm({ ...jobForm, salary: e.target.value })}
                    placeholder="e.g. Level-6 (₹35,400 - ₹1,12,400) / ₹4.5 LPA"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Last Date / Walk-in Date
                  </label>
                  <input
                    type="text"
                    value={jobForm.lastDate}
                    onChange={(e) => setJobForm({ ...jobForm, lastDate: e.target.value })}
                    placeholder="e.g. 25 Jan 2026"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Official Apply / Notification Link
                  </label>
                  <input
                    type="url"
                    value={jobForm.applyUrl}
                    onChange={(e) => setJobForm({ ...jobForm, applyUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Summary / Important Highlights
                  </label>
                  <textarea
                    rows={2}
                    value={jobForm.description}
                    onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                    placeholder="Vacancy count, age limit, exam pattern, or selection instructions"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={jobForm.isPublished}
                    onChange={(e) => setJobForm({ ...jobForm, isPublished: e.target.checked })}
                    className="h-4 w-4 accent-[#2E7D20]"
                  />
                  <span>Publish immediately on Jobs Portal</span>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg"
                >
                  {busy ? 'Saving...' : editingJobId ? 'Update Job' : 'Publish Job'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 px-4 font-semibold">Post &amp; Organization</th>
                  <th className="py-3 px-4 font-semibold">Sector, Category &amp; State</th>
                  <th className="py-3 px-4 font-semibold">Last Date</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {jobs
                  .filter((j) => jobSectorFilter === 'ALL' || j.jobType === jobSectorFilter)
                  .map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 max-w-sm">
                        <div className="font-semibold text-[#1A2327] line-clamp-1">
                          {job.title}
                        </div>
                        <div className="text-xs text-slate-500">{job.organization}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        <div className="font-semibold">
                          <span className={job.jobType === 'GOVT' ? 'text-[#2E7D20]' : 'text-sky-700'}>
                            {job.jobType === 'GOVT' ? 'Government' : 'Private'}
                          </span>
                          {' · '}
                          <span>{job.state || 'All India'}</span>
                        </div>
                        <div className="text-slate-500">
                          {JOB_CATEGORY_LABELS[job.jobCategory]}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-700 whitespace-nowrap">
                        {job.lastDate || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {job.source === 'starter' ? (
                          <span className="text-slate-500">Starter Board</span>
                        ) : job.isPublished ? (
                          <span className="text-[#2E7D20] font-semibold">Published</span>
                        ) : (
                          <span className="text-slate-500">Draft</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingJobId(job.id);
                            setEditingJobIsStarter(job.source === 'starter');
                            setJobForm({
                              id: job.id,
                              title: job.title,
                              organization: job.organization,
                              jobType: job.jobType,
                              jobCategory: job.jobCategory,
                              state: job.state || 'All India / Central',
                              vacancies: job.vacancies || '',
                              location: job.location,
                              qualification: job.qualification,
                              salary: job.salary,
                              lastDate: job.lastDate,
                              description: job.description,
                              applyUrl: job.applyUrl,
                              isPublished: job.isPublished,
                            });
                            setShowJobForm(true);
                          }}
                          className="p-1.5 text-slate-600 hover:text-[#1A2327]"
                          title="Edit Job"
                        >
                          <Edit3 className="w-3.5 h-3.5 inline" />
                        </button>
                        {job.source !== 'starter' && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteJob(job.id)}
                            className="p-1.5 text-red-600 hover:text-red-800"
                            title="Delete Job"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4A: VACANCY BLOGS & EXAM GUIDES */}
      {subTab === 'blogs' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#1A2327] flex items-center gap-2">
                <Newspaper className="w-5 h-5 text-[#2E7D20]" />
                <span>Vacancy Blogs &amp; Exam Guides ({blogs.length})</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Publish detailed vacancy articles covering Exam Level, Eligibility, Syllabus Breakdown, and Google Drive / Official Notice PDFs inside the Jobs section.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingBlogId(null);
                setEditingBlogIsStarter(false);
                setBlogForm({
                  ...EMPTY_BLOG_FORM,
                  examTag: examOptions[0] || 'ICAR T-3 & T-4',
                });
                setShowBlogForm(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Write Vacancy Blog</span>
            </button>
          </div>

          {showBlogForm && (
            <form
              onSubmit={(e) => void handleSaveBlog(e)}
              className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4 text-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#1A2327]">
                  {editingBlogId ? 'Edit Vacancy Blog / Guide' : 'Publish New Vacancy Blog & Syllabus Guide'}
                </h3>
                <button type="button" onClick={() => setShowBlogForm(false)}>
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Blog Headline (English) *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={180}
                    value={blogForm.title}
                    onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                    placeholder="e.g. IBPS SO AFO 2026 Vacancy: Eligibility, Syllabus & Cut-off"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Blog Headline (Hindi - Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={180}
                    value={blogForm.titleHi}
                    onChange={(e) => setBlogForm({ ...blogForm, titleHi: e.target.value })}
                    placeholder="e.g. IBPS AFO भर्ती: योग्यता, सिलेबस और परीक्षा पैटर्न"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Blog Category *
                  </label>
                  <select
                    value={blogForm.category}
                    onChange={(e) =>
                      setBlogForm({ ...blogForm, category: e.target.value as BlogCategory })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {(Object.keys(BLOG_CATEGORY_LABELS) as BlogCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {BLOG_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Exam Name / Tag
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={blogForm.examTag}
                    onChange={(e) => setBlogForm({ ...blogForm, examTag: e.target.value })}
                    placeholder="e.g. ICAR T-3 & T-4 / IBPS AFO / State ADO"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Exam Level &amp; Stages
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={blogForm.level}
                    onChange={(e) => setBlogForm({ ...blogForm, level: e.target.value })}
                    placeholder="e.g. National Level · Prelims + Mains CBT"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Publish Date / Label
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={blogForm.publishDate}
                    onChange={(e) => setBlogForm({ ...blogForm, publishDate: e.target.value })}
                    placeholder="e.g. Latest / Jan 2026"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Eligibility &amp; Age Limit Summary
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={blogForm.eligibility}
                    onChange={(e) => setBlogForm({ ...blogForm, eligibility: e.target.value })}
                    placeholder="e.g. 4-Year B.Sc. Agriculture / Allied Degree · Age 20-30 Years"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Syllabus &amp; Exam Pattern Highlights
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={blogForm.syllabusSummary}
                    onChange={(e) =>
                      setBlogForm({ ...blogForm, syllabusSummary: e.target.value })
                    }
                    placeholder="e.g. Prelims: 150 Qs (Reasoning, English, Quant). Mains: 60 Professional Agri Qs..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Vacancy Blog Article / Strategy * (min 10 chars)
                  </label>
                  <textarea
                    rows={6}
                    required
                    minLength={10}
                    maxLength={5000}
                    value={blogForm.content}
                    onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                    placeholder="Write full details about important dates, post breakdown, preparation tips, and cut-off..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Official Notification / Google Drive Syllabus PDF Link (Optional)
                  </label>
                  <input
                    type="url"
                    maxLength={500}
                    value={blogForm.resourceUrl}
                    onChange={(e) => setBlogForm({ ...blogForm, resourceUrl: e.target.value })}
                    placeholder="https://drive.google.com/file/d/... or official PDF URL"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={blogForm.isPublished}
                    onChange={(e) => setBlogForm({ ...blogForm, isPublished: e.target.checked })}
                    className="h-4 w-4 accent-[#2E7D20]"
                  />
                  <span>Publish on Jobs &amp; Blogs Portal</span>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg"
                >
                  {busy ? 'Saving...' : editingBlogId ? 'Update Blog' : 'Publish Blog'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 px-4 font-semibold">Blog Title &amp; Exam</th>
                  <th className="py-3 px-4 font-semibold">Category &amp; Level</th>
                  <th className="py-3 px-4 font-semibold">Status / Source</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {blogs.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-semibold text-[#1A2327] line-clamp-1">{post.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {post.examTag || 'All Agri'} · {post.publishDate}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      <div className="font-semibold">{BLOG_CATEGORY_LABELS[post.category]}</div>
                      <div className="text-slate-500">{post.level || 'Exam Guide'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {post.source === 'starter' ? (
                        <span className="text-slate-500">Starter Guide</span>
                      ) : post.isPublished ? (
                        <span className="text-[#2E7D20] font-semibold">Published</span>
                      ) : (
                        <span className="text-slate-500">Draft</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBlogId(post.id);
                          setEditingBlogIsStarter(post.source === 'starter');
                          setBlogForm({
                            id: post.id,
                            title: post.title,
                            titleHi: post.titleHi,
                            category: post.category,
                            examTag: post.examTag,
                            level: post.level,
                            eligibility: post.eligibility,
                            syllabusSummary: post.syllabusSummary,
                            content: post.content,
                            resourceUrl: post.resourceUrl,
                            publishDate: post.publishDate,
                            isPublished: post.isPublished,
                          });
                          setShowBlogForm(true);
                        }}
                        className="p-1.5 text-slate-600 hover:text-[#1A2327]"
                        title="Edit Blog"
                      >
                        <Edit3 className="w-3.5 h-3.5 inline" />
                      </button>
                      {post.source !== 'starter' && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteBlog(post.id)}
                          className="p-1.5 text-red-600 hover:text-red-800"
                          title="Delete Blog"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4B: DAILY AGRI QUIZ & GOVT SCHEMES / CURRENT AFFAIRS */}
      {subTab === 'daily_quiz' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#1A2327] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#2E7D20]" />
                <span>Daily Agri Quiz &amp; Govt Schemes ({dailyItems.length})</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Publish quick daily practice MCQs and Agriculture Current Affairs / Scheme capsules for students.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingDailyId(null);
                setEditingDailyIsStarter(false);
                setDailyForm(EMPTY_DAILY_FORM);
                setShowDailyForm(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Add Daily Quiz / Scheme</span>
            </button>
          </div>

          {showDailyForm && (
            <form
              onSubmit={(e) => void handleSaveDailyItem(e)}
              className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4 text-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#1A2327]">
                  {editingDailyId ? 'Edit Daily Quiz / Scheme' : 'Publish Daily Quiz or Scheme Capsule'}
                </h3>
                <button type="button" onClick={() => setShowDailyForm(false)}>
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Item Type *
                  </label>
                  <select
                    value={dailyForm.itemType}
                    onChange={(e) =>
                      setDailyForm({ ...dailyForm, itemType: e.target.value as DailyItemType })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="QUIZ">Daily Quiz MCQ</option>
                    <option value="CURRENT_AFFAIRS">Govt Scheme / Agri Current Affairs</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject / Category *
                  </label>
                  <input
                    type="text"
                    required
                    value={dailyForm.subject}
                    onChange={(e) => setDailyForm({ ...dailyForm, subject: e.target.value })}
                    placeholder="e.g. Agronomy, Govt Scheme, MSP Update"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date / Label
                  </label>
                  <input
                    type="text"
                    value={dailyForm.publishDate}
                    onChange={(e) => setDailyForm({ ...dailyForm, publishDate: e.target.value })}
                    placeholder="e.g. Today / Current Update"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {dailyForm.itemType === 'QUIZ' ? 'Question (English) *' : 'Headline (English) *'}
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={dailyForm.titleEn}
                    onChange={(e) => setDailyForm({ ...dailyForm, titleEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {dailyForm.itemType === 'QUIZ' ? 'Question (Hindi)' : 'Headline (Hindi)'}
                  </label>
                  <textarea
                    rows={2}
                    value={dailyForm.titleHi}
                    onChange={(e) => setDailyForm({ ...dailyForm, titleHi: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              {dailyForm.itemType === 'QUIZ' && (
                <div className="space-y-3 p-4 rounded-lg bg-white border border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {([0, 1, 2, 3] as const).map((idx) => {
                      const enKey = `optEn${idx}` as 'optEn0' | 'optEn1' | 'optEn2' | 'optEn3';
                      const hiKey = `optHi${idx}` as 'optHi0' | 'optHi1' | 'optHi2' | 'optHi3';
                      const letter = ['A', 'B', 'C', 'D'][idx];
                      return (
                        <div key={idx} className="space-y-1.5">
                          <input
                            type="text"
                            required
                            value={dailyForm[enKey]}
                            onChange={(e) => setDailyForm({ ...dailyForm, [enKey]: e.target.value })}
                            placeholder={`Option ${letter} (English) *`}
                            className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={dailyForm[hiKey]}
                            onChange={(e) => setDailyForm({ ...dailyForm, [hiKey]: e.target.value })}
                            placeholder={`Option ${letter} (Hindi - optional)`}
                            className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="max-w-xs">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Correct Option *
                    </label>
                    <select
                      value={dailyForm.correctIndex}
                      onChange={(e) =>
                        setDailyForm({
                          ...dailyForm,
                          correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3,
                        })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {dailyForm.itemType === 'QUIZ' ? 'Explanation (English)' : 'Scheme Summary (English)'}
                  </label>
                  <textarea
                    rows={2}
                    value={dailyForm.summaryEn}
                    onChange={(e) => setDailyForm({ ...dailyForm, summaryEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {dailyForm.itemType === 'QUIZ' ? 'Explanation (Hindi)' : 'Scheme Summary (Hindi)'}
                  </label>
                  <textarea
                    rows={2}
                    value={dailyForm.summaryHi}
                    onChange={(e) => setDailyForm({ ...dailyForm, summaryHi: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={dailyForm.isPublished}
                    onChange={(e) => setDailyForm({ ...dailyForm, isPublished: e.target.checked })}
                    className="h-4 w-4 accent-[#2E7D20]"
                  />
                  <span>Publish immediately</span>
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg"
                >
                  {busy ? 'Saving...' : editingDailyId ? 'Update Item' : 'Publish Item'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 px-4 font-semibold">Headline / Question</th>
                  <th className="py-3 px-4 font-semibold">Type &amp; Subject</th>
                  <th className="py-3 px-4 font-semibold">Source</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {dailyItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-semibold text-[#1A2327] line-clamp-2">{item.titleEn}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{item.publishDate}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      <div className="font-semibold">
                        {item.itemType === 'QUIZ' ? 'Daily Quiz MCQ' : 'Govt Scheme / CA'}
                      </div>
                      <div className="text-slate-500">{item.subject}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {item.source === 'cloud' ? (
                        <span className="text-[#2E7D20] font-semibold">Cloud</span>
                      ) : (
                        <span className="text-slate-500">Starter</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDailyId(item.id);
                          setEditingDailyIsStarter(item.source === 'starter');
                          setDailyForm({
                            id: item.id,
                            itemType: item.itemType,
                            subject: item.subject,
                            titleEn: item.titleEn,
                            titleHi: item.titleHi,
                            summaryEn: item.summaryEn,
                            summaryHi: item.summaryHi,
                            optEn0: item.optionsEn[0] || '',
                            optEn1: item.optionsEn[1] || '',
                            optEn2: item.optionsEn[2] || '',
                            optEn3: item.optionsEn[3] || '',
                            optHi0: item.optionsHi[0] || '',
                            optHi1: item.optionsHi[1] || '',
                            optHi2: item.optionsHi[2] || '',
                            optHi3: item.optionsHi[3] || '',
                            correctIndex: item.correctIndex,
                            publishDate: item.publishDate,
                            isPublished: item.isPublished,
                          });
                          setShowDailyForm(true);
                        }}
                        className="p-1.5 text-slate-600 hover:text-[#1A2327]"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5 inline" />
                      </button>
                      {item.source === 'cloud' && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteDailyItem(item.id)}
                          className="p-1.5 text-red-600 hover:text-red-800"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4C: STUDENT QUESTION REPORTS */}
      {subTab === 'reports' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#1A2327] flex items-center gap-2">
              <Flag className="w-5 h-5 text-[#2E7D20]" />
              <span>Student Question Issue Reports ({reports.length})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review answer-key or translation corrections flagged by students during solution review.
            </p>
          </div>

          {loadingReports ? (
            <p className="text-sm text-slate-500 py-4">Loading reports...</p>
          ) : reports.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No question error reports submitted yet.
            </p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4 font-semibold">Test &amp; Question</th>
                    <th className="py-3 px-4 font-semibold">Reported Issue</th>
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reports.map((rep) => (
                    <tr key={rep.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="text-xs font-semibold text-[#1A2327]">{rep.testTitle}</div>
                        <div className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                          {rep.questionText}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 max-w-sm">
                        {rep.issueNote}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{rep.reporterName}</td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        {rep.status === 'resolved' ? (
                          <span className="text-[#2E7D20]">Resolved</span>
                        ) : (
                          <span className="text-amber-700">Open</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {rep.status === 'open' ? (
                          <button
                            type="button"
                            onClick={() => void handleReportStatus(rep.id, 'resolved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#EEF7EC] text-[#2E7D20] rounded hover:bg-[#2E7D20] hover:text-white transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" /> Mark Resolved
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleReportStatus(rep.id, 'open')}
                            className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded hover:bg-slate-200"
                          >
                            Reopen
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 5: PORTAL, EXAMS, PAYMENTS & SOCIAL LINKS */}
      {subTab === 'payments_social' && (
        <form
          onSubmit={(e) => void handleSaveConfig(e)}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 text-sm"
        >
          {/* Portal Content & Exam Categories */}
          <div>
            <h2 className="text-lg font-bold text-[#1A2327]">
              Portal Branding, Hero Text &amp; Exam Categories
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Customize your coaching institute’s headline, tagline, and the list of exams offered on Agri Lakshya.
            </p>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Coaching Institute Name *
                </label>
                <input
                  type="text"
                  required
                  value={configForm.instituteName}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, instituteName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  value={configForm.tagline}
                  onChange={(e) => setConfigForm({ ...configForm, tagline: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Main Hero Headline *
                </label>
                <input
                  type="text"
                  required
                  value={configForm.heroTitle}
                  onChange={(e) => setConfigForm({ ...configForm, heroTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hero Subtitle Description
                </label>
                <textarea
                  rows={2}
                  value={configForm.heroSubtitle}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, heroSubtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="md:col-span-2 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                <label className="block text-xs font-semibold text-slate-800">
                  Active Exam Categories ({configForm.examCategories.length})
                </label>
                <div className="flex flex-wrap gap-2">
                  {configForm.examCategories.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-slate-300 text-xs font-semibold text-[#1A2327]"
                    >
                      <span>{cat}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveExamCategory(cat)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newExamCatInput}
                    onChange={(e) => setNewExamCatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddExamCategory();
                      }
                    }}
                    placeholder="Add exam name (e.g. UPCATET, CUET Agriculture, NABARD)"
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddExamCategory}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] rounded-lg whitespace-nowrap"
                  >
                    + Add Exam
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-bold text-[#1A2327] flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#2E7D20]" />
              <span>Payment System Configuration (For Paid Tests &amp; Books)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Enable this whenever you want to launch Paid Mock Tests or Paid Notes/Books and accept student payments via UPI or Payment Link.
            </p>

            <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.requireLoginForTests}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, requireLoginForTests: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#2E7D20]"
                />
                <span className="font-semibold text-[#1A2327]">
                  Require Student Google Sign-In Before Starting Mock Tests (Enables Live Rank Tracking)
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.paymentsEnabled}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, paymentsEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#2E7D20]"
                />
                <span className="font-semibold text-[#1A2327]">
                  Enable Online Payment &amp; Paid Unlock Flow
                </span>
              </label>

              <div className="p-4 rounded-lg bg-[#EEF7EC] border border-[#2E7D20]/25 text-xs text-slate-700 space-y-1.5">
                <p className="font-bold text-[#1A2327]">
                  How to Set Up Razorpay &amp; Sell Paid Mock Tests / PDFs:
                </p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>
                    Sign in to <strong>dashboard.razorpay.com</strong> → go to{' '}
                    <strong>Payment Links</strong> or <strong>Payment Pages</strong> → create a link (or fixed fee pack page) and copy the <code>https://rzp.io/...</code> URL.
                  </li>
                  <li>
                    Paste that Razorpay link and your Coaching UPI ID (PhonePe / GPay / Paytm) below, keep <strong>Enable Online Payment</strong> ticked, and click Save.
                  </li>
                  <li>
                    Go to <strong>Mock Tests</strong> or <strong>Notes &amp; Books</strong> tab → set any item to <strong>Paid</strong> and enter its price (₹).
                  </li>
                  <li>
                    Students click <strong>Unlock ₹...</strong> → pay via Razorpay / UPI App → enter their Razorpay Payment ID or 12-digit UTR → you approve it once under <strong>Paid Approvals</strong>.
                  </li>
                </ol>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UPI ID (PhonePe / GPay / Paytm)
                  </label>
                  <input
                    type="text"
                    value={configForm.upiId}
                    onChange={(e) => setConfigForm({ ...configForm, upiId: e.target.value })}
                    placeholder="e.g. agrilakshya@ybl"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UPI Payee / Coaching Name
                  </label>
                  <input
                    type="text"
                    value={configForm.upiPayeeName}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, upiPayeeName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Razorpay Payment Link / Page URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={configForm.razorpayLink}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, razorpayLink: e.target.value })
                    }
                    placeholder="https://rzp.io/l/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Instructions for Students
                  </label>
                  <input
                    type="text"
                    value={configForm.paymentInstructions}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, paymentInstructions: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-bold text-[#1A2327]">
              Agri Lakshya Social Media Accounts &amp; Notice Banner
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Update your coaching institute’s official social handles shown in the portal footer and hero bar.
            </p>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  YouTube Channel Link
                </label>
                <input
                  type="text"
                  value={configForm.youtubeUrl}
                  onChange={(e) => setConfigForm({ ...configForm, youtubeUrl: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telegram Channel / Group Link
                </label>
                <input
                  type="text"
                  value={configForm.telegramUrl}
                  onChange={(e) => setConfigForm({ ...configForm, telegramUrl: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp Channel / Community Link
                </label>
                <input
                  type="text"
                  value={configForm.whatsappUrl}
                  onChange={(e) => setConfigForm({ ...configForm, whatsappUrl: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Instagram Page Link
                </label>
                <input
                  type="text"
                  value={configForm.instagramUrl}
                  onChange={(e) => setConfigForm({ ...configForm, instagramUrl: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Facebook Page Link
                </label>
                <input
                  type="text"
                  value={configForm.facebookUrl}
                  onChange={(e) => setConfigForm({ ...configForm, facebookUrl: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Coaching Helpline Email
                </label>
                <input
                  type="email"
                  value={configForm.contactEmail}
                  onChange={(e) => setConfigForm({ ...configForm, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Portal Announcement Notice
                </label>
                <input
                  type="text"
                  value={configForm.announcementText}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, announcementText: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
            >
              <Save className="w-4 h-4" />
              <span>{busy ? 'Saving All Settings...' : 'Save Portal & Payment Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 5: ENROLLMENTS */}
      {subTab === 'enrollments' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#1A2327]">
                Paid Tests &amp; Books Payment Verifications ({filteredEnrollmentsList.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify Razorpay Payment IDs or UPI UTR numbers submitted by students to unlock paid tests and PDFs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
                {(['ALL', 'pending', 'approved', 'rejected'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEnrollmentFilter(st)}
                    className={`px-3 py-1 rounded capitalize transition-colors ${
                      enrollmentFilter === st
                        ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-[#1A2327]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <a
                href="https://console.firebase.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#1A2327]"
              >
                <span>Firebase Console</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
          {loadingEnrollments ? (
            <p className="text-sm text-slate-500">Loading payment requests...</p>
          ) : filteredEnrollmentsList.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No payment verification requests under this filter yet. When students buy Paid Tests or Notes &amp; Books using UPI/Razorpay, their UTR / Payment IDs appear here.
            </p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Item (Test / Book)</th>
                    <th className="py-3 px-4 font-semibold">Fee / Razorpay or UTR ID</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredEnrollmentsList.map((enr) => (
                    <tr key={enr.id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1A2327]">{enr.userName}</div>
                        <div className="text-xs text-slate-500">{enr.userEmail}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{enr.testTitle}</td>
                      <td className="py-3 px-4 font-mono text-xs">
                        ₹{enr.amountInr} · Ref: {enr.utrReference}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold capitalize">
                        <span
                          className={
                            enr.status === 'approved'
                              ? 'text-[#2E7D20]'
                              : enr.status === 'rejected'
                              ? 'text-red-600'
                              : 'text-amber-700'
                          }
                        >
                          {enr.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => void handleEnrollmentAction(enr.id, 'approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#EEF7EC] text-[#2E7D20] rounded hover:bg-[#2E7D20] hover:text-white transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleEnrollmentAction(enr.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-red-50 text-red-700 rounded hover:bg-red-600 hover:text-white transition-colors"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

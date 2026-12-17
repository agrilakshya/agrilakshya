import {
  Check,
  CheckCircle2,
  CloudUpload,
  CreditCard,
  Edit3,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  bulkSaveQuestions,
  deleteMockTestFromCloud,
  deleteTestQuestion,
  fetchAllEnrollmentsAdmin,
  fetchTestQuestions,
  sanitizeId,
  saveMockTestMetadata,
  savePortalConfig,
  saveTestQuestion,
  syncStarterTestToCloud,
  updateEnrollmentStatusAdmin,
} from '../services/portalService';
import {
  ADMIN_EMAIL,
  MockTest,
  PortalConfig,
  SUBJECT_LABELS,
  SubjectCode,
  TestEnrollment,
  TestQuestion,
} from '../types';

interface AdminPanelProps {
  user: { uid: string; email: string; displayName: string } | null;
  isAdmin: boolean;
  tests: MockTest[];
  config: PortalConfig;
  onLogin: () => Promise<void>;
  onRefreshData: () => Promise<void>;
}

type AdminSubTab = 'tests' | 'questions' | 'payments_social' | 'enrollments';

const EMPTY_TEST_FORM = {
  id: '',
  title: '',
  titleHi: '',
  subtitle: '',
  testFormat: 'FULL_LENGTH' as MockTest['testFormat'],
  subjectFilter: 'ALL' as MockTest['subjectFilter'],
  durationMinutes: 60,
  totalQuestions: 100,
  marksPerQuestion: 1,
  negativeMarking: 0.25,
  accessType: 'free' as MockTest['accessType'],
  priceInr: 49,
  isPublished: true,
  orderIndex: 10,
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

export function AdminPanel({
  user,
  isAdmin,
  tests,
  config,
  onLogin,
  onRefreshData,
}: AdminPanelProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('tests');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Test Form State
  const [showTestForm, setShowTestForm] = useState(false);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [testForm, setTestForm] = useState(EMPTY_TEST_FORM);

  // Questions Manager State
  const [selectedTestId, setSelectedTestId] = useState<string>('');
  const [testQuestions, setTestQuestions] = useState<TestQuestion[]>([]);
  const [loadingQs, setLoadingQs] = useState(false);
  const [showQForm, setShowQForm] = useState(false);
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [qForm, setQForm] = useState(EMPTY_QUESTION_FORM);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkJsonText, setBulkJsonText] = useState(BULK_JSON_TEMPLATE);

  // Config Form State
  const [configForm, setConfigForm] = useState<PortalConfig>(config);

  // Enrollments State
  const [enrollments, setEnrollments] = useState<TestEnrollment[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);

  useEffect(() => {
    setConfigForm(config);
  }, [config]);

  useEffect(() => {
    if (!selectedTestId && tests.length > 0) {
      const cloudFirst = tests.find((t) => t.source === 'cloud') || tests[0];
      setSelectedTestId(cloudFirst.id);
    }
  }, [tests, selectedTestId]);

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
    if (isAdmin && subTab === 'enrollments') {
      setLoadingEnrollments(true);
      void fetchAllEnrollmentsAdmin()
        .then(setEnrollments)
        .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Error loading enrollments'))
        .finally(() => setLoadingEnrollments(false));
    }
  }, [isAdmin, subTab]);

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
            Sign in with your authorized coaching Google account to add new ICAR T-3/T-4 mock tests, import questions, toggle Free/Paid tests, configure UPI/Payment links, and update social media accounts.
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
            Signed in as <span className="font-mono text-xs">{user.email}</span>. Only the authorized coaching administrator ({ADMIN_EMAIL}) can access the test builder and payment settings.
          </p>
        </div>
      </div>
    );
  }

  const starterNotSynced = tests.filter((t) => t.source === 'starter');
  const selectedTestObj = tests.find((t) => t.id === selectedTestId);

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

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg('');
    try {
      const id = editingTestId || sanitizeId(testForm.title);
      await saveMockTestMetadata(
        {
          id,
          title: testForm.title.trim(),
          titleHi: testForm.titleHi.trim(),
          subtitle: testForm.subtitle.trim(),
          examTarget: 'T3_T4_PRELIMS',
          testFormat: testForm.testFormat,
          subjectFilter: testForm.subjectFilter,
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
      setShowTestForm(false);
      setEditingTestId(null);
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
    setBusy(true);
    try {
      const newQ: TestQuestion = {
        id: editingQId || `q-${Date.now()}`,
        index: Number(qForm.index),
        subject: qForm.subject,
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
      const parsed = JSON.parse(bulkJsonText);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('JSON must be a non-empty array of question objects.');
      }
      const startIndex = testQuestions.length + 1;
      const mapped: TestQuestion[] = parsed.map((item, i) => ({
        id: `q-bulk-${Date.now()}-${i}`,
        index: Number(item.index || startIndex + i),
        subject: (['GK', 'ENGLISH', 'QUANT', 'AGRICULTURE'].includes(item.subject)
          ? item.subject
          : 'GK') as SubjectCode,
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
      await bulkSaveQuestions(selectedTestObj.id, mapped);
      setShowBulkModal(false);
      await loadQuestionsForSelected(selectedTestObj.id);
      notify(`${mapped.length} questions imported successfully!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid JSON format.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg('');
    try {
      await savePortalConfig(configForm, user.uid);
      await onRefreshData();
      notify('Payment & Coaching Social Media settings saved!');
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
            Add mock tests, upload bilingual questions, manage Free vs Paid pricing, and configure payment &amp; social links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
          {(
            [
              { id: 'tests', label: 'Mock Tests' },
              { id: 'questions', label: 'Questions Bank' },
              { id: 'payments_social', label: 'Payments & Social Links' },
              { id: 'enrollments', label: 'Paid Approvals' },
            ] as { id: AdminSubTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 rounded-md transition-colors whitespace-nowrap ${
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
              Syncing lets you edit these starter tests, modify questions, or switch any of them between Free and Paid anytime.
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
            <h2 className="text-lg font-bold text-[#1A2327]">All Mock Tests ({tests.length})</h2>
            <button
              type="button"
              onClick={() => {
                setEditingTestId(null);
                setTestForm({ ...EMPTY_TEST_FORM, orderIndex: tests.length + 1 });
                setShowTestForm(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Mock Test</span>
            </button>
          </div>

          {showTestForm && (
            <form
              onSubmit={(e) => void handleSaveTest(e)}
              className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1A2327]">
                  {editingTestId ? 'Edit Mock Test' : 'New ICAR T-3 / T-4 Mock Test'}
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
                    placeholder="e.g. ICAR T-3/T-4 Full Mock Test - 02"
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
                    placeholder="e.g. ICAR प्रारंभिक परीक्षा मॉक टेस्ट - 02"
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

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Format
                  </label>
                  <select
                    value={testForm.testFormat}
                    onChange={(e) =>
                      setTestForm({
                        ...testForm,
                        testFormat: e.target.value as MockTest['testFormat'],
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="FULL_LENGTH">Full-Length Prelims (4 Subjects)</option>
                    <option value="SECTIONAL">Sectional / Subject-Wise</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Scope
                  </label>
                  <select
                    value={testForm.subjectFilter}
                    onChange={(e) =>
                      setTestForm({
                        ...testForm,
                        subjectFilter: e.target.value as MockTest['subjectFilter'],
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="ALL">All 4 Subjects</option>
                    <option value="GK">General Knowledge</option>
                    <option value="ENGLISH">General English</option>
                    <option value="QUANT">Quantitative Aptitude</option>
                    <option value="AGRICULTURE">General Agriculture</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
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
                      Neg. Mark
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min={0}
                      max={2}
                      value={testForm.negativeMarking}
                      onChange={(e) =>
                        setTestForm({ ...testForm, negativeMarking: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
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
                  <th className="py-3 px-4 font-semibold">Mock Test Title</th>
                  <th className="py-3 px-4 font-semibold">Pattern</th>
                  <th className="py-3 px-4 font-semibold">Access / Fee</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {tests.map((test) => (
                  <tr key={test.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#1A2327]">{test.title}</div>
                      <div className="text-xs text-slate-500">
                        {test.source === 'starter' ? 'Starter (Local)' : 'Cloud Synced'} · Order #{test.orderIndex}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700">
                      {test.totalQuestions} Qs · {test.durationMinutes}m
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
                      {test.isPublished ? (
                        <span className="text-[#2E7D20] font-semibold">Published</span>
                      ) : (
                        <span className="text-slate-500">Draft</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTestId(test.id);
                          setSubTab('questions');
                        }}
                        className="text-xs font-semibold text-[#2E7D20] hover:underline"
                      >
                        Questions
                      </button>
                      {test.source === 'cloud' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTestId(test.id);
                              setTestForm({
                                id: test.id,
                                title: test.title,
                                titleHi: test.titleHi,
                                subtitle: test.subtitle,
                                testFormat: test.testFormat,
                                subjectFilter: test.subjectFilter,
                                durationMinutes: test.durationMinutes,
                                totalQuestions: test.totalQuestions,
                                marksPerQuestion: test.marksPerQuestion,
                                negativeMarking: test.negativeMarking,
                                accessType: test.accessType,
                                priceInr: test.priceInr || 49,
                                isPublished: test.isPublished,
                                orderIndex: test.orderIndex,
                              });
                              setShowTestForm(true);
                            }}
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
                <span>Bulk Import JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingQId(null);
                  setQForm({ ...EMPTY_QUESTION_FORM, index: testQuestions.length + 1 });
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
                  <label className="block text-xs font-semibold mb-1">Subject</label>
                  <select
                    value={qForm.subject}
                    onChange={(e) =>
                      setQForm({ ...qForm, subject: e.target.value as SubjectCode })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="GK">General Knowledge</option>
                    <option value="ENGLISH">General English</option>
                    <option value="QUANT">Quantitative Aptitude</option>
                    <option value="AGRICULTURE">General Agriculture</option>
                  </select>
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
                        #{q.index} · {SUBJECT_LABELS[q.subject]?.en} · Answer:{' '}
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

          {/* Bulk JSON Import Modal */}
          {showBulkModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
              <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#1A2327]">
                    Bulk Import Questions (JSON Format)
                  </h3>
                  <button type="button" onClick={() => setShowBulkModal(false)}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-600">
                  Paste a JSON array of questions below to upload multiple questions at once into{' '}
                  <strong>{selectedTestObj?.title}</strong>.
                </p>
                <textarea
                  rows={12}
                  value={bulkJsonText}
                  onChange={(e) => setBulkJsonText(e.target.value)}
                  className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg bg-slate-50"
                />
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

      {/* TAB 3: PAYMENTS & SOCIAL LINKS */}
      {subTab === 'payments_social' && (
        <form
          onSubmit={(e) => void handleSaveConfig(e)}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 text-sm"
        >
          <div>
            <h2 className="text-lg font-bold text-[#1A2327] flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#2E7D20]" />
              <span>Payment System Configuration (For Paid Tests)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Enable this whenever you want to launch Paid Mock Tests and accept student payments via UPI or Payment Link.
            </p>

            <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-4">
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
                  Enable Online Payment &amp; Paid Test Unlock Flow
                </span>
              </label>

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
                    Razorpay / Payment Gateway Page Link (Optional)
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
              <span>{busy ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: ENROLLMENTS */}
      {subTab === 'enrollments' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#1A2327]">
            Paid Test Payment Verifications
          </h2>
          {loadingEnrollments ? (
            <p className="text-sm text-slate-500">Loading payment requests...</p>
          ) : enrollments.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No paid test unlock requests yet. When you mark a test as Paid and enable UPI payments, student UTR submissions will appear here for approval.
            </p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Mock Test</th>
                    <th className="py-3 px-4 font-semibold">Amount / UTR</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {enrollments.map((enr) => (
                    <tr key={enr.id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1A2327]">{enr.userName}</div>
                        <div className="text-xs text-slate-500">{enr.userEmail}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{enr.testTitle}</td>
                      <td className="py-3 px-4 font-mono text-xs">
                        ₹{enr.amountInr} · UTR: {enr.utrReference}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold capitalize">
                        {enr.status}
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

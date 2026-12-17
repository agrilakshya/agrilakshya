import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { STARTER_BLOGS } from '../data/starterBlogs';
import { STARTER_DAILY_UPDATES } from '../data/questionsExtraExams';
import { STARTER_JOBS } from '../data/starterJobs';
import { getStarterQuestionsForTest, STARTER_TESTS } from '../data/starterTests';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BlogCategory,
  BlogPost,
  BookmarkedQuestion,
  DailyQuizItem,
  DEFAULT_PORTAL_CONFIG,
  ExamStage,
  JobCategory,
  JobPosting,
  MockTest,
  PortalConfig,
  QuestionReport,
  StudyMaterial,
  TestAttemptResult,
  TestEnrollment,
  TestQuestion,
  TestRankEntry,
} from '../types';

const LOCAL_ATTEMPTS_KEY = 'agri_lakshya_local_attempts_v1';
const LOCAL_BOOKMARKS_KEY = 'agri_lakshya_bookmarks_v1';

const LEGACY_ANNOUNCEMENT =
  'ICAR T-3 & T-4 Prelims Free CBT Mock Tests are live. Full 100-question bilingual paper with official -0.25 negative marking.';
const LEGACY_HERO_TITLE = 'ICAR T-3 & T-4 Preliminary Exam CBT Mock Tests';

export function sanitizeId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `item-${Date.now()}`;
}

export function normalizeExamName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'T3_T4_PRELIMS' || trimmed === 'ICAR T-3 & T-4 Prelims') {
    return 'ICAR T-3 & T-4';
  }
  return trimmed;
}

export async function fetchPortalConfig(): Promise<PortalConfig> {
  const path = 'portal_config/main';
  try {
    const snap = await getDoc(doc(db, 'portal_config', 'main'));
    if (!snap.exists()) {
      return DEFAULT_PORTAL_CONFIG;
    }
    const d = snap.data();
    const rawCats = Array.isArray(d.examCategories)
      ? Array.from(new Set(d.examCategories.map((c) => normalizeExamName(String(c))).filter(Boolean))).slice(0, 15)
      : [];
    const storedHeroTitle = String(d.heroTitle || '');
    const storedAnnouncement = String(d.announcementText || '');
    const storedTagline = String(d.tagline || '');

    return {
      instituteName: String(d.instituteName || DEFAULT_PORTAL_CONFIG.instituteName),
      tagline:
        !storedTagline || storedTagline === 'ICAR ASRB Technical (T-3 & T-4) & Agriculture Exam Portal'
          ? DEFAULT_PORTAL_CONFIG.tagline
          : storedTagline,
      heroTitle:
        !storedHeroTitle || storedHeroTitle === LEGACY_HERO_TITLE
          ? DEFAULT_PORTAL_CONFIG.heroTitle
          : storedHeroTitle,
      heroSubtitle: String(d.heroSubtitle || DEFAULT_PORTAL_CONFIG.heroSubtitle),
      examCategories: rawCats.length > 0 ? rawCats : DEFAULT_PORTAL_CONFIG.examCategories,
      requireLoginForTests: Boolean(d.requireLoginForTests),
      whatsappUrl: String(d.whatsappUrl || ''),
      telegramUrl: String(d.telegramUrl || ''),
      youtubeUrl: String(d.youtubeUrl || ''),
      instagramUrl: String(d.instagramUrl || ''),
      facebookUrl: String(d.facebookUrl || ''),
      contactEmail: String(d.contactEmail || DEFAULT_PORTAL_CONFIG.contactEmail),
      announcementText: storedAnnouncement === LEGACY_ANNOUNCEMENT ? '' : storedAnnouncement,
      paymentsEnabled: d.paymentsEnabled === undefined ? true : Boolean(d.paymentsEnabled),
      upiId: String(d.upiId || ''),
      upiPayeeName: String(d.upiPayeeName || DEFAULT_PORTAL_CONFIG.upiPayeeName),
      razorpayLink: String(d.razorpayLink || ''),
      paymentInstructions: String(d.paymentInstructions || DEFAULT_PORTAL_CONFIG.paymentInstructions),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePortalConfig(config: PortalConfig, uid: string): Promise<void> {
  const path = 'portal_config/main';
  try {
    const cleanCats = Array.from(
      new Set(config.examCategories.map((c) => c.trim().slice(0, 80)).filter(Boolean))
    ).slice(0, 15);
    await setDoc(doc(db, 'portal_config', 'main'), {
      instituteName: config.instituteName.slice(0, 100) || 'Agri Lakshya',
      tagline: config.tagline.slice(0, 200),
      heroTitle: config.heroTitle.slice(0, 160) || DEFAULT_PORTAL_CONFIG.heroTitle,
      heroSubtitle: config.heroSubtitle.slice(0, 360),
      examCategories: cleanCats.length > 0 ? cleanCats : DEFAULT_PORTAL_CONFIG.examCategories,
      requireLoginForTests: Boolean(config.requireLoginForTests),
      whatsappUrl: config.whatsappUrl.slice(0, 300),
      telegramUrl: config.telegramUrl.slice(0, 300),
      youtubeUrl: config.youtubeUrl.slice(0, 300),
      instagramUrl: config.instagramUrl.slice(0, 300),
      facebookUrl: config.facebookUrl.slice(0, 300),
      contactEmail: config.contactEmail.slice(0, 150),
      announcementText: config.announcementText.slice(0, 300),
      paymentsEnabled: Boolean(config.paymentsEnabled),
      upiId: config.upiId.slice(0, 120),
      upiPayeeName: config.upiPayeeName.slice(0, 100),
      razorpayLink: config.razorpayLink.slice(0, 300),
      paymentInstructions: config.paymentInstructions.slice(0, 500),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchTestsCatalog(isAdmin: boolean): Promise<MockTest[]> {
  const path = 'tests';
  try {
    const q = isAdmin
      ? query(collection(db, 'tests'), limit(80))
      : query(collection(db, 'tests'), where('isPublished', '==', true), limit(80));
    const snap = await getDocs(q);
    const cloudTests: MockTest[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const rawSections = Array.isArray(d.sections)
        ? d.sections.map(String).filter(Boolean).slice(0, 12)
        : [];
      const fallbackSections =
        d.subjectFilter && d.subjectFilter !== 'ALL'
          ? [String(d.subjectFilter)]
          : ['GK', 'ENGLISH', 'QUANT', 'AGRICULTURE'];
      const stageRaw = String(d.examStage || 'PRELIMS');
      const examStage: ExamStage =
        stageRaw === 'MAINS' || stageRaw === 'GENERAL' ? stageRaw : 'PRELIMS';

      return {
        id: docSnap.id,
        title: String(d.title || ''),
        titleHi: String(d.titleHi || ''),
        subtitle: String(d.subtitle || ''),
        examTarget: normalizeExamName(String(d.examTarget || 'ICAR T-3 & T-4')),
        examStage,
        testFormat: d.testFormat === 'SECTIONAL' ? 'SECTIONAL' : 'FULL_LENGTH',
        subjectFilter: String(d.subjectFilter || 'ALL'),
        sections: rawSections.length > 0 ? rawSections : fallbackSections,
        durationMinutes: Number(d.durationMinutes || 60),
        totalQuestions: Number(d.totalQuestions || 25),
        marksPerQuestion: Number(d.marksPerQuestion || 1),
        negativeMarking: Number(d.negativeMarking ?? 0.25),
        accessType: d.accessType === 'paid' ? 'paid' : 'free',
        priceInr: Number(d.priceInr || 0),
        isPublished: Boolean(d.isPublished),
        orderIndex: Number(d.orderIndex || 99),
        createdBy: String(d.createdBy || ''),
        source: 'cloud',
      };
    });

    const cloudIds = new Set(cloudTests.map((t) => t.id));
    const merged: MockTest[] = [...cloudTests];

    for (const starter of STARTER_TESTS) {
      if (!cloudIds.has(starter.id)) {
        merged.push(starter);
      }
    }

    merged.sort((a, b) => a.orderIndex - b.orderIndex);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTestQuestions(test: MockTest): Promise<TestQuestion[]> {
  if (test.source === 'starter') {
    return getStarterQuestionsForTest(test.id);
  }
  const path = `tests/${test.id}/questions`;
  try {
    const q = query(collection(db, 'tests', test.id, 'questions'), orderBy('index', 'asc'), limit(150));
    const snap = await getDocs(q);
    if (snap.empty) {
      const fallback = getStarterQuestionsForTest(test.id);
      if (fallback.length > 0) return fallback;
    }
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const optsEn = Array.isArray(d.optionsEn) ? d.optionsEn.map(String) : ['', '', '', ''];
      const optsHi = Array.isArray(d.optionsHi) ? d.optionsHi.map(String) : optsEn;
      return {
        id: docSnap.id,
        index: Number(d.index || 1),
        subject: String(d.subject || 'GK'),
        topic: String(d.topic || ''),
        questionEn: String(d.questionEn || ''),
        questionHi: String(d.questionHi || ''),
        optionsEn: [optsEn[0] || '', optsEn[1] || '', optsEn[2] || '', optsEn[3] || ''],
        optionsHi: [optsHi[0] || '', optsHi[1] || '', optsHi[2] || '', optsHi[3] || ''],
        correctIndex: Math.min(3, Math.max(0, Number(d.correctIndex || 0))) as 0 | 1 | 2 | 3,
        explanationEn: String(d.explanationEn || ''),
        explanationHi: String(d.explanationHi || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMockTestMetadata(
  test: Omit<MockTest, 'source'>,
  uid: string,
  isNew: boolean
): Promise<void> {
  const path = `tests/${test.id}`;
  const cleanSections = (test.sections || [])
    .map((s) => s.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 12);
  const finalSections =
    cleanSections.length > 0
      ? cleanSections
      : test.subjectFilter && test.subjectFilter !== 'ALL'
      ? [test.subjectFilter]
      : ['GK', 'ENGLISH', 'QUANT', 'AGRICULTURE'];

  const examStage: ExamStage =
    test.examStage === 'MAINS' || test.examStage === 'GENERAL' ? test.examStage : 'PRELIMS';

  try {
    const ref = doc(db, 'tests', test.id);
    if (isNew) {
      await setDoc(ref, {
        title: test.title.slice(0, 160),
        titleHi: test.titleHi.slice(0, 160),
        subtitle: test.subtitle.slice(0, 260),
        examTarget: normalizeExamName(test.examTarget || 'ICAR T-3 & T-4').slice(0, 80),
        examStage,
        testFormat: test.testFormat,
        subjectFilter: (test.subjectFilter || 'ALL').slice(0, 60),
        sections: finalSections,
        durationMinutes: Math.max(1, Math.min(180, Number(test.durationMinutes))),
        totalQuestions: Math.max(1, Math.min(150, Number(test.totalQuestions))),
        marksPerQuestion: Math.max(0.5, Math.min(10, Number(test.marksPerQuestion))),
        negativeMarking: Math.max(0, Math.min(5, Number(test.negativeMarking))),
        accessType: test.accessType,
        priceInr: test.accessType === 'free' ? 0 : Math.max(0, Math.min(10000, Number(test.priceInr))),
        isPublished: Boolean(test.isPublished),
        orderIndex: Math.max(0, Math.min(10000, Number(test.orderIndex))),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: test.title.slice(0, 160),
        titleHi: test.titleHi.slice(0, 160),
        subtitle: test.subtitle.slice(0, 260),
        examTarget: normalizeExamName(test.examTarget || 'ICAR T-3 & T-4').slice(0, 80),
        examStage,
        testFormat: test.testFormat,
        subjectFilter: (test.subjectFilter || 'ALL').slice(0, 60),
        sections: finalSections,
        durationMinutes: Math.max(1, Math.min(180, Number(test.durationMinutes))),
        totalQuestions: Math.max(1, Math.min(150, Number(test.totalQuestions))),
        marksPerQuestion: Math.max(0.5, Math.min(10, Number(test.marksPerQuestion))),
        negativeMarking: Math.max(0, Math.min(5, Number(test.negativeMarking))),
        accessType: test.accessType,
        priceInr: test.accessType === 'free' ? 0 : Math.max(0, Math.min(10000, Number(test.priceInr))),
        isPublished: Boolean(test.isPublished),
        orderIndex: Math.max(0, Math.min(10000, Number(test.orderIndex))),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteMockTestFromCloud(testId: string): Promise<void> {
  const path = `tests/${testId}`;
  try {
    const qSnap = await getDocs(query(collection(db, 'tests', testId, 'questions'), limit(200)));
    const batch = writeBatch(db);
    qSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'tests', testId, 'access', 'link'));
    batch.delete(doc(db, 'tests', testId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchTestDrivePdfLink(testId: string): Promise<string> {
  const path = `tests/${testId}/access/link`;
  try {
    const snap = await getDoc(doc(db, 'tests', testId, 'access', 'link'));
    if (!snap.exists()) return '';
    return String(snap.data().resourceUrl || '');
  } catch {
    return '';
  }
}

export async function saveTestDrivePdfLink(testId: string, resourceUrl: string): Promise<void> {
  const path = `tests/${testId}/access/link`;
  try {
    const ref = doc(db, 'tests', testId, 'access', 'link');
    if (resourceUrl.trim()) {
      await setDoc(ref, {
        resourceUrl: resourceUrl.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function duplicateMockTestInCloud(sourceTest: MockTest, uid: string): Promise<string> {
  const newId = sanitizeId(`${sourceTest.id}-copy-${Date.now().toString(36)}`);
  const questions = await fetchTestQuestions(sourceTest);
  await saveMockTestMetadata(
    {
      ...sourceTest,
      id: newId,
      title: `${sourceTest.title} (Copy)`.slice(0, 160),
      isPublished: false,
      orderIndex: (sourceTest.orderIndex || 10) + 1,
    },
    uid,
    true
  );
  if (questions.length > 0) {
    await bulkSaveQuestions(
      newId,
      questions.map((q, idx) => ({
        ...q,
        id: `q-${idx + 1}-${Date.now().toString(36)}`,
        index: idx + 1,
      }))
    );
  }
  return newId;
}

export async function saveTestQuestion(
  testId: string,
  question: TestQuestion,
  isNew: boolean
): Promise<void> {
  const qId = sanitizeId(question.id || `q-${question.index}-${Date.now()}`);
  const path = `tests/${testId}/questions/${qId}`;
  try {
    const ref = doc(db, 'tests', testId, 'questions', qId);
    const payloadBase = {
      index: Math.max(1, Math.min(200, Number(question.index))),
      subject: question.subject.trim().slice(0, 60) || 'GK',
      topic: question.topic.slice(0, 100),
      questionEn: question.questionEn.slice(0, 1500),
      questionHi: question.questionHi.slice(0, 1500),
      optionsEn: question.optionsEn.map((o) => String(o || '').slice(0, 500)),
      optionsHi: question.optionsHi.map((o) => String(o || '').slice(0, 500)),
      correctIndex: Math.min(3, Math.max(0, Number(question.correctIndex))),
      explanationEn: question.explanationEn.slice(0, 2000),
      explanationHi: question.explanationHi.slice(0, 2000),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, {
        ...payloadBase,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payloadBase);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function bulkSaveQuestions(testId: string, questions: TestQuestion[]): Promise<void> {
  const path = `tests/${testId}/questions`;
  try {
    const chunkSize = 350;
    for (let i = 0; i < questions.length; i += chunkSize) {
      const chunk = questions.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((q, offset) => {
        const qId = sanitizeId(q.id || `q-${i + offset + 1}`);
        const ref = doc(db, 'tests', testId, 'questions', qId);
        batch.set(ref, {
          index: Math.max(1, Math.min(200, Number(q.index || i + offset + 1))),
          subject: String(q.subject || 'GK').trim().slice(0, 60) || 'GK',
          topic: String(q.topic || '').slice(0, 100),
          questionEn: String(q.questionEn || '').slice(0, 1500),
          questionHi: String(q.questionHi || '').slice(0, 1500),
          optionsEn: q.optionsEn.map((o) => String(o || '').slice(0, 500)),
          optionsHi: q.optionsHi.map((o) => String(o || '').slice(0, 500)),
          correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex))),
          explanationEn: String(q.explanationEn || '').slice(0, 2000),
          explanationHi: String(q.explanationHi || '').slice(0, 2000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTestQuestion(testId: string, questionId: string): Promise<void> {
  const path = `tests/${testId}/questions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'tests', testId, 'questions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncStarterTestToCloud(starterTest: MockTest, uid: string): Promise<void> {
  await saveMockTestMetadata(starterTest, uid, true);
  const questions = getStarterQuestionsForTest(starterTest.id);
  await bulkSaveQuestions(starterTest.id, questions);
}

// STUDY MATERIALS (NOTES, BOOKS, PYQs)
export async function fetchStudyMaterials(isAdmin: boolean): Promise<StudyMaterial[]> {
  const path = 'study_materials';
  try {
    const q = isAdmin
      ? query(collection(db, 'study_materials'), limit(60))
      : query(collection(db, 'study_materials'), where('isPublished', '==', true), limit(60));
    const snap = await getDocs(q);
    const items: StudyMaterial[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        title: String(d.title || ''),
        titleHi: String(d.titleHi || ''),
        description: String(d.description || ''),
        materialType: (d.materialType || 'NOTES') as StudyMaterial['materialType'],
        examCategory: normalizeExamName(String(d.examCategory || 'ICAR T-3 & T-4')),
        subjectName: String(d.subjectName || 'General Agriculture'),
        accessType: d.accessType === 'paid' ? 'paid' : 'free',
        priceInr: Number(d.priceInr || 0),
        isPublished: Boolean(d.isPublished),
        orderIndex: Number(d.orderIndex || 1),
        createdBy: String(d.createdBy || ''),
      };
    });
    items.sort((a, b) => a.orderIndex - b.orderIndex);
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStudyMaterialLink(materialId: string): Promise<string> {
  const path = `study_materials/${materialId}/access/link`;
  try {
    const snap = await getDoc(doc(db, 'study_materials', materialId, 'access', 'link'));
    if (!snap.exists()) return '';
    return String(snap.data().resourceUrl || '');
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStudyMaterial(
  material: StudyMaterial,
  resourceUrl: string,
  uid: string,
  isNew: boolean
): Promise<void> {
  const matId = sanitizeId(material.id || material.title);
  const path = `study_materials/${matId}`;
  try {
    const ref = doc(db, 'study_materials', matId);
    if (isNew) {
      await setDoc(ref, {
        title: material.title.slice(0, 160),
        titleHi: material.titleHi.slice(0, 160),
        description: material.description.slice(0, 400),
        materialType: material.materialType,
        examCategory: normalizeExamName(material.examCategory || 'ICAR T-3 & T-4').slice(0, 80),
        subjectName: material.subjectName.slice(0, 80) || 'General Agriculture',
        accessType: material.accessType,
        priceInr: material.accessType === 'free' ? 0 : Math.max(0, Math.min(10000, Number(material.priceInr))),
        isPublished: Boolean(material.isPublished),
        orderIndex: Math.max(0, Math.min(10000, Number(material.orderIndex))),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: material.title.slice(0, 160),
        titleHi: material.titleHi.slice(0, 160),
        description: material.description.slice(0, 400),
        materialType: material.materialType,
        examCategory: normalizeExamName(material.examCategory || 'ICAR T-3 & T-4').slice(0, 80),
        subjectName: material.subjectName.slice(0, 80) || 'General Agriculture',
        accessType: material.accessType,
        priceInr: material.accessType === 'free' ? 0 : Math.max(0, Math.min(10000, Number(material.priceInr))),
        isPublished: Boolean(material.isPublished),
        orderIndex: Math.max(0, Math.min(10000, Number(material.orderIndex))),
        updatedAt: serverTimestamp(),
      });
    }

    if (resourceUrl.trim()) {
      await setDoc(doc(db, 'study_materials', matId, 'access', 'link'), {
        resourceUrl: resourceUrl.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteStudyMaterial(materialId: string): Promise<void> {
  const path = `study_materials/${materialId}`;
  try {
    await deleteDoc(doc(db, 'study_materials', materialId, 'access', 'link')).catch(() => {});
    await deleteDoc(doc(db, 'study_materials', materialId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function inferJobCategory(jobType: 'GOVT' | 'PRIVATE', title: string, desc: string): JobCategory {
  const hay = `${title} ${desc}`.toLowerCase();
  if (jobType === 'PRIVATE') {
    if (hay.includes('seed') || hay.includes('breeding')) return 'PRIVATE_SEED';
    if (hay.includes('fertilizer') || hay.includes('bayer') || hay.includes('upl') || hay.includes('crop protection')) {
      return 'PRIVATE_FERTILIZER';
    }
    if (hay.includes('dairy') || hay.includes('amul') || hay.includes('milk') || hay.includes('food')) {
      return 'PRIVATE_DAIRY';
    }
    if (hay.includes('finance') || hay.includes('loan') || hay.includes('microfinance')) {
      return 'PRIVATE_FINANCE';
    }
    return 'PRIVATE_AGRITECH';
  }
  if (hay.includes('walk-in') || hay.includes('walk in')) return 'WALK_IN';
  if (hay.includes('admit') || hay.includes('result') || hay.includes('answer key')) return 'ADMIT_RESULT';
  if (hay.includes('jrf') || hay.includes('srf') || hay.includes('young professional') || hay.includes('yp-')) {
    return 'FELLOWSHIP';
  }
  if (hay.includes('kvk') || hay.includes('university') || hay.includes('sms')) return 'KVK_SAU';
  if (hay.includes('ibps') || hay.includes('afo') || hay.includes('nabard') || hay.includes('bank') || hay.includes('fci')) {
    return 'BANKING_PSU';
  }
  return 'STATE_DEPT';
}

const VALID_JOB_CATEGORIES = new Set<string>([
  'STATE_DEPT',
  'FELLOWSHIP',
  'KVK_SAU',
  'BANKING_PSU',
  'WALK_IN',
  'ADMIT_RESULT',
  'PRIVATE_SEED',
  'PRIVATE_FERTILIZER',
  'PRIVATE_AGRITECH',
  'PRIVATE_DAIRY',
  'PRIVATE_FINANCE',
]);

// GOVT & PRIVATE JOBS
export async function fetchJobs(isAdmin: boolean): Promise<JobPosting[]> {
  const path = 'jobs';
  try {
    const q = isAdmin
      ? query(collection(db, 'jobs'), limit(80))
      : query(collection(db, 'jobs'), where('isPublished', '==', true), limit(80));
    const snap = await getDocs(q);
    const cloudItems: JobPosting[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const ts = d.createdAt as Timestamp | undefined;
      const jobType = d.jobType === 'PRIVATE' ? 'PRIVATE' : 'GOVT';
      const title = String(d.title || '');
      const description = String(d.description || '');
      const rawCat = String(d.jobCategory || '');
      const jobCategory: JobCategory = VALID_JOB_CATEGORIES.has(rawCat)
        ? (rawCat as JobCategory)
        : inferJobCategory(jobType, title, description);

      return {
        id: docSnap.id,
        title,
        organization: String(d.organization || ''),
        jobType,
        jobCategory,
        state: String(d.state || d.location || 'All India / Central'),
        vacancies: String(d.vacancies || ''),
        location: String(d.location || ''),
        qualification: String(d.qualification || ''),
        salary: String(d.salary || ''),
        lastDate: String(d.lastDate || ''),
        description,
        applyUrl: String(d.applyUrl || ''),
        isPublished: Boolean(d.isPublished),
        source: 'cloud',
        createdBy: String(d.createdBy || ''),
        createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
      };
    });

    const cloudIds = new Set(cloudItems.map((j) => j.id));
    const merged: JobPosting[] = [...cloudItems];
    STARTER_JOBS.forEach((starter) => {
      if (!cloudIds.has(starter.id)) {
        merged.push(starter);
      }
    });
    merged.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveJobPosting(
  job: JobPosting,
  uid: string,
  isNew: boolean
): Promise<void> {
  const jobId = sanitizeId(job.id || `${job.jobType}-${job.title}`);
  const path = `jobs/${jobId}`;
  try {
    const ref = doc(db, 'jobs', jobId);
    const jobType = job.jobType === 'PRIVATE' ? 'PRIVATE' : 'GOVT';
    const basePayload = {
      title: job.title.trim().slice(0, 160),
      organization: job.organization.trim().slice(0, 120),
      jobType,
      jobCategory: job.jobCategory,
      state: (job.state || 'All India / Central').trim().slice(0, 60),
      vacancies: (job.vacancies || '').trim().slice(0, 60),
      location: job.location.trim().slice(0, 100),
      qualification: job.qualification.trim().slice(0, 160),
      salary: job.salary.trim().slice(0, 100),
      lastDate: job.lastDate.trim().slice(0, 60),
      description: job.description.trim().slice(0, 500),
      applyUrl: job.applyUrl.trim().slice(0, 500),
      isPublished: Boolean(job.isPublished),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, {
        ...basePayload,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, basePayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteJobPosting(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await deleteDoc(doc(db, 'jobs', jobId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ENROLLMENTS
export async function fetchUserEnrollments(uid: string): Promise<TestEnrollment[]> {
  const path = 'enrollments';
  try {
    const q = query(collection(db, 'enrollments'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        userId: String(d.userId),
        userName: String(d.userName),
        userEmail: String(d.userEmail),
        testId: String(d.testId),
        testTitle: String(d.testTitle),
        amountInr: Number(d.amountInr || 0),
        utrReference: String(d.utrReference || ''),
        status: (d.status || 'pending') as TestEnrollment['status'],
        createdAt: d.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllEnrollmentsAdmin(): Promise<TestEnrollment[]> {
  const path = 'enrollments';
  try {
    const q = query(collection(db, 'enrollments'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        userId: String(d.userId),
        userName: String(d.userName),
        userEmail: String(d.userEmail),
        testId: String(d.testId),
        testTitle: String(d.testTitle),
        amountInr: Number(d.amountInr || 0),
        utrReference: String(d.utrReference || ''),
        status: (d.status || 'pending') as TestEnrollment['status'],
        createdAt: d.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitEnrollmentRequest(params: {
  uid: string;
  userName: string;
  userEmail: string;
  itemId: string;
  itemTitle: string;
  priceInr: number;
  utrReference: string;
}): Promise<void> {
  const enrollmentId = `${params.uid}_${params.itemId}`;
  const path = `enrollments/${enrollmentId}`;
  try {
    await setDoc(doc(db, 'enrollments', enrollmentId), {
      userId: params.uid,
      userName: params.userName.slice(0, 100) || 'Student',
      userEmail: params.userEmail.slice(0, 150),
      testId: params.itemId,
      testTitle: params.itemTitle.slice(0, 160),
      amountInr: Number(params.priceInr || 0),
      utrReference: params.utrReference.trim().slice(0, 80),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEnrollmentStatusAdmin(
  enrollmentId: string,
  status: 'approved' | 'rejected'
): Promise<void> {
  const path = `enrollments/${enrollmentId}`;
  try {
    await updateDoc(doc(db, 'enrollments', enrollmentId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ATTEMPTS & IN-TEST LEADERBOARD RANKS
export function getLocalAttempts(): TestAttemptResult[] {
  try {
    const raw = localStorage.getItem(LOCAL_ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalAttempt(attempt: TestAttemptResult): void {
  try {
    const existing = getLocalAttempts();
    const updated = [attempt, ...existing.filter((a) => a.id !== attempt.id)].slice(0, 40);
    localStorage.setItem(LOCAL_ATTEMPTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveAttemptRecord(
  attempt: TestAttemptResult,
  uid: string | null,
  emailVerified = false
): Promise<void> {
  saveLocalAttempt(attempt);
  if (!uid || !emailVerified) return;
  const attemptId = sanitizeId(attempt.id);
  const path = `attempts/${attemptId}`;
  try {
    const cleanAnswers: Record<string, number> = {};
    if (attempt.answers) {
      Object.entries(attempt.answers)
        .slice(0, 200)
        .forEach(([k, v]) => {
          if (typeof v === 'number' && v >= 0 && v <= 3) {
            cleanAnswers[String(k).slice(0, 80)] = v;
          }
        });
    }

    await setDoc(doc(db, 'attempts', attemptId), {
      userId: uid,
      studentName: attempt.studentName.slice(0, 100) || 'Student',
      testId: attempt.testId,
      testTitle: attempt.testTitle.slice(0, 160),
      score: Number(attempt.score),
      maxMarks: Number(attempt.maxMarks),
      correctCount: Number(attempt.correctCount),
      wrongCount: Number(attempt.wrongCount),
      unattemptedCount: Number(attempt.unattemptedCount),
      accuracyPercent: Number(attempt.accuracyPercent),
      timeSpentSeconds: Number(attempt.timeSpentSeconds),
      sectionSummary: attempt.sectionSummary,
      answers: cleanAnswers,
      createdAt: serverTimestamp(),
    });

    const rankId = `${uid}_${sanitizeId(attempt.testId)}`;
    await setDoc(doc(db, 'test_ranks', rankId), {
      userId: uid,
      studentName: attempt.studentName.slice(0, 80) || 'Student',
      testId: sanitizeId(attempt.testId),
      testTitle: attempt.testTitle.slice(0, 160),
      score: Number(attempt.score),
      maxMarks: Number(attempt.maxMarks),
      accuracyPercent: Number(attempt.accuracyPercent),
      timeSpentSeconds: Number(attempt.timeSpentSeconds),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchTestLeaderboard(testId: string): Promise<TestRankEntry[]> {
  const cleanId = sanitizeId(testId);
  const path = 'test_ranks';
  try {
    const q = query(collection(db, 'test_ranks'), where('testId', '==', cleanId), limit(150));
    const snap = await getDocs(q);
    const entries: TestRankEntry[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const ts = d.updatedAt as Timestamp | undefined;
      return {
        id: docSnap.id,
        userId: String(d.userId || ''),
        studentName: String(d.studentName || 'Student'),
        testId: String(d.testId || cleanId),
        testTitle: String(d.testTitle || ''),
        score: Number(d.score || 0),
        maxMarks: Number(d.maxMarks || 100),
        accuracyPercent: Number(d.accuracyPercent || 0),
        timeSpentSeconds: Number(d.timeSpentSeconds || 0),
        updatedAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
      };
    });
    entries.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.accuracyPercent !== a.accuracyPercent) return b.accuracyPercent - a.accuracyPercent;
      return a.timeSpentSeconds - b.timeSpentSeconds;
    });
    return entries;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserAttempts(uid: string | null): Promise<TestAttemptResult[]> {
  const local = getLocalAttempts();
  if (!uid) return local;
  const path = 'attempts';
  try {
    const q = query(collection(db, 'attempts'), where('userId', '==', uid), limit(40));
    const snap = await getDocs(q);
    const cloudAttempts: TestAttemptResult[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const ts = d.createdAt as Timestamp | undefined;
      const rawAnswers =
        d.answers && typeof d.answers === 'object' ? (d.answers as Record<string, number>) : undefined;
      return {
        id: docSnap.id,
        userId: String(d.userId),
        studentName: String(d.studentName || 'Student'),
        testId: String(d.testId || ''),
        testTitle: String(d.testTitle || ''),
        score: Number(d.score || 0),
        maxMarks: Number(d.maxMarks || 100),
        correctCount: Number(d.correctCount || 0),
        wrongCount: Number(d.wrongCount || 0),
        unattemptedCount: Number(d.unattemptedCount || 0),
        accuracyPercent: Number(d.accuracyPercent || 0),
        timeSpentSeconds: Number(d.timeSpentSeconds || 0),
        sectionSummary: (d.sectionSummary || {}) as TestAttemptResult['sectionSummary'],
        answers: rawAnswers,
        createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
      };
    });
    const byId = new Map<string, TestAttemptResult>();
    local.forEach((a) => byId.set(a.id, a));
    cloudAttempts.forEach((a) => {
      const prev = byId.get(a.id);
      byId.set(a.id, {
        ...a,
        answers: a.answers || prev?.answers,
      });
    });
    return Array.from(byId.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// DAILY AGRICULTURE QUIZ & CURRENT AFFAIRS / SCHEMES
export async function fetchDailyQuizItems(isAdmin: boolean): Promise<DailyQuizItem[]> {
  const path = 'daily_quizzes';
  try {
    const q = isAdmin
      ? query(collection(db, 'daily_quizzes'), limit(80))
      : query(collection(db, 'daily_quizzes'), where('isPublished', '==', true), limit(80));
    const snap = await getDocs(q);
    const cloudItems: DailyQuizItem[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const optsEn = Array.isArray(d.optionsEn) ? d.optionsEn.map(String) : ['', '', '', ''];
      const optsHi = Array.isArray(d.optionsHi) ? d.optionsHi.map(String) : optsEn;
      return {
        id: docSnap.id,
        itemType: d.itemType === 'CURRENT_AFFAIRS' ? 'CURRENT_AFFAIRS' : 'QUIZ',
        subject: String(d.subject || 'Agriculture'),
        titleEn: String(d.titleEn || ''),
        titleHi: String(d.titleHi || ''),
        summaryEn: String(d.summaryEn || ''),
        summaryHi: String(d.summaryHi || ''),
        optionsEn: [optsEn[0] || '', optsEn[1] || '', optsEn[2] || '', optsEn[3] || ''],
        optionsHi: [optsHi[0] || '', optsHi[1] || '', optsHi[2] || '', optsHi[3] || ''],
        correctIndex: Math.min(3, Math.max(0, Number(d.correctIndex || 0))) as 0 | 1 | 2 | 3,
        publishDate: String(d.publishDate || ''),
        isPublished: Boolean(d.isPublished),
        createdBy: String(d.createdBy || ''),
        source: 'cloud',
      };
    });

    const cloudIds = new Set(cloudItems.map((c) => c.id));
    const merged: DailyQuizItem[] = [...cloudItems];
    STARTER_DAILY_UPDATES.forEach((starter) => {
      if (!cloudIds.has(starter.id)) {
        merged.push(starter);
      }
    });
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDailyQuizItem(
  item: DailyQuizItem,
  uid: string,
  isNew: boolean
): Promise<void> {
  const itemId = sanitizeId(item.id || `${item.itemType}-${Date.now()}`);
  const path = `daily_quizzes/${itemId}`;
  try {
    const ref = doc(db, 'daily_quizzes', itemId);
    const payload = {
      itemType: item.itemType === 'CURRENT_AFFAIRS' ? 'CURRENT_AFFAIRS' : 'QUIZ',
      subject: item.subject.trim().slice(0, 60) || 'Agriculture',
      titleEn: item.titleEn.trim().slice(0, 400),
      titleHi: item.titleHi.trim().slice(0, 400),
      summaryEn: item.summaryEn.trim().slice(0, 1500),
      summaryHi: item.summaryHi.trim().slice(0, 1500),
      optionsEn: item.optionsEn.map((o) => String(o || '').slice(0, 300)),
      optionsHi: item.optionsHi.map((o) => String(o || '').slice(0, 300)),
      correctIndex: Math.min(3, Math.max(0, Number(item.correctIndex || 0))),
      publishDate: item.publishDate.trim().slice(0, 30) || 'Today',
      isPublished: Boolean(item.isPublished),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteDailyQuizItem(itemId: string): Promise<void> {
  const path = `daily_quizzes/${itemId}`;
  try {
    await deleteDoc(doc(db, 'daily_quizzes', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// STUDENT BOOKMARKS / SAVED REVISION DECK
export function getSavedBookmarks(): BookmarkedQuestion[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleSavedBookmark(item: Omit<BookmarkedQuestion, 'savedAtMs'>): BookmarkedQuestion[] {
  const current = getSavedBookmarks();
  const exists = current.some((b) => b.id === item.id);
  const next = exists
    ? current.filter((b) => b.id !== item.id)
    : [{ ...item, savedAtMs: Date.now() }, ...current].slice(0, 150);
  try {
    localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

// QUESTION CORRECTION / ISSUE REPORTS
export async function submitQuestionReport(params: {
  reporterId: string;
  reporterName: string;
  testId: string;
  testTitle: string;
  questionId: string;
  questionText: string;
  issueNote: string;
}): Promise<void> {
  const reportId = sanitizeId(`rep-${params.reporterId.slice(0, 16)}-${params.questionId}-${Date.now()}`);
  const path = `question_reports/${reportId}`;
  try {
    await setDoc(doc(db, 'question_reports', reportId), {
      reporterId: params.reporterId,
      reporterName: params.reporterName.trim().slice(0, 80) || 'Student',
      testId: sanitizeId(params.testId),
      testTitle: params.testTitle.trim().slice(0, 160),
      questionId: sanitizeId(params.questionId),
      questionText: params.questionText.trim().slice(0, 400),
      issueNote: params.issueNote.trim().slice(0, 500),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchQuestionReportsAdmin(): Promise<QuestionReport[]> {
  const path = 'question_reports';
  try {
    const q = query(collection(db, 'question_reports'), limit(80));
    const snap = await getDocs(q);
    const items: QuestionReport[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const ts = d.createdAt as Timestamp | undefined;
      return {
        id: docSnap.id,
        reporterId: String(d.reporterId || ''),
        reporterName: String(d.reporterName || 'Student'),
        testId: String(d.testId || ''),
        testTitle: String(d.testTitle || ''),
        questionId: String(d.questionId || ''),
        questionText: String(d.questionText || ''),
        issueNote: String(d.issueNote || ''),
        status: d.status === 'resolved' ? 'resolved' : 'open',
        createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
      };
    });
    items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateQuestionReportStatusAdmin(
  reportId: string,
  status: 'open' | 'resolved'
): Promise<void> {
  const path = `question_reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'question_reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// VACANCY BLOGS & EXAM GUIDES
export async function fetchBlogPosts(isAdmin: boolean): Promise<BlogPost[]> {
  const path = 'blogs';
  try {
    const q = isAdmin
      ? query(collection(db, 'blogs'), limit(60))
      : query(collection(db, 'blogs'), where('isPublished', '==', true), limit(60));
    const snap = await getDocs(q);
    const cloudBlogs: BlogPost[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const ts = d.createdAt as Timestamp | undefined;
      const cat = String(d.category || 'VACANCY');
      const validCat: BlogCategory =
        cat === 'SYLLABUS' ||
        cat === 'PREPARATION' ||
        cat === 'AGRI_NEWS' ||
        cat === 'RESULT'
          ? cat
          : 'VACANCY';

      return {
        id: docSnap.id,
        title: String(d.title || ''),
        titleHi: String(d.titleHi || ''),
        category: validCat,
        examTag: String(d.examTag || ''),
        level: String(d.level || ''),
        eligibility: String(d.eligibility || ''),
        syllabusSummary: String(d.syllabusSummary || ''),
        content: String(d.content || ''),
        resourceUrl: String(d.resourceUrl || ''),
        publishDate: String(d.publishDate || 'Latest'),
        isPublished: Boolean(d.isPublished),
        source: 'cloud',
        createdBy: String(d.createdBy || ''),
        createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
      };
    });

    const cloudIds = new Set(cloudBlogs.map((b) => b.id));
    const merged: BlogPost[] = [...cloudBlogs];
    STARTER_BLOGS.forEach((starter) => {
      if (!cloudIds.has(starter.id)) {
        merged.push(starter);
      }
    });
    merged.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBlogPost(
  post: BlogPost,
  uid: string,
  isNew: boolean
): Promise<void> {
  const blogId = sanitizeId(post.id || `blog-${post.title}-${Date.now()}`);
  const path = `blogs/${blogId}`;
  try {
    const ref = doc(db, 'blogs', blogId);
    const basePayload = {
      title: post.title.trim().slice(0, 180),
      titleHi: post.titleHi.trim().slice(0, 180),
      category: post.category,
      examTag: post.examTag.trim().slice(0, 80),
      level: post.level.trim().slice(0, 100),
      eligibility: post.eligibility.trim().slice(0, 300),
      syllabusSummary: post.syllabusSummary.trim().slice(0, 1000),
      content: post.content.trim().slice(0, 5000),
      resourceUrl: post.resourceUrl.trim().slice(0, 500),
      publishDate: post.publishDate.trim().slice(0, 40) || 'Latest',
      isPublished: Boolean(post.isPublished),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, {
        ...basePayload,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, basePayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteBlogPost(blogId: string): Promise<void> {
  const path = `blogs/${blogId}`;
  try {
    await deleteDoc(doc(db, 'blogs', blogId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// CSV QUESTION PARSER FOR EXCEL / GOOGLE SHEETS BULK UPLOAD
function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseQuestionsCsv(
  csvText: string,
  fallbackSection: string,
  startIndex: number
): TestQuestion[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    throw new Error('CSV input is empty.');
  }

  const firstCols = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCols.some((c) => c.includes('question') || c.includes('subject')) && lines.length > 1;
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const parsed: TestQuestion[] = [];
  dataLines.forEach((line, idx) => {
    const cols = splitCsvLine(line);
    if (cols.length < 6) return;
    // Columns: subject, topic, questionEn, questionHi, optA, optB, optC, optD, correct(A/B/C/D or 0..3), explanationEn
    const subject = (cols[0] || fallbackSection).trim().slice(0, 60) || fallbackSection;
    const topic = (cols[1] || 'General').trim().slice(0, 100);
    const questionEn = (cols[2] || '').trim();
    if (!questionEn) return;
    const questionHi = (cols[3] || '').trim();
    const optA = (cols[4] || '').trim();
    const optB = (cols[5] || '').trim();
    const optC = (cols[6] || '').trim();
    const optD = (cols[7] || '').trim();
    const rawAns = (cols[8] || 'A').trim().toUpperCase();
    let correctIndex: 0 | 1 | 2 | 3 = 0;
    if (rawAns === 'B' || rawAns === '1' || rawAns === '2') {
      correctIndex = rawAns === '2' && !['0', '1', '2', '3'].includes(rawAns) ? 1 : 1;
    }
    if (rawAns === 'A' || rawAns === '0') correctIndex = 0;
    else if (rawAns === 'B' || rawAns === '1') correctIndex = 1;
    else if (rawAns === 'C' || rawAns === '2') correctIndex = 2;
    else if (rawAns === 'D' || rawAns === '3') correctIndex = 3;

    const explanationEn = (cols[9] || '').trim();
    const explanationHi = (cols[10] || '').trim();

    parsed.push({
      id: `q-csv-${Date.now()}-${idx}`,
      index: startIndex + parsed.length,
      subject,
      topic,
      questionEn,
      questionHi,
      optionsEn: [optA, optB, optC, optD],
      optionsHi: [optA, optB, optC, optD],
      correctIndex,
      explanationEn,
      explanationHi,
    });
  });

  if (parsed.length === 0) {
    throw new Error(
      'No valid questions found in CSV. Ensure at least Subject, Topic, QuestionEn, QuestionHi, OptA, OptB, OptC, OptD, Correct columns.'
    );
  }
  return parsed;
}


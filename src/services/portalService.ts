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
import { getStarterQuestionsForTest, STARTER_TESTS } from '../data/starterTests';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_PORTAL_CONFIG,
  MockTest,
  PortalConfig,
  TestAttemptResult,
  TestEnrollment,
  TestQuestion,
} from '../types';

const LOCAL_ATTEMPTS_KEY = 'agri_lakshya_local_attempts_v1';

export function sanitizeId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `item-${Date.now()}`;
}

export async function fetchPortalConfig(): Promise<PortalConfig> {
  const path = 'portal_config/main';
  try {
    const snap = await getDoc(doc(db, 'portal_config', 'main'));
    if (!snap.exists()) {
      return DEFAULT_PORTAL_CONFIG;
    }
    const d = snap.data();
    return {
      instituteName: String(d.instituteName || DEFAULT_PORTAL_CONFIG.instituteName),
      tagline: String(d.tagline || DEFAULT_PORTAL_CONFIG.tagline),
      whatsappUrl: String(d.whatsappUrl || ''),
      telegramUrl: String(d.telegramUrl || ''),
      youtubeUrl: String(d.youtubeUrl || ''),
      instagramUrl: String(d.instagramUrl || ''),
      facebookUrl: String(d.facebookUrl || ''),
      contactEmail: String(d.contactEmail || DEFAULT_PORTAL_CONFIG.contactEmail),
      announcementText: String(d.announcementText || ''),
      paymentsEnabled: Boolean(d.paymentsEnabled),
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
    await setDoc(doc(db, 'portal_config', 'main'), {
      instituteName: config.instituteName.slice(0, 100) || 'Agri Lakshya',
      tagline: config.tagline.slice(0, 200),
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
      ? query(collection(db, 'tests'), limit(50))
      : query(collection(db, 'tests'), where('isPublished', '==', true), limit(50));
    const snap = await getDocs(q);
    const cloudTests: MockTest[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        title: String(d.title || ''),
        titleHi: String(d.titleHi || ''),
        subtitle: String(d.subtitle || ''),
        examTarget: 'T3_T4_PRELIMS',
        testFormat: d.testFormat === 'SECTIONAL' ? 'SECTIONAL' : 'FULL_LENGTH',
        subjectFilter: (d.subjectFilter || 'ALL') as MockTest['subjectFilter'],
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

    // Keep un-synced starter tests visible immediately so students always have free tests ready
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
        subject: (d.subject || 'GK') as TestQuestion['subject'],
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
  try {
    const ref = doc(db, 'tests', test.id);
    if (isNew) {
      await setDoc(ref, {
        title: test.title.slice(0, 160),
        titleHi: test.titleHi.slice(0, 160),
        subtitle: test.subtitle.slice(0, 260),
        examTarget: 'T3_T4_PRELIMS',
        testFormat: test.testFormat,
        subjectFilter: test.subjectFilter,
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
        testFormat: test.testFormat,
        subjectFilter: test.subjectFilter,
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
    batch.delete(doc(db, 'tests', testId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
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
      subject: question.subject,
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
          subject: q.subject,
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
  test: MockTest;
  utrReference: string;
}): Promise<void> {
  const enrollmentId = `${params.uid}_${params.test.id}`;
  const path = `enrollments/${enrollmentId}`;
  try {
    await setDoc(doc(db, 'enrollments', enrollmentId), {
      userId: params.uid,
      userName: params.userName.slice(0, 100) || 'Student',
      userEmail: params.userEmail.slice(0, 150),
      testId: params.test.id,
      testTitle: params.test.title.slice(0, 160),
      amountInr: Number(params.test.priceInr || 0),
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
    const updated = [attempt, ...existing.filter((a) => a.id !== attempt.id)].slice(0, 30);
    localStorage.setItem(LOCAL_ATTEMPTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveAttemptRecord(
  attempt: TestAttemptResult,
  uid: string | null
): Promise<void> {
  saveLocalAttempt(attempt);
  if (!uid) return;
  const attemptId = sanitizeId(attempt.id);
  const path = `attempts/${attemptId}`;
  try {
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
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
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
        createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
      };
    });
    const byId = new Map<string, TestAttemptResult>();
    local.forEach((a) => byId.set(a.id, a));
    cloudAttempts.forEach((a) => {
      const prev = byId.get(a.id);
      byId.set(a.id, prev?.answers ? { ...a, answers: prev.answers } : a);
    });
    return Array.from(byId.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

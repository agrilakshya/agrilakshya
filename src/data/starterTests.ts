import { MockTest, TestQuestion } from '../types';
import { QUESTIONS_AGRICULTURE } from './questionsAgriculture';
import { QUESTIONS_ENGLISH } from './questionsEnglish';
import { QUESTIONS_GK } from './questionsGK';
import { QUESTIONS_QUANT } from './questionsQuant';

export const ALL_STARTER_QUESTIONS: TestQuestion[] = [
  ...QUESTIONS_GK,
  ...QUESTIONS_ENGLISH,
  ...QUESTIONS_QUANT,
  ...QUESTIONS_AGRICULTURE,
];

export const STARTER_TESTS: MockTest[] = [
  {
    id: 'icar-t3-t4-full-mock-01',
    title: 'ICAR T-3 / T-4 Prelims Full-Length Mock Test - 01',
    titleHi: 'ICAR T-3 / T-4 प्रारंभिक परीक्षा पूर्ण मॉक टेस्ट - 01',
    subtitle: 'Complete 4-subject ASRB pattern paper (GK, English, Quant & General Agriculture) with bilingual support and -0.25 negative marking.',
    examTarget: 'T3_T4_PRELIMS',
    testFormat: 'FULL_LENGTH',
    subjectFilter: 'ALL',
    durationMinutes: 60,
    totalQuestions: 100,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 1,
    source: 'starter',
  },
  {
    id: 'icar-t3-t4-agri-sectional-01',
    title: 'General Agriculture Special Mock Test - 01',
    titleHi: 'सामान्य कृषि विज्ञान विषयवार मॉक टेस्ट - 01',
    subtitle: 'Agronomy, Soil Science, Genetics, Plant Protection, Horticulture, Livestock & ICAR/KVK concepts.',
    examTarget: 'T3_T4_PRELIMS',
    testFormat: 'SECTIONAL',
    subjectFilter: 'AGRICULTURE',
    durationMinutes: 15,
    totalQuestions: 25,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 2,
    source: 'starter',
  },
  {
    id: 'icar-t3-t4-gk-sectional-01',
    title: 'General Knowledge (GK) Special Mock Test - 01',
    titleHi: 'सामान्य ज्ञान विषयवार मॉक टेस्ट - 01',
    subtitle: 'Indian Polity, Geography, History, Economy, Science & ICAR National Institutions.',
    examTarget: 'T3_T4_PRELIMS',
    testFormat: 'SECTIONAL',
    subjectFilter: 'GK',
    durationMinutes: 15,
    totalQuestions: 25,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 3,
    source: 'starter',
  },
  {
    id: 'icar-t3-t4-quant-sectional-01',
    title: 'Quantitative Aptitude Special Mock Test - 01',
    titleHi: 'संख्यात्मक अभियोग्यता (गणित) मॉक टेस्ट - 01',
    subtitle: 'Number System, Percentage, Ratio, Profit & Loss, SI/CI, Time & Work, Geometry & Mensuration.',
    examTarget: 'T3_T4_PRELIMS',
    testFormat: 'SECTIONAL',
    subjectFilter: 'QUANT',
    durationMinutes: 18,
    totalQuestions: 25,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 4,
    source: 'starter',
  },
  {
    id: 'icar-t3-t4-english-sectional-01',
    title: 'General English Special Mock Test - 01',
    titleHi: 'सामान्य अंग्रेज़ी विषयवार मॉक टेस्ट - 01',
    subtitle: 'Error Spotting, Vocabulary, Idioms, One-Word Substitution, Voice, Narration & Comprehension.',
    examTarget: 'T3_T4_PRELIMS',
    testFormat: 'SECTIONAL',
    subjectFilter: 'ENGLISH',
    durationMinutes: 15,
    totalQuestions: 25,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 5,
    source: 'starter',
  },
];

export function getStarterQuestionsForTest(testId: string): TestQuestion[] {
  if (testId === 'icar-t3-t4-full-mock-01') {
    return ALL_STARTER_QUESTIONS;
  }
  if (testId === 'icar-t3-t4-agri-sectional-01') {
    return QUESTIONS_AGRICULTURE.map((q, idx) => ({ ...q, index: idx + 1 }));
  }
  if (testId === 'icar-t3-t4-gk-sectional-01') {
    return QUESTIONS_GK.map((q, idx) => ({ ...q, index: idx + 1 }));
  }
  if (testId === 'icar-t3-t4-quant-sectional-01') {
    return QUESTIONS_QUANT.map((q, idx) => ({ ...q, index: idx + 1 }));
  }
  if (testId === 'icar-t3-t4-english-sectional-01') {
    return QUESTIONS_ENGLISH.map((q, idx) => ({ ...q, index: idx + 1 }));
  }
  return [];
}

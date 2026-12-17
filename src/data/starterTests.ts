import { MockTest, TestQuestion } from '../types';
import { QUESTIONS_AGRICULTURE } from './questionsAgriculture';
import { QUESTIONS_ENGLISH } from './questionsEnglish';
import { QUESTIONS_IBPS_AFO_MAINS, QUESTIONS_ICAR_T1 } from './questionsExtraExams';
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
    examTarget: 'ICAR T-3 & T-4',
    examStage: 'PRELIMS',
    testFormat: 'FULL_LENGTH',
    subjectFilter: 'ALL',
    sections: ['GK', 'ENGLISH', 'QUANT', 'AGRICULTURE'],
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
    id: 'icar-t3-t4-mains-agri-01',
    title: 'ICAR T-3 / T-4 Mains Agriculture Core Mock - 01',
    titleHi: 'ICAR T-3 / T-4 मुख्य परीक्षा कृषि विज्ञान मॉक टेस्ट - 01',
    subtitle: 'High-yield Agriculture Science practice for Mains shortlisting: Agronomy, Soil Science, Plant Protection & Horticulture.',
    examTarget: 'ICAR T-3 & T-4',
    examStage: 'MAINS',
    testFormat: 'FULL_LENGTH',
    subjectFilter: 'ALL',
    sections: ['AGRICULTURE'],
    durationMinutes: 25,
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
    id: 'icar-t3-t4-agri-sectional-01',
    title: 'General Agriculture Special Mock Test - 01',
    titleHi: 'सामान्य कृषि विज्ञान विषयवार मॉक टेस्ट - 01',
    subtitle: 'Agronomy, Soil Science, Genetics, Plant Protection, Horticulture, Livestock & ICAR/KVK concepts.',
    examTarget: 'ICAR T-3 & T-4',
    examStage: 'PRELIMS',
    testFormat: 'SECTIONAL',
    subjectFilter: 'AGRICULTURE',
    sections: ['AGRICULTURE'],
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
    id: 'icar-t3-t4-gk-sectional-01',
    title: 'General Knowledge (GK) Special Mock Test - 01',
    titleHi: 'सामान्य ज्ञान विषयवार मॉक टेस्ट - 01',
    subtitle: 'Indian Polity, Geography, History, Economy, Science & ICAR National Institutions.',
    examTarget: 'ICAR T-3 & T-4',
    examStage: 'PRELIMS',
    testFormat: 'SECTIONAL',
    subjectFilter: 'GK',
    sections: ['GK'],
    durationMinutes: 15,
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
    id: 'icar-t3-t4-quant-sectional-01',
    title: 'Quantitative Aptitude Special Mock Test - 01',
    titleHi: 'संख्यात्मक अभियोग्यता (गणित) मॉक टेस्ट - 01',
    subtitle: 'Number System, Percentage, Ratio, Profit & Loss, SI/CI, Time & Work, Geometry & Mensuration.',
    examTarget: 'ICAR T-3 & T-4',
    examStage: 'PRELIMS',
    testFormat: 'SECTIONAL',
    subjectFilter: 'QUANT',
    sections: ['QUANT'],
    durationMinutes: 18,
    totalQuestions: 25,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 5,
    source: 'starter',
  },
  {
    id: 'icar-t3-t4-english-sectional-01',
    title: 'General English Special Mock Test - 01',
    titleHi: 'सामान्य अंग्रेज़ी विषयवार मॉक टेस्ट - 01',
    subtitle: 'Error Spotting, Vocabulary, Idioms, One-Word Substitution, Voice, Narration & Comprehension.',
    examTarget: 'ICAR T-3 & T-4',
    examStage: 'PRELIMS',
    testFormat: 'SECTIONAL',
    subjectFilter: 'ENGLISH',
    sections: ['ENGLISH'],
    durationMinutes: 15,
    totalQuestions: 25,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 6,
    source: 'starter',
  },
  {
    id: 'ibps-afo-mains-mock-01',
    title: 'IBPS SO (AFO) Mains Professional Knowledge Mock - 01',
    titleHi: 'IBPS SO (AFO) मुख्य परीक्षा कृषि विज्ञान मॉक टेस्ट - 01',
    subtitle: 'IBPS AFO Mains pattern questions: Agronomy, Soil Science, Horticulture, Animal Husbandry, Entomology & Agri Schemes.',
    examTarget: 'IBPS AFO',
    examStage: 'MAINS',
    testFormat: 'FULL_LENGTH',
    subjectFilter: 'ALL',
    sections: ['AGRICULTURE'],
    durationMinutes: 15,
    totalQuestions: 12,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 7,
    source: 'starter',
  },
  {
    id: 'ibps-afo-prelims-quant-eng-01',
    title: 'IBPS AFO Prelims Quant & English Practice - 01',
    titleHi: 'IBPS AFO प्रारंभिक गणित व अंग्रेज़ी अभ्यास - 01',
    subtitle: 'Combined Quantitative Aptitude and General English speed practice for IBPS AFO Preliminary screening.',
    examTarget: 'IBPS AFO',
    examStage: 'PRELIMS',
    testFormat: 'FULL_LENGTH',
    subjectFilter: 'ALL',
    sections: ['QUANT', 'ENGLISH'],
    durationMinutes: 30,
    totalQuestions: 50,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 8,
    source: 'starter',
  },
  {
    id: 'icar-t1-prelims-mock-01',
    title: 'ICAR Technician (T-1) Science & GK Practice Mock - 01',
    titleHi: 'ICAR तकनीशियन (T-1) विज्ञान व सामान्य ज्ञान मॉक टेस्ट - 01',
    subtitle: 'NCERT Class 10 Science, Indian Polity, Geography & ICAR Institutions practice test.',
    examTarget: 'ICAR Technician T-1',
    examStage: 'PRELIMS',
    testFormat: 'FULL_LENGTH',
    subjectFilter: 'ALL',
    sections: ['SCIENCE', 'GK'],
    durationMinutes: 15,
    totalQuestions: 8,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 9,
    source: 'starter',
  },
  {
    id: 'state-agri-ado-mock-01',
    title: 'State Agriculture (ADO / BHO / Supervisor) Mock - 01',
    titleHi: 'राज्य कृषि परीक्षा (ADO / BHO / कृषि पर्यवेक्षक) मॉक - 01',
    subtitle: 'Complete bilingual practice covering Agriculture Science, Seed Tags, Irrigation, Crop Diseases & GK.',
    examTarget: 'State Agriculture Exams',
    examStage: 'GENERAL',
    testFormat: 'FULL_LENGTH',
    subjectFilter: 'ALL',
    sections: ['AGRICULTURE', 'GK'],
    durationMinutes: 35,
    totalQuestions: 37,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    accessType: 'free',
    priceInr: 0,
    isPublished: true,
    orderIndex: 10,
    source: 'starter',
  },
];

export function getStarterQuestionsForTest(testId: string): TestQuestion[] {
  if (testId === 'icar-t3-t4-full-mock-01') {
    return ALL_STARTER_QUESTIONS;
  }
  if (testId === 'icar-t3-t4-mains-agri-01') {
    return QUESTIONS_AGRICULTURE.map((q, idx) => ({ ...q, index: idx + 1 }));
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
  if (testId === 'ibps-afo-mains-mock-01') {
    return QUESTIONS_IBPS_AFO_MAINS;
  }
  if (testId === 'ibps-afo-prelims-quant-eng-01') {
    return [...QUESTIONS_QUANT, ...QUESTIONS_ENGLISH].map((q, idx) => ({
      ...q,
      index: idx + 1,
    }));
  }
  if (testId === 'icar-t1-prelims-mock-01') {
    return QUESTIONS_ICAR_T1;
  }
  if (testId === 'state-agri-ado-mock-01') {
    return [...QUESTIONS_AGRICULTURE, ...QUESTIONS_IBPS_AFO_MAINS].map((q, idx) => ({
      ...q,
      index: idx + 1,
    }));
  }
  return [];
}

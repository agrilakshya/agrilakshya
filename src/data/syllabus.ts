import { SubjectCode } from '../types';

export interface SyllabusSectionSpec {
  code: SubjectCode;
  sectionNumber: number;
  titleEn: string;
  titleHi: string;
  questions: number;
  marks: number;
  medium: string;
  summaryEn: string;
  summaryHi: string;
  topics: {
    en: string;
    hi: string;
  }[];
}

export const ICAR_EXAM_OVERVIEW = {
  examName: 'ICAR-ASRB Technical Assistant (T-3) & Senior Technical Assistant (T-4) Preliminary Examination',
  examNameHi: 'ICAR-ASRB तकनीकी सहायक (T-3) एवं वरिष्ठ तकनीकी सहायक (T-4) प्रारंभिक परीक्षा',
  mode: 'Computer-Based Test (CBT) — Objective MCQs',
  nature: 'Qualifying in Nature (Common Screening Paper for Mains Shortlisting)',
  totalQuestions: 100,
  totalMarks: 100,
  durationMinutes: 60,
  marksPerCorrect: 1,
  negativeMarking: 0.25,
  medium: 'Bilingual (English & Hindi), except General English section',
};

export const ICAR_PRELIMS_SYLLABUS: SyllabusSectionSpec[] = [
  {
    code: 'GK',
    sectionNumber: 1,
    titleEn: 'General Knowledge',
    titleHi: 'सामान्य ज्ञान',
    questions: 25,
    marks: 25,
    medium: 'English & Hindi',
    summaryEn:
      'Awareness of current national & international events, India and its neighbors, polity, economy, and everyday scientific observation.',
    summaryHi:
      'राष्ट्रीय व अंतर्राष्ट्रीय समसामयिक घटनाएँ, भारत एवं पड़ोसी देश, राजव्यवस्था, अर्थव्यवस्था और दैनिक विज्ञान की समझ।',
    topics: [
      {
        en: 'Current Affairs (National, International, Summits, Sports & Awards)',
        hi: 'समसामयिक घटनाएँ (राष्ट्रीय, अंतर्राष्ट्रीय, सम्मेलन, खेल व पुरस्कार)',
      },
      {
        en: 'Indian History, Culture & Heritage',
        hi: 'भारतीय इतिहास, कला, संस्कृति एवं विरासत',
      },
      {
        en: 'Geography of India & Neighboring Countries',
        hi: 'भारत एवं पड़ोसी देशों का भूगोल',
      },
      {
        en: 'Indian Constitution, General Polity & Governance',
        hi: 'भारतीय संविधान, राजव्यवस्था एवं शासन प्रणाली',
      },
      {
        en: 'Economic Science & Indian Economy Planning',
        hi: 'आर्थिक विज्ञान, भारतीय अर्थव्यवस्था एवं योजनाएँ',
      },
      {
        en: 'Scientific Research, Everyday Science & Major ICAR Institutes',
        hi: 'वैज्ञानिक अनुसंधान, दैनिक विज्ञान एवं प्रमुख ICAR संस्थान',
      },
    ],
  },
  {
    code: 'ENGLISH',
    sectionNumber: 2,
    titleEn: 'General English',
    titleHi: 'सामान्य अंग्रेज़ी',
    questions: 25,
    marks: 25,
    medium: 'English Only',
    summaryEn:
      'Functional grammar, vocabulary precision, reading comprehension, and sentence structure accuracy.',
    summaryHi:
      'व्यावहारिक अंग्रेज़ी व्याकरण, शब्दावली, अपठित गद्यांश (Reading Comprehension) और वाक्य-शुद्धि।',
    topics: [
      {
        en: 'Reading Comprehension (Passage & Inference)',
        hi: 'रीडिंग कॉम्प्रिहेंशन (गद्यांश विश्लेषण)',
      },
      {
        en: 'Spotting Errors & Sentence Improvement',
        hi: 'त्रुटि पहचान (Error Spotting) एवं वाक्य सुधार',
      },
      {
        en: 'Fill in the Blanks (Prepositions, Tenses, Conjunctions)',
        hi: 'रिक्त स्थान पूर्ति (Prepositions, Tenses, Conjunctions)',
      },
      {
        en: 'Synonyms, Antonyms & Contextual Vocabulary',
        hi: 'पर्यायवाची (Synonyms), विलोम (Antonyms) एवं शब्दावली',
      },
      {
        en: 'Idioms, Phrases & One-Word Substitution',
        hi: 'मुहावरे (Idioms/Phrases) एवं वाक्यांश के लिए एक शब्द',
      },
      {
        en: 'Active/Passive Voice, Direct/Indirect Speech & Spelling Check',
        hi: 'Active/Passive Voice, Narration एवं वर्तनी शुद्धि',
      },
    ],
  },
  {
    code: 'QUANT',
    sectionNumber: 3,
    titleEn: 'Quantitative Aptitude',
    titleHi: 'संख्यात्मक अभियोग्यता',
    questions: 25,
    marks: 25,
    medium: 'English & Hindi',
    summaryEn:
      'Arithmetic fluency, number system, percentages, ratios, commercial math, algebra, geometry, and mensuration.',
    summaryHi:
      'संख्या प्रणाली, प्रतिशत, अनुपात, लाभ-हानि, ब्याज, समय-कार्य, बीजगणित, ज्यामिति एवं क्षेत्रमिति।',
    topics: [
      {
        en: 'Number System, Decimals, Fractions & Simplification',
        hi: 'संख्या पद्धति, दशमलव, भिन्न एवं सरलीकरण',
      },
      {
        en: 'Percentage, Ratio & Proportion, Partnership, Mixture & Alligation',
        hi: 'प्रतिशत, अनुपात-समानुपात, साझेदारी एवं मिश्रण',
      },
      {
        en: 'Average, Square Roots, Profit, Loss & Discount',
        hi: 'औसत, वर्गमूल, लाभ-हानि एवं बट्टा (Discount)',
      },
      {
        en: 'Simple Interest (SI) & Compound Interest (CI)',
        hi: 'साधारण ब्याज (SI) एवं चक्रवृद्धि ब्याज (CI)',
      },
      {
        en: 'Time & Work, Pipes & Cisterns, Time, Speed & Distance',
        hi: 'समय एवं कार्य, नल-टंकी, समय, चाल एवं दूरी',
      },
      {
        en: 'Basic Algebra, Geometry (Triangles/Circles) & Mensuration (Area/Volume)',
        hi: 'प्रारंभिक बीजगणित, ज्यामिति एवं क्षेत्रमिति (क्षेत्रफल/आयतन)',
      },
    ],
  },
  {
    code: 'AGRICULTURE',
    sectionNumber: 4,
    titleEn: 'General Agriculture',
    titleHi: 'सामान्य कृषि विज्ञान',
    questions: 25,
    marks: 25,
    medium: 'English & Hindi',
    summaryEn:
      'Core concepts across agronomy, soil science, genetics, plant protection, horticulture, livestock, farm machinery, and ICAR/KVK extension.',
    summaryHi:
      'शस्य विज्ञान, मृदा विज्ञान, आनुवंशिकी, पादप सुरक्षा, उद्यानिकी, पशुपालन, कृषि यंत्र और ICAR/KVK विस्तार शिक्षा।',
    topics: [
      {
        en: 'Agronomy, Crop Production, Kharif/Rabi/Zaid Crops & Cropping Systems',
        hi: 'शस्य विज्ञान (Agronomy), खरीफ/रबी/जायद फसलें एवं फसल प्रणाली',
      },
      {
        en: 'Soil Science, Soil Fertility, Manures, Fertilizers & Soil Conservation',
        hi: 'मृदा विज्ञान, मृदा उर्वरता, खाद-उर्वरक एवं मृदा संरक्षण',
      },
      {
        en: 'Genetics, Plant Breeding, Seed Science & Plant Physiology',
        hi: 'आनुवंशिकी, पादप प्रजनन, बीज विज्ञान एवं पादप कार्यिकी',
      },
      {
        en: 'Plant Protection: Entomology (Pests) & Plant Pathology (Diseases)',
        hi: 'पादप सुरक्षा: कीट विज्ञान (Entomology) एवं पादप रोग विज्ञान',
      },
      {
        en: 'Horticulture, Animal Husbandry, Dairy, Poultry & Fisheries',
        hi: 'उद्यान विज्ञान (Horticulture), पशुपालन, डेयरी, कुक्कुट एवं मत्स्य पालन',
      },
      {
        en: 'Farm Machinery, Irrigation, Agricultural Economics, ICAR & KVK Role',
        hi: 'कृषि यंत्र, सिंचाई, कृषि अर्थशास्त्र एवं ICAR/KVK की भूमिका',
      },
    ],
  },
];

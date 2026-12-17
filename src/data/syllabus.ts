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

export interface ExamBlueprintSpec {
  id: string;
  examTitle: string;
  examName: string;
  examNameHi: string;
  mode: string;
  totalQuestionsLabel: string;
  durationLabel: string;
  negativeLabel: string;
  mediumLabel: string;
  sections: SyllabusSectionSpec[];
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

export const ALL_EXAM_BLUEPRINTS: ExamBlueprintSpec[] = [
  {
    id: 'ICAR T-3 & T-4',
    examTitle: 'ICAR T-3 & T-4',
    examName: ICAR_EXAM_OVERVIEW.examName,
    examNameHi: ICAR_EXAM_OVERVIEW.examNameHi,
    mode: 'Computer-Based Test (CBT) — Prelims + Mains Technical',
    totalQuestionsLabel: '100 Qs / 100 Marks',
    durationLabel: '60 Minutes',
    negativeLabel: '-0.25 per Wrong',
    mediumLabel: 'English & Hindi',
    sections: ICAR_PRELIMS_SYLLABUS,
  },
  {
    id: 'IBPS AFO',
    examTitle: 'IBPS SO (AFO)',
    examName: 'IBPS Specialist Officer — Agriculture Field Officer (Scale I)',
    examNameHi: 'IBPS विशेषज्ञ अधिकारी — कृषि क्षेत्र अधिकारी (AFO Prelims & Mains)',
    mode: 'Online CBT — Prelims (125 Marks) + Mains Professional Knowledge (60 Marks)',
    totalQuestionsLabel: 'Pre: 150 Qs · Mains: 60 Qs',
    durationLabel: 'Pre: 120m · Mains: 45m',
    negativeLabel: '-0.25 (1/4th) Penalty',
    mediumLabel: 'English & Hindi',
    sections: [
      {
        code: 'AGRICULTURE',
        sectionNumber: 1,
        titleEn: 'Mains: Professional Agriculture Knowledge',
        titleHi: 'मुख्य परीक्षा: कृषि विज्ञान (60 प्रश्न / 60 अंक)',
        questions: 60,
        marks: 60,
        medium: 'English & Hindi',
        summaryEn: 'Final merit score depends 80% on Mains Professional Knowledge + 20% Interview.',
        summaryHi: 'अंतिम मेरिट सूची में मुख्य परीक्षा (80%) एवं साक्षात्कार (20%) के अंक जुड़ते हैं।',
        topics: [
          { en: 'Agronomy, Crop Production, Weed Science & Dryland Farming', hi: 'शस्य विज्ञान, फसल उत्पादन, खरपतवार नियंत्रण एवं शुष्क खेती' },
          { en: 'Soil Science, Nutrient Management, Fertilizers & Soil Reclamation', hi: 'मृदा विज्ञान, पोषक तत्व प्रबंधन एवं ऊसर भूमि सुधार' },
          { en: 'Horticulture: Pomology, Olericulture, Floriculture & PHT', hi: 'उद्यानिकी: फल विज्ञान, सब्जी उत्पादन एवं प्रसंस्करण' },
          { en: 'Animal Husbandry, Dairy Science, Poultry & Fisheries', hi: 'पशुपालन, डेयरी विज्ञान, कुक्कुट एवं मत्स्य पालन' },
          { en: 'Plant Pathology, Entomology, Seed Technology & Agri Schemes (PMFBY, KCC, NABARD)', hi: 'पादप रोग/कीट विज्ञान, बीज प्रौद्योगिकी एवं सरकारी कृषि योजनाएँ' },
        ],
      },
      {
        code: 'QUANT',
        sectionNumber: 2,
        titleEn: 'Prelims: Quant, Reasoning & English',
        titleHi: 'प्रारंभिक परीक्षा: गणित, रीजनिंग एवं अंग्रेज़ी',
        questions: 150,
        marks: 125,
        medium: 'Bilingual (Except English)',
        summaryEn: 'Qualifying screening stage: 50 English (25 Marks), 50 Reasoning (50 Marks), 50 Quant (50 Marks) with sectional timing.',
        summaryHi: 'प्रारंभिक परीक्षा केवल क्वालिफाइंग है — प्रत्येक सेक्शन के लिए 40 मिनट का समय निर्धारित है।',
        topics: [
          { en: 'Data Interpretation, Quadratic Equations, Simplification & Arithmetic', hi: 'डेटा इंटरप्रिटेशन (DI), द्विघात समीकरण एवं अंकगणित' },
          { en: 'Puzzles, Seating Arrangement, Syllogism & Blood Relations', hi: 'पहेलियाँ, बैठक व्यवस्था, न्याय निगमन एवं रक्त संबंध' },
          { en: 'Reading Comprehension, Cloze Test, Error Detection & Para Jumbles', hi: 'रीडिंग कॉम्प्रिहेंशन, क्लोज़ टेस्ट एवं त्रुटि सुधार' },
        ],
      },
    ],
  },
  {
    id: 'ICAR Technician T-1',
    examTitle: 'ICAR Technician T-1',
    examName: 'ICAR-IARI Technician (T-1) Open Competitive Examination',
    examNameHi: 'ICAR-IARI तकनीशियन (T-1) प्रतियोगी परीक्षा',
    mode: 'Computer-Based Test (CBT) — 100 Objective MCQs',
    totalQuestionsLabel: '100 Qs / 100 Marks',
    durationLabel: '90 Minutes',
    negativeLabel: '-0.25 per Wrong',
    mediumLabel: 'English & Hindi',
    sections: [
      {
        code: 'GK',
        sectionNumber: 1,
        titleEn: 'General Knowledge',
        titleHi: 'सामान्य ज्ञान',
        questions: 25,
        marks: 25,
        medium: 'English & Hindi',
        summaryEn: 'History, Culture, Geography, Economic Scene, General Policy & Scientific Research.',
        summaryHi: 'इतिहास, संस्कृति, भूगोल, अर्थव्यवस्था, राजव्यवस्था एवं वैज्ञानिक अनुसंधान।',
        topics: [
          { en: 'India and Neighboring Countries, Current Events & ICAR Updates', hi: 'भारत एवं पड़ोसी देश, समसामयिकी एवं ICAR संस्थान' },
          { en: 'Indian Constitution, Geography & Economic Development', hi: 'भारतीय संविधान, भूगोल एवं आर्थिक विकास' },
        ],
      },
      {
        code: 'QUANT',
        sectionNumber: 2,
        titleEn: 'Mathematics',
        titleHi: 'गणित (Matric Level)',
        questions: 25,
        marks: 25,
        medium: 'English & Hindi',
        summaryEn: 'Class 10 level Arithmetic, Algebra, Geometry, Trigonometry & Mensuration.',
        summaryHi: 'दसवीं स्तर का अंकगणित, बीजगणित, ज्यामिति, त्रिकोणमिति एवं क्षेत्रमिति।',
        topics: [
          { en: 'Number System, Fundamental Operations, Ratio, SI/CI & Profit-Loss', hi: 'संख्या पद्धति, अनुपात, ब्याज एवं लाभ-हानि' },
          { en: 'Linear Equations, Triangles, Mensuration & Basic Statistics', hi: 'रैखिक समीकरण, त्रिभुज, क्षेत्रमिति एवं सांख्यिकी' },
        ],
      },
      {
        code: 'SCIENCE',
        sectionNumber: 3,
        titleEn: 'Science (NCERT Matric)',
        titleHi: 'सामान्य विज्ञान',
        questions: 25,
        marks: 25,
        medium: 'English & Hindi',
        summaryEn: 'Physical & Chemical Substances, World of Living, Natural Phenomena & Resources.',
        summaryHi: 'भौतिक व रासायनिक पदार्थ, सजीव जगत, प्रकाश, विद्युत एवं प्राकृतिक संसाधन।',
        topics: [
          { en: 'Acids, Bases, Salts, Metals/Non-Metals & Chemical Reactions', hi: 'अम्ल, क्षार, लवण, धातु-अधातु एवं रासायनिक अभिक्रियाएँ' },
          { en: 'Life Processes, Control & Coordination, Light, Electricity & Magnets', hi: 'जैव प्रक्रम, प्रकाश परावर्तन-अपवर्तन, विद्युत एवं चुंबकत्व' },
        ],
      },
      {
        code: 'SOCIAL_SCIENCE',
        sectionNumber: 4,
        titleEn: 'Social Science',
        titleHi: 'सामाजिक विज्ञान',
        questions: 25,
        marks: 25,
        medium: 'English & Hindi',
        summaryEn: 'India & Contemporary World, Democratic Politics, Understanding Economic Development & Disaster Management.',
        summaryHi: 'समकालीन भारत, लोकतांत्रिक राजनीति, आर्थिक विकास की समझ एवं आपदा प्रबंधन।',
        topics: [
          { en: 'Modern World History, Indian Freedom Movement & Democratic Institutions', hi: 'आधुनिक विश्व इतिहास, स्वतंत्रता संग्राम एवं लोकतांत्रिक संस्थाएँ' },
          { en: 'Disaster Management, Agriculture Resources & Sustainable Development', hi: 'आपदा प्रबंधन, कृषि संसाधन एवं सतत विकास' },
        ],
      },
    ],
  },
  {
    id: 'State Agriculture Exams',
    examTitle: 'State Agri (ADO / BHO / Supervisor)',
    examName: 'State Agriculture Officer, ADO, BHO & Krishi Paryavekshak Exams',
    examNameHi: 'राज्य कृषि सेवा परीक्षाएँ (ADO / BHO / कृषि पर्यवेक्षक / UPSSSC AGTA)',
    mode: 'State PSC / Subordinate Selection Board Pattern',
    totalQuestionsLabel: '100–150 Qs (Exam-Specific)',
    durationLabel: '120 Minutes',
    negativeLabel: '-0.25 or Nil (State Rules)',
    mediumLabel: 'English & Hindi',
    sections: [
      {
        code: 'AGRICULTURE',
        sectionNumber: 1,
        titleEn: 'Core Agricultural Sciences',
        titleHi: 'मुख्य कृषि विज्ञान पाठ्यक्रम',
        questions: 80,
        marks: 80,
        medium: 'English & Hindi',
        summaryEn: 'Comprehensive state-level coverage of field crops, horticulture, irrigation, plant protection & soil management.',
        summaryHi: 'राज्य स्तरीय परीक्षाओं हेतु शस्य विज्ञान, उद्यानिकी, मृदा विज्ञान एवं पादप सुरक्षा।',
        topics: [
          { en: 'Cereal, Pulse, Oilseed & Cash Crop Agronomy + Seed Certification Tags', hi: 'अनाज, दलहन, तिलहन व नकदी फसलें तथा बीज प्रमाणीकरण' },
          { en: 'Soil Health, Saline/Alkaline Reclamation, Micro-Irrigation & Fertigation', hi: 'मृदा स्वास्थ्य, क्षारीय भूमि सुधार एवं सूक्ष्म सिंचाई' },
          { en: 'Horticultural Propagation, Orchard Layout & Pests/Diseases Management', hi: 'प्रवर्धन विधियाँ, बागवानी एवं प्रमुख रोग-कीट नियंत्रण' },
        ],
      },
      {
        code: 'GK',
        sectionNumber: 2,
        titleEn: 'General Studies, Hindi & State Schemes',
        titleHi: 'सामान्य अध्ययन, हिन्दी एवं राज्य कृषि योजनाएँ',
        questions: 20,
        marks: 20,
        medium: 'English & Hindi',
        summaryEn: 'Rural development programs, MSP, PM-KISAN, PMFBY, State Agri Census & General Hindi/Computer basics.',
        summaryHi: 'ग्रामीण विकास योजनाएँ, न्यूनतम समर्थन मूल्य (MSP), पीएम-किसान एवं सामान्य हिन्दी।',
        topics: [
          { en: 'MSP Crops, Agricultural Census & Central/State Farmer Welfare Schemes', hi: 'MSP फसलें, कृषि जनगणना एवं किसान कल्याण योजनाएँ' },
          { en: 'Basic Computer Knowledge & Hindi Grammar (UPSSSC / State Boards)', hi: 'कंप्यूटर सामान्य ज्ञान एवं सामान्य हिन्दी व्याकरण' },
        ],
      },
    ],
  },
];

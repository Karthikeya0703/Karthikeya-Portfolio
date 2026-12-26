export const PROFILE = {
  brandName: 'B.V.S. KARTHIKEYA',
  kineticName: 'KARTHIKEYA',
  displayTitle: 'PORTFOLIO',
  roleLead: 'Software & Data',
  roleAccent: 'Developer',
  location: 'Visakhapatnam, Andhra Pradesh, India',
  email: 'karthikeyabvs7@gmail.com',
  phone: '+91-9949155546',
  institution: 'Vellore Institute of Technology – AP',
  degree: 'B.Tech in Computer Science and Engineering (Data Analytics)',
  cgpa: '8.72 / 10',
  gradYears: '2024 – 2028',
  objective:
    'Third-year Computer Science student at VIT-AP specializing in Data Analytics with strong foundations in Java, Data Structures and Algorithms, and Object-Oriented Programming. Passionate about software development and eager to contribute to real-world projects through internship opportunities while continuously enhancing technical expertise.',
};

export const NAV_ITEMS = [
  { id: 'home', label: 'HOME' },
  { id: 'about', label: 'ABOUT' },
  { id: 'skills', label: 'SKILLS' },
  { id: 'projects', label: 'PROJECTS' },
  { id: 'experience', label: 'CREDENTIALS' },
  { id: 'contact', label: 'CONTACT' },
];

export const SKILL_CATEGORIES = [
  {
    id: 'languages',
    index: '01',
    title: 'Languages',
    description: 'Core programming and web languages used across coursework, algorithms, and projects.',
    items: ['Java', 'Python', 'C', 'C++', 'HTML', 'CSS', 'JavaScript'],
  },
  {
    id: 'core',
    index: '02',
    title: 'Core Computer Science',
    description: 'Algorithmic problem solving and maintainable software architecture.',
    items: ['Data Structures & Algorithms', 'Object-Oriented Programming'],
  },
  {
    id: 'libraries',
    index: '03',
    title: 'Data & ML Libraries',
    description: 'Data preprocessing, numerical computing, and classical machine learning pipelines.',
    items: ['NumPy', 'Pandas', 'Scikit-learn'],
  },
  {
    id: 'tools',
    index: '04',
    title: 'Developer Tools',
    description: 'Version control, collaborative workflows, and daily development environment.',
    items: ['Git', 'GitHub', 'VS Code'],
  },
];

export const PROJECTS = [
  {
    id: 'email-spam-nlp',
    number: '01',
    title: 'Email Spam Detection using Naive Bayes and NLP',
    category: 'Machine Learning · NLP',
    metric: '~98% Accuracy',
    summary:
      'End-to-end machine learning pipeline that preprocesses raw email text, extracts numerical feature matrices, and classifies messages as Spam or Not Spam.',
    stack: ['Python', 'Scikit-learn', 'NLP (CountVectorizer)', 'Pandas', 'NumPy'],
    highlights: [
      'Built a supervised classification pipeline using Multinomial Naive Bayes for Spam vs. Not Spam detection.',
      'Applied CountVectorizer for text feature extraction, transforming raw email bodies into numerical token-count matrices.',
      'Preprocessed the dataset with Pandas, handled missing values, and engineered a clean binary target label from categorical labels.',
      'Achieved ~98% classification accuracy, validated through confusion matrix analysis and classification report (precision, recall, F1-score).',
    ],
    pipelineSteps: [
      { step: '01', label: 'Ingest & Clean', detail: 'Pandas missing-value handling & binary target encoding' },
      { step: '02', label: 'Vectorize', detail: 'CountVectorizer sparse token-frequency matrix' },
      { step: '03', label: 'Train Model', detail: 'Multinomial Naive Bayes probabilistic fit' },
      { step: '04', label: 'Evaluate', detail: 'Confusion matrix, precision, recall & ~98% accuracy' },
    ],
  },
  {
    id: 'personal-portfolio',
    number: '02',
    title: 'Personal Portfolio Website',
    category: 'Frontend Engineering · Interactive UI',
    metric: 'Responsive Web',
    summary:
      'Responsive developer portfolio engineered to present technical skills, academic projects, and direct contact pathways across desktop, tablet, and mobile viewports.',
    stack: ['HTML', 'CSS', 'JavaScript', 'React', 'GSAP', 'HTML Canvas'],
    highlights: [
      'Designed and built a dedicated portfolio experience presenting projects, technical competencies, and contact details.',
      'Structured responsive layouts so typography, interactive elements, and content adapt cleanly across screen sizes.',
      'Integrated direct GitHub source references and streamlined navigation for recruiters and collaborators.',
    ],
    pipelineSteps: [
      { step: '01', label: 'Design Tokens', detail: 'Monochrome high-contrast hierarchy & typography scale' },
      { step: '02', label: 'Particle Canvas', detail: 'Luminance/alpha sampling with spring pointer physics' },
      { step: '03', label: 'GSAP Timeline', detail: 'Continuous intro choreography & scroll-linked scatter' },
      { step: '04', label: 'Accessibility', detail: 'Reduced-motion fallback, keyboard focus & adaptive density' },
    ],
  },
];

export const EDUCATION = [
  {
    period: '2024 – 2028',
    institution: 'Vellore Institute of Technology – AP',
    credential: 'B.Tech in Computer Science and Engineering (Data Analytics)',
    score: 'CGPA: 8.72 / 10',
    status: 'Third-Year Undergraduate',
  },
  {
    period: '2021 – 2023',
    institution: 'FIITJEE Junior College, Visakhapatnam',
    credential: 'Intermediate (MPC)',
    score: '94.1%',
    status: 'Completed',
  },
  {
    period: 'Completed 2021',
    institution: "St. Ann's English Medium School",
    credential: 'Class X (ICSE)',
    score: '91%',
    status: 'Completed',
  },
];

export const CERTIFICATIONS = [
  {
    title: 'Oracle Certified Professional, Java SE 21 Developer Professional (1Z0-830)',
    issuer: 'Oracle',
    tag: 'Professional Certification',
  },
  {
    title: 'OOPs in Java',
    issuer: 'Code360',
    tag: 'Core Foundations',
  },
  {
    title: 'Introduction to Python',
    issuer: 'SoloLearn',
    tag: 'Programming',
  },
  {
    title: 'MATLAB Onramp',
    issuer: 'MathWorks',
    tag: 'Technical Computing',
  },
];

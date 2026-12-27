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
  availability: 'Open to Software Engineering & Data Analytics Internships',
  // Set real URLs here when ready — empty values are safely hidden to avoid dead links
  linkedinUrl: '',
  resumeUrl: '',
  objective:
    'Third-year Computer Science student at VIT-AP specializing in Data Analytics with strong foundations in Java, Data Structures and Algorithms, and Object-Oriented Programming. Passionate about software development and eager to contribute to real-world projects through internship opportunities while continuously enhancing technical expertise.',
};

export const NAV_ITEMS = [
  { id: 'home', label: 'HOME' },
  { id: 'about', label: 'ABOUT' },
  { id: 'skills', label: 'SKILLS' },
  { id: 'projects', label: 'PROJECTS' },
  { id: 'contact', label: 'CONTACT' },
];

export const SIGNALS = [
  { value: '8.72', label: 'B.Tech CGPA · VIT-AP' },
  { value: 'Java SE 21', label: 'Oracle Certified Professional' },
  { value: '~98%', label: 'NLP Classifier Accuracy' },
  { value: 'Open Now', label: 'SWE & Data Analytics Internships' },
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
    description: 'Version control workflows and daily development environment.',
    items: ['Git', 'VS Code'],
  },
];

export const PROJECTS = [
  {
    id: 'email-spam-nlp',
    number: '01',
    title: 'Email Spam Detection using Naive Bayes & NLP',
    shortTitle: 'Email Spam Classifier',
    category: 'Machine Learning · NLP',
    visualType: 'spam-demo',
    metric: '~98% Accuracy',
    metricCaption: 'Verified on classification report (precision, recall, F1)',
    demoUrl: '',
    summary:
      'End-to-end supervised text classification pipeline converting raw email messages into numerical token matrices to distinguish Spam from legitimate mail.',
    stack: ['Python', 'Scikit-learn', 'CountVectorizer', 'Pandas', 'NumPy'],
    narrative: {
      problem:
        'Unfiltered spam clutters inboxes and masks urgent messages. Classifying free-form email text requires turning messy strings into reliable numeric features without overfitting.',
      approach:
        'Cleaned the dataset in Pandas, handled missing values, engineered a binary target label, extracted sparse token-frequency matrices using CountVectorizer, and trained a Multinomial Naive Bayes classifier.',
      result:
        'Achieved approximately 98% classification accuracy, evaluated via confusion matrix and precision/recall/F1 classification report.',
    },
    tradeoff: {
      title: 'Engineering Tradeoff',
      text: 'CountVectorizer + Multinomial Naive Bayes is fast, interpretable, and strong on bag-of-words spam signals, though it ignores word order and subtle semantic context compared to n-grams or transformer embeddings.',
    },
    visualStates: [
      { id: 'demo', label: 'Interactive Demo', note: 'Illustrative client-side keyword heuristic' },
      { id: 'pipeline', label: 'NLP Pipeline', note: '4-stage pipeline architecture diagram' },
      { id: 'metrics', label: 'Evaluation View', note: 'Verified metrics summary (raw matrix not bundled)' },
    ],
    highlights: [
      'Supervised Multinomial Naive Bayes classifier for binary Spam vs. Not Spam prediction.',
      'CountVectorizer text feature extraction converting raw emails into sparse numerical token matrices.',
      'Pandas preprocessing workflow with missing-value handling and binary target label engineering.',
      'Validated using confusion matrix and classification report metrics (precision, recall, F1-score).',
    ],
    pipelineSteps: [
      { step: '01', label: 'Tokenization', detail: 'Clean text, lowercase & split raw email into word tokens' },
      { step: '02', label: 'Feature Extraction', detail: 'CountVectorizer sparse token-frequency matrix' },
      { step: '03', label: 'Classification', detail: 'Multinomial Naive Bayes probabilistic scoring' },
      { step: '04', label: 'Prediction', detail: 'Binary Spam / Not Spam decision (~98% reported accuracy)' },
    ],
  },
  {
    id: 'personal-portfolio',
    number: '02',
    title: 'Interactive Developer Portfolio System',
    shortTitle: 'Portfolio Architecture',
    category: 'Frontend Engineering · Motion Systems',
    visualType: 'portfolio-mockup',
    metric: '60fps Canvas',
    metricCaption: 'Adaptive particle sampling & reduced-motion support',
    demoUrl: '',
    summary:
      'Monochrome editorial portfolio combining a choreographed GSAP intro timeline, a pixel-sampled HTML5 Canvas particle portrait, and responsive case-study storytelling.',
    stack: ['React', 'Vite', 'GSAP', 'HTML Canvas', 'CSS', 'JavaScript'],
    narrative: {
      problem:
        'Conventional developer portfolios read like static resume dumps and fail to communicate engineering rigor, motion sensibility, or visual restraint.',
      approach:
        'Designed a monochrome token system, built an offscreen-canvas particle engine sampling luminance/alpha from portrait PNGs with spring pointer physics, and choreographed a continuous GSAP intro with ScrollTrigger dispersion.',
      result:
        'A responsive, accessible portfolio that degrades cleanly for prefers-reduced-motion users and maintains zero React re-renders per animation frame.',
    },
    tradeoff: {
      title: 'What I Learned',
      text: 'Using 2D HTML5 Canvas with precomputed monochrome shade buckets and imperative refs kept rendering lightweight without Three.js overhead, while decoupling mouse physics from React state prevented frame drops.',
    },
    visualStates: [
      { id: 'hero-frame', label: 'Hero System', note: 'UI mockup of layered typography & particle stage' },
      { id: 'layers', label: 'Layer Stack', note: 'Z-index depth & compositor architecture' },
      { id: 'motion', label: 'Motion Spec', note: 'Choreography timing & easing curves' },
    ],
    highlights: [
      'Luminance + edge-contrast particle sampling from transparent RGBA portraits with automatic subject cropping.',
      'Continuous GSAP intro sequence with exact font-size ratio handoff from KARTHIKEYA to PORTFOLIO.',
      'Adaptive particle counts based on viewport width and navigator.hardwareConcurrency.',
      'Full keyboard accessibility, visible focus outlines, hover gating, and reduced-motion fallbacks.',
    ],
    pipelineSteps: [
      { step: '01', label: 'Design Tokens', detail: 'Monochrome contrast hierarchy & custom easing curves' },
      { step: '02', label: 'Particle Engine', detail: 'Canvas pixel sampling + spring pointer displacement' },
      { step: '03', label: 'Choreography', detail: 'GSAP intro timeline + ScrollTrigger portrait scatter' },
      { step: '04', label: 'Polish & A11y', detail: 'Reduced-motion collapse & zero-jank imperative updates' },
    ],
  },
];

export const EDUCATION = [
  {
    period: '2024 – 2028',
    institution: 'Vellore Institute of Technology – AP',
    credential: 'B.Tech in Computer Science and Engineering (Data Analytics)',
    score: 'CGPA: 8.72 / 10',
  },
  {
    period: '2021 – 2023',
    institution: 'FIITJEE Junior College, Visakhapatnam',
    credential: 'Intermediate (MPC)',
    score: '94.1%',
  },
  {
    period: 'Completed 2021',
    institution: "St. Ann's English Medium School",
    credential: 'Class X (ICSE)',
    score: '91%',
  },
];

export const CERTIFICATIONS = [
  {
    title: 'Oracle Certified Professional, Java SE 21 Developer Professional (1Z0-830)',
    issuer: 'Oracle',
    tag: 'Professional',
  },
  {
    title: 'OOPs in Java',
    issuer: 'Code360',
    tag: 'Foundations',
  },
  {
    title: 'Introduction to Python',
    issuer: 'SoloLearn',
    tag: 'Programming',
  },
  {
    title: 'MATLAB Onramp',
    issuer: 'MathWorks',
    tag: 'Computing',
  },
];

export const EXPERIENCE = [
  {
    role: 'Full-Stack Developer & Digital Marketing Expert',
    company: 'Chasing Horizons',
    location: 'Srinagar',
    period: 'December 2026 – Present',
    summary:
      'Managing full-stack web development, website optimization, local SEO, analytics, and digital marketing operations.',
  },
  {
    role: 'Full-Stack Developer',
    company: 'Yaam Web Solutions',
    location: 'Srinagar',
    period: 'April 2025 – September 2026',
    summary:
      'Engineered production multi-tenant and enterprise systems across React, Django, and FastAPI—including EduYaam School ERP, MediYaam Pharmacy Inventory, and TravYaam Travel CRM.',
  },
  {
    role: 'Full-Stack Developer (Internship)',
    company: 'Vidhyashala',
    location: 'India',
    period: 'Aug 2024 – Oct 2024',
    summary:
      'Led development of Custom CMS-Blog (Hackyyy-Blog), a blogging platform with secure authentication, metadata-rich articles, search, and avatar customization.',
  },
  {
    role: 'Digital Marketing Intern',
    company: 'Unique Traders',
    location: 'India',
    period: 'Sep 2023 – Aug 2024',
    summary:
      'Managed Facebook, Google Maps, and Business profiles; tracked analytics and optimized campaigns to boost customer engagement.',
  },
  {
    role: 'Junior Web Developer',
    company: 'Absaloot Pvt Limited',
    location: 'India',
    period: 'Apr 2023 – Oct 2023',
    summary:
      'Built a responsive e-commerce storefront and maintained the internal company website.',
  },
];

export const COMPANY_SYSTEMS = [
  {
    name: 'EduYaam',
    subtitle: 'School ERP System',
    year: '2025',
    stack: 'ReactJS · TailwindCSS · Django · SQLite · PostgreSQL',
    details:
      'Full-scale School ERP for student management, attendance, fees, staff, and academic workflows with an offline-first SQLite and cloud PostgreSQL dual-database strategy.',
    href: 'https://demo.eduyaam.com',
  },
  {
    name: 'MediYaam',
    subtitle: 'Pharmacy Inventory Software',
    year: '2025',
    stack: 'FastAPI · Python · Async REST APIs',
    details:
      'Backend-driven inventory platform managing stock levels, medicine expiry tracking, suppliers, and sales records with strict transactional integrity.',
    href: 'https://app.pharmacysoftwareindia.com/',
  },
  {
    name: 'TravYaam',
    subtitle: 'Travel CRM Software',
    year: '2025',
    stack: 'FastAPI · Python · Modular CRM Architecture',
    details:
      'Scalable CRM backend powering lead pipelines, itineraries, bookings, follow-ups, and customer communications.',
    href: 'https://app.yaamtravelcrm.com',
  },
];

export const PERSONAL_PROJECTS = [
  {
    name: 'Profiler',
    year: '2026',
    stack: 'Flask · Python',
    description: 'Download a Pinterest profile picture with a small Python and Flask utility, then check its dimensions before using it in your design.',
    details: 'Utility for downloading Pinterest profile pictures in Full HD.',
    href: 'https://github.com/geekyfaahad/Pinterest-Profile-Picture-Downloader',
  },
  {
    name: 'Awaaz',
    year: '2024',
    stack: 'FastAPI · Python · Security · Async',
    description: 'Explore a Python news aggregation API that uses FastAPI to fetch reports, filter by time and extract relevant details from each story.',
    details:
      'Async news aggregator featuring encrypted requests, timeframe filtering, and focused data parsing.',
    href: 'https://github.com/geekyfaahad/awaaz',
  },
  {
    name: 'Drive Store',
    year: '2024',
    stack: 'Firebase · JavaScript',
    description: 'Organize files and folders in a Firebase cloud drive with email verification, password recovery and folder navigation.',
    details:
      'Cloud file and folder storage with authentication, email verification, password reset, and dynamic navigation.',
    href: 'https://github.com/geekyfaahad/drive-store',
  },
  {
    name: 'Tell Weather',
    year: '2024',
    stack: 'JavaScript · Unsplash API · Weather API',
    description: 'Look up current weather conditions by city in a JavaScript app that pairs live weather data with location photography from Unsplash.',
    details:
      'Real-time weather tracker paired with city-specific photography and responsive UI.',
    href: 'https://github.com/geekyfaahad/tell-weather',
  },
];

export const SKILL_GROUPS = [
  {
    label: 'Languages',
    items: 'Python (Advanced), JavaScript (Intermediate), HTML, CSS, SQL',
  },
  {
    label: 'Frameworks & Tools',
    items: 'Flask, Django, FastAPI, React, Next.js, Tailwind CSS, Firebase, Docker, Git, PostgreSQL, MySQL, SQLite',
  },
  {
    label: 'Strengths & Growth',
    items: 'Secure Authentication, RESTful APIs, Automation, Local SEO, Analytics, Problem-Solving, End-to-End Execution',
  },
];


export type Project = {
  name: string; slug: string; year?: string; description: string; stack: string;
  href: string; category: string; image?: string; details: string;
};
export const projects: Project[] = [
  {
    name: "TravYaam", slug: "travyaam", year: "2025", category: "Travel CRM",
    image: "/Trvavel-CRM.webp", href: "https://yaamtravelcrm.com",
    stack: "FastAPI · Python · PostgreSQL · Redis",
    description: "Travel agents can plan a trip, track a lead and check each booking in one place. Each agency keeps its own client records.",
    details: "I built the backend for the travel CRM at Yaam Web Solutions. A lead can turn into a custom itinerary and several follow-ups before anyone books a trip. The API keeps that history together while separating each agency’s customer data and staff permissions."
  },
  {
    name: "Awaaz AI", slug: "awaaz-ai", category: "AI fact-checking",
    image: "/awaaz.webp", href: "https://awaaz-rag.vercel.app",
    stack: "Next.js · OpenAI · Gemini · Vector search",
    description: "Enter a claim to find news reports that cover it. Awaaz AI brings the key points together so you can check the sources.",
    details: "A claim and a headline rarely use the same words. Awaaz searches for related reporting by meaning, using embeddings to retrieve passages. The language model then works from those passages to summarize the evidence behind a claim."
  },
  {
    name: "Bill Book", slug: "bill-book", category: "Invoicing",
    image: "/bill-book.webp", href: "https://github.com/geekyfaahad/Bill-Book",
    stack: "React · Vite · TypeScript · Tailwind CSS · Zustand",
    description: "Create invoices and cash memos in the browser, keep edits through a refresh and print a clean copy for a customer.",
    details: "I wanted a short path from entering line items to printing a bill. The app keeps invoice state locally, so edits survive a refresh. Print styles turn the editable bill into a document without the surrounding controls."
  },
  ...COMPANY_SYSTEMS.slice(0, 2).map(p => ({
    ...p, slug: p.name.toLowerCase(), category: "Business software",
    description: p.name === "EduYaam"
      ? "Manage attendance, fees and student records with a school ERP that combines local SQLite storage and a PostgreSQL database in the cloud."
      : "Track medicine stock, expiry dates, suppliers and sales in a pharmacy inventory system built with FastAPI and Python.",
  })),
  ...PERSONAL_PROJECTS.map(p => ({
    ...p, slug: p.name.toLowerCase().replaceAll(" ", "-"), category: "Open source",
  })),
];

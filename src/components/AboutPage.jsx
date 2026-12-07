import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { SiteHeader } from './SiteHeader';
import { TapedPolaroid } from './TapedPolaroid';
import { JourneyDoodle } from './JourneyDoodle';

const EXPERIENCE = [
  {
    role: 'Full-Stack Developer & Marketing Manager',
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

const COMPANY_SYSTEMS = [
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

const PERSONAL_PROJECTS = [
  {
    name: 'Profiler',
    year: '2026',
    stack: 'Flask · Python',
    description: 'Utility for downloading Pinterest profile pictures in Full HD.',
    href: 'https://github.com/geekyfaahad/Pinterest-Profile-Picture-Downloader',
  },
  {
    name: 'Awaaz',
    year: '2024',
    stack: 'FastAPI · Python · Security · Async',
    description:
      'Async news aggregator featuring encrypted requests, timeframe filtering, and focused data parsing.',
    href: 'https://github.com/geekyfaahad/awaaz',
  },
  {
    name: 'Drive Store',
    year: '2024',
    stack: 'Firebase · JavaScript',
    description:
      'Cloud file and folder storage with authentication, email verification, password reset, and dynamic navigation.',
    href: 'https://github.com/geekyfaahad/drive-store',
  },
  {
    name: 'Tell Weather',
    year: '2024',
    stack: 'JavaScript · Unsplash API · Weather API',
    description:
      'Real-time weather tracker paired with city-specific photography and responsive UI.',
    href: 'https://github.com/geekyfaahad/tell-weather',
  },
];

const SKILL_GROUPS = [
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

export const AboutPage = () => {
  return (
    <main
      id="top"
      className="min-h-screen bg-gradient-to-b from-[#0a1626] via-[#0e141b] to-[#0e141b] text-white"
    >
      {/* Navigation Header */}
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-8">
        <SiteHeader active="about" />
      </div>

      {/* Bespoke Studio Desk Visual with Real Portrait Composite */}
      <section className="max-w-3xl mx-auto px-5">
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.55)] bg-[#0a1626]">
          <Image
            src="/about-desk.jpg"
            alt="Minimalist developer workspace with open engineering folio, wireframe sketches, coral fountain pen, brass ruler, and mechanical keyboard"
            fill
            priority
            quality={82}
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
          <div className="absolute left-[22.2%] top-[24%] w-[16%]">
            <TapedPolaroid
              className="w-full"
              imageFrameClassName="w-full aspect-[7/8]"
              paperClassName="p-[7%] pb-[20%]"
              tapeClassName="h-[11%] w-[44%] -top-[6%] right-[14%]"
              sizes="(max-width: 768px) 22vw, 130px"
            />
          </div>
          <p
            aria-hidden="true"
            className="hidden sm:block absolute left-[21.5%] bottom-[21.5%] text-[10px] md:text-[11px] text-stone-700/85 font-editorial italic -rotate-1 pointer-events-none select-none"
          >
            Srinagar, Kashmir · Dec 2026
          </p>
        </div>
      </section>

      {/* Main Editorial Column */}
      <article className="max-w-2xl mx-auto px-5 pt-12 pb-20">
        <header className="mb-10">
          <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-[-0.02em] text-white">
            Hi, I&apos;m Faahad Bhat
          </h1>
          <p className="mt-2 text-xs text-gray-400 font-satoshi tracking-wide">
            Faid Bilal · Full-Stack Developer &amp; Marketing Manager · Updated December 2026
          </p>

          <blockquote className="mt-8 font-editorial italic text-xl sm:text-2xl text-gray-200 leading-relaxed">
            &ldquo;Building performant web applications and automation with{' '}
            <span className="relative inline-block px-2.5 not-italic text-white">
              <span className="relative z-10">precision</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 120 44"
                fill="none"
                className="pointer-events-none absolute -inset-x-1 -inset-y-1 w-[calc(100%+8px)] h-[calc(100%+8px)] text-[#f27b53]"
                preserveAspectRatio="none"
              >
                <ellipse
                  cx="60"
                  cy="22"
                  rx="56"
                  ry="17"
                  transform="rotate(-3 60 22)"
                  stroke="currentColor"
                  strokeWidth="2.2"
                />
              </svg>
            </span>
            , clean APIs, and end-to-end execution.&rdquo;
          </blockquote>
        </header>

        {/* Narrative Bio */}
        <section className="space-y-4 text-sm sm:text-base text-gray-300 leading-relaxed font-satoshi">
          <h2 className="font-editorial text-2xl text-white font-normal tracking-tight mb-3">
            About me
          </h2>
          <p>
            <span className="font-editorial text-4xl float-left mr-2.5 mt-0.5 leading-none text-[#f27b53]">
              F
            </span>
            rom Srinagar, Kashmir, I build reliable web software across Python (Flask, Django,
            FastAPI) and JavaScript (React, Next.js). My focus sits where clean backend architecture
            meets practical product craft—secure authentication, resilient databases, automated
            workflows, and fast user interfaces.
          </p>
          <p>
            My journey into computing started early with an Advanced Diploma in Computer
            Applications in 2017, followed by Python IoT &amp; Robotics in 2020, Computer Operator and
            Programming Assistant (COPA) training at ITI Srinagar, and a Bachelor&apos;s degree in
            Mathematics and Computer Science from NIELIT. Along the way, working across engineering
            and growth taught me that great software isn&apos;t only clean on the server—it also needs
            speed, search visibility, and measurable real-world impact.
          </p>
        </section>

        {/* Taped Architecture Blueprint Cards (Visual Divider) */}
        <section aria-label="Architecture notes" className="my-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative bg-white/[0.04] border border-white/10 rounded-lg p-4 -rotate-1">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 h-3.5 w-12 rotate-2 bg-[#d69e4e]/80"
              />
              <p className="text-[11px] uppercase tracking-wider text-[#f27b53] font-satoshi">
                Dual-DB Sync
              </p>
              <p className="mt-1.5 font-editorial text-lg text-white">EduYaam ERP</p>
              <p className="mt-1 text-xs text-gray-400">
                Offline SQLite + Cloud PostgreSQL with Django REST.
              </p>
            </div>

            <div className="relative bg-white/[0.04] border border-white/10 rounded-lg p-4 rotate-1">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 h-3.5 w-12 -rotate-2 bg-[#d69e4e]/80"
              />
              <p className="text-[11px] uppercase tracking-wider text-[#f27b53] font-satoshi">
                Async Services
              </p>
              <p className="mt-1.5 font-editorial text-lg text-white">MediYaam &amp; TravYaam</p>
              <p className="mt-1 text-xs text-gray-400">
                Modular FastAPI pipelines for inventory and CRM workflows.
              </p>
            </div>

            <div className="relative bg-white/[0.04] border border-white/10 rounded-lg p-4 -rotate-1">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 h-3.5 w-12 rotate-1 bg-[#d69e4e]/80"
              />
              <p className="text-[11px] uppercase tracking-wider text-[#f27b53] font-satoshi">
                Full-Stack + Growth
              </p>
              <p className="mt-1.5 font-editorial text-lg text-white">Chasing Horizons</p>
              <p className="mt-1 text-xs text-gray-400">
                Web engineering, local SEO, analytics, and speed.
              </p>
            </div>
          </div>
        </section>

        {/* Experience Timeline */}
        <section className="mb-12">
          <h2 className="font-editorial text-2xl text-white font-normal tracking-tight mb-5">
            Experience
          </h2>
          <div className="space-y-6 border-l border-white/15 pl-5">
            {EXPERIENCE.map((item) => (
              <div key={`${item.company}-${item.period}`} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#f27b53] ring-4 ring-[#0e141b]"
                />
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="text-base font-semibold text-white font-satoshi">{item.role}</h3>
                  <span className="text-xs text-gray-400 font-satoshi">{item.period}</span>
                </div>
                <p className="text-xs text-[#f27b53] font-satoshi mt-0.5">
                  {item.company} · {item.location}
                </p>
                <p className="mt-2 text-sm text-gray-300 leading-relaxed font-satoshi">
                  {item.summary}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Projects & Production Systems */}
        <section className="mb-12">
          <h2 className="font-editorial text-2xl text-white font-normal tracking-tight mb-5">
            Projects &amp; Systems
          </h2>

          <div className="space-y-4 mb-6">
            {COMPANY_SYSTEMS.map((proj) => (
              <div
                key={proj.name}
                className="bg-white/[0.04] border border-white/10 rounded-xl p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-white font-satoshi">
                    {proj.name}{' '}
                    <span className="text-gray-400 font-normal">— {proj.subtitle}</span>
                  </h3>
                  <span className="text-xs text-gray-400 font-satoshi">{proj.year}</span>
                </div>
                <p className="text-xs text-[#f27b53] font-satoshi mt-1">{proj.stack}</p>
                <p className="mt-2 text-sm text-gray-300 leading-relaxed font-satoshi">
                  {proj.details}
                </p>
                <div className="mt-3">
                  <a
                    href={proj.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit Website — ${proj.name}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-white hover:text-[#f27b53] underline decoration-white/30 hover:decoration-[#f27b53] underline-offset-4 transition-colors font-satoshi"
                  >
                    Visit Website
                    <span aria-hidden="true">&rarr;</span>
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {PERSONAL_PROJECTS.map((proj) => (
              <div
                key={proj.name}
                className="bg-white/[0.03] border border-white/10 rounded-xl p-4 flex flex-col"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white font-satoshi">
                    {proj.name}
                  </h3>
                  <span className="text-xs text-gray-400 font-satoshi">{proj.year}</span>
                </div>
                <p className="text-[11px] text-gray-400 mt-0.5 font-satoshi">{proj.stack}</p>
                <p className="mt-2 text-xs text-gray-300 leading-relaxed font-satoshi flex-1">
                  {proj.description}
                </p>
                <div className="mt-3">
                  <a
                    href={proj.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit Website — ${proj.name}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-200 hover:text-[#f27b53] underline decoration-white/25 hover:decoration-[#f27b53] underline-offset-4 transition-colors font-satoshi"
                  >
                    Visit Website
                    <span aria-hidden="true">&rarr;</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Education, Certifications & Skills */}
        <section className="mb-12 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <h2 className="font-editorial text-2xl text-white font-normal tracking-tight mb-4">
              Education &amp; Credentials
            </h2>
            <div className="space-y-3 text-sm font-satoshi">
              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3.5">
                <p className="font-medium text-white">
                  Bachelor&apos;s in Mathematics &amp; Computer Science
                </p>
                <p className="text-xs text-gray-400 mt-0.5">NIELIT · India</p>
              </div>
              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3.5">
                <p className="font-medium text-white">
                  Computer Operator &amp; Programming Assistant (COPA)
                </p>
                <p className="text-xs text-gray-400 mt-0.5">ITI Srinagar · India</p>
              </div>
              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3.5">
                <p className="font-medium text-white">Certifications</p>
                <p className="text-xs text-gray-300 mt-1">
                  Python IoT &amp; Robotics (2020) · Advanced Diploma in Computer Applications (2017)
                </p>
              </div>
            </div>
          </div>

          <div>
            <h2 className="font-editorial text-2xl text-white font-normal tracking-tight mb-4">
              Technical Toolkit
            </h2>
            <div className="space-y-3 text-sm font-satoshi">
              {SKILL_GROUPS.map((group) => (
                <div
                  key={group.label}
                  className="bg-white/[0.03] border border-white/10 rounded-lg p-3.5"
                >
                  <p className="text-xs uppercase tracking-wider text-[#f27b53] font-medium">
                    {group.label}
                  </p>
                  <p className="text-xs text-gray-300 leading-relaxed mt-1">{group.items}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Looking Ahead / Journey Line */}
        <section className="mb-12">
          <h2 className="font-editorial text-2xl text-white font-normal tracking-tight mb-3">
            Looking ahead
          </h2>
          <p className="text-sm sm:text-base text-gray-300 leading-relaxed font-satoshi">
            Right now I&apos;m focused on building faster web products, cleaner developer tools, and
            practical AI-assisted software that solves day-to-day operational bottlenecks—bridging
            reliable backend engineering with measurable product growth.
          </p>

          <div className="mt-8">
            <JourneyDoodle showHeading={false} />
          </div>
        </section>

        {/* Closing Signature & Links */}
        <footer className="border-t border-white/10 pt-8 text-sm font-satoshi">
          <p className="text-gray-300">
            Open to collaborating on ambitious web apps, APIs, and AI-enabled products.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm">
            <a
              href="mailto:geekyfaahad@gmail.com"
              className="text-white underline decoration-white/30 hover:decoration-[#f27b53] underline-offset-4 transition-colors"
            >
              Email me
            </a>
            <a
              href="/resume.pdf"
              download="Faahad_Bhat_Resume.pdf"
              className="text-gray-300 hover:text-white underline decoration-white/25 hover:decoration-[#f27b53] underline-offset-4 transition-colors"
            >
              Download Resume (PDF)
            </a>
            <a
              href="https://github.com/geekyfaahad"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-300 hover:text-white transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/geekyfaahad/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-300 hover:text-white transition-colors"
            >
              LinkedIn
            </a>
            <Link href="/blog" className="text-gray-300 hover:text-white transition-colors">
              Blog
            </Link>
          </div>

          <div className="mt-8">
            <p className="font-editorial italic text-2xl text-white">Faahad</p>
            <p className="text-xs text-gray-400 mt-0.5">December 2026</p>
          </div>
        </footer>
      </article>
    </main>
  );
};

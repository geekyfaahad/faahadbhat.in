import React from 'react';
import { RotatingNameHeading } from './RotatingNameHeading';
import { LinkedInIcon } from './icons/LinkedInIcon';
import { GitHubIcon } from './icons/GitHubIcon';
import { EmailIcon } from './icons/EmailIcon';
import { BlogIcon } from './icons/BlogIcon';
import { LocationIcon } from './icons/LocationIcon';
import Link from 'next/link';
import Image from 'next/image';

const ICON = (name) => `/icons/tech/${name}.svg`;

const TECH_STACK_ROWS = [
  {
    title: 'Frontend',
    items: [
      { label: 'React', src: ICON('react') },
      { label: 'Next.js', src: ICON('nextjs') },
      { label: 'TypeScript', src: ICON('typescript') },
      { label: 'Tailwind', src: ICON('tailwindcss') },
    ],
  },
  {
    title: 'Backend',
    items: [
      { label: 'Python', src: ICON('python') },
      { label: 'Flask', src: ICON('flask') },
      { label: 'Django', src: ICON('django') },
      { label: 'FastAPI', src: ICON('fastapi') },
    ],
  },
  {
    title: 'Infrastructure',
    items: [
      { label: 'Docker', src: ICON('docker') },
      { label: 'PostgreSQL', src: ICON('postgresql') },
      { label: 'Redis', src: ICON('redis') },
      { label: 'Vercel', src: ICON('vercel') },
    ],
  },
  {
    title: 'AI / APIs',
    items: [
      { label: 'OpenAI', src: ICON('openai') },
      { label: 'Gemini', src: ICON('gemini') },
      {
        label: 'RAG Systems',
        src: ICON('langchain'),
        title: 'RAG — retrieval-augmented generation (e.g. LangChain-style stacks)',
      },
    ],
  },
];

const TechBadge = ({ label, src, title: titleAttr }) => (
  <span
    title={titleAttr ?? label}
    className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-gray-200 text-xs sm:text-sm font-satoshi"
  >
    <img
      src={src}
      alt=""
      width={22}
      height={22}
      className="h-5 w-5 sm:h-6 sm:w-6 object-contain shrink-0"
      decoding="async"
    />
    <span className="font-medium">{label}</span>
  </span>
);

export const HomePage = () => {
  return (
      <main className="min-h-screen bg-gradient-to-b from-[#0a1626] via-[#0e141b] to-[#0e141b] text-white flex items-center justify-center p-5">
        <div className="text-center max-w-4xl w-full">
          <Image
            src="/faahad.webp"
            alt="Portrait of Faahad Bhat"
            width={128}
            height={128}
            priority
            fetchPriority="high"
            className="w-32 h-32 rounded-full object-cover mb-4 mx-auto grayscale-0 transition-all duration-300"
          />
          
          <RotatingNameHeading />
          
          <p className="text-gray-400 text-sm mt-2 mb-4 flex items-center justify-center gap-1 font-syne">
            <LocationIcon />
            Kashmir
          </p>
          
          <p className="text-gray-300 text-base mb-8 max-w-2xl mx-auto leading-relaxed font-syne">
            Full-Stack Developer building scalable SaaS platforms, AI-powered systems, and high-performance APIs.
            Experienced with React, Next.js, Python, and cloud infrastructure, building products used by real users.
          </p>

          {/* Metrics
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-sm hover:shadow-lg hover:shadow-blue-900/30 transition-all duration-300">
              <p className="text-xl font-semibold">15+</p>
              <p className="text-xs text-gray-400">Web apps built</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-sm hover:shadow-lg hover:shadow-blue-900/30 transition-all duration-300">
              <p className="text-xl font-semibold">3</p>
              <p className="text-xs text-gray-400">Production SaaS systems</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-sm hover:shadow-lg hover:shadow-blue-900/30 transition-all duration-300">
              <p className="text-xl font-semibold">100k+</p>
              <p className="text-xs text-gray-400">API requests processed</p>
            </div>
          </div> */}

          {/* What I Build */}
          {/* <div className="mb-10 text-left bg-white/5 border border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold mb-3 text-white text-center">What I Build</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-300">
              <p>• SaaS platforms</p>
              <p>• AI-powered applications</p>
              <p>• High-performance APIs</p>
              <p>• Developer tools</p>
              <p>• Automation systems</p>
            </div>
          </div> */}

          {/* Tech Stack */}
          <div className="mb-10 text-center bg-white/5 border border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold mb-4 text-white">Tech Stack</h2>
            <div className="space-y-5 text-sm">
              {TECH_STACK_ROWS.map((row) => (
                <div key={row.title}>
                  <p className="text-white font-medium mb-2 font-satoshi">{row.title}</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {row.items.map((item) => (
                      <TechBadge
                        key={item.label}
                        label={item.label}
                        src={item.src}
                        title={item.title}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Engineering Focus */}
          {/* <div className="mb-10 text-left bg-white/5 border border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold mb-3 text-white text-center">Engineering Focus</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-300">
              <p>• Scalable API design</p>
              <p>• Async processing pipelines</p>
              <p>• Distributed systems thinking</p>
              <p>• AI integrations and RAG systems</p>
              <p>• Multi-tenant SaaS architecture</p>
            </div>
          </div> */}

          {/* Projects Section */}
          <div className="mb-10">
            <h2 className="text-lg font-semibold mb-3 text-white">Featured Projects</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* <div className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg p-4 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-blue-900/30 text-left h-full flex flex-col">
                <h3 className="text-sm font-semibold text-white mb-1">Awaaz</h3>
                <p className="text-xs text-gray-400 mb-2">Async News Aggregator</p>
                <p className="text-xs text-gray-300 mb-2">Python • FastAPI • React • Redis</p>
                <p className="text-xs text-gray-400 mb-3">RSS aggregation, article extraction, async processing, summarization</p>
                <div className="mt-auto flex gap-2">
                  <a href="https://awaaz-news.vercel.app" target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors">Live Demo</a>
                  <a href="https://github.com/geekyfaahad/awaaz" target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors">Source Code</a>
                </div>
              </div> */}

              <div className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-blue-900/30 text-left h-full flex flex-col">
                <div className="relative w-full aspect-video border-b border-white/10">
                  <Image
                    src="/bill-book.webp"
                    alt="Bill Book invoice and dashboard screenshot"
                    fill
                    quality={70}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-top"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="text-sm font-semibold text-white mb-1">Bill Book</h3>
                  <p className="text-xs text-gray-400 mb-2">Invoice and cash memo system</p>
                  <p className="text-xs text-gray-300 mb-2">React • Vite • TypeScript • Tailwind • Zustand</p>
                  <p className="text-xs text-gray-400 mb-3">Invoices, dashboard, customers and line items, tax/discount, print-ready layouts, local persistence</p>
                  <div className="mt-auto flex flex-wrap gap-2">
                    <a href="https://github.com/geekyfaahad/Bill-Book" target="_blank" rel="noopener noreferrer" aria-label="Bill Book — Live Demo & Documentation" className="text-xs px-3 py-1 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors">Live Demo</a>
                    <a href="https://github.com/geekyfaahad/Bill-Book" target="_blank" rel="noopener noreferrer" aria-label="Bill Book — Source Code on GitHub" className="text-xs px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors">Source Code</a>
                  </div>
                </div>
              </div>

              <div className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-blue-900/30 text-left h-full flex flex-col">
                <div className="relative w-full aspect-video border-b border-white/10">
                  <Image
                    src="/Trvavel-CRM.webp"
                    alt="Travel CRM booking dashboard screenshot"
                    fill
                    quality={70}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-top"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="text-sm font-semibold text-white mb-1">Travel CRM</h3>
                  <p className="text-xs text-gray-400 mb-2">Multi-tenant SaaS</p>
                  <p className="text-xs text-gray-300 mb-2">Next.js • PostgreSQL • Redis</p>
                  <p className="text-xs text-gray-400 mb-3">Auth, role management, booking workflows, tenant isolation</p>
                  <div className="mt-auto flex gap-2">
                    <a href="https://yaamtravelcrm.com" target="_blank" rel="noopener noreferrer" aria-label="Travel CRM — Live Demo" className="text-xs px-3 py-1 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors">Live Demo</a>
                    <a href="https://github.com/geekyfaahad" target="_blank" rel="noopener noreferrer" aria-label="Travel CRM — Source Code on GitHub" className="text-xs px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors">Source Code</a>
                  </div>
                </div>
              </div>

              <div className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-blue-900/30 text-left h-full flex flex-col">
                <div className="relative w-full aspect-video border-b border-white/10">
                  <Image
                    src="/awaaz.webp"
                    alt="AI Fact News Checker app screenshot"
                    fill
                    quality={70}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-top"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="text-sm font-semibold text-white mb-1">AI Fact News Checker</h3>
                  <p className="text-xs text-gray-400 mb-2">RAG-based AI app</p>
                  <p className="text-xs text-gray-300 mb-2">OpenAI • Gemini • Vector DB • NextJS</p>
                  <p className="text-xs text-gray-400 mb-3">Semantic search, embeddings, long-form AI summarization</p>
                  <div className="mt-auto flex gap-2">
                    <a href="https://awaaz-rag.vercel.app" target="_blank" rel="noopener noreferrer" aria-label="AI Fact News Checker — Live Demo" className="text-xs px-3 py-1 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors">Live Demo</a>
                    <a href="https://github.com/geekyfaahad/Awaaz-RAG" target="_blank" rel="noopener noreferrer" aria-label="AI Fact News Checker — Source Code on GitHub" className="text-xs px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors">Source Code</a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* GitHub and Writing */}
          {/* <div className="mb-10 grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            <a
              href="https://github.com/geekyfaahad"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-colors hover:shadow-lg"
            >
              <h3 className="text-sm font-semibold text-white mb-1">GitHub Activity</h3>
              <p className="text-xs text-gray-400 mb-3">Top languages, streaks, and contribution activity</p>
              <div className="space-y-2 text-xs">
                <a href="https://github.com/geekyfaahad?tab=repositories" target="_blank" rel="noopener noreferrer" className="block text-blue-300 hover:text-blue-200">View Public Repositories</a>
                <a href="https://github.com/geekyfaahad?tab=stars" target="_blank" rel="noopener noreferrer" className="block text-blue-300 hover:text-blue-200">View Starred Projects</a>
                <a href="https://github.com/geekyfaahad" target="_blank" rel="noopener noreferrer" className="block text-blue-300 hover:text-blue-200">View Contribution Activity</a>
              </div>
            </a>
            <Link
              href="/blog"
              className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-colors hover:shadow-lg"
            >
              <h3 className="text-sm font-semibold text-white mb-1">Writing & Blog</h3>
              <p className="text-xs text-gray-400 mb-2">Recent technical writing</p>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Building an Async News Aggregator with FastAPI</li>
                <li>• Designing a Multi-Tenant SaaS Architecture</li>
                <li>• How RAG Systems Work in Production</li>
              </ul>
            </Link>
          </div> */}

          {/* Currently Building */}
          {/* <div className="mb-10 text-left bg-white/5 border border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold mb-3 text-white text-center">Currently Building</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-300">
              <p>• AI-powered developer tools</p>
              <p>• Advanced RAG pipelines</p>
              <p>• Scalable SaaS platforms</p>
            </div>
          </div> */}

          {/* Primary CTA */}
          <div className="flex flex-wrap justify-center gap-3 text-sm mb-10">
            <a
              href="#contact"
              className="bg-blue-600 hover:bg-blue-700 hover:-translate-y-0.5 text-white px-4 py-2 rounded-full transition-all duration-200"
            >
              Contact Me
            </a>
            <a
              href="https://github.com/geekyfaahad"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white/10 hover:bg-white/20 hover:-translate-y-0.5 text-white px-4 py-2 rounded-full flex items-center gap-2 transition-all duration-200"
            >
              <GitHubIcon />
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/geekyfaahad/"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white/10 hover:bg-white/20 hover:-translate-y-0.5 text-white px-4 py-2 rounded-full flex items-center gap-2 transition-all duration-200"
            >
              <LinkedInIcon />
              LinkedIn
            </a>
            <a
              href="mailto:geekyfaahad@gmail.com"
              className="bg-white/10 hover:bg-white/20 hover:-translate-y-0.5 text-white px-4 py-2 rounded-full flex items-center gap-2 transition-all duration-200"
            >
              <EmailIcon />
              Email
            </a>
            <a
              href="/resume.pdf"
              download="Faahad_Bhat_Resume.pdf"
              className="bg-white/10 hover:bg-white/20 hover:-translate-y-0.5 text-white px-4 py-2 rounded-full transition-all duration-200"
            >
              Download Resume (PDF)
            </a>
            <Link
              href="/blog"
              className="bg-white/10 hover:bg-white/20 hover:-translate-y-0.5 text-white px-4 py-2 rounded-full flex items-center gap-2 transition-all duration-200"
            >
              <BlogIcon />
              Blog
            </Link>
          </div>

          {/* Contact */}
          <div id="contact" className="bg-white/5 border border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold mb-2">Let's Build Something</h2>
            <p className="text-sm text-gray-400 mb-4">
              If you want to collaborate or hire me for a project, reach out directly.
            </p>
            <div className="flex flex-wrap justify-center gap-3 text-sm">
              <a href="mailto:geekyfaahad@gmail.com" className="text-blue-300 hover:text-blue-200">geekyfaahad@gmail.com</a>
              <span className="text-gray-600">•</span>
              <a href="https://github.com/geekyfaahad" target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:text-blue-200">GitHub</a>
              <span className="text-gray-600">•</span>
              <a href="https://www.linkedin.com/in/geekyfaahad/" target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:text-blue-200">LinkedIn</a>
            </div>
            <p className="text-xs text-gray-400 mt-4">
              Outside of coding, I enjoy exploring AI systems, reading and learning about software engineering fundamentals, and building experimental developer tools.
            </p>
          </div>
        </div>
      </main>
  );
}; 
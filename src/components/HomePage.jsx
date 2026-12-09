import React from 'react';
import { SiteHeader } from './SiteHeader';
import { TapedPolaroid } from './TapedPolaroid';
import { JourneyDoodle } from './JourneyDoodle';
import { LocationIcon } from './icons/LocationIcon';

export const HomePage = () => {
  return (
    <main
      id="top"
      className="min-h-screen bg-gradient-to-b from-[#0a1626] via-[#0e141b] to-[#0e141b] text-white"
    >
      {/* First Viewport Frame */}
      <section className="min-h-screen flex flex-col justify-between max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-10">
        <SiteHeader active="home" />

        <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
          <TapedPolaroid className="mb-7" />

          <h1 className="font-editorial text-4xl sm:text-5xl md:text-[3.5rem] leading-[1.15] tracking-[-0.02em] font-normal text-white max-w-3xl mx-auto">
            I&apos;m Faahad, a{' '}
            <span className="relative inline-block px-1.5">
              <span className="relative z-10">developer</span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-1 sm:bottom-1.5 h-3.5 sm:h-4 -rotate-1 rounded-sm bg-[#c2410c]/85"
              />
            </span>{' '}
            and AI engineer, building scalable SaaS and AI systems.
          </h1>

          <p className="mt-5 text-sm sm:text-base text-gray-300 flex items-center justify-center flex-wrap gap-x-1.5 gap-y-1 font-satoshi">
            <span>Currently based in</span>
            <span className="inline-flex items-center gap-1 text-white font-medium">
              <LocationIcon className="w-4 h-4 text-[#f27b53]" />
              Kashmir.
            </span>
            {/* <span>
              Full-Stack Developer at{' '}
              <strong className="font-semibold text-white">Yaam Web Solutions</strong>.
            </span> */}
          </p>

          <div className="mt-5 flex items-center justify-center gap-5 text-sm font-satoshi">
            <a
              href="mailto:geekyfaahad@gmail.com"
              className="text-gray-200 hover:text-white underline decoration-white/30 hover:decoration-[#f27b53] underline-offset-4 transition-colors"
            >
              Email me
            </a>
          </div>
        </div>

        <div aria-hidden="true" className="h-6" />
      </section>

      <div className="text-center max-w-4xl mx-auto px-5 pb-16 w-full space-y-14">
        <JourneyDoodle />

        {/* Contact */}
        <div
          id="contact"
          className="bg-white/5 border border-white/10 rounded-xl p-6 backdrop-blur-sm"
        >
          <h2 className="text-lg font-semibold mb-2">Let&apos;s Build Something</h2>
          <p className="text-sm text-gray-400 mb-4">
            If you want to collaborate or hire me for a project, reach out directly.
          </p>
          <div className="flex flex-wrap justify-center gap-3 text-sm">
            <a href="mailto:geekyfaahad@gmail.com" className="text-blue-300 hover:text-blue-200">
              geekyfaahad@gmail.com
            </a>
            <span className="text-gray-600">•</span>
            <a
              href="https://github.com/geekyfaahad"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-300 hover:text-blue-200"
            >
              GitHub
            </a>
            <span className="text-gray-600">•</span>
            <a
              href="https://www.linkedin.com/in/geekyfaahad/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-300 hover:text-blue-200"
            >
              LinkedIn
            </a>
          </div>
          <p className="text-xs text-gray-400 mt-4">
            Outside of coding, I enjoy exploring AI systems, reading and learning about software
            engineering fundamentals, and building experimental developer tools.
          </p>
        </div>
      </div>
    </main>
  );
};

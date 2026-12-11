import React from 'react';
import Link from 'next/link';
import { DoodleLogo } from './DoodleLogo';
import { GitHubIcon } from './icons/GitHubIcon';
import { LinkedInIcon } from './icons/LinkedInIcon';
import { EmailIcon } from './icons/EmailIcon';

const ActiveSquiggle = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 46 6"
    fill="none"
    className="w-full h-1.5 absolute left-0 bottom-0 text-[#f27b53]"
    preserveAspectRatio="none"
  >
    <path
      d="M1 3.5C6 1 11 5.5 16 3C21 0.5 26 5.5 31 3C36 0.5 41 5 45 2.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const SiteHeader = ({ active = 'home' }) => {
  const navItems = [
    { key: 'home', label: 'Home', href: '/' },
    { key: 'blog', label: 'Blog', href: '/blog' },
    { key: 'tools', label: 'Tools', href: '/tools' },
    { key: 'about', label: 'About', href: '/about' },
  ];

  return (
    <header className="w-full flex items-center justify-between gap-4">
      <DoodleLogo />

      <nav aria-label="Primary" className="flex items-center gap-5 sm:gap-7 text-sm font-satoshi">
        {navItems.map((item) => {
          const isActive = active === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={
                isActive
                  ? 'relative text-white font-medium pb-1.5'
                  : 'text-gray-300 hover:text-white transition-colors pb-1.5'
              }
            >
              {item.label}
              {isActive && <ActiveSquiggle />}
            </Link>
          );
        })}
      </nav>

      <div className="hidden sm:flex items-center gap-3.5 text-gray-300">
        <a
          href="https://github.com/geekyfaahad"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          className="hover:text-white transition-colors"
        >
          <GitHubIcon className="w-[18px] h-[18px]" />
        </a>
        <a
          href="https://www.linkedin.com/in/geekyfaahad/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
          className="hover:text-white transition-colors"
        >
          <LinkedInIcon className="w-[18px] h-[18px]" />
        </a>
        <a
          href="mailto:geekyfaahad@gmail.com"
          aria-label="Email"
          className="hover:text-white transition-colors"
        >
          <EmailIcon className="w-[18px] h-[18px]" />
        </a>
      </div>
      <div aria-hidden="true" className="w-[36px] sm:hidden" />
    </header>
  );
};

'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';

const F_BUBBLES = [
  { cx: 9.2, cy: 25.4, r: 2.3, delay: '0ms' },
  { cx: 9.1, cy: 20.4, r: 1.9, delay: '55ms' },
  { cx: 9.3, cy: 15.6, r: 2.5, delay: '110ms' },
  { cx: 9.3, cy: 10.6, r: 1.9, delay: '165ms' },
  { cx: 9.4, cy: 7.0, r: 2.4, delay: '220ms' },
  { cx: 14.3, cy: 6.7, r: 2.0, delay: '265ms' },
  { cx: 19.1, cy: 6.8, r: 2.4, delay: '310ms' },
  { cx: 23.4, cy: 6.6, r: 2.1, delay: '355ms' },
  { cx: 14.5, cy: 15.6, r: 2.1, delay: '240ms' },
  { cx: 19.6, cy: 15.5, r: 2.0, delay: '295ms' },
];

const STEM_AND_TOP =
  'M9.2 25.8 C9.4 19.5 9.0 13.0 9.4 7.0 C14.0 6.5 18.8 6.8 23.6 6.6';
const MID_ARM = 'M9.4 15.8 C13.2 15.5 16.5 15.8 19.8 15.5';

export const DoodleLogo = () => {
  const [cycle, setCycle] = useState(0);
  const lastTriggerRef = useRef(0);

  const replay = () => {
    const now = Date.now();
    if (now - lastTriggerRef.current < 1200) return;
    lastTriggerRef.current = now;
    setCycle((c) => c + 1);
  };

  return (
    <Link
      href="/"
      aria-label="Faahad Bhat Home"
      onMouseEnter={replay}
      onFocus={replay}
      className="text-[#f27b53] hover:opacity-90 transition-opacity inline-flex items-center p-1 -m-1"
    >
      <svg
        key={cycle}
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        className="doodle-logo"
        aria-hidden="true"
      >
        {/* Faint hand-drawn sketch path during bubble inflation */}
        <g className="doodle-ghost">
          <path
            d={STEM_AND_TOP}
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={MID_ARM}
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>

        {/* Puffed coral ink bubbles positioned along the F path */}
        {F_BUBBLES.map((b, idx) => (
          <circle
            key={idx}
            cx={b.cx}
            cy={b.cy}
            r={b.r}
            fill="currentColor"
            className="doodle-bubble"
            style={{ animationDelay: b.delay }}
          />
        ))}

        {/* Smooth ink sweep connecting the bubbles into the crisp F doodle */}
        <path
          d={STEM_AND_TOP}
          pathLength="100"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="doodle-stroke"
        />
        <path
          d={MID_ARM}
          pathLength="100"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          className="doodle-stroke doodle-stroke-arm"
        />
      </svg>
    </Link>
  );
};

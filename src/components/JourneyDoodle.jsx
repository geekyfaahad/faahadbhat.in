import React from 'react';

const JOURNEY_PATH =
  'M 36 74 C 60 66, 78 62, 98 62 C 150 62, 185 102, 235 102 C 290 102, 325 48, 380 48 C 475 48, 560 88, 548 138 C 536 188, 460 220, 375 204 C 295 186, 222 146, 168 162 C 115 178, 108 242, 166 248 C 184 250, 194 248, 205 246 C 272 234, 322 272, 375 268 C 455 264, 515 268, 565 268';

const MILESTONES = [
  { x: 98, y: 62, lx: 103, ly: 48, label: '2017 ADCA' },
  { x: 235, y: 102, lx: 242, ly: 88, label: '2020 Python IoT' },
  { x: 380, y: 48, lx: 384, ly: 34, label: 'Apr 2023 Absaloot' },
  { x: 504.1, y: 74.25, lx: 514, ly: 66, label: 'Sep 2023 Unique Traders' },
  { x: 548, y: 138, lx: 558, ly: 134, label: 'Aug 2024 Vidhyashala' },
  { x: 375, y: 204, lx: 375, ly: 188, anchor: 'middle', label: 'Apr 2025 Yaam Web Solutions' },
  { x: 205, y: 246, lx: 210, ly: 232, label: '2026 Profiler & Open Source' },
  { x: 375, y: 268, lx: 375, ly: 294, anchor: 'middle', label: 'Dec 2026 Chasing Horizons' },
];

export const JourneyDoodle = ({ showHeading = true }) => {
  return (
    <section aria-labelledby={showHeading ? 'how-i-got-here' : undefined} className="w-full">
      {showHeading && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6 text-left">
          <h2
            id="how-i-got-here"
            className="font-editorial text-2xl sm:text-3xl text-white font-normal tracking-tight"
          >
            How I got here
          </h2>
          <p className="text-xs sm:text-sm text-gray-400 font-satoshi">
            Srinagar, Kashmir · 2017 – Present
          </p>
        </div>
      )}

      <div className="w-full overflow-x-auto sm:overflow-visible">
        <svg
          viewBox="0 0 700 315"
          fill="none"
          role="img"
          aria-label="Timeline path from 2017 ADCA through Python IoT, Absaloot, Unique Traders, Vidhyashala, Yaam Web Solutions, Profiler, and Chasing Horizons"
          className="w-full min-w-[540px] sm:min-w-0 h-auto"
        >
          {/* Winding journey path */}
          <path
            d={JOURNEY_PATH}
            stroke="#5b7182"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Animated glowing light traveling along the path to the finish */}
          <g>
            <circle cx="0" cy="0" r="10" fill="#f27b53" opacity="0.26" />
            <circle cx="0" cy="0" r="4.5" fill="#f27b53" />
            <animateMotion dur="6.5s" repeatCount="indefinite" path={JOURNEY_PATH} />
            <animate
              attributeName="opacity"
              values="0;1;1;0"
              keyTimes="0;0.06;0.92;1"
              dur="6.5s"
              repeatCount="indefinite"
            />
          </g>

          {/* Coral X milestone markers + italic labels */}
          {MILESTONES.map((m) => (
            <g key={m.label}>
              <path
                d={`M ${m.x - 4} ${m.y - 4} L ${m.x + 4} ${m.y + 4} M ${m.x + 4} ${m.y - 4} L ${m.x - 4} ${m.y + 4}`}
                stroke="#f27b53"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <text
                x={m.lx}
                y={m.ly}
                textAnchor={m.anchor ?? 'start'}
                fill="#cbd5e1"
                fontSize="12.5"
                fontStyle="italic"
                className="font-editorial"
              >
                {m.label}
              </text>
            </g>
          ))}

          {/* Finish flag */}
          <path
            d="M 565 268 V 240"
            stroke="#f27b53"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M 565 240 L 589 247.5 L 565 255 Z" fill="#f27b53" />
          <text
            x="565"
            y="294"
            textAnchor="middle"
            fill="#f27b53"
            fontSize="13"
            fontStyle="italic"
            className="font-editorial"
          >
            Now, still building.
          </text>
        </svg>
      </div>
    </section>
  );
};

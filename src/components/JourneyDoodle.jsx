import React from 'react';

const TIMELINE_LABELS = [
  '2017 ADCA',
  '2020 Python IoT',
  'Apr 2023 Absaloot',
  'Sep 2023 Unique Traders',
  'Aug 2024 Vidhyashala',
  'Apr 2025 Yaam Web Solutions',
  '2026 Profiler & Open Source',
  'Dec 2026 Chasing Horizons',
];

const DESKTOP_SPEC = {
  viewBox: '0 0 700 315',
  className: 'hidden sm:block w-full h-auto',
  path: 'M 36 74 C 60 66, 78 62, 98 62 C 150 62, 185 102, 235 102 C 290 102, 325 48, 380 48 C 475 48, 560 88, 548 138 C 536 188, 460 220, 375 204 C 295 186, 222 146, 168 162 C 115 178, 108 242, 166 248 C 184 250, 194 248, 205 246 C 272 234, 322 272, 375 268 C 455 264, 515 268, 565 268',
  fontSize: 12.5,
  flag: { x: 565, y: 268, labelX: 565, labelY: 294, labelAnchor: 'middle', fontSize: 13 },
  points: [
    { x: 98, y: 62, lx: 103, ly: 48 },
    { x: 235, y: 102, lx: 242, ly: 88 },
    { x: 380, y: 48, lx: 384, ly: 34 },
    { x: 504.1, y: 74.25, lx: 514, ly: 66 },
    { x: 548, y: 138, lx: 558, ly: 134 },
    { x: 375, y: 204, lx: 375, ly: 188, anchor: 'middle' },
    { x: 205, y: 246, lx: 210, ly: 232 },
    { x: 375, y: 268, lx: 375, ly: 294, anchor: 'middle' },
  ],
};

const MOBILE_SPEC = {
  viewBox: '0 0 340 495',
  className: 'block sm:hidden w-full h-auto',
  path: 'M 42 18 C 42 30, 44 38, 46 46 C 49 66, 74 78, 74 98 C 74 118, 40 130, 40 150 C 40 170, 76 182, 76 202 C 76 222, 42 234, 42 254 C 42 274, 74 286, 74 306 C 74 326, 40 338, 40 358 C 40 378, 72 390, 72 410 C 72 434, 56 446, 56 468',
  fontSize: 13.5,
  flag: { x: 56, y: 468, labelX: 88, labelY: 466, labelAnchor: 'start', fontSize: 14 },
  points: [
    { x: 46, y: 46, lx: 62, ly: 50 },
    { x: 74, y: 98, lx: 90, ly: 102 },
    { x: 40, y: 150, lx: 56, ly: 154 },
    { x: 76, y: 202, lx: 92, ly: 206 },
    { x: 42, y: 254, lx: 58, ly: 258 },
    { x: 74, y: 306, lx: 90, ly: 310 },
    { x: 40, y: 358, lx: 56, ly: 362 },
    { x: 72, y: 410, lx: 88, ly: 414 },
  ],
};

const JourneySvg = ({ spec }) => (
  <svg
    viewBox={spec.viewBox}
    fill="none"
    role="img"
    aria-label="Timeline path from 2017 ADCA through Python IoT, Absaloot, Unique Traders, Vidhyashala, Yaam Web Solutions, Profiler, and Chasing Horizons"
    className={spec.className}
  >
    <path
      d={spec.path}
      stroke="#5b7182"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    <g>
      <circle cx="0" cy="0" r="10" fill="#f27b53" opacity="0.26" />
      <circle cx="0" cy="0" r="4.5" fill="#f27b53" />
      <animateMotion dur="6.5s" repeatCount="indefinite" path={spec.path} />
      <animate
        attributeName="opacity"
        values="0;1;1;0"
        keyTimes="0;0.06;0.92;1"
        dur="6.5s"
        repeatCount="indefinite"
      />
    </g>

    {spec.points.map((pt, i) => (
      <g key={TIMELINE_LABELS[i]}>
        <path
          d={`M ${pt.x - 4} ${pt.y - 4} L ${pt.x + 4} ${pt.y + 4} M ${pt.x + 4} ${pt.y - 4} L ${pt.x - 4} ${pt.y + 4}`}
          stroke="#f27b53"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <text
          x={pt.lx}
          y={pt.ly}
          textAnchor={pt.anchor ?? 'start'}
          fill="#cbd5e1"
          fontSize={spec.fontSize}
          fontStyle="italic"
          className="font-editorial"
        >
          {TIMELINE_LABELS[i]}
        </text>
      </g>
    ))}

    <path
      d={`M ${spec.flag.x} ${spec.flag.y} V ${spec.flag.y - 28}`}
      stroke="#f27b53"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d={`M ${spec.flag.x} ${spec.flag.y - 28} L ${spec.flag.x + 24} ${spec.flag.y - 20.5} L ${spec.flag.x} ${spec.flag.y - 13} Z`}
      fill="#f27b53"
    />
    <text
      x={spec.flag.labelX}
      y={spec.flag.labelY}
      textAnchor={spec.flag.labelAnchor}
      fill="#f27b53"
      fontSize={spec.flag.fontSize}
      fontStyle="italic"
      className="font-editorial"
    >
      Now, still building.
    </text>
  </svg>
);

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

      <div className="w-full">
        <JourneySvg spec={MOBILE_SPEC} />
        <JourneySvg spec={DESKTOP_SPEC} />
      </div>
    </section>
  );
};

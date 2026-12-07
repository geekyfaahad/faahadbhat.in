import React from 'react';
import Image from 'next/image';

export const TapedPolaroid = ({
  className = '',
  imageFrameClassName = 'w-24 h-28 sm:w-28 sm:h-32',
  paperClassName = 'p-2 pb-6 sm:p-2.5 sm:pb-7',
  tapeClassName = 'h-4 w-11',
  sizes = '112px',
}) => (
  <div className={`relative inline-block -rotate-3 select-none ${className}`}>
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute -top-2.5 right-3 z-20 rotate-[26deg] bg-[#d69e4e]/85 border-x border-black/10 shadow-sm ${tapeClassName}`}
    />
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute -bottom-2 left-2.5 z-20 -rotate-[22deg] bg-[#d69e4e]/85 border-x border-black/10 shadow-sm ${tapeClassName}`}
    />
    <div
      className={`bg-[#f4f1ea] rounded-[2px] shadow-[0_14px_30px_rgba(0,0,0,0.45)] border border-black/10 ${paperClassName}`}
    >
      <div
        className={`relative overflow-hidden bg-neutral-900 border border-black/15 ${imageFrameClassName}`}
      >
        <Image
          src="/faahad.webp"
          alt="Portrait of Faahad Bhat"
          fill
          priority
          fetchPriority="high"
          sizes={sizes}
          className="object-cover object-top grayscale contrast-125 brightness-95 sepia-[.08]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_18px_rgba(0,0,0,0.35)]"
        />
      </div>
    </div>
  </div>
);

'use client';

import React, { useEffect, useState } from 'react';

const NAME_ROTATION_MS = 2500;

/** Same person; script / locale rotates for the hero heading. */
const NAME_VARIANTS = [
  { text: 'Faahad Bhat', lang: 'en', dir: 'ltr' },
  { text: 'فاہد بھٹ', lang: 'ur', dir: 'rtl' },
  { text: 'فٲہٲدٕ بٲٹٕ', lang: 'ks', dir: 'rtl' },
  { text: 'फ़ाहाद भट', lang: 'hi', dir: 'ltr' },
  { text: 'Faahad Bhat', lang: 'id', dir: 'ltr' },
];

export const RotatingNameHeading = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(
      () => setIndex((i) => (i + 1) % NAME_VARIANTS.length),
      NAME_ROTATION_MS
    );
    return () => clearInterval(id);
  }, []);

  const { text, lang, dir } = NAME_VARIANTS[index];

  return (
    <h1 className="text-xl font-semibold min-h-[1.75rem] flex items-center justify-center" lang={lang} dir={dir}>
      {text}
    </h1>
  );
};

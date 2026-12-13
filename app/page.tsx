import { origin, publisher } from "../lib/blogUrls";
import type { Metadata } from "next";
import { HomePage } from "../src/components/HomePage";

export const metadata: Metadata = {
  title: "Faahad Bhat — Full Stack Developer | React, Python, AI Systems",
  description:
    "Portfolio of Faahad Bhat, full-stack developer specializing in SaaS platforms, AI integrations, and scalable web applications using React, Next.js, and Python.",
  keywords:
    "Full Stack Developer, Python Developer, React Developer, Flask, Django, JavaScript, Web Development, Kashmir, India, Geeky Faahad, Faahad Bhat",
  authors: [{ name: "Faahad Bhat" }],
  alternates: {
    canonical: "https://faahadbhat.com/",
  },
  openGraph: {
    type: "website",
    url: "https://faahadbhat.com/",
    title: "Faahad Bhat — Full Stack Developer | React, Python, AI Systems",
    description:
      "Portfolio of Faahad Bhat, full-stack developer specializing in SaaS platforms, AI integrations, and scalable web applications using React, Next.js, and Python.",
    siteName: "Geeky Faahad Portfolio",
    locale: "en_US",
    images: [
      {
        url: "https://faahadbhat.com/faahad.webp",
        width: 256,
        height: 256,
        alt: "Portrait of Faahad Bhat - Full Stack Developer",
        type: "image/webp",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Faahad Bhat — Full Stack Developer | React, Python, AI Systems",
    description:
      "Portfolio of Faahad Bhat, full-stack developer specializing in SaaS platforms, AI integrations, and scalable web applications using React, Next.js, and Python.",
    creator: "@faahadbhat",
    site: "@faahadbhat",
    images: ["https://faahadbhat.com/faahad.webp"],
  },
  other: {
    "geo.region": "IN-JK",
    "geo.placename": "Kashmir, India",
    "application-name": "Geeky Faahad Portfolio",
    "apple-mobile-web-app-title": "Geeky Faahad",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
    "mobile-web-app-capable": "yes",
    "format-detection": "telephone=no",
  },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Faahad Bhat",
  alternateName: "Geeky Faahad",
  jobTitle: "Full Stack Developer",
  description:
    "Full-Stack Developer specializing in SaaS platforms, AI integrations, and scalable web applications with React, Next.js, and Python.",
  url: "https://faahadbhat.com/",
  image: "https://faahadbhat.com/faahad.webp",
  sameAs: [
    "https://twitter.com/faahadbhat",
    "https://instagram.com/geekyfaahad",
    "https://www.linkedin.com/in/geekyfaahad/",
    "https://github.com/geekyfaahad",
  ],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Kashmir",
    addressCountry: "IN",
  },
  knowsAbout: [
    "Python",
    "JavaScript",
    "React",
    "Flask",
    "Django",
    "Full Stack Development",
    "RESTful APIs",
    "Authentication Systems",
    "Web Development",
    "Automation",
  ],
  worksFor: {
    "@type": "Organization",
    name: "Chasing Horizons",
  },
  knowsLanguage: ["English", "Hindi", "Kashmiri"],
  nationality: "Indian",
};

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context":"https://schema.org", "@type":"WebSite", url:origin, name:publisher.name, publisher, keywords:metadata.keywords,
      }) }} />
      <HomePage />
    </>
  );
}

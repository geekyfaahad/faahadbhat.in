import type { Metadata } from "next";
import { AboutPage } from "../../src/components/AboutPage";

export const metadata: Metadata = {
  title: "About — Faahad Bhat | Full-Stack Developer & AI Engineer",
  description:
    "Background, experience, systems built, and technical skills of Faahad Bhat (Faid Bilal) — Full-Stack Developer based in Srinagar, Kashmir.",
  alternates: {
    canonical: "https://faahadbhat.com/about",
  },
  openGraph: {
    type: "profile",
    url: "https://faahadbhat.com/about",
    title: "About — Faahad Bhat | Full-Stack Developer & AI Engineer",
    description:
      "Full-Stack Developer experienced in Python (Flask, Django, FastAPI) and JavaScript (React, Next.js), building scalable web products from Srinagar, Kashmir.",
    images: [
      {
        url: "https://faahadbhat.com/about-desk.jpg",
        width: 1200,
        height: 675,
        alt: "Faahad Bhat editorial workspace",
      },
    ],
  },
};

export default function Page() {
  return <AboutPage />;
}

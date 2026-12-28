import { publicRobots } from "../lib/robots";
import { publisher } from "../lib/blogUrls";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "@fontsource-variable/newsreader/wght.css";
import "./globals.css";

const satoshi = localFont({
  src: [
    { path: "./fonts/Satoshi-Regular.woff2", weight: "400" },
    { path: "./fonts/Satoshi-Medium.woff2", weight: "500" },
    { path: "./fonts/Satoshi-Bold.woff2", weight: "700" },
  ],
  variable: "--font-satoshi",
  preload: false,
  display: "swap",
});
export const metadata: Metadata = {
  publisher: publisher.name,
  robots: publicRobots,
  metadataBase: new URL(process.env.SITE_URL || "https://faahadbhat.com"),
  title: { default: "Faahad Bhat · Full-stack developer", template: "%s · Faahad Bhat" },
  description: "Work and writing by Faahad Bhat, a full-stack developer building web applications and AI tools in Srinagar, Kashmir.",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: "/apple-touch-icon.png",
  },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={satoshi.variable}>
      <head>
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-59SRWKHR" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
            `,
          }}
        />
        <link rel="sitemap" type="application/xml" href="/sitemap.xml" />
      </head>
      <body>{children}</body>
    </html>
  );
}

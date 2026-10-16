import { getHome } from "@/lib/home";
import {
  SiteContentProvider,
  SkipLink,
  SiteFooter,
} from "@/components/SiteContent";
import type { Metadata } from "next";
import { PageTransitions } from "@/components/PageTransitions";
import Header from "@/components/Header";
import { DM_Sans, Manrope } from "next/font/google";
import "./globals.css";
import { siteUrl } from '@/lib/seo';
const dmSans = DM_Sans({ subsets: ["latin"], display: "swap", variable: "--font-dm-sans" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-manrope" });
export const metadata: Metadata = {
  icons: { icon: { url: "/favicon.svg", type: "image/svg+xml" } },
  metadataBase: new URL(siteUrl),
  twitter: { card: 'summary_large_image', images: ['/social.png'] },
  title: {
    default: "Sviatoslav Klymenko — Web Developer | WordPress, React, Node.js & AI-Assisted Development",
    template: "%s — Sviatoslav Klymenko",
  },
  description:
    "Commercial websites since 2020. Custom WordPress, React interfaces, headless CMS and thoughtful creative development.",
  openGraph: {
    title: "Sviatoslav Klymenko — Thoughtfully built.",
    description: "WordPress, React & the details in between.",
    type: "website",
    images: ["/social.png"],
  },
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const home = await getHome();
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${dmSans.variable} ${manrope.variable}`}>
      <body>
        <SiteContentProvider initial={home}>
          <PageTransitions>
            <SkipLink />
            <Header />
            {children}
            <SiteFooter />
          </PageTransitions>
        </SiteContentProvider>
      </body>
    </html>
  );
}

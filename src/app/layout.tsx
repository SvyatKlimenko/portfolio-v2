import { getHome } from "@/lib/home";
import {
  SiteContentProvider,
  SkipLink,
  SiteFooter,
} from "@/components/SiteContent";
import type { Metadata } from "next";
import { PageTransitions } from "@/components/PageTransitions";
import Header from "@/components/Header";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      "https://sviat-studio-portfolio-2026.cheerygrape4.chatgpt.site",
  ),
  title: {
    default: "Sviatoslav Klymenko — WordPress & React Developer",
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
    <html lang="en" data-scroll-behavior="smooth">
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

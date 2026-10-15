"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { defaultHome, type HomeContent } from "@/lib/home";
import TransitionLink from "./PageTransitions";
import Arrow from "./Arrow";
const Content = createContext({
  home: defaultHome,
  setHome: (_home: HomeContent) => {},
});
export function SiteContentProvider({
  initial,
  children,
}: {
  initial: HomeContent;
  children: ReactNode;
}) {
  const [home, setHome] = useState(initial);
  return (
    <Content.Provider value={{ home, setHome }}>{children}</Content.Provider>
  );
}
export const useSiteContent = () => useContext(Content);
export function SkipLink() {
  const { home: h } = useSiteContent();
  return (
    <a className="skip-link" href="#main" onClick={() => {
      document.getElementById('main')?.focus({ preventScroll: true });
    }}>
      {h.skipLabel}
    </a>
  );
}
export function SiteFooter() {
  const { home: h } = useSiteContent();
  return (
    <footer className="footer">
      <TransitionLink className="wordmark" href="/" aria-label={`${h.navBrand} home`}>
        {h.navBrand}
        <span aria-hidden="true">✳</span>
      </TransitionLink>
      {h.footerNote && <span>{h.footerNote}</span>}
      <span>
        © {new Date().getFullYear()} {h.footerName}
      </span>
      <TransitionLink href="#main">
        {h.footerTop} <Arrow direction="up" />
      </TransitionLink>
    </footer>
  );
}

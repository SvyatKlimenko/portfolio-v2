"use client";
import TransitionLink from "@/components/PageTransitions";
import { usePathname } from "next/navigation";
import Arrow from "@/components/Arrow";
import { useSiteContent } from "./SiteContent";
import { useEffect, useRef, useState } from "react";
export default function Header() {
  const { home: h } = useSiteContent();
  const inHomePreview = usePathname().replace(/\/$/, "") === "/preview/home";
  const sectionLink = (url: string) =>
    inHomePreview && url.startsWith("/#") ? url.slice(1) : url;
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  return (
    <header className="site-header">
      <TransitionLink
        className="wordmark"
        href="/"
        aria-label={`${h.navBrand} home`}
      >
        {h.navBrand}
        <span>✳</span>
      </TransitionLink>
      <nav
        id="main-navigation"
        aria-label="Main navigation"
        className={open ? "open" : ""}
      >
        <TransitionLink
          onClick={() => setOpen(false)}
          href={sectionLink("/#work")}
        >
          {h.navWork}
        </TransitionLink>
        <TransitionLink
          onClick={() => setOpen(false)}
          href={sectionLink("/#approach")}
        >
          {h.navApproach}
        </TransitionLink>
        <TransitionLink
          onClick={() => setOpen(false)}
          href={sectionLink("/#about")}
        >
          {h.navAbout}
        </TransitionLink>
      </nav>
      <TransitionLink
        className="header-contact"
        onClick={() => setOpen(false)}
        href={sectionLink(h.navContactUrl)}
      >
        {h.navContact}{" "}
        <span>
          <Arrow direction="up-right" />
        </span>
      </TransitionLink>
      <button
        ref={toggle}
        className="menu-toggle"
        aria-controls="main-navigation"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? h.navClose : h.navMenu} <span>{open ? "−" : "+"}</span>
      </button>
    </header>
  );
}

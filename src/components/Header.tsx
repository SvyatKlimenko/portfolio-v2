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
  const header = useRef<HTMLElement>(null);
  const navigation = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    // The disclosure sits after its links visually; move keyboard users into it.
    navigation.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  return (
    <header ref={header} className="site-header" onBlur={(e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }}>
      <TransitionLink
        className="wordmark"
        href="/"
        onClick={() => setOpen(false)}
        aria-label={`${h.navBrand} home`}
      >
        {h.navBrand}
        <span aria-hidden="true">✳</span>
      </TransitionLink>
      <nav
        ref={navigation}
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
        type="button"
        ref={toggle}
        className="menu-toggle"
        aria-controls="main-navigation"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? h.navClose : h.navMenu} <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
    </header>
  );
}

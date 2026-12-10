"use client";
import TransitionLink from "@/components/PageTransitions";
import { usePathname } from "next/navigation";
import Arrow from "@/components/Arrow";
import { useSiteContent } from "./SiteContent";
import { useEffect, useRef, useState } from "react";
export default function Header() {
  const { home: h } = useSiteContent();
  const pathname = usePathname();
  const inHomePreview = pathname.replace(/\/$/, "") === "/preview/home";
  const sectionLink = (url: string) =>
    inHomePreview && url.startsWith("/#") ? url.slice(1) : url;
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setCompact(previous => window.scrollY > (previous ? 64 : 140));
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', scroll, { passive: true });
    return () => { window.removeEventListener('scroll', scroll); cancelAnimationFrame(frame); };
  }, []);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const navigation = useRef<HTMLElement>(null);
  useEffect(() => {
    const breakpoint = matchMedia('(max-width:700px)');
    const sync = () => { setMobile(breakpoint.matches); setOpen(false); };
    sync();
    breakpoint.addEventListener('change', sync);
    return () => breakpoint.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const background = Array.from(document.querySelectorAll<HTMLElement>('main, footer, .skip-link'));
    const previousInert = background.map(el => el.inert);
    background.forEach(el => { el.inert = true; });
    navigation.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        const items = Array.from(header.current?.querySelectorAll<HTMLElement>('a, button') || []);
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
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
      document.body.style.overflow = previousOverflow;
      background.forEach((el, i) => { el.inert = previousInert[i]; });
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  return (
    <header ref={header} className={`site-header ${compact ? "is-compact" : ""} ${open ? "menu-is-open" : ""}`} onBlur={(e) => {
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
        inert={mobile && !open}
      >
        <div className="menu-intro" aria-hidden="true"><span>EXPLORE / SVIAT</span><i>✳</i></div>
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
        <TransitionLink
          onClick={() => setOpen(false)}
          href="/projects/"
          aria-current={pathname.startsWith("/projects") ? "page" : undefined}
        >
          Projects
        </TransitionLink>
        <div className="menu-foot" aria-hidden="true">THOUGHTFULLY BUILT.<span>WORDPRESS · REACT · CREATIVE DEVELOPMENT</span></div>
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
        <span className="menu-glyph" aria-hidden="true"><i /><i /></span>
      </button>
    </header>
  );
}

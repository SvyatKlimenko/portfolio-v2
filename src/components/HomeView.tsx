import TransitionLink from "@/components/PageTransitions";
import Arrow from "@/components/Arrow";

import Scene from "@/components/Scene";
import ProjectArt from "@/components/ProjectArt";
import type { Project } from "@/lib/projects";
import type { HomeContent } from "@/lib/home";
import { Fragment } from "react";
function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </>
  );
}
export default function HomeView({
  home: h,
  projects: all,
}: {
  home: HomeContent;
  projects: Project[];
}) {
  const projects = h.featuredProjects
    .map((slug) => all.find((p) => p.slug === slug))
    .filter((p): p is Project => Boolean(p));
  return (
    <main id="main" tabIndex={-1}>
      <section className="hero">
        <div className="hero-meta">
          <span>
            <i className="status-dot" /> {h.heroAvailability}
          </span>
          <span>{h.heroLocation}</span>
        </div>
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{h.heroEyebrow}</p>
            <h1>
              <Lines text={h.heroHeading} />
              <span className="coral">.</span>
              <br />
              <span className="outline-word">{h.heroAccent}</span>
            </h1>
            <p className="hero-description">
              <Lines text={h.heroDescription} />
            </p>
            <div className="hero-actions">
              <TransitionLink className="button dark" href={h.heroButtonUrl}>
                {h.heroButton}{" "}
                <span>
                  <Arrow direction="down-right" />
                </span>
              </TransitionLink>
              <TransitionLink
                className="text-link"
                href={h.resumeUrl}
                aria-label={`${h.heroResumeLabel} (PDF, opens in a new tab)`}
                target="_blank"
                rel="noreferrer"
              >
                <span className="resume-label-full">{h.heroResumeLabel}</span><span className="resume-label-short" aria-hidden="true">CV</span>{" "}
                <span>
                  <Arrow direction="down" />
                </span>
              </TransitionLink>
            </div>
          </div>
          <Scene note={h.heroSceneNote} figure={h.heroFigure} />
        </div>
        <div className="hero-baseline">
          <span>{h.heroBaseline}</span>
          <span>{h.heroBaselineRight}</span>
          <TransitionLink href="#work">
            {h.heroScroll} <Arrow direction="down" />
          </TransitionLink>
        </div>
      </section>
      <section id="work" className="work section-shell">
        <div className="section-top">
          <p className="eyebrow">
            <span className="index">01 /</span> {h.workEyebrow}
          </p>
          {h.workDescription && <p>
            <Lines text={h.workDescription} />
          </p>}
        </div>
        <div className="section-heading">
          <h2>
            {h.workHeading}
            {h.workAccent && <><br /><span className="muted">{h.workAccent}</span></>}
          </h2>
        </div>
        <div className="project-grid">
          {projects.map((p, i) => (
            <article key={p.slug} className="project-card">
              <div className="project-image">
                <ProjectArt kind={p.color} />
                <TransitionLink
                  className="project-open"
                  href={`/work/${p.slug}/`}
                  aria-label={`Read ${p.name} case study`}
                >
                  <Arrow direction="up-right" />
                </TransitionLink>
              </div>
              <div className="project-meta">
                <span>{p.category}</span>
                <span>{p.year}</span>
              </div>
              <h3>
                <TransitionLink href={`/work/${p.slug}/`}>
                  {p.name}
                </TransitionLink>
                <span className="project-number" aria-hidden="true">0{i + 1}</span>
              </h3>
              <p>{p.intro}</p>
              <div className="tags">
                {p.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
        <div className="work-archive">
          <p>Personal projects and test assignments, open source and runnable with Docker.</p>
          <TransitionLink className="text-link" href="/projects/">
            Browse the projects archive <Arrow direction="up-right" />
          </TransitionLink>
        </div>
      </section>
      <section id="approach" className="approach section-shell">
        <div className="section-top">
          <p className="eyebrow">
            <span className="index">02 /</span> {h.approachEyebrow}
          </p>
          <span className="asterisk" aria-hidden="true">✳</span>
        </div>
        <h2>
          {h.approachHeading}
          <br />
          <span className="muted">{h.approachAccent}</span>
        </h2>
        <div className="capabilities">
          {h.capabilities.map(({ title, body, stack }, i) => (
            <article key={i}>
              <span className="capability-index">
                /{String(i + 1).padStart(2, "0")}
              </span>
              <h3>{title}</h3>
              <p>{body}</p>
              <small>{stack}</small>
            </article>
          ))}
        </div>
        <div className="approach-note">
          <span>{h.approachNoteLabel}</span>
          <p>
            <Lines text={h.approachNote} />
          </p>
        </div>
      </section>
      <section id="about" className="about section-shell">
        <div className="about-left">
          <p className="eyebrow">
            <span className="index">03 /</span> {h.aboutEyebrow}
          </p>
          <h2>
            {h.aboutHeading}
            <span className="coral">.</span>
          </h2>
          <p className="about-lead">
            <Lines text={h.aboutLead} />
          </p>
          <p>{h.aboutBody}</p>
          <p>{h.aboutCurrent}</p>
          <TransitionLink
            className="text-link"
            href={h.resumeUrl}
            aria-label={`${h.aboutResumeLabel} (PDF, opens in a new tab)`}
            target="_blank"
            rel="noreferrer"
          >
            {h.aboutResumeLabel}{" "}
            <span>
              <Arrow direction="up-right" />
            </span>
          </TransitionLink>
          <div className="location-mark">
            {h.aboutCoordinates && <span>
              <Lines text={h.aboutCoordinates} />
            </span>}
            <div className="dev-mark" aria-hidden="true"><span>&lt;/&gt;</span><span>{"{ }"}</span><span>✳</span></div>
            <span>
              <Lines text={h.aboutLocation} />
            </span>
          </div>
        </div>
        <div className="experience">
          <div className="experience-title">
            <span>{h.aboutExperienceLabel}</span>
            <span>{h.aboutExperiencePeriod}</span>
          </div>
          {h.experience.map(({ year, name, role }, i) => (
            <div className="experience-row" key={i}>
              <span>{year}</span>
              <h3>{name}</h3>
              <p>{role}</p>
            </div>
          ))}
        </div>
      </section>
      <section id="contact" className="contact section-shell">
        <div className="contact-top">
          <p className="eyebrow">
            <span className="index">04 /</span> {h.contactEyebrow}
          </p>
          <span>
            <i className="status-dot" /> {h.contactAvailability}
          </span>
        </div>
        <h2>
          {h.contactHeading}
          <br />
          <span>{h.contactAccent}</span>
        </h2>
        <div className="contact-bottom">
          <TransitionLink
            className="contact-email"
            href={`mailto:${h.contactEmail}`}
          >
            {h.contactEmail}{" "}
            <span>
              <Arrow direction="up-right" />
            </span>
          </TransitionLink>
          <div className="socials">
            {h.socials.map((social, i) => (
              <TransitionLink
                key={i}
                href={social.url}
                aria-label={`${social.label} (opens in a new tab)`}
                target="_blank"
                rel="noreferrer"
              >
                {social.label} <Arrow direction="up-right" />
              </TransitionLink>
            ))}
            <TransitionLink href={h.resumeUrl} target="_blank" rel="noreferrer" aria-label={`${h.contactResumeLabel} (PDF, opens in a new tab)`}>
              {h.contactResumeLabel} <Arrow direction="down" />
            </TransitionLink>
          </div>
        </div>
      </section>
    </main>
  );
}

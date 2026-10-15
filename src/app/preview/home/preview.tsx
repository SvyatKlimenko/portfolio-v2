"use client";
import { useEffect, useState } from "react";
import HomeView from "@/components/HomeView";
import { useSiteContent } from "@/components/SiteContent";
import { parseHome, type HomeContent } from "@/lib/home";
import type { Project } from "@/lib/projects";
import { configuredOrigin, parsePreviewProject } from "../preview";
export default function HomePreview() {
  const { setHome } = useSiteContent();
  const [snapshot, setSnapshot] = useState<{
    home: HomeContent;
    projects: Project[];
  } | null>(null);
  const [message, setMessage] = useState(
    "Open this preview from the WordPress homepage editor.",
  );
  useEffect(() => {
    const origin = configuredOrigin();
    if (!origin || window.parent === window) return;
    const receive = (event: MessageEvent) => {
      if (
        event.origin !== origin ||
        event.source !== window.parent ||
        event.data?.type !== "sviat-home-preview-data"
      )
        return;
      try {
        if (
          new TextEncoder().encode(JSON.stringify(event.data)).length > 500000
        )
          throw new Error("Preview content is too large.");
        const home = parseHome(event.data.home);
        if (
          !Array.isArray(event.data.projects) ||
          event.data.projects.length > 100
        )
          throw new Error("Invalid project list.");
        const projects = event.data.projects.map(parsePreviewProject);
        if (new Set(projects.map((project: Project) => project.slug)).size !== projects.length)
          throw new Error("Duplicate project addresses.");
        setHome(home);
        setSnapshot({ home, projects });
        setMessage("Homepage preview · These changes are not published.");
      } catch (error) {
        setSnapshot(null);
        setMessage(
          error instanceof Error ? error.message : "Unable to preview.",
        );
      }
    };
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "sviat-home-preview-ready" }, origin);
    return () => window.removeEventListener("message", receive);
  }, [setHome]);
  return (
    <>
      <div
        role="status"
        style={{
          padding: "12px 20px",
          background: "#f4dbc9",
          textAlign: "center",
          fontSize: 14,
        }}
      >
        {message}
      </div>
      {snapshot ? (
        <HomeView {...snapshot} />
      ) : (
        <main
          id="main"
          tabIndex={-1}
          className="section-shell"
          style={{ minHeight: "50vh", paddingTop: 60 }}
        >
          <h1>Homepage preview</h1>
          <p>{message}</p>
        </main>
      )}
    </>
  );
}

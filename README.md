# Sviat portfolio

Light editorial portfolio built with Next.js App Router, TypeScript and Three.js. Real resume-derived content, four static case-study routes and a downloadable resume. Project illustrations are intentionally labeled conceptual visuals, not screenshots of client websites.

## Run

Node.js 20.9+ is required. Run `npm install`, then `npm run dev` (http://127.0.0.1:3090). `npm run build` generates `out/`; deploy that directory to a static host. `npm run typecheck` checks TypeScript.

## WordPress

The site works immediately with `src/lib/projects.ts`. To use WordPress:

1. Install `wordpress/sviat-portfolio.php` as a plugin on your WordPress instance.
2. Add and publish Portfolio projects in wp-admin. Use the four local records as the initial source. Every field except URL is required by the frontend.
3. Set `WORDPRESS_URL` to the WordPress origin in `.env.local` or the build environment. No admin password is needed: only published case studies are read.
4. Rebuild. The build reads `/wp-json/sviat/v1/projects` and validates the response. An unavailable or malformed configured CMS fails the build; it does not silently replace content.
5. Rebuild and deploy again whenever content changes. This static export does not implement live preview, ISR or webhook revalidation. A production webhook requires the chosen hosting provider and a secret configured server-side.

No live CMS was supplied. The PHP plugin is source-ready but must be tested on a staging WordPress installation before production activation. It has authenticated editor writes, nonce checks, input sanitization and a public read-only endpoint limited to published projects. No ACF Pro or WPGraphQL is required.

## Rendering and accessibility

The 3D module is loaded dynamically inside an effect. The current implementation uses Three.js WebGL for broad compatibility, not WebGPU. A CSS illustration remains visible when WebGL is unavailable or reduced motion is requested. Rendering pauses offscreen, in hidden tabs and with the visible pause button. Native scrolling, keyboard focus styles, skip navigation and semantic links are retained.

Google Fonts is the only remote presentation dependency; system font fallbacks are included. Self-host fonts before a final production launch if offline resilience or stricter privacy requirements apply. Social SVG is a source asset; rasterize to PNG for social networks that do not accept SVG.

## Content rules

Do not name the anonymized SaaS project. Use "commercial websites since 2020". Do not invent metrics, endorsements, client ownership, certification, or unsupported seniority. Additional CMS/Next.js case details need owner input. Keep the resume consistent with the site. Client links point to live sites that may have changed since the engagement.

## Claude Code tooling

Recommended: official Anthropic `frontend-design` plugin. Install inside Claude Code with `/plugin install frontend-design@claude-plugins-official`. Use `/plugin marketplace add anthropics/claude-plugins-official` only if the marketplace is absent.

Browser QA: Microsoft's Playwright MCP, configured with `claude mcp add playwright npx @playwright/mcp@latest`, or Playwright CLI with its skills. One browser integration is sufficient. Three.js and Next.js are project dependencies, not Claude plugins. Figma is optional only when a Figma source design exists. No WordPress MCP is necessary for a read-only REST integration.

Official references: https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design and https://github.com/microsoft/playwright-mcp

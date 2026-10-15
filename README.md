# Sviat portfolio

Light editorial portfolio built with Next.js App Router, TypeScript and Three.js. Real resume-derived content, four static case-study routes and a downloadable resume. Project illustrations are intentionally labeled conceptual visuals, not screenshots of client websites.

## Run

Node.js 20.9+ is required. Run `npm install`, then `npm run dev` (http://127.0.0.1:3090). `npm run build` generates `out/`; deploy that directory to a static host. `npm run typecheck` checks TypeScript.

## WordPress

Production Ubuntu / Contabo setup, HTTPS, backup, restore and GEO: [deployment guide](docs/contabo-ubuntu.md). Reusable configuration is in `deploy/`. Run `node scripts/check-seo.mjs` after building to validate indexable routes and preview exclusions.

The site works immediately with `src/lib/projects.ts`. To use WordPress:

1. Copy the entire `wordpress/` directory, including `assets/`, to `wp-content/plugins/sviat-portfolio/` and activate the plugin. The implementation is tested on WordPress 7.1.3.
2. Edit the homepage under Pages → Home or Portfolio → Homepage. For case studies, open Portfolio → Studio overview. Edit case studies through the structured Gutenberg form. The readiness panel explains required fields; SEO overrides, sharing image and external URL are optional.
3. Set `WORDPRESS_URL` to the WordPress origin in `.env.local` or the build environment. No admin password is needed: only published case studies are read.
4. Rebuild. The build reads `/wp-json/sviat/v1/projects` and validates the response. An unavailable or malformed configured CMS fails the build; it does not silently replace content.
5. For private previews, set `NEXT_PUBLIC_WORDPRESS_ORIGIN` to the exact CMS origin, then set Portfolio → Website connection to the frontend URL. “Preview current edits” renders unsaved content in the real website layout. It does not publish it.
6. On Contabo, enable the event-driven publisher described in the deployment guide. Update/Publish then queues a rebuild; the editor reports actual stages and offers retry on failure. Other hosts retain the manual rebuild workflow. This static export does not implement ISR.

The local demo CMS is available at `http://127.0.0.1:8088/wp-admin/`. The plugin includes authenticated editor writes, validation, metadata revisions and a public read-only endpoint limited to published projects. No ACF Pro or WPGraphQL is required. See [Portfolio Studio documentation](wordpress/README.md) for architecture, current research, checks and remaining production scope.

## Rendering and accessibility

The 3D module is loaded dynamically inside an effect. The current implementation uses Three.js WebGL for broad compatibility, not WebGPU. A CSS illustration remains visible when WebGL is unavailable or reduced motion is requested. Rendering pauses offscreen, in hidden tabs and with the visible pause button. Native scrolling, keyboard focus styles, skip navigation and semantic links are retained.

Google Fonts is the only remote presentation dependency; system font fallbacks are included. Self-host fonts before a final production launch if offline resilience or stricter privacy requirements apply. Social SVG is a source asset; rasterize to PNG for social networks that do not accept SVG.

## Content rules

Do not name the anonymized SaaS project. Use "commercial websites since 2020". Do not invent metrics, endorsements, client ownership, certification, or unsupported seniority. Additional CMS/Next.js case details need owner input. Keep the resume consistent with the site. Client links point to live sites that may have changed since the engagement.

## Claude Code tooling

Recommended: official Anthropic `frontend-design` plugin. Install inside Claude Code with `/plugin install frontend-design@claude-plugins-official`. Use `/plugin marketplace add anthropics/claude-plugins-official` only if the marketplace is absent.

Browser QA: Microsoft's Playwright MCP, configured with `claude mcp add playwright npx @playwright/mcp@latest`, or Playwright CLI with its skills. One browser integration is sufficient. Three.js and Next.js are project dependencies, not Claude plugins. Figma is optional only when a Figma source design exists. No WordPress MCP is necessary for a read-only REST integration.

Official references: https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design and https://github.com/microsoft/playwright-mcp

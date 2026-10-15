# Portfolio Studio: headless WordPress editor

Architecture decision and implementation scope, reviewed **15 October 2026**. This editor is implemented and verified against the local WordPress 7.1.3 demo. It has not been deployed to a production CMS.

## Content and editing

WordPress owns project content; Next.js owns the public layout, animation and 3D rendering. The portfolio plugin owns the project schema, editor interface and API integration. Existing projects, slugs and public content remain the migration baseline.

The chosen editor is a curated Gutenberg experience with a fixed custom editor block. It edits protected, registered post meta through `core/editor` data, using WordPress REST saving, autosaves and meta revisions. It does not maintain a separate JavaScript-only save system or require ACF. Protected meta is edited through the custom component rather than the built-in `core/post-meta` Block Bindings source, which excludes underscore-prefixed keys.

The project post type needs `custom-fields` and `revisions` support. Each registered field needs an explicit type/schema, sanitization, appropriate authorization, REST exposure and revision support. Confirm that saving, autosaving and restoring revisions cover all fields during testing; a visible Revisions link alone is not proof.

The editor should present project content in meaningful groups, with repeatable rows, media selection and constrained presentation choices. Editors choose supported 3D presets instead of editing raw geometry or JSON. A dedicated **Studio** overview and connection settings provide access to projects and the configured frontend preview.

## Preview and publishing are separate

The public frontend uses a static Next.js export. Saving or publishing in WordPress does **not** rebuild or deploy that site. Do not display invented deployment progress or a “live” status based only on a WordPress save. Production changes require a successful rebuild and deployment through the existing hosting workflow.

The editor preview uses an iframe running the real shared Next.js case component. The authenticated WordPress editor sends the current editor snapshot with `postMessage`; the frontend accepts it only from the configured exact WordPress origin and its expected parent window. The sender likewise targets the exact configured frontend origin. Validate the message type and content shape before rendering. Do not use wildcard target origins, expose draft REST endpoints publicly, or embed WordPress credentials in frontend bundles.

This is an editor-session preview, not a public draft link or Next.js Draft Mode. Static export does not support Draft Mode, request-dependent route handlers, cookies or ISR. A future shareable draft preview needs its own authenticated server-side design. Render states and error messages should distinguish unsaved changes, saved CMS content, preview availability and an actual public deployment.

## Research basis and dependencies

The recommendation is native WordPress capabilities plus this project plugin, with **no new paid dependency** for four cases. It is a decision for this portfolio, not a claim that every headless WordPress project should use the same stack.

| Capability | Decision |
| --- | --- |
| Native Gutenberg, REST, registered meta and revisions | Required foundation. Preserve the native save and recovery workflow. |
| ACF PRO or Secure Custom Fields | Optional alternatives if a visual field-schema builder becomes necessary; neither is required or selected here. Do not install both. |
| Admin Columns Pro | Optional for substantial content volume and bulk editing; unnecessary for the current project list. |
| WPGraphQL and Faust | Valid alternative integration stack, but not needed to improve this editor or replace the working REST contract. |
| Admin skins, page builders, Gutenberg beta plugin | Not required. Additional styling or experimental packages do not solve saving, preview and publication semantics. |

Stable foundations include curated block templates/content-only editing and registered meta revisions. The September 2026 WordPress 7.2 roadmap describes further DataViews/DataForm extensibility work; it should not be treated as an already available complete admin framework for WordPress 7.1.3.

ACF's October 7 documentation describes its new Datastore as an opt-in ACF PRO 6.8.1+ feature for early adopters, with known limitations. Do not assume every ACF or SCF installation automatically provides the same autosave, revision and preview behavior. Our selected native implementation does not depend on that feature.

Primary references:

- [WordPress block templates](https://developer.wordpress.org/block-editor/reference-guides/block-api/block-templates/) and [content-only editing](https://developer.wordpress.org/block-editor/how-to-guides/curating-the-editor-experience/block-locking/): constrain structure while allowing content editing.
- [Registering meta](https://developer.wordpress.org/reference/functions/register_meta/) and [block-editor meta integration](https://developer.wordpress.org/block-editor/how-to-guides/metabox/): field schemas, revision flags and post-type support.
- [Block Bindings](https://developer.wordpress.org/block-editor/reference-guides/block-api/block-bindings/): protected-key limitations of the built-in post-meta source.
- [WordPress REST authentication](https://developer.wordpress.org/rest-api/using-the-rest-api/authentication/): cookie/nonce authentication and capability checks in wp-admin.
- [Next.js static export](https://nextjs.org/docs/app/guides/static-exports), updated August 9, 2026: supported behavior and server-feature limitations.
- [WordPress 7.2 roadmap](https://make.wordpress.org/core/2026/09/18/roadmap-to-7-2/), September 18, 2026: ongoing DataViews/DataForm work.
- [ACF Datastore](https://www.advancedcustomfields.com/resources/using-the-acf-datastore/), updated October 7, 2026: opt-in requirements and limitations. [ACF REST integration](https://www.advancedcustomfields.com/resources/wp-rest-api-integration/) and [Local JSON](https://www.advancedcustomfields.com/resources/local-json/) explain that alternative's API and schema-versioning options.
- [Secure Custom Fields handbook](https://developer.wordpress.org/secure-custom-fields/), [WPGraphQL previews](https://www.wpgraphql.com/docs/previews/) and [Admin Columns features](https://www.admincolumns.com/features/): optional solutions, not installed requirements.

## Scope and acceptance checks

This phase concerns project editing, Studio navigation, connection settings and editor preview. The homepage is now editable through Pages → Home (also linked under Portfolio → Homepage). Its native page revisions include the complete structured content object. Website connection remains preview configuration, not a deployment controller.

Before considering the redesign complete, verify field save/reload, autosave recovery, metadata revision restoration, keyboard operation, validation without lost input, repeatable-row editing, preview message origin/source rejection, and anonymous inability to retrieve drafts. Verify that a CMS save never claims a production deployment occurred. Keep credentials and local runtime data outside source control.

## Local verification

- PHP integration suite: 51 checks passed, covering native metadata saves, incomplete drafts, publication validation, URL protection, revision restoration, autosave isolation, access control and public draft exclusion.
- Legacy migration preserves a revision before inserting the fixed editor block into an empty body. Edit-context REST normalization also keeps restored empty legacy revisions editable without rewriting historical data.
- Browser checks: existing FIB Bank content renders; current unsaved text appears in the real preview; mobile preview switches width; technology rows reorder and save; incomplete publication returns an error while retaining input.
- Frontend TypeScript and webpack static production build pass, including `/preview/` and all four case routes.
- `editor-compat.js` is a narrowly scoped embedded-browser fallback for an empty WordPress blob iframe. It loads the original same-origin document through `srcdoc`, leaves healthy frames alone and clears the fallback if WordPress changes its source. It is not a required headless WordPress pattern.

Run the PHP suite inside the demo using `docker compose -p sviat-portfolio-demo -f .sites-runtime/cms/compose.yaml exec -T wordpress php /var/www/html/wp-content/plugins/sviat-portfolio/tests/editor-workflow.php`. Fixtures are isolated and cleaned by the suite. Never rerun the original demo seed against editorial changes.


## Homepage editor (15 October 2026)

The first administrator visit creates a single Home page initialized from `home-defaults.json`; subsequent visits never overwrite edited content. Existing WordPress pages are left alone. The fixed `sviat/home-editor` block edits registered `_sviat_home` metadata through native WordPress saves, autosaves and revisions.

Editable sections cover hero copy and calls to action, selected case slugs and order, capabilities, about copy, experience rows, contact email, social links, navigation/footer labels, and one shared PDF résumé. Case content remains under Portfolio. Only published cases are offered for selection. Removing a selection does not delete the case. Archived/unpublished cases are omitted by the frontend.

`/sviat/v1/home` returns the published Home page only. The shared `HomeView` renders both the public route and `/preview/home/`; existing classes, Three.js components and transitions are retained. Private preview sends the current unsaved snapshot and published case records to the exact configured frontend origin. The receiver checks both parent window and CMS origin, validates bounded content and never writes drafts to storage.

PDFs are selected using the native Media Library, restricted to `application/pdf`. The saved attachment ID and URL must match. All three résumé links use the same value; “Use original résumé” restores `/resume.pdf`. Uploaded PDFs must be reachable from the CMS host when deploying a public site; localhost media is for the local demo.

Verification: 27 homepage integration checks and the existing 51 case checks pass. Coverage includes full object save/restore, autosave isolation, published-only API access, invalid URLs and email, and PDF attachment/URL validation. Browser checks confirmed unsaved heading and reordered cases in desktop/mobile preview while the public API retained its original values. Webpack production build and TypeScript pass.

To run the local homepage suite, first copy `public/resume.pdf` to `.sites-runtime/cms/home-test-resume.pdf`, then run `docker compose -p sviat-portfolio-demo -f .sites-runtime/cms/compose.yaml exec -T wordpress php /var/www/html/wp-content/plugins/sviat-portfolio/tests/home-workflow.php`. It temporarily points the homepage option at an isolated fixture and restores it in `finally`; run it without concurrent editorial saves. The suite deletes only its own test users, posts and uploaded PDF.


## Event-driven production publishing

See `../docs/contabo-ubuntu.md` and `publishing.php`. Update/Publish hooks enqueue one request at shutdown, after REST metadata saves. A systemd.path unit starts the separate build worker. The editor Website publication panel reports real stages and offers retry after failure. Without SVIAT_PUBLISH_DIR the integration is explicitly disconnected. Earlier static-only publishing statements describe the manual fallback; this optional Contabo integration now supplies automated builds, not ISR. Status polling exists only in the open editor; there is no recurring CMS-content poll.

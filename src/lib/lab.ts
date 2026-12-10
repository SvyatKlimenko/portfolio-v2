// Personal and test projects shown in the /projects/ archive.
// Facts come from each repository's README; keep them in sync when a repo changes.
export type LabProject = {
  slug: string;
  name: string;
  kind: string;
  summary: string;
  stack: string[];
  features: string[];
  built: string;
  improved: string[];
  repo: string;
  demo?: string;
  run: string;
  note?: string;
  color: 'mint' | 'peach' | 'lavender' | 'blue';
};

const gh = (name: string) => `https://github.com/SvyatKlimenko/${name}`;

export const labProjects: LabProject[] = [
  {
    slug: 'bistrofood-php',
    name: 'Bistro Food',
    kind: 'PHP · MVC · NO FRAMEWORK',
    summary: 'A restaurant website with an online menu, cart, customer accounts and an admin panel, written in plain PHP 8.3 with its own router and data layer.',
    stack: ['PHP 8.3', 'PDO', 'MariaDB', 'Bootstrap 5', 'SCSS', 'Docker'],
    features: [
      'Menu and products from MariaDB, with optional add-ons per dish.',
      'Cookie cart validated on the server; checkout creates an order and charges the account balance.',
      'Registration and sign-in with bcrypt password hashes, customer order history.',
      'Admin panel: orders dashboard, products with image upload, editable content blocks.',
    ],
    built: 'Routing, the data layer, cart and order logic, authentication, the admin panel, templates and styles.',
    improved: [
      'Every SQL query uses prepared statements; CSRF tokens on all forms; admin actions check the role.',
      'Image uploads are checked by real MIME type and stored under random names; PHP cannot run in the uploads folder.',
      'Escaped output in all templates, hardened sessions, proper 404 and 500 pages.',
      'Runs with one Docker Compose command, also from a sub-folder behind a reverse proxy; CI runs a smoke test.',
    ],
    repo: gh('bistrofood'),
    run: 'cp .env.example .env && ./scripts/setup.sh',
    note: 'The table booking and newsletter forms are front-end only.',
    color: 'peach',
  },
  {
    slug: 'wp-books-list-block',
    name: 'Books List Block',
    kind: 'WORDPRESS · GUTENBERG PLUGIN',
    summary: 'A WordPress plugin with a dynamic Gutenberg block that lists the latest books and their authors, backed by a custom post type and a REST endpoint.',
    stack: ['WordPress', 'Block API v3', 'React', 'PHP', 'REST API', 'Docker'],
    features: [
      'Books post type with an author field, registered for the REST API.',
      'Server-rendered block: always current and readable without JavaScript.',
      'Live editor preview through apiFetch, with settings for the number of books and the date.',
      'Public endpoint with argument validation: /wp-json/books-list-block/v1/books.',
    ],
    built: 'The whole plugin: post type, meta field, REST controller, the block (editor, server render, styles) and the Docker demo.',
    improved: [
      'Rewritten from client-side innerHTML rendering to a server-rendered block with escaped output.',
      'Meta box saves check a nonce, autosave and user capability; the meta value is sanitized.',
      'WordPress Coding Standards (PHPCS), ESLint and Stylelint pass in CI.',
      'One-command Docker demo that installs WordPress, activates the plugin and builds a sample page.',
    ],
    repo: gh('gutenberg-custom-block-books-list'),
    run: 'cp .env.example .env && ./scripts/setup.sh',
    color: 'mint',
  },
  {
    slug: 'elvinci-wordpress-theme',
    name: 'Elvinci',
    kind: 'WORDPRESS THEME · ACF BLOCKS',
    summary: 'A custom WordPress theme for a news and blog site: a hero slider and a posts grid built as ACF Pro blocks, with an SCSS and webpack build.',
    stack: ['WordPress', 'PHP', 'ACF Pro', 'SCSS', 'webpack', 'Swiper'],
    features: [
      'Hero slider and posts grid as editable ACF blocks.',
      'Theme options page for footer and social links.',
      'Custom menu walker and responsive navigation.',
      'Demo content and media included for a quick local start.',
    ],
    built: 'The theme: templates, ACF blocks, helpers, styles and the asset build.',
    improved: [
      'All template output escaped; media-library SVG icons sanitized with an allowlist.',
      'Options page restricted to administrators; menu walker rewritten with aria-current.',
      'Moved from the deprecated node-sass to Dart Sass; Stylelint clean; CI builds the assets.',
      'Real buttons with labels for the menu and slider controls.',
    ],
    repo: gh('wp-simple-blog-app'),
    run: 'cp .env.example .env && ./scripts/setup.sh',
    note: 'ACF Pro is a paid plugin: the blocks need a license key to render.',
    color: 'lavender',
  },
  {
    slug: 'vue-color-generator',
    name: 'Vue Color Generator',
    kind: 'VUE 3 · TEST ASSIGNMENT',
    summary: 'A small single-page app built as a Vue 3 and Quasar test assignment: random RGB values, a live hex color and counters with a three-second delay.',
    stack: ['Vue 3', 'Quasar', 'TypeScript', 'Vite'],
    features: [
      'Start and stop generation of three numbers once per second.',
      'Decimal and colored hex views of the same values.',
      'Live and delayed counters with reset, sharing one v-model component.',
      'A select that renders any view on demand, optionally with a delay.',
    ],
    built: 'The whole app: state and timers in the Composition API, typed components and the layout.',
    improved: [
      'Fixed the random range so 255 can be generated.',
      'All timers are cleared when the page unmounts.',
      'The build works from any sub-path; lint, type check and build run in CI.',
    ],
    repo: gh('ColorGeneratorApp'),
    demo: 'https://svyatklimenko.github.io/ColorGeneratorApp/',
    run: 'npm install && npm run dev',
    color: 'blue',
  },
];

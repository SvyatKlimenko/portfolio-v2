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
  repo?: string;
  demo?: string;
  run: string;
  note?: string;
  color: 'mint' | 'peach' | 'lavender' | 'blue';
  // Screenshots in public/projects/<slug>/, taken from the demo install.
  screens: Screen[];
  // What the admin side shows; omitted for projects without one.
  admin?: { summary: string; points: string[]; screens: Screen[] };
};

export type Screen = { src: string; alt: string; caption: string; width: number; height: number };

const shot = (slug: string, name: string, alt: string, caption: string, height = 900, width = 1440): Screen =>
  ({ src: `/projects/${slug}/${name}.webp`, alt, caption, width, height });

const demo = (path: string) => `https://demo.sviatdev.com/${path}/`;

const gh = (name: string) => `https://github.com/SvyatKlimenko/${name}`;

export const labProjects: LabProject[] = [
  {
    slug: 'bistrofood-php',
    name: 'Bistro Food',
    kind: 'PHP · MVC · NO FRAMEWORK',
    summary: 'A restaurant website with an online menu, cart, table booking, customer accounts and a staff panel with a kitchen board, written in plain PHP 8.3 with its own router and data layer.',
    stack: ['PHP 8.3', 'PDO', 'MariaDB', 'SCSS', 'webpack', 'Docker'],
    features: [
      'Menu from MariaDB with category tabs and optional add-ons per dish; a cookie cart validated on the server.',
      'Checkout creates an order and charges the account balance; customers see each order and its status.',
      'Table booking and newsletter sign-up are validated on the server and land in the staff panel.',
      'Registration and sign-in with bcrypt password hashes; every page text is editable by staff.',
    ],
    built: 'Routing, the data layer, cart and order logic, authentication, the staff panel, templates and styles.',
    improved: [
      'Every SQL query uses prepared statements; CSRF tokens on all forms; staff actions check the role.',
      'Image uploads are checked by real MIME type and stored under random names; PHP cannot run in the uploads folder.',
      'Redesigned in an olive bistro style with photos generated in Nano Banana; content security policy without inline scripts.',
      'Demo activity is seeded relative to today, so the dashboard always shows the last two weeks of orders and the coming bookings.',
    ],
    repo: gh('bistrofood-php'),
    demo: demo('bistrofood'),
    run: 'cp .env.example .env && ./scripts/setup.sh',
    note: 'The demo database resets every night. Guest accounts and orders in it are fictional.',
    color: 'peach',
    screens: [
      shot('bistrofood-php', 'site-home', 'Bistro Food home page: headline, order and booking buttons, a photo of a set table, slider arrows with progress bars and four feature notes', 'Home: autoplay hero slider and the feature row.'),
      shot('bistrofood-php', 'site-menu', 'Menu section with Steaks, Burgers and Desserts tabs and six dish cards with photos and prices', 'Menu with category tabs and add-to-order buttons.', 1040),
    ],
    admin: {
      summary: 'A staff panel built from scratch in the site style: the numbers a restaurant owner looks at first, and a kitchen board that moves orders along.',
      points: [
        'Revenue for the last seven days with the change against the week before, open orders, upcoming bookings and newsletter size.',
        '14-day sales chart and the five best sellers of the month, computed in SQL.',
        'Kitchen board: orders by status (new, preparing, ready, completed, cancelled) with a one-click next step.',
        'Menu editor with photo upload and preview, booking confirmation and an editor for every text on the site.',
      ],
      screens: [
        shot('bistrofood-php', 'admin-dashboard', 'Staff dashboard with revenue, open orders, bookings and newsletter cards, a sales bar chart, best sellers, latest orders and next bookings', 'Dashboard: key numbers, sales chart, best sellers, latest orders and bookings.', 1460),
        shot('bistrofood-php', 'admin-orders', 'Orders page with status tabs and counts, and a table of orders with status badges and next-step buttons', 'Kitchen board: status tabs and next-step buttons.', 1100),
      ],
    },
  },
  {
    slug: 'wp-books-list-block',
    name: 'Paper Shelf',
    kind: 'WORDPRESS · GUTENBERG PLUGIN · BLOCK THEME',
    summary: 'A WordPress plugin with two dynamic Gutenberg blocks (a books list and a book spotlight), a books post type with genres, and a demo block theme built around them.',
    stack: ['WordPress', 'Block API v3', 'React', 'PHP', 'REST API', 'Docker'],
    features: [
      'Books post type with author, year, cover and a Genre taxonomy, all available in the REST API.',
      'Books List block in grid, list and shelf styles; filters by genre and picks up the genre on its archive page.',
      'Book Spotlight block: a featured book with its cover, opening line and genres, previewed live in the editor.',
      'Paper Shelf demo theme (a Twenty Twenty-Five child theme): home, genre pages and a single-book template.',
    ],
    built: 'The whole plugin (post type, taxonomy, meta, REST controller, both blocks, editor panel, admin screens), the demo theme and the Docker setup.',
    improved: [
      'Rewritten from client-side innerHTML rendering to server-rendered blocks with escaped output.',
      'Meta saves check a nonce, autosave and user capability; values are sanitized and registered for the REST API.',
      'WordPress Coding Standards (PHPCS), ESLint and Stylelint pass in CI.',
      'One-command Docker demo that installs WordPress, the plugin, the theme and eight classic novels with covers.',
    ],
    repo: gh('wp-books-list-block'),
    demo: demo('books'),
    run: 'cp .env.example .env && ./scripts/setup.sh',
    color: 'mint',
    screens: [
      shot('wp-books-list-block', 'site-home', 'Paper Shelf home page with the Book Spotlight block showing Moby-Dick, its cover and the opening line Call me Ishmael', 'Home: the Book Spotlight block.'),
      shot('wp-books-list-block', 'site-shelf', 'Library stats, a Recently added list with covers and descriptions, and four genre cards', 'Books List block in the list style, genre cards below.', 1572),
      shot('wp-books-list-block', 'site-book', 'Single book page for Moby-Dick with the cover, author, year, genres and description', 'Single book template.'),
    ],
    admin: {
      summary: 'The admin is set up for the person who adds books, not for a developer: everything a book needs is in one place.',
      points: [
        '"Library at a glance" dashboard widget: counts, the latest books and the ones missing a cover or an author.',
        'Books list with cover, author and year columns; author and year are sortable.',
        'A "Book details" panel in the block editor sidebar for author and year, next to the Genres panel.',
        'Block settings for count, style and genre, with a live server-side preview.',
      ],
      screens: [
        shot('wp-books-list-block', 'admin-dashboard', 'WordPress dashboard with the Library at a glance widget', 'Dashboard widget for the library.'),
        shot('wp-books-list-block', 'admin-books', 'Books list in wp-admin with cover thumbnails, authors, years and genres', 'Books list with cover, author and year columns.'),
        shot('wp-books-list-block', 'admin-editor', 'Block editor for Moby-Dick with the Book details panel (author and year) and the Genres panel open', 'Book details panel in the editor.'),
      ],
    },
  },
  {
    slug: 'elvinci-wordpress-theme',
    name: 'Elvinci',
    kind: 'WORDPRESS THEME · ACF BLOCKS',
    summary: 'A custom WordPress theme for a magazine about home, travel and calm work: ACF Pro blocks for the hero slider and posts grid, a native fallback, and an editorial admin.',
    stack: ['WordPress', 'PHP', 'ACF Pro', 'SCSS', 'webpack', 'Swiper'],
    features: [
      'Hero slider and posts grid as editable ACF blocks; without ACF Pro the same layout is built from native data.',
      "Home sections: editor's pick, one column per topic, an \"About the journal\" band with live counts and RSS.",
      'Posts with a reading progress bar, author box, previous and next links and related stories.',
      'Theme options page for the footer and social links; custom menu walker with aria-current.',
    ],
    built: 'The theme: templates, ACF blocks, helpers, admin tweaks, styles and the asset build.',
    improved: [
      'All template output escaped; media-library SVG icons sanitized with an allowlist.',
      'Options page restricted to administrators; real buttons with labels for the menu and slider controls.',
      'Redesigned as an off-white magazine with bold display type and cobalt labels; photos generated in Nano Banana.',
      'Moved from the deprecated node-sass to Dart Sass; Stylelint clean; CI builds the assets.',
    ],
    repo: gh('elvinci-wordpress-theme'),
    demo: demo('elvinci'),
    run: 'cp .env.example .env && ./scripts/setup.sh',
    note: 'ACF Pro is a paid plugin. The demo runs with it; without a key the theme falls back to native WordPress data.',
    color: 'lavender',
    screens: [
      shot('elvinci-wordpress-theme', 'site-home', 'Elvinci Journal home page with a full-width hero slide about a mountain cabin weekend and the latest posts', 'Home: hero slider and latest posts.'),
      shot('elvinci-wordpress-theme', 'site-sections', "Editor's pick with a large photo, and Read by topic columns for Home and Living, Travel and Work", "Editor's pick and topic columns.", 1140),
      shot('elvinci-wordpress-theme', 'site-post', 'Article page with category badge, large title, meta line and a lake photo', 'Article layout.'),
    ],
    admin: {
      summary: 'A quieter wp-admin with an editorial dashboard, so the editor sees what to write and fix next.',
      points: [
        '"Editorial desk" widget: published, drafts, scheduled, words live, stories per topic and the latest posts with covers.',
        'A "Needs attention" list of posts missing a cover, an excerpt or tags.',
        'Cover and reading-time columns in the posts list; welcome panel, news feed and Quick Draft removed.',
        'Login screen in the journal colours with the site name instead of the WordPress logo.',
      ],
      screens: [
        shot('elvinci-wordpress-theme', 'admin-dashboard', 'Dashboard with the Editorial desk widget: counts, stories per topic bars, latest posts and needs attention', 'Editorial desk widget.'),
        shot('elvinci-wordpress-theme', 'admin-posts', 'Posts list with cover thumbnails and a reading time column', 'Posts list with cover and reading time.'),
        shot('elvinci-wordpress-theme', 'admin-login', 'Branded login form: Elvinci Journal, editor sign-in, black button and a cobalt shadow', 'Branded login.', 600, 800),
      ],
    },
  },
  {
    slug: 'vue-color-generator',
    name: 'Vue Color Generator',
    kind: 'VUE 3 · THREE.JS · TEST ASSIGNMENT',
    summary: 'A Vue 3 and Quasar test assignment grown into a small color studio: random RGB colors repaint 3D models, with WCAG contrast, harmonies and delayed counters.',
    stack: ['Vue 3', 'Quasar', 'TypeScript', 'Three.js', 'Vite'],
    features: [
      'Start and stop generation of three numbers once per second (also with the space bar).',
      '3D studio: eight glTF models repainted by each new color, the accent takes the previous one.',
      'Color details: HEX, RGB and HSL with copy buttons, WCAG contrast with white and black text, five harmonies.',
      'Live and delayed counters with reset, and a select that renders any view, optionally three seconds behind.',
    ],
    built: 'The whole app: state and timers in the Composition API, typed components, the Three.js studio and the layout.',
    improved: [
      'Fixed the random range so 255 can be generated; delayed values are derived from timestamps, so they never drift.',
      'All timers and WebGL resources are released when the page unmounts.',
      'The build works from any sub-path; lint, type check and build run in CI; a Docker image serves it on the demo server.',
    ],
    repo: gh('vue-color-generator'),
    demo: demo('color-generator'),
    run: 'npm install && npm run dev',
    note: '3D models: Khronos glTF Sample Assets (CC0 and CC BY 4.0), credited in the app.',
    color: 'blue',
    screens: [
      shot('vue-color-generator', 'app-studio', 'Color Generator with a pink sofa in the 3D studio, the current hex value, RGB bars and a timeline of colors', '3D studio, current color and timeline.', 1120),
      shot('vue-color-generator', 'app-details', 'Color details: HEX, RGB and HSL values, contrast with white and black text and five harmony swatches', 'Color details with WCAG contrast and harmonies.', 702),
    ],
  },
  {
    slug: 'man-with-an-ax',
    name: 'Man with an Ax',
    kind: 'SCROLL-DRIVEN LANDING · CONCEPT',
    summary: 'A scroll-driven landing page for an original Norse saga game concept: scrubbed camera moves, pinned story lines, a horizontal realm rail and snow that settles on the headings.',
    stack: ['HTML', 'CSS', 'JavaScript', 'ScrollCraft', 'ffmpeg'],
    features: [
      'Two scroll-scrubbed video moves made from still artwork: the ridge, and a giant who opens his eyes.',
      'Pinned story lines over a carved stone, a horizontal rail of four realms and a pinned character reveal.',
      'Signature detail: snow settles on every heading while you stay still and blows off when you scroll hard.',
      'A gameplay section and an editions block, all clearly marked as a concept with nothing for sale.',
    ],
    built: 'Concept, story, art direction, the page, the snow effect and the scrub clips. The scroll engine is ScrollCraft (MIT).',
    improved: [
      'Redesign of a 2022 Gulp and Bootstrap fan page: original story and twelve images generated in Nano Banana instead of official game art.',
      'All text is real HTML and readable without JavaScript; reduced motion turns off snow and scrubbing.',
      'Phones get a 720p clip and a portrait crop of the hero; the snow canvas stops when the tab is hidden.',
    ],
    demo: demo('man-with-an-ax'),
    run: 'npx serve .',
    note: 'The game is fictional. The repository is private for now.',
    color: 'peach',
    screens: [
      shot('man-with-an-ax', 'site-hero', 'A father with an axe and his son with a lantern on a snowy ridge, headline A father, an axe, and the longest winter', 'Hero before the scrubbed camera move.'),
      shot('man-with-an-ax', 'site-realms', 'Horizontal rail of realm cards: Ember Hall, Frozen Sea and Mistvale', 'Realm rail.'),
      shot('man-with-an-ax', 'site-giant', 'A giant face frozen in a glacier with glowing eyes', 'The peak: the giant opens his eyes.'),
      shot('man-with-an-ax', 'site-kin', 'Three character portraits: Hakon the father, Eirik the son and Ulfa the seeress, with quotes', 'Characters.'),
      shot('man-with-an-ax', 'site-play', 'How it would play: Cut, Carry and Keep the fire cards with an axe, a sled and a campfire', 'Gameplay loops.', 1240),
      shot('man-with-an-ax', 'site-editions', 'Editions slider: the Standard edition with a cloth map on an oak table and tabs for Saga and Collector’s', 'Editions slide across the table as you scroll.'),
      shot('man-with-an-ax', 'site-close', 'A father and son by a campfire in a snowy forest, headline Light the fire. The road starts at dawn.', 'Closing scene with the footer.'),
    ],
  },
  {
    slug: 'murmur',
    name: 'Murmur',
    kind: 'CREATIVE DEVELOPMENT · THREE.JS · WORK IN PROGRESS',
    summary: 'A four-minute interactive film in six chapters: one starling with a white feather crosses an alpine valley from sunset to sunrise inside a murmuration of up to 18,800 birds.',
    stack: ['Three.js', 'WebGL 2', 'GLSL', 'Web Audio', 'Blender', 'Csound', 'Vite', 'Playwright'],
    features: [
      'Scroll, swipe or arrow keys fly the camera along a reversible four-minute track; Watch film plays it start to finish.',
      'Six painted environments brought to life with shaders: ripples, mist, cloud shadows, a storm front with rain and lightning, and a sunrise.',
      'A flock of shader silhouettes, 240 mesh birds steering by their nearest neighbours and a rigged foreground starling that glances where you tap.',
      'An original score mixed live in Web Audio with wind, rain, water, calls and wingbeats that follow the wing phase.',
    ],
    built: 'Concept, art direction, the 24-bone Blender starling and its flock variant, every shader, the flight and flock simulation, the Csound score, the Web Audio mix, Playwright checks and the deploy pipeline.',
    improved: [
      'Canvas fallback for browsers without WebGL 2 or when the model fails: the same birds as silhouettes over the paintings.',
      'Reduced motion starts the film paused and turns off lightning; every chapter has its own link and keyboard controls.',
      'Phones and lower frame rates get a smaller flock; the score loads only after the visitor turns sound on.',
      'Playwright compares the sky and flock at the same simulation time across gestures, and checks replay, touch and the no-WebGL path.',
    ],
    demo: demo('murmur'),
    run: 'npm ci && npm run dev',
    note: 'Work in progress: chapters, motion and sound are still changing. First version in 2 h 37 min of active work over one day (9 h 22 min with breaks). Paintings generated with AI image tools from the original art direction. The repository is private for now.',
    color: 'lavender',
    screens: [
      shot('murmur', 'site-opening', 'Murmur opening screen: a starling with a pale feather flies over a sunset lake toward a murmuration crossing the sun, with the title and a Watch film button', 'The Gathering: the opening screen.'),
      shot('murmur', 'site-journey', 'Two starlings over a gorge lake at sunset while the flock streams past the cliffs', 'The Journey: through the mountain pass.'),
      shot('murmur', 'site-storm', 'The starling in a crosswind under indigo thunderheads and slanted rain over a steel-blue lake', 'The Storm: wind, rain and lightning move together.'),
      shot('murmur', 'site-alone', 'A single starling skims its reflection over a misty blue lake', 'Alone: the bird and its reflection.'),
      shot('murmur', 'site-return', 'Three starlings in violet morning mist as the flock reforms behind them', 'The Return: companions in the morning fog.'),
      shot('murmur', 'site-together', 'Three starlings and the full flock converging against the rising sun above a golden river', 'Together: the flock against the sunrise.'),
      shot('murmur', 'site-end', 'Credits screen: No one flies alone, with Replay film and Explore portfolio links over the sunrise valley', 'Credits.'),
    ],
  },
];

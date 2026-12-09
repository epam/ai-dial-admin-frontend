#!/usr/bin/env node
/*
 * Lists added diff lines that look like a UI-kit adoption case, grouped by
 * signal. It only finds candidates — every hit still has to be read in
 * context and checked against the kit API (see SKILL.md).
 *
 *   node .claude/skills/ui-kit-review/scan-diff.mjs              # working tree vs HEAD
 *   node .claude/skills/ui-kit-review/scan-diff.mjs --base origin/development
 *   node .claude/skills/ui-kit-review/scan-diff.mjs --pr 1234    # needs `gh`
 *   node .claude/skills/ui-kit-review/scan-diff.mjs --all        # every tracked file at HEAD
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const KIT_CSS = 'node_modules/@epam/ai-dial-ui-kit/dist/index.css';
const KIT_MANIFEST =
  'node_modules/@epam/ai-dial-ui-kit/dist/components-manifest.json';
const APP_THEME_CSS = 'apps/ai-dial-admin/src/scss/app-theme.css';

/* Palette-named utilities the app theme maps to a theme variable (`--background-color-yellow-400` → `bg-yellow-400`). */
const THEME_UTILITY_PREFIX = { background: 'bg', text: 'text', border: 'border', divide: 'divide', outline: 'outline' };
const THEMED_PALETTE = new Set(
  existsSync(APP_THEME_CSS)
    ? [...readFileSync(APP_THEME_CSS, 'utf8').matchAll(/--(background|text|border|divide|outline)-color-([a-z]+-\d{2,3})\s*:/g)].map(
        ([, kind, name]) => `${THEME_UTILITY_PREFIX[kind]}-${name}`,
      )
    : [],
);

/* Legacy `Dial*` names that are not superseded components: data types, enums
   and the 1.0 components that still have no 2.0 replacement. */
const LEGACY_ALLOWLIST = new Set([
  'DialItemType',
  'DialFile',
  'DialFileNodeType',
  'DialPagination',
  'DialFileName',
  'DialInputPopup',
  /* File-manager data types. */
  'DialCopiedItem',
  'DialDeletedItem',
  'DialUploadFileItem',
  'DialFilePermission',
]);

/* Files whose custom typography is an accepted exception. Add a path only
   together with an entry under "Accepted exceptions" in SKILL.md. */
const TYPOGRAPHY_EXEMPT_PATHS = [];

const SOURCE = 'source';
const SPEC = 'spec';

const SIGNALS = [
  {
    id: 'legacy-dial-component',
    scope: SOURCE,
    /* A JSX tag (not a `Promise<DialX>` generic) or a bare name inside a
       multi-line import list. */
    re: /(?:^|[\s({])<(Dial[A-Z]\w*)[\s/>]|^\s*(Dial[A-Z]\w*),?\s*$/,
    hint: '1.0 kit component — confirm a 2.0 replacement via MCP (searchEntity shows "Use instead")',
    /* Admin's own domain types (`DialRole`, `DialApplication`, … in
       `@/models`) share the prefix, so only names the kit ships count. */
    skip: (line, match, tag, kitNames) => {
      const name = match[1] ?? match[2];
      return (
        LEGACY_ALLOWLIST.has(name) ||
        (kitNames != null && !kitNames.has(name)) ||
        /Dto$/.test(name) ||
        /DialFileManager|DialFoldersTree/.test(line)
      );
    },
  },
  {
    id: 'error-text-markup',
    scope: SOURCE,
    re: /dial-(tiny|caption)-text[^'"`]*\btext-error\b|\btext-error\b[^'"`]*dial-(tiny|caption)-text/,
    hint: 'hand-rolled ErrorText (`dial-tiny-text text-error`)',
  },
  {
    id: 'caption-text-markup',
    scope: SOURCE,
    re: /dial-tiny-text[^'"`]*\btext-secondary\b|\btext-secondary\b[^'"`]*dial-tiny-text/,
    hint: 'hand-rolled CaptionText (`dial-tiny-text text-secondary`)',
  },
  {
    id: 'error-text-wiring',
    scope: SOURCE,
    re: /<(ErrorText|CaptionText)\b/,
    hint: 'no live-region role since kit 0.16 — needs id + aria-describedby, or a pre-mounted alert/status region',
    /* `announce` renders the kit's always-mounted LiveRegion around the text,
       and usually sits on a later line of the tag. */
    skip: (line, match, tag) => /\bannounce=/.test(tag),
  },
  {
    id: 'alert-role-assumption',
    scope: SPEC,
    re: /getByRole\(\s*['"]alert['"]|role:\s*['"]alert['"]/,
    hint: 'test may assume ErrorText/CaptionText renders role="alert"',
  },
  {
    id: 'live-region',
    scope: SOURCE,
    re: /role=["'](alert|status)["']|aria-live=/,
    hint: 'conditionally mounted live regions announce unreliably; check it is mounted before its text',
  },
  {
    id: 'raw-control',
    scope: SOURCE,
    re: /<(button|select|textarea|mark)\b|<input\b[^>]*type=["'](checkbox|radio|range)["']/,
    hint: 'raw control — Button/IconButton/LinkButton, Select, Textarea, Checkbox, Radio, Slider, Highlight',
  },
  {
    id: 'hand-rolled-table',
    scope: SOURCE,
    re: /<table\b|aria-sort=|role=["'](grid|table|columnheader)["']/,
    hint: 'native or ARIA table — the app Grid (AG Grid, src/components/Grid); a static read-only table may stay native',
  },
  {
    id: 'loading-placeholder',
    scope: SOURCE,
    re: /\banimate-(spin|pulse)\b/,
    hint: 'Spinner / Skeleton',
  },
  {
    id: 'hand-rolled-popover',
    scope: SOURCE,
    /* Document/window listeners only: `getBoundingClientRect` is nearly always
       measurement (virtualization, scroll, resize) and buried
       every real hit in a whole-repo audit. */
    re: /(?:document|window)\.addEventListener\(\s*['"](pointerdown|mousedown|keydown)['"]/,
    hint: 'outside-click / Escape / manual positioning — Dropdown (renderOverlay), Popup, InteractiveTooltip',
  },
  {
    id: 'widget-role',
    scope: SOURCE,
    re: /role=["'](tablist|tab|tooltip|switch|progressbar|meter|dialog|menu)["']/,
    hint: 'widget role on custom markup — Tabs, Tooltip, Switch, ProgressBar, Popup, Dropdown',
  },
  {
    id: 'inline-width-bar',
    scope: SOURCE,
    re: /style=\{\{\s*width:\s*`?\$?\{?[^}]*%/,
    hint: 'track/fill bar — ProgressBar (role is fixed to progressbar)',
  },
  {
    id: 'state-screen-layout',
    scope: SOURCE,
    re: /size-full[^'"`]*items-center[^'"`]*justify-center|justify-center[^'"`]*size-full/,
    hint: 'centred full-area state — StateScreen (full screen only) or NoDataContent / ErrorMessageNotification',
  },
  {
    id: 'notification-markup',
    scope: SOURCE,
    re: /rounded-xl[^'"`]*bg-layer-sunken[^'"`]*p-3|Icon(AlertTriangle|AlertCircle|InfoCircle)Filled/,
    hint: 'section-message look-alike — Notification / *MessageNotification',
  },
  {
    id: 'hand-rolled-badge',
    scope: SOURCE,
    /* A small tinted or rimmed pill on a `span`: the AND/OR, status and value chips that kept slipping in. */
    re: /<span\b[^>]*className=["'`][^"'`]*\b(?:rounded(?:-\w+)?\b[^"'`]*\b(?:bg-(?:control-accent-alpha|success|error|warning|info)|border-(?:accent|success|error|warning))\b|(?:bg-(?:control-accent-alpha|success|error|warning|info)|border-(?:accent|success|error|warning))\b[^"'`]*\brounded(?:-\w+)?\b)/,
    hint: 'tinted/rimmed label pill — Badge (static: BadgeVariant.Filled + BadgeColor, or Outlined) or Tag (selectable/removable)',
  },
  {
    id: 'stock-palette-color',
    scope: SOURCE,
    re: /\b(text|bg|border|fill|stroke|ring|outline|divide|from|to|via)-((?:gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/,
    hint: 'stock Tailwind colour — a theme token (`a11y.md` § Contrast); stock colours ignore the theme and break AA',
    /* `app-theme.css` themes a few palette-named utilities (`bg-yellow-400` → `--bg-yellow-400`); those are tokens.
       Its own `--…-color-…` declarations are skipped too. */
    skip: (line, match) => /^\s*--/.test(line) || THEMED_PALETTE.has(`${match[1]}-${match[2]}`),
  },
  {
    id: 'svg-background-image',
    scope: SOURCE,
    re: /background(?:-image)?\s*:[^;]*url\([^)]*\.svg/,
    hint: 'an SVG loaded as a background cannot read theme variables — if the glyph is theme-coloured, use `mask-image` with a token `background-color`',
  },
];

/* `.svg` assets under `public/`: an illustration drawn in one theme's colours. Brand and entity-type gradients
   are fixed on purpose; a surface or stroke colour is not. */
const SVG_SIGNALS = [
  {
    id: 'svg-theme-hex',
    /* `fill`/`stroke` only: gradient stops are the entity-type and brand colours, fixed on purpose. */
    re: /\b(?:fill|stroke)=["']#(?!(?:fff|ffffff|fcfcfc|000|000000)["'])[0-9a-fA-F]{3,6}["']/i,
    hint: 'hardcoded colour in an SVG — a theme surface/stroke/text colour goes in `style="fill: var(--token, #fallback)"` (see 403.svg); a fixed brand or entity-type colour may stay',
  },
];

/* Typography must come from the kit's `dial-*-text` scale only. A value read
   through `var(--…)` is the caller-driven CSS-var channel and is left to the
   reviewer. */
const CUSTOM_TYPOGRAPHY_SIGNALS = [
  {
    id: 'custom-typography-class',
    test: (path) => /\.tsx?$/.test(path),
    re: /(?:^|[\s'"`:])((?:[a-z-]+:)*(?:text-(?:xs|sm|base|lg|[2-9]?xl|\[[\d.]+(?:px|rem|em)\])|font-(?:mono|serif|sans|thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\[\d+\])|leading-[\w[\].-]+|tracking-[\w[\].-]+))(?=$|[\s'"`!])/,
    hint: 'Tailwind size/weight/family/leading/tracking utility — use a kit `dial-*-text` class (`font-mono` → `dial-code-text`) (getEntityDetails("typography"))',
  },
  {
    id: 'custom-typography-style',
    test: (path) => /\.tsx?$/.test(path),
    /* A value, not a `fontFamily: string` field of a *Typography interface. */
    re: /\b(fontSize|lineHeight|fontWeight|fontFamily|letterSpacing)\s*:(?!\s*(?:string|number)\b)/,
    hint: 'inline typography style — use a kit `dial-*-text` class',
  },
  {
    id: 'custom-typography-css',
    test: (path) => /\.s?css$/.test(path),
    re: /^\s*(font-size|line-height|font-weight|letter-spacing|font-family|font)\s*:(?![^;]*var\(--)/,
    hint: 'typography declared in a stylesheet — only em-relative pseudo-element glyphs may do this, with a comment',
  },
  {
    id: 'redefined-kit-typography',
    test: (path) => /\.s?css$/.test(path),
    re: /\.dial-[a-z0-9-]+-text\b[^{]*\{/,
    hint: 'a local `.dial-*-text` rule shadows the kit scale and drifts on upgrade',
  },
  {
    id: 'typography-important',
    test: (path) => /\.s?css$/.test(path),
    re: /(font-size|line-height|font-weight|letter-spacing)\s*:[^;]*!important/,
    hint: '`!important` on typography overrides the class the caller passed',
  },
  {
    id: 'lead-text-double-case',
    test: (path) => /\.tsx?$/.test(path),
    re: /dial-[a-z]+-lead[a-z-]*-text[^'"`]*\b(uppercase|tracking-)|\b(uppercase|tracking-[\w[\].-]+)[^'"`]*dial-[a-z]+-lead[a-z-]*-text|-lead[a-z-]*-text[^\n]*\.toUpperCase\(/,
    hint: '`*-lead-*` classes uppercase and track themselves — drop `uppercase`/`tracking-*`/`.toUpperCase()`',
  },
];

/* Every `Dial*` name the installed kit publishes, or null when it is not installed. */
const readKitDialNames = () => {
  if (!existsSync(KIT_MANIFEST)) {
    return null;
  }
  const manifest = readFileSync(KIT_MANIFEST, 'utf8');
  return new Set(
    [...manifest.matchAll(/"(Dial[A-Z]\w*)"/g)].map((m) => m[1]),
  );
};

const readKitTypography = () => {
  if (!existsSync(KIT_CSS)) {
    return null;
  }
  const css = readFileSync(KIT_CSS, 'utf8');
  return new Set(
    [...css.matchAll(/\.(dial-[a-z0-9-]+-text)\b/g)].map((m) => m[1]),
  );
};

const parseArgs = (argv) => {
  const args = { base: null, pr: null, all: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--base') args.base = argv[(i += 1)];
    else if (argv[i] === '--pr') args.pr = argv[(i += 1)];
    else if (argv[i] === '--all') args.all = true;
  }
  return args;
};

const readDiff = ({ base, pr, all }) => {
  const options = { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 };
  if (all) {
    /* HEAD against the empty tree reports every tracked line as added. */
    const emptyTree = execFileSync(
      'git',
      ['hash-object', '-t', 'tree', '--stdin'],
      { ...options, input: '' },
    ).trim();
    return execFileSync(
      'git',
      ['diff', '--unified=0', emptyTree, 'HEAD'],
      options,
    );
  }
  if (pr) {
    return execFileSync('gh', ['pr', 'diff', pr], options);
  }
  const range = base ? [`${base}...HEAD`] : ['HEAD'];
  return execFileSync('git', ['diff', '--unified=0', ...range], options);
};

/* Test scaffolding (`test-setup.tsx`, `test-mocks/`) sits beside `src/`, so it
   is never scanned. */
const isReviewedFile = (path) =>
  (/^apps\/[^/]+\/src\/.*\.(tsx?|s?css)$/.test(path) || isSvgAsset(path)) &&
  !/\/(dist|out-tsc|\.next)\//.test(path);

const isSvgAsset = (path) => /^apps\/[^/]+\/public\/.*\.svg$/.test(path);

const isSpecFile = (path) =>
  /\/tests?\/|\.spec\.|\.stories\.|\/mocks\//.test(path);

const isCommentLine = (text) => /^\s*(\/\/|\/\*|\*|\{\/\*)/.test(text);

/** Yields `{ path, line, text }` for every added line of a reviewed file. */
const addedLines = function* (diff) {
  let path = null;
  let line = 0;
  for (const raw of diff.split('\n')) {
    if (raw.startsWith('+++ ')) {
      const target = raw.slice(4).replace(/^b\//, '');
      path = target === '/dev/null' ? null : target;
      continue;
    }
    const hunk = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunk) {
      line = Number(hunk[1]);
      continue;
    }
    if (path == null || !isReviewedFile(path)) continue;
    if (raw.startsWith('+')) {
      yield { path, line, text: raw.slice(1) };
      line += 1;
    } else if (!raw.startsWith('-') && !raw.startsWith('\\')) {
      line += 1;
    }
  }
};

/** Joins an added line with the consecutive added lines after it, up to the end of its JSX tag. */
const jsxTagText = (lines, index) => {
  const { path, line } = lines[index];
  let text = '';
  for (let i = index; i < lines.length && i < index + 12; i += 1) {
    const next = lines[i];
    if (next.path !== path || next.line !== line + (i - index)) break;
    text += `${next.text}\n`;
    if (/\/?>\s*$/.test(next.text)) break;
  }
  return text;
};

const scan = (diff, typography, kitNames) => {
  const hits = new Map();
  const add = (id, hint, entry) => {
    if (!hits.has(id)) hits.set(id, { hint, entries: [] });
    hits.get(id).entries.push(entry);
  };

  const lines = [...addedLines(diff)];
  for (const [index, { path, line, text }] of lines.entries()) {
    if (isCommentLine(text)) continue;
    const isSpec = isSpecFile(path);
    const entry = `${path}:${line}  ${text.trim().slice(0, 140)}`;

    if (isSvgAsset(path)) {
      for (const signal of SVG_SIGNALS) {
        if (signal.re.test(text)) add(signal.id, signal.hint, entry);
      }
      continue;
    }

    for (const signal of SIGNALS) {
      if ((signal.scope === SPEC) !== isSpec) continue;
      const match = text.match(signal.re);
      if (
        match &&
        !signal.skip?.(text, match, jsxTagText(lines, index), kitNames)
      ) {
        add(signal.id, signal.hint, entry);
      }
    }

    if (isSpec) continue;

    const typographySignals = TYPOGRAPHY_EXEMPT_PATHS.some((re) =>
      re.test(path),
    )
      ? []
      : CUSTOM_TYPOGRAPHY_SIGNALS;
    for (const signal of typographySignals) {
      const match = signal.test(path) && text.match(signal.re);
      if (match) {
        add(
          signal.id,
          signal.hint,
          match[1] ? `${entry}  [${match[1]}]` : entry,
        );
      }
    }

    const nearby = (from, to) =>
      lines
        .slice(Math.max(0, index + from), index + to)
        .filter((other) => other.path === path)
        .map((other) => other.text)
        .join('\n');

    if (/\brenderOverlay=/.test(text) && !/overlayRole=/.test(nearby(-25, 5))) {
      add(
        'dropdown-overlay-role',
        'renderOverlay without overlayRole — the overlay is role="menu"; set DropdownOverlayRole.Dialog (+ overlayAriaLabel) or None unless it holds only menu items',
        entry,
      );
    }

    if (
      /<Spinner\b/.test(text) &&
      !/ariaLabel=|aria-hidden/.test(jsxTagText(lines, index)) &&
      !/aria-hidden/.test(nearby(-2, 0))
    ) {
      add(
        'spinner-name',
        'Spinner without ariaLabel announces English "Loading" — pass ariaLabel={t(…)}, or wrap it in <span aria-hidden> inside an already named element',
        entry,
      );
    }

    if (
      /<Icon[A-Z]\w*/.test(text) &&
      !/<Icon\w*Filled\b/.test(text) &&
      text.includes('/>') &&
      !/stroke=|\.\.\.BASE_/.test(text)
    ) {
      add(
        'icon-stroke',
        'Tabler icon without stroke={DIAL_KIT_ICON_STROKE} (filled glyphs and 48px+ empty-state art are exempt)',
        entry,
      );
    }

    // A scale step without its `-text` suffix (`dial-small`) is no class at all, and the `-text` check
    // below cannot see it. Needs no kit CSS: no kit typography class is a bare step.
    for (const [, name] of text.matchAll(
      /(?<![\w-])(dial-(?:display\d|h\d|body|small|tiny|caption|code|italic))(?![\w-])/g,
    )) {
      add(
        'unknown-typography',
        'a kit scale step without its `-text` suffix — it compiles to nothing; use the `dial-*-text` class',
        `${entry}  [${name}]`,
      );
    }

    if (typography) {
      for (const [, name] of text.matchAll(/\b(dial-[a-z0-9-]+-text)\b/g)) {
        if (!name.startsWith('dial-kit-') && !typography.has(name)) {
          add(
            'unknown-typography',
            'not a class in the installed kit CSS — it compiles to nothing (unless app-theme.css defines it)',
            `${entry}  [${name}]`,
          );
        }
      }
    }
  }
  return hits;
};

const main = () => {
  const args = parseArgs(process.argv.slice(2));
  const typography = readKitTypography();
  const kitNames = readKitDialNames();
  const hits = scan(readDiff(args), typography, kitNames);

  if (typography == null) {
    console.log(`! ${KIT_CSS} not found — typography check skipped\n`);
  }
  if (kitNames == null) {
    console.log(
      `! ${KIT_MANIFEST} not found — every Dial* name is reported, @/models types included\n`,
    );
  }
  if (hits.size === 0) {
    console.log('No UI-kit signals in the added lines.');
    return;
  }
  for (const [id, { hint, entries }] of hits) {
    console.log(`## ${id} (${entries.length}) — ${hint}`);
    for (const entry of entries) console.log(`  ${entry}`);
    console.log('');
  }
};

main();

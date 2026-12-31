import baseConfig from '../../eslint.config.mjs';

const ENTITY_HEADERS =
  'SimpleEntityHeader|SimpleHeader|AssetHeader|SkillHeader|ConversationHeader|ContainersHeader|ImagesHeader|PublicationsHeader';
const PLAIN_BUTTONS =
  'button|Button|PrimaryButton|NeutralButton|DangerButton|GhostButton|LinkButton|IconButton|GhostIconButton';

const PLAIN_HEADER_BUTTON = {
  selector: `JSXElement[openingElement.name.name=/^(${ENTITY_HEADERS})$/] > .children JSXOpeningElement[name.name=/^(${PLAIN_BUTTONS})$/]`,
  message:
    'A plain button in an entity header does not collapse into the "…" menu. Declare it with <HeaderActions actions={[…]} />.',
};
const HAND_BUILT_SURFACE = {
  selector: 'Literal[value=/(?=.*bg-layer-raised-subtle)(?=.*rounded-tl-xl)/]',
  message: 'Build the page with ListPage or DetailPage: they own the page surface.',
};

export default [
  ...baseConfig,
  {
    ignores: ['next-env.d.ts'],
  },
  {
    files: ['src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': ['error', PLAIN_HEADER_BUTTON, HAND_BUILT_SURFACE],
    },
  },
  {
    // The templates, the panels beside a page, and the audit pages that still lay themselves out.
    files: [
      'src/components/Common/PageTemplates/**/*.tsx',
      'src/components/Analytics/Tables/ColumnPanel.tsx',
      'src/components/Analytics/Tables/access/RolePanel.tsx',
      'src/components/ActivityAudit/View/AuditView.tsx',
      'src/components/ActivityAudit/Rollback/SystemRollback.tsx',
    ],
    rules: {
      'no-restricted-syntax': ['error', PLAIN_HEADER_BUTTON],
    },
  },
  {
    files: ['src/**/*.tsx'],
    // System Properties is the one page without the raised surface that the templates own.
    ignores: ['src/components/Common/PageTemplates/**', 'src/components/SystemProperties/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@/src/components/Common/PageHeader/PageHeader',
              message: 'Build the page with ListPage: it owns the header, tabs, surface and their alignment.',
            },
            {
              name: '@/src/components/Common/PageTemplates/PageLayout',
              message: 'Build the page with ListPage or DetailPage.',
            },
            {
              name: '@/src/constants/main-layout',
              importNames: ['ENTITY_VIEW_CLASS_NAME', 'DETAIL_VIEW_SCROLL_CLASS_NAME'],
              message: 'Build the page with DetailPage: it owns the header, surface and scrolling.',
            },
          ],
        },
      ],
    },
  },
];

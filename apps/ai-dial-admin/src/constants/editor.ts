import { Container } from '@/src/models/deployments/containers';
import { Image } from '@/src/models/deployments/images';
import { EditorOptions } from '@/src/types/editor';

const defaultOptions: EditorOptions = {
  minimap: { enabled: false },
  selectOnLineNumbers: false,
  automaticLayout: true,
  scrollBeyondLastLine: false,
  wordWrap: 'on',
  diffWordWrap: 'on',
  smoothScrolling: true,
  stickyScroll: { enabled: false },
  overviewRulerLanes: 0,
  scrollbar: {
    verticalScrollbarSize: 6,
    verticalSliderSize: 6,
    horizontalScrollbarSize: 6,
    horizontalSliderSize: 6,
  },
};

export const diffEditorOptions: EditorOptions = {
  ...defaultOptions,
  minimap: { enabled: true },
  overviewRulerLanes: 3,
  readOnly: true,
  renderIndicators: false,
  renderOverviewRuler: true,
  glyphMargin: false,
  // Force side-by-side so both original and modified panes get word wrap (Monaco bug workaround)
  useInlineViewWhenSpaceIsLimited: false,
};

export const editorOptions: EditorOptions = {
  ...defaultOptions,
  formatOnType: true,
  formatOnPaste: true,
};

export const IMAGE_IGNORED_FIELDS: (keyof Image)[] = ['id'];
export const CONTAINER_IGNORED_FIELDS: (keyof Container)[] = ['name', '$type'];

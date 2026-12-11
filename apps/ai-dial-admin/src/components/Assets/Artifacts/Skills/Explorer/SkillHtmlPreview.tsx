'use client';

import { FC } from 'react';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  html: string;
}

/**
 * A saved or staged HTML file shown from its source. The empty `sandbox` is deliberate: it allows no script, form,
 * popup or same-origin access, so the previewed page cannot run or reach the admin whatever the page's CSP does.
 * The attachment canvas is not used for HTML because its frame is `allow-scripts allow-same-origin`.
 * The frame stays white on every theme: an HTML file without its own background renders dark default text, which
 * would be unreadable over a dark admin surface, so this is the page's canvas, not an admin theme surface.
 */
const SkillHtmlPreview: FC<Props> = ({ html }) => {
  const t = useI18n();

  return (
    <iframe
      title={t(SkillExplorerI18nKey.HtmlPreviewTitle)}
      sandbox=""
      srcDoc={html}
      className="h-full w-full border-none bg-white"
    />
  );
};

export default SkillHtmlPreview;

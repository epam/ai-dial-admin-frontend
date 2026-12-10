'use client';

import { FC } from 'react';

import { DIAL_KIT_ICON_STROKE, LiveRegion, LiveRegionElement } from '@epam/ai-dial-ui-kit';
import { IconUpload } from '@tabler/icons-react';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  isVisible: boolean;
}

/** Covers the explorer while a file drag is over it. The status text stays mounted so that a drag is announced. */
const SkillFileDropOverlay: FC<Props> = ({ isVisible }) => {
  const t = useI18n();
  const title = t(SkillExplorerI18nKey.DropOverlayTitle);
  const subtitle = t(SkillExplorerI18nKey.DropOverlaySubtitle);

  return (
    <>
      <LiveRegion visuallyHidden as={LiveRegionElement.Span}>
        {isVisible ? `${title}. ${subtitle}` : ''}
      </LiveRegion>
      {isVisible && (
        <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
          <div aria-hidden className="flex flex-col items-center text-center">
            <IconUpload size={100} className="text-accent-primary" stroke={DIAL_KIT_ICON_STROKE} aria-hidden />
            <span className="dial-h3-text mt-5">{title}</span>
            <span className="dial-small-text mt-4">{subtitle}</span>
          </div>
        </div>
      )}
    </>
  );
};

export default SkillFileDropOverlay;

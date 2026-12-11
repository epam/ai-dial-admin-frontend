import { FC } from 'react';

import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import LabelledText from '@/src/components/Common/LabelledText/LabelledText';
import { EntityFieldsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { DialSkillResource } from '@/src/models/dial/resource';

interface Props {
  skill: DialSkillResource;
}

/**
 * Read-only skill metadata (path/author/dates, via the shared `ResourceInfoHeader` every other asset's
 * Properties uses), shown above the file explorer. The folder field that drives Move returns here once Core
 * supports it — see https://github.com/epam/ai-dial-core/issues/1861 — so `SkillView` keeps its move-on-save logic.
 */
const SkillAssetProperties: FC<Props> = ({ skill }) => {
  const t = useI18n();

  return (
    <ResourceInfoHeader
      entity={skill}
      prefix={<LabelledText label={t(EntityFieldsI18nKey.path)} text={skill.path} />}
    />
  );
};

export default SkillAssetProperties;

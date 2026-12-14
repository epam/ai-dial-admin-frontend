'use client';

import { Input, Label } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import PackageDeployments from '@/src/components/Assets/Platform/InferencePackages/PackageDeployments';
import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import { EntityFieldsI18nKey, InferencePackagesI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { DialPackageResource } from '@/src/models/dial/resource';

interface Props {
  entity: DialPackageResource;
  onChange: (entity: DialPackageResource) => void;
}

/**
 * One page, no tabs. The name is the identity and lives in the header only, so it is neither repeated here nor
 * editable: Core has no display name to edit instead.
 */
const TabsContent: FC<Props> = ({ entity, onChange }) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();

  return (
    <div className="flex flex-col">
      <ResourceInfoHeader entity={entity} />
      <div className="detail-body flex flex-col gap-y-6">
        <Input
          id="description"
          containerClassName={STANDARD_CONTROL_WIDTH}
          labelProps={{ label: t(EntityFieldsI18nKey.description) }}
          placeholder={t(InferencePackagesI18nKey.DescriptionPlaceholder)}
          value={entity.description ?? ''}
          disabled={isReadOnlyAdmin}
          onChange={(description) => onChange({ ...entity, description })}
        />
        <div className={`flex flex-col gap-y-2 ${STANDARD_CONTROL_WIDTH}`}>
          <Label label={t(InferencePackagesI18nKey.Deployments)} required />
          <PackageDeployments
            members={Array.isArray(entity.deployments) ? entity.deployments : []}
            onChange={(deployments) => onChange({ ...entity, deployments })}
          />
        </div>
      </div>
    </div>
  );
};

export default TabsContent;

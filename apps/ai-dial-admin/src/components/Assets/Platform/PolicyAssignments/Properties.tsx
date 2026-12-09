'use client';

import { Input } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { EntityFieldsI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { getExpiresAtError } from '@/src/utils/policies/validation';

interface Props {
  entity: PolicyAssignmentEntity;
  onChange: (entity: PolicyAssignmentEntity) => void;
}

/** The fixed fields Core keeps on an assignment: it has no free-form property map to list instead. */
const PolicyAssignmentProperties: FC<Props> = ({ entity, onChange }) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const expiresAtError = getExpiresAtError(entity.expiresAt);

  return (
    <div className="flex flex-col gap-y-6">
      <Input
        id="source"
        containerClassName={STANDARD_CONTROL_WIDTH}
        labelProps={{ label: t(PolicyAssignmentsI18nKey.Source) }}
        value={entity.source ?? ''}
        disabled={isReadOnlyAdmin}
        onChange={(source) => onChange({ ...entity, source })}
      />
      <Input
        id="ticket"
        containerClassName={STANDARD_CONTROL_WIDTH}
        labelProps={{ label: t(PolicyAssignmentsI18nKey.Ticket) }}
        value={entity.ticket ?? ''}
        disabled={isReadOnlyAdmin}
        onChange={(ticket) => onChange({ ...entity, ticket })}
      />
      <Input
        id="description"
        containerClassName={STANDARD_CONTROL_WIDTH}
        labelProps={{ label: t(EntityFieldsI18nKey.description) }}
        value={entity.description ?? ''}
        disabled={isReadOnlyAdmin}
        onChange={(description) => onChange({ ...entity, description })}
      />
      <Input
        id="expiresAt"
        containerClassName={STANDARD_CONTROL_WIDTH}
        labelProps={{ label: t(PolicyAssignmentsI18nKey.ExpiresAt) }}
        placeholder="2027-01-01T00:00:00Z"
        value={entity.expiresAt ?? ''}
        disabled={isReadOnlyAdmin}
        error={expiresAtError ? t(expiresAtError) : undefined}
        invalid={!!expiresAtError}
        onChange={(expiresAt) => onChange({ ...entity, expiresAt })}
      />
    </div>
  );
};

export default PolicyAssignmentProperties;

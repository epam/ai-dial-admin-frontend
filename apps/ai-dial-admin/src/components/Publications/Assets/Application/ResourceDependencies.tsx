'use client';

import { FC } from 'react';

import { NoDataContent } from '@epam/ai-dial-ui-kit';

import Requests from '@/src/components/Assets/Entities/Apps/ResourceDependencies/Requests';
import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { ApplicationPublication } from '@/src/models/dial/publications';

interface Props {
  publication: ApplicationPublication;
}

const noop = () => undefined;

/**
 * The reviewed application's declaration and its admin consent. Consent is read and written on the copy the
 * view shows (`assetPath`): the review copy while pending, which Core moves to the target on approval.
 */
const ApplicationResourceDependencies: FC<Props> = ({ publication }) => {
  const t = useI18n();
  const application = publication.applicationResources?.[0];
  const dependencies = application?.applicationResource?.resource_dependencies;

  if (!application?.assetPath) {
    return <NoDataContent title={t(ResourceDependenciesI18nKey.ConsentUnavailable)} />;
  }

  return (
    <Requests
      dependencies={dependencies}
      savedDependencies={dependencies}
      appPath={application.assetPath}
      isReadOnly
      onChange={noop}
    />
  );
};

export default ApplicationResourceDependencies;

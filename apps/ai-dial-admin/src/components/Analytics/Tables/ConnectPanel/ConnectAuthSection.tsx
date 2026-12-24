import { FC } from 'react';

import ConnectCodeBlock from '@/src/components/Analytics/Tables/ConnectPanel/ConnectCodeBlock';
import ConnectHeading from '@/src/components/Analytics/Tables/ConnectPanel/ConnectHeading';
import { ConnectSection, RegisterHeading } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  snippet: string;
  registerHeading: RegisterHeading;
}

const ConnectAuthSection: FC<Props> = ({ snippet, registerHeading }) => {
  const t = useI18n();

  return (
    <section className="flex flex-col gap-3">
      <ConnectHeading id={ConnectSection.Authentication} registerHeading={registerHeading} />
      <div className="flex flex-col gap-4 pl-3 dial-small-paragraph-text text-primary">
        <p>{t(AnalyticsTablesI18nKey.ConnectAuthHint)}</p>
        <ConnectCodeBlock
          section={ConnectSection.Authentication}
          labelKey={AnalyticsTablesI18nKey.ConnectShellBlock}
          value={snippet}
        />
      </div>
    </section>
  );
};

export default ConnectAuthSection;

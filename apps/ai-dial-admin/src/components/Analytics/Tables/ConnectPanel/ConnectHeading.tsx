import classNames from 'classnames';
import { FC } from 'react';

import { CONNECT_SECTION_TITLE_KEY } from '@/src/components/Analytics/Tables/ConnectPanel/constants';
import { ConnectSection, RegisterHeading } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { useI18n } from '@/src/locales/client';

interface Props {
  id: ConnectSection;
  isSubsection?: boolean;
  registerHeading: RegisterHeading;
}

const ConnectHeading: FC<Props> = ({ id, isSubsection, registerHeading }) => {
  const t = useI18n();
  const Heading = isSubsection ? 'h4' : 'h3';

  return (
    <Heading
      ref={(heading) => registerHeading(id, heading)}
      tabIndex={-1}
      className={classNames('text-primary', isSubsection ? 'dial-small-semi-text' : 'dial-h3-text')}
    >
      {t(CONNECT_SECTION_TITLE_KEY[id])}
    </Heading>
  );
};

export default ConnectHeading;

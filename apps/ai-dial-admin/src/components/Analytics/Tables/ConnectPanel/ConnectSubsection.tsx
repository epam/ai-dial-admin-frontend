import { FC, ReactNode } from 'react';

import ConnectHeading from '@/src/components/Analytics/Tables/ConnectPanel/ConnectHeading';
import { ConnectSection, RegisterHeading } from '@/src/components/Analytics/Tables/ConnectPanel/models';

interface Props {
  id: ConnectSection;
  registerHeading: RegisterHeading;
  children: ReactNode;
}

const ConnectSubsection: FC<Props> = ({ id, registerHeading, children }) => (
  <section className="flex flex-col gap-3">
    <ConnectHeading id={id} isSubsection registerHeading={registerHeading} />
    <div className="flex flex-col gap-4 pl-3 dial-small-paragraph-text text-primary">{children}</div>
  </section>
);

export default ConnectSubsection;

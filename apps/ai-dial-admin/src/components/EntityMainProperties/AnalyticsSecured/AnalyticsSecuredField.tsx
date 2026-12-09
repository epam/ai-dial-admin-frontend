import { FC } from 'react';

import { Switch } from '@epam/ai-dial-ui-kit';

import { AnalyticsSecuredI18nKey } from '@/src/constants/i18n';
import { useAppContext } from '@/src/context/AppContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';

interface Props {
  isOn?: boolean;
  hintKey: AnalyticsSecuredI18nKey;
  disabled?: boolean;
  onChange: (isOn: boolean) => void;
}

const AnalyticsSecuredField: FC<Props> = ({ isOn, hintKey, disabled, onChange }) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const { featureFlags } = useAppContext();

  if (!featureFlags.analyticsEnabled) {
    return null;
  }

  return (
    <Switch
      id="analyticsSecured"
      isOn={Boolean(isOn)}
      labelProps={{ label: t(AnalyticsSecuredI18nKey.Label), caption: t(hintKey) }}
      disabled={disabled || isReadOnlyAdmin}
      onChange={onChange}
    />
  );
};

export default AnalyticsSecuredField;

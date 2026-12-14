import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import Header from '@/src/components/SystemProperties/Header';
import { ButtonsI18nKey, HeaderI18nKey, MenuI18nKey } from '@/src/constants/i18n';
import { HelpTopicProvider } from '@/src/context/HelpTopicContext';
import { VersionProvider } from '@/src/context/VersionContext';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import { navigationMock } from '@/test-mocks/navigation';

describe('System Properties header', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_APP_VERSION', '1.2.3');
    navigationMock.setPathname('/en/system-properties');
  });

  test('shows versions and actions before the desktop Help control', () => {
    render(
      <HelpTopicProvider docLink="https://docs.test/">
        <VersionProvider
          beVersion="4.5.6"
          coreVersions={{ autoDetectedVersion: '2.0.0' }}
          onChangeCoreVersion={vi.fn()}
          isOnlyFE={false}
        >
          <Header
            isChanged
            isScheduleValid
            isCostObjectInvalid={false}
            activeTab={EntityViewTab.GlobalInterceptors}
            onChangeTab={vi.fn()}
            onSave={vi.fn()}
            onDiscard={vi.fn()}
          />
        </VersionProvider>
      </HelpTopicProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: MenuI18nKey.SystemProperties })).toBeInTheDocument();
    const version = screen.getByText('Admin: [FE]1.2.3');
    expect(screen.getByText('[BE]4.5.6')).toBeInTheDocument();
    expect(screen.getByText('[CoreVersionModal.Detected]2.0.0')).toBeInTheDocument();
    const save = screen.getByRole('button', { name: ButtonsI18nKey.Save });
    const help = screen.getByRole('button', { name: HeaderI18nKey.Help });
    expect(version.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(save.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(help.closest('.hidden')).toHaveClass('lg:flex');
  });
});

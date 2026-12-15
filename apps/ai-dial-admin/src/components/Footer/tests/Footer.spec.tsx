import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import VersionInfo from '../VersionInfo';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import * as appActions from '@/src/app/actions';
import { ButtonsI18nKey, CoreVersionModalI18nKey } from '@/src/constants/i18n';

describe('VersionInfo', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_APP_VERSION', '1.2.3');
  });

  test('renders only the detected Core version in Core-only mode', () => {
    render(
      <VersionInfo
        beVersion={null}
        coreVersions={{ autoDetectedVersion: '1.2.3' }}
        onChangeCoreVersion={vi.fn()}
        isOnlyFE={true}
      />,
    );

    expect(screen.getByText(/CoreSync.Core:/)).toBeInTheDocument();
    expect(screen.getByText('[CoreVersionModal.Detected]1.2.3')).toBeInTheDocument();
    expect(screen.queryByText('[BE]')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('renders FE and BE versions', () => {
    render(<VersionInfo beVersion="4.5.6" onChangeCoreVersion={vi.fn()} />);
    expect(screen.getByText('Admin: [FE]1.2.3')).toBeInTheDocument();
    expect(screen.getByText('[BE]4.5.6')).toBeInTheDocument();
  });

  test('renders BE version as null', () => {
    render(<VersionInfo beVersion={null} onChangeCoreVersion={vi.fn()} />);
    expect(screen.getByText('Admin: [FE]1.2.3')).toBeInTheDocument();
    expect(screen.getByText('[BE]')).toBeInTheDocument();
  });

  test('opens and applies the existing Core version editor', async () => {
    const user = userEvent.setup();
    const onChangeCoreVersion = vi.fn();
    const setCoreVersion = vi.spyOn(appActions, 'setCoreVersion').mockResolvedValue({ success: true });
    render(
      <VersionInfo
        beVersion="4.5.6"
        coreVersions={{ manuallySetVersion: '2.0.0' }}
        onChangeCoreVersion={onChangeCoreVersion}
      />,
    );

    await user.click(screen.getByRole('button', { name: CoreVersionModalI18nKey.Title }));
    expect(await screen.findByText(CoreVersionModalI18nKey.DefinitionType)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Apply }));

    expect(setCoreVersion).toHaveBeenCalledWith('2.0.0');
    expect(onChangeCoreVersion).toHaveBeenCalledWith({ manuallySetVersion: '2.0.0' });
  });
});

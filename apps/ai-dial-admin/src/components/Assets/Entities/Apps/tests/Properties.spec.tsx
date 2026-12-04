import { beforeEach, describe, expect, test, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { appContextMock } from '@/test-mocks/app-context';
import { useAppContext } from '@/src/context/AppContext';
import { fireEvent, render, screen } from '@testing-library/react';

import ApplicationAssetProperties from '@/src/components/Assets/Entities/Apps/Properties';
import { AnalyticsSecuredI18nKey, EntityFieldsI18nKey, ErrorI18nKey, BasicI18nKey } from '@/src/constants/i18n';
import { DialApplicationResource } from '@/src/models/dial/resource';

const mockSourceField = vi.fn();

vi.mock('@/src/components/Assets/Header/FolderStorage', () => ({ default: () => <div>folders-storage-label</div> }));
vi.mock('@/src/components/Assets/Resources/ResourceSourceField', () => ({
  default: (props: unknown) => {
    mockSourceField(props);
    return <div>resource-source-field</div>;
  },
}));
vi.mock('@/src/components/BaseControls/Icon', () => ({ default: () => <div>icon-control</div> }));
vi.mock('@/src/components/BaseControls/MaxRetryAttempts', () => ({ default: () => <div>max-retry-attempts</div> }));
vi.mock('@/src/components/BaseControls/Topics', () => ({ default: () => <div>topics-control</div> }));
vi.mock('@/src/components/Common/FilePath/FilePath', () => ({ default: () => <div>file-path</div> }));
vi.mock('@/src/components/Common/KeyValueGrid/KeyValueGrid', () => ({
  default: ({ label }: { label?: string }) => <div>key-value-grid: {label}</div>,
}));
vi.mock('@/src/components/Defaults/Defaults', () => ({ default: () => <div>defaults</div> }));
vi.mock('@/src/components/Assets/Resources/Auth/ResourceMultiAuth', () => ({
  default: () => <div>resource-multi-auth</div>,
}));
vi.mock('@/src/components/EntityMainProperties/EntityAttachments/EntityAttachments', () => ({
  default: () => <div>entity-attachments</div>,
}));

const baseAsset: DialApplicationResource = {
  name: 'app-1',
  display_name: 'App 1',
} as DialApplicationResource;

describe('ApplicationAssetProperties', () => {
  test('filters plugin choices by application target only on a platform application', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const plugins = {
      options: ['app', 'translator'],
      targetsByName: { app: ['application'], translator: ['translator'] },
    };
    render(
      <ApplicationAssetProperties asset={baseAsset} isPlatformApplication plugins={plugins} onChange={onChange} />,
    );
    expect(mockSourceField).toHaveBeenCalledWith(expect.objectContaining({ isPluginEnabled: true, plugins }));
    await user.click(screen.getByRole('radio', { name: BasicI18nKey.Plugin }));
    await user.click(screen.getByRole('combobox', { name: BasicI18nKey.Plugin }));
    expect(screen.queryByRole('option', { name: 'dial-plugin://translator' })).toBeNull();
    await user.click(screen.getByRole('option', { name: 'dial-plugin://app' }));
    expect(onChange).toHaveBeenLastCalledWith({ ...baseAsset, base_url: 'dial-plugin://app' });
  });

  test('keeps public application base URLs and interfaces URL-only', () => {
    render(<ApplicationAssetProperties asset={{ ...baseAsset, folderId: 'public/' }} onChange={vi.fn()} />);
    expect(screen.queryByRole('radio', { name: BasicI18nKey.Plugin })).toBeNull();
    expect(mockSourceField).toHaveBeenCalledWith(expect.objectContaining({ isPluginEnabled: undefined }));
  });
  beforeEach(() => {
    useAppContext().isReadOnlyAdmin = false;
    vi.clearAllMocks();
  });

  test('places read-only Version before Maintainer in the metadata row', () => {
    const asset = {
      ...baseAsset,
      _metadata: {
        name: 'app-1',
        path: 'public/app-1__stable',
        folderId: 'public/',
        version: 'stable',
        author: 'Maintainer',
      },
    };
    render(<ApplicationAssetProperties asset={asset} onChange={vi.fn()} />);
    const versionLabel = screen.getByText(EntityFieldsI18nKey.version);
    const maintainerLabel = screen.getByText(EntityFieldsI18nKey.author);
    expect(screen.getByText('stable')).toBeInTheDocument();
    expect(versionLabel.compareDocumentPosition(maintainerLabel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: /EntityFields.version/ })).toBeNull();
  });

  test('edits and clears display version without changing path identity', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const asset = {
      ...baseAsset,
      folderId: 'public/',
      display_version: 'Spring release',
      _metadata: { version: 'stable' },
    } as DialApplicationResource;
    render(<ApplicationAssetProperties asset={asset} onChange={onChange} />);

    const control = screen.getByRole('textbox', { name: EntityFieldsI18nKey.displayVersion });
    expect(control).toHaveValue('Spring release');
    await user.clear(control);
    expect(onChange).toHaveBeenLastCalledWith({ ...asset, display_version: '' });
  });

  test('keeps display version labels associated with distinct inputs across property panels', () => {
    const asset = { ...baseAsset, folderId: 'public/' };
    render(
      <>
        <ApplicationAssetProperties asset={asset} onChange={vi.fn()} />
        <ApplicationAssetProperties asset={asset} onChange={vi.fn()} />
      </>,
    );

    const controls = screen.getAllByRole('textbox', { name: EntityFieldsI18nKey.displayVersion });
    expect(controls).toHaveLength(2);
    expect(controls[0].id).not.toBe('');
    expect(controls[1].id).not.toBe(controls[0].id);
  });

  test('disables display version for a read-only administrator', () => {
    useAppContext().isReadOnlyAdmin = true;
    render(<ApplicationAssetProperties asset={{ ...baseAsset, folderId: 'public/' }} onChange={vi.fn()} />);
    expect(screen.getByRole('textbox', { name: EntityFieldsI18nKey.displayVersion })).toBeDisabled();
  });

  test('hides display version for platform resources and publications', () => {
    const { rerender } = render(
      <ApplicationAssetProperties asset={{ ...baseAsset, folderId: 'platform/' }} onChange={vi.fn()} />,
    );
    expect(screen.queryByRole('textbox', { name: EntityFieldsI18nKey.displayVersion })).toBeNull();
    rerender(<ApplicationAssetProperties asset={baseAsset} onChange={vi.fn()} isPublication />);
    expect(screen.queryByRole('textbox', { name: EntityFieldsI18nKey.displayVersion })).toBeNull();
  });

  test('validates publication Version as text against the target folder', () => {
    render(
      <ApplicationAssetProperties
        asset={{ ...baseAsset, _metadata: { version: 'release candidate' } } as DialApplicationResource}
        onChange={vi.fn()}
        isPublication
        publicationFolderId="public/target/"
      />,
    );
    expect(screen.getByRole('textbox', { name: /EntityFields.version/ })).toHaveValue('release candidate');
    expect(screen.getByRole('textbox', { name: /EntityFields.version/ })).not.toHaveAttribute('aria-invalid', 'true');
  });
  test('revalidates publication destination against the target rather than review folder', () => {
    const asset = {
      ...baseAsset,
      _metadata: { folderId: 'public/review/', version: 'stable' },
    } as DialApplicationResource;
    const { rerender } = render(
      <ApplicationAssetProperties
        asset={asset}
        onChange={vi.fn()}
        isPublication
        publicationFolderId="public/target/"
      />,
    );
    expect(screen.queryByText(ErrorI18nKey.InvalidAssetPath)).toBeNull();
    rerender(
      <ApplicationAssetProperties
        asset={asset}
        onChange={vi.fn()}
        isPublication
        publicationFolderId="public/invalid./"
      />,
    );
    expect(screen.getByText(ErrorI18nKey.InvalidAssetPath)).toBeInTheDocument();
  });

  test('renders an intro field alongside description', () => {
    render(<ApplicationAssetProperties asset={{ ...baseAsset, intro: 'Intro text' }} onChange={vi.fn()} />);

    expect(screen.getByText(EntityFieldsI18nKey.intro)).toBeInTheDocument();
    expect(screen.getAllByRole('textbox').some((el) => (el as HTMLTextAreaElement).value === 'Intro text')).toBe(true);
  });

  test('renders the folder-move control for a public-bucket application', () => {
    render(<ApplicationAssetProperties asset={{ ...baseAsset, folderId: 'public/' }} onChange={vi.fn()} />);

    expect(screen.getByText('file-path')).toBeInTheDocument();
  });

  test('hides the folder-move control for a platform-bucket application — the bucket has no folders', () => {
    render(<ApplicationAssetProperties asset={{ ...baseAsset, folderId: 'platform/' }} onChange={vi.fn()} />);

    expect(screen.queryByText('file-path')).not.toBeInTheDocument();
  });

  test('renders an entity-level base_url field, positioned before Interfaces', () => {
    render(<ApplicationAssetProperties asset={{ ...baseAsset, base_url: 'http://app-base' }} onChange={vi.fn()} />);

    expect(screen.getByText(EntityFieldsI18nKey.baseUrl)).toBeInTheDocument();
    expect(screen.getByDisplayValue('http://app-base')).toBeInTheDocument();
  });

  test('passes the entity to ResourceSourceField so interfaces can use its base_url fallback', () => {
    const asset = { ...baseAsset, base_url: 'http://app-base' };
    render(<ApplicationAssetProperties asset={asset} onChange={vi.fn()} />);

    expect(mockSourceField).toHaveBeenCalledWith(expect.objectContaining({ entity: asset }));
  });

  test('shows the publication version from _metadata.version', () => {
    const asset = { ...baseAsset, _metadata: { version: '1.0.0' } } as DialApplicationResource;
    render(<ApplicationAssetProperties asset={asset} onChange={vi.fn()} isPublication />);

    expect(screen.getByRole('textbox', { name: /EntityFields.version/ })).toHaveValue('1.0.0');
  });

  test('writes an edited publication version to _metadata.version and display_version', () => {
    const onChange = vi.fn();
    const asset = { ...baseAsset, _metadata: { name: 'app-1', version: '1.0.0' } } as DialApplicationResource;
    render(<ApplicationAssetProperties asset={asset} onChange={onChange} isPublication />);

    fireEvent.change(screen.getByRole('textbox', { name: /EntityFields.version/ }), {
      target: { value: 'release candidate' },
    });

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        display_version: 'release candidate',
        _metadata: expect.objectContaining({ name: 'app-1', version: 'release candidate' }),
      }),
    );
  });

  test('does not render the version control outside a publication', () => {
    render(<ApplicationAssetProperties asset={baseAsset} onChange={vi.fn()} />);

    expect(screen.queryByRole('textbox', { name: /EntityFields.version/ })).toBeNull();
  });

  test('renders a default headers editor', () => {
    render(<ApplicationAssetProperties asset={baseAsset} onChange={vi.fn()} />);

    expect(screen.getByText(`key-value-grid: ${EntityFieldsI18nKey.defaultHeaders}`)).toBeInTheDocument();
  });
});

describe('ApplicationAssetProperties :: analytics secured', () => {
  beforeEach(() => {
    useAppContext().isReadOnlyAdmin = false;
    appContextMock.setFeatureFlags({ analyticsEnabled: true });
  });

  const getSwitch = () => screen.getByRole('switch', { name: new RegExp(AnalyticsSecuredI18nKey.Label) });

  test.each(['platform/', 'public/'])('shows the switch off for an application without the field in %s', (folderId) => {
    render(<ApplicationAssetProperties asset={{ ...baseAsset, folderId }} onChange={vi.fn()} />);

    expect(getSwitch()).not.toBeChecked();
  });

  test('describes the flag through the label info button', () => {
    render(<ApplicationAssetProperties asset={baseAsset} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: AnalyticsSecuredI18nKey.HintApplication })).toBeInTheDocument();
  });

  test('writes analytics_secured true when turned on', async () => {
    const onChange = vi.fn();
    render(<ApplicationAssetProperties asset={baseAsset} onChange={onChange} />);

    await userEvent.click(getSwitch());

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ analytics_secured: true }));
  });

  test('drops the field, not writes false, when turned off', async () => {
    const onChange = vi.fn();
    render(<ApplicationAssetProperties asset={{ ...baseAsset, analytics_secured: true }} onChange={onChange} />);

    await userEvent.click(getSwitch());

    expect(onChange.mock.calls[0][0].analytics_secured).toBeUndefined();
  });

  test('is hidden when analytics is disabled', () => {
    appContextMock.setFeatureFlags({ analyticsEnabled: false });
    render(<ApplicationAssetProperties asset={baseAsset} onChange={vi.fn()} />);

    expect(screen.queryByRole('switch', { name: new RegExp(AnalyticsSecuredI18nKey.Label) })).toBeNull();
  });

  test('is omitted from the publication form', () => {
    render(<ApplicationAssetProperties asset={baseAsset} isPublication onChange={vi.fn()} />);

    expect(screen.queryByRole('switch', { name: new RegExp(AnalyticsSecuredI18nKey.Label) })).toBeNull();
  });

  test('is disabled for a read-only admin', () => {
    useAppContext().isReadOnlyAdmin = true;
    render(<ApplicationAssetProperties asset={{ ...baseAsset, analytics_secured: true }} onChange={vi.fn()} />);

    expect(getSwitch()).toBeDisabled();
  });
});

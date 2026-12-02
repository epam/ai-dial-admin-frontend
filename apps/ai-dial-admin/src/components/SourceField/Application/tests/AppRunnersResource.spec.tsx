import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import AppRunnersResource from '@/src/components/SourceField/Application/AppRunnersResource';
import { buildAppRunnerOptions } from '@/src/components/SourceField/Application/utils';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { DialApplicationScheme } from '@/src/models/dial/application';
import { ResourceInfo } from '@/src/server/core/asset-metadata';

vi.mock('@/src/app/[lang]/application-runners/actions', () => ({
  getResolvedApplicationScheme: vi.fn().mockResolvedValue({ success: true, response: { schema: {} } }),
}));

vi.mock('@/src/app/[lang]/platform-app-runners/actions', () => ({
  getResolvedRunnerSchema: vi.fn().mockResolvedValue({ success: true, response: { properties: {} } }),
  getRunner: vi
    .fn()
    .mockResolvedValue({ success: true, response: { $id: 'http://asdqwe', path: 'http%3A%2F%2Fasdqwe' } }),
}));

vi.mock('@/src/utils/schema', () => ({
  getSchemaDefaults: vi.fn(() => ({ propA: 'default-a' })),
}));

vi.mock('@/src/constants/grid-columns/grid-columns', () => ({
  PICKER_RUNNER_COLUMNS: vi.fn(() => []),
}));

vi.mock('@epam/ai-dial-ui-kit', () => ({
  Select: ({ id, options, onChange, value, labelProps: { label } = {} }: any) => (
    <select aria-label={label || id} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">--</option>
      {options?.map((o: any) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
  Label: ({ label, htmlFor }: any) => <label htmlFor={htmlFor}>{label}</label>,
  OutlinedButton: ({ label, onClick, disabled }: any) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {label}
    </button>
  ),
  GhostIconButton: ({ 'aria-label': ariaLabel, onClick, icon }: any) => (
    <button type="button" aria-label={ariaLabel} onClick={onClick}>
      {icon}
    </button>
  ),
  Spinner: () => <span role="status" />,
}));

vi.mock('@/src/components/Common/InputPopup/InputPopup', () => ({
  default: ({ selectedValue, children }: any) => (
    <>
      <input readOnly value={selectedValue ?? ''} />
      {children}
    </>
  ),
}));

// The grid is not under test; the immutable branch only needs its trigger.
vi.mock('@/src/components/SourceField/Application/SelectAppRunnersModal', () => ({
  __esModule: true,
  default: () => null,
}));

vi.mock('@/src/components/Common/RemoveButton/RemoveButton', () => ({
  default: ({ onClick, 'aria-label': label }: any) => <button type="button" aria-label={label} onClick={onClick} />,
}));

vi.mock('@/src/hooks/use-is-mobile-screen', () => ({ useIsMobileScreen: () => false }));

import { getResolvedApplicationScheme } from '@/src/app/[lang]/application-runners/actions';
import { getResolvedRunnerSchema, getRunner } from '@/src/app/[lang]/platform-app-runners/actions';

const ASSET_ID = 'http://asdqwe';

const entityRunner = {
  $id: 'urn:runner:entity',
  'dial:applicationTypeDisplayName': 'Entity Runner',
} as unknown as DialApplicationScheme;

const assetRunner = {
  name: 'http://asdqwe',
  path: 'http%3A%2F%2Fasdqwe',
  folderId: '',
} as ResourceInfo;

let options: ReturnType<typeof buildAppRunnerOptions>;

const selectRunner = async (value: string) => {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByRole('combobox'), value);
};

describe('AppRunnersResource', () => {
  beforeEach(() => {
    options = buildAppRunnerOptions([{ ...entityRunner }], [{ ...assetRunner }]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('offers both populations, labelling every row by its $id', () => {
    render(<AppRunnersResource selectedValue="" onChangeValue={vi.fn()} runners={options} />);

    // Matches the grid's `ID` column, for both populations — the display name is not surfaced here.
    expect(screen.getByRole('option', { name: 'urn:runner:entity' })).toBeDefined();
    expect(screen.getByRole('option', { name: 'http://asdqwe' })).toBeDefined();
    expect(screen.queryByRole('option', { name: 'Entity Runner' })).toBeNull();
  });

  test('selecting a platform runner fetches its content and stores the content $id', async () => {
    const onChangeValue = vi.fn();
    render(<AppRunnersResource selectedValue="" onChangeValue={onChangeValue} runners={options} />);

    await selectRunner(ASSET_ID);

    await vi.waitFor(() => expect(getRunner).toHaveBeenCalledWith('http%3A%2F%2Fasdqwe', '*'));
    expect(onChangeValue).toHaveBeenCalledWith('http://asdqwe', { propA: 'default-a' });
  });

  test('a platform runner whose content $id was edited resolves and stores the corrected id, not the picker option $id', async () => {
    vi.mocked(getRunner).mockResolvedValueOnce({
      success: true,
      // A merged runner read carries its identity under `_metadata` (the merge layer's graft), never
      // flat — the component only consumes `$id` from this response.
      response: {
        $id: 'http://asdqwe/edited',
        _metadata: { name: 'edited', path: 'http%3A%2F%2Fasdqwe', folderId: 'public' },
      },
    });
    const onChangeValue = vi.fn();
    render(<AppRunnersResource selectedValue="" onChangeValue={onChangeValue} runners={options} />);

    await selectRunner(ASSET_ID);

    await vi.waitFor(() => expect(getResolvedRunnerSchema).toHaveBeenCalledWith('http://asdqwe/edited'));
    expect(onChangeValue).toHaveBeenCalledWith('http://asdqwe/edited', { propA: 'default-a' });
  });

  test('keeps the listed options unchanged after a platform runner is applied and the edit is discarded', async () => {
    vi.mocked(getRunner).mockResolvedValueOnce({
      success: true,
      response: { $id: 'http://asdqwe/edited', path: 'http%3A%2F%2Fasdqwe' },
    } as Awaited<ReturnType<typeof getRunner>>);
    const listedIds = options.map((option) => option.$id);
    const onChangeValue = vi.fn();
    const { rerender } = render(
      <AppRunnersResource selectedValue="" onChangeValue={onChangeValue} runners={options} />,
    );

    await selectRunner(ASSET_ID);
    await vi.waitFor(() => expect(onChangeValue).toHaveBeenCalledWith('http://asdqwe/edited', expect.anything()));

    // Discard restores the form's previous value; the picker must still offer the runner.
    rerender(<AppRunnersResource selectedValue="" onChangeValue={onChangeValue} runners={options} />);

    expect(options.map((option) => option.$id)).toEqual(listedIds);
    expect(screen.getByRole('option', { name: ASSET_ID })).toBeDefined();
    expect(screen.queryByRole('option', { name: 'http://asdqwe/edited' })).toBeNull();
  });

  test('selecting an entity runner still stores its bare $id', async () => {
    const onChangeValue = vi.fn();
    render(<AppRunnersResource selectedValue="" onChangeValue={onChangeValue} runners={options} />);

    await selectRunner('urn:runner:entity');

    await vi.waitFor(() => expect(onChangeValue).toHaveBeenCalledWith('urn:runner:entity', { propA: 'default-a' }));
    expect(onChangeValue).toHaveBeenCalledWith('urn:runner:entity', { propA: 'default-a' });
  });

  test('a platform selection resolves against Core using the content $id', async () => {
    vi.mocked(getResolvedRunnerSchema).mockClear();
    vi.mocked(getResolvedApplicationScheme).mockClear();

    render(<AppRunnersResource selectedValue="" onChangeValue={vi.fn()} runners={options} />);
    await selectRunner(ASSET_ID);

    await vi.waitFor(() => expect(getResolvedRunnerSchema).toHaveBeenCalledWith('http://asdqwe'));
    expect(getResolvedApplicationScheme).not.toHaveBeenCalled();
  });

  test('an entity selection resolves against the admin BE', async () => {
    vi.stubEnv('DIAL_ADMIN_API_URL', 'http://admin-be');
    vi.mocked(getResolvedRunnerSchema).mockClear();
    vi.mocked(getResolvedApplicationScheme).mockClear();

    render(<AppRunnersResource selectedValue="" onChangeValue={vi.fn()} runners={options} />);
    await selectRunner('urn:runner:entity');

    await vi.waitFor(() => expect(getResolvedApplicationScheme).toHaveBeenCalledWith('urn:runner:entity'));
  });

  test('a stored $id reopens as the selected option, not blank', () => {
    render(<AppRunnersResource selectedValue={ASSET_ID} onChangeValue={vi.fn()} runners={options} />);

    expect(screen.getByRole<HTMLSelectElement>('combobox').value).toBe(ASSET_ID);
    expect(screen.getByRole<HTMLOptionElement>('option', { name: ASSET_ID }).selected).toBe(true);
  });

  test('calls onChangeValue with defaults from the resolved schema', async () => {
    const onChangeValue = vi.fn();
    render(<AppRunnersResource selectedValue="" onChangeValue={onChangeValue} runners={options} />);

    await selectRunner('urn:runner:entity');

    await vi.waitFor(() => expect(onChangeValue).toHaveBeenCalledWith('urn:runner:entity', { propA: 'default-a' }));
  });

  test('a stored id missing from the list is still shown, without an Open control', () => {
    render(
      <AppRunnersResource
        selectedValue="http://asdqwe/edited"
        onChangeValue={vi.fn()}
        runners={options}
        isEntityImmutable
      />,
    );

    expect(screen.getByDisplayValue('http://asdqwe/edited')).toBeDefined();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Open })).toBeNull();
  });

  describe('open in a new tab', () => {
    const expectOpenUrl = async (selectedValue: string, expectedUrl: RegExp) => {
      const open = vi.spyOn(window, 'open').mockImplementation(() => null);
      const user = userEvent.setup();
      render(
        <AppRunnersResource
          selectedValue={selectedValue}
          onChangeValue={vi.fn()}
          runners={options}
          isEntityImmutable
        />,
      );
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Open }));

      expect(open).toHaveBeenCalledWith(expect.stringMatching(expectedUrl), '_blank');
      open.mockRestore();
    };

    test('a Platform runner opens by storage path', async () => {
      await expectOpenUrl(ASSET_ID, /\/platform-app-runners\/http%253A%252F%252Fasdqwe$/);
    });

    test('a configuration-file runner opens in config-file mode', async () => {
      await expectOpenUrl('urn:runner:entity', /\/platform-app-runners\/urn%3Arunner%3Aentity\?configFile=true$/);
    });
  });

  describe('optional selection', () => {
    test('offers no clear control while the schema is required', () => {
      render(
        <AppRunnersResource selectedValue="urn:runner:entity" onChangeValue={vi.fn()} runners={options} isPopup />,
      );

      expect(screen.queryByRole('button', { name: ButtonsI18nKey.Clear })).toBeNull();
    });

    test('opens the popup picker instead of a dropdown when asked to', () => {
      render(<AppRunnersResource selectedValue="" onChangeValue={vi.fn()} runners={options} isOptional isPopup />);

      expect(screen.queryByRole('combobox')).toBeNull();
    });

    test('clears the schema and its properties without resolving a runner', async () => {
      const user = userEvent.setup();
      const onChangeValue = vi.fn();
      vi.mocked(getRunner).mockClear();
      render(
        <AppRunnersResource
          selectedValue="urn:runner:entity"
          onChangeValue={onChangeValue}
          runners={options}
          isOptional
          isPopup
        />,
      );

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Clear }));

      expect(onChangeValue).toHaveBeenCalledWith(undefined, undefined);
      expect(getRunner).not.toHaveBeenCalled();
    });

    test('offers no clear control when nothing is selected', () => {
      render(<AppRunnersResource selectedValue="" onChangeValue={vi.fn()} runners={options} isOptional isPopup />);

      expect(screen.queryByRole('button', { name: ButtonsI18nKey.Clear })).toBeNull();
    });
  });
});

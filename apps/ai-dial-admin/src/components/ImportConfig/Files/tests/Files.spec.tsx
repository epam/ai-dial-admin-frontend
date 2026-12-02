import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import Files from '@/src/components/ImportConfig/Files/Files';
import { ImportI18nKey } from '@/src/constants/i18n';
import { CatalogResolutionPolicy } from '@/src/types/analytics/import';
import { ExportComponentType } from '@/src/types/export';
import { ImportFileType } from '@/src/types/import';

vi.mock('@/src/components/EntityListView/Import/utils', () => ({ isLargeFile: () => false }));

describe('Files — Analytics scope', () => {
  const onChangeAnalyticsPolicy = vi.fn();
  const onChangeImportBody = vi.fn();
  const onChangeAccessIncluded = vi.fn();

  const renderFiles = (
    files: File[] = [],
    canGrantAccess = true,
    analyticsPolicy = CatalogResolutionPolicy.FAIL_IF_EXISTS,
  ) =>
    render(
      <Files
        files={files}
        fileType={ImportFileType.ARCHIVE}
        configScope={ExportComponentType.ANALYTICS}
        isAnalyticsEnabled
        analyticsPolicy={analyticsPolicy}
        onChangeAnalyticsPolicy={onChangeAnalyticsPolicy}
        isAccessIncluded={false}
        canGrantAccess={canGrantAccess}
        onChangeAccessIncluded={onChangeAccessIncluded}
        onChangeFiles={vi.fn()}
        onChangeFileType={vi.fn()}
        onChangeImportBody={onChangeImportBody}
        onChangeConfigScope={vi.fn()}
        onNextStep={vi.fn()}
      />,
    );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('selects Fail if exists by default and hides the file type', () => {
    renderFiles();

    expect(screen.getByRole('radio', { name: ImportI18nKey.AnalyticsFailIfExists })).toBeChecked();
    expect(screen.getByRole('radio', { name: ImportI18nKey.AnalyticsSkipIfExists })).not.toBeChecked();
    expect(screen.queryByText(ImportI18nKey.FileType)).toBeNull();
  });

  test('accepts a single JSON bundle', () => {
    const { container } = renderFiles();

    // The accepted types are an attribute of the native input; no semantic query exposes them.
    const input = container.querySelector('input[type="file"]');
    expect(input?.getAttribute('accept')).toBe('.json, application/json');
    expect(input?.hasAttribute('multiple')).toBe(false);
  });

  test('reports checking Include access', async () => {
    const user = userEvent.setup();
    renderFiles();

    await user.click(screen.getByRole('checkbox', { name: ImportI18nKey.AnalyticsIncludeAccess }));

    expect(onChangeAccessIncluded).toHaveBeenCalledWith(true);
  });

  test('disables Include access for a caller without the grant permission', () => {
    renderFiles([], false);

    expect(screen.getByRole('checkbox', { name: ImportI18nKey.AnalyticsIncludeAccess })).toBeDisabled();
  });

  test('reports a policy change', async () => {
    const user = userEvent.setup();
    renderFiles();

    await user.click(screen.getByRole('radio', { name: ImportI18nKey.AnalyticsSkipIfExists }));

    expect(onChangeAnalyticsPolicy).toHaveBeenCalledWith(CatalogResolutionPolicy.SKIP_IF_EXISTS);
  });

  test('offers Override as the third policy', () => {
    renderFiles();

    const policies = within(screen.getByRole('radiogroup', { name: ImportI18nKey.ConflictResolution }));
    expect(policies.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      CatalogResolutionPolicy.FAIL_IF_EXISTS,
      CatalogResolutionPolicy.SKIP_IF_EXISTS,
      CatalogResolutionPolicy.OVERWRITE,
    ]);
    expect(policies.getByRole('radio', { name: ImportI18nKey.Override })).toBeInTheDocument();
  });

  test.each([
    [CatalogResolutionPolicy.OVERWRITE, true],
    [CatalogResolutionPolicy.SKIP_IF_EXISTS, false],
  ])('with %s selected, shows the Override hint: %s', (policy, isShown) => {
    renderFiles([], true, policy);

    expect(!!screen.queryByText(ImportI18nKey.AnalyticsOverrideHint)).toBe(isShown);
  });

  test('reports choosing Override', async () => {
    const user = userEvent.setup();
    renderFiles();

    await user.click(screen.getByRole('radio', { name: ImportI18nKey.Override }));

    expect(onChangeAnalyticsPolicy).toHaveBeenCalledWith(CatalogResolutionPolicy.OVERWRITE);
  });

  test('keeps the policy out of the form body', () => {
    renderFiles([new File(['{}'], 'bundle.json')]);

    const body = onChangeImportBody.mock.lastCall?.[0] as FormData;
    expect(body.get('file')).toBeTruthy();
    expect(body.get('resolutionPolicy')).toBeNull();
  });
});

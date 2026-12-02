import { render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import AnalyticsImportNotices from '@/src/components/ImportConfig/ConfigurationPreview/AnalyticsImportNotices';
import { ImportI18nKey } from '@/src/constants/i18n';
import { CatalogImportPreview, CatalogImportResult } from '@/src/models/analytics/catalog-import';
import {
  CatalogImportAction,
  CatalogImportEffectKind,
  CatalogImportOutcome,
  CatalogPlannedChangeOp,
  CatalogResolutionPolicy,
} from '@/src/types/analytics/import';

const EMPTY_PREVIEW: CatalogImportPreview = {
  required_system_tables: [],
  tables: [],
  pipelines: [],
  env_specific: [],
  validation_errors: [],
};

describe('AnalyticsImportNotices', () => {
  const renderNotices = (
    preview: CatalogImportPreview,
    isAccessIncluded: boolean,
    policy = CatalogResolutionPolicy.FAIL_IF_EXISTS,
    result?: CatalogImportResult,
  ) =>
    render(
      <AnalyticsImportNotices
        policy={policy}
        preview={preview}
        result={result}
        isAccessIncluded={isAccessIncluded}
        isReusedNamesAcknowledged={false}
        onChangeReusedNamesAcknowledged={vi.fn()}
      />,
    );

  test('suggests Include access when an import without access finds no tables or pipelines', () => {
    renderNotices(EMPTY_PREVIEW, false);

    expect(screen.getByText(ImportI18nKey.AnalyticsNoObjectsWithoutAccess)).toBeTruthy();
  });

  test('shows no suggestion while access is included', () => {
    renderNotices(EMPTY_PREVIEW, true);

    expect(screen.queryByText(ImportI18nKey.AnalyticsNoObjectsWithoutAccess)).toBeNull();
  });

  test('shows no suggestion when the file carries a table', () => {
    renderNotices(
      { ...EMPTY_PREVIEW, tables: [{ name: 'usage_base', import_action: CatalogImportAction.CREATE }] },
      false,
    );

    expect(screen.queryByText(ImportI18nKey.AnalyticsNoObjectsWithoutAccess)).toBeNull();
  });

  const UPDATED_PIPELINE: CatalogImportPreview = {
    ...EMPTY_PREVIEW,
    pipelines: [
      {
        name: 'daily_usage',
        import_action: CatalogImportAction.SKIP,
        changes: [{ op: CatalogPlannedChangeOp.REDECLARE, fields: ['transform'] }],
        effects: [{ kind: CatalogImportEffectKind.REARM_REQUIRED, pipeline: 'daily_usage' }],
      },
    ],
  };

  test('under Skip if exists says the Changes column previews Override and titles effects as hypothetical', () => {
    renderNotices(UPDATED_PIPELINE, true, CatalogResolutionPolicy.SKIP_IF_EXISTS);

    expect(screen.getByText(ImportI18nKey.AnalyticsSkipPreviewsOverride)).toBeInTheDocument();
    expect(screen.getByText(ImportI18nKey.AnalyticsEffectsIfOverride)).toBeInTheDocument();
    expect(screen.getByText(`daily_usage: ${ImportI18nKey.AnalyticsEffectRearmRequired}`)).toBeInTheDocument();
  });

  test('under Override titles effects as what follows the import, without the Skip notice', () => {
    renderNotices(UPDATED_PIPELINE, true, CatalogResolutionPolicy.OVERWRITE);

    expect(screen.getByText(ImportI18nKey.AnalyticsEffectsAfterImport)).toBeInTheDocument();
    expect(screen.queryByText(ImportI18nKey.AnalyticsSkipPreviewsOverride)).toBeNull();
  });

  test('shows no effects notice under Fail if exists', () => {
    renderNotices(UPDATED_PIPELINE, true, CatalogResolutionPolicy.FAIL_IF_EXISTS);

    expect(screen.queryByText(ImportI18nKey.AnalyticsEffectsIfOverride)).toBeNull();
    expect(screen.queryByText(ImportI18nKey.AnalyticsEffectsAfterImport)).toBeNull();
  });

  test('shows no effects notice without effects', () => {
    renderNotices(EMPTY_PREVIEW, true, CatalogResolutionPolicy.OVERWRITE);

    expect(screen.queryByText(ImportI18nKey.AnalyticsEffectsAfterImport)).toBeNull();
  });

  test('suggests Skip if exists for a Fail row only under Fail if exists', () => {
    const failing = { ...EMPTY_PREVIEW, tables: [{ name: 't', import_action: CatalogImportAction.FAIL }] };
    const { unmount } = renderNotices(failing, true);
    expect(screen.getByText(ImportI18nKey.AnalyticsSkipHint)).toBeInTheDocument();
    unmount();

    renderNotices(failing, true, CatalogResolutionPolicy.OVERWRITE);
    expect(screen.queryByText(ImportI18nKey.AnalyticsSkipHint)).toBeNull();
  });

  test('shows the bundle value, this environment value and whether it is kept', () => {
    renderNotices(
      {
        ...EMPTY_PREVIEW,
        env_specific: [
          {
            type: 'pipeline',
            name: 'p',
            field: 'trigger.cron',
            value: '*/5 * * * *',
            target_value: '0 * * * *',
            kept: true,
          },
          { type: 'pipeline', name: 'p', field: 'advanced.rate_rpm', target_value: '60', kept: true },
          { type: 'pipeline', name: 'p', field: 'transform.preset', value: 'a', target_value: 'b', kept: false },
          { type: 'table', name: 't', field: 'ttl', value: '30d' },
        ],
      },
      true,
    );

    expect(
      screen.getByText(`pipeline p · trigger.cron: */5 * * * * (${ImportI18nKey.AnalyticsEnvTargetKept})`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `pipeline p · advanced.rate_rpm: ${ImportI18nKey.AnalyticsEnvNotSet} (${ImportI18nKey.AnalyticsEnvTargetKept})`,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`pipeline p · transform.preset: a (${ImportI18nKey.AnalyticsEnvTargetReplaced})`),
    ).toBeInTheDocument();
    expect(screen.getByText('table t · ttl: 30d')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: ImportI18nKey.AnalyticsEnvSpecificHeading })).getAllByRole('listitem'),
    ).toHaveLength(4);
    expect(screen.getByRole('region', { name: ImportI18nKey.AnalyticsEnvSpecificHeading })).toHaveAttribute(
      'tabindex',
      '0',
    );
  });

  test('lists effects under a completed result', () => {
    renderNotices(EMPTY_PREVIEW, true, CatalogResolutionPolicy.OVERWRITE, {
      ...UPDATED_PIPELINE,
      import_id: 'i-1',
      outcome: CatalogImportOutcome.COMPLETED,
    });

    expect(screen.getByText(ImportI18nKey.AnalyticsResultCompleted)).toBeInTheDocument();
    expect(screen.getByText(ImportI18nKey.AnalyticsEffectsAfterImport)).toBeInTheDocument();
  });
});

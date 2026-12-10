'use client';

import { FC } from 'react';

import { Select, SelectOption, ElementSize } from '@epam/ai-dial-ui-kit';

import { EntitiesI18nKey, ExportI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { ExportFormat } from '@/src/types/export';
import { ApplicationRoute } from '@/src/types/routes';
import JsonToggles from './JsonToggle';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';

const ONLY_ADMIN_ENTITIES = [
  ApplicationRoute.Adapters,
  ApplicationRoute.InterceptorTemplates,
  ApplicationRoute.Prompts,
  ApplicationRoute.Files,
  ApplicationRoute.AssetsApplications,
  ApplicationRoute.AssetsToolsets,
  ApplicationRoute.AssetsAliases,
  ApplicationRoute.PlatformModels,
  ApplicationRoute.PlatformAppRunners,
  ApplicationRoute.PlatformCatalogSchemas,
  ApplicationRoute.PlatformInterceptors,
  ApplicationRoute.PlatformTranslators,
  ApplicationRoute.PlatformPlugins,
  ApplicationRoute.PlatformRouters,
  ApplicationRoute.PlatformRoutes,
  ApplicationRoute.PlatformRoles,
  ApplicationRoute.PlatformKeys,
  ApplicationRoute.PlatformPolicyAssignments,
  ApplicationRoute.PlatformInferencePackages,
  ApplicationRoute.TestSuites,
  ApplicationRoute.Datasets,
];

interface Props extends JsonConfiguration {
  view: ApplicationRoute;
}

const JsonToggleWithFormats: FC<Props> = ({
  view,
  isEditorEnabled,
  isEditorDisabled,
  selectedFormat,
  onChangeSelectedFormat,
  onToggleEditor,
  onHideFormatSelector,
}) => {
  const t = useI18n();

  const items: SelectOption[] = [
    {
      value: ExportFormat.CORE,
      label: t(EntitiesI18nKey.Core),
    },
    {
      value: ExportFormat.ADMIN,
      label: t(EntitiesI18nKey.Admin),
    },
  ];

  return (
    <JsonToggles isEditorEnabled={isEditorEnabled} isEditorDisabled={isEditorDisabled} onToggleEditor={onToggleEditor}>
      {isEditorEnabled && !ONLY_ADMIN_ENTITIES.includes(view) && !onHideFormatSelector?.() ? (
        <Select
          ariaLabel={t(ExportI18nKey.ExportFormat)}
          size={ElementSize.Small}
          options={items}
          value={selectedFormat}
          onChange={(id) => onChangeSelectedFormat?.(id as ExportFormat)}
        />
      ) : null}
    </JsonToggles>
  );
};

export default JsonToggleWithFormats;

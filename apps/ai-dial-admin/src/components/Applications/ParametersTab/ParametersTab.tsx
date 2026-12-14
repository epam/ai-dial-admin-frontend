'use client';

import { useSession } from 'next-auth/react';
import { Dispatch, FC, Ref, SetStateAction, useCallback, useEffect, useMemo, useState } from 'react';

import { JsonSchema, NoDataContent, PrimaryButton, SelectOption, Spinner } from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';
import classNames from 'classnames';

import {
  convertJsonSchema,
  generateViewItems,
  getAppRunner,
  getCorrectConfig,
  getInitialParamsView,
  getTargetUrl,
} from '@/src/components/Applications/ParametersTab/utils';
import SchemaUiRenderer from '@/src/components/Common/SchemaUIRenderer/SchemaUIRenderer';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import FrameRenderer from '@/src/components/FrameRenderer/FrameRenderer';
import { FrameCallbacks, FrameRendererHandle } from '@/src/components/FrameRenderer/models';
import { resolveAppRunnerScheme } from '@/src/components/SourceField/Application/resolve-app-runner';
import { ButtonsI18nKey, EntitiesI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useTheme } from '@/src/context/ThemeContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { UserSession } from '@/src/models/auth';
import { DialApplication, DialApplicationScheme } from '@/src/models/dial/application';
import { BaseEntity } from '@/src/models/dial/base-entity';
import { DialApplicationResource } from '@/src/models/dial/resource';
import { ParamsView } from '@/src/types/parameters';
import { ApplicationRoute } from '@/src/types/routes';
import TableView from './TableView';
import ViewControl from './ViewControl';

interface Props {
  application?: DialApplication | DialApplicationResource;
  applicationSchemes?: DialApplicationScheme[] | null;
  isEditorEnabled?: boolean;
  isUiViewForced?: boolean;
  view?: ApplicationRoute;
  isChanged?: boolean;
  discardKey?: number;
  frameRef?: Ref<FrameRendererHandle>;
  frameCallbacks?: FrameCallbacks;
  setIsChanged?: Dispatch<SetStateAction<boolean>>;
  setSelectedApplication?: Dispatch<SetStateAction<DialApplication>>;
  onSave?: () => void;
  onChange?: (application: DialApplication, isSkipRefresh?: boolean) => void;
}

const ParametersTab: FC<Props> = ({
  application,
  onChange,
  applicationSchemes,
  isEditorEnabled,
  isUiViewForced,
  view,
  isChanged,
  discardKey,
  frameRef,
  frameCallbacks,
  onSave,
  setIsChanged,
  setSelectedApplication,
}) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const { data: session } = useSession();
  const { currentTheme } = useTheme();
  const { dispatch } = useSaveValidationContext();
  const [scheme, setScheme] = useState<DialApplicationScheme | undefined>(undefined);
  const [isSchemeLoading, setIsSchemeLoading] = useState(true);

  const [viewItems, setViewItems] = useState<SelectOption[]>([]);
  const [paramsView, setParamsView] = useState<ParamsView>(ParamsView.TABLE);
  const [isAddClicked, setIsAddClicked] = useState(false);

  useEffect(() => {
    const foundRunner = getAppRunner(application as DialApplication, applicationSchemes);
    setIsSchemeLoading(true);
    resolveAppRunnerScheme(
      foundRunner ?? {
        $id:
          (application as DialApplicationResource).application_type_schema_id ??
          (application as { applicationTypeSchemaId?: string }).applicationTypeSchemaId,
      },
    ).then(({ runner: resolvedRunner, scheme: resolvedScheme }) => {
      const scheme = resolvedScheme ?? resolvedRunner;
      setIsSchemeLoading(false);
      setScheme(scheme);
      const config = getCorrectConfig(scheme, application, currentTheme, session as UserSession);
      const targetUrl = getTargetUrl(view, application, config);
      const hasUi = !!targetUrl && !isReadOnlyAdmin;

      if (isUiViewForced) {
        setViewItems(generateViewItems(t, view, hasUi, false).filter((item) => item.value === ParamsView.UI));
        setParamsView(ParamsView.UI);
        return;
      }

      setViewItems(generateViewItems(t, view, hasUi, !!scheme));
      setParamsView(getInitialParamsView(view, hasUi));
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const schemeProperties = useMemo(() => {
    if (!scheme?.properties) return [];
    return convertJsonSchema(scheme as DialApplicationScheme, {});
  }, [scheme]);

  const frameConfig = useMemo(() => {
    return getCorrectConfig(scheme, application, currentTheme, session as UserSession);
  }, [currentTheme, application, scheme, session]);

  const targetUrl = useMemo(() => {
    return getTargetUrl(view, application, frameConfig);
  }, [application, frameConfig, view]);

  const applicationProperties = useMemo(() => {
    return (
      (application as DialApplicationResource)?.application_properties ||
      (application as DialApplication)?.applicationProperties ||
      {}
    );
  }, [application]);

  const jsonSchema = useMemo(
    () =>
      ({
        $defs: scheme?.$defs,
        properties: scheme?.properties,
        required: scheme?.required,
        isRoot: true,
      }) as JsonSchema,
    [scheme],
  );

  const showDropdown = useMemo(() => {
    return viewItems.length > 1;
  }, [viewItems.length]);

  const acceptableResourceTypes = useMemo(() => {
    const externalServices = (application as DialApplicationResource)?.external_services;
    return { external_services: externalServices ? Object.keys(externalServices) : [] };
  }, [application]);

  const onGetSchemeDefaults = useCallback((_data: Record<string, unknown>) => {}, []);

  const onChangeProperties = useCallback(
    (props: Record<string, unknown>) => {
      const newEntity = {
        ...application,
        ...(view === ApplicationRoute.AssetsApplications
          ? { application_properties: props }
          : { applicationProperties: props }),
      } as unknown as BaseEntity;
      onChange?.(newEntity);
    },
    [application, onChange, view],
  );

  const onValidityChange = useCallback(
    (isValid: boolean) => {
      dispatch({ type: ValidationActionType.SetField, field: 'applicationProperties', isValid });
    },
    [dispatch],
  );

  const onChangeConfiguration = useCallback(
    (data: Record<string, unknown>) => {
      if (paramsView === ParamsView.FORM) {
        const newEntity = {
          ...application,
          applicationProperties: {
            ...data,
          },
        } as unknown as BaseEntity;
        onChange?.(newEntity);
      }
    },
    [application, onChange, paramsView],
  );

  return (
    <div className={classNames('flex flex-col size-full', isEditorEnabled && 'detail-page-json-editor')}>
      {!isEditorEnabled && (
        <div className="flex flex-row justify-between mb-2">
          <div className="flex flex-row gap-4 items-center">
            <h1>{t(TabsI18nKey.Parameters)}</h1>
            {showDropdown && (
              <ViewControl
                items={viewItems}
                paramsView={paramsView}
                setParamsView={setParamsView}
                isChanged={isChanged}
                onSave={onSave}
              />
            )}
          </div>
          <div className="flex flex-row gap-4">
            {paramsView === ParamsView.TABLE && !isReadOnlyAdmin && (
              <PrimaryButton
                iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} />}
                label={t(ButtonsI18nKey.Add)}
                onClick={() => setIsAddClicked(true)}
              />
            )}
          </div>
        </div>
      )}
      <div className="flex-1 min-h-0">
        {isSchemeLoading ? (
          <Spinner size={40} fullWidth />
        ) : (
          <>
            {paramsView !== ParamsView.UI && isEditorEnabled && (
              <EntityJsonEditor
                key={discardKey}
                entity={application as BaseEntity}
                setSelectedEntity={setSelectedApplication}
                setIsChanged={setIsChanged}
              />
            )}
            {paramsView === ParamsView.TABLE && !isEditorEnabled && (
              <TableView
                key={discardKey}
                applicationProperties={applicationProperties}
                schemeProperties={schemeProperties}
                onChangeProperties={onChangeProperties}
                onValidityChange={onValidityChange}
                isAddClicked={isAddClicked}
                setIsAddClicked={setIsAddClicked}
                disabled={isReadOnlyAdmin}
              />
            )}
            {paramsView === ParamsView.FORM && !isEditorEnabled && (
              <div className="size-full overflow-y-auto">
                {!scheme || !scheme?.properties || !Object.keys(scheme.properties).length ? (
                  <NoDataContent title={t(EntitiesI18nKey.NoConfigurationSchema)} />
                ) : (
                  <div key={discardKey} className="flex-1 min-h-0 p-4 bg-control-neutral">
                    <SchemaUiRenderer
                      schema={jsonSchema}
                      data={applicationProperties}
                      onChangeConfiguration={onChangeConfiguration}
                      onGetSchemeDefaults={onGetSchemeDefaults}
                      disabled={view === ApplicationRoute.ApplicationPublications}
                      defaultExpanded={false}
                      acceptableResourceTypes={acceptableResourceTypes}
                    />
                  </div>
                )}
              </div>
            )}
            {paramsView === ParamsView.UI && (
              <FrameRenderer
                {...frameCallbacks}
                ref={frameRef}
                iframeUrl={targetUrl?.href ?? ''}
                name={frameConfig?.name}
                isJsonEditorEnabled={isEditorEnabled}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ParametersTab;

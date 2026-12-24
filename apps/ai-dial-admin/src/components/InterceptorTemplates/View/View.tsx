'use client';

import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { IconPlus } from '@tabler/icons-react';
import { cloneDeep } from 'lodash';

import { deleteInterceptorTemplate, updateInterceptorTemplate } from '@/src/app/[lang]/interceptor-templates/actions';
import { createInterceptor } from '@/src/app/[lang]/interceptors/actions';
import DetailPage from '@/src/components/Common/PageTemplates/DetailPage';
import HeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActions';
import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import CreateEntity from '@/src/components/EntityListView/CreateEntity/CreateEntity';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { SOURCE_TYPE } from '@/src/components/SourceField/types';
import { ButtonsI18nKey, CreateI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useAppContext } from '@/src/context/AppContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { InterceptorTemplate } from '@/src/models/interceptor-template';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { EntityViewTab, getInterceptorTemplateTabs } from '@/src/utils/tabs/utils';
import TabsContent from './TabsContent';

interface Props {
  etag: string;
  template: InterceptorTemplate;
  names: string[];
}

const View: FC<Props> = ({ etag, template, names }) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();
  const { dispatch } = useSaveValidationContext();
  const getReqRef = useRef(useProtectedRequest());

  const [activeTab, setActiveTab] = useState(EntityViewTab.Properties);
  const [isChanged, setIsChanged] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(cloneDeep(template));
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [discardKey, setDiscardKey] = useState(0);
  const { featureFlags } = useAppContext();

  const tabs = getInterceptorTemplateTabs(t, featureFlags);

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({
      isEditorEnabled,
      onToggleEditor: () => setIsEditorEnabled((prev) => !prev),
    }),
    [isEditorEnabled],
  );

  // todo change when source field will be added to create interceptor template modal
  const source = useMemo(() => {
    return {
      source: {
        $type: SOURCE_TYPE.RUNNER,
        runnerName: selectedTemplate.name,
      },
    };
  }, [selectedTemplate.name]);

  const onSave = useCallback(() => {
    getReqRef.current(updateInterceptorTemplate, selectedTemplate, etag).then((res) => {
      if (res.success) {
        showNotification(
          getSuccessNotification(
            getUpdateNotificationTitle(ApplicationRoute.InterceptorTemplates, t),
            getUpdateNotificationDescription(ApplicationRoute.InterceptorTemplates, selectedTemplate.name, t),
          ),
        );
        router.refresh();
      } else {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
      }
    });
  }, [selectedTemplate, etag, showNotification, t, router]);

  const onDiscard = useCallback(() => {
    setSelectedTemplate(cloneDeep(template));
    setDiscardKey((prev) => prev + 1);
  }, [template]);

  useEffect(() => {
    const { updatedAt: __updateTemplate, ...restTemplate } = template;
    const { updatedAt: __updateSelected, ...restSelectedTemplate } = selectedTemplate;
    setIsChanged(!isEqualSkippingUndefined(restTemplate, restSelectedTemplate));
  }, [template, selectedTemplate]);

  const headerActions = useMemo<AdaptiveHeaderAction[]>(
    () => [
      {
        id: 'create',
        label: `${t(ButtonsI18nKey.Create)} ${t(CreateI18nKey.Interceptor)}`,
        icon: <IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
        onClick: () => setIsModalOpen(true),
      },
    ],
    [t],
  );

  return (
    <DetailPage
      header={
        <SimpleEntityHeader
          view={ApplicationRoute.InterceptorTemplates}
          entity={selectedTemplate}
          isChanged={isChanged}
          onDiscard={onDiscard}
          onSave={onSave}
          tabs={tabs}
          jsonConfiguration={jsonConfiguration}
          activeTab={activeTab}
          onChangeActiveTab={setActiveTab}
          onRemove={deleteInterceptorTemplate}
        >
          <HeaderActions actions={headerActions} />
        </SimpleEntityHeader>
      }
    >
      {isEditorEnabled ? (
        <EntityJsonEditor
          key={discardKey}
          entity={selectedTemplate}
          setSelectedEntity={setSelectedTemplate}
          setIsChanged={setIsChanged}
        />
      ) : (
        <>
          <TabsContent activeTab={activeTab} selectedTemplate={selectedTemplate} onChange={setSelectedTemplate} />
          {isModalOpen &&
            createPortal(
              <CreateEntity
                route={ApplicationRoute.Interceptors}
                isModalOpen={isModalOpen}
                createEntity={createInterceptor}
                onClose={() => {
                  setIsModalOpen(false);
                  dispatch({ type: ValidationActionType.Reset });
                }}
                names={names || []}
                initialValues={source}
              />,
              document.body,
            )}
        </>
      )}
    </DetailPage>
  );
};

export default View;

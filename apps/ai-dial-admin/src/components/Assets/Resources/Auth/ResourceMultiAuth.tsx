'use client';

import { FC, useCallback, useMemo, useState } from 'react';

import {
  ElementSize,
  FormSection,
  FormSectionVariant,
  GhostIconButton,
  Input,
  OutlinedButton,
  PrimaryButton,
} from '@epam/ai-dial-ui-kit';
import { IconArrowLeft, IconEdit, IconPlus } from '@tabler/icons-react';
import classNames from 'classnames';

import {
  grantExternalServiceConsent,
  signInExternalService,
  signOutExternalService,
  withdrawExternalServiceConsent,
} from '@/src/app/[lang]/assets-applications/actions';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import {
  ButtonsI18nKey,
  EntityFieldsI18nKey,
  EntityPlaceholdersI18nKey,
  ErrorI18nKey,
  ExternalServiceI18nKey,
  ToolsetI18nKey,
} from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS, STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useSaveValidationContext } from '@/src/context/SaveValidationContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { DialApplicationResource, DialExternalService, ToolsetAuthType } from '@/src/models/dial/resource';
import { resolveLocalizedText } from '@/src/utils/entities/localized-value';
import ExternalServiceAuthButtons, { EXTERNAL_SERVICE_AUTH_REDIRECT_URL } from './ExternalServiceAuthButtons';
import ExternalServiceConsentActions from './ExternalServiceConsentActions';
import ResourceAuthentication from './ResourceAuthentication';
import {
  getExternalServiceRowAction,
  isDiscoveryUrlLocked,
  isExternalServiceApproved,
  isDynamicRegistrationOffered,
  isLoggedInToExternalService,
  isUnrecognisedAuthType,
} from './external-service-auth-utils';
import { ExternalServiceRowAction } from './models';

interface EditState {
  originalId: string;
  currentId: string;
  service: DialExternalService;
}

interface Props {
  asset: DialApplicationResource;
  onChange: (asset: DialApplicationResource) => void;
}

const ResourceMultiAuth: FC<Props> = ({ asset, onChange }) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const { isValid } = useSaveValidationContext();
  const [editState, setEditState] = useState<EditState | null>(null);
  const [loadingServiceId, setLoadingServiceId] = useState<string | null>(null);

  const services = useMemo(() => asset.external_services || {}, [asset.external_services]);

  // The external-service actions resolve the app by its Core path: a merged read carries it only
  // in `_metadata`, while a publication review copy attaches it flat (stored payload copy, not a
  // merged read) — hence the flat-first resolution.
  const appPath = (asset as DialApplicationResource & { path?: string }).path ?? asset._metadata?.path ?? '';

  const isDuplicateId = useMemo(
    () => !!editState && editState.currentId !== editState.originalId && !!services[editState.currentId],
    [editState, services],
  );

  const onEdit = useCallback(
    (serviceId: string) => {
      setEditState({
        originalId: serviceId,
        currentId: serviceId,
        service: { ...services[serviceId] },
      });
    },
    [services],
  );

  const onAdd = useCallback(() => {
    setEditState({
      originalId: '',
      currentId: '',
      service: {},
    });
  }, []);

  const onBack = useCallback(() => {
    setEditState(null);
  }, []);

  const onSave = useCallback(() => {
    if (!editState) return;
    const { originalId, currentId, service } = editState;
    const updated = { ...services };
    if (originalId && originalId !== currentId) {
      delete updated[originalId];
    }
    if (currentId) {
      updated[currentId] = service;
    }
    onChange({ ...asset, external_services: updated });
    setEditState(null);
  }, [asset, editState, onChange, services]);

  const onChangeService = useCallback((partial: Partial<DialExternalService>) => {
    setEditState((prev) => (prev ? { ...prev, service: { ...prev.service, ...partial } } : prev));
  }, []);

  const onDelete = useCallback(
    (serviceId: string) => {
      const updated = { ...services };
      delete updated[serviceId];
      onChange({ ...asset, external_services: updated });
    },
    [asset, onChange, services],
  );

  if (editState) {
    return (
      <div className={classNames('flex flex-col gap-y-4 rounded border border-secondary p-4', STANDARD_CONTROL_WIDTH)}>
        <div className="flex items-center gap-x-2">
          <GhostIconButton
            size={ElementSize.Small}
            icon={<IconArrowLeft {...BASE_BUTTON_ICON_PROPS} />}
            onClick={onBack}
          />
          <span className="dial-small-semi-text">
            {editState.originalId ? t(ExternalServiceI18nKey.EditService) : t(ExternalServiceI18nKey.AddService)}
          </span>
        </div>

        <Input
          id="serviceId"
          labelProps={{ label: t(ExternalServiceI18nKey.ServiceId), required: true }}
          placeholder={t(ExternalServiceI18nKey.ServiceId)}
          value={editState.currentId}
          onChange={(v) => setEditState((prev) => (prev ? { ...prev, currentId: v || '' } : prev))}
          disabled={isReadOnlyAdmin}
          error={isDuplicateId ? t(ErrorI18nKey.NameExists) : undefined}
          invalid={isDuplicateId}
        />

        <Input
          id="displayName"
          labelProps={{ label: t(EntityFieldsI18nKey.displayName) }}
          placeholder={t(EntityPlaceholdersI18nKey.DisplayName)}
          value={editState.service.display_name || ''}
          onChange={(v) => onChangeService({ display_name: v || undefined })}
          disabled={isReadOnlyAdmin}
        />

        <Input
          id="description"
          labelProps={{ label: t(EntityFieldsI18nKey.description) }}
          placeholder={t(EntityPlaceholdersI18nKey.Description)}
          value={editState.service.description || ''}
          onChange={(v) => onChangeService({ description: v || undefined })}
          disabled={isReadOnlyAdmin}
        />

        <ResourceAuthentication
          name={editState.currentId}
          authSettings={editState.service.auth_settings}
          redirectUrl={EXTERNAL_SERVICE_AUTH_REDIRECT_URL}
          onChange={(auth_settings) => onChangeService({ auth_settings })}
          disabled={isReadOnlyAdmin}
          hideWithLoginOption
          excludeAuthTypes={[ToolsetAuthType.NONE]}
          isDiscoveryUrlSupported
          isDiscoveryUrlLocked={isDiscoveryUrlLocked(services, editState.originalId)}
          isDynamicRegistrationOffered={isDynamicRegistrationOffered(services, editState.originalId)}
        />

        {!isReadOnlyAdmin && (
          <div className="flex justify-end gap-x-2">
            <OutlinedButton label={t(ButtonsI18nKey.Back)} onClick={onBack} />
            <PrimaryButton
              label={t(ButtonsI18nKey.Apply)}
              onClick={onSave}
              disabled={!editState.currentId || !isValid || isDuplicateId}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <FormSection
      title={t(ExternalServiceI18nKey.ExternalServices)}
      variant={FormSectionVariant.Row}
      className={STANDARD_CONTROL_WIDTH}
    >
      <div className="flex flex-col gap-y-2 rounded border border-secondary p-4">
        {Object.keys(services).length === 0 && (
          <p className="dial-small-text text-secondary">{t(ExternalServiceI18nKey.NoServices)}</p>
        )}

        <div className="flex flex-col gap-y-2">
          {Object.entries(services).map(([serviceId, service]) => {
            const rowAction = getExternalServiceRowAction(service);
            const isPositiveState =
              rowAction === ExternalServiceRowAction.Consent
                ? isExternalServiceApproved(service)
                : isLoggedInToExternalService(service);
            const isDeclarationManaged = rowAction !== ExternalServiceRowAction.Consent;
            const statusLabel =
              rowAction === ExternalServiceRowAction.Consent
                ? t(isPositiveState ? ExternalServiceI18nKey.Approved : ExternalServiceI18nKey.NotApproved)
                : t(isPositiveState ? ToolsetI18nKey.isAuthenticated : ToolsetI18nKey.LoggedOut);

            return (
              <div
                key={serviceId}
                className="flex items-center gap-x-2 rounded bg-layer-sunken border border-tertiary px-4 py-2"
              >
                <div className="flex-1 min-w-0">
                  <div className="dial-small-semi-text truncate">{service.display_name || serviceId}</div>
                  {service.display_name && <div className="dial-small-text text-secondary truncate">{serviceId}</div>}
                </div>

                <div className="flex items-center gap-x-1 shrink-0">
                  {rowAction !== ExternalServiceRowAction.None && (
                    // A labelled graphic, not a live region: the state is read with the row, not announced
                    // on every render of every row.
                    <div
                      role="img"
                      aria-label={statusLabel}
                      className={classNames(
                        'w-[8px] h-[8px] rounded-full',
                        isPositiveState ? 'text-success bg-current' : 'bg-control-error-active',
                      )}
                    />
                  )}
                </div>

                <div className="flex items-center gap-x-1 shrink-0">
                  {rowAction === ExternalServiceRowAction.SignIn && (
                    <ExternalServiceAuthButtons
                      appPath={appPath}
                      serviceId={serviceId}
                      service={service}
                      signIn={signInExternalService}
                      signOut={signOutExternalService}
                      onLoadingChange={(loading) => setLoadingServiceId(loading ? serviceId : null)}
                    />
                  )}
                  {rowAction === ExternalServiceRowAction.Consent && (
                    <ExternalServiceConsentActions
                      appPath={appPath}
                      applicationName={resolveLocalizedText(asset.display_name) || asset.name || appPath}
                      serviceId={serviceId}
                      service={service}
                      grantConsent={grantExternalServiceConsent}
                      withdrawConsent={withdrawExternalServiceConsent}
                    />
                  )}
                  {isUnrecognisedAuthType(service) && (
                    <span className="dial-small-text text-secondary">
                      {t(ExternalServiceI18nKey.NoActionAvailable)}
                    </span>
                  )}
                  {isDeclarationManaged && !isReadOnlyAdmin && loadingServiceId !== serviceId && (
                    <>
                      <GhostIconButton
                        aria-label={t(ButtonsI18nKey.Edit)}
                        size={ElementSize.Small}
                        icon={<IconEdit {...BASE_BUTTON_ICON_PROPS} />}
                        onClick={() => onEdit(serviceId)}
                      />
                      <RemoveButton
                        aria-label={t(ButtonsI18nKey.Delete)}
                        size={ElementSize.Small}
                        onClick={() => onDelete(serviceId)}
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {!isReadOnlyAdmin && (
          <OutlinedButton
            iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} />}
            label={t(ExternalServiceI18nKey.AddService)}
            onClick={onAdd}
          />
        )}
      </div>
    </FormSection>
  );
};

export default ResourceMultiAuth;

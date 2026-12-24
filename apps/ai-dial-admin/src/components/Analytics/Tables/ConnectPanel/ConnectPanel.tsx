'use client';

import { Popup, PopupSize } from '@epam/ai-dial-ui-kit';
import { FC, useMemo } from 'react';

import ConnectAuthSection from '@/src/components/Analytics/Tables/ConnectPanel/ConnectAuthSection';
import ConnectManualInsert from '@/src/components/Analytics/Tables/ConnectPanel/ConnectManualInsert';
import ConnectNavigation from '@/src/components/Analytics/Tables/ConnectPanel/ConnectNavigation';
import ConnectReadSections from '@/src/components/Analytics/Tables/ConnectPanel/ConnectReadSections';
import ConnectRoles from '@/src/components/Analytics/Tables/ConnectPanel/ConnectRoles';
import ConnectWriteSections from '@/src/components/Analytics/Tables/ConnectPanel/ConnectWriteSections';
import {
  buildConnectSnippets,
  buildFormatNotes,
  buildRequiredColumns,
  isEnrichmentRead,
} from '@/src/components/Analytics/Tables/ConnectPanel/connect-snippets';
import { useAccessRoles } from '@/src/components/Analytics/Tables/ConnectPanel/use-access-roles';
import { useSectionNavigation } from '@/src/components/Analytics/Tables/ConnectPanel/use-section-navigation';
import { getConnectSections, isReadOnlyTable } from '@/src/components/Analytics/Tables/ConnectPanel/utils';
import { AnalyticsTablesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTable } from '@/src/models/analytics/table';

interface Props {
  table: AnalyticsTable;
  apiBaseUrl: string;
  flightUri: string;
  canWrite: boolean;
  onClose: () => void;
}

const ConnectPanel: FC<Props> = ({ table, apiBaseUrl, flightUri, canWrite, onClose }) => {
  const t = useI18n();
  const isReadOnly = isReadOnlyTable(table);
  const isBaseUrlPlaceholder = !apiBaseUrl?.trim();
  const enrichment = isEnrichmentRead(table) ? { name: table.name, sourceTable: table.source_table } : undefined;

  const groups = useMemo(() => getConnectSections(isReadOnly, canWrite), [isReadOnly, canWrite]);
  const sections = useMemo(() => groups.flatMap(({ id, children }) => [id, ...children]), [groups]);
  const snippets = useMemo(
    () => buildConnectSnippets(table, { baseUrl: apiBaseUrl, flightUri }),
    [table, apiBaseUrl, flightUri],
  );
  const formatNotes = useMemo(() => buildFormatNotes(table), [table]);
  const requiredColumns = useMemo(() => buildRequiredColumns(table), [table]);

  const { readRoles, writeRoles, isLoading, isAccessReadable } = useAccessRoles(enrichment?.sourceTable ?? table.name);
  const { contentRef, currentSection, registerHeading, onSelectSection, onScroll } = useSectionNavigation(sections);

  return (
    <Popup
      open
      header={t(AnalyticsTablesI18nKey.ConnectTitle)}
      portalId="ConnectTable"
      size={PopupSize.Lg}
      className="md:max-w-[1000px] h-full md:h-[860px]"
      bodyClassName="flex min-h-0 gap-6 overflow-hidden px-6 pb-6"
      closeAriaLabel={t(ButtonsI18nKey.Close)}
      footer={null}
      onClose={onClose}
    >
      <ConnectNavigation groups={groups} currentSection={currentSection} onSelectSection={onSelectSection} />
      <div
        ref={contentRef}
        className="relative flex min-w-0 flex-1 flex-col gap-8 overflow-y-auto pr-2"
        onScroll={onScroll}
      >
        <ConnectAuthSection snippet={snippets.auth} registerHeading={registerHeading} />
        <ConnectReadSections
          snippets={snippets}
          isBaseUrlPlaceholder={isBaseUrlPlaceholder}
          isFlightUriPlaceholder={!flightUri?.trim()}
          access={
            <ConnectRoles
              roles={readRoles}
              isLoading={isLoading}
              isAccessReadable={isAccessReadable}
              hintKey={AnalyticsTablesI18nKey.ConnectReadRolesHint}
              emptyKey={AnalyticsTablesI18nKey.ConnectNoReadRoles}
              unreadableKey={AnalyticsTablesI18nKey.ConnectReadRoleNeeded}
              adminKey={AnalyticsTablesI18nKey.ConnectAdminReads}
              sourceTable={enrichment?.sourceTable}
            />
          }
          enrichment={enrichment}
          registerHeading={registerHeading}
        />
        {!isReadOnly && (
          <ConnectWriteSections
            snippets={snippets}
            formatNotes={formatNotes}
            requiredColumns={requiredColumns}
            isBaseUrlPlaceholder={isBaseUrlPlaceholder}
            access={
              <ConnectRoles
                roles={writeRoles}
                isLoading={isLoading}
                isAccessReadable={isAccessReadable}
                hintKey={AnalyticsTablesI18nKey.ConnectWriteRolesHint}
                emptyKey={AnalyticsTablesI18nKey.ConnectNoWriteRoles}
                unreadableKey={AnalyticsTablesI18nKey.ConnectWriteRoleNeeded}
              />
            }
            manualInsert={canWrite ? <ConnectManualInsert table={table} /> : undefined}
            registerHeading={registerHeading}
          />
        )}
      </div>
    </Popup>
  );
};

export default ConnectPanel;

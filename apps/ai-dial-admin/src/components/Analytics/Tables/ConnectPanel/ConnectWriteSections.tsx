import { FC, ReactNode } from 'react';

import ConnectHeading from '@/src/components/Analytics/Tables/ConnectPanel/ConnectHeading';
import ConnectRestExample from '@/src/components/Analytics/Tables/ConnectPanel/ConnectRestExample';
import ConnectSubsection from '@/src/components/Analytics/Tables/ConnectPanel/ConnectSubsection';
import {
  ConnectFormatNote,
  ConnectFormatRule,
  ConnectSection,
  ConnectSnippets,
  RegisterHeading,
} from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  snippets: ConnectSnippets;
  formatNotes: ConnectFormatNote[];
  requiredColumns: string[];
  isBaseUrlPlaceholder: boolean;
  access: ReactNode;
  manualInsert?: ReactNode;
  registerHeading: RegisterHeading;
}

const FORMAT_RULE_KEY: Record<ConnectFormatRule, AnalyticsTablesI18nKey> = {
  [ConnectFormatRule.Timestamp]: AnalyticsTablesI18nKey.ConnectFormatTimestamp,
  [ConnectFormatRule.Date]: AnalyticsTablesI18nKey.ConnectFormatDate,
  [ConnectFormatRule.Decimal]: AnalyticsTablesI18nKey.ConnectFormatDecimal,
  [ConnectFormatRule.Array]: AnalyticsTablesI18nKey.ConnectFormatArray,
  [ConnectFormatRule.Map]: AnalyticsTablesI18nKey.ConnectFormatMap,
};

const ConnectWriteSections: FC<Props> = ({
  snippets,
  formatNotes,
  requiredColumns,
  isBaseUrlPlaceholder,
  access,
  manualInsert,
  registerHeading,
}) => {
  const t = useI18n();

  return (
    <section className="flex flex-col gap-6">
      <ConnectHeading id={ConnectSection.WriteData} registerHeading={registerHeading} />

      <ConnectSubsection id={ConnectSection.WriteAccess} registerHeading={registerHeading}>
        {access}
      </ConnectSubsection>

      <ConnectSubsection id={ConnectSection.WritePython} registerHeading={registerHeading}>
        <ConnectRestExample
          section={ConnectSection.WritePython}
          labelKey={AnalyticsTablesI18nKey.ConnectPythonBlock}
          endpointSnippet={snippets.restEndpoint}
          snippet={snippets.pythonWrite}
          isBaseUrlPlaceholder={isBaseUrlPlaceholder}
        />
      </ConnectSubsection>

      <ConnectSubsection id={ConnectSection.WriteCurl} registerHeading={registerHeading}>
        <ConnectRestExample
          section={ConnectSection.WriteCurl}
          labelKey={AnalyticsTablesI18nKey.ConnectCurlBlock}
          endpointSnippet={snippets.restEndpoint}
          snippet={snippets.curlWrite}
          isBaseUrlPlaceholder={isBaseUrlPlaceholder}
        />
      </ConnectSubsection>

      <ConnectSubsection id={ConnectSection.WriteFormats} registerHeading={registerHeading}>
        {formatNotes.length > 0 && (
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {formatNotes.map((note) => (
              <li key={note.rule}>{t(FORMAT_RULE_KEY[note.rule], { columns: note.columns.join(', ') })}</li>
            ))}
          </ul>
        )}
        <p>{t(AnalyticsTablesI18nKey.ConnectBatchLimit)}</p>
      </ConnectSubsection>

      <ConnectSubsection id={ConnectSection.WriteTroubleshooting} registerHeading={registerHeading}>
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>
            <strong className="dial-small-paragraph-semi-text">
              {t(AnalyticsTablesI18nKey.ConnectUnknownColumnTitle)}
            </strong>{' '}
            <span>{t(AnalyticsTablesI18nKey.ConnectUnknownColumn)}</span>
          </li>
          {requiredColumns.length > 0 && (
            <li>
              <strong className="dial-small-paragraph-semi-text">
                {t(AnalyticsTablesI18nKey.ConnectRequiredColumnsTitle)}
              </strong>{' '}
              <span>{t(AnalyticsTablesI18nKey.ConnectRequiredColumns, { columns: requiredColumns.join(', ') })}</span>
            </li>
          )}
          <li>
            <strong className="dial-small-paragraph-semi-text">
              {t(AnalyticsTablesI18nKey.ConnectForbiddenTitle)}
            </strong>{' '}
            <span>{t(AnalyticsTablesI18nKey.ConnectForbidden)}</span>
          </li>
        </ul>
      </ConnectSubsection>

      {manualInsert && (
        <ConnectSubsection id={ConnectSection.WriteManualInsert} registerHeading={registerHeading}>
          {manualInsert}
        </ConnectSubsection>
      )}
    </section>
  );
};

export default ConnectWriteSections;

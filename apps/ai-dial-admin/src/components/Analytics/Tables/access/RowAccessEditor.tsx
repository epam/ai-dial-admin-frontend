'use client';

import {
  CaptionText,
  ConfirmationPopup,
  ConfirmationPopupVariant,
  ErrorText,
  LiveRegionPoliteness,
  SegmentedControl,
} from '@epam/ai-dial-ui-kit';
import type { editor } from 'monaco-editor';
import { FC, useEffect, useMemo, useRef, useState } from 'react';

import { serializeNode } from '@/src/components/Analytics/QueryBuilder/utils/serialize';
import { createGroup } from '@/src/components/Analytics/QueryBuilder/utils/state';
import RowConditions from '@/src/components/Analytics/Tables/access/RowConditions';
import { RowAccessView } from '@/src/components/Analytics/Tables/access/models';
import {
  findFieldMatches,
  isRowFilterChippable,
  parseFilterJson,
  parseRowFilter,
} from '@/src/components/Analytics/Tables/access/row-limit';
import { columnsToFields } from '@/src/components/Analytics/Tables/access/utils';
import JsonEditorBase from '@/src/components/Common/JsonEditorBase/JsonEditorBase';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { QueryFilterNode } from '@/src/models/analytics/query';
import { FilterGroupNode } from '@/src/models/analytics/query-builder';
import { AnalyticsTableColumn } from '@/src/models/analytics/table';

interface Props {
  tableName: string;
  columns: AnalyticsTableColumn[];
  filter: QueryFilterNode | null;
  highlightedField: string | null;
  onChange: (filter: QueryFilterNode | null) => void;
}

const toJson = (filter: QueryFilterNode | null): string => (filter ? JSON.stringify(filter, null, 2) : '');

const RowAccessEditor: FC<Props> = ({ tableName, columns, filter, highlightedField, onChange }) => {
  const t = useI18n();
  const isBuildable = !filter || isRowFilterChippable(filter);

  const [view, setView] = useState<RowAccessView>(isBuildable ? RowAccessView.Builder : RowAccessView.Json);
  const [tree, setTree] = useState<FilterGroupNode>(() => (isBuildable ? parseRowFilter(filter) : createGroup()));
  const [jsonText, setJsonText] = useState(() => toJson(filter));
  const [isSwitchOpen, setIsSwitchOpen] = useState(false);
  const decorations = useRef<editor.IEditorDecorationsCollection | null>(null);
  const jsonEditor = useRef<editor.IStandaloneCodeEditor | null>(null);

  const fields = useMemo(() => columnsToFields(tableName, columns), [tableName, columns]);
  const isJsonInvalid = !filter && !!jsonText.trim();

  useEffect(() => {
    decorations.current?.clear();
    const instance = jsonEditor.current;
    const model = instance?.getModel();
    if (view !== RowAccessView.Json || !highlightedField || !instance || !model) return;

    decorations.current = instance.createDecorationsCollection(
      findFieldMatches(model, highlightedField).map((range) => ({
        range,
        options: { isWholeLine: true, className: 'row-limit-field-error' },
      })),
    );
  }, [highlightedField, view, jsonText]);

  const onChangeTree = (next: FilterGroupNode) => {
    setTree(next);
    onChange(serializeNode(next, []));
  };

  const onChangeJson = (text: string | undefined) => {
    setJsonText(text ?? '');
    onChange(parseFilterJson(text ?? ''));
  };

  const onChangeView = (next: RowAccessView) => {
    if (next === RowAccessView.Json) {
      setJsonText(toJson(filter));
      setView(next);
      return;
    }
    if (isJsonInvalid || !isBuildable) {
      setIsSwitchOpen(true);
      return;
    }

    setTree(parseRowFilter(filter));
    setView(next);
  };

  const onStartEmpty = () => {
    setIsSwitchOpen(false);
    onChangeTree(createGroup());
    setView(RowAccessView.Builder);
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-control-neutral-hover-muted p-3">
      <SegmentedControl
        aria-label={t(AnalyticsTableAccessI18nKey.RowAccess)}
        value={view}
        items={[
          { value: RowAccessView.Builder, label: t(AnalyticsTableAccessI18nKey.RowsBuilder) },
          { value: RowAccessView.Json, label: t(AnalyticsTableAccessI18nKey.RowsJson) },
        ]}
        onChange={onChangeView}
      />
      {view === RowAccessView.Builder ? (
        <RowConditions tree={tree} fields={fields} onChange={onChangeTree} />
      ) : (
        <>
          {!isBuildable && <CaptionText text={t(AnalyticsTableAccessI18nKey.RowsNotBuildable)} />}
          <div className="h-[220px]">
            <JsonEditorBase
              value={jsonText}
              onChange={onChangeJson}
              onEditorMount={(instance) => {
                jsonEditor.current = instance;
                decorations.current = instance.createDecorationsCollection([]);
              }}
            />
          </div>
          {isJsonInvalid && (
            <ErrorText text={t(AnalyticsTableAccessI18nKey.RowsJsonInvalid)} announce={LiveRegionPoliteness.Polite} />
          )}
        </>
      )}
      {isSwitchOpen && (
        <ConfirmationPopup
          open
          variant={ConfirmationPopupVariant.Info}
          header={t(AnalyticsTableAccessI18nKey.SwitchToBuilderTitle)}
          description={t(AnalyticsTableAccessI18nKey.SwitchToBuilderDescription)}
          confirmLabel={t(AnalyticsTableAccessI18nKey.SwitchToBuilderConfirm)}
          cancelLabel={t(AnalyticsTableAccessI18nKey.SwitchToBuilderCancel)}
          onConfirm={onStartEmpty}
          onClose={() => setIsSwitchOpen(false)}
        />
      )}
    </div>
  );
};

export default RowAccessEditor;

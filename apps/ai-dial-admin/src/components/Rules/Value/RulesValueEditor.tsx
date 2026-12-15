'use client';

import { Dispatch, FC, SetStateAction, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ButtonAppearance, Input, PrimaryButton, Select } from '@epam/ai-dial-ui-kit';

import AssignedToBlock from '@/src/components/Common/AssignedToBlock/AssignedToBlock';
import { isValidValue, parseValues } from '@/src/components/Common/SubjectControl/utils';
import { getOperationIcon, getOperationItems } from '@/src/components/Rules/utils';
import { BasicI18nKey, FoldersI18nKey, SubjectControlI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { DialRule, RuleFunction } from '@/src/models/dial/rule';

interface Props {
  rules: DialRule[];
  onChange?: (rules: DialRule[]) => void;
  setLastValueOffset?: Dispatch<SetStateAction<number>>;
}

const RulesValueEditor: FC<Props> = ({ rules, onChange, setLastValueOffset }) => {
  const t = useI18n();
  const id = useId();
  const editorRef = useRef<HTMLDivElement>(null);
  const inputRowRef = useRef<HTMLDivElement>(null);
  const isReadonly = useIsReadOnlyAdmin();
  const [claim, setClaim] = useState('');
  const [operation, setOperation] = useState<RuleFunction>(RuleFunction.EQUAL);
  const [valuesInput, setValuesInput] = useState('');
  useEffect(() => {
    if (!setLastValueOffset) return;
    const observer = new ResizeObserver(() => {
      if (editorRef.current && inputRowRef.current) {
        setLastValueOffset(editorRef.current.offsetHeight - inputRowRef.current.offsetHeight / 2);
      }
    });
    if (editorRef.current) observer.observe(editorRef.current);
    if (inputRowRef.current) observer.observe(inputRowRef.current);
    return () => observer.disconnect();
  }, [setLastValueOffset]);
  const values = useMemo(
    () => (operation === RuleFunction.REGEX ? [valuesInput.trim()].filter(Boolean) : parseValues(valuesInput)),
    [operation, valuesInput],
  );
  const canAdd = !isReadonly && isValidValue(claim) && values.length > 0 && values.every(isValidValue);
  const groups = [
    {
      key: 'claims',
      label: t(SubjectControlI18nKey.GroupClaims),
      tags: rules.flatMap((rule, ruleIndex) =>
        (rule.targets.length ? rule.targets : ['']).map((target, targetIndex) => ({
          key: JSON.stringify([ruleIndex, rule.targets.length ? targetIndex : -1]),
          label: [rule.source, t(FoldersI18nKey[rule.function]), target].filter(Boolean).join(' '),
          content: (
            <span className="inline-flex items-center gap-1">
              <span>{rule.source}</span>
              <span data-operation={rule.function} title={t(FoldersI18nKey[rule.function])} className="text-secondary">
                {getOperationIcon(rule.function) ?? rule.function}
              </span>
              {target && <span>{target}</span>}
            </span>
          ),
          removeLabel: t(SubjectControlI18nKey.RemoveClaim, { value: target || rule.source }),
        })),
      ),
    },
  ];

  const add = () => {
    if (!canAdd) return;
    const source = claim.trim();
    const existing = new Set(
      rules.filter((rule) => rule.source === source && rule.function === operation).flatMap((rule) => rule.targets),
    );
    const added = values.filter((value) => !existing.has(value));
    if (added.length) {
      const index = rules.findIndex((rule) => rule.source === source && rule.function === operation);
      if (index >= 0 && operation !== RuleFunction.REGEX) {
        onChange?.(
          rules.map((rule, ruleIndex) =>
            ruleIndex === index ? { ...rule, targets: [...rule.targets, ...added] } : rule,
          ),
        );
      } else {
        onChange?.([...rules, { source, function: operation, targets: added }]);
      }
    }
    setValuesInput('');
  };

  const remove = (key: string) => {
    const [ruleIndex, targetIndex] = JSON.parse(key) as [number, number];
    onChange?.(
      rules.flatMap((rule, index) => {
        if (index !== ruleIndex) return [rule];
        const targets = rule.targets.filter((_, index) => index !== targetIndex);
        return targetIndex < 0 || targets.length === 0 ? [] : [{ ...rule, targets }];
      }),
    );
  };

  return (
    <div ref={editorRef} className="flex flex-col gap-3 min-w-0">
      <div ref={inputRowRef} className="flex flex-row items-start">
        {setLastValueOffset && (
          <div className="flex items-center self-stretch w-4 shrink-0">
            <div aria-hidden="true" data-testid="rule-editor-connector" className="h-px w-full bg-control-accent"></div>
          </div>
        )}
        <div className="flex flex-row items-start gap-2">
          <div className={`flex flex-row items-start gap-2 ${STANDARD_CONTROL_WIDTH}`}>
            <Input
              id={`${id}-claim`}
              containerClassName="flex-1"
              aria-label={t(FoldersI18nKey.ClaimTitle)}
              placeholder={t(SubjectControlI18nKey.ClaimNamePlaceholder)}
              value={claim}
              disabled={isReadonly}
              onChange={(value) => setClaim(value ?? '')}
            />
            <Select
              id={`${id}-operation`}
              className="w-40 shrink-0"
              ariaLabel={t(FoldersI18nKey.OperationTitle)}
              options={getOperationItems(t)}
              value={operation}
              disabled={isReadonly}
              onChange={(value) => setOperation(value as RuleFunction)}
            />
            <Input
              id={`${id}-values`}
              containerClassName="flex-1"
              aria-label={t(BasicI18nKey.Value)}
              placeholder={t(
                operation === RuleFunction.REGEX
                  ? FoldersI18nKey.RegexPlaceholder
                  : SubjectControlI18nKey.ClaimValuesPlaceholder,
              )}
              value={valuesInput}
              disabled={isReadonly}
              onChange={(value) => setValuesInput(value ?? '')}
            />
          </div>
          <PrimaryButton
            appearance={ButtonAppearance.Outlined}
            label={t(SubjectControlI18nKey.AddClaim)}
            disabled={!canAdd}
            onClick={add}
          />
        </div>
      </div>
      <div className={`${STANDARD_CONTROL_WIDTH} ${setLastValueOffset ? 'ml-4' : ''}`}>
        <AssignedToBlock
          title={t(SubjectControlI18nKey.AssignedTo)}
          clearLabel={t(SubjectControlI18nKey.ClearAll)}
          groups={groups}
          isReadonly={isReadonly}
          onRemove={remove}
          onClearAll={() => {
            onChange?.([]);
            document.getElementById(`${id}-values`)?.focus();
          }}
        />
      </div>
    </div>
  );
};

export default RulesValueEditor;

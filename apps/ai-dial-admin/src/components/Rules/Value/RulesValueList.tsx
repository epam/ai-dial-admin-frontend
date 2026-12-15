'use client';

import { Dispatch, FC, SetStateAction } from 'react';

import classNames from 'classnames';

import RulesValueEditor from '@/src/components/Rules/Value/RulesValueEditor';
import RulesValueReadonly from '@/src/components/Rules/Value/RulesValueReadonly';
import { generateRuleDiff } from '@/src/components/Rules/utils';
import { DialRule } from '@/src/models/dial/rule';

interface Props {
  rules: DialRule[];
  rulesToInclude?: DialRule[];
  rulesToExclude?: DialRule[];
  isReadonly: boolean;
  setLastValueOffset?: Dispatch<SetStateAction<number>>;
  onChange?: (rules: DialRule[]) => void;
}

const RulesValueList: FC<Props> = ({
  rules,
  isReadonly,
  rulesToExclude,
  rulesToInclude,
  setLastValueOffset,
  onChange,
}) => {
  const ruleIndentClassName = 'flex items-center';
  const valuesClassName = classNames(
    'flex-1 flex flex-col gap-4',
    (!isReadonly ? !!setLastValueOffset : rules.length) && 'mt-4',
  );
  const lineHorizontalChildClassName = 'h-[1px] w-[16px] bg-control-accent';

  if (!isReadonly) {
    return (
      <div className={valuesClassName}>
        <RulesValueEditor rules={rules} onChange={onChange} setLastValueOffset={setLastValueOffset} />
      </div>
    );
  }

  return (
    <div className={valuesClassName}>
      {!!rules.length && (
        <div className="flex flex-col gap-2">
          {rules.map((rule, i) => {
            const isLastItem = i === rules?.length - 1;
            const ruleDiff = generateRuleDiff(rule, rulesToExclude, rulesToInclude);
            return (
              <div key={`rule-${i}`} className={ruleIndentClassName}>
                <div className={lineHorizontalChildClassName}></div>
                <RulesValueReadonly
                  ruleDiff={ruleDiff}
                  rule={rule}
                  setLastValueOffset={isLastItem ? setLastValueOffset : undefined}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RulesValueList;

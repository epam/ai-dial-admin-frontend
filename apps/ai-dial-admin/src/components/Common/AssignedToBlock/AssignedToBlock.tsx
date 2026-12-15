'use client';

import { ButtonAppearance, DIAL_ICON_SIZE, Tag } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';
import { FC } from 'react';

import { Props } from '@/src/components/Common/AssignedToBlock/models';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';

/** What has been assigned, one labelled row per type of value, with a way to remove one value or all of them. */
const AssignedToBlock: FC<Props> = ({
  title,
  clearLabel,
  groups,
  isReadonly = false,
  className,
  onRemove,
  onClearAll,
}) => {
  if (groups.every((group) => group.tags.length === 0)) return null;

  return (
    <section
      role="group"
      aria-label={title}
      className={classNames('flex flex-col gap-5 p-3 rounded-xl border border-secondary', className)}
    >
      <span className="dial-small-semi-text">{title}</span>
      <div className="flex flex-col gap-5">
        {groups
          .filter((group) => group.tags.length > 0)
          .map((group) => (
            <div key={group.key} role="group" aria-label={group.label} className="flex flex-row items-start gap-x-3">
              <span className="w-15 shrink-0 dial-tiny-text text-secondary">{group.label}</span>
              <div className="flex flex-row flex-wrap items-center gap-2 min-w-0">
                {group.tags.map((tag) => (
                  <Tag
                    key={tag.key}
                    label={tag.label}
                    icon={tag.content}
                    closable={!isReadonly}
                    removeLabel={tag.removeLabel}
                    onRemove={() => onRemove(tag.key)}
                    className={classNames(
                      'h-6 rounded-md border border-secondary bg-layer-sunken',
                      tag.content ? '[&>span.truncate]:sr-only' : undefined,
                    )}
                  />
                ))}
              </div>
            </div>
          ))}
      </div>
      {!isReadonly && (
        <RemoveButton
          className="self-start ml-15"
          appearance={ButtonAppearance.Ghost}
          textClassName="dial-tiny-semi-text"
          iconSize={DIAL_ICON_SIZE.SM}
          label={clearLabel}
          onClick={onClearAll}
        />
      )}
    </section>
  );
};

export default AssignedToBlock;

import { FC, useId, useState } from 'react';
import { Input } from '@epam/ai-dial-ui-kit';

import PromptProperties from '@/src/components/Assets/Artifacts/Prompts/View/Properties';
import Accordion from '@/src/components/Common/Accordion/Accordion';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { ButtonsI18nKey, EntityFieldsI18nKey, EntityPlaceholdersI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { DialPrompt } from '@/src/models/dial/prompt';

interface Props {
  prompt: DialPrompt;
  onChange: (updatedPrompt: DialPrompt) => void;
  onRemove: () => void;
}

const PromptDetails: FC<Props> = ({ prompt, onChange, onRemove }) => {
  const t = useI18n();
  const [isCollapsed, setIsCollapsed] = useState(true);
  // PromptsList renders one PromptDetails per prompt, so the field id must be unique per instance.
  const nameInputId = useId();

  const onChangeName = (name?: string) => onChange({ ...prompt, name: name ?? '' });

  const removeButton = isCollapsed ? undefined : <RemoveButton label={t(ButtonsI18nKey.Delete)} onClick={onRemove} />;

  return (
    <Accordion
      title={prompt.name || ''}
      contentClassName="gap-y-8"
      actionButtons={removeButton}
      onCollapsedChange={setIsCollapsed}
    >
      <Input
        id={nameInputId}
        labelProps={{ label: t(EntityFieldsI18nKey.name) }}
        placeholder={t(EntityPlaceholdersI18nKey.Name)}
        value={prompt.name || ''}
        onChange={onChangeName}
      />
      <PromptProperties prompt={prompt} onChangePrompt={onChange} isPublication />
    </Accordion>
  );
};

export default PromptDetails;

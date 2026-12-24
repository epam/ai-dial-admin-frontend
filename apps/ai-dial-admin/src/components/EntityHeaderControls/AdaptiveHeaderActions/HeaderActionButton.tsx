import { FC } from 'react';

import {
  ButtonAppearance,
  ButtonDropdown,
  ButtonVariant,
  DangerButton,
  GhostButton,
  LinkButton,
  NeutralButton,
  OutlinedButton,
  PrimaryButton,
} from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import {
  AdaptiveHeaderAction,
  AdaptiveHeaderActionAppearance,
} from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';

const BUTTONS: Partial<Record<AdaptiveHeaderActionAppearance, typeof OutlinedButton>> = {
  link: LinkButton,
  ghost: GhostButton,
  primary: PrimaryButton,
  tonal: NeutralButton,
};

interface Props {
  action: AdaptiveHeaderAction;
}

const HeaderActionButton: FC<Props> = ({ action }) => {
  const common = {
    label: action.label,
    iconBefore: action.icon,
    disabled: action.disabled,
    className: classNames('shrink-0', action.className),
  };

  const renderButton = () => {
    if (action.items) {
      return (
        <ButtonDropdown
          {...common}
          items={action.items}
          variant={ButtonVariant.Neutral}
          appearance={ButtonAppearance.Outlined}
        />
      );
    }
    if (action.appearance === 'danger') {
      return <DangerButton {...common} onClick={action.onClick} appearance={ButtonAppearance.Outlined} />;
    }
    const Button = BUTTONS[action.appearance ?? 'neutral'] ?? OutlinedButton;

    return <Button {...common} onClick={action.onClick} />;
  };

  if (!action.dividerAfter) {
    return renderButton();
  }

  return (
    <div className="flex items-center gap-x-4 shrink-0">
      {renderButton()}
      <div className="w-px h-6 bg-control-neutral-hover-muted" aria-hidden />
    </div>
  );
};

export default HeaderActionButton;

import { ButtonProps, IconButtonProps } from '@epam/ai-dial-ui-kit';

export interface RemoveIconButtonProps extends Omit<IconButtonProps, 'icon' | 'variant' | 'appearance'> {
  label?: undefined;
}

export interface RemoveLabelledButtonProps extends Omit<ButtonProps, 'label' | 'variant' | 'iconBefore' | 'iconAfter'> {
  label: string;
  /** Size of the trash icon in px; the standard button icon size when absent. */
  iconSize?: number;
}

export type RemoveButtonProps = RemoveIconButtonProps | RemoveLabelledButtonProps;

import { ReactNode } from 'react';

export interface AssignedTag {
  key: string;
  label: string;
  content?: ReactNode;
  removeLabel: string;
}

export interface AssignedGroup {
  key: string;
  label: string;
  tags: AssignedTag[];
}

export interface Props {
  title: string;
  clearLabel: string;
  groups: AssignedGroup[];
  isReadonly?: boolean;
  className?: string;
  onRemove: (key: string) => void;
  onClearAll: () => void;
}

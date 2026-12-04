import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ButtonsI18nKey, ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { LinkTargetOptions, LinkTargetType } from '@/src/models/dial/resource-dependency';
import DelegatedLinkModal from '../DelegatedLinkModal';
import { LinkFormValues, TargetRow } from '../models';
import { NEW_LINK } from '../utils/link-form';

interface GridProps {
  data: TargetRow[];
  selectedId?: string;
  emptyTitle: string;
  onSelect: (item: TargetRow) => void;
}

vi.mock('@/src/components/Grid/GridView/RadioSelectGrid', () => ({
  default: ({ data, selectedId, emptyTitle, onSelect }: GridProps) => (
    <div>
      {data.length === 0 && <span>{emptyTitle}</span>}
      {data.map((item) => (
        <button key={item.key} type="button" aria-pressed={item.key === selectedId} onClick={() => onSelect(item)}>
          {item.label}
        </button>
      ))}
    </div>
  ),
}));

const OPTIONS: LinkTargetOptions = {
  options: {
    [LinkTargetType.Model]: [{ name: 'hidden-model' }, { name: 'my model' }],
    [LinkTargetType.Application]: [{ name: 'app-1' }],
    [LinkTargetType.Router]: [{ name: 'r1' }],
    [LinkTargetType.Alias]: [{ name: 'plat-alias' }, { name: 'team-alias', isPublic: true }],
  },
  unavailable: [],
};

describe('DelegatedLinkModal', () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onConfirm = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderModal = (props?: Partial<ComponentProps<typeof DelegatedLinkModal>>) =>
    render(
      <DelegatedLinkModal
        initialValues={NEW_LINK}
        otherLinkIds={[]}
        targetOptions={OPTIONS}
        onClose={onClose}
        onConfirm={onConfirm}
        {...props}
      />,
    );

  const linkIdInput = () => screen.getByRole('textbox', { name: new RegExp(ResourceDependenciesI18nKey.LinkId) });
  const typeSelect = () => screen.getByRole('combobox', { name: new RegExp(ResourceDependenciesI18nKey.LinkType) });
  const submit = () => screen.getByRole('button', { name: ButtonsI18nKey.Add });

  const pick = async (select: HTMLElement, option: string) => {
    await user.click(select);
    await user.click(await screen.findByRole('option', { name: option }));
  };

  const pickTarget = (label: string) => user.click(screen.getByRole('button', { name: label }));

  test('renders the fields without access or required controls and with Add disabled', () => {
    renderModal();

    expect(screen.getByText(ResourceDependenciesI18nKey.AddLink)).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(submit()).toBeDisabled();
  });

  test('offers no targets until a type is chosen', () => {
    renderModal();

    expect(screen.getByText(ResourceDependenciesI18nKey.LinkTargetPlaceholder)).toBeTruthy();
  });

  test('confirms a platform link as read-only values with the chosen type and name', async () => {
    renderModal();

    fireEvent.change(linkIdInput(), { target: { value: 'hidden' } });
    await pick(typeSelect(), ResourceDependenciesI18nKey.TypeModel);
    await pickTarget('hidden-model');
    await user.click(submit());

    expect(onConfirm).toHaveBeenCalledWith({
      linkId: 'hidden',
      type: LinkTargetType.Model,
      name: 'hidden-model',
      isPublic: false,
      rawUrl: undefined,
    });
  });

  test('offers a stored alias marked as public and confirms it as public', async () => {
    renderModal();

    fireEvent.change(linkIdInput(), { target: { value: 'a' } });
    await pick(typeSelect(), ResourceDependenciesI18nKey.TypeAlias);
    await pickTarget(`team-alias (${ResourceDependenciesI18nKey.PublicAlias})`);
    await user.click(submit());

    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ type: LinkTargetType.Alias, name: 'team-alias', isPublic: true }),
    );
  });

  test('clears the target and disables Add when the type changes', async () => {
    renderModal();

    fireEvent.change(linkIdInput(), { target: { value: 'a' } });
    await pick(typeSelect(), ResourceDependenciesI18nKey.TypeModel);
    await pickTarget('hidden-model');
    expect(submit()).toBeEnabled();

    await pick(typeSelect(), ResourceDependenciesI18nKey.TypeRouter);

    expect(submit()).toBeDisabled();
  });

  test('rejects a link ID already used by another entry', () => {
    renderModal({ otherLinkIds: ['taken'] });

    fireEvent.change(linkIdInput(), { target: { value: 'taken' } });

    expect(screen.getByText(ResourceDependenciesI18nKey.LinkIdDuplicate)).toBeTruthy();
    expect(submit()).toBeDisabled();
  });

  test('opens an edited link with its current target and confirms it unchanged', async () => {
    const initialValues: LinkFormValues = {
      linkId: 'hidden',
      type: LinkTargetType.Model,
      name: 'hidden-model',
      isPublic: false,
    };
    renderModal({ isEdit: true, initialValues });

    expect(screen.getByText(ResourceDependenciesI18nKey.EditLink)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));

    expect(onConfirm).toHaveBeenCalledWith(initialValues);
  });

  test('keeps showing a target the lists do not offer', () => {
    renderModal({
      isEdit: true,
      initialValues: { linkId: 'x', type: LinkTargetType.Model, name: 'gone-model', isPublic: false },
    });

    expect(screen.getByText('gone-model')).toBeTruthy();
  });

  test('shows the raw URL of an unresolvable target and keeps it when confirmed untouched', async () => {
    const initialValues: LinkFormValues = { linkId: 'odd', name: '', isPublic: false, rawUrl: 'models/other/x' };
    renderModal({ isEdit: true, initialValues });

    expect(screen.getByText('models/other/x')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));

    expect(onConfirm).toHaveBeenCalledWith(initialValues);
  });

  test('says so when the options of the chosen type are unavailable', async () => {
    renderModal({ targetOptions: { ...OPTIONS, unavailable: [LinkTargetType.Router] } });

    await pick(typeSelect(), ResourceDependenciesI18nKey.TypeRouter);

    expect(screen.getByText(ResourceDependenciesI18nKey.TargetOptionsUnavailable)).toBeTruthy();
  });

  test('closes through Cancel', async () => {
    renderModal();

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onClose).toHaveBeenCalledOnce();
  });
});

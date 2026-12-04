import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import DelegatedLinks from '../DelegatedLinks';
import { LinkFormValues } from '../models';

vi.mock('../DelegatedLinksGrid', () => ({
  default: ({
    links,
    isLimitReached,
    onAdd,
    onEdit,
    onDuplicate,
    onRemove,
  }: {
    links: ResourceDependency[];
    isLimitReached?: boolean;
    onAdd: () => void;
    onEdit: (link: ResourceDependency) => void;
    onDuplicate: (link: ResourceDependency) => void;
    onRemove: (link: ResourceDependency) => void;
  }) => (
    <div>
      <button onClick={onAdd}>add</button>
      <span>{isLimitReached ? 'full' : 'room'}</span>
      {links.map((link) => (
        <div key={link.link_id}>
          <span>{link.link_id}</span>
          <button onClick={() => onEdit(link)}>edit {link.link_id}</button>
          <button onClick={() => onDuplicate(link)}>duplicate {link.link_id}</button>
          <button onClick={() => onRemove(link)}>remove {link.link_id}</button>
        </div>
      ))}
    </div>
  ),
}));

vi.mock('../DelegatedLinkModal', () => ({
  default: ({
    isEdit,
    initialValues,
    otherLinkIds,
    onConfirm,
  }: {
    isEdit?: boolean;
    initialValues: LinkFormValues;
    otherLinkIds: string[];
    onConfirm: (values: LinkFormValues) => void;
  }) => (
    <div>
      <span>{isEdit ? 'editing' : 'adding'}</span>
      <span>initial {initialValues.linkId}</span>
      <span>others {otherLinkIds.join(',')}</span>
      <button onClick={() => onConfirm({ ...initialValues, linkId: 'new', type: 'model' as never, name: 'm' })}>
        confirm
      </button>
    </div>
  ),
}));

const request = (linkId: string): ResourceDependency => ({
  kind: 'dial.resourceLink',
  link_id: linkId,
  target: { url: `files/public/${linkId}/` },
  access: [ResourceAccess.Read],
  required: false,
});
const link = (linkId: string): ResourceDependency => ({
  kind: 'dial.resourceLink',
  link_id: linkId,
  target: { url: `models/platform/${linkId}` },
  access: [ResourceAccess.Read],
  delegate: true,
});
const ids = (all?: ResourceDependency[]) => all?.map((entry) => entry.link_id);

describe('DelegatedLinks', () => {
  const user = userEvent.setup();
  const onChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderLinks = (dependencies?: ResourceDependency[], props?: Partial<ComponentProps<typeof DelegatedLinks>>) =>
    render(<DelegatedLinks dependencies={dependencies} onChange={onChange} {...props} />);

  const lastChange = () => onChange.mock.calls.at(-1)?.[0] as ResourceDependency[] | undefined;

  test('lists the links only', () => {
    renderLinks([request('r1'), link('l1')]);

    expect(screen.getByText('l1')).toBeTruthy();
    expect(screen.queryByText('r1')).toBeNull();
  });

  test('adds a link to the end of the declaration and keeps the requests', async () => {
    renderLinks([request('r1')]);

    await user.click(screen.getByRole('button', { name: 'add' }));
    expect(screen.getByText('adding')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'confirm' }));

    expect(ids(lastChange())).toEqual(['r1', 'new']);
    expect(lastChange()?.[1]).toEqual({
      kind: 'dial.resourceLink',
      link_id: 'new',
      target: { url: 'models/platform/m' },
      access: ['READ'],
      delegate: true,
    });
  });

  test('replaces an edited link in place', async () => {
    renderLinks([link('l1'), request('r1'), link('l2')]);

    await user.click(screen.getByRole('button', { name: 'edit l2' }));
    expect(screen.getByText('editing')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'confirm' }));

    expect(ids(lastChange())).toEqual(['l1', 'r1', 'new']);
  });

  test('offers every other entry’s link ID, requests included, to the uniqueness check', async () => {
    renderLinks([request('r1'), link('l1'), link('l2')]);

    await user.click(screen.getByRole('button', { name: 'edit l1' }));

    expect(screen.getByText('others r1,l2')).toBeTruthy();
  });

  test('removes a link and keeps the requests; the last removal empties the declaration', async () => {
    const { unmount } = renderLinks([request('r1'), link('l1')]);
    await user.click(screen.getByRole('button', { name: 'remove l1' }));
    expect(ids(lastChange())).toEqual(['r1']);
    unmount();

    renderLinks([link('l1')]);
    await user.click(screen.getByRole('button', { name: 'remove l1' }));
    expect(lastChange()).toBeUndefined();
  });

  test('duplicates a link with a link ID free across requests and links', async () => {
    renderLinks([request('l1_copy'), link('l1')]);

    await user.click(screen.getByRole('button', { name: 'duplicate l1' }));

    const result = ids(lastChange()) ?? [];
    expect(result).toHaveLength(3);
    expect(new Set(result).size).toBe(3);
  });

  test('does not duplicate or add at the limit of 100 entries', async () => {
    const full = Array.from({ length: 100 }, (_, index) => link(`l${index}`));
    renderLinks(full);

    expect(screen.getByText('full')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'duplicate l0' }));

    expect(onChange).not.toHaveBeenCalled();
  });
});

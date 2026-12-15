import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps, useRef } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  getAdminConsentStatus,
  grantAdminConsent,
  withdrawAdminConsent,
} from '@/src/app/[lang]/assets-applications/actions';
import { ButtonsI18nKey, ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { DialApplication } from '@/src/models/dial/application';
import { AssetApp } from '@/src/models/dial/deployment-asset';
import { AdminConsentStatus, ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import ResourceDependencies from '../ResourceDependencies';

vi.mock('@/src/app/[lang]/assets-applications/actions', () => ({
  getAdminConsentStatus: vi.fn(),
  grantAdminConsent: vi.fn(),
  withdrawAdminConsent: vi.fn(),
}));

vi.mock('../DependenciesGrid', () => {
  const Row = ({
    dependency,
    onEdit,
    onDuplicate,
    onRemove,
  }: {
    dependency: ResourceDependency;
    onEdit: (dependency: ResourceDependency) => void;
    onDuplicate: (dependency: ResourceDependency) => void;
    onRemove: (dependency: ResourceDependency) => void;
  }) => {
    const initial = useRef({ dependency, onEdit, onDuplicate, onRemove }).current;
    return (
      <div>
        <span>{dependency.link_id}</span>
        <button onClick={() => initial.onEdit(initial.dependency)}>edit {dependency.link_id}</button>
        <button onClick={() => initial.onDuplicate(initial.dependency)}>duplicate {dependency.link_id}</button>
        <button onClick={() => initial.onRemove(initial.dependency)}>remove {dependency.link_id}</button>
      </div>
    );
  };
  return {
    default: ({
      dependencies,
      onAdd,
      onEdit,
      onDuplicate,
      onRemove,
    }: {
      dependencies: ResourceDependency[];
      onAdd: () => void;
      onEdit: (dependency: ResourceDependency) => void;
      onDuplicate: (dependency: ResourceDependency) => void;
      onRemove: (dependency: ResourceDependency) => void;
    }) => (
      <div>
        <button onClick={onAdd}>add</button>
        {dependencies.map((dependency) => (
          <Row
            key={dependency.link_id}
            dependency={dependency}
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onRemove={onRemove}
          />
        ))}
      </div>
    ),
  };
});

vi.mock('../DelegatedLinks', () => ({
  default: ({
    dependencies,
    onChange,
  }: {
    dependencies?: ResourceDependency[];
    onChange: (dependencies?: ResourceDependency[]) => void;
  }) => (
    <div>
      <span>links section {dependencies?.length ?? 0}</span>
      <button onClick={() => onChange([...(dependencies ?? []), { ...dependencies![0], link_id: 'added-link' }])}>
        add link
      </button>
    </div>
  ),
}));

const APP_PATH = 'public/team/assistant__1.0';

const makeDependency = (linkId: string, overrides: Partial<ResourceDependency> = {}): ResourceDependency => ({
  kind: 'dial.resourceLink',
  link_id: linkId,
  target: { url: `files/public/${linkId}/` },
  access: [ResourceAccess.Read],
  required: false,
  ...overrides,
});

const makeApplication = (dependencies?: ResourceDependency[]) =>
  ({ name: 'assistant', path: APP_PATH, resource_dependencies: dependencies }) as unknown as AssetApp;

const ok = (response: AdminConsentStatus) => ({ success: true, response });

describe('ResourceDependencies', () => {
  const user = userEvent.setup();
  const onChangeApplication = vi.fn();
  const { showNotification } = useNotification();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAdminConsentStatus).mockResolvedValue(ok({ consented: false }));
    vi.mocked(grantAdminConsent).mockResolvedValue({ success: true });
    vi.mocked(withdrawAdminConsent).mockResolvedValue({ success: true });
  });

  const renderTab = (
    saved: ResourceDependency[] | undefined,
    props?: { selected?: ResourceDependency[]; isLinksEnabled?: boolean },
  ) => {
    const element = (original: AssetApp, selected = props?.selected ?? original.resource_dependencies) => (
      <ResourceDependencies
        originalApplication={original}
        selectedApplication={{ ...original, resource_dependencies: selected } as DialApplication}
        isLinksEnabled={props?.isLinksEnabled}
        onChangeApplication={onChangeApplication}
      />
    );
    const view = render(element(makeApplication(saved)));
    return {
      ...view,
      rerenderWithSaved: (next: ResourceDependency[]) => view.rerender(element(makeApplication(next))),
    };
  };

  const lastChange = () => onChangeApplication.mock.calls.at(-1)?.[0].resource_dependencies;
  const setText = (name: string, value: string) =>
    fireEvent.change(screen.getByRole('textbox', { name: new RegExp(name) }), { target: { value } });

  describe('retained request row handlers', () => {
    test('edits a current request after saving with an old row object', async () => {
      const { rerenderWithSaved } = renderTab([makeDependency('a'), makeDependency('b')]);
      await screen.findByRole('button', { name: 'edit b' });
      rerenderWithSaved([makeDependency('a'), makeDependency('b', { target: { url: 'files/public/updated/' } })]);
      await user.click(screen.getByRole('button', { name: 'edit b' }));
      expect(screen.getByRole('textbox', { name: new RegExp(ResourceDependenciesI18nKey.TargetPath) })).toHaveValue(
        'files/public/updated/',
      );
    });

    test('duplicates current data and preserves links after saving', async () => {
      const link = makeDependency('b_copy', { delegate: true });
      const { rerenderWithSaved } = renderTab([makeDependency('a'), makeDependency('b'), link]);
      await screen.findByRole('button', { name: 'duplicate b' });
      const updated = makeDependency('b', { target: { url: 'files/public/updated/' } });
      rerenderWithSaved([makeDependency('a'), updated, link]);
      await user.click(screen.getByRole('button', { name: 'duplicate b' }));
      expect(lastChange()).toEqual([makeDependency('a'), updated, { ...updated, link_id: 'b_copy2' }, link]);
    });

    test('removes the current request while preserving other entries after saving', async () => {
      const link = makeDependency('link', { delegate: true });
      const { rerenderWithSaved } = renderTab([makeDependency('a'), makeDependency('b'), link]);
      await screen.findByRole('button', { name: 'remove b' });
      const current = makeDependency('a', { target: { url: 'files/public/current/' } });
      rerenderWithSaved([current, makeDependency('b'), link]);
      await user.click(screen.getByRole('button', { name: 'remove b' }));
      expect(lastChange()).toEqual([current, link]);
    });

    test('retained duplicate respects a newly reached limit', async () => {
      const { rerenderWithSaved } = renderTab([makeDependency('a')]);
      await screen.findByRole('button', { name: 'duplicate a' });
      rerenderWithSaved(Array.from({ length: 100 }, (_, index) => makeDependency(index === 0 ? 'a' : `item${index}`)));
      await user.click(screen.getByRole('button', { name: 'duplicate a' }));
      expect(onChangeApplication).not.toHaveBeenCalled();
    });

    test('retained duplicate cannot copy a request changed to a star', async () => {
      const { rerenderWithSaved } = renderTab([makeDependency('a')]);
      await screen.findByRole('button', { name: 'duplicate a' });
      rerenderWithSaved([makeDependency('a', { target: { url: '*' } })]);
      await user.click(screen.getByRole('button', { name: 'duplicate a' }));
      expect(onChangeApplication).not.toHaveBeenCalled();
    });
  });

  describe('ResourceDependencies — consent status', () => {
    test('reads the status of the saved application path', async () => {
      renderTab([makeDependency('a')]);

      expect(await screen.findByText(ResourceDependenciesI18nKey.NotApproved)).toBeTruthy();
      expect(getAdminConsentStatus).toHaveBeenCalledWith(APP_PATH);
    });

    test('shows the no-data state instead of the tab when the status cannot be read', async () => {
      vi.mocked(getAdminConsentStatus).mockResolvedValue({ success: false, status: 403 });

      renderTab([makeDependency('a')]);

      expect(await screen.findByText(ResourceDependenciesI18nKey.ConsentUnavailable)).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'add' })).toBeNull();
      expect(screen.queryByText(ResourceDependenciesI18nKey.AdminConsent)).toBeNull();
    });

    test('keeps the grid usable while the status loads', () => {
      vi.mocked(getAdminConsentStatus).mockReturnValue(new Promise(() => {}));

      renderTab([makeDependency('a')]);

      expect(screen.getByRole('button', { name: 'add' })).toBeTruthy();
      expect(screen.getByLabelText(ResourceDependenciesI18nKey.ConsentLoading)).toBeTruthy();
    });

    test('re-reads the status when the saved dependencies change', async () => {
      const { rerenderWithSaved } = renderTab([makeDependency('a')]);
      await screen.findByText(ResourceDependenciesI18nKey.NotApproved);

      rerenderWithSaved([makeDependency('a')]);

      await vi.waitFor(() => expect(getAdminConsentStatus).toHaveBeenCalledTimes(2));
    });

    test('disables approving while the draft differs from the saved declaration', async () => {
      renderTab([makeDependency('a')], { selected: [makeDependency('a'), makeDependency('b')] });

      expect(await screen.findByRole('button', { name: ButtonsI18nKey.Approve })).toBeDisabled();
      expect(screen.getByText(ResourceDependenciesI18nKey.SavedDefinitionNote)).toBeTruthy();
    });
  });

  describe('ResourceDependencies — approve and revoke', () => {
    test('approving grants consent, notifies and re-reads the status', async () => {
      vi.mocked(getAdminConsentStatus)
        .mockResolvedValueOnce(ok({ consented: false }))
        .mockResolvedValueOnce(ok({ consented: true, grantedBy: 'admin', grantedResources: [] }));
      renderTab([makeDependency('a')]);

      await user.click(await screen.findByRole('button', { name: ButtonsI18nKey.Approve }));
      await user.click(screen.getAllByRole('button', { name: ButtonsI18nKey.Approve }).at(-1) as HTMLElement);

      expect(await screen.findByText(ResourceDependenciesI18nKey.Approved)).toBeTruthy();
      expect(grantAdminConsent).toHaveBeenCalledWith(APP_PATH, [
        { path: 'files/public/a/', access: [ResourceAccess.Read] },
      ]);
      expect(showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ title: ResourceDependenciesI18nKey.ApproveSuccess }),
      );
    });

    test('revoking withdraws consent and re-reads the status', async () => {
      vi.mocked(getAdminConsentStatus)
        .mockResolvedValueOnce(ok({ consented: true, grantedResources: [] }))
        .mockResolvedValueOnce(ok({ consented: false }));
      renderTab([makeDependency('a')]);

      await user.click(await screen.findByRole('button', { name: ResourceDependenciesI18nKey.Revoke }));
      await user.click(
        screen.getAllByRole('button', { name: ResourceDependenciesI18nKey.Revoke }).at(-1) as HTMLElement,
      );

      expect(await screen.findByRole('button', { name: ButtonsI18nKey.Approve })).toBeTruthy();
      expect(withdrawAdminConsent).toHaveBeenCalledWith(APP_PATH);
      expect(grantAdminConsent).not.toHaveBeenCalled();
    });

    test('reports Core’s message when approving fails', async () => {
      vi.mocked(grantAdminConsent).mockResolvedValue({
        success: false,
        status: 400,
        errorHeader: 'Bad request',
        errorMessage: 'Application declares no resource dependencies',
      });
      renderTab([makeDependency('a')]);

      await user.click(await screen.findByRole('button', { name: ButtonsI18nKey.Approve }));
      await user.click(screen.getAllByRole('button', { name: ButtonsI18nKey.Approve }).at(-1) as HTMLElement);

      await vi.waitFor(() =>
        expect(showNotification).toHaveBeenCalledWith(
          expect.objectContaining({ description: 'Application declares no resource dependencies' }),
        ),
      );
    });
  });

  describe('ResourceDependencies — editing the declaration', () => {
    test('adds a dependency to the draft in the persisted shape', async () => {
      renderTab([makeDependency('a')]);

      await user.click(await screen.findByRole('button', { name: 'add' }));
      setText(ResourceDependenciesI18nKey.LinkId, 'skills');
      setText(ResourceDependenciesI18nKey.TargetPath, 'skills/{current-user}/');
      await user.click(screen.getByRole('checkbox', { name: ResourceDependenciesI18nKey.Write }));
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Add }));

      expect(lastChange()).toEqual([
        makeDependency('a'),
        {
          kind: 'dial.resourceLink',
          link_id: 'skills',
          target: { url: 'skills/{current-user}/' },
          access: ['READ', 'WRITE'],
          required: false,
        },
      ]);
      expect(screen.queryByRole('textbox', { name: new RegExp(ResourceDependenciesI18nKey.LinkId) })).toBeNull();
    });

    test('adds the star in the persisted shape, Required off', async () => {
      renderTab([makeDependency('a')]);

      await user.click(await screen.findByRole('button', { name: 'add' }));
      setText(ResourceDependenciesI18nKey.LinkId, 'all');
      setText(ResourceDependenciesI18nKey.TargetPath, '*');
      await user.click(screen.getByRole('checkbox', { name: ResourceDependenciesI18nKey.Write }));
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Add }));

      expect(lastChange()).toEqual([
        makeDependency('a'),
        {
          kind: 'dial.resourceLink',
          link_id: 'all',
          target: { url: '*' },
          access: ['READ', 'WRITE'],
          required: false,
        },
      ]);
    });

    test('refuses a second star', async () => {
      const star: ResourceDependency = { ...makeDependency('all'), target: { url: '*' } };
      renderTab([star]);

      await user.click(await screen.findByRole('button', { name: 'add' }));
      setText(ResourceDependenciesI18nKey.LinkId, 'other');
      setText(ResourceDependenciesI18nKey.TargetPath, '*');

      expect(screen.getByText(ResourceDependenciesI18nKey.StarDuplicate)).toBeTruthy();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Add })).toBeDisabled();
    });

    test('lets the star keep its own path when edited', async () => {
      const star: ResourceDependency = { ...makeDependency('all'), target: { url: '*' } };
      renderTab([star]);

      await user.click(await screen.findByRole('button', { name: 'edit all' }));

      expect(screen.queryByText(ResourceDependenciesI18nKey.StarDuplicate)).toBeNull();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeEnabled();
    });

    test('refuses a link id that is already declared', async () => {
      renderTab([makeDependency('a')]);

      await user.click(await screen.findByRole('button', { name: 'add' }));
      setText(ResourceDependenciesI18nKey.LinkId, 'a');
      setText(ResourceDependenciesI18nKey.TargetPath, 'files/public/other/');

      expect(screen.getByRole('button', { name: ButtonsI18nKey.Add })).toBeDisabled();
    });

    test('edits a dependency in place and lets it keep its own link id', async () => {
      renderTab([makeDependency('a'), makeDependency('b')]);

      await user.click(await screen.findByRole('button', { name: 'edit a' }));
      expect(screen.getByRole('textbox', { name: new RegExp(ResourceDependenciesI18nKey.TargetPath) })).toHaveValue(
        'files/public/a/',
      );
      setText(ResourceDependenciesI18nKey.TargetPath, 'files/public/changed/');
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));

      expect(lastChange()).toEqual([
        makeDependency('a', { target: { url: 'files/public/changed/' } }),
        makeDependency('b'),
      ]);
    });

    test('duplicates a dependency right below the source with a unique link id', async () => {
      renderTab([makeDependency('a'), makeDependency('b'), makeDependency('a_copy')]);

      await user.click(await screen.findByRole('button', { name: 'duplicate a' }));

      expect(lastChange().map((dependency: ResourceDependency) => dependency.link_id)).toEqual([
        'a',
        'a_copy2',
        'b',
        'a_copy',
      ]);
    });

    test('removes a dependency from the draft', async () => {
      renderTab([makeDependency('a'), makeDependency('b')]);

      await user.click(await screen.findByRole('button', { name: 'remove a' }));

      expect(lastChange()).toEqual([makeDependency('b')]);
    });

    test('drops the property once the last dependency is removed', async () => {
      renderTab([makeDependency('a')]);

      await user.click(await screen.findByRole('button', { name: 'remove a' }));

      expect(onChangeApplication).toHaveBeenCalledWith(expect.objectContaining({ resource_dependencies: undefined }));
    });
  });

  describe('ResourceDependencies — delegated links', () => {
    const makeLink = (linkId: string) =>
      makeDependency(linkId, {
        target: { url: `models/platform/${linkId}` },
        delegate: true,
        required: undefined as unknown as boolean,
      });

    test('shows no buttons and Not approved when the saved declaration holds links only', async () => {
      renderTab([makeLink('l1')]);

      expect(await screen.findByText(ResourceDependenciesI18nKey.NotApproved)).toBeTruthy();
      expect(screen.queryByRole('button', { name: ButtonsI18nKey.Approve })).toBeNull();
      expect(screen.queryByRole('button', { name: ResourceDependenciesI18nKey.Revoke })).toBeNull();
    });

    test('lists requests only', async () => {
      renderTab([makeDependency('r1'), makeLink('l1')]);

      await screen.findByText(ResourceDependenciesI18nKey.NotApproved);
      expect(screen.getByText('r1')).toBeTruthy();
      expect(screen.queryByText('l1')).toBeNull();
    });

    test('a link added to the draft does not dirty the consent block', async () => {
      vi.mocked(getAdminConsentStatus).mockResolvedValue(ok({ consented: false }));
      renderTab([makeDependency('r1')], { selected: [makeDependency('r1'), makeLink('l1')] });

      expect(await screen.findByRole('button', { name: ButtonsI18nKey.Approve })).not.toBeDisabled();
      expect(screen.queryByText(ResourceDependenciesI18nKey.SavedDefinitionNote)).toBeNull();
    });

    test('a request changed in the draft still dirties the consent block', async () => {
      renderTab([makeDependency('r1'), makeLink('l1')], { selected: [makeDependency('r2'), makeLink('l1')] });

      expect(await screen.findByRole('button', { name: ButtonsI18nKey.Approve })).toBeDisabled();
      expect(screen.getByText(ResourceDependenciesI18nKey.SavedDefinitionNote)).toBeTruthy();
    });

    test('removing a request keeps the links and the order within each kind', async () => {
      renderTab([makeDependency('r1'), makeLink('l1'), makeDependency('r2')]);
      await screen.findByText(ResourceDependenciesI18nKey.NotApproved);

      await user.click(screen.getByRole('button', { name: 'remove r1' }));

      expect(lastChange()?.map((entry: ResourceDependency) => entry.link_id)).toEqual(['r2', 'l1']);
    });

    test('a duplicated request gets a link ID free across links too', async () => {
      renderTab([makeDependency('r1'), makeLink('r1_copy')]);
      await screen.findByText(ResourceDependenciesI18nKey.NotApproved);

      await user.click(screen.getByRole('button', { name: 'duplicate r1' }));

      const ids = lastChange()?.map((entry: ResourceDependency) => entry.link_id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toHaveLength(3);
    });
  });

  describe('ResourceDependencies — Requests / Delegated links switcher', () => {
    const makeLink = (linkId: string) =>
      makeDependency(linkId, { target: { url: `models/platform/${linkId}` }, delegate: true });
    const switcher = () => screen.getByRole('radiogroup', { name: ResourceDependenciesI18nKey.Switcher });

    test('shows no switcher and no links section for a public application', async () => {
      renderTab([makeDependency('r1')]);

      await screen.findByText(ResourceDependenciesI18nKey.NotApproved);
      expect(screen.queryByRole('radiogroup')).toBeNull();
      expect(screen.queryByText(/links section/)).toBeNull();
    });

    test('opens a platform application on Requests, with consent and the requests grid', async () => {
      renderTab([makeDependency('r1'), makeLink('l1')], { isLinksEnabled: true });

      expect(await screen.findByText(ResourceDependenciesI18nKey.NotApproved)).toBeTruthy();
      expect(switcher()).toBeTruthy();
      expect(screen.getByRole('radio', { name: ResourceDependenciesI18nKey.Requests })).toBeChecked();
      expect(screen.queryByText(/links section/)).toBeNull();
    });

    test('shows the links section and hides consent under Delegated links', async () => {
      renderTab([makeDependency('r1'), makeLink('l1')], { isLinksEnabled: true });
      await screen.findByText(ResourceDependenciesI18nKey.NotApproved);

      await user.click(screen.getByRole('radio', { name: ResourceDependenciesI18nKey.DelegatedLinks }));

      expect(screen.getByText('links section 2')).toBeTruthy();
      expect(screen.queryByText(ResourceDependenciesI18nKey.AdminConsent)).toBeNull();
      expect(screen.queryByRole('button', { name: 'add' })).toBeNull();
    });

    test('writes a link change into the same declaration', async () => {
      renderTab([makeDependency('r1'), makeLink('l1')], { isLinksEnabled: true });
      await screen.findByText(ResourceDependenciesI18nKey.NotApproved);
      await user.click(screen.getByRole('radio', { name: ResourceDependenciesI18nKey.DelegatedLinks }));

      await user.click(screen.getByRole('button', { name: 'add link' }));

      expect(lastChange()?.map((entry: ResourceDependency) => entry.link_id)).toEqual(['r1', 'l1', 'added-link']);
    });
  });
});

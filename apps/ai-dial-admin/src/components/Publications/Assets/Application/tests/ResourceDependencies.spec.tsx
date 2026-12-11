import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  getAdminConsentStatus,
  grantAdminConsent,
  withdrawAdminConsent,
} from '@/src/app/[lang]/assets-applications/actions';
import { ButtonsI18nKey, ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { ApplicationPublication } from '@/src/models/dial/publications';
import { AdminConsentStatus, ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import ApplicationResourceDependencies from '../ResourceDependencies';

vi.mock('@/src/app/[lang]/assets-applications/actions', () => ({
  getAdminConsentStatus: vi.fn(),
  grantAdminConsent: vi.fn(),
  withdrawAdminConsent: vi.fn(),
}));

vi.mock('@/src/components/Assets/Entities/Apps/ResourceDependencies/DependenciesGrid', () => ({
  default: ({ dependencies, isReadOnly }: { dependencies: ResourceDependency[]; isReadOnly?: boolean }) => (
    <div>
      <span>{isReadOnly ? 'grid-read-only' : 'grid-editable'}</span>
      {dependencies.map((dependency) => (
        <span key={dependency.link_id}>{`row ${dependency.target.url}`}</span>
      ))}
    </div>
  ),
}));

const REVIEW_PATH = 'review-bucket/My app__1.0';

const STAR: ResourceDependency = {
  kind: 'dial.resourceLink',
  link_id: 'all',
  target: { url: '*' },
  access: [ResourceAccess.Read, ResourceAccess.Write],
  required: false,
};

const FOLDER: ResourceDependency = {
  kind: 'dial.resourceLink',
  link_id: 'docs',
  target: { url: 'files/public/docs/' },
  access: [ResourceAccess.Read],
  required: true,
};

const makePublication = (
  dependencies: ResourceDependency[] | undefined,
  assetPath: string | undefined = REVIEW_PATH,
): ApplicationPublication =>
  ({
    applicationResources: [{ assetPath, applicationResource: { resource_dependencies: dependencies } }],
  }) as unknown as ApplicationPublication;

const ok = (response: AdminConsentStatus) => ({ success: true, response });

describe('ApplicationResourceDependencies (publication)', () => {
  const user = userEvent.setup();
  const { showNotification } = useNotification();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAdminConsentStatus).mockResolvedValue(ok({ consented: false }));
    vi.mocked(grantAdminConsent).mockResolvedValue({ success: true });
    vi.mocked(withdrawAdminConsent).mockResolvedValue({ success: true });
  });

  const renderTab = (publication: ApplicationPublication) =>
    render(<ApplicationResourceDependencies publication={publication} />);

  test('shows the declaration read-only above which the consent of the review copy is read', async () => {
    renderTab(makePublication([STAR, FOLDER]));

    expect(await screen.findByText(ResourceDependenciesI18nKey.NotApproved)).toBeTruthy();
    expect(getAdminConsentStatus).toHaveBeenCalledWith(REVIEW_PATH);
    expect(screen.getByText('grid-read-only')).toBeTruthy();
    expect(screen.getByText('row *')).toBeTruthy();
    expect(screen.getByText('row files/public/docs/')).toBeTruthy();
  });

  test('approving sends the reviewed list for the review copy and re-reads the status', async () => {
    vi.mocked(getAdminConsentStatus)
      .mockResolvedValueOnce(ok({ consented: false }))
      .mockResolvedValueOnce(ok({ consented: true, grantedBy: 'admin', grantedResources: [] }));
    renderTab(makePublication([STAR]));

    await user.click(await screen.findByRole('button', { name: ButtonsI18nKey.Approve }));
    expect(screen.getByText(ResourceDependenciesI18nKey.StarApproveWarning)).toBeTruthy();
    await user.click(screen.getAllByRole('button', { name: ButtonsI18nKey.Approve }).at(-1) as HTMLElement);

    expect(await screen.findByText(ResourceDependenciesI18nKey.Approved)).toBeTruthy();
    expect(grantAdminConsent).toHaveBeenCalledWith(REVIEW_PATH, [
      { path: '*', access: [ResourceAccess.Read, ResourceAccess.Write] },
    ]);
    expect(getAdminConsentStatus).toHaveBeenCalledTimes(2);
  });

  test('revoking withdraws the approval of the review copy', async () => {
    vi.mocked(getAdminConsentStatus)
      .mockResolvedValueOnce(ok({ consented: true, grantedResources: [] }))
      .mockResolvedValueOnce(ok({ consented: false }));
    renderTab(makePublication([FOLDER]));

    await user.click(await screen.findByRole('button', { name: ResourceDependenciesI18nKey.Revoke }));
    await user.click(screen.getAllByRole('button', { name: ResourceDependenciesI18nKey.Revoke }).at(-1) as HTMLElement);

    expect(await screen.findByRole('button', { name: ButtonsI18nKey.Approve })).toBeTruthy();
    expect(withdrawAdminConsent).toHaveBeenCalledWith(REVIEW_PATH);
  });

  test('reports Core’s message when the list changed since it was read, and re-reads the status', async () => {
    vi.mocked(grantAdminConsent).mockResolvedValue({
      success: false,
      status: 409,
      errorHeader: 'Conflict',
      errorMessage: 'The declaration changed since it was reviewed',
    });
    renderTab(makePublication([FOLDER]));

    await user.click(await screen.findByRole('button', { name: ButtonsI18nKey.Approve }));
    await user.click(screen.getAllByRole('button', { name: ButtonsI18nKey.Approve }).at(-1) as HTMLElement);

    await vi.waitFor(() =>
      expect(showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'The declaration changed since it was reviewed' }),
      ),
    );
    await vi.waitFor(() => expect(getAdminConsentStatus).toHaveBeenCalledTimes(2));
  });

  test('addresses whichever copy the view shows, such as the published application', async () => {
    renderTab(makePublication([FOLDER], 'public/team/My app__1.0'));

    await screen.findByText(ResourceDependenciesI18nKey.NotApproved);

    expect(getAdminConsentStatus).toHaveBeenCalledWith('public/team/My app__1.0');
  });

  test('shows the no-data state when Core refuses to read the consent', async () => {
    vi.mocked(getAdminConsentStatus).mockResolvedValue({ success: false, status: 403 });

    renderTab(makePublication([FOLDER]));

    expect(await screen.findByText(ResourceDependenciesI18nKey.ConsentUnavailable)).toBeTruthy();
    expect(screen.queryByText('grid-read-only')).toBeNull();
  });

  test('shows the no-data state without calling Core when no application path is known', () => {
    renderTab(makePublication([FOLDER], ''));

    expect(screen.getByText(ResourceDependenciesI18nKey.ConsentUnavailable)).toBeTruthy();
    expect(getAdminConsentStatus).not.toHaveBeenCalled();
  });

  test('an application without a declaration offers no consent button', async () => {
    renderTab(makePublication(undefined));

    expect(await screen.findByText(ResourceDependenciesI18nKey.NotApproved)).toBeTruthy();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Approve })).toBeNull();
  });
});

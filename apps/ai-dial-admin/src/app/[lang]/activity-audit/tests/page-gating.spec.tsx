import { redirect } from 'next/navigation';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import ListPage from '@/src/app/[lang]/activity-audit/page';
import DetailPage from '@/src/app/[lang]/activity-audit/[id]/page';
import { SYSTEM_ROLLBACK_ID } from '@/src/components/ActivityAudit/Rollback/constants';
import { ApplicationRoute } from '@/src/types/routes';
import { getActivityAuditDetailData } from '@/src/utils/audit/get-activity-audit-detail-data';

vi.mock('@/src/utils/auth/auth-request', () => ({ getUserToken: vi.fn().mockResolvedValue('token') }));
vi.mock('@/src/components/ActivityAudit/List/List', () => ({ default: () => null }));
vi.mock('@/src/components/ActivityAudit/View/AuditView', () => ({ default: () => null }));
vi.mock('@/src/components/ActivityAudit/Rollback/SystemRollback', () => ({ default: () => null }));
vi.mock('@/src/utils/audit/get-activity-audit-detail-data', () => ({ getActivityAuditDetailData: vi.fn() }));

const openDetail = (id: string) => DetailPage({ params: Promise.resolve({ id }) });

describe('activity audit pages without the admin API', () => {
  beforeEach(() => {
    vi.stubEnv('DIAL_ADMIN_API_URL', '');
    vi.stubEnv('DEPLOYMENTS_ENABLED', 'true');
    vi.stubEnv('ANALYTICS_ENABLED', 'false');
    vi.mocked(getActivityAuditDetailData).mockResolvedValue({
      activity: { activityId: 'activity-1' },
      activityRevision: null,
      previousRevision: null,
      entity: undefined,
    } as never);
  });

  test('redirects the list home even while deployments are enabled', async () => {
    await expect(ListPage()).rejects.toThrow();
    expect(redirect).toHaveBeenCalledWith(ApplicationRoute.Home);
  });

  test('renders an activity while deployments are enabled', async () => {
    await expect(openDetail('activity-1')).resolves.toBeTruthy();
  });

  test('renders an activity while only analytics is enabled', async () => {
    vi.stubEnv('DEPLOYMENTS_ENABLED', 'false');
    vi.stubEnv('ANALYTICS_ENABLED', 'true');

    await expect(openDetail('activity-1')).resolves.toBeTruthy();
  });

  test('redirects an activity home when no backend can serve it', async () => {
    vi.stubEnv('DEPLOYMENTS_ENABLED', 'false');

    await expect(openDetail('activity-1')).rejects.toThrow();
    expect(redirect).toHaveBeenCalledWith(ApplicationRoute.Home);
  });

  test('redirects the system rollback home', async () => {
    await expect(openDetail(SYSTEM_ROLLBACK_ID)).rejects.toThrow();
    expect(redirect).toHaveBeenCalledWith(ApplicationRoute.Home);
  });
});

import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getDashboard } from '@/src/app/[lang]/dashboards/custom-actions';
import Page from '@/src/app/[lang]/dashboards/build/page';
import BoardBuilderView from '@/src/components/Analytics/BoardBuilder/BoardBuilderView';
import Page403 from '@/src/components/Page403/Page403';
import { DashboardVisibility } from '@/src/models/analytics/dashboard';
import { isAnalyticsForbidden } from '@/src/server/analytics/analytics-access';
import { getIsBoardBuilderEnabled } from '@/src/utils/env/get-board-builder-toggle';

vi.mock('@/src/app/[lang]/dashboards/custom-actions');
vi.mock('@/src/components/Analytics/BoardBuilder/BoardBuilderView', () => ({ default: vi.fn() }));
vi.mock('@/src/components/Page403/Page403', () => ({ default: vi.fn() }));
vi.mock('@/src/server/analytics/analytics-access');
vi.mock('@/src/utils/env/get-board-builder-toggle');

const STORED = {
  id: 'd1',
  name: 'Costs',
  visibility: DashboardVisibility.Private,
  widgets: [],
  generation: 1,
  created_at: '',
  updated_at: '',
  permissions: { write: true, publish: true },
};

const renderPage = async (query: Record<string, string> = {}) =>
  (await Page({ searchParams: Promise.resolve(query) })) as { type: unknown; props: Record<string, unknown> };

describe('board builder page', () => {
  beforeEach(() => {
    vi.mocked(getIsBoardBuilderEnabled).mockReturnValue(true);
    vi.mocked(isAnalyticsForbidden).mockResolvedValue(false);
  });

  test('answers as not found when the builder is not configured', async () => {
    vi.mocked(getIsBoardBuilderEnabled).mockReturnValue(false);

    await expect(renderPage()).rejects.toThrow('NEXT_NOT_FOUND');
  });

  test('renders 403 when analytics is forbidden', async () => {
    vi.mocked(isAnalyticsForbidden).mockResolvedValue(true);

    expect((await renderPage()).type).toBe(Page403);
  });

  test('opens a new board without a source', async () => {
    const page = await renderPage();

    expect(page.type).toBe(BoardBuilderView);
    expect(page.props.stored).toBeUndefined();
  });

  test('opens the saved dashboard named by the source parameter', async () => {
    vi.mocked(getDashboard).mockResolvedValue({ success: true, response: STORED });

    const page = await renderPage({ from: 'd1' });

    expect(getDashboard).toHaveBeenCalledWith('d1');
    expect(page.props.stored).toEqual(STORED);
  });

  test('answers as not found for a source the caller may not write', async () => {
    vi.mocked(getDashboard).mockResolvedValue({
      success: true,
      response: { ...STORED, permissions: { write: false, publish: false } },
    });

    await expect(renderPage({ from: 'd1' })).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

import { notFound } from 'next/navigation';

import { getDashboard } from '@/src/app/[lang]/dashboards/custom-actions';
import BoardBuilderView from '@/src/components/Analytics/BoardBuilder/BoardBuilderView';
import Page403 from '@/src/components/Page403/Page403';
import { BOARD_BUILDER_SOURCE_PARAM } from '@/src/constants/analytics/dashboards';
import { isAnalyticsForbidden } from '@/src/server/analytics/analytics-access';
import { getIsBoardBuilderEnabled } from '@/src/utils/env/get-board-builder-toggle';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function Page({ searchParams }: PageProps) {
  if (!getIsBoardBuilderEnabled()) {
    notFound();
  }
  if (await isAnalyticsForbidden()) {
    return <Page403 />;
  }

  const sourceId = (await searchParams)[BOARD_BUILDER_SOURCE_PARAM];
  if (typeof sourceId !== 'string') {
    return <BoardBuilderView />;
  }

  const source = await getDashboard(sourceId);
  if (!source.success || !source.response || !source.response.permissions.write) {
    notFound();
  }
  return <BoardBuilderView key={source.response.id} stored={source.response} />;
}

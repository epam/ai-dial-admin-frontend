import { getIsCustomDashboardsEnabled } from '@/src/utils/env/get-custom-dashboards-toggle';

export const getIsBoardBuilderEnabled = (): boolean =>
  getIsCustomDashboardsEnabled() && !!process.env.DIAL_BOARD_BUILDER_DEPLOYMENT;

import { isValueTruthy } from '@/src/utils/types';

/** Whether the deployment manager is enabled. The one reading of the flag, for the layout and the server alike. */
export const getIsDeploymentsEnabled = (): boolean => isValueTruthy(process.env.DEPLOYMENTS_ENABLED);

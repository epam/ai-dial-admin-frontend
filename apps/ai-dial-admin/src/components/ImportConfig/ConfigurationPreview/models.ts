import { ReactNode } from 'react';

import { CatalogAccessImportEntry, CatalogImportEntry } from '@/src/models/analytics/catalog-import';

/** A preview or result entry flattened for the grid; `entry` keeps the service's object for Compare. */
export interface AnalyticsImportRow {
  name: string;
  action: string;
  problems: string;
  canEnable?: string;
  differs?: string;
  changes?: string;
  kept?: string;
  status?: string;
  table?: string;
  role?: string;
  ineffectiveGrants?: string;
  isInvalid: boolean;
  entry: CatalogImportEntry | CatalogAccessImportEntry;
}

export interface AnalyticsImportEffectItem {
  pipeline: string;
  label: string;
}

export interface AnalyticsImportScrollableListProps {
  label: string;
  children: ReactNode;
}

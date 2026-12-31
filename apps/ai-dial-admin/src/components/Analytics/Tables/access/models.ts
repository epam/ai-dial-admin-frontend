import { FilterChipForm } from '@/src/components/Analytics/QueryBuilder/Chips/models';
import { QueryFilterNode } from '@/src/models/analytics/query';
import { TableColumnPolicy, TableGrantKey } from '@/src/models/analytics/table';
import { ConfigEntityOrigin } from '@/src/types/config-file-entity';

export enum PrivilegeMark {
  Granted = 'granted',
  Included = 'included',
  None = 'none',
}

export enum RowsCellKind {
  All = 'all',
  Condition = 'condition',
  Conditions = 'conditions',
  Custom = 'custom',
}

export interface RoleRow {
  role: string;
  marks: Record<TableGrantKey, PrivilegeMark>;
  isReader: boolean;
  filter?: QueryFilterNode;
  columns: TableColumnPolicy | null;
  warnings: string[];
}

// `name` is the bare provider role; `origin` is which of Core's populations supplied it after the merge.
export interface CatalogRole {
  name: string;
  origin: ConfigEntityOrigin;
}

export enum SchemaAccess {
  None = 'none',
  Get = 'get',
  Modify = 'modify',
}

export enum ColumnsAccess {
  All = 'all',
  NonSensitive = 'non_sensitive',
  Specific = 'specific',
}

export enum RowsAccess {
  All = 'all',
  Specific = 'specific',
}

export interface EntryDraft {
  schemaAccess: SchemaAccess;
  canRead: boolean;
  canWrite: boolean;
  columnsAccess: ColumnsAccess;
  columns: string[];
  rowsAccess: RowsAccess;
  filter: QueryFilterNode | null;
}

export interface EntryLocks {
  isSystem: boolean;
  isEveryone: boolean;
  isEnrichment: boolean;
}

export enum AccessChangeOutcome {
  Done = 'done',
  Conflict = 'conflict',
  Failed = 'failed',
}

export enum AccessStatus {
  Loading = 'loading',
  Ready = 'ready',
  Forbidden = 'forbidden',
  Failed = 'failed',
}

export enum RowAccessView {
  Builder = 'builder',
  Json = 'json',
}

export interface RolePanelTarget {
  id: number;
  role: string | null;
}

export enum OperandType {
  Value = 'value',
  CallerValue = 'caller-value',
}

export interface RowConditionValues extends FilterChipForm {
  operandType: OperandType;
  callerValue: string;
}

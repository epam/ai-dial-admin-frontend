import { SpendingLimitMode } from '@/src/models/system-properties';
import { DialPolicy, DialPolicyAssignment } from '@/src/models/dial/policy';
import { SubjectRule } from '@/src/models/dial/subject';

export enum GrantKind {
  People = 'people',
  Group = 'group',
  Key = 'key',
  Shared = 'shared',
}

export enum HolderCount {
  Exact = 'exact',
  Active = 'active',
  Unknown = 'unknown',
}

export enum LimitMode {
  Off = 'off',
  Shadow = 'shadow',
  Enforce = 'enforce',
}

export enum RiskLevel {
  Out = 'out',
  Ahead = 'ahead',
  Room = 'room',
}

export interface CatalogPolicy extends Omit<DialPolicy, 'kind'> {
  path: string;
  issuedMs?: number | null;
  kind?: string;
  displayName?: string;
}

export interface CatalogAssignment extends DialPolicyAssignment {
  path: string;
  issuedMs?: number | null;
  displayName?: string;
}

export interface KeyBinding {
  name: string;
  policy: string;
  costObject: string;
  issuedMs?: number | null;
}

export interface PackageCatalog {
  policies: CatalogPolicy[];
  assignments: CatalogAssignment[];
  keys: KeyBinding[];
}

export interface BudgetGrant {
  /** `<costObject>/<id>`, the id the usage log names the paying budget by. */
  instance: string;
  name: string;
  policy: string;
  costObject: string;
  packageLabel: string;
  kind: GrantKind;
  monthAmount: number | null;
  slicesPerHolder: number | null;
  isPerHolder: boolean;
  subject: SubjectRule[];
  listedHolders: number | null;
  issuedMs: number | null;
}

export interface Population {
  costObject: string;
  who: string;
  roles: string[];
}

export interface HolderSpend {
  costObject: string;
  instance: string;
  who: string;
  spend: number;
  firstMs: number;
}

export interface HolderName {
  who: string;
  name: string;
}

export interface RefusalUse {
  costObject: string;
  isKey: boolean;
  who: string;
  keyProject: string;
  mode: string;
  count: number;
}

export interface HolderPoint {
  id: string;
  name: string;
  grantName: string;
  packageLabel: string;
  limit: number;
  spent: number;
  forecast: number | null;
  startDay: number;
  runOutDay: number | null;
  usedShare: number;
  forecastShare: number | null;
  pickedShare: number | null;
  risk: RiskLevel;
}

export enum LimitUseBand {
  Under25 = 'under25',
  Under50 = 'under50',
  Under75 = 'under75',
  Under100 = 'under100',
  Over100 = 'over100',
}

export interface LimitUseBucket {
  band: LimitUseBand;
  count: number;
}

export interface PlacedPoint {
  point: HolderPoint;
  day: number;
  level: number;
}

export interface InstanceUse {
  costObject: string;
  instance: string;
  users: number;
  spend: number;
}

export interface DailyInstanceSpend {
  dayMs: number;
  costObject: string;
  instance: string;
  spend: number;
}

export interface HarnessSpend {
  harness: string;
  costObject: string;
  instance: string;
  spend: number;
}

export interface HolderResolution {
  holders: number | null;
  holderCount: HolderCount;
}

export interface GrantRow {
  id: string;
  grant: BudgetGrant;
  holders: number | null;
  holderCount: HolderCount;
  users: number;
  allocated: number | null;
  spent: number;
  forecast: number | null;
}

export enum PackagesFilterField {
  CostObject = 'costObject',
  Budget = 'budget',
  Consumer = 'consumer',
  Harness = 'harness',
  Model = 'model',
}

export enum ConsumerKind {
  People = 'people',
  Apps = 'apps',
}

export interface SqlFilters {
  harness: string[];
  model: string[];
  consumer: string[];
}

export type PackagesFilters = Record<PackagesFilterField, string[]>;

export interface PackagesFilterDraft {
  field: PackagesFilterField;
  values: string[];
}

export interface PackagesRaw {
  month: BudgetMonth;
  catalog: PackageCatalog | null;
  daily: DailyInstanceSpend[] | null;
  uses: InstanceUse[] | null;
  harnesses: HarnessSpend[] | null;
  holderSpends: HolderSpend[] | null;
  pickedHolderSpends: HolderSpend[] | null;
  names: HolderName[] | null;
  population: Population[] | null;
  refusals: RefusalUse[] | null;
  limitMode: SpendingLimitMode | null;
  models: string[] | null;
}

export type PackagesParts = Omit<PackagesRaw, 'month'>;

export interface PartsLoading {
  isSpendLoading: boolean;
  isAllocationLoading: boolean;
  isRefusalLoading: boolean;
  isRiskLoading: boolean;
}

export interface SpendPart {
  cumulative: number[];
  forecast: number | null;
  spent: number;
  dailySpend: number[];
}

export interface AllocationPart {
  grants: GrantRow[];
  allocated: number;
  activeAllocated: number;
  hasUnknownAllocation: boolean;
}

export interface RefusalPart {
  refusals: number;
  trialRefusals: number;
  refusedPeople: number;
  refusedApps: number;
  refusedCostObjects: number;
}

export interface RiskPart {
  points: HolderPoint[];
  limitUse: LimitUseBucket[];
}

export interface PackagesView {
  month: BudgetMonth;
  todayDay: number | null;
  limitMode: SpendingLimitMode | null;
  spend: SpendPart | null;
  allocation: AllocationPart | null;
  refusal: RefusalPart | null;
  risk: RiskPart | null;
}

export interface FilterOption {
  value: string;
  label: string;
}

export type FilterOptions = Record<PackagesFilterField, FilterOption[]>;

export interface KeyBudgetBinding {
  policy?: string;
  costObject?: string;
}

export interface BoundKey {
  budget?: KeyBudgetBinding;
}

export interface BudgetMonth {
  startMs: number;
  endMs: number;
  daysInMonth: number;
  elapsedDays: number;
  isCurrent: boolean;
  dayStarts: number[];
  timezone: string;
  dayShiftMinutes: number;
}

export interface DailySpend {
  dayMs: number;
  spend: number;
  requests: number;
}

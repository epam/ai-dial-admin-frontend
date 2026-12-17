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

export interface YearInstanceSpend {
  monthIndex: number;
  costObject: string;
  instance: string;
  spend: number;
  firstMs: number;
}

export interface PeriodSpend {
  costObject: string;
  instance: string;
  total: number;
  toDate: number;
}

export interface Period {
  startMs: number;
  cutMs: number;
  endMs: number;
}

export interface PreviousPeriods {
  month: Period;
  year: Period;
}

export interface HolderPoint {
  id: string;
  limit: number;
  spent: number;
  forecast: number | null;
  startDay: number;
  runOutDay: number | null;
  usedShare: number;
  forecastShare: number | null;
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

export interface LimitHit {
  costObject: string;
  who: string;
  firstMs: number;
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
  group: string;
  spend: number;
}

export type QuerySplit = Exclude<SpendSplit, SpendSplit.Cost>;

export type DailySpendCache = Partial<Record<QuerySplit, DailyInstanceSpend[]>>;

export interface SpendGroup {
  id: string;
  cumulative: number[];
  daily: number[];
}

export interface SpendGroupSeries extends SpendGroup {
  label: string;
  color: string;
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
}

export enum SpendSplit {
  Cost = 'cost',
  Kind = 'kind',
  Harness = 'harness',
  Model = 'model',
}

export enum Harness {
  Chat = 'chat',
  ClaudeCode = 'claudecode',
  ClaudeDesktop = 'claudedesktop',
  Codex = 'codex',
  OpenCode = 'opencode',
  DialCli = 'dialcli',
  OtherApp = 'other_app',
  OtherTool = 'other_tool',
}

export enum ConsumerKind {
  People = 'people',
  Apps = 'apps',
}

export type PackagesFilters = Record<PackagesFilterField, string[]>;

export interface PackagesFilterDraft {
  field: PackagesFilterField;
  values: string[];
}

export interface PackagesRaw {
  month: BudgetMonth;
  year: BudgetYear;
  catalog: PackageCatalog | null;
  daily: DailySpendCache | null;
  uses: InstanceUse[] | null;
  holderSpends: HolderSpend[] | null;
  population: Population[] | null;
  yearSpend: YearInstanceSpend[] | null;
  previousMonth: PeriodSpend[] | null;
  previousYear: PeriodSpend[] | null;
  limitHits: LimitHit[] | null;
}

export type PackagesParts = Omit<PackagesRaw, 'month' | 'year'>;

export interface PartsLoading {
  isSpendLoading: boolean;
  isYearLoading: boolean;
  isHitsLoading: boolean;
  isRiskLoading: boolean;
}

export interface SpendPart {
  cumulative: number[];
  forecast: number | null;
  spent: number;
  dailySpend: number[];
  groups: Partial<Record<SpendSplit, SpendGroup[]>>;
}

export interface AllocationPart {
  grants: GrantRow[];
  allocated: number;
}

export interface YearPart {
  spent: number;
  forecast: number | null;
  monthlySpend: number[];
  cumulative: number[];
}

export interface PreviousPart {
  toDate: number;
  total: number;
}

export interface RiskPart {
  points: HolderPoint[];
  limitUse: LimitUseBucket[];
}

export interface PackagesView {
  month: BudgetMonth;
  todayDay: number | null;
  year: BudgetYear;
  spend: SpendPart | null;
  yearSpend: YearPart | null;
  previousMonth: PreviousPart | null;
  previousYear: PreviousPart | null;
  hits: number[] | null;
  allocation: AllocationPart | null;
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

export interface BudgetYear {
  label: string;
  startMs: number;
  endMs: number;
  isCurrent: boolean;
  elapsedMonths: number;
  dayShiftMinutes: number;
}

export interface DailySpend {
  dayMs: number;
  spend: number;
  requests: number;
}

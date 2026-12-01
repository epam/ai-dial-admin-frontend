/** APScheduler cron fields, camelCase as the evaluation API exposes them. Unset fields mean "every value". */
export interface ScheduleCron {
  year?: string;
  month?: string;
  day?: string;
  week?: string;
  dayOfWeek?: string;
  hour?: string;
  minute?: string;
  second?: string;
}

export interface ScheduleRunConfig {
  numberOfRuns: number;
  testRunName?: string;
  execution?: { concurrencyLevel?: number };
}

/**
 * A schedule as the suite's list returns it; the backend omits null fields. The list carries no `runConfig` — the
 * scheduler's list rows have none — so read it from `TestSuiteScheduleDetail`.
 */
export interface TestSuiteSchedule {
  id: string;
  name: string;
  description?: string;
  testSuiteId: string;
  cron: ScheduleCron;
  timezone: string;
  /** True for both a paused schedule and one whose trigger has ended; the API does not tell them apart. */
  paused: boolean;
  /** Epoch milliseconds; absent while `paused`. */
  nextRunTime?: number;
  createdBy?: string;
  createdAt?: number;
  updatedAt?: number;
}

/** The single-schedule read, and the create and edit responses: the only ones that carry the run configuration. */
export interface TestSuiteScheduleDetail extends TestSuiteSchedule {
  runConfig: ScheduleRunConfig;
}

/** Scheduler-side fire status; it only says whether the call that starts the run was accepted. */
export enum ScheduleRunStatus {
  Success = 'success',
  Error = 'error',
  InProgress = 'in_progress',
  Missed = 'missed',
}

/** One fire in a schedule's history (`ScheduleRun`); the backend omits null fields. */
export interface ScheduleRun {
  id: string;
  status: ScheduleRunStatus;
  /** Epoch milliseconds. */
  startTime: number;
  /** Epoch milliseconds; absent while the fire is in progress. */
  endTime?: number;
  /** Only present for a `success` fire whose recorded response could be read. */
  testSuiteRunId?: string;
  /** Live status of that run; absent when the run was deleted. */
  testSuiteRunStatus?: string;
}

/** `TestSuiteScheduleRequestDto`, the body of create and of the full-replacement edit. */
export interface TestSuiteScheduleRequest {
  name: string;
  description?: string;
  cron: ScheduleCron;
  timezone: string;
  runConfig: ScheduleRunConfig;
}

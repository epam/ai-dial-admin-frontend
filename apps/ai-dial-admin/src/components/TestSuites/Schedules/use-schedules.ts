'use client';

import { useCallback, useEffect, useState } from 'react';

import {
  createTestSuiteSchedule,
  getSchedule,
  getTestSuiteSchedules,
  pauseSchedule,
  removeSchedule,
  resumeSchedule,
  updateSchedule,
} from '@/src/app/[lang]/test-suites/actions';
import { SCHEDULES_PAGE_SIZE } from '@/src/components/TestSuites/Schedules/constants';
import { SchedulesI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { TestSuiteSchedule, TestSuiteScheduleDetail, TestSuiteScheduleRequest } from '@/src/models/evaluation/schedule';
import { EvaluationPageData } from '@/src/models/request';
import { ServerActionResponse } from '@/src/models/server-action';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';

const HTTP_NOT_FOUND = 404;

interface Result {
  schedules: TestSuiteSchedule[];
  isLoading: boolean;
  /** Reads the full schedule for editing; resolves undefined after reporting a failure. */
  onLoadDetail: (scheduleId: string) => Promise<TestSuiteScheduleDetail | undefined>;
  onCreate: (body: TestSuiteScheduleRequest) => Promise<boolean>;
  onUpdate: (scheduleId: string, body: TestSuiteScheduleRequest) => Promise<boolean>;
  onPause: (schedule?: TestSuiteSchedule) => Promise<void>;
  onResume: (schedule?: TestSuiteSchedule) => Promise<void>;
  onRemove: (scheduleId: string) => Promise<void>;
}

/** Loads a suite's schedules and runs every mutation, reporting each outcome as a notification. */
export const useSchedules = (testSuiteId: string): Result => {
  const t = useI18n();
  const { showNotification } = useNotification();

  const [schedules, setSchedules] = useState<TestSuiteSchedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const showFailure = useCallback(
    (res: ServerActionResponse) => {
      showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
    },
    [showNotification],
  );

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const res: ServerActionResponse<EvaluationPageData<TestSuiteSchedule>> = await getTestSuiteSchedules(
        testSuiteId,
        0,
        SCHEDULES_PAGE_SIZE,
      );
      if (res.success) {
        setSchedules(res.response?.content ?? []);
      } else {
        setSchedules([]);
        showNotification(
          getErrorNotification(res.errorHeader ?? t(SchedulesI18nKey.LoadFailed), res.errorMessage, res.requestId),
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [testSuiteId, showNotification, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const onCreate = useCallback(
    async (body: TestSuiteScheduleRequest) => {
      const res = await createTestSuiteSchedule(testSuiteId, body);
      if (!res.success) {
        showFailure(res);
        return false;
      }
      showNotification(
        getSuccessNotification(t(SchedulesI18nKey.CreateSuccess), t(SchedulesI18nKey.CreateSuccessDescription)),
      );
      await load();
      return true;
    },
    [testSuiteId, load, showFailure, showNotification, t],
  );

  const onUpdate = useCallback(
    async (scheduleId: string, body: TestSuiteScheduleRequest) => {
      const res = await updateSchedule(scheduleId, body);
      if (!res.success) {
        showFailure(res);
        return false;
      }
      showNotification(
        getSuccessNotification(t(SchedulesI18nKey.UpdateSuccess), t(SchedulesI18nKey.UpdateSuccessDescription)),
      );
      await load();
      return true;
    },
    [load, showFailure, showNotification, t],
  );

  const replaceSchedule = useCallback((updated: TestSuiteSchedule) => {
    setSchedules((prev) => prev.map((schedule) => (schedule.id === updated.id ? updated : schedule)));
  }, []);

  const onPause = useCallback(
    async (schedule?: TestSuiteSchedule) => {
      if (!schedule) return;
      const res = await pauseSchedule(schedule.id);
      if (!res.success || !res.response) {
        showFailure(res);
        return;
      }
      replaceSchedule(res.response);
      showNotification(
        getSuccessNotification(t(SchedulesI18nKey.PauseSuccess), t(SchedulesI18nKey.PauseSuccessDescription)),
      );
    },
    [replaceSchedule, showFailure, showNotification, t],
  );

  const onResume = useCallback(
    async (schedule?: TestSuiteSchedule) => {
      if (!schedule) return;
      const res = await resumeSchedule(schedule.id);
      if (!res.success || !res.response) {
        showFailure(res);
        return;
      }
      replaceSchedule(res.response);
      showNotification(
        getSuccessNotification(t(SchedulesI18nKey.ResumeSuccess), t(SchedulesI18nKey.ResumeSuccessDescription)),
      );
    },
    [replaceSchedule, showFailure, showNotification, t],
  );

  const onRemove = useCallback(
    async (scheduleId: string) => {
      const res = await removeSchedule(scheduleId);
      if (!res.success) {
        showFailure(res);
        return;
      }
      showNotification(
        getSuccessNotification(t(SchedulesI18nKey.DeleteSuccess), t(SchedulesI18nKey.DeleteSuccessDescription)),
      );
      await load();
    },
    [load, showFailure, showNotification, t],
  );

  const onLoadDetail = useCallback(
    async (scheduleId: string): Promise<TestSuiteScheduleDetail | undefined> => {
      const res = await getSchedule(scheduleId);
      if (res.success && res.response) {
        return res.response;
      }
      if (res.status === HTTP_NOT_FOUND) {
        // Deleted elsewhere: the card on screen is stale, so say so and drop it.
        showNotification(
          getErrorNotification(t(SchedulesI18nKey.NotFound), t(SchedulesI18nKey.NotFoundDescription), res.requestId),
        );
        await load();
        return undefined;
      }
      showNotification(
        getErrorNotification(res.errorHeader ?? t(SchedulesI18nKey.DetailLoadFailed), res.errorMessage, res.requestId),
      );
      return undefined;
    },
    [load, showNotification, t],
  );

  return { schedules, isLoading, onLoadDetail, onCreate, onUpdate, onPause, onResume, onRemove };
};

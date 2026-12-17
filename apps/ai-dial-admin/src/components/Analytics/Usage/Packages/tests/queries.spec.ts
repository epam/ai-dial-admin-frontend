import { describe, expect, test } from 'vitest';

import { Harness, SpendSplit } from '@/src/components/Analytics/Usage/Packages/models';
import {
  buildDailyInstanceSql,
  buildLimitHitsSql,
  buildPeriodSql,
  buildYearInstanceSql,
} from '@/src/components/Analytics/Usage/Packages/queries';
import { NOVEMBER_START } from '@/src/components/Analytics/Usage/Packages/tests/fixtures';

const DECEMBER_START = Date.UTC(2026, 11, 1);

describe('packages queries', () => {
  test('bound the month and count only priced spend', () => {
    const sql = buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, 0, SpendSplit.Kind, 0);

    expect(sql).toContain("request_time >= TIMESTAMP '2026-11-01 00:00:00'");
    expect(sql).toContain("request_time < TIMESTAMP '2026-12-01 00:00:00'");
    expect(sql).toContain('deployment_price > 0');
    expect(sql).toContain('LIMIT 1000 OFFSET 0');
  });

  test('group the daily spend by the chosen split', () => {
    expect(buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, 0, SpendSplit.Kind, 1000)).toContain(
      '"usage_client_identity.auth_type" AS g',
    );
    expect(buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, 0, SpendSplit.Model, 0)).toContain('deployment AS g');
    const sql = buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, 0, SpendSplit.Harness, 0);

    expect(sql).toContain(`ELSE "usage_client_identity.client_type" END) AS g`);
    expect(sql).toContain('GROUP BY d, co, inst, g');
  });

  test("bucket days at Core's reset time", () => {
    expect(buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, -60, SpendSplit.Kind, 0)).toContain(
      "date_trunc('day', request_time - INTERVAL '60' MINUTE)",
    );
  });

  test('split unrecognized clients into apps on an API key and other tools', () => {
    const sql = buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, 0, SpendSplit.Harness, 0);

    expect(sql).toContain(
      `WHEN "usage_client_identity.client_type" = 'other' AND "usage_client_identity.auth_type" = 'api_key' THEN '${Harness.OtherApp}'`,
    );
    expect(sql).toContain(`WHEN "usage_client_identity.client_type" = 'other' THEN '${Harness.OtherTool}'`);
  });

  test('read the year spend by month with its first spend per package', () => {
    const sql = buildYearInstanceSql(NOVEMBER_START, DECEMBER_START, -60, 0);

    expect(sql).toContain("date_trunc('month', request_time - INTERVAL '60' MINUTE) AS m");
    expect(sql).toContain('min(request_time) AS first');
    expect(sql).toContain('GROUP BY m, co, inst');
  });

  test('sum a previous period in full and up to the cut', () => {
    const sql = buildPeriodSql(
      { startMs: Date.UTC(2026, 9, 1), cutMs: Date.UTC(2026, 9, 11), endMs: NOVEMBER_START },
      0,
    );

    expect(sql).toContain("request_time >= TIMESTAMP '2026-10-01 00:00:00'");
    expect(sql).toContain("CASE WHEN request_time < TIMESTAMP '2026-10-11 00:00:00' THEN deployment_price ELSE 0 END");
  });

  test('read the first limit hit of each consumer, an app by its project', () => {
    const sql = buildLimitHitsSql(NOVEMBER_START, DECEMBER_START, 0);

    expect(sql).toContain("budget_outcome = 'exhausted'");
    expect(sql).toContain('THEN project_id ELSE user_hash END) AS who');
    expect(sql).toContain('min(request_time) AS first');
    expect(sql).not.toContain('deployment_price > 0');
  });
});

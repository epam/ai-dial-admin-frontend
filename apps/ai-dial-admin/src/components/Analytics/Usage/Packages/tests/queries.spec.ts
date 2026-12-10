import { describe, expect, test } from 'vitest';

import { ConsumerKind, Harness, SqlFilters } from '@/src/components/Analytics/Usage/Packages/models';
import {
  buildDailyInstanceSql,
  buildHarnessSql,
  buildModelsSql,
  buildLimitHitsSql,
  buildPeriodSql,
  buildYearInstanceSql,
} from '@/src/components/Analytics/Usage/Packages/queries';
import { NOVEMBER_START } from '@/src/components/Analytics/Usage/Packages/tests/fixtures';

const DECEMBER_START = Date.UTC(2026, 11, 1);
const NO_FILTERS: SqlFilters = { harness: [], model: [] };

describe('packages queries', () => {
  test('bound the month and count only priced spend', () => {
    const sql = buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, 0, NO_FILTERS, 0);

    expect(sql).toContain("request_time >= TIMESTAMP '2026-11-01 00:00:00'");
    expect(sql).toContain("request_time < TIMESTAMP '2026-12-01 00:00:00'");
    expect(sql).toContain('deployment_price > 0');
    expect(sql).toContain('LIMIT 1000 OFFSET 0');
  });

  test('narrow spend to the picked harnesses and models', () => {
    const sql = buildDailyInstanceSql(
      NOVEMBER_START,
      DECEMBER_START,
      0,
      { harness: ['cli'], model: ["o'model"] },
      1000,
    );

    expect(sql).toContain(`ELSE "usage_client_identity.client_type" END) IN ('cli')`);
    expect(sql).toContain(`deployment IN ('o''model')`);
    expect(sql).toContain('OFFSET 1000');
    expect(sql).toContain('GROUP BY d, co, inst, a');
  });

  test('split a long value list into several IN lists', () => {
    const models = Array.from({ length: 25 }, (_, index) => `m${index}`);
    const sql = buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, 0, { ...NO_FILTERS, model: models }, 0);

    expect(sql.match(/deployment IN \(/g)).toHaveLength(2);
  });

  test("bucket days at Core's reset time", () => {
    expect(buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, -60, NO_FILTERS, 0)).toContain(
      "date_trunc('day', request_time - INTERVAL '60' MINUTE)",
    );
  });

  test('ignore a harness filter when listing harnesses', () => {
    expect(buildHarnessSql(NOVEMBER_START, DECEMBER_START, [], 0)).not.toContain('END) IN');
  });

  test('split unrecognized clients into apps on an API key and other tools', () => {
    const sql = buildHarnessSql(NOVEMBER_START, DECEMBER_START, [], 0);

    expect(sql).toContain(
      `WHEN "usage_client_identity.client_type" = 'other' AND "usage_client_identity.auth_type" = 'api_key' THEN '${Harness.OtherApp}'`,
    );
    expect(sql).toContain(`WHEN "usage_client_identity.client_type" = 'other' THEN '${Harness.OtherTool}'`);
  });

  test('read the year spend by month with its first spend per package', () => {
    const sql = buildYearInstanceSql(NOVEMBER_START, DECEMBER_START, -60, NO_FILTERS, 0);

    expect(sql).toContain("date_trunc('month', request_time - INTERVAL '60' MINUTE) AS m");
    expect(sql).toContain('min(request_time) AS first');
    expect(sql).toContain('GROUP BY m, co, inst');
  });

  test('sum a previous period in full and up to the cut', () => {
    const sql = buildPeriodSql(
      { startMs: Date.UTC(2026, 9, 1), cutMs: Date.UTC(2026, 9, 11), endMs: NOVEMBER_START },
      NO_FILTERS,
      0,
    );

    expect(sql).toContain("request_time >= TIMESTAMP '2026-10-01 00:00:00'");
    expect(sql).toContain("CASE WHEN request_time < TIMESTAMP '2026-10-11 00:00:00' THEN deployment_price ELSE 0 END");
  });

  test('read the first limit hit of each consumer, an app by its project', () => {
    const sql = buildLimitHitsSql(NOVEMBER_START, DECEMBER_START, NO_FILTERS, 0);

    expect(sql).toContain("budget_outcome = 'exhausted'");
    expect(sql).toContain('THEN project_id ELSE user_hash END) AS who');
    expect(sql).toContain('min(request_time) AS first');
    expect(sql).not.toContain('deployment_price > 0');
  });

  test('rank models by spend for the model filter', () => {
    expect(buildModelsSql(NOVEMBER_START, DECEMBER_START)).toContain('ORDER BY spend DESC');
  });
});

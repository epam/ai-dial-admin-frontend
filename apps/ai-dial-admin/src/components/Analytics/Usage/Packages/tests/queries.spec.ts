import { describe, expect, test } from 'vitest';

import { ConsumerKind, SqlFilters } from '@/src/components/Analytics/Usage/Packages/models';
import {
  buildDailyInstanceSql,
  buildHarnessSql,
  buildModelsSql,
  buildRefusalsSql,
} from '@/src/components/Analytics/Usage/Packages/queries';
import { NOVEMBER_START } from '@/src/components/Analytics/Usage/Packages/tests/fixtures';

const DECEMBER_START = Date.UTC(2026, 11, 1);
const NO_FILTERS: SqlFilters = { harness: [], model: [], consumer: [] };

describe('packages queries', () => {
  test('bound the month and count only priced spend', () => {
    const sql = buildDailyInstanceSql(NOVEMBER_START, DECEMBER_START, 0, NO_FILTERS, 0);

    expect(sql).toContain("request_time >= TIMESTAMP '2026-11-01 00:00:00'");
    expect(sql).toContain("request_time < TIMESTAMP '2026-12-01 00:00:00'");
    expect(sql).toContain('deployment_price > 0');
    expect(sql).toContain('LIMIT 1000 OFFSET 0');
  });

  test('narrow spend to the picked harnesses, models and consumer kinds', () => {
    const sql = buildDailyInstanceSql(
      NOVEMBER_START,
      DECEMBER_START,
      0,
      { harness: ['cli'], model: ["o'model"], consumer: [ConsumerKind.Apps] },
      1000,
    );

    expect(sql).toContain(`"usage_client_identity.client_type" IN ('cli')`);
    expect(sql).toContain(`deployment IN ('o''model')`);
    expect(sql).toContain(`"usage_client_identity.auth_type" IN ('api_key')`);
    expect(sql).toContain('OFFSET 1000');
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
    expect(buildHarnessSql(NOVEMBER_START, DECEMBER_START, [], 0)).not.toContain('client_type" IN');
  });

  test('count refusals from requests whose limit ran out, priced or not', () => {
    const sql = buildRefusalsSql(NOVEMBER_START, DECEMBER_START, NO_FILTERS, 0);

    expect(sql).toContain("budget_outcome = 'exhausted'");
    expect(sql).not.toContain('deployment_price > 0');
    expect(sql).toContain('project_id AS p');
  });

  test('rank models by spend for the model filter', () => {
    expect(buildModelsSql(NOVEMBER_START, DECEMBER_START)).toContain('ORDER BY spend DESC');
  });
});

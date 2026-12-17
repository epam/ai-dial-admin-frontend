## Context

See proposal.md — Why. The board reads two sources: the usage log in the Analytics service (spend, users,
roles, limit run-outs — through the same SQL path the usage dashboard uses) and Core (the package
catalog — policies, assignments and API-key bindings — and the system properties that carry the limit reset schedule). Every usage-log row names the cost object and the package instance that paid for it.

## Goals / Non-Goals

**Goals:** an organization-wide monthly picture built only from data that exists today; each widget useful as
soon as its own data is in.

**Non-Goals:** a per-person or per-cost-object view; a backend endpoint of its own for the board.

## Decisions

### A built-in board behind the dashboard switcher, addressed by a query parameter

The board is a second built-in option of the existing switcher, and the page picks it from a query parameter.
*Alternative:* a route of its own — rejected: it would need its own menu entry and access check, while the
switcher already holds every board of the page.

### The client joins Core's catalog with usage-log aggregates

Grants are built in the browser from the catalog: an assignment, a policy that names its own subject and cost
object, or an API-key binding each become one grant keyed by the instance id the usage log records. Spend is
aggregated by the Analytics service per day, per instance, per holder and per harness, and joined to the grants
by that id. *Alternative:* an Analytics pipeline that materializes the join — rejected for now: the catalog
lives in Core and changes without an event the pipeline could follow.

### Holders of a group package are estimated

Core does not keep who belongs to a role, so a group package counts the larger of the people seen this month
whose roles match its subject and the active users of the grant. A subject that matches on anything but roles
cannot be counted and leaves the grant to its active users. *Alternative:* counting only exactly known holders — rejected: group packages would add nothing.

### Pace starts at the issue day

A holder's run-out day and month-end share use the average pace from the later of the 1st and the day the grant
was created in Core, so a package issued mid-month is not read as slow. The creation time is the catalog entry's
creation time; if an edit resets it, pace restarts from the edit.

### The month follows Core's reset schedule

Core starts a limit month on the 1st at the deployment-wide reset time in its time zone. The page reads that
schedule on the server before rendering the board, and the board derives every day boundary of the month from it,
so a day of a clock change is 23 or 25 hours long, as in Core. The usage log can only be bucketed in UTC, so the
daily query shifts request times by the zone offset at the month start minus the reset time before truncating to
the day; a row is then assigned to a day by the middle of its bucket, which keeps a bucket in its day across a
clock change within the month. *Alternative:* bucketing by hour and summing on the client — rejected: thirty
times more rows for the same answer.

### Mispriced rows are left out of spend

Rows whose price is far above what their token count could cost are dropped from every spend aggregate, so one
mispriced deployment does not swamp the month.

### Parts load independently and keep their last value

The data hook splits the board into parts — catalog and population read once per month, uses, holder spend,
year spend, previous periods and run-outs read per month, and daily spend read per month and split. Each part
is read on its own, paged, and written as soon as it arrives; a set of pending parts drives a per-widget loading
flag. On a refresh or filter change the old part stays until its replacement arrives; a month change clears all
parts so figures of two months never mix. Widgets render a placeholder of their own height while their part is
still empty and are wrapped in a shimmer while it loads. *Alternative:* one loading state for the board —
rejected: the slowest read held every widget blank for seconds and filter changes looked like they did nothing.

### Harness and model split the spend instead of filtering it

The spend-by-day card takes a view — cost by default, or a split by people and apps, harness or model — from a switcher in its header, as the
Usage breakdown does; only the daily spend for that split is read, grouped by its column, and each split read is
kept for the month, so switching back is instant. Spend against allocation keeps people and apps: it answers
whether the money lasts, and six stacked areas would hide that line; the limit widgets count consumers, whom a
harness or model does not divide. Harness and model show the five largest by month
spend plus the rest. *Alternative:* harness and model filters, as at first — rejected: a filter cut the spend but
not the allocation, so the board hid the comparison it exists for; a split keeps the total and the allocation
whole and still shows each harness's or model's share.

### The year forecast follows the daily pace of the year

The year cards read spend per package from January 1 at Core's reset time, with the first spend of each package,
and carry the average daily spend on to the year end. The pace starts at the later of the year start and the first
spend, so a log that begins mid-year is not read as a slow year. *Alternatives:* the average month times the
remaining months, or the current month's pace times the remaining months — rejected in review for the simpler daily
pace.

### Cards compare with the same previous period

The spend so far is compared with the previous month or year cut at the same distance from its start, so ten days
of this month meet ten days of the last one; a forecast is compared with the whole previous period. One query per
previous period returns both sums, the cut one through a conditional sum. A previous period without spend gives no
change rather than a "new" mark, because the usage log can simply not reach back that far.

### When limits ran out counts facts, not people

The widget counts, per day, the consumers whose limit ran out, from the log rows marked as over the limit, each
consumer on their first such day. It names no one and forecasts nothing: an organization of tens of thousands of
people makes a per-person chart unreadable, and a forecast run-out is a guess the limit-use widget already covers.
A run-out row names neither the package nor the API key, so an app is counted by its key's project and the package
filter does not apply. *Alternative:* one dot per consumer on its forecast run-out day — rejected in review for
the reasons above. The KPI row holds spend and forecasts only.

### Shared code changes are additive

The KPI card width calculation moves out of `KpiRow` into `useKpiCardBasis` so the board's cards size the same
way; `KpiRow` keeps its behaviour. The shimmer is a theme utility, `shimmer-cards`, applied by a wrapper.

## Risks / Trade-offs

- [After a clock change within the month, daily buckets are off by the hour of the change] → a request in that
  hour after the reset time can land in the neighbouring day; month totals are unaffected.
- [Group sizes grow during the month] → stated in the hint of the spend-against-allocation widget.
- [Run-outs ignore the package filter] → stated in the widget's hint.

## Migration Plan

None: a new board behind the existing dashboards flags; removing the switcher option hides it.

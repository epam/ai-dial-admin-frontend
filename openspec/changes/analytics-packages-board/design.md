## Context

See proposal.md — Why. The board reads two sources: the usage log in the Analytics service (spend, users,
refusals, display names, roles — through the same SQL path the usage dashboard uses) and Core (the package
catalog — policies, assignments and API-key bindings — and the system properties that carry the spending-limit
mode). Every usage-log row names the cost object and the package instance that paid for it.

## Goals / Non-Goals

**Goals:** an organization-wide monthly picture built only from data that exists today; each widget useful as
soon as its own data is in.

**Non-Goals:** a per-person or per-project view; following Core's limit reset schedule; a backend endpoint of its
own for the board.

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
cannot be counted and leaves the grant to its active users. The KPI card states how much of the allocation rests
on such counts. *Alternative:* counting only exactly known holders — rejected: group packages would add nothing.

### Pace starts at the issue day

A holder's run-out day and month-end share use the average pace from the later of the 1st and the day the grant
was created in Core, so a package issued mid-month is not read as slow. The creation time is the catalog entry's
creation time; if an edit resets it, pace restarts from the edit.

### Mispriced rows are left out of spend

Rows whose price is far above what their token count could cost are dropped from every spend aggregate, so one
mispriced deployment does not swamp the month.

### Parts load independently and keep their last value

The data hook splits the board into parts — catalog, names, population and models shared by every filter, and
daily spend, uses, harnesses, holder spend and refusals that depend on the harness and model filters. Each part
is read on its own, paged, and written as soon as it arrives; a set of pending parts drives a per-widget loading
flag. On a refresh or filter change the old part stays until its replacement arrives; a month change clears all
parts so figures of two months never mix. Widgets render a placeholder of their own height while their part is
still empty and are wrapped in a shimmer while it loads. *Alternative:* one loading state for the board —
rejected: the slowest read held every widget blank for seconds and filter changes looked like they did nothing.

### The limit mode is read from Core, not inferred from the log

The refusal card's hint states the mode Core runs in now, read from system properties. *Alternative:* inferring
it from the log's per-row mode — rejected: the log only shows the mode of past rows, and the hint answers what
happens now.

### Shared code changes are additive

The KPI card width calculation moves out of `KpiRow` into `useKpiCardBasis` so the board's cards size the same
way; `KpiRow` keeps its behaviour. The shimmer is a theme utility, `shimmer-cards`, applied by a wrapper.

## Risks / Trade-offs

- [The month is the UTC calendar month, not Core's reset schedule] → figures near the month edge can disagree
  with Core by the offset; acceptable for an organization-wide view, noted as a non-goal.
- [Refused requests that Core never logs are not counted] → the refusal card counts only what the log marks as
  over the limit.
- [Group sizes grow during the month] → stated on the allocation card.
- [Many grants make the risk widget dense] → only consumers who run out or can run out are placed, stacked per day.

## Migration Plan

None: a new board behind the existing dashboards flags; removing the switcher option hides it.

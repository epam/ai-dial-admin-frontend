## ADDED Requirements

### Requirement: The Packages board is a built-in board of the Dashboards page

The dashboard switcher SHALL offer a Packages board beside the built-in usage dashboard and the custom
dashboards. Choosing it SHALL open the Dashboards page with the board named in the address, so the address alone
reopens it. An address naming an unknown board SHALL open the usage dashboard.

#### Scenario: Opening the board from the switcher

- **WHEN** the user picks Packages in the dashboard switcher
- **THEN** the Packages board is shown and the switcher names it as the current board

#### Scenario: Opening the board by link

- **WHEN** the user opens the Dashboards page with the Packages board in the address
- **THEN** the Packages board is shown without picking it in the switcher

#### Scenario: Unknown board in the address

- **WHEN** the address names a board that does not exist
- **THEN** the usage dashboard is shown

### Requirement: The board covers one limit month

The board SHALL show one month as Core's spending limits count it: from the 1st at Core's reset time in Core's
time zone to the same moment of the next month, the current month by default. Days on the board SHALL start at
that reset time too. When Core's schedule cannot be read, the board SHALL count the month from midnight UTC. The user SHALL be able to pick an
earlier month. For the current month the board SHALL forecast the month end from the average daily pace so far;
for a past month it SHALL show no forecast.

#### Scenario: Current month

- **WHEN** the board opens
- **THEN** it shows the current month and a forecast for the month end

#### Scenario: Core resets limits in another time zone

- **WHEN** Core resets limits at 03:00 in a time zone ahead of UTC
- **THEN** the month and each of its days start at 03:00 in that time zone, and spend just before that moment
  falls in the previous day

#### Scenario: Past month

- **WHEN** the user picks an earlier month
- **THEN** every widget shows that month and no forecast is shown

### Requirement: Allocation counts each package once per holder

Allocation SHALL be the monthly amount of a package times its holders. A package given to named people SHALL
count each named person; a package bound to an API key SHALL count one holder per key; a shared package SHALL
count one holder. A package given to a group SHALL count the larger of its known members and the people seen
using it this month, and the board SHALL say that this part grows during the month. A daily amount SHALL count as
that amount times the days of the month. A package without a monthly limit SHALL be left out of the total, and
the allocation card SHALL say that the total is without unlimited packages. Caps and expired assignments SHALL
not count.

#### Scenario: Group package

- **WHEN** a package is given to a role
- **THEN** its allocation is the monthly amount times the people with that role seen this month, and the
  allocation card states how much of the total rests on such counts

#### Scenario: Unlimited package

- **WHEN** a package has no monthly limit
- **THEN** it adds nothing to the allocation and the card says the total is without unlimited packages

### Requirement: KPI cards head the board

The board SHALL show four cards: spent so far, forecast for the month with its share of the allocation,
allocation, and consumers that hit their limit. The last card SHALL state how many people and apps were refused,
how many cost objects they fall in, how many of the refusals were let through in trial mode, and in its hint the
spending-limit mode Core runs in now: on, trial, or off. An app SHALL be counted by the project of its API key, as a
refusal does not name the key; keys of one project count as one app. A past month SHALL show the cards without the
forecast.

#### Scenario: Apps are counted by the project of their key

- **WHEN** the limits of API keys from two projects that are paid from one cost object run out
- **THEN** the card counts two apps in one cost object

#### Scenario: Limits run in trial

- **WHEN** Core runs spending limits in trial mode
- **THEN** the hint of the limit card says requests over the limit are let through and only marked

#### Scenario: Limit mode unreadable

- **WHEN** the board cannot read the spending-limit mode
- **THEN** the limit card shows its figures without a mode in the hint

### Requirement: The board shows spend, pace and limit use

The board SHALL show:

- spend against allocation: the money spent day by day, the line the current pace leads to by the month end, and
  the allocation;
- spend by day against an even pace;
- who runs out of the limit: one dot per consumer — a person on a personal or group package, or the package
  itself when it is shared or bound to an API key — placed on the day their limit runs out at their pace, counted
  from the day the package was issued or the 1st, whichever is later; only consumers who run out or can run out
  this month are placed;
- how much of the limit consumers use: consumers grouped by the share of their own limit spent by the month end.

A person SHALL be named by display name where the viewer may see it, otherwise by a short code.

#### Scenario: Nobody runs out

- **WHEN** every consumer lasts the month at the current pace
- **THEN** the risk widget says so instead of placing dots

#### Scenario: A package issued mid-month

- **WHEN** a package was issued after the 1st of the month
- **THEN** its consumers' pace is counted from the issue day

### Requirement: Filters narrow the board

The board SHALL offer filters by cost object, package, consumer type (people or apps), harness and model. Cost object,
package and consumer type SHALL narrow every widget. Harness and model SHALL narrow spend to what went through
them, while allocation and limits stay whole; risk and limit use SHALL keep the consumers who used them, with
their pace still counted from all their spend. A filter chip SHALL name the field and its first values, and the
count of the rest.

#### Scenario: Filter by model

- **WHEN** the user filters by one model
- **THEN** the spend figures fall to the spend on that model and the allocation is unchanged

#### Scenario: Filter by cost object

- **WHEN** the user filters by one cost object
- **THEN** every widget, including allocation and refusals, shows only that cost object

### Requirement: Each widget loads on its own

Each card and widget SHALL appear as soon as its own data arrives, without waiting for the rest of the board,
and SHALL show a loading shimmer while its data loads. A refresh or a filter change SHALL keep the previous
figures visible under the shimmer until new ones arrive; a month change SHALL clear them. The refresh control
SHALL be disabled while anything loads. A failed read SHALL be stated in a notification and leave its widget
empty.

#### Scenario: Slow widget

- **WHEN** one widget's data takes longer than the others
- **THEN** the other widgets show their figures while that widget shimmers

#### Scenario: Changing a filter

- **WHEN** the user changes a filter
- **THEN** the affected widgets keep their figures under a shimmer until the new figures arrive

### Requirement: An empty month says so

When a month has neither spend nor packages, the board SHALL say there was no spend in this month instead of
showing empty widgets.

#### Scenario: Month without data

- **WHEN** the user picks a month with no spend and no packages
- **THEN** the board says there was no spend in this month

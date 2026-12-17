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
using it this month, and the hint of the spend-against-allocation widget SHALL say that this part grows during the
month. A daily amount SHALL count as that amount times the days of the month. A package without a monthly limit
SHALL be left out of the total. Caps and expired assignments SHALL not count.

#### Scenario: Group package

- **WHEN** a package is given to a role
- **THEN** its allocation is the monthly amount times the people with that role seen this month

#### Scenario: Unlimited package

- **WHEN** a package has no monthly limit
- **THEN** it adds nothing to the allocation

### Requirement: KPI cards head the board

The board SHALL show four cards in this order: spent in the month, forecast for the month, spent in the year, and
forecast for the year. The month cards SHALL draw the month by day, the year cards the year by month. The year SHALL be the calendar year of the shown month,
starting on January 1 at Core's reset time in Core's time zone. The year forecast SHALL carry the average spend per
day since the year start, or since the first spend that year if it came later, on to the year end. A past month
SHALL show the cards without the month forecast; a past year SHALL show them without the year forecast. Every
filter SHALL narrow the year cards as it narrows the month spend.

Each card SHALL show its change against the same previous period: the spend so far against the same days of the
previous month or year, a past month or year against the whole previous one, and a forecast against the whole
previous month or year. A card SHALL show no change when the previous period has no spend.

#### Scenario: Current month

- **WHEN** the board shows the current month
- **THEN** the cards show the month spend, the month forecast, the year spend and the year forecast

#### Scenario: Compared with the same days of last month

- **WHEN** the board shows the current month on its tenth day
- **THEN** the month spend card shows its change against the first ten days of the previous month

#### Scenario: No spend in the previous period

- **WHEN** the previous year has no spend
- **THEN** the year cards show no change

#### Scenario: Spend starts mid-year

- **WHEN** the first spend of the year came in July
- **THEN** the year forecast uses the daily pace since that first spend

### Requirement: The board shows spend, pace and limit use

The board SHALL show:

- spend against allocation: the money spent day by day, as two filled areas, people from zero and apps stacked on
  top of them, so the top edge is the total, the line the current pace leads to by the month end, and the allocation;
- spend by day: each day's total, or each day's bar split by the split chosen in that card, the parts stacked on
  one another;
- when limits ran out: for each day of the month, how many consumers ran out of their limit that day, with the
  month total above the bars; a consumer is a person, or an app counted by the project of its API key, and is
  counted once, on the first day their limit ran out, whether the request was refused or only marked in trial
  mode; the widget names no one and shows no forecast;
- how much of the limit consumers use: consumers grouped by the share of their own limit spent by the month end,
  with the pace counted from the day the package was issued or the 1st, whichever is later.

#### Scenario: Nobody ran out

- **WHEN** no consumer has run out of their limit this month
- **THEN** the widget says so instead of drawing bars

#### Scenario: A consumer runs out twice

- **WHEN** a person ran out of their limit on the 3rd and again on the 6th
- **THEN** they are counted once, on the 3rd

#### Scenario: A package issued mid-month

- **WHEN** a package was issued after the 1st of the month
- **THEN** its consumers' limit use is counted from the issue day

### Requirement: Filters narrow the board

The board SHALL offer filters by cost object and package. Cost object and package SHALL narrow every widget,
except that the package filter SHALL not narrow when limits ran out, as the log does not name the package of a
run-out. A filter chip SHALL name the field and its first values, and the count of the rest.

#### Scenario: Filter by cost object

- **WHEN** the user filters by one cost object
- **THEN** every widget, including allocation and the year cards, shows only that cost object

### Requirement: A switcher splits the spend by day

A switcher in the spend-by-day card SHALL choose what its bars show: cost, people and apps, harness, or model;
cost SHALL be the default. Cost SHALL draw each day's total in the board's primary bar colour, against an even
pace: the average spend per day so far. The other choices SHALL split each bar and draw no even pace. No other widget SHALL have a switcher: spend against allocation stays
split into people and apps, and the limit widgets count consumers, whom a harness or model does not divide. The
split SHALL only colour the bars: the day totals SHALL stay whole. People and apps SHALL always show both parts. Harness and model SHALL show the five largest by
the month's spend and gather the others, and spend with no name, as the rest. The harness split SHALL name known
clients readably; traffic from a client that cannot be recognized SHALL be two parts: an app on an API key, and
another tool used by a signed-in person.

#### Scenario: Cost by default

- **WHEN** the board opens
- **THEN** the spend-by-day card shows one-colour day totals against an even pace

#### Scenario: Split by model

- **WHEN** the user switches the split to model
- **THEN** the spend-by-day bars colour the five models with the most spend and the rest, and the day totals do
  not change

#### Scenario: Unrecognized client on an API key

- **WHEN** the split is by harness and an unrecognized client called through an API key
- **THEN** its spend shows as the part for other apps on an API key

#### Scenario: Many models

- **WHEN** more than five models have spend in the month
- **THEN** the smaller ones are shown together as the rest

### Requirement: Each widget loads on its own

Each card and widget SHALL appear as soon as its own data arrives, without waiting for the rest of the board,
and SHALL show a loading shimmer while its data loads. A refresh or a filter change SHALL keep the previous
figures visible under the shimmer until new ones arrive; a split change SHALL shimmer only the spend-by-day card; a
month change SHALL clear them. The refresh control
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

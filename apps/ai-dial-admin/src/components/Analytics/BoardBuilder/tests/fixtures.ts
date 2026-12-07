import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import {
  BoardBuilderPhase,
  BoardForm,
  BoardWidgetView,
  ProposeResult,
  UnderstandResult,
} from '@/src/models/analytics/board-builder';
import { QueryResultView } from '@/src/models/analytics/query-builder';
import { SavedQueryTimeMode } from '@/src/models/analytics/saved-query';

export const UNDERSTAND_FIXTURE: UnderstandResult = {
  contract_version: '1',
  phase: BoardBuilderPhase.Understand,
  understood_as: 'What drives LLM costs?',
  board: { name: 'LLM costs', description: 'Costs by model', form: BoardForm.Drivers },
  key_facts: [
    { label: 'Period', value: 'Last 7 days' },
    { label: 'Compare', value: 'Previous period' },
  ],
  time: { mode: SavedQueryTimeMode.Relative, period: '7d' },
  compare: ComparePeriod.PreviousPeriod,
  changed: [],
};

const query = (name: string) => ({ name, sql: 'SELECT 1 AS cost FROM t', result_view: QueryResultView.Chart });

export const PROPOSE_FIXTURE: ProposeResult = {
  contract_version: '2',
  phase: BoardBuilderPhase.Propose,
  summary: 'Cost by model.',
  not_split_by: ['users', 'routes'],
  widgets: [
    {
      id: 'w1',
      title: 'Total cost',
      inline_query: query('Total cost'),
      row_limit: 1,
      sub_question: 'How much do requests cost?',
      view: BoardWidgetView.SingleValue,
      data: 'Total cost',
      filter: '',
      sort: '',
      compare: 'Previous period',
      lets_you_see: 'The level',
    },
    {
      id: 'w2',
      title: 'Cost by model',
      inline_query: query('Cost by model'),
      row_limit: 10,
      sub_question: 'Which models cost the most?',
      view: BoardWidgetView.BarChart,
      data: 'Cost by model',
      filter: 'All',
      sort: 'Cost, highest first',
      compare: 'Previous period',
      lets_you_see: 'The ranking',
    },
  ],
  dropped: [],
  changed: [],
};

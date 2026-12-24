import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import ListPage from '@/src/components/Common/PageTemplates/ListPage';

vi.mock('@/src/components/Header/HelpButton/HelpButton', () => ({ default: () => <button>help</button> }));

describe('Common :: ListPage', () => {
  test('shows the title, the actions and the content', () => {
    render(
      <ListPage title="Models" actions={<button>Create</button>}>
        <p>content</p>
      </ListPage>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Models' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  test('puts Help after the page actions', () => {
    render(
      <ListPage title="Models" actions={<button>Create</button>}>
        content
      </ListPage>,
    );

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Create', 'help']);
  });

  test('leaves Help out when the page has none', () => {
    render(
      <ListPage title="Models" hasHelp={false}>
        content
      </ListPage>,
    );

    expect(screen.queryByRole('button', { name: 'help' })).not.toBeInTheDocument();
  });

  test('shows the tabs when the page passes them', () => {
    render(
      <ListPage title="Models" tabs={<div role="tablist" />}>
        content
      </ListPage>,
    );

    expect(screen.getByRole('tablist')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import type { ICellRendererParams } from 'ag-grid-community';
import { describe, expect, test } from 'vitest';

import DisplayNameCellRenderer from '../DisplayNameCellRenderer';

const params = (data: Record<string, unknown>): ICellRendererParams => ({ data }) as unknown as ICellRendererParams;

describe('DisplayNameCellRenderer', () => {
  test('shows the displayName when present', () => {
    render(<DisplayNameCellRenderer {...params({ displayName: 'GPT-4 Turbo', name: 'gpt-4-turbo' })} />);

    expect(screen.getByText('GPT-4 Turbo')).toBeInTheDocument();
    expect(screen.getByText('gpt-4-turbo')).toBeInTheDocument();
  });

  test('renders the display name as a link to the row address when one is given', () => {
    render(
      <DisplayNameCellRenderer
        {...params({ displayName: 'GPT-4 Turbo', name: 'gpt-4-turbo' })}
        getHref={() => '/models/gpt-4-turbo'}
      />,
    );

    expect(screen.getByRole('link', { name: 'GPT-4 Turbo' })).toHaveAttribute('href', '/models/gpt-4-turbo');
    expect(screen.getByText('gpt-4-turbo')).toBeInTheDocument();
  });

  test('renders no link when the row has no address', () => {
    render(<DisplayNameCellRenderer {...params({ displayName: 'GPT-4 Turbo' })} getHref={() => undefined} />);

    expect(screen.queryByRole('link')).toBeNull();
  });

  test('falls back to the name when displayName is missing', () => {
    render(<DisplayNameCellRenderer {...params({ name: 'gpt-4-turbo' })} />);

    expect(screen.getByText('gpt-4-turbo')).toBeInTheDocument();
  });

  test('falls back to the name when displayName is an empty string', () => {
    render(<DisplayNameCellRenderer {...params({ displayName: '', name: 'gpt-4-turbo' })} />);

    expect(screen.getByText('gpt-4-turbo')).toBeInTheDocument();
  });

  test('shows the initials fallback when no iconUrl is supplied', () => {
    render(<DisplayNameCellRenderer {...params({ displayName: 'Chat', name: 'chat' })} />);

    expect(screen.getByText('CH')).toBeInTheDocument();
  });

  test('renders a 24px avatar with initials sized to fit it', () => {
    render(<DisplayNameCellRenderer {...params({ name: 'Chat' })} />);

    expect(screen.getByText('CH').closest('[style*="24px"]')).not.toBeNull();
    expect(screen.getByText('CH')).toHaveClass('dial-tiny-semi-text');
  });

  test('renders an entity image at 24px', () => {
    render(<DisplayNameCellRenderer {...params({ name: 'Chat', iconUrl: 'files/chat.png' })} />);

    expect(screen.getByAltText('entityImage')).toHaveAttribute('width', '24');
    expect(screen.getByAltText('entityImage')).toHaveAttribute('height', '24');
  });

  test('derives two initials from a multi-word display name', () => {
    render(<DisplayNameCellRenderer {...params({ displayName: 'Claude Opus', name: 'claude-opus' })} />);

    expect(screen.getByText('CO')).toBeInTheDocument();
  });

  test('shows the entity image instead of initials when an iconUrl is supplied', () => {
    render(<DisplayNameCellRenderer {...params({ displayName: 'Chat', name: 'chat', iconUrl: 'files/chat.png' })} />);

    expect(screen.getByAltText('entityImage')).toBeInTheDocument();
    expect(screen.queryByText('CH')).not.toBeInTheDocument();
  });

  test('shows the digits of a numeric name instead of a placeholder', () => {
    render(<DisplayNameCellRenderer {...params({ displayName: '567393', name: '567393' })} />);

    expect(screen.getByText('56')).toBeInTheDocument();
    expect(screen.queryByText('?')).not.toBeInTheDocument();
  });

  test('renders without crashing when neither displayName nor name is set', () => {
    const { container } = render(<DisplayNameCellRenderer {...params({})} />);

    expect(container).toBeInTheDocument();
  });
});

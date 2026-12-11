import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';

import TryOutTraceLink from '@/src/components/TryOut/components/TryOutTraceLink';
import { GrafanaLinksI18nKey } from '@/src/constants/i18n';

const URL = 'https://grafana.example.com/explore?x=1';
const TRACE_ID = '4bf92f3577b34da6a3ce929d0e0e4736';

describe('TryOutTraceLink', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test.each([undefined, null, ''])('renders nothing for trace id %s', (traceId) => {
    const { container } = render(<TryOutTraceLink url={URL} traceId={traceId} />);

    expect(container).toBeEmptyDOMElement();
  });

  test('is a button named for the trace and the new tab', () => {
    render(<TryOutTraceLink url={URL} traceId={TRACE_ID} />);

    expect(
      screen.getByRole('button', {
        name: new RegExp(String.raw`${GrafanaLinksI18nKey.OpenTrace}\s*\(${GrafanaLinksI18nKey.OpensInNewTab}\)`),
      }),
    ).toBeInTheDocument();
  });

  test('opens the trace in a new tab without handing over the opener', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    render(<TryOutTraceLink url={URL} traceId={TRACE_ID} />);

    await userEvent.click(screen.getByRole('button', { name: new RegExp(GrafanaLinksI18nKey.OpenTrace) }));

    expect(open).toHaveBeenCalledWith(URL, '_blank', 'noopener,noreferrer');
  });

  test('shows the trace id after the button, in a group named for it', () => {
    render(<TryOutTraceLink url={URL} traceId={TRACE_ID} />);

    const group = screen.getByRole('group', { name: GrafanaLinksI18nKey.TraceId });
    const button = screen.getByRole('button', { name: new RegExp(GrafanaLinksI18nKey.OpenTrace) });

    expect(within(group).getByText(TRACE_ID)).toBeInTheDocument();
    expect(button.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('shows the trace id without a button when there is no url', () => {
    render(<TryOutTraceLink url={null} traceId={TRACE_ID} />);

    expect(screen.queryByRole('button', { name: new RegExp(GrafanaLinksI18nKey.OpenTrace) })).toBeNull();
    expect(screen.getByText(TRACE_ID)).toBeInTheDocument();
  });

  test('copies the full trace id', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(writeText);
    render(<TryOutTraceLink traceId={TRACE_ID} />);

    await user.click(screen.getByRole('button', { name: `copy ${GrafanaLinksI18nKey.TraceId}` }));

    expect(writeText).toHaveBeenCalledWith(TRACE_ID);
  });
});

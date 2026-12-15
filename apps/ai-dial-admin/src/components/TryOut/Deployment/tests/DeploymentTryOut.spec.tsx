import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getTryOutBudgets, getTryOutInterfaces } from '@/src/app/actions/try-out';
import DeploymentTryOut from '@/src/components/TryOut/Deployment/DeploymentTryOut';
import {
  DeploymentTryOutResponse,
  sendDeploymentTryOut,
} from '@/src/components/TryOut/Deployment/send-try-out-request';
import { ButtonsI18nKey, DeploymentTryOutI18nKey, GrafanaLinksI18nKey } from '@/src/constants/i18n';
import { TryOutBudgets, TryOutFailureKind, TryOutInterfacesResult } from '@/src/components/TryOut/Deployment/models';
import { DeploymentInterfaceType } from '@/src/models/dial/interfaces';

vi.mock('@/src/app/actions/try-out');
vi.mock('@/src/components/TryOut/Deployment/send-try-out-request');

vi.mock('@/src/components/TryOut/components/TryOutResponseBody', () => ({
  default: ({
    response,
    isRequestSend,
  }: {
    response: { body?: unknown; events?: unknown[] } | null;
    isRequestSend: boolean;
  }) => (
    <div>
      <span>awaiting:{String(isRequestSend)}</span>
      <span>events:{response?.events?.length ?? 0}</span>
      <span>body:{JSON.stringify(response?.body)}</span>
    </div>
  ),
}));

vi.mock('@/src/components/TryOut/Deployment/components/AdvancedRequest', () => ({
  default: ({
    template,
    onChangeTemplate,
    bodyText,
    isBodyValid,
    onChangeBody,
    onReset,
  }: {
    template: { headers: { key: string; value: string }[]; queryParams: { key: string; value: string }[] };
    onChangeTemplate: (template: {
      headers: { key: string; value: string }[];
      queryParams: { key: string; value: string }[];
    }) => void;
    bodyText: string;
    isBodyValid: boolean;
    onChangeBody: (text: string) => void;
    onReset: () => void;
  }) => (
    <div>
      <pre>{bodyText}</pre>
      <span>valid:{String(isBodyValid)}</span>
      <span>headers:{template.headers.map(({ key }) => key).join(',')}</span>
      <button
        type="button"
        onClick={() => onChangeTemplate({ ...template, headers: [{ key: 'x-dial-budget', value: 'projA/eng-bob' }] })}
      >
        add-budget-header
      </button>
      <button type="button" onClick={() => onChangeBody('{"edited":true}')}>
        edit-body
      </button>
      <button type="button" onClick={() => onChangeBody('{oops')}>
        break-body
      </button>
      <button type="button" onClick={onReset}>
        reset-body
      </button>
    </div>
  ),
}));

const CHAT = 'chat';

const makeResult = (overrides: Partial<DeploymentTryOutResponse> & { body?: BodyInit | null } = {}) => {
  const { body = '{"id":"r1"}', status = 200, ...rest } = overrides;
  return {
    status,
    isProxyError: false,
    isEventStream: false,
    response: new Response(body, { status }),
    ...rest,
  } as DeploymentTryOutResponse;
};

const sseStream = (...chunks: string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });

describe('DeploymentTryOut', () => {
  const renderPanel = async (reported: string[] = [CHAT]) => {
    vi.mocked(getTryOutInterfaces).mockResolvedValue({ interfaces: reported });
    const user = userEvent.setup();
    render(<DeploymentTryOut deployment="gpt-4" />);
    await screen.findByRole('textbox', { name: DeploymentTryOutI18nKey.Message });

    return user;
  };

  const typeMessage = (user: ReturnType<typeof userEvent.setup>, text: string) =>
    user.type(screen.getByRole('textbox', { name: DeploymentTryOutI18nKey.Message }), text);

  const clickSend = (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole('button', { name: ButtonsI18nKey.SendRequest }));

  beforeEach(() => {
    vi.mocked(sendDeploymentTryOut).mockResolvedValue(makeResult());
    vi.mocked(getTryOutBudgets).mockResolvedValue(null);
  });

  describe('loading', () => {
    test('shows neither the form nor a message until the interfaces are known', async () => {
      let resolveInterfaces: (result: TryOutInterfacesResult) => void = () => void 0;
      vi.mocked(getTryOutInterfaces).mockReturnValue(
        new Promise((resolve) => {
          resolveInterfaces = resolve;
        }),
      );
      render(<DeploymentTryOut deployment="gpt-4" />);

      expect(screen.queryByRole('textbox', { name: DeploymentTryOutI18nKey.Message })).toBeNull();
      expect(screen.queryByText(DeploymentTryOutI18nKey.UnavailableNoInterface)).toBeNull();
      expect(screen.queryByText(DeploymentTryOutI18nKey.LookupFailed)).toBeNull();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.SendRequest })).toBeDisabled();

      resolveInterfaces({ interfaces: [CHAT] });

      expect(await screen.findByRole('textbox', { name: DeploymentTryOutI18nKey.Message })).toBeTruthy();
    });
  });

  describe('interfaces', () => {
    test('selects the first interface the deployment serves', async () => {
      await renderPanel(['anthropicMessages', 'openaiResponses']);

      expect(
        screen.getByRole('combobox', { name: new RegExp(DeploymentTryOutI18nKey.InterfaceResponses) }),
      ).toBeTruthy();
    });

    test('offers only embeddings for an embeddings model and sends the message as the input', async () => {
      vi.mocked(sendDeploymentTryOut).mockResolvedValue(makeResult({ body: '{"data":[{"embedding":[0.1]}]}' }));
      const user = await renderPanel(['embedding']);

      expect(
        screen.getByRole('combobox', { name: new RegExp(DeploymentTryOutI18nKey.InterfaceEmbeddings) }),
      ).toBeTruthy();

      await typeMessage(user, 'embed me');
      await clickSend(user);

      expect(await screen.findByText(/body:.*"embedding"/)).toBeTruthy();
      expect(screen.getByText('events:0')).toBeTruthy();
      expect(vi.mocked(sendDeploymentTryOut).mock.calls[0][0]).toEqual({
        interface: DeploymentInterfaceType.OpenAIEmbeddings,
        deployment: 'gpt-4',
        headers: {},
        query: {},
        body: { input: 'embed me' },
      });
    });

    test('shows no note about interfaces that could not be read', async () => {
      await renderPanel();

      expect(screen.queryByText(/could not be read/i)).toBeNull();
    });
  });

  describe('unavailable', () => {
    test.each([
      [['mcp'], DeploymentTryOutI18nKey.UnavailableMcpOnly],
      [['custom_ui'], DeploymentTryOutI18nKey.UnavailableCustomUiOnly],
      [[], DeploymentTryOutI18nKey.UnavailableNoInterface],
    ])('says why for reported interfaces %j and offers no form or Send', async (reported, message) => {
      vi.mocked(getTryOutInterfaces).mockResolvedValue({ interfaces: reported });
      render(<DeploymentTryOut deployment="tool" />);

      expect(await screen.findByText(message)).toBeTruthy();
      expect(screen.queryByRole('textbox', { name: DeploymentTryOutI18nKey.Message })).toBeNull();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.SendRequest })).toBeDisabled();
    });
  });

  describe('lookup failures', () => {
    test.each([
      [TryOutFailureKind.NoAccess, 403, `${DeploymentTryOutI18nKey.NoAccess} (403)`],
      [TryOutFailureKind.NotFound, 404, `${DeploymentTryOutI18nKey.NotFound} (404)`],
    ])('says %s with the status and offers no Retry', async (kind, status, message) => {
      vi.mocked(getTryOutInterfaces).mockResolvedValue({ failure: { kind, status } });
      render(<DeploymentTryOut deployment="gpt-4" />);

      expect(await screen.findByText(message)).toBeTruthy();
      expect(screen.queryByRole('button', { name: DeploymentTryOutI18nKey.Retry })).toBeNull();
      expect(screen.queryByRole('textbox', { name: DeploymentTryOutI18nKey.Message })).toBeNull();
    });

    test('says Core failed and reads the interfaces again on Retry', async () => {
      vi.mocked(getTryOutInterfaces)
        .mockResolvedValueOnce({ failure: { kind: TryOutFailureKind.Server, status: 503 } })
        .mockResolvedValueOnce({ interfaces: [CHAT] });
      const user = userEvent.setup();
      render(<DeploymentTryOut deployment="gpt-4" />);

      expect(await screen.findByText(`${DeploymentTryOutI18nKey.LookupFailed} (503)`)).toBeTruthy();
      await user.click(screen.getByRole('button', { name: DeploymentTryOutI18nKey.Retry }));

      expect(await screen.findByRole('textbox', { name: DeploymentTryOutI18nKey.Message })).toBeTruthy();
      expect(getTryOutInterfaces).toHaveBeenCalledTimes(2);
    });

    test('says Core failed when the lookup itself throws', async () => {
      vi.mocked(getTryOutInterfaces).mockRejectedValue(new Error('down'));
      render(<DeploymentTryOut deployment="gpt-4" />);

      expect(await screen.findByText(DeploymentTryOutI18nKey.LookupFailed)).toBeTruthy();
      expect(screen.getByRole('button', { name: DeploymentTryOutI18nKey.Retry })).toBeTruthy();
    });
  });

  describe('Simple mode', () => {
    test('disables Send while the message is empty', async () => {
      await renderPanel();

      expect(screen.getByRole('button', { name: ButtonsI18nKey.SendRequest })).toBeDisabled();
    });

    test('sends the message as a streamed chat completions request and shows the reply', async () => {
      const user = await renderPanel();

      await typeMessage(user, 'hello');
      await clickSend(user);

      expect(await screen.findByText('body:{"id":"r1"}')).toBeTruthy();
      expect(sendDeploymentTryOut).toHaveBeenCalledOnce();
      expect(vi.mocked(sendDeploymentTryOut).mock.calls[0][0]).toEqual({
        interface: DeploymentInterfaceType.OpenAIChatCompletions,
        deployment: 'gpt-4',
        headers: {},
        query: {},
        body: { messages: [{ role: 'user', content: 'hello' }], stream: true },
      });
    });

    test('announces the outcome in a live region', async () => {
      const user = await renderPanel();

      await typeMessage(user, 'hello');
      await clickSend(user);

      expect(await screen.findByText(DeploymentTryOutI18nKey.StatusDone)).toHaveAttribute('aria-live', 'polite');
    });
  });

  describe('streaming', () => {
    test('shows the events and the assembled text once the stream ends', async () => {
      vi.mocked(sendDeploymentTryOut).mockResolvedValue(
        makeResult({
          isEventStream: true,
          body: sseStream(
            'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n',
            'data: {"choices":[{"delta":{"content":"lo"}}]}\n\ndata: [DONE]\n\n',
          ),
        }),
      );
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      await clickSend(user);

      expect(await screen.findByText('events:2')).toBeTruthy();
      expect(screen.getByText('body:"Hello"')).toBeTruthy();
      expect(screen.getByText(DeploymentTryOutI18nKey.StatusDone)).toBeTruthy();
    });

    test('stops an in-progress request without showing an error', async () => {
      vi.mocked(sendDeploymentTryOut).mockImplementation(
        (_request, signal) =>
          new Promise((_resolve, reject) => {
            signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
          }),
      );
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      await clickSend(user);
      await user.click(await screen.findByRole('button', { name: ButtonsI18nKey.Stop }));

      expect(await screen.findByRole('button', { name: ButtonsI18nKey.SendRequest })).toBeTruthy();
      expect(screen.queryByText(DeploymentTryOutI18nKey.StatusFailed)).toBeNull();
      expect(screen.queryByText(DeploymentTryOutI18nKey.NetworkFailure)).toBeNull();
    });
  });

  describe('failures', () => {
    test.each([
      [403, false, DeploymentTryOutI18nKey.NoAccess],
      [404, false, DeploymentTryOutI18nKey.NotFound],
      [422, false, DeploymentTryOutI18nKey.Rejected],
      [500, false, DeploymentTryOutI18nKey.ServerFailure],
      [502, true, DeploymentTryOutI18nKey.NetworkFailure],
    ])('reports status %s (route answer: %s) with the matching message', async (status, isProxyError, message) => {
      vi.mocked(sendDeploymentTryOut).mockResolvedValue(
        makeResult({ status, isProxyError, body: '{"error":{"message":"x"}}' }),
      );
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      await clickSend(user);

      expect(await screen.findByText(`${message} (${status})`)).toBeTruthy();
      expect(screen.getByText(DeploymentTryOutI18nKey.StatusFailed)).toBeTruthy();
      expect(screen.getByText(/body:.*"error"/)).toBeTruthy();
    });

    test('shows the display_message of a refused request instead of the no-access message', async () => {
      vi.mocked(sendDeploymentTryOut).mockResolvedValue(
        makeResult({
          status: 403,
          body: '{"error":{"code":"no_budget","display_message":"You have no budget for this model"}}',
        }),
      );
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      await clickSend(user);

      expect(await screen.findByText('You have no budget for this model (403)')).toBeTruthy();
      expect(screen.queryByText(`${DeploymentTryOutI18nKey.NoAccess} (403)`)).toBeNull();
      expect(screen.getByText(/body:.*"error".*"no_budget"/)).toBeTruthy();
    });

    test('keeps the fixed message for a route answer even when its body has a display_message', async () => {
      vi.mocked(sendDeploymentTryOut).mockResolvedValue(
        makeResult({ status: 502, isProxyError: true, body: '{"error":{"display_message":"x"}}' }),
      );
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      await clickSend(user);

      expect(await screen.findByText(`${DeploymentTryOutI18nKey.NetworkFailure} (502)`)).toBeTruthy();
    });

    test('reports a generic failure when the request cannot be sent', async () => {
      vi.mocked(sendDeploymentTryOut).mockRejectedValue(new TypeError('Failed to fetch'));
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      await clickSend(user);

      expect(await screen.findByText(DeploymentTryOutI18nKey.NetworkFailure)).toBeTruthy();
    });
  });

  describe('trace link', () => {
    const TRACE_ID = '4bf92f3577b34da6a3ce929d0e0e4736';

    test('is shown with the trace id when the route returned a trace url', async () => {
      vi.mocked(sendDeploymentTryOut).mockResolvedValue(
        makeResult({ traceUrl: 'https://grafana.test/x', traceId: TRACE_ID }),
      );
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      await clickSend(user);

      expect(
        await screen.findByRole('button', {
          name: new RegExp(`${GrafanaLinksI18nKey.OpenTrace}.*${GrafanaLinksI18nKey.OpensInNewTab}`),
        }),
      ).toBeTruthy();
      expect(screen.getByText(TRACE_ID)).toBeTruthy();
    });

    test('shows only the trace id when there is no trace url', async () => {
      vi.mocked(sendDeploymentTryOut).mockResolvedValue(makeResult({ traceId: TRACE_ID }));
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      await clickSend(user);

      expect(await screen.findByText(TRACE_ID)).toBeTruthy();
      expect(screen.queryByRole('button', { name: new RegExp(GrafanaLinksI18nKey.OpenTrace) })).toBeNull();
    });

    test('is absent when the route returned none', async () => {
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      await clickSend(user);
      await screen.findByText(DeploymentTryOutI18nKey.StatusDone);

      expect(screen.queryByRole('button', { name: new RegExp(GrafanaLinksI18nKey.OpenTrace) })).toBeNull();
      expect(screen.queryByRole('button', { name: `copy ${GrafanaLinksI18nKey.TraceId}` })).toBeNull();
    });
  });

  describe('Advanced mode', () => {
    const openAdvanced = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole('tab', { name: DeploymentTryOutI18nKey.ModeAdvanced }));
    const openSimple = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole('tab', { name: DeploymentTryOutI18nKey.ModeSimple }));

    test('shows the body Simple mode built', async () => {
      const user = await renderPanel();

      await typeMessage(user, 'hello');
      await openAdvanced(user);

      expect(screen.getByText(/"content": "hello"/)).toBeTruthy();
    });

    test('keeps an edited body across mode switches and sends it', async () => {
      const user = await renderPanel();

      await typeMessage(user, 'hello');
      await openAdvanced(user);
      await user.click(screen.getByRole('button', { name: 'edit-body' }));
      await openSimple(user);
      await openAdvanced(user);
      await clickSend(user);

      expect(screen.getByText('{"edited":true}')).toBeTruthy();
      expect(vi.mocked(sendDeploymentTryOut).mock.calls[0][0].body).toEqual({ edited: true });
    });

    test('rebuilds the body when the message changes', async () => {
      const user = await renderPanel();

      await typeMessage(user, 'a');
      await openAdvanced(user);
      await user.click(screen.getByRole('button', { name: 'edit-body' }));
      await openSimple(user);
      await typeMessage(user, 'b');
      await openAdvanced(user);

      expect(screen.getByText(/"content": "ab"/)).toBeTruthy();
    });

    test('rebuilds the body on Reset', async () => {
      const user = await renderPanel();

      await typeMessage(user, 'hello');
      await openAdvanced(user);
      await user.click(screen.getByRole('button', { name: 'edit-body' }));
      await user.click(screen.getByRole('button', { name: 'reset-body' }));

      expect(screen.getByText(/"content": "hello"/)).toBeTruthy();
    });

    test('disables Send while the body is not valid JSON', async () => {
      const user = await renderPanel();

      await typeMessage(user, 'hello');
      await openAdvanced(user);
      await user.click(screen.getByRole('button', { name: 'break-body' }));

      expect(screen.getByText('valid:false')).toBeTruthy();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.SendRequest })).toBeDisabled();
    });
  });

  describe('budget', () => {
    const ALICE = { id: 'projA/eng-alice', displayName: 'Engineering Pro' };
    const BOB = { id: 'projA/eng-bob', displayName: 'Engineering Lite' };
    const ALICE_LABEL = 'Engineering Pro (projA/eng-alice)';
    const BOB_LABEL = 'Engineering Lite (projA/eng-bob)';

    const budgetsOf = (overrides?: Partial<TryOutBudgets>): TryOutBudgets => ({
      isMandatory: false,
      budgets: [ALICE, BOB],
      ...overrides,
    });

    const budgetSelectName = new RegExp(`^${DeploymentTryOutI18nKey.Budget}`);
    const findBudgetSelect = () => screen.findByRole('combobox', { name: budgetSelectName });
    const queryBudgetSelect = () => screen.queryByRole('combobox', { name: budgetSelectName });
    const sendButton = () => screen.getByRole('button', { name: ButtonsI18nKey.SendRequest });
    const openAdvanced = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole('tab', { name: DeploymentTryOutI18nKey.ModeAdvanced }));
    const openSimple = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole('tab', { name: DeploymentTryOutI18nKey.ModeSimple }));

    const renderWithBudgets = async (budgets: TryOutBudgets | null) => {
      vi.mocked(getTryOutBudgets).mockResolvedValue(budgets);
      return renderPanel();
    };

    const sentHeaders = () => vi.mocked(sendDeploymentTryOut).mock.calls[0][0].headers;

    const typeAndSend = async (user: ReturnType<typeof userEvent.setup>) => {
      await typeMessage(user, 'hi');
      await vi.waitFor(() => expect(sendButton()).toBeEnabled());
      await clickSend(user);
    };

    test('lists the budgets the admin holds with their ids, and "No budget" when a budget is optional', async () => {
      const user = await renderWithBudgets(budgetsOf());

      await user.click(await findBudgetSelect());

      expect(screen.getByRole('option', { name: DeploymentTryOutI18nKey.NoBudget })).toBeTruthy();
      expect(screen.getByRole('option', { name: ALICE_LABEL })).toBeTruthy();
      expect(screen.getByRole('option', { name: BOB_LABEL })).toBeTruthy();
    });

    test('sends no budget header while an optional budget is left on "No budget"', async () => {
      const user = await renderWithBudgets(budgetsOf({ defaultId: ALICE.id }));

      expect(await findBudgetSelect()).toHaveAccessibleName(new RegExp(DeploymentTryOutI18nKey.NoBudget));

      await typeAndSend(user);

      expect(sentHeaders()).toEqual({});
    });

    test('sends the budget the admin picks as X-DIAL-BUDGET', async () => {
      const user = await renderWithBudgets(budgetsOf());

      await user.click(await findBudgetSelect());
      await user.click(screen.getByRole('option', { name: BOB_LABEL }));
      await typeAndSend(user);

      expect(sentHeaders()).toEqual({ 'X-DIAL-BUDGET': BOB.id });
    });

    test('sends no budget header after the admin goes back to "No budget"', async () => {
      const user = await renderWithBudgets(budgetsOf());

      await user.click(await findBudgetSelect());
      await user.click(screen.getByRole('option', { name: BOB_LABEL }));
      await user.click(screen.getByRole('combobox', { name: budgetSelectName }));
      await user.click(screen.getByRole('option', { name: DeploymentTryOutI18nKey.NoBudget }));

      expect(screen.getByRole('combobox', { name: budgetSelectName })).toHaveAccessibleName(
        new RegExp(DeploymentTryOutI18nKey.NoBudget),
      );
      await typeAndSend(user);

      expect(sentHeaders()).toEqual({});
    });

    test('offers no "No budget" and sends the default when a budget is mandatory', async () => {
      const user = await renderWithBudgets(budgetsOf({ isMandatory: true, defaultId: BOB.id }));

      await user.click(await findBudgetSelect());

      expect(screen.queryByRole('option', { name: DeploymentTryOutI18nKey.NoBudget })).toBeNull();
      expect(screen.getByRole('combobox', { name: budgetSelectName })).toHaveAccessibleName(new RegExp(BOB.id));

      await user.click(screen.getByRole('option', { name: BOB_LABEL }));
      await typeAndSend(user);

      expect(sentHeaders()).toEqual({ 'X-DIAL-BUDGET': BOB.id });
    });

    test('sends the first listed budget when a budget is mandatory and there is no default', async () => {
      const user = await renderWithBudgets(budgetsOf({ isMandatory: true }));
      await findBudgetSelect();

      await typeAndSend(user);

      expect(sentHeaders()).toEqual({ 'X-DIAL-BUDGET': ALICE.id });
    });

    test('shows no select when the admin holds no budget and a budget is optional', async () => {
      const user = await renderWithBudgets(budgetsOf({ budgets: [] }));

      await typeAndSend(user);

      expect(queryBudgetSelect()).toBeNull();
      expect(screen.queryByText(DeploymentTryOutI18nKey.BudgetRequiredNoneHeld)).toBeNull();
      expect(sentHeaders()).toEqual({});
    });

    test('locks the select while a request is in progress', async () => {
      vi.mocked(sendDeploymentTryOut).mockReturnValue(new Promise(() => void 0));
      const user = await renderWithBudgets(budgetsOf());
      await findBudgetSelect();

      await typeAndSend(user);

      expect(screen.getByRole('combobox', { name: budgetSelectName })).toBeDisabled();
    });

    test('says a budget is required and disables Send in Simple mode when none is held', async () => {
      const user = await renderWithBudgets(budgetsOf({ isMandatory: true, budgets: [] }));

      expect(await screen.findByText(DeploymentTryOutI18nKey.BudgetRequiredNoneHeld)).toBeTruthy();
      await typeMessage(user, 'hi');

      expect(sendButton()).toBeDisabled();
      expect(queryBudgetSelect()).toBeNull();
    });

    test('lets an Advanced budget header enable Send when a mandatory budget is held by nobody', async () => {
      const user = await renderWithBudgets(budgetsOf({ isMandatory: true, budgets: [] }));
      await screen.findByText(DeploymentTryOutI18nKey.BudgetRequiredNoneHeld);
      await typeMessage(user, 'hi');

      await openAdvanced(user);
      await user.click(screen.getByRole('button', { name: 'add-budget-header' }));
      await openSimple(user);

      expect(screen.queryByText(DeploymentTryOutI18nKey.BudgetRequiredNoneHeld)).toBeNull();
      expect(sendButton()).toBeEnabled();
    });

    test('lets an Advanced budget header win over the select', async () => {
      const user = await renderWithBudgets(budgetsOf({ isMandatory: true, defaultId: ALICE.id }));
      await findBudgetSelect();
      await typeMessage(user, 'hi');

      await openAdvanced(user);
      await user.click(screen.getByRole('button', { name: 'add-budget-header' }));
      await clickSend(user);

      expect(sentHeaders()).toEqual({ 'x-dial-budget': BOB.id });
    });

    test('does not list the selected budget among the Advanced headers', async () => {
      const user = await renderWithBudgets(budgetsOf({ isMandatory: true, defaultId: ALICE.id }));
      await findBudgetSelect();

      await openAdvanced(user);

      expect(screen.getByText('headers:')).toBeTruthy();
    });

    test('keeps Send disabled until the budgets have been read', async () => {
      let resolveBudgets: (budgets: TryOutBudgets | null) => void = () => void 0;
      vi.mocked(getTryOutBudgets).mockReturnValue(
        new Promise((resolve) => {
          resolveBudgets = resolve;
        }),
      );
      const user = await renderPanel();

      await typeMessage(user, 'hi');
      expect(sendButton()).toBeDisabled();

      resolveBudgets(null);

      await vi.waitFor(() => expect(sendButton()).toBeEnabled());
    });

    test('leaves Try out usable when the budgets cannot be read', async () => {
      vi.mocked(getTryOutBudgets).mockRejectedValue(new Error('down'));
      const user = await renderPanel();

      await typeAndSend(user);

      expect(queryBudgetSelect()).toBeNull();
      expect(sentHeaders()).toEqual({});
    });
  });
});

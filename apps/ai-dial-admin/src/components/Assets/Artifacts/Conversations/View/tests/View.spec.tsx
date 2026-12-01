import { appContextMock } from '@/test-mocks/app-context';
import { render } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { DialConversation } from '@/src/models/dial/conversation';
import ConversationView from '../View';

vi.mock('../TabsContent', () => ({ default: () => <div>tabs-content</div> }));

vi.mock('@/src/components/EntityHeaderControls/ConversationHeader', () => ({
  default: () => <div>conversation-header</div>,
}));

vi.mock('@/src/context/assets/ConversationsFolderContext', () => ({ useConversationFolder: vi.fn() }));

const canWriteAt = vi.fn();

const buildConversation = (overrides?: Partial<DialConversation>): DialConversation => ({
  name: 'Chat',
  descriptionKeywords: [],
  endpoint: '',
  iconUrl: '',
  temperature: 1,
  messages: [],
  ...overrides,
});

const renderInUnit = (conversation: DialConversation) => {
  appContextMock.set({ isUnitMode: true, canWriteAt });
  return render(<ConversationView conversation={conversation} />);
};

describe('ConversationView — read-only follows the owning unit', () => {
  test('marks the conversation read-only when the owning unit grants no write', () => {
    canWriteAt.mockReturnValue(false);
    renderInUnit(buildConversation({ folderId: 'public/Acme/' }));

    expect(canWriteAt).toHaveBeenCalledWith('conversations', 'public/Acme/');
    expect(appContextMock.setEntityReadOnly).toHaveBeenCalledWith(true);
  });

  test('leaves the conversation editable when the owning unit grants write', () => {
    canWriteAt.mockReturnValue(true);
    renderInUnit(buildConversation({ folderId: 'public/Acme/' }));

    expect(appContextMock.setEntityReadOnly).toHaveBeenLastCalledWith(false);
  });

  test('resolves the folder from _metadata when the conversation carries none of its own', () => {
    canWriteAt.mockReturnValue(true);
    renderInUnit(buildConversation({ _metadata: { folderId: 'public/Acme/' } } as Partial<DialConversation>));

    expect(canWriteAt).toHaveBeenCalledWith('conversations', 'public/Acme/');
  });

  test('clears the read-only state when the view unmounts', () => {
    canWriteAt.mockReturnValue(false);
    const { unmount } = renderInUnit(buildConversation({ folderId: 'public/Acme/' }));

    unmount();

    expect(appContextMock.setEntityReadOnly).toHaveBeenLastCalledWith(false);
  });
});

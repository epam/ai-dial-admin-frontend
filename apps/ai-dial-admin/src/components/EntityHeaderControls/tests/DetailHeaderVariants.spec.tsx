import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import ContainersHeader from '@/src/components/EntityHeaderControls/ContainersHeader';
import ConversationHeader from '@/src/components/EntityHeaderControls/ConversationHeader';
import ImagesHeader from '@/src/components/EntityHeaderControls/ImagesHeader';
import PublicationsHeader from '@/src/components/EntityHeaderControls/PublicationsHeader';
import SkillHeader from '@/src/components/EntityHeaderControls/SkillHeader';
import { ApplicationRoute } from '@/src/types/routes';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import { navigationMock } from '@/test-mocks/navigation';

vi.mock('@/src/components/EntityHeaderControls/Wrappers/ContainersButtonsWrapper', () => ({
  default: () => <button>Container action</button>,
}));
vi.mock('@/src/components/EntityHeaderControls/Wrappers/ImagesButtonsWrapper', () => ({
  default: () => <button>Image action</button>,
}));
vi.mock('@/src/components/EntityHeaderControls/Wrappers/SkillButtonsWrapper', () => ({
  default: () => <button>Skill action</button>,
}));
vi.mock('@/src/components/EntityHeaderControls/Wrappers/ConversationButtonsWrapper', () => ({
  default: () => <button>Conversation action</button>,
}));
vi.mock('@/src/components/EntityHeaderControls/Wrappers/PublicationsButtonsWrapper', () => ({
  default: () => <button>Publication action</button>,
}));
vi.mock('@/src/context/assets/ConversationsFolderContext', () => ({ useConversationFolder: () => ({}) }));

const tabProps = { tabs: [], activeTab: EntityViewTab.Properties, onChangeActiveTab: vi.fn() };
const editProps = { isChanged: false, onDiscard: vi.fn(), onSave: vi.fn() };

describe('Detail header variants', () => {
  beforeEach(() => navigationMock.setPathname('/containers/item-1'));

  test('renders the container route and its action in JSON mode', () => {
    render(
      <ContainersHeader
        {...tabProps}
        {...editProps}
        route={ApplicationRoute.Containers}
        container={{} as never}
        isRedeployRequired={false}
        jsonConfiguration={{ isEditorEnabled: true }}
      />,
    );
    expect(screen.getByText('item-1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Container action' })).toBeTruthy();
  });

  test('renders the image route and its action in JSON mode', () => {
    navigationMock.setPathname('/deployment-images/image-1');
    render(
      <ImagesHeader
        {...tabProps}
        {...editProps}
        image={{} as never}
        originalImage={{} as never}
        versions={[]}
        jsonConfiguration={{ isEditorEnabled: true }}
      />,
    );
    expect(screen.getByText('image-1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Image action' })).toBeTruthy();
  });

  test('renders the skill route and its action', () => {
    navigationMock.setPathname('/skills/skill-1');
    render(<SkillHeader {...editProps} view={ApplicationRoute.Skills} entity={{} as never} onRemove={vi.fn()} />);
    expect(screen.getByText('skill-1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Skill action' })).toBeTruthy();
  });

  test('renders the conversation route and its action', () => {
    navigationMock.setPathname('/conversations/conversation-1');
    render(
      <ConversationHeader
        {...tabProps}
        view={ApplicationRoute.Conversations}
        entity={{} as never}
        onRemove={vi.fn()}
      />,
    );
    expect(screen.getByText('conversation-1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Conversation action' })).toBeTruthy();
  });

  test('renders the publication route and its action in JSON mode', () => {
    navigationMock.setPathname('/publications/publication-1');
    render(
      <PublicationsHeader
        {...tabProps}
        {...editProps}
        view={ApplicationRoute.Publications}
        entity={{} as never}
        warning={null}
        jsonConfiguration={{ isEditorEnabled: true }}
      />,
    );
    expect(screen.getByText('publication-1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Publication action' })).toBeTruthy();
  });
});

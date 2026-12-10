import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { TabsI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import SkillHeader from '../SkillHeader';

vi.mock('../Wrappers/SkillButtonsWrapper', () => ({ default: () => <div>skill-buttons</div> }));

const TABS = [
  { id: EntityViewTab.Properties, label: 'Properties' },
  { id: EntityViewTab.Permissions, label: 'Permissions' },
];

const renderHeader = (props: Partial<Parameters<typeof SkillHeader>[0]> = {}) =>
  render(
    <SkillHeader
      view={ApplicationRoute.Skills}
      entity={{ name: 'my-skill' } as never}
      etag="etag"
      isChanged={false}
      onDiscard={vi.fn()}
      onSave={vi.fn()}
      onRemove={vi.fn()}
      getAssetContext={vi.fn() as never}
      {...props}
    />,
  );

describe('SkillHeader', () => {
  test('shows the skill buttons and no tab row when no tabs are given', () => {
    renderHeader();

    expect(screen.getByText('skill-buttons')).toBeTruthy();
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  test('shows the tab row when tabs are given', () => {
    renderHeader({ tabs: TABS, activeTab: EntityViewTab.Properties, onChangeActiveTab: vi.fn() });

    expect(screen.getByRole('tablist', { name: TabsI18nKey.ListLabel })).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });
});

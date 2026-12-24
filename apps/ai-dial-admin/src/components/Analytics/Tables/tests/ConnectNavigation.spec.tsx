import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import ConnectNavigation from '@/src/components/Analytics/Tables/ConnectPanel/ConnectNavigation';
import { ConnectSection } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { getConnectSections } from '@/src/components/Analytics/Tables/ConnectPanel/utils';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';

const renderNavigation = (currentSection: ConnectSection, onSelectSection = vi.fn()) =>
  render(
    <ConnectNavigation
      groups={getConnectSections(false, true)}
      currentSection={currentSection}
      onSelectSection={onSelectSection}
    />,
  );

const getWriteList = () => screen.getByRole('list', { name: AnalyticsTablesI18nKey.ConnectWriteData });

describe('ConnectNavigation', () => {
  test('lists every section, with the subsections under their group', () => {
    renderNavigation(ConnectSection.Authentication);

    const navigation = screen.getByRole('navigation', { name: AnalyticsTablesI18nKey.ConnectNavigation });
    expect(within(navigation).getAllByRole('button')).toHaveLength(13);
    expect(
      within(getWriteList())
        .getAllByRole('button')
        .map((entry) => entry.textContent),
    ).toEqual([
      AnalyticsTablesI18nKey.ConnectAccess,
      AnalyticsTablesI18nKey.ConnectPython,
      AnalyticsTablesI18nKey.ConnectCurl,
      AnalyticsTablesI18nKey.ConnectDataFormats,
      AnalyticsTablesI18nKey.ConnectTroubleshooting,
      AnalyticsTablesI18nKey.ConnectManualInsert,
    ]);
  });

  test('marks only the current subsection, neither its group nor its namesake in the other group', () => {
    renderNavigation(ConnectSection.WritePython);

    expect(screen.getAllByRole('button', { current: true })).toEqual([
      within(getWriteList()).getByRole('button', { name: AnalyticsTablesI18nKey.ConnectPython }),
    ]);
  });

  test('reports the activated section, by mouse and by keyboard', async () => {
    const user = userEvent.setup();
    const onSelectSection = vi.fn();
    renderNavigation(ConnectSection.Authentication, onSelectSection);

    await user.click(within(getWriteList()).getByRole('button', { name: AnalyticsTablesI18nKey.ConnectCurl }));
    expect(onSelectSection).toHaveBeenLastCalledWith(ConnectSection.WriteCurl);

    await user.tab();
    await user.keyboard('{Enter}');
    expect(onSelectSection).toHaveBeenLastCalledWith(ConnectSection.WriteFormats);
  });
});

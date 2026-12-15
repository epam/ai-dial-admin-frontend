import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import NewUnitButton from '@/src/components/FoldersStorage/NewUnitButton';
import { FoldersI18nKey } from '@/src/constants/i18n';
import { useOrgUnits } from '@/src/context/OrgUnitsContext';
import * as RuleFolderContext from '@/src/context/RuleFolderContext';
import { OrgUnitsStatus } from '@/src/models/dial/org-unit';

describe('NewUnitButton', () => {
  afterEach(() => vi.restoreAllMocks());

  test('offers the add action at the public root', () => {
    vi.spyOn(RuleFolderContext, 'useRuleFolder').mockReturnValue({
      filePath: 'public/',
      fetchFiles: vi.fn(),
      revealFolder: vi.fn(),
    } as unknown as RuleFolderContext.RuleFolderContextType);
    vi.mocked(useOrgUnits).mockReturnValue({
      units: {},
      unitsStatus: OrgUnitsStatus.READY,
      refreshUnits: vi.fn(),
    } as unknown as ReturnType<typeof useOrgUnits>);

    render(<NewUnitButton />);

    const button = screen.getByRole('button', { name: FoldersI18nKey.NewUnit });
    expect(button).toBeEnabled();
    expect(button.querySelector('.tabler-icon-plus')).toBeInTheDocument();
  });
});

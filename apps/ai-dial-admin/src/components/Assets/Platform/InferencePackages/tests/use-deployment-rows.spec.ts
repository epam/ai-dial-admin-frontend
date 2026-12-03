import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getAliases, getConfigFileAliases } from '@/src/app/[lang]/assets-aliases/actions';
import { DeploymentKind } from '@/src/components/Assets/Platform/InferencePackages/constants';
import { useDeploymentRows } from '@/src/components/Assets/Platform/InferencePackages/use-deployment-rows';
import { useModelNames } from '@/src/components/Assets/Platform/PolicyAssignments/use-model-names';
import { DialFileNodeType } from '@/src/models/dial/file';

vi.mock('@/src/app/[lang]/assets-aliases/actions');
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/components/Assets/Platform/PolicyAssignments/use-model-names')>()),
  useModelNames: vi.fn(),
}));

const item = (name: string, nodeType = DialFileNodeType.ITEM) => ({ name, nodeType }) as never;

const stubAliases = ({
  config = [] as string[],
  platform = [] as never[],
  publicItems = [] as never[],
}: { config?: string[]; platform?: never[]; publicItems?: never[] } = {}) => {
  vi.mocked(getConfigFileAliases).mockResolvedValue({ success: true, data: config });
  vi.mocked(getAliases).mockImplementation(async (path: string) => (path === 'public/' ? publicItems : platform));
};

describe('useDeploymentRows', () => {
  beforeEach(() => {
    vi.mocked(useModelNames).mockReturnValue({ names: [], isLoading: false });
    stubAliases();
  });

  test('reads no alias while inactive', () => {
    const { result } = renderHook(() => useDeploymentRows(false));

    expect(result.current.rows).toEqual([]);
    expect(getAliases).not.toHaveBeenCalled();
    expect(getConfigFileAliases).not.toHaveBeenCalled();
  });

  test('lists models and the aliases of every source, sorted by the name shown', async () => {
    vi.mocked(useModelNames).mockReturnValue({ names: ['m1'], isLoading: false });
    stubAliases({ config: ['strong'], platform: [item('medium')], publicItems: [item('weak')] });

    const { result } = renderHook(() => useDeploymentRows(true));

    await waitFor(() => expect(result.current.rows).toHaveLength(4));
    expect(result.current.rows).toEqual([
      { id: 'm1', label: 'm1', kind: DeploymentKind.Model },
      { id: 'medium', label: 'medium', kind: DeploymentKind.Alias },
      { id: 'strong', label: 'strong', kind: DeploymentKind.Alias },
      { id: 'aliases/public/weak', label: 'weak', kind: DeploymentKind.Alias },
    ]);
    expect(getAliases).toHaveBeenCalledWith('platform/');
    expect(getAliases).toHaveBeenCalledWith('public/');
  });

  test('keeps a public and a platform alias of one bare name as two rows', async () => {
    stubAliases({ platform: [item('strong')], publicItems: [item('strong')] });

    const { result } = renderHook(() => useDeploymentRows(true));

    await waitFor(() => expect(result.current.rows.map((row) => row.id)).toEqual(['strong', 'aliases/public/strong']));
  });

  test('lists a name that the config file and the platform bucket both hold once', async () => {
    stubAliases({ config: ['strong'], platform: [item('strong')] });

    const { result } = renderHook(() => useDeploymentRows(true));

    await waitFor(() => expect(result.current.rows).toHaveLength(1));
  });

  test('skips a folder node', async () => {
    stubAliases({ publicItems: [item('team', DialFileNodeType.FOLDER), item('weak')] });

    const { result } = renderHook(() => useDeploymentRows(true));

    await waitFor(() => expect(result.current.rows.map((row) => row.label)).toEqual(['weak']));
  });

  test('still lists the other sources when one cannot be read', async () => {
    vi.mocked(useModelNames).mockReturnValue({ names: ['m1'], isLoading: false });
    vi.mocked(getConfigFileAliases).mockResolvedValue({ success: false, failure: 'unavailable' as never });
    vi.mocked(getAliases).mockImplementation(async (path: string) => {
      if (path === 'public/') throw new Error('unreachable');
      return [item('medium')];
    });

    const { result } = renderHook(() => useDeploymentRows(true));

    await waitFor(() => expect(result.current.rows.map((row) => row.id)).toEqual(['m1', 'medium']));
    expect(result.current.isLoading).toBe(false);
  });

  test('is loading while models are loading', () => {
    vi.mocked(useModelNames).mockReturnValue({ names: [], isLoading: true });

    const { result } = renderHook(() => useDeploymentRows(false));

    expect(result.current.isLoading).toBe(true);
  });
});

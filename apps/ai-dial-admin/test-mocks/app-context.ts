import { vi } from 'vitest';
import { SidebarPosition } from '@/src/components/Common/Sidebar/models';
import type { AppContextType } from '@/src/context/AppContext';
import type { FeatureFlags } from '@/src/models/feature-flags';
import { AccessMode, AdminAccess } from '@/src/models/user-access';

const sidebar = {
  show: false,
  content: null,
  position: SidebarPosition.Right,
  isTryOutOpen: false,
  showSidebar: vi.fn<AppContextType['sidebar']['showSidebar']>(),
  showTryOutSidebar: vi.fn<AppContextType['sidebar']['showTryOutSidebar']>(),
  closeTryOutSidebar: vi.fn<AppContextType['sidebar']['closeTryOutSidebar']>(),
  closeSidebar: vi.fn<AppContextType['sidebar']['closeSidebar']>(),
};

const spies = {
  toggleSidebar: vi.fn<AppContextType['toggleSidebar']>(),
  setEntityReadOnly: vi.fn<AppContextType['setEntityReadOnly']>(),
};

const createDefaultValue = (): AppContextType => ({
  sidebarOpen: false,
  sidebar,
  featureFlags: { deploymentsEnabled: true, adminApiEnabled: true } as FeatureFlags,
  userAccess: { mode: AccessMode.FULL, adminAccess: AdminAccess.FULL, units: [] },
  isReadOnlyAdmin: false,
  isFullAdmin: true,
  isUnitMode: false,
  canReadNamespace: () => true,
  canWriteAt: () => true,
  isEnableAuth: false,
  ...spies,
});

type AppContextOverrides = {
  [Key in keyof AppContextType]?: AppContextType[Key] extends object
    ? Partial<AppContextType[Key]> | AppContextType[Key]
    : AppContextType[Key];
};

let value = createDefaultValue();
let resolveOverrides: (() => AppContextOverrides) | undefined;

export const appContextModule = {
  useAppContext: vi.fn((): AppContextType => {
    if (!resolveOverrides) return value;
    const overrides = resolveOverrides();
    return { ...value, ...overrides, sidebar: { ...value.sidebar, ...overrides.sidebar } } as AppContextType;
  }),
};

export const appContextMock = {
  sidebar,
  ...spies,
  set(overrides: AppContextOverrides) {
    value = { ...value, ...overrides } as AppContextType;
  },
  setFeatureFlags(flags: Partial<FeatureFlags>) {
    value = { ...value, featureFlags: { ...value.featureFlags, ...flags } };
  },
  use(overrides: () => AppContextOverrides) {
    resolveOverrides = overrides;
  },
  reset() {
    [
      sidebar.showSidebar,
      sidebar.showTryOutSidebar,
      sidebar.closeTryOutSidebar,
      sidebar.closeSidebar,
      ...Object.values(spies),
    ].forEach((fn) => fn.mockReset());
    appContextModule.useAppContext.mockReset();
    value = createDefaultValue();
    resolveOverrides = undefined;
  },
};

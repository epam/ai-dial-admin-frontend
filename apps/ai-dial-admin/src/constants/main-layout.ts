export const CENTRAL_WINDOW_MIN_WIDTH = 800;

export const MAIN_MENU_ID = 'main-menu';

// local storage keys
export const LOCAL_STORAGE_CENTRAL_WINDOW_KEY = 'central-window-width';
export const LOCAL_STORAGE_SIDEBAR_OPEN_KEY = 'sidebar-open';

// icons
export const BASE_BUTTON_ICON_SIZE = 20;
export const BASE_BUTTON_ICON_PROPS = { size: BASE_BUTTON_ICON_SIZE, stroke: 2 };
export const MENU_ACTION_ICON_PROPS = { size: 16, stroke: 1.5 };
export const MENU_ICON_PROPS = { size: 20, stroke: 1.8 };
export const MENU_ICON_GRADIENT_ID = 'menu-icon-gradient';

// controls
export const CONTROL_WIDTH = 'large_tablet:w-[640px] desktop:w-[640px] large_desktop:w-[40%] max-w-full';
export const STANDARD_CONTROL_WIDTH = `w-full ${CONTROL_WIDTH}`;
export const LABELLED_FIELD_TOP_OFFSET = 'mt-6';
export const ENTITY_VIEW_CLASS_NAME = 'flex flex-col flex-1 min-h-0 w-full pb-14 lg:pb-0 relative';
export const ENTITY_VIEW_SCROLL_CLASS_NAME = 'flex-1 overflow-y-auto overflow-x-hidden min-h-0';
export const DETAIL_VIEW_SCROLL_CLASS_NAME = `${ENTITY_VIEW_SCROLL_CLASS_NAME} bg-layer-raised-subtle shadow-md rounded-tl-xl [&:not(:has(.detail-metadata,.detail-body,>.detail-page-json-editor))]:p-6 [&_.detail-metadata]:p-6 [&_.detail-metadata]:border-b-2 [&_.detail-metadata]:border-quaternary [&_.detail-body]:p-6 [&_.detail-body]:mt-0`;
export const CONTROL_WITH_BUTTON_WIDTH = `flex-1 ${CONTROL_WIDTH}`;

export const SELECT_ENTITY_HEADER_CLASS = 'flex flex-row gap-3 divide-x divide-primary lg:h-[35px]';
export const SELECT_ENTITY_MOBILE_HEADER_CLASS = 'fixed bottom-0 left-0 right-0 h-[62px] bg-layer-sunken px-6';
export const SELECT_ENTITY_MOBILE_HEADER_BUTTONS_CLASS = 'w-1/2 flex justify-center';

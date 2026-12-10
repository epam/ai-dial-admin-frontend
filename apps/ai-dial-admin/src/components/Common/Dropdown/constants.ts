/**
 * The ui-kit 2.0 floating surface and menu row, restated for a kit `Dropdown` whose overlay is custom content
 * (`renderOverlay`) rather than kit `MenuItem`s: those classes live in a ui-kit module the package does not
 * export.
 */

/**
 * `listClassName` for such a `Dropdown`. The `Dropdown` already paints its floating container — `rounded
 * bg-control-neutral shadow` — so a nested surface only ever shows through at the corners. The 2.0 look
 * replaces that container's own classes, which is why each one is forced.
 */
export const DROPDOWN_SURFACE_CLASS = '!rounded-xl p-1 !shadow-md ![background-color:var(--bg-layer-raised, #fcfcfc)]';

/** The geometry and hover of `overlayItemClassName`, the row every 2.0 `MenuItem` — and so every `Select` option — is. */
export const DROPDOWN_ROW_CLASS = 'flex h-[40px] items-center rounded-lg px-3 hover:bg-control-accent-alpha-hover';

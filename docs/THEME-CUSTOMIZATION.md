# Theme Customization

You can tailor the appearance of your application using **themes** - a collection of static resources including images, fonts, and colors. AI DIAL Admin provides two pre-set themes - light (which is the default theme) and dark. However, you can deploy a specific service that allows you to modify the default themes or create and configure your own custom themes. This independent service allows you to alter themes without having to rebuild the the application Docker image.

**Note**: the application picks up theme changes on its own, without a restart. See [Caching](#caching) for how long that takes.

> Refer to [AI DIAL Chat Themes](https://github.com/epam/ai-dial-chat-themes) to learn how to deploy and configure a special server for application themes.

## Configuration

If you want to use any other than default themes, deploy `ai-dial-chat-themes` and create custom configurations.

When this service is deployed, provide a `THEMES_CONFIG_URL` environment variable in the AI DIAL Admin configuration containing the absolute HTTP or HTTPS URL to your nginx server with themes (can be both public and private). This ensures that the application fetches the configuration file with themes during loading. If the environment variable is missing or invalid, [default themes and model icons](https://github.com/epam/ai-dial-chat-themes/blob/development/static/config.json) will be applied.

```bash
THEMES_CONFIG_URL=https://your-config-host.com
```

After setting the `THEMES_CONFIG_URL` environment variable, you can [add and customize themes](https://github.com/epam/ai-dial-chat-themes/blob/development/static/config.json).

Every theme in a custom config must define both color token sets: the legacy one (`bg-layer-0`…`bg-layer-4`, `controls-*`) and the ui-kit 2.0 one (`bg-layer-base`, `bg-layer-raised`, `bg-layer-sunken`, `bg-control-*`, `text-control-*`, `stroke-*`, `bg-gradient-*`, `shadow-*`). A token the config leaves out falls back to a value compiled into the app or into ui-kit, and ui-kit's fallbacks are light, so a dark theme missing the 2.0 set shows light controls.

The shadows follow the chat's scale and read the same variables: `shadow-xs` paints one halo from `shadow-xs-1`; `shadow-sm` and `shadow-md` paint a drop from `shadow-sm-2` / `shadow-md-2` and a tight halo from `shadow-sm-1` / `shadow-md-1`; `shadow-lg` paints one layer from `shadow-lg`. A theme that still sets the single `shadow-sm` / `shadow-md` colour keeps it on the drop layer, and `shadow-xs-2` is no longer read.

> Please note that after making modifications, you need to redeploy the server with themes for the changes to take effect.

## Code editors and charts

Code editors (JSON, diff, logs, SQL) and charts cannot read CSS variables, so the application hands them the colors of the active theme directly. They follow any theme the config serves, whatever its id.

- **Dark or light.** A theme counts as dark when its base surface (`bg-layer-base`, or the legacy `bg-layer-1`) is dark. This decides the editor's own menus, search box and scrollbars, and which built-in set fills a missing color. A theme without a base surface counts as light.
- **Missing color.** A color the theme leaves out, or gives in a format other than six- or eight-digit hex (`#RRGGBB`, `#RRGGBBAA`), comes from the built-in dark or light set, for that color only. With no theme config at all, editors and charts use the built-in light set, like the rest of the page.
- **Editor background.** Every code editor uses one surface: `bg-layer-raised` on a dark theme, `bg-layer-sunken` on a light one.

A code editor reads these tokens:

| Token                                                    | Used for                                      |
| -------------------------------------------------------- | --------------------------------------------- |
| `text-primary`                                           | Plain text, punctuation, cursor               |
| `text-accent-secondary`                                  | JSON keys, variables, SQL functions           |
| `text-accent`                                            | Strings                                       |
| `text-visual-violet-1`                                   | Brackets, quoted identifiers                  |
| `text-error`                                             | Unmatched bracket                             |
| `text-visual-brown-2`                                    | Numbers                                       |
| `text-warning`                                           | Keywords (`true`, `false`, `null`, SQL words) |
| `text-control-disable-primary`                           | Comments, line numbers                        |
| `bg-accent-primary`                                      | Selection                                     |
| `stroke-primary`                                         | Scrollbar                                     |
| `bg-success`, `bg-error`, `text-success`, `stroke-error` | Added and removed text in a diff              |

Charts take their text, line, surface and status colors (success, warning, error) from the same theme, under the same two rules.

## Caching

AI DIAL Admin caches the theme for 30 minutes, so the themes server is not queried on every page load:

- **On the server**, the theme configuration, the image list and the images are kept for 30 minutes. The first page load after that window still gets the cached copy and refreshes it in the background, so new colors appear within about 30 minutes plus one page load.
- **In the browser**, theme images (logos, favicon, default model and addon icons) are kept for 30 minutes. For a day after that the browser shows its copy and checks for a newer one in the background. Together with the server cache, a changed image can take up to about an hour plus one page load to appear.

The server cache is kept on disk, so restarting the application process does not clear it; a new container starts with an empty cache.

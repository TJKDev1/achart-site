---
order: 4
description: Change AChart at eight levels, from preferences to a whole new UI.
---

# Customizing

## Levels

Each level includes the ones before it.

| Level | Name            | What you change                                                                             |
| ----- | --------------- | ------------------------------------------------------------------------------------------- |
| 0     | Preferences     | Theme, density, language, time zone, candle colours, number formats                         |
| 1     | Design tokens   | Every colour, font, size, radius and spacing, for the app or one chart or panel             |
| 2     | Object settings | Inputs, style and visibility of every indicator, drawing and series; templates              |
| 3     | Layout          | Docking, toolbars, windows, link groups, key bindings, menus                                |
| 4     | No-code logic   | Alerts, "when X do Y" automations, conditional colours                                      |
| 5     | Scripting       | [ChartScript](/docs/build/chartscript/language/), with AI help                              |
| 6     | Plugins         | [Plugins](/docs/build/plugins/first-plugin/) for charts, tools, panels, sources and brokers |
| 7     | Shells          | A whole different UI on the same plugins                                                    |

At every level you can:

- **Inspect.** Right-click a pixel to see the plugin, setting and theme token that drew it.
- **Reset.** Each setting resets to its own default, and safe mode starts the app without any
  of your changes.
- **Share.** Each theme, layout, study set, script or plugin is one file or folder.

## Files you can share

Themes, presets, layouts and study sets are files of values in your workspace folder, all in one
readable format. A shared file never installs a plugin, runs code or touches the app's own
screens. Importing one shows what it changes and what it needs first, and you can undo it.

When a plugin's settings change in an update, your values carry over. A value that no longer fits
goes back to its default, and the app tells you which ones did.

---
order: 5
description: What a plugin may do in AChart, and how you decide.
---

# Plugins and permissions

Charts, indicators, drawing tools, panels, data sources and brokers are all plugins. The ones that
come with AChart use the same plugin interface as anyone else's.

## The sandbox

A plugin is a WebAssembly module. It runs with a budget of work per call and stops when the budget
runs out, and it can only reach the network, your files or your accounts through the app, with
your permission.

## Permissions

When you install a plugin, the app lists what it asks for in plain words. When it updates, the app
shows only what changed. The plugin manager lists every plugin with its permissions, CPU and memory
use and logs, and lets you disable or remove it.

If a plugin stops, for example because it ran out of its budget, the app says which one and offers
to restart or disable it.

## The app's own screens

Permission prompts, order confirmations, key entry and the plugin manager are drawn by the app on
a layer above every plugin, and they carry your trust mark. A plugin can't draw there.

## Removing plugins

You can remove the indicators, drawing tools, panels and exchanges that come with AChart. A plugin
others depend on shows what will break first. The shell and the default chart series can only be
replaced, because the app needs one of each. **Restore defaults** brings back the original set.

To write your own, start with [your first plugin](/docs/build/plugins/first-plugin/).

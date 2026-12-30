# Lexy Client Fabric mod

Target: Minecraft Java 1.21.4 · Java 21 · Fabric Loader · Fabric API.

## Build

Requires Gradle 8.12.1+ and JDK 21:

```bash
gradle build
```

The distributable is generated under `build/libs/`. Use the JAR without the `-sources` suffix in the launcher's `mods/` directory.

## Implemented in this baseline

- Client entrypoint and persistent JSON config in `config/lexyclient.json`.
- Mixin interception for vanilla title and pause screens, independently controlled in Appearance.
- Right Shift opens the module menu by default. The key is also exposed in Minecraft Controls.
- Module base class with separate render/tick activation lists. Disabling a module removes it from those lists and calls `onDisable`.
- HUD modules: Armor Bar, Armor Status, Attack Indicator, Autohide HUD, Camera, Animations, Boss Bar, Block Overlay, Auto Text, Backups and UHC Overlay.
- Per-module x/y/scale/color/favorite/enabled settings and a dedicated configuration screen.

Some requested modules are starting HUD indicators, not full replacements for vanilla systems: item-animation replacement, automatic rotating world backups, cosmetics and remote store integration remain future work.

# Implementation Plan - Smart TV Starter

## Problem Statement

The repo is only a README. Build a from-zero starter that compiles one TypeScript React codebase into a Samsung Tizen `.wgt` and an LG webOS `.ipk`, using the official manifest and CLI layouts, with a shared shell, unit tests, Playwright coverage, and install scripts for an already-running emulator or developer-mode TV.

## Requirements

- One `package.json`. Platform-specific scripts, not npm workspaces or Turborepo.
- Shared code as source libraries (`src/shared/ui`, `src/shared/platform`) used by two app entries (`src/apps/tizen`, `src/apps/webos`) so the shells can diverge later.
- TypeScript, React 19, and current Vite.
- Shell only: 1920×1080 stage, D-pad focus, Back, platform name on screen. No home rail or video player.
- One custom visual system. Where the Samsung TV design principles and the LG TV layout rules differ, follow the stricter rule (type size, focus contrast, hit target, safe area). The same focus ring is used for D-pad focus and webOS pointer hover.
- Engine floor is 2020 so that current TVs keep working. Tizen `required_version` is `5.5`. webOS has no minimum-OS field. Do not call Luna or `webapis` added after webOS 5 / Tizen 5.5.
- Vitest for logic. Playwright in current Chromium at 1920×1080 with remote-key simulation. A static scan guards the production bundle against syntax newer than Chrome 68. Playwright does not drive the TV VMs.
- `package:*` and `install:*` call `tizen` and `ares-*`. If a CLI is missing, the script exits non-zero and prints the official install steps. SDKs are not assumed to be installed.
- Placeholder ids: Tizen package `stvstarter` (Tizen requires exactly 10 characters) and application `stvstarter.Starter`. webOS app id `com.smarttv.starter`.

## Background

- Samsung web apps are a `config.xml` plus `index.html`, built with Tizen Studio and the `tizen` CLI. Arrow keys are 37–40, Enter is 13, Back is 10009. Register keys with `tizen.tvinputdevice` and the `tv.inputdevice` privilege. From the home screen, Back must open an exit confirmation. Exit with `tizen.application.getCurrentApplication().exit()`.
  - https://developer.samsung.com/smarttv/develop/getting-started/creating-tv-applications.html
  - https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html
  - https://developer.samsung.com/smarttv/develop/guides/fundamentals/terminating-applications.html
  - https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html
- webOS TV web apps are `appinfo.json`, `icon.png`, `largeIcon.png`, `index.html`, and a vendored `webOSTV.js`, produced by `ares-generate -t basic` and packed with `ares-package`. The simulator is `ares-launch -s <version>`. Back is keyCode 461. Set `disableBackHistoryAPI` so the app handles Back. `webOSTV.js` is the supported library from webOS TV 4.0 upward.
  - https://webostv.developer.lge.com/develop/getting-started/build-your-first-web-app
  - https://webostv.developer.lge.com/develop/tools/cli-dev-guide
  - https://webostv.developer.lge.com/develop/references/webostvjs-introduction
  - https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine
- Enact and Limestone are LG's React widget stack, and Samsung CAPH is a legacy jQuery/Angular template. Neither fits a single React package with two CLI outputs.
- Chrome 68 lacks several APIs that a current React bundle may call (`Object.fromEntries`, `globalThis`, `queueMicrotask`, `String.prototype.replaceAll`, `Array.prototype.flat`, `Promise.allSettled`). Syntax can be downleveled with Vite `build.target: 'chrome68'`. Those runtime APIs need polyfills. Latest TVs run this older target because the manifest sets a minimum, not a maximum.

## Proposed Solution

```mermaid
flowchart LR
  shared["src/shared ui + platform"]
  tizenApp["src/apps/tizen"]
  webosApp["src/apps/webos"]
  shared --> tizenApp
  shared --> webosApp
  tizenApp --> viteT["vite build chrome68"]
  webosApp --> viteW["vite build chrome68"]
  viteT --> distT["dist/tizen + config.xml"]
  viteW --> distW["dist/webos + appinfo.json + webOSTV.js"]
  distT --> wgt["tizen package .wgt"]
  distW --> ipk["ares-package .ipk"]
  wgt --> tizenDev["tizen install on emulator or TV"]
  ipk --> webosDev["ares-install on emulator or TV"]

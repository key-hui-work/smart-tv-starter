# Implementation Plan - Smart TV Starter

## Problem Statement

The repo is only a README. Build a from-zero starter that compiles one TypeScript React codebase into a Samsung Tizen `.wgt` and an LG webOS `.ipk`, using the official manifest and CLI layouts, with a shared shell, unit tests, Playwright coverage, and install scripts for an already-running emulator or developer-mode TV.

## Requirements

- One `package.json`. Platform-specific scripts, not npm workspaces or Turborepo. npm, with `package-lock.json` committed. `engines.node` matches the Node version current Vite requires.
- Shared code as source (`src/shared/ui`, `src/shared/platform`) used by two app entries (`src/apps/tizen`, `src/apps/webos`) so the shells can diverge later.
- Shared UI depends on a platform interface. It does not import either adapter. Each entry passes its adapter in. Platform globals (`tizen`, `webOS`) are typed inside the adapter module, not as ambient types, so one app cannot call the other platform by accident.
- TypeScript (`strict`, `noEmit`), React 19, and current Vite. `tsconfig` `target` is not the bundle target and must not be used as the engine floor.
- Shell only: a 1920×1080 stage scaled to the viewport, D-pad focus, Back, platform name on screen. No home rail or video player. No client-side router. A later router must be memory or hash, because the device has no server.
- One custom visual system, no Tailwind and no UI kit. Where the Samsung TV design principles and the LG TV layout rules differ, follow the stricter published rule. The chosen type size, focus contrast, hit target, and safe area live only in `src/shared/ui/tokens.css`, each with a comment citing the source. LG's safe area is a 20px margin ([overscan](https://webostv.developer.lge.com/develop/guides/overscan)). Samsung publishes no stricter inset, so 20px is the floor until one is sourced. Samsung requires every selectable item to be reachable with the four direction keys, aligned on a grid rather than diagonally, so focus is a one-dimensional list.
- The same focus ring is used for D-pad focus and webOS pointer hover. It is a `[data-focused]` attribute, not `:focus-visible` (Chrome 86). The key listener is on `window`, so Back works when nothing is focused.
- Engine floor is 2020 so that current TVs keep working. The stricter engine is webOS TV 5, Chromium 68. Tizen 5.5 is Chromium 69. Tizen `required_version` is `5.5`. webOS has no minimum-OS field. Do not call Luna or `webapis` added after webOS 5 / Tizen 5.5.
- Vitest for logic. Playwright in current Chromium at 1920×1080 with remote-key simulation. One spec, two dev servers. Playwright does not drive the TV VMs and is not evidence that the bundle runs on Chromium 68.
- A static scan of the production bundle fails the build on syntax Chrome 68 cannot parse. CSS bans are scanned the same way.
- `package:*` and `install:*` call `tizen` and `ares-*`. If a CLI is missing, the script exits non-zero and prints the official install steps. If the Tizen CLI is present but `TIZEN_SECURITY_PROFILE` is unset or not in `tizen security-profiles list`, the script exits non-zero and prints the certificate steps. SDKs are not assumed to be installed. Device names and the profile come from the environment, never from the script.
- Placeholder ids: Tizen package `stvstarter` (Tizen requires exactly 10 characters) and application `stvstarter.Starter`. webOS app id `com.smarttv.starter`. Both manifest versions are `package.json`'s `version`, which must be `x.y.z`.

## Background

- Samsung web apps are a `config.xml` plus `index.html`, built with Tizen Studio and the `tizen` CLI. Arrow keys are 37–40, Enter is 13, Back is 10009. Register Back with `tizen.tvinputdevice.registerKey('Back')` and the `http://tizen.org/privilege/tv.inputdevice` privilege. From the shell, Back opens an exit confirmation. Back while the confirmation is open dismisses it. Confirming calls `tizen.application.getCurrentApplication().exit()`.
  - https://developer.samsung.com/smarttv/develop/getting-started/creating-tv-applications.html
  - https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html
  - https://developer.samsung.com/smarttv/develop/guides/fundamentals/terminating-applications.html
  - https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html
  - https://developer.samsung.com/smarttv/design/ux-checklist.html
- webOS TV web apps are `appinfo.json`, `icon.png` (80×80), `largeIcon.png` (130×130), `index.html`, and a vendored `webOSTV.js`, produced with the `ares-*` CLI and packed with `ares-package`. Back is keyCode 461. Set `disableBackHistoryAPI` so the app handles Back. Exit with `webOS.platformBack()`. `webOSTV.js` is the supported library from webOS TV 4.0 upward and is loaded as a classic script, not an ES module.
  - https://webostv.developer.lge.com/develop/getting-started/build-your-first-web-app
  - https://webostv.developer.lge.com/develop/tools/cli-dev-guide
  - https://webostv.developer.lge.com/develop/references/webostvjs-introduction
  - https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine
- Enact and Limestone are LG's React widget stack, and Samsung CAPH is a legacy jQuery/Angular template. Neither fits a single React package with two CLI outputs.
- Current Vite's default `build.target` is `baseline-widely-available` (Chrome 111 for this major). It does not read browserslist when transforming JS. The JS transform is Oxc. Set `build.target` and `build.cssTarget` to `chrome68`. Chrome 68 already has ES modules, dynamic `import`, and `import.meta`, so `@vitejs/plugin-legacy` is not used. It would emit a second bundle the TV does not need.
- `build.target` downlevels syntax only. Chrome 68 lacks `Object.fromEntries`, `globalThis`, `queueMicrotask`, `String.prototype.replaceAll`, `Array.prototype.flat`, and `Promise.allSettled`. Those are a hand-written classic script, `src/polyfills.js`, listed in each `index.html` before the module entry so they run before React. Each addition carries a comment with the Chrome version that shipped it. React 19 is a required dependency, but the first proof is a production render plus the engine scan, not the shell. New missing calls found there are added to `src/polyfills.js`.
- CSS is not downleveled to older features. Do not author `:focus-visible`, flex or grid `gap`, `aspect-ratio`, `:is`, `:where`, `clamp`, `inset`, or `dvh`/`svh`/`lvh`. Use margins and px. System fonts only. Do not bundle a webfont.
- Packaged apps are not served from `/`. Vite `base` is `'./'`. An absolute `/assets/` path is a blank screen on device and still passes Playwright.

## Proposed Solution

```mermaid
flowchart LR
  shared["src/shared ui + platform interface"]
  tizenApp["src/apps/tizen"]
  webosApp["src/apps/webos"]
  tizenAdapter["platform/tizen.ts"]
  webosAdapter["platform/webos.ts"]
  shared --> tizenApp
  shared --> webosApp
  tizenAdapter --> tizenApp
  webosAdapter --> webosApp
  tizenApp --> vite["one vite config, target chrome68, base ./"]
  webosApp --> vite
  vite --> distT["dist/tizen"]
  vite --> distW["dist/webos"]
  platforms["manifests, icons, webOSTV.js, version inject"] --> distT
  platforms --> distW
  distT --> scan["engine scan and manifest check"]
  distW --> scan
  distT --> wgt["tizen package .wgt"]
  distW --> ipk["ares-package .ipk"]
  wgt --> tizenDev["tizen install on emulator or TV"]
  ipk --> webosDev["ares-install on emulator or TV"]
```

### Layout

```
package.json
package-lock.json
tsconfig.json
vite.config.ts
vitest.config.ts
playwright.config.ts
.env.example
src/polyfills.js
src/shared/platform/types.ts
src/shared/platform/tizen.ts
src/shared/platform/webos.ts
src/shared/ui/Shell.tsx
src/shared/ui/focus.ts
src/shared/ui/back.ts
src/shared/ui/tokens.css
src/apps/tizen/index.html
src/apps/tizen/main.tsx
src/apps/webos/index.html
src/apps/webos/main.tsx
platforms/tizen/config.xml
platforms/tizen/icon.png          # 117×117
platforms/webos/appinfo.json
platforms/webos/icon.png          # 80×80
platforms/webos/largeIcon.png     # 130×130
platforms/webos/webOSTV.js
platforms/webos/webOSTV.SOURCE    # upstream URL, version, sha256
scripts/build.mjs
scripts/package.mjs
scripts/install.mjs
scripts/check-engine.mjs
scripts/check-manifests.mjs
tests/unit/
tests/e2e/shell.spec.ts
```

ESLint forbids `src/shared` from importing `src/apps`, and forbids either entry from importing the other adapter. The browser needs no third adapter: each adapter no-ops `registerKeys` and `exit` when its global is missing, so dev and Playwright run without an SDK.

### Build

One `vite.config.ts`. `TV_PLATFORM=tizen|webos` selects the app root, the Rollup input, and `dist/<platform>`. Do not use Vite's `--mode` for the platform. Mode stays development versus production. Do not add a second Vite config.

`build:*` runs Vite and then copies that platform's manifest, icons, and (webOS only) `webOSTV.js` into `dist/<platform>`. The copy sets `version` from `package.json`. Source maps are off. `dist/`, `*.wgt`, and `*.ipk` are not committed.

`check:engine` parses every emitted `.js` file as ES2019, which rejects optional chaining, nullish coalescing, and logical assignment. BigInt literals are legal on Chrome 68 and are allowed. The script also rejects the banned CSS listed above in emitted stylesheets. Oxc warnings for syntax it cannot lower fail the build.

`check:manifests` reads the copied manifests and the PNG IHDR bytes. It fails unless all of these hold:

- Tizen `package` is exactly 10 characters and equals `stvstarter`. Application id is `stvstarter.Starter`. `required_version` is `5.5`. Privilege `http://tizen.org/privilege/tv.inputdevice` is present. Content src is `index.html`. Icon is 117×117.
- webOS `id` is `com.smarttv.starter`, `main` is `index.html`, `disableBackHistoryAPI` is true, icon is 80×80, large icon is 130×130, and `webOSTV.js` matches the sha256 in `webOSTV.SOURCE`.
- Both versions equal `package.json` `version`.
- Built HTML references `./` assets, not `/assets/`, and the webOS HTML loads `webOSTV.js` as a classic script. The Tizen HTML does not.

A bundle grep fails if `dist/webos` contains `tizen.` or `dist/tizen` contains `webOS`.

### Shell behavior

The stage is a fixed 1920×1080 box, scaled with `transform` to fit the viewport. Playwright at 1920×1080 has scale 1.

The stage shows the platform name and two focusable controls in a row, so direction keys have something to move. Enter activates the focused control. Back from the stage opens the exit confirmation. Left and Right move between Stay and Exit. Enter on Exit calls `platform.exit()`. Enter on Stay, or Back, closes the dialog. Hover on the webOS build sets the same `[data-focused]` attribute as D-pad focus.

### Scripts

Logic lives in `scripts/*.mjs`. `package.json` only forwards arguments.

| Script                                | Behavior                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------- |
| `dev:tizen`, `dev:webos`              | Vite dev for that entry                                                     |
| `build:tizen`, `build:webos`, `build` | Production build, copy manifests, then `check:engine` and `check:manifests` |
| `test`                                | Vitest                                                                      |
| `test:e2e`                            | Playwright, both platforms                                                  |
| `package:tizen`, `package:webos`      | `tizen package` / `ares-package` on `dist/<platform>`                       |
| `install:tizen`, `install:webos`      | Install the built package onto the named device                             |

`.env.example` lists `TV_PLATFORM`, `TIZEN_DEVICE`, `WEBOS_DEVICE`, and `TIZEN_SECURITY_PROFILE`. A missing `tizen` binary prints the Tizen Studio install steps. A missing `ares-package` or `ares-install` prints the webOS CLI install steps. Packaging and install are opt-in. CI does not run them.

### Tests

Vitest covers the focus list, the Back state machine, both key maps (Back 10009 and 461, arrows 37–40, Enter 13), and the version/`stvstarter` length rules.

Playwright uses one `shell.spec.ts` and two projects. `pressRemote(page, 'Back', platform)` dispatches the platform keyCode, because `keyboard.press` cannot produce Back. An init script stubs `window.tizen` or `window.webOS` before load. Assertions are the platform name, `[data-focused]` movement, the confirmation, `registerKey('Back')` on Tizen, and `exit` on confirm. The webOS project also moves focus by hover. No screenshot baselines.

### Build order

1. Tooling, the polyfill script, one Vite config, and an empty React 19 render for both entries. `build` and `check:engine` are green before any shell UI.
2. Platform interface, both adapters, manifest copy, and `check:manifests`.
3. Shell, tokens, focus, and Back, with Vitest.
4. Playwright across both servers.
5. `package:*` and `install:*`, including the missing-CLI and missing-profile exits.

### Out of scope

Home rail, video playback, Luna services, any `webapis` beyond key registration and application exit, Enact, CAPH, npm workspaces, Turborepo, `@vitejs/plugin-legacy`, screenshot baselines, starting emulator VMs, and store submission assets (Seller Office screenshots, LG seller icons beyond the two package icons).

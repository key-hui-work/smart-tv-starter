# Implementation Plan

## Overview

Build the smart TV starter in the order from the design: one npm package, a Chrome 68 Vite build for Tizen and webOS in `dev`, `stg`, and `prod`, polyfills and the engine scan, platform adapters and manifests, the shell and its property tests, Playwright on both `dev` servers, then opt-in package and install scripts. Checkpoints stop the sequence until the six builds, the unit suite, the browser suite, and the fake-CLI scripts pass.

## Tasks

- [ ] 1. Scaffold the npm package, TypeScript, and ignore rules
  - Create `package.json` for a single npm package with `version` `1.0.0`, `engines.node` set to `^20.19.0 || >=22.12.0`, and dependencies on React 19 and React DOM 19. Add devDependencies for Vite 8, `@vitejs/plugin-react`, TypeScript, Vitest, Playwright, fast-check, Acorn, ESLint, and `typescript-eslint`. Do not add Tailwind, a UI kit, Enact, CAPH, `@vitejs/plugin-legacy`, npm workspaces, or Turborepo.
  - Generate `package-lock.json` with npm. Add `tsconfig.json` with `strict`, `noEmit`, `jsx: react-jsx`, `moduleResolution: bundler`, `target: ESNext`, and `lib: ["ES2022", "DOM"]`.
  - Ignore `dist/`, `*.wgt`, and `*.ipk`. Ignore `.env.*` except `.env.example`, `.env.dev`, `.env.stg`, and `.env.prod`. Add `.env.example` listing `TV_PLATFORM`, `TV_ENV`, `TIZEN_DEVICE`, `WEBOS_DEVICE`, and `TIZEN_SECURITY_PROFILE`. Commit `.env.dev`, `.env.stg`, and `.env.prod` with `VITE_APP_ENV` set to `dev`, `stg`, and `prod`.
  - Add scripts `test` (`vitest run`), `test:e2e` (`playwright test`), and `lint` (`eslint .`), plus a `vitest.config.ts` that can load the later unit tests.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.15, 3.16, 3.19, 3.20, 7.11, 7.12, 7.13, 7.14, 12.12, 13.1_

- [ ] 2. Create the Vite app entries and the Chrome 68 polyfill
  - [ ] 2.1 Add one Vite config and an empty React render for each platform
    - Add `vite.config.ts` that reads `TV_PLATFORM` and the Vite mode, and throws unless the platform is `tizen` or `webos` and the mode is `dev`, `stg`, or `prod`. Set `root` and `build.rolldownOptions.input` to that app's `index.html`, `outDir` to `dist/<platform>/<mode>`, `envDir` to the repo root, `base` to `./`, `build.target` and `build.cssTarget` to `chrome68`, `build.sourcemap` to false, and `build.modulePreload.polyfill` to false. Use `@vitejs/plugin-react`. Do not add a second Vite config and do not select the platform with Vite mode.
    - Add `src/apps/tizen/index.html`, `src/apps/tizen/main.tsx`, `src/apps/webos/index.html`, and `src/apps/webos/main.tsx` with an empty React 19 mount and no router, home rail, or video element. Add `dev:tizen` and `dev:webos` in mode `dev`, plus `dev:tizen:stg`, `dev:tizen:prod`, `dev:webos:stg`, and `dev:webos:prod`.
    - _Requirements: 2.1, 2.2, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 3.14, 3.17, 3.18, 6.7, 6.8, 6.9, 6.10, 6.11, 12.1, 12.2, 12.39, 12.40, 12.41, 12.42_
  - [ ] 2.2 Load `src/polyfills.js` as a classic script before each module entry
    - Implement guarded polyfills for `Object.fromEntries`, `globalThis`, `queueMicrotask`, `Promise.allSettled`, `String.prototype.replaceAll`, and `Array.prototype.flat`, each with a comment naming the Chrome version from the design. Serve and emit `./polyfills.js` from the Vite plugin, and reference it from both `index.html` files with a classic script tag before the module entry.
    - Add vm example tests that `globalThis` and `queueMicrotask` appear after the script runs in a realm where they were removed.
    - _Requirements: 4.1, 4.2, 4.4, 4.5, 4.9_

- [ ] 3. Property-test the polyfill oracles
  - [ ] 3.1 Property 5: Object.fromEntries round trip
    - Add one fast-check test with at least 100 runs for the `Object.fromEntries` round trip in the design. Do not cover another property in this test.
    - _Requirements: 4.3_
  - [ ] 3.2 Property 6: String replaceAll reference
    - Add one fast-check test with at least 100 runs for the `replaceAll` split/join reference in the design, excluding replacements that contain `$`. Do not cover another property in this test.
    - _Requirements: 4.6_
  - [ ] 3.3 Property 7: Array.flat reference
    - Add one fast-check test with at least 100 runs for one-level `Array.prototype.flat` against the reference flattener in the design. Do not cover another property in this test.
    - _Requirements: 4.7_
  - [ ] 3.4 Property 8: Promise.allSettled reference
    - Add one fast-check test with at least 100 runs for ordered `Promise.allSettled` settlement in the design. Do not cover another property in this test.
    - _Requirements: 4.8_

- [ ] 4. Scan production output and wire it into the build
  - Add `scripts/lib.mjs` and `scripts/check-engine.mjs`. `scanJavaScript` parses with Acorn `ecmaVersion: 2021` and rejects optional chaining, nullish coalescing, logical assignment, numeric separators, and parse errors, while allowing BigInt literals. `scanCss` rejects the banned CSS features from the design.
  - Fail the scan when emitted app JavaScript calls a Chrome 68-missing API from the design denylist unless `src/polyfills.js` defines that name. Grep `src` so Luna calls and `webapis` uses other than Tizen key registration and application exit fail the check.
  - Add `scripts/build.mjs` so `build`, `build:tizen`, `build:webos`, and the six `build:<platform>:<env>` scripts only forward to it. The script runs Vite `build()` for each requested platform and Build Env, with a logger that fails on an Oxc cannot-lower warning, then runs the engine scan on `dist/<platform>/<env>`. `build:tizen` and `build:webos` build `dev`, `stg`, and `prod`. `build` builds all six. It must not call the package or install scripts.
  - _Requirements: 1.7, 1.8, 4.10, 4.11, 4.12, 11.6, 12.3, 12.4, 12.5, 12.6, 12.7, 12.33, 12.34, 12.35, 12.36, 12.37, 12.38_

- [ ] 5. Property-test the engine scan
  - [ ] 5.1 Property 9: Engine syntax gate
    - Add one fast-check test with at least 100 runs for the allowed grammar, bigint acceptance, and rejection of optional chaining, `??`, and logical assignment. Do not cover another property in this test.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_
  - [ ] 5.2 Property 10: Banned CSS gate
    - Add one fast-check test with at least 100 runs that accepts the safe CSS grammar and rejects each banned insertion from the design. Do not cover another property in this test.
    - _Requirements: 11.7, 11.8, 11.9, 11.10, 11.11, 11.12, 11.13_

- [ ] 6. Checkpoint: all six device builds pass the engine scan
  - Run `npm run build` and confirm `dist/tizen/dev`, `dist/tizen/stg`, `dist/tizen/prod`, `dist/webos/dev`, `dist/webos/stg`, and `dist/webos/prod` exist, the engine scan passes for each, and the build did not invoke `tizen` or `ares-*`.
  - _Requirements: 12.3, 12.4, 12.5, 12.6, 12.7_

- [ ] 7. Add platform adapters and import boundaries
  - [ ] 7.1 Implement the platform interface and both adapters
    - Add `Platform` in `src/shared/platform/types.ts`. Implement `tizen.ts` and `webos.ts` with the globals typed only inside those modules. `registerKeys` on Tizen calls `tizen.tvinputdevice.registerKey('Back')` when `tizen` exists. `exit` calls `tizen.application.getCurrentApplication().exit()` or `webOS.platformBack()` when that global exists, and both methods return when the global is missing. webOS `registerKeys` stays a no-op.
    - Pass the matching adapter from each `main.tsx` and call `registerKeys()` before render. Show the names `Tizen` and `webOS`. Add example tests for present and missing globals. Do not add `declare global` or `interface Window`.
    - _Requirements: 2.3, 2.4, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 5.12, 5.13, 5.14_
  - [ ] 7.2 Fail lint on crossed imports
    - Add `eslint.config.js` zones so `src/shared` cannot import `src/apps`, shared UI cannot import either adapter, and neither app can import the other adapter or the other app. Forbid `declare global` and `interface Window` under `src`. Add fixture checks that the forbidden imports fail lint and the real entries pass.
    - _Requirements: 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11_

- [ ] 8. Copy manifests and check the packaged output
  - [ ] 8.1 Add manifests, icons, webOSTV.js, and the versioned copy step
    - Add `platforms/tizen/config.xml` with package `stvstarter`, application id `stvstarter.Starter`, `required_version` `5.5`, content `index.html`, the `tv.inputdevice` privilege, and the Tizen TV profile. Add `platforms/webos/appinfo.json` with id `com.smarttv.starter`, `main` `index.html`, `disableBackHistoryAPI` true, and no minimum-OS field.
    - Commit a 117×117 Tizen icon, an 80×80 webOS icon, and a 130×130 webOS large icon. Vendor the webOS TV 4.0+ `webOSTV.js` and record its URL, version, and sha256 in `platforms/webos/webOSTV.SOURCE`.
    - Extend the build copy so each `dist/<platform>/<env>` receives its manifest and icons, webOS also receives `webOSTV.js`, both manifest versions are rewritten from `package.json`, and the app title is `Smart TV Starter DEV`, `Smart TV Starter STG`, or `Smart TV Starter`. Keep the package ids `stvstarter` and `com.smarttv.starter` for every env. Load `./webOSTV.js` as a classic script only from the webOS HTML.
    - _Requirements: 4.13, 4.14, 9.8, 9.9, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 10.11, 10.12, 10.14, 10.17, 10.18, 10.19, 10.20, 10.21_
  - [ ] 8.2 Implement the manifest check and its fixture tests
    - Add `scripts/check-manifests.mjs` and call it from `scripts/build.mjs` after the engine scan. Fail when a copied manifest, IHDR size, version, privilege, app title, classic `webOSTV.js` tag, or hash violates the identity rules. Fail on a `/assets/` URL, on `tizen.` inside any `dist/webos/<env>`, and on `webOS` inside any `dist/tizen/<env>`. Accept relative `./` asset URLs. Cover the fixed identity cases with example fixtures, not a new property.
    - _Requirements: 11.14, 11.17, 11.18, 11.19, 11.20_

- [ ] 9. Property-test manifest helpers
  - [ ] 9.1 Property 11: Relative asset URLs
    - Add one fast-check test with at least 100 runs for `./assets/<name>` acceptance and `/assets/<name>` rejection. Do not cover another property in this test.
    - _Requirements: 11.15, 11.16_
  - [ ] 9.2 Property 12: Manifest version round trip
    - Add one fast-check test with at least 100 runs that writes a valid `x.y.z` version into both manifest copies and reads it back. Do not cover another property in this test.
    - _Requirements: 10.15, 10.16_
  - [ ] 9.3 Property 13: webOSTV.js sha256
    - Add one fast-check test with at least 100 runs that accepts the real sha256 of generated bytes and rejects a digest that differs in any hex digit. Do not cover another property in this test.
    - _Requirements: 10.13_

- [ ] 10. Checkpoint: all six device builds pass the manifest check
  - Run `npm run build` and confirm each `dist/<platform>/<env>` tree contains the copied manifest and icons, each webOS tree contains `webOSTV.js`, versions match `package.json`, titles match the Build Env, and `check:manifests` passes.
  - _Requirements: 10.17, 10.18, 10.19, 10.20, 10.21, 11.14_

- [ ] 11. Implement shell state, scale, keys, and the version grammar
  - [ ] 11.1 Add `reduceShell` and `focusFromHover`
    - Implement `src/shared/ui/shellState.ts` with `initialShellState` and the clamp, dialog, and exit rules from the design. Stage and dialog indexes stay in {0, 1}. Up and Down do not move. Back toggles the dialog without exiting. Enter on Exit is the only transition that sets `exitRequested`.
    - _Requirements: 8.1, 8.5, 8.6, 8.7, 8.8, 8.9, 9.1, 9.3, 9.4, 9.5, 9.6, 9.7_
  - [ ] 11.2 Add `stageScale`
    - Implement `src/shared/ui/scale.ts` so `stageScale` returns `min(width / 1920, height / 1080)` for finite positive viewports.
    - _Requirements: 6.2, 6.3_
  - [ ] 11.3 Add key codes, `isReleaseVersion`, and their example tests
    - Map Left 37, Up 38, Right 39, Down 40, Enter 13, Tizen Back 10009, and webOS Back 461 in `src/shared/ui/keys.ts`. Implement `isReleaseVersion` with the leading-zero-free `x.y.z` grammar. Add example tests for those key codes and for `stvstarter` being exactly 10 characters.
    - _Requirements: 8.12, 8.13, 8.14, 8.15, 10.1, 13.6, 13.7, 13.9_

- [ ] 12. Property-test shell logic and versions
  - [ ] 12.1 Property 1: Focus movement
    - Add one fast-check test with at least 100 runs for the stage-zone focus invariant, clamp, and left/right inverse in the design. Do not cover another property in this test.
    - _Requirements: 8.1, 8.5, 8.6, 8.7, 8.8, 8.9, 13.2, 13.3_
  - [ ] 12.2 Property 2: Back and exit state machine
    - Add one fast-check test with at least 100 runs for dialog open, Stay, Exit, and Back-without-exit over generated key sequences. Do not cover another property in this test.
    - _Requirements: 9.1, 9.3, 9.4, 9.5, 9.6, 9.7, 13.4, 13.5_
  - [ ] 12.3 Property 3: Stage scale
    - Add one fast-check test with at least 100 runs for positive viewports, including the 1920×1080 case as a consequence of the formula. Do not cover another property in this test.
    - _Requirements: 6.2, 6.3_
  - [ ] 12.4 Property 4: Release version grammar
    - Add one fast-check test with at least 100 runs that `isReleaseVersion` matches only the design grammar. Do not cover another property in this test.
    - _Requirements: 13.8_

- [ ] 13. Render the shell, tokens, and focus ring
  - Add `src/shared/ui/tokens.css` with the four tokens and source comments from the design: 24px type, `#ffffff` on `#003366`, 48px hit target, and 20px safe area. Use `sans-serif`, margins, and px only. Do not author the banned CSS features, a web font, or `:focus-visible`.
  - Add `Shell.tsx` with a 1920×1080 stage, an 1880×1040 content box at a 20px margin, the platform name, the Build Env text from `VITE_APP_ENV`, `Primary` and `Secondary` controls, and Stay/Exit in the dialog. The env text is not a focusable control. Apply `stageScale` as a top-left CSS transform. Mark the active control with `data-focused` and the activated stage control with `data-activated`. Listen for `keydown` on `window` and read `keyCode`. Call `platform.exit()` when `exitRequested` becomes true. Wire `focusFromHover` only for the webOS entry.
  - Add render tests for the initial focus, activation, labels, Build Env text, safe-area margin, and webOS hover.
  - _Requirements: 6.1, 6.4, 6.5, 6.6, 6.12, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10, 7.15, 7.16, 7.17, 7.18, 7.19, 7.20, 7.21, 7.22, 7.23, 7.24, 8.2, 8.3, 8.4, 8.10, 8.11, 9.2_

- [ ] 14. Checkpoint: the Vitest suite passes and does not package
  - Run `npm test` and `npm run lint`. Confirm the unit suite covers focus, Back, key codes, and the version and package-id rules, and that it does not spawn `package.mjs` or `install.mjs`.
  - _Requirements: 12.31, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9_

- [ ] 15. Cover both dev servers with Playwright
  - Add `playwright.config.ts` with one `tests/e2e/shell.spec.ts`, projects `tizen` (port 5173) and `webos` (port 5174), viewport 1920×1080, and current Chromium. Start both Vite dev servers in mode `dev`. Do not add screenshot baselines, extra env projects, or an emulator command.
  - Stub `window.tizen` or `window.webOS` in an init script before load. Implement `pressRemote` by dispatching `keydown` with `keyCode` and `which` defined by getters. Do not send Back through `keyboard.press`. Assert the platform name, the visible `dev` label, `data-focused` movement, the exit confirmation, Tizen `registerKey('Back')`, exit on confirm, and webOS hover.
  - _Requirements: 12.32, 13.10, 13.11, 13.12, 13.13, 13.14, 13.15, 13.16, 13.17, 13.18, 13.19, 13.20, 13.21, 13.22, 13.23, 13.24, 13.25_

- [ ] 16. Checkpoint: Playwright passes on Tizen and webOS
  - Run `npm run test:e2e` and confirm both projects pass in mode `dev`, show the `dev` label, and do not launch a TV or emulator.
  - _Requirements: 13.10, 13.17, 13.18, 13.19, 13.20, 13.21, 13.22, 13.24, 13.25_

- [ ] 17. Add opt-in package and install scripts
  - Add `scripts/package.mjs` and `scripts/install.mjs`, and forward `package:tizen`, `package:webos`, `install:tizen`, and `install:webos` to them. Read `TV_ENV`, device names, and `TIZEN_SECURITY_PROFILE` from the environment. Default `TV_ENV` to `prod`. Do not embed device or profile values. Exit non-zero when `TV_ENV` is set to anything other than `dev`, `stg`, or `prod`.
  - When `tizen` is missing, exit 1 and print the Tizen Studio install steps, including `https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html`. When `ares-package` or `ares-install` is missing, exit 1 and print the webOS CLI install steps, including `https://webostv.developer.lge.com/develop/tools/cli-installation`. When the Tizen profile is unset or absent from `tizen security-profiles list`, exit 1 and print the certificate steps, including `https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html`, for both `package:tizen` and `install:tizen`. Exit 1 when `TIZEN_DEVICE` or `WEBOS_DEVICE` is unset on the matching install script.
  - On success, run `tizen package -t wgt -s "$TIZEN_SECURITY_PROFILE" -- dist/tizen/$TV_ENV`, `ares-package dist/webos/$TV_ENV`, `tizen install -n <wgt> -t "$TIZEN_DEVICE"`, and `ares-install --device "$WEBOS_DEVICE" <ipk>`. Test these paths with fake binaries on `PATH`, not a real SDK.
  - _Requirements: 1.7, 1.8, 12.8, 12.9, 12.10, 12.11, 12.13, 12.14, 12.15, 12.16, 12.17, 12.18, 12.19, 12.20, 12.21, 12.22, 12.23, 12.24, 12.25, 12.26, 12.27, 12.28, 12.29, 12.30, 12.43, 12.44_

- [ ] 18. Checkpoint: fake-CLI package and install tests pass
  - Run the package and install unit tests and confirm missing binaries, missing profiles, and missing device names exit non-zero with the official guidance, and that `npm test` and `npm run build` still do not invoke those CLIs.
  - _Requirements: 12.6, 12.7, 12.17, 12.21, 12.25, 12.31_

## Notes

- Parent rows group subtasks. The dependency graph lists only the subtasks and the standalone tasks that an implementer runs.
- Package and install tests use fake binaries on `PATH`. They do not require Tizen Studio, the webOS CLI, an emulator, or a developer-mode TV.
- Vendor `webOSTV.js` from the LG library documented for webOS TV 4.0 and later. If that file fails the engine scan, use an older 4.0-compatible build and record its URL, version, and sha256.
- Playwright uses current Chromium in mode `dev`. A green `test:e2e` is not evidence the bundle runs on Chromium 68. `npm run build` and the engine scan on all six outputs are that gate.
- `dev`, `stg`, and `prod` are device builds. They stay minified and on `chrome68`. Only the Vite dev server is unminified. Package ids stay `stvstarter` and `com.smarttv.starter`, so installing one env replaces another.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["3.1", "3.2", "3.3", "3.4"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1", "5.2"] },
    { "id": 6, "tasks": ["6"] },
    { "id": 7, "tasks": ["7.1"] },
    { "id": 8, "tasks": ["7.2"] },
    { "id": 9, "tasks": ["8.1"] },
    { "id": 10, "tasks": ["8.2"] },
    { "id": 11, "tasks": ["9.1", "9.2", "9.3"] },
    { "id": 12, "tasks": ["10"] },
    { "id": 13, "tasks": ["11.1", "11.2", "11.3"] },
    { "id": 14, "tasks": ["12.1", "12.2", "12.3", "12.4"] },
    { "id": 15, "tasks": ["13"] },
    { "id": 16, "tasks": ["14"] },
    { "id": 17, "tasks": ["15"] },
    { "id": 18, "tasks": ["16"] },
    { "id": 19, "tasks": ["17"] },
    { "id": 20, "tasks": ["18"] }
  ]
}
```
